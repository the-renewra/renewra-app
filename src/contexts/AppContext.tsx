import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { toast } from '@/components/ui/sonner';
import { useClerkReady } from '@/hooks/useClerkReady';
import { track } from '@/lib/tracking';
import {
  Routine,
  Reward,
  completeRoutine as dbCompleteRoutine,
  unlockReward as dbUnlockReward,
  getCurrentSeason,
  getSeasonalThemeClass,
  UserPreferences,
  clearAllData,
} from '@/lib/db';

interface AppContextType {
  user: any | null;
  routines: Routine[];
  rewards: Reward[];
  isLoading: boolean;
  profileIssue: ProfileIssue | null;
  syncError: string | null;
  currentSeason: string;
  seasonalTheme: string;
  completeRoutine: (routineId: string) => Promise<void>;
  unlockReward: (rewardId: string) => Promise<void>;
  initializeNewUser: (name: string, preferences: UserPreferences) => Promise<void>;
  refreshData: () => Promise<void>;
  addSparks: (amount: number) => Promise<void>;
  clearCacheAndRefresh: () => Promise<void>;
}

interface ProfileIssue {
  status: number;
  message: string;
  recovery?: string;
}

interface UserStats {
  xp: number;
  sparks: number;
  level: number;
  currentStreak: number;
  longestStreak: number;
  totalCompletions: number;
}

const XP_REWARD = 10;
const SPARKS_REWARD = 5;

const deriveLevel = (xp: number = 0) => Math.max(1, Math.floor(xp / 500) + 1);

const normalizeUserPayload = (payload: any, statsOverride?: Partial<UserStats>) => {
  if (!payload) return payload;
  const statsSource = {
    ...(payload.stats || {}),
    ...(payload.preferences || {}),
    ...(statsOverride || {}),
  };

  const xp = Number(statsSource.xp ?? 0);
  const sparks = Number(statsSource.sparks ?? 0);
  const level = Number(statsSource.level ?? deriveLevel(xp));
  const currentStreak = Number(statsSource.currentStreak ?? 0);
  const longestStreak = Number(statsSource.longestStreak ?? 0);
  const totalCompletions = Number(statsSource.totalCompletions ?? 0);

  return {
    ...payload,
    xp,
    sparks,
    level,
    currentStreak,
    longestStreak,
    totalCompletions,
    stats: { xp, sparks, level, currentStreak, longestStreak, totalCompletions },
    preferences: {
      ...(payload.preferences || {}),
      xp,
      sparks,
      level,
      currentStreak,
      longestStreak,
      totalCompletions,
    },
  };
};

const applyClerkName = (userData: any, clerkUser: ReturnType<typeof useClerkReady>['user']) => {
  if (!userData) return userData;
  if (userData.name) return userData;
  const fallbackName =
    userData.preferences?.name ||
    clerkUser?.fullName ||
    [clerkUser?.firstName, clerkUser?.lastName].filter(Boolean).join(' ').trim() ||
    clerkUser?.username ||
    'Renewra Member';
  return { ...userData, name: fallbackName };
};

const AppContext = createContext<AppContextType | null>(null);

function AppProvider({ children }: { children: React.ReactNode }) {
  const { user: clerkUser, isReady, isLoaded, isSignedIn } = useClerkReady();
  const [user, setUser] = useState<any | null>(null);
  const [routines, setRoutines] = useState<Routine[]>([]);
  const [rewards, setRewards] = useState<Reward[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [profileIssue, setProfileIssue] = useState<ProfileIssue | null>(null);
  const [syncError, setSyncError] = useState<string | null>(null);
  const [currentSeason] = useState(getCurrentSeason());
  const [seasonalTheme] = useState(getSeasonalThemeClass());

  // Exponential backoff helper
  const fetchWithRetry = async (url: string, options: RequestInit = {}, maxRetries = 3) => {
    for (let i = 0; i < maxRetries; i++) {
      try {
        const resp = await fetch(url, options);
        if (resp.ok) return resp;
        if (resp.status >= 500 && i < maxRetries - 1) {
          await new Promise(resolve => setTimeout(resolve, Math.pow(2, i) * 1000));
          continue;
        }
        return resp;
      } catch (err) {
        if (i === maxRetries - 1) throw err;
        await new Promise(resolve => setTimeout(resolve, Math.pow(2, i) * 1000));
      }
    }
    throw new Error('Max retries exceeded');
  };

  // Stable refreshData (no user/routines/rewards in deps)
  const refreshData = useCallback(async () => {
    // Guard until Clerk has finished loading to avoid premature API calls
    if (!isLoaded) {
      track('auth_waiting_for_clerk', { caller: 'refreshData' });
      return;
    }

    if (!isSignedIn || !clerkUser) {
      track('auth_signed_out', { isSignedIn });
      setUser(null);
      setRoutines([]);
      setRewards([]);
      setProfileIssue(null);
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    try {
      let hydratedUser = null;
      let hydratedRoutines = [];
      let hydratedRewards = [];

      if (isReady) {
        // CRITICAL: Call /api/user/sync FIRST to guarantee profile exists
        const syncResp = await fetchWithRetry('/api/user/sync', { 
          method: 'POST',
          credentials: 'include' 
        });
        if (!syncResp.ok) {
          console.error('[AppContext] Profile sync failed:', await syncResp.text());
          track('profile_sync_failed', { status: syncResp.status });
          throw new Error('Profile sync failed');
        }
        track('profile_sync_success', { clerkUserId: clerkUser.id });
        
        const resp = await fetchWithRetry('/api/user/profile', { credentials: 'include' });
        if (!resp.ok) {
          const parsed = await resp.json().catch(() => ({}));
          const issue: ProfileIssue = {
            status: resp.status,
            message: parsed.message || 'Profile unavailable. Please retry.',
            recovery: parsed.recovery,
          };
          setProfileIssue(issue);
          setUser(null);
          setRoutines([]);
          setRewards([]);
          toast.error(issue.message + (issue.recovery ? ` (${issue.recovery})` : ''));
          track('profile_fetch_error', { status: resp.status, recovery: issue.recovery });
          setIsLoading(false);
          return;
        }
        const result = await resp.json();
        hydratedUser = result.user;
        setProfileIssue(null);

        let normalizedUser = normalizeUserPayload(hydratedUser);
        try {
          const statsResp = await fetchWithRetry('/api/user/stats', { credentials: 'include' });
          if (statsResp.ok) {
            const statsResult = await statsResp.json();
            normalizedUser = normalizeUserPayload(hydratedUser, statsResult.stats);
          }
        } catch (statsError) {
          console.warn('[AppContext] Stats sync skipped:', statsError);
        }
        normalizedUser = applyClerkName(normalizedUser, clerkUser);

        const routinesResp = await fetch('/api/routine', { credentials: 'include' });
        if (!routinesResp.ok) {
          track('routines_fetch_error', { status: routinesResp.status });
          throw new Error('Routines fetch failed');
        }
        const routinesResult = await routinesResp.json();
        hydratedRoutines = routinesResult.routines || [];

        const rewardsResp = await fetch('/api/rewards', { credentials: 'include' });
        if (!rewardsResp.ok) {
          track('rewards_fetch_error', { status: rewardsResp.status });
          throw new Error('Rewards fetch failed');
        }
        const rewardsResult = await rewardsResp.json();
        hydratedRewards = rewardsResult.rewards || [];
        hydratedUser = normalizedUser;
      }
      setUser(hydratedUser);
      setRoutines(hydratedRoutines);
      setRewards(hydratedRewards);
      setIsLoading(false);
      track('refresh_data_success', {
        routines: hydratedRoutines.length,
        rewards: hydratedRewards.length,
      });
    } catch (err) {
      setIsLoading(false);
      const message = err instanceof Error ? err.message : String(err);
      const offline = /Failed to fetch|NetworkError|ECONNREFUSED/i.test(message);
      if (offline) {
        setProfileIssue({
          status: 503,
          message: 'Backend unreachable. Start npm run backend:dev and retry.',
          recovery: 'Run npm run backend:dev in another terminal, keep it running, then hit Retry.',
        });
      }
      toast.error(offline ? 'Backend unreachable. Please restart the backend dev server and retry.' : 'Failed to load app data. Please check your connection and try again.');
      track('refresh_data_failed', { message, offline });
    }
  }, [clerkUser, isLoaded, isReady, isSignedIn]);

  // Atomic cache clear and rehydrate from Supabase/Clerk
  const clearCacheAndRefresh = useCallback(async () => {
    setIsLoading(true);
    // Save current state for rollback
    const prevUser = user;
    const prevRoutines = routines;
    const prevRewards = rewards;
    const prevIssue = profileIssue;
    try {
      await clearAllData();
      await refreshData();
      toast.success('Cache cleared and data refreshed.');
      track('cache_clear_success');
    } catch (err) {
      // Rollback to previous state
      setUser(prevUser);
      setRoutines(prevRoutines);
      setRewards(prevRewards);
      setProfileIssue(prevIssue);
      toast.error('Failed to clear cache. State rolled back.');
      const message = err instanceof Error ? err.message : String(err);
      track('cache_clear_failed', { message });
    } finally {
      setIsLoading(false);
    }
  }, [profileIssue, refreshData, user, routines, rewards]);

  // Expose refreshData for onboarding polling (window.__APP_CONTEXT__)
  useEffect(() => {
    window.__APP_CONTEXT__ = {
      refreshData,
    };
    return () => {
      delete window.__APP_CONTEXT__;
    };
  }, [refreshData]);

  // Only run refreshData once on mount
  useEffect(() => {
    if (!isReady) return;
    refreshData();
  }, [isReady, refreshData]);

  const completeRoutine = async (routineId: string) => {
    if (!user) return;
    track('routine_complete_attempt', { routineId });
    const toastId = toast.loading('Logging routine...');
    const baselineUser = user;
    const baselineRoutines = routines;
    const completionTimestamp = new Date().toISOString();

    setUser((current) => {
      if (!current) return current;
      const nextXp = current.xp + XP_REWARD;
      const nextSparks = current.sparks + SPARKS_REWARD;
      const nextLevel = deriveLevel(nextXp);
      const nextCurrentStreak = current.currentStreak + 1;
      const nextLongestStreak = Math.max(current.longestStreak, nextCurrentStreak);
      const totalCompletions = (current.totalCompletions || 0) + 1;
      return {
        ...current,
        xp: nextXp,
        sparks: nextSparks,
        level: nextLevel,
        currentStreak: nextCurrentStreak,
        longestStreak: nextLongestStreak,
        totalCompletions,
        stats: {
          xp: nextXp,
          sparks: nextSparks,
          level: nextLevel,
          currentStreak: nextCurrentStreak,
          longestStreak: nextLongestStreak,
          totalCompletions,
        },
        preferences: {
          ...(current.preferences || {}),
          xp: nextXp,
          sparks: nextSparks,
          level: nextLevel,
          currentStreak: nextCurrentStreak,
          longestStreak: nextLongestStreak,
          totalCompletions,
        },
      };
    });

    setRoutines((prev) =>
      prev.map((routine) =>
        routine.id === routineId
          ? { ...routine, completed: true, completedAt: completionTimestamp }
          : routine
      )
    );

    try {
      const resp = await fetch('/api/routine/complete', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ routine_id: routineId, timestamp: completionTimestamp }),
      });
      if (!resp.ok) {
        const payload = await resp.json().catch(() => ({}));
        throw new Error(payload.message || 'Backend sync failed');
      }

      await dbCompleteRoutine(routineId, baselineUser);
      toast.success('Routine logged!', { id: toastId });
      await refreshData();
      track('routine_complete_success', { routineId });
    } catch (error) {
      console.error('Failed to complete routine:', error);
      setUser(baselineUser);
      setRoutines(baselineRoutines);
      toast.error('Failed to complete routine. Please try again.', { id: toastId });
      const message = error instanceof Error ? error.message : String(error);
      track('routine_complete_failed', { routineId, message });
    }
  };

  const unlockReward = async (rewardId: string) => {
    if (!user) return;
    track('reward_redeem_attempt', { rewardId });
    const toastId = toast.loading('Unlocking reward...');
    const baselineUser = user;
    const baselineRewards = rewards;
    const rewardMeta = rewards.find((reward) => reward.id === rewardId);
    const cost = rewardMeta?.cost || 0;
    const unlockTimestamp = new Date().toISOString();

    setUser((current) => {
      if (!current) return current;
      const nextSparks = Math.max(0, current.sparks - cost);
      return {
        ...current,
        sparks: nextSparks,
        stats: {
          ...(current.stats || {}),
          sparks: nextSparks,
        },
        preferences: {
          ...(current.preferences || {}),
          sparks: nextSparks,
        },
      };
    });

    setRewards((prev) =>
      prev.map((reward) =>
        reward.id === rewardId
          ? { ...reward, unlocked: true, unlockedAt: unlockTimestamp }
          : reward
      )
    );

    try {
      const resp = await fetch('/api/rewards/redeem', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ reward_id: rewardId }),
      });
      if (!resp.ok) {
        const payload = await resp.json().catch(() => ({}));
        throw new Error(payload.message || 'Backend sync failed');
      }

      await dbUnlockReward(rewardId, baselineUser);
      toast.success('Reward unlocked!', { id: toastId });
      await refreshData();
      track('reward_redeem_success', { rewardId });
    } catch (error) {
      console.error('Failed to unlock reward:', error);
      setUser(baselineUser);
      setRewards(baselineRewards);
      toast.error('Failed to unlock reward. Please try again.', { id: toastId });
      const message = error instanceof Error ? error.message : String(error);
      track('reward_redeem_failed', { rewardId, message });
      throw error;
    }
  };

  const initializeNewUser = async (_name: string, preferences: UserPreferences) => {
    if (!clerkUser) throw new Error('No Clerk user');
    const email = clerkUser.emailAddresses?.[0]?.emailAddress;
    if (!email) throw new Error('No email found for user');
    
    // POST to backend onboarding endpoint (send email, preferences only)
    const resp = await fetch('/api/user/onboarding', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ email, preferences }),
    });
    if (!resp.ok) {
      const result = await resp.json().catch(() => ({}));
      toast.error(result.message || 'Onboarding failed. Please try again.');
      const message = result.message || 'Onboarding failed.';
      track('onboarding_backend_failed', { message, status: resp.status });
      throw new Error(message);
    }
    track('onboarding_backend_success', { clerkUserId: clerkUser.id });
  };

  const addSparks = async (amount: number) => {
    if (!user) return;
    // POST to backend to add sparks (Supabase/Clerk is source of truth)
    try {
      const resp = await fetch('/api/user/add-sparks', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ amount }),
      });
      if (!resp.ok) throw new Error('Failed to add sparks');
      await refreshData();
      toast.success(`Added ${amount} sparks!`);
      track('sparks_added', { amount });
    } catch (err) {
      toast.error('Failed to add sparks. Please try again.');
      const message = err instanceof Error ? err.message : String(err);
      track('sparks_add_failed', { amount, message });
    }
  };

  // Expose refreshData globally for onboarding polling
  if (typeof window !== 'undefined') {
    // @ts-ignore
    window.__APP_CONTEXT__ = window.__APP_CONTEXT__ || {};
    window.__APP_CONTEXT__.refreshData = refreshData;
  }
  return (
    <AppContext.Provider
      value={{
        user,
        routines,
        rewards,
        isLoading,
        profileIssue,
        syncError,
        currentSeason,
        seasonalTheme,
        completeRoutine,
        unlockReward,
        initializeNewUser,
        refreshData,
        addSparks,
        clearCacheAndRefresh,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

function useApp() {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useApp must be used within an AppProvider');
  }
  return context;
}

export { AppProvider, useApp };
