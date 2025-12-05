import express from 'express';
import { createClient } from '@supabase/supabase-js';
import { users } from '@clerk/clerk-sdk-node';
import { levelFromXp, calculateStreaks } from '../utils/stats.mjs';

const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY);

const router = express.Router();

const respondWithGuidance = (res, status, message, guidance, recovery) => {
  const payload = { status, message, guidance };
  if (recovery) payload.recovery = recovery;
  return res.status(status).json(payload);
};

const ensureClerkSession = (req, res) => {
  const clerkId = req.auth?.userId;
  const sessionId = req.auth?.sessionId;
  if (!clerkId || !sessionId) {
    respondWithGuidance(
      res,
      401,
      'Invalid or expired session. Please sign in again.',
      'Log out, refresh, then sign back in to continue.',
      'Open /auth, sign in, and retry the request.',
    );
    return null;
  }
  return { clerkId, sessionId };
};

const normalizeProfileRow = (profile) => {
  if (!profile) return profile;
  const normalized = {
    ...profile,
    onboardingComplete: profile.onboarding_complete === true,
    renewalCycle: profile.renewal_cycle ?? profile.preferences?.resetCycle ?? 'anytime',
    focusIntensity: Number(profile.focus_intensity ?? profile.preferences?.intensity ?? 3),
    preferences: profile.preferences || {},
  };
  if (Object.prototype.hasOwnProperty.call(normalized, 'onboarding_complete')) {
    delete normalized.onboarding_complete;
  }
  if (Object.prototype.hasOwnProperty.call(normalized, 'renewal_cycle')) {
    delete normalized.renewal_cycle;
  }
  if (Object.prototype.hasOwnProperty.call(normalized, 'focus_intensity')) {
    delete normalized.focus_intensity;
  }
  return normalized;
};

const seedPreferences = (prefs = {}) => {
  const xp = Number(prefs.xp ?? 0);
  const sparks = Number(prefs.sparks ?? 0);
  const currentStreak = Number(prefs.currentStreak ?? 0);
  const longestStreak = Number(prefs.longestStreak ?? 0);
  const totalCompletions = Number(prefs.totalCompletions ?? 0);

  return {
    theme: 'autumn',
    focusAreas: [],
    resetCycle: 'anytime',
    intensity: 3,
    notificationsEnabled: true,
    ...prefs,
    xp,
    sparks,
    currentStreak,
    longestStreak,
    totalCompletions,
    level: Number(prefs.level ?? levelFromXp(xp)),
  };
};

const enrichProfile = (profile, overrides = {}) => {
  if (!profile) return profile;
  const hydratedPreferences = seedPreferences({
    ...(profile.preferences || {}),
    ...overrides,
  });

  return {
    ...profile,
    onboardingComplete: profile.onboardingComplete,
    renewalCycle: profile.renewalCycle ?? hydratedPreferences.resetCycle,
    focusIntensity: profile.focusIntensity ?? hydratedPreferences.intensity,
    preferences: hydratedPreferences,
    stats: {
      xp: hydratedPreferences.xp,
      sparks: hydratedPreferences.sparks,
      level: hydratedPreferences.level,
      currentStreak: hydratedPreferences.currentStreak,
      longestStreak: hydratedPreferences.longestStreak,
      totalCompletions: hydratedPreferences.totalCompletions,
    },
  };
};


// GET /api/user/profile
router.get('/profile', async (req, res) => {
  const session = ensureClerkSession(req, res);
  if (!session) return;
  const { clerkId } = session;
    const { data: profile, error } = await supabase
      .from('profiles')
      .select('id, email, preferences, onboarding_complete, renewal_cycle, focus_intensity')
      .eq('id', clerkId)
      .single();
  if (error || !profile) {
    console.error('[PROFILE_FETCH] Supabase profile missing or error:', error, 'Clerk ID:', clerkId);
      return respondWithGuidance(
        res,
        404,
        'Profile not found or incomplete. Please re-onboard or contact support.',
        'Revisit the onboarding quiz or contact support if something is corrupted.',
        'Try Re-onboard or Logout. If the issue persists, your account may be corrupted.',
      );
  }
    const normalizedProfile = normalizeProfileRow(profile);
    if (!normalizedProfile.onboardingComplete) {
      console.warn('[PROFILE_FETCH] Onboarding not complete for user:', clerkId);
      return respondWithGuidance(
        res,
        403,
        'Onboarding not complete. Please finish onboarding.',
        'Finish onboarding or logout to restart the workflow.',
        'Try Re-onboard or Logout.',
      );
    }
    res.json({ status: 200, user: enrichProfile(normalizedProfile) });
});

// POST /api/user/sync - Idempotent profile creation
router.post('/sync', async (req, res) => {
  const session = ensureClerkSession(req, res);
  if (!session) return;
  const { clerkId } = session;

  // 1. Check if profile exists
  const { data: existingProfile, error: checkError } = await supabase
    .from('profiles')
    .select('id')
    .eq('id', clerkId)
    .single();

  if (checkError && checkError.code !== 'PGRST116') { // PGRST116 = 'exact one row not found'
    return respondWithGuidance(
      res,
      500,
      'Error checking profile',
      'Retry in a few seconds or contact support if the problem persists.',
      checkError.message,
    );
  }

  // 2. If profile exists, return it
  if (existingProfile) {
    const normalizedExisting = normalizeProfileRow(existingProfile);
    return res.status(200).json({ status: 200, message: 'Profile already exists', user: enrichProfile(normalizedExisting) });
  }

  // 3. If not, create it with defaults
  const { data: clerkUser, error: clerkError } = await users.getUser(clerkId);
  if (clerkError) {
    return res.status(500).json({ status: 500, message: 'Could not fetch Clerk user data' });
  }

  const { data: newProfile, error: createError } = await supabase
    .from('profiles')
    .insert({
      id: clerkId,
      email: clerkUser.emailAddresses[0]?.emailAddress,
      onboardingComplete: false, // Force re-onboarding if profile was missing
      preferences: seedPreferences(),
    })
    .select('*')
    .single();

  if (createError) {
    return respondWithGuidance(
      res,
      500,
      'Failed to create profile',
      'Retry onboarding in a moment or contact support if the issue persists.',
      createError.message,
    );
  }

  // Also update Clerk metadata to ensure consistency
  await users.updateUserMetadata(clerkId, {
    publicMetadata: { onboardingComplete: false }
  });

  return res.status(201).json({ status: 201, message: 'Profile created', user: enrichProfile(normalizeProfileRow(newProfile)) });
});

// POST /api/user/onboarding
router.post('/onboarding', async (req, res) => {
  const session = ensureClerkSession(req, res);
  if (!session) return;
  const { clerkId } = session;

  if (!req.body || typeof req.body !== 'object') {
    return respondWithGuidance(
      res,
      400,
      'Missing onboarding payload. Please redo the quiz.',
      'Refresh the onboarding page and submit your answers again.',
      'Submit onboarding answers again or trigger Re-onboard.',
    );
  }

  const { preferences, email: emailFromClient } = req.body;
  if (!preferences || typeof preferences !== 'object') {
    return respondWithGuidance(
      res,
      422,
      'Onboarding answers invalid or incomplete.',
      'Fill out every onboarding step and resubmit.',
      'Restart onboarding and ensure every question is answered.',
    );
  }

  let clerkUser;
  try {
    clerkUser = await users.getUser(clerkId);
  } catch (error) {
    console.error('[ONBOARDING] Failed to fetch Clerk user', error);
    return respondWithGuidance(
      res,
      502,
      'Unable to confirm Clerk user during onboarding.',
      'Retry in a few seconds. If it keeps failing, logout and re-onboard.',
      'Retry or logout to restart onboarding.',
    );
  }

  const normalizedPreferences = seedPreferences(preferences);
  const renewalCycle = req.body.renewalCycle || normalizedPreferences.resetCycle || 'anytime';
  const focusIntensity = Number(req.body.focusIntensity ?? normalizedPreferences.intensity ?? 3);
  const fallbackEmail = (typeof emailFromClient === 'string' && emailFromClient.length > 3)
    ? emailFromClient
    : clerkUser?.emailAddresses?.[0]?.emailAddress;
  const timestamp = new Date().toISOString();

  const onboardingMetadata = {
    onboardingComplete: true,
    renewalCycle,
    focusIntensity,
    lastCompletedAt: timestamp,
    source: 'app',
  };

  const supabasePayload = {
    id: clerkId,
    email: fallbackEmail,
    onboarding_complete: true,
    renewal_cycle: renewalCycle,
    focus_intensity: focusIntensity,
    preferences: normalizedPreferences,
    metadata: {
      ...((clerkUser?.publicMetadata && typeof clerkUser.publicMetadata === 'object') ? { clerkPublic: clerkUser.publicMetadata } : {}),
      onboarding: onboardingMetadata,
    },
    last_synced_at: timestamp,
  };

  const { data, error } = await supabase
    .from('profiles')
    .upsert(supabasePayload, { onConflict: 'id' })
    .select('id, email, preferences, onboarding_complete, renewal_cycle, focus_intensity, metadata')
    .single();

  if (error) {
    console.error('[ONBOARDING] Supabase upsert failed', error);
    return respondWithGuidance(
      res,
      400,
      'Failed to persist onboarding selections.',
      'Retry your onboarding submission or logout/re-onboard if the issue persists.',
      error.message,
    );
  }

  try {
    const existingPublicMetadata = clerkUser?.publicMetadata || {};
    await users.updateUserMetadata(clerkId, {
      publicMetadata: {
        ...existingPublicMetadata,
        onboardingComplete: true,
        profile: {
          renewalCycle,
          focusIntensity,
          lastCompletedOnboarding: timestamp,
        },
      },
    });
  } catch (metadataError) {
    console.error('[ONBOARDING] Failed to sync Clerk metadata', metadataError);
  }

  res.json({ status: 200, user: enrichProfile(normalizeProfileRow(data)) });
});

// POST /api/user/add-sparks
router.post('/add-sparks', async (req, res) => {
  const session = ensureClerkSession(req, res);
  if (!session) return;
  const { clerkId } = session;
  
  const { amount } = req.body;
  if (typeof amount !== 'number' || amount <= 0) {
    return res.status(400).json({ status: 400, message: 'Invalid amount' });
  }
  
  // Fetch current profile
  const { data: profile, error: fetchError } = await supabase
    .from('profiles')
    .select('preferences')
    .eq('id', clerkId)
    .single();
    
  if (fetchError || !profile) {
    return res.status(404).json({ status: 404, message: 'Profile not found' });
  }
  
  // Update sparks (stored in preferences.sparks)
  const currentSparks = Number(profile.preferences?.sparks || 0);
  const updatedPreferences = seedPreferences({
    ...profile.preferences,
    sparks: currentSparks + amount,
  });
  
  const { data, error } = await supabase
    .from('profiles')
    .update({ preferences: updatedPreferences })
    .eq('id', clerkId)
    .select('*')
    .single();
    
  if (error) return res.status(400).json({ status: 400, message: error.message });
  
  res.json({ status: 200, user: enrichProfile(data) });
});

router.get('/stats', async (req, res) => {
  const session = ensureClerkSession(req, res);
  if (!session) return;
  const { clerkId } = session;

  try {
    const { data: profile, error: profileError } = await supabase
      .from('profiles')
      .select('preferences')
      .eq('id', clerkId)
      .single();

    if (profileError || !profile) {
      return res.status(404).json({ status: 404, message: 'Profile not found' });
    }

    const [{ currentStreak, longestStreak }, { count, error: countError }] = await Promise.all([
      calculateStreaks(supabase, clerkId),
      supabase
        .from('routine_completions')
        .select('id', { count: 'exact', head: true })
        .eq('user_id', clerkId),
    ]);

    if (countError) {
      throw countError;
    }
    const totalCompletions = typeof count === 'number' ? count : 0;

    const xp = Number(profile.preferences?.xp ?? 0);
    const sparks = Number(profile.preferences?.sparks ?? 0);
    const stats = {
      xp,
      sparks,
      level: levelFromXp(xp),
      currentStreak,
      longestStreak,
      totalCompletions,
    };

    const updatedPreferences = seedPreferences({
      ...profile.preferences,
      ...stats,
    });

    await supabase
      .from('profiles')
      .update({ preferences: updatedPreferences })
      .eq('id', clerkId);

    res.json({ status: 200, stats });
  } catch (error) {
    console.error('[USER_STATS]', error);
    const message = error instanceof Error ? error.message : 'Failed to compute stats';
    res.status(500).json({ status: 500, message: 'Failed to compute stats', details: message });
  }
});

export default router;