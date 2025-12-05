// src/features/rewards/Rewards.tsx
import React, { useState } from 'react';
import { EscapeActions } from '@/components/EscapeActions';
import { Reward } from '@/lib/db';
import { useApp } from '@/contexts/AppContext';

export default function Rewards() {
  const { rewards, user, unlockReward, isLoading, refreshData } = useApp();
  const [unlocking, setUnlocking] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const userSparks = user?.sparks ?? 0;

  // Runtime validation: log unexpected state or errors in dev
  React.useEffect(() => {
    if (process.env.NODE_ENV === 'development') {
      if (!user) {
        // Rewards page should never render without user
        // eslint-disable-next-line no-console
        console.warn('Rewards: user is null');
      }
      if (error) {
        // eslint-disable-next-line no-console
        console.error('Rewards error surfaced:', error);
      }
    }
  }, [user, error]);

  const handleUnlock = async (rewardId: string) => {
    setUnlocking(rewardId);
    setError(null);
    try {
      if (!user) throw new Error('User not found');
      await unlockReward(rewardId);
      await refreshData();
    } catch (e: any) {
      setError(e.message || 'Failed to unlock reward');
    }
    setUnlocking(null);
  };

  return (
    <div className="max-w-2xl mx-auto p-6">
      <h1 className="text-2xl font-bold mb-4">Your Rewards</h1>
      {error && (
        <div className="mb-2">
          <EscapeActions onRetry={() => unlocking && handleUnlock(unlocking)} />
        </div>
      )}
      <div className="mb-4">Sparks: <span className="font-bold">{userSparks}</span></div>
      {isLoading ? (
        <div>Loading rewards...</div>
      ) : (
        <ul>
          {rewards.length === 0 && <li>No rewards found.</li>}
          {rewards.map(reward => (
            <li key={reward.id} className="mb-3 flex items-center gap-3 p-2 border rounded">
              <span className="text-2xl">{reward.icon}</span>
              <span className="font-semibold">{reward.title}</span>
              <span className="text-xs text-muted-foreground">[{reward.type}]</span>
              <span className="ml-auto">
                {reward.unlocked ? (
                  <span className="text-green-600">Unlocked</span>
                ) : (
                  <button
                    className="bg-yellow-600 text-white px-3 py-1 rounded disabled:opacity-50"
                    disabled={userSparks < reward.cost || unlocking === reward.id}
                    onClick={() => handleUnlock(reward.id)}
                  >
                    {unlocking === reward.id ? 'Unlocking...' : `Unlock (${reward.cost} sparks)`}
                  </button>
                )}
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
