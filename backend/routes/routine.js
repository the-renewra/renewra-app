import express from 'express';
import { createClient } from '@supabase/supabase-js';
import { levelFromXp, calculateStreaks } from '../utils/stats.mjs';

const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY);

const router = express.Router();
const DEFAULT_XP_REWARD = 10;
const DEFAULT_SPARKS_REWARD = 5;

// GET /api/routine
router.get('/', async (req, res) => {
  const clerkId = req.auth?.userId;
  if (!clerkId) {
    return res.status(401).json({ status: 401, message: 'Not authenticated' });
  }

  try {
    const since = new Date();
    since.setDate(since.getDate() - 1);

    const [{ data: routines, error: routinesError }, { data: completions, error: completionsError }] = await Promise.all([
      supabase
        .from('routines')
        .select('*')
        .eq('is_active', true),
      supabase
        .from('routine_completions')
        .select('routine_id, completed_at')
        .eq('user_id', clerkId)
        .gte('completed_at', since.toISOString()),
    ]);

    if (routinesError) {
      throw routinesError;
    }
    if (completionsError) {
      throw completionsError;
    }

    const todayKey = new Date().toISOString().slice(0, 10);
    const todaysCompletions = new Map();
    (completions || []).forEach((entry) => {
      if (entry.completed_at?.slice(0, 10) === todayKey) {
        todaysCompletions.set(entry.routine_id, entry.completed_at);
      }
    });

    const mappedRoutines = (routines || []).map((r) => ({
      id: r.id,
      title: r.title,
      description: r.description,
      category: r.category || 'health',
      createdAt: r.created_at,
      updatedAt: r.updated_at || r.created_at,
      completed: todaysCompletions.has(r.id),
      completedAt: todaysCompletions.get(r.id) || null,
    }));

    res.json({ status: 200, routines: mappedRoutines });
  } catch (error) {
    console.error('[ROUTINES_FETCH]', error);
    const message = error instanceof Error ? error.message : 'Failed to load routines';
    res.status(500).json({ status: 500, message });
  }
});

// POST /api/routine/complete
router.post('/complete', async (req, res) => {
  const clerkId = req.auth?.userId;
  if (!clerkId) {
    return res.status(401).json({ status: 401, message: 'Not authenticated' });
  }

  const { routine_id, timestamp } = req.body;
  if (!routine_id) {
    return res.status(400).json({ status: 400, message: 'routine_id is required' });
  }

  const completedAt = timestamp || new Date().toISOString();
  const xp = DEFAULT_XP_REWARD;
  const sparks = DEFAULT_SPARKS_REWARD;

  try {
    const { data: completion, error: completionError } = await supabase
      .from('routine_completions')
      .insert({ user_id: clerkId, routine_id, completed_at: completedAt, xp, sparks })
      .select('*')
      .single();

    if (completionError) {
      throw completionError;
    }

    const { data: profile, error: profileError } = await supabase
      .from('profiles')
      .select('preferences')
      .eq('id', clerkId)
      .single();

    if (profileError || !profile) {
      return res.status(404).json({ status: 404, message: 'Profile not found' });
    }

    const nextXP = Number(profile.preferences?.xp ?? 0) + xp;
    const nextSparks = Number(profile.preferences?.sparks ?? 0) + sparks;
    const totalCompletions = Number(profile.preferences?.totalCompletions ?? 0) + 1;
    const streaks = await calculateStreaks(supabase, clerkId);

    const updatedPreferences = {
      ...(profile.preferences || {}),
      xp: nextXP,
      sparks: nextSparks,
      level: levelFromXp(nextXP),
      currentStreak: streaks.currentStreak,
      longestStreak: streaks.longestStreak,
      totalCompletions,
      lastRoutineId: routine_id,
      lastRoutineCompletedAt: completedAt,
    };

    await supabase
      .from('profiles')
      .update({ preferences: updatedPreferences })
      .eq('id', clerkId);

    res.json({
      status: 200,
      completion,
      rewards: { xp, sparks },
      stats: {
        xp: updatedPreferences.xp,
        sparks: updatedPreferences.sparks,
        level: updatedPreferences.level,
        currentStreak: updatedPreferences.currentStreak,
        longestStreak: updatedPreferences.longestStreak,
        totalCompletions: updatedPreferences.totalCompletions,
      },
    });
  } catch (error) {
    console.error('[ROUTINE_COMPLETE]', error);
    const message = error instanceof Error ? error.message : 'Failed to log routine';
    res.status(400).json({ status: 400, message });
  }
});

export default router;
