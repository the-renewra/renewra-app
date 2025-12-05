import { useState, useEffect, useCallback } from 'react';
import { motion } from 'framer-motion';
import { Navigation } from '@/components/Navigation';
import { RoutineCard } from '@/components/RoutineCard';
import { SparkCounter } from '@/components/SparkIcon';
import { MiniStreak } from '@/components/StreakDisplay';
import { LevelProgress } from '@/components/LevelProgress';
import { PhoenixMascot } from '@/components/PhoenixMascot';
import { CentralErrorBoundary } from '@/components/CentralErrorBoundary';
import { BadgeUnlock } from '@/components/BadgeUnlock';
import { HomeSkeleton } from '@/components/skeletons/HomeSkeleton';
import { useApp } from '@/contexts/AppContext';
import { Routine } from '@/lib/db';
import { cn } from '@/lib/utils';
import { useClerk } from '@clerk/clerk-react';
import { toast } from '@/components/ui/sonner';

export default function Home() {
  const { user, routines, completeRoutine, isLoading, refreshData, clearCacheAndRefresh, profileIssue } = useApp();
  const [activeRoutine, setActiveRoutine] = useState<Routine | null>(null);
  const [showBadge, setShowBadge] = useState(false);
  const [unlockedBadge, setUnlockedBadge] = useState<{ title: string; description: string; icon: string } | null>(null);
  const [filter, setFilter] = useState<string>('all');
  const [error, setError] = useState<string | null>(null);
  const { signOut } = useClerk();

  // Keyboard navigation
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
        // Could be used for card navigation
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const handleStartRoutine = (routine: Routine) => {
    setActiveRoutine(routine);
  };

  const handleCompleteRoutine = async (routineId: string) => {
    try {
      await completeRoutine(routineId);
      setActiveRoutine(null);
      // Check for badge unlocks (simplified logic)
      const completedCount = routines.filter(r => r.completed).length + 1;
      if (completedCount === 5) {
        setUnlockedBadge({
          title: 'First Steps',
          description: 'Completed 5 routines!',
          icon: '🌟',
        });
        setShowBadge(true);
      }
    } catch (err: any) {
      setError('Failed to complete routine. Please try again.');
      toast.error('Failed to complete routine. Please try again.');
    }
  };

  // Robust data load with error handling
  const loadData = useCallback(async () => {
    setError(null);
    try {
      await refreshData();
    } catch (err: any) {
      if (err?.message?.includes('sign in')) {
        setError('Session expired. Please log in again.');
      } else {
        setError('Failed to load dashboard data. Please check your connection and try again.');
      }
      toast.error('Failed to load dashboard data.');
    }
  }, [refreshData]);

  useEffect(() => {
    if (!isLoading && !user) {
      // If user is null after loading, likely session expired or fetch failed
      setError('Session expired or failed to load user. Please log in again.');
    }
  }, [isLoading, user]);

  const filteredRoutines = routines.filter(routine => {
    if (filter === 'all') return true;
    return routine.category === filter;
  });

  const incompleteRoutines = filteredRoutines.filter(r => !r.completed);
  const completedRoutines = filteredRoutines.filter(r => r.completed);


  if (isLoading) {
    return <HomeSkeleton />;
  }

  if (profileIssue) {
    return (
      <CentralErrorBoundary
        error={profileIssue.message}
        onRetry={loadData}
        onReonboard={profileIssue.status === 403 || profileIssue.status === 404 ? () => { window.location.href = '/onboarding'; } : undefined}
        onLogout={profileIssue.status === 401 ? async () => { await signOut(); window.location.href = '/auth'; } : undefined}
        onClearCache={async () => { if (window.confirm('Clear all local cache and reload?')) { await clearCacheAndRefresh(); } }}
      >
        <PhoenixMascot level={1} size="lg" showLevel={false} />
      </CentralErrorBoundary>
    );
  }

  if (error) {
    return (
      <CentralErrorBoundary
        error={error}
        onRetry={loadData}
        onReonboard={() => { window.location.href = '/onboarding'; }}
        onClearCache={async () => { if (window.confirm('Clear all local cache and reload?')) { await clearCacheAndRefresh(); } }}
        onLogout={async () => { await signOut(); window.location.href = '/auth'; }}
      >
        <PhoenixMascot level={1} size="lg" showLevel={false} />
      </CentralErrorBoundary>
    );
  }


  // Robust fallback: if user is missing, try to reload from Clerk or IndexedDB
  if (!user) {
    return (
      <CentralErrorBoundary
        error="Session expired or failed to load user. Please log in again."
        onRetry={() => window.location.reload()}
        onLogout={async () => { window.location.href = '/auth'; }}
      >
        <PhoenixMascot level={1} size="lg" showLevel={false} />
      </CentralErrorBoundary>
    );
  }

  const greeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good morning';
    if (hour < 18) return 'Good afternoon';
    return 'Good evening';
  };

  return (
    <div className="min-h-screen bg-background pb-20">
      {/* Header */}
      <header className="sticky top-0 z-40 bg-background/80 backdrop-blur-lg border-b border-border">
        <div className="max-w-lg mx-auto px-4 py-4">
          <div className="flex items-center justify-between mb-4">
            <div>
              <p className="text-sm text-muted-foreground">{greeting()},</p>
              <h1 className="text-xl font-bold text-foreground">{user.name}</h1>
            </div>
            <div className="flex items-center gap-3">
              <MiniStreak streak={user.currentStreak} />
              <SparkCounter count={user.sparks} showLabel={false} size="sm" />
            </div>
          </div>
          <LevelProgress level={user.level} xp={user.xp} />
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-lg mx-auto px-4 py-6">
        {/* Category Filter */}
        <div className="flex gap-2 overflow-x-auto pb-4 scrollbar-hide">
          {['all', 'health', 'career', 'learning', 'habits'].map((cat) => (
            <motion.button
              key={cat}
              whileTap={{ scale: 0.95 }}
              onClick={() => setFilter(cat)}
              className={cn(
                'px-4 py-2 rounded-full text-sm font-medium whitespace-nowrap transition-all duration-200',
                filter === cat
                  ? 'bg-primary text-primary-foreground'
                  : 'bg-muted text-muted-foreground hover:bg-muted/80'
              )}
            >
              {cat === 'all' ? 'All' : cat.charAt(0).toUpperCase() + cat.slice(1)}
            </motion.button>
          ))}
        </div>

        {/* Daily Routines */}
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-foreground">Today's Routines</h2>
            <span className="text-sm text-muted-foreground">
              {incompleteRoutines.length} remaining
            </span>
          </div>

          {incompleteRoutines.length === 0 ? (
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              className="text-center py-12"
            >
              <PhoenixMascot level={user.level} size="lg" />
              <p className="mt-4 text-lg font-semibold text-foreground">
                All done for today! 🎉
              </p>
              <p className="text-muted-foreground">
                Come back tomorrow for more routines
              </p>
            </motion.div>
          ) : (
            <div className="space-y-4">
              {incompleteRoutines.slice(0, 5).map((routine, index) => (
                <RoutineCard
                  key={routine.id}
                  routine={routine}
                  index={index}
                  onStart={handleStartRoutine}
                  onComplete={handleCompleteRoutine}
                />
              ))}
            </div>
          )}
        </section>

        {/* Completed Routines */}
        {completedRoutines.length > 0 && (
          <section className="mt-8 space-y-4">
            <h2 className="text-lg font-bold text-foreground">Completed</h2>
            <div className="space-y-4">
              {completedRoutines.map((routine, index) => (
                <RoutineCard
                  key={routine.id}
                  routine={routine}
                  index={index}
                  onStart={handleStartRoutine}
                  onComplete={handleCompleteRoutine}
                />
              ))}
            </div>
          </section>
        )}
      </main>

      {/* Badge Unlock Modal */}
      <BadgeUnlock
        isOpen={showBadge}
        onClose={() => setShowBadge(false)}
        badge={unlockedBadge}
      />

      <Navigation />
    </div>
  );
}
