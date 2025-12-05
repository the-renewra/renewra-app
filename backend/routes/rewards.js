import express from 'express';
import { createClient } from '@supabase/supabase-js';
import { levelFromXp } from '../utils/stats.mjs';

const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY);

const router = express.Router();


// GET /api/rewards
router.get('/', async (req, res) => {
  const clerkId = req.auth?.userId;
  if (!clerkId) {
    return res.status(401).json({ status: 401, message: 'Not authenticated' });
  }

  try {
    const [{ data: rewards, error: rewardsError }, { data: redemptions, error: redemptionsError }] = await Promise.all([
      supabase.from('rewards').select('*'),
      supabase
        .from('reward_redemptions')
        .select('reward_id, created_at')
        .eq('user_id', clerkId),
    ]);

    if (rewardsError) {
      throw rewardsError;
    }
    if (redemptionsError) {
      throw redemptionsError;
    }

    const redeemedMap = new Map();
    (redemptions || []).forEach((entry) => {
      redeemedMap.set(entry.reward_id, entry);
    });

    const mappedRewards = (rewards || []).map((reward) => {
      const redemption = redeemedMap.get(reward.id);
      const cost = Number(reward.unlock_criteria?.sparks ?? reward.cost ?? 0);
      return {
        id: reward.id,
        title: reward.title,
        description: reward.description,
        type: reward.type || 'badge',
        cost,
        icon: reward.icon || '🎁',
        unlocked: Boolean(redemption),
        unlockedAt: redemption?.created_at || null,
      };
    });

    res.json({ status: 200, rewards: mappedRewards });
  } catch (error) {
    console.error('[REWARDS_FETCH]', error);
    const message = error instanceof Error ? error.message : 'Failed to load rewards';
    res.status(500).json({ status: 500, message });
  }
});

// POST /api/rewards/redeem
router.post('/redeem', async (req, res) => {
  const clerkId = req.auth?.userId;
  if (!clerkId) {
    return res.status(401).json({ status: 401, message: 'Not authenticated' });
  }

  const { reward_id } = req.body;
  if (!reward_id) {
    return res.status(400).json({ status: 400, message: 'reward_id is required' });
  }

  try {
    const [{ data: reward, error: rewardError }, { data: profile, error: profileError }] = await Promise.all([
      supabase
        .from('rewards')
        .select('id, title, description, unlock_criteria, cost, type, icon')
        .eq('id', reward_id)
        .single(),
      supabase
        .from('profiles')
        .select('preferences')
        .eq('id', clerkId)
        .single(),
    ]);

    if (rewardError || !reward) {
      return res.status(404).json({ status: 404, message: 'Reward not found' });
    }
    if (profileError || !profile) {
      return res.status(404).json({ status: 404, message: 'Profile not found' });
    }

    const { data: existingRedemption } = await supabase
      .from('reward_redemptions')
      .select('id')
      .eq('user_id', clerkId)
      .eq('reward_id', reward_id)
      .limit(1);

    if (existingRedemption && existingRedemption.length > 0) {
      return res.status(400).json({ status: 400, message: 'Already redeemed' });
    }

    const cost = Number(reward.unlock_criteria?.sparks ?? reward.cost ?? 0);
    const xp = Number(profile.preferences?.xp ?? 0);
    const currentSparks = Number(profile.preferences?.sparks ?? 0);

    if (currentSparks < cost) {
      return res.status(400).json({ status: 400, message: 'Not enough sparks' });
    }

    const { data: redemption, error: redemptionError } = await supabase
      .from('reward_redemptions')
      .insert({ user_id: clerkId, reward_id })
      .select('*')
      .single();

    if (redemptionError) {
      throw redemptionError;
    }

    const updatedPreferences = {
      ...(profile.preferences || {}),
      sparks: currentSparks - cost,
      xp,
      level: Number(profile.preferences?.level ?? levelFromXp(xp)),
      lastRedeemedRewardId: reward_id,
      lastRedeemedAt: new Date().toISOString(),
    };

    await supabase
      .from('profiles')
      .update({ preferences: updatedPreferences })
      .eq('id', clerkId);

    res.json({
      status: 200,
      redemption,
      reward: {
        id: reward.id,
        title: reward.title,
        description: reward.description,
        type: reward.type || 'badge',
        cost,
        icon: reward.icon || '🎁',
        unlocked: true,
        unlockedAt: redemption?.created_at || null,
      },
      stats: {
        xp,
        level: updatedPreferences.level,
        sparks: updatedPreferences.sparks,
      },
    });
  } catch (error) {
    console.error('[REWARD_REDEEM]', error);
    const message = error instanceof Error ? error.message : 'Failed to redeem reward';
    res.status(400).json({ status: 400, message });
  }
});

export default router;
