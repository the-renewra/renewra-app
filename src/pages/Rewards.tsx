import { useState } from 'react';
import { useClerk } from '@clerk/clerk-react';
import { toast } from '@/components/ui/sonner';
import { motion, AnimatePresence } from 'framer-motion';
import { Lock, Check, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { CentralErrorBoundary } from '@/components/CentralErrorBoundary';
import { Navigation } from '@/components/Navigation';
import { SparkCounter, SparkIcon } from '@/components/SparkIcon';
import { BadgeUnlock } from '@/components/BadgeUnlock';
import { PhoenixMascot } from '@/components/PhoenixMascot';
import { useApp } from '@/contexts/AppContext';
import { Reward } from '@/lib/db';
import { cn } from '@/lib/utils';
import { RewardsSkeleton } from '@/components/skeletons/RewardsSkeleton';


export default function Rewards() {
  const { user, rewards, unlockReward, clearCacheAndRefresh, profileIssue, isLoading } = useApp();
  const [selectedReward, setSelectedReward] = useState<Reward | null>(null);
  const [showConfirm, setShowConfirm] = useState(false);
  const [showUnlock, setShowUnlock] = useState(false);
  const [unlockedReward, setUnlockedReward] = useState<Reward | null>(null);
  const [isUnlocking, setIsUnlocking] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { signOut } = useClerk();

  if (isLoading) {
    return <RewardsSkeleton />;
  }

  if (profileIssue) {
    return (
      <CentralErrorBoundary
        error={profileIssue.message}
        onReonboard={profileIssue.status === 403 || profileIssue.status === 404 ? () => { window.location.href = '/onboarding'; } : undefined}
        onLogout={profileIssue.status === 401 ? async () => { await signOut(); window.location.href = '/auth'; } : undefined}
        onRetry={() => window.location.reload()}
        onClearCache={async () => { if (window.confirm('Clear all local cache and reload?')) { await clearCacheAndRefresh(); } }}
      >
        <PhoenixMascot level={1} size="lg" showLevel={false} />
      </CentralErrorBoundary>
    );
  }

  if (!user) {
    return (
      <CentralErrorBoundary
        error="Session expired or failed to load user. Please log in again."
        onRetry={() => window.location.reload()}
        onReonboard={() => { window.location.href = '/onboarding'; }}
        onClearCache={async () => { if (window.confirm('Clear all local cache and reload?')) { await clearCacheAndRefresh(); } }}
        onLogout={async () => { await signOut(); window.location.href = '/auth'; }}
      >
        <PhoenixMascot level={1} size="lg" showLevel={false} />
      </CentralErrorBoundary>
    );
  }

  const handleRewardClick = (reward: Reward) => {
    if (reward.unlocked) return;
    setError(null);
    setSelectedReward(reward);
    setShowConfirm(true);
  };

  const handleUnlock = async () => {
    if (!selectedReward) return;
    
    if (user.sparks < selectedReward.cost) {
      setError('Not enough Sparks!');
      return;
    }

    setIsUnlocking(true);
    try {
      await unlockReward(selectedReward.id);
      setShowConfirm(false);
      setUnlockedReward(selectedReward);
      setShowUnlock(true);
      setSelectedReward(null);
    } catch (err: any) {
      setError(err.message || 'Failed to unlock');
    } finally {
      setIsUnlocking(false);
    }
  };

  const groupedRewards = {
    themes: rewards.filter(r => r.type === 'theme'),
    badges: rewards.filter(r => r.type === 'badge'),
    packs: rewards.filter(r => r.type === 'pack'),
    avatars: rewards.filter(r => r.type === 'avatar'),
  };

  const RewardCard = ({ reward }: { reward: Reward }) => {
    const canAfford = user.sparks >= reward.cost;
    return (
      <motion.button
        whileHover={{ scale: 1.02 }}
        whileTap={{ scale: 0.98 }}
        onClick={() => handleRewardClick(reward)}
        className={cn(
          'relative bg-card rounded-2xl p-4 shadow-card text-center transition-all duration-200',
          reward.unlocked && 'ring-2 ring-success',
          !reward.unlocked && canAfford && 'hover:shadow-glow cursor-pointer',
          !reward.unlocked && !canAfford && 'opacity-60'
        )}
      >
        {/* Status badge */}
        {reward.unlocked && (
          <div className="absolute -top-2 -right-2 w-6 h-6 bg-success rounded-full flex items-center justify-center">
            <Check className="w-4 h-4 text-success-foreground" />
          </div>
        )}
        {!reward.unlocked && !canAfford && (
          <div className="absolute -top-2 -right-2 w-6 h-6 bg-muted rounded-full flex items-center justify-center">
            <Lock className="w-4 h-4 text-muted-foreground" />
          </div>
        )}

        {/* Icon */}
        <div className="text-4xl mb-2">{reward.icon}</div>
        {/* Title */}
        <h3 className="font-semibold text-foreground text-sm mb-1">{reward.title}</h3>
        {/* Cost */}
        {!reward.unlocked && (
          <div className="flex items-center justify-center gap-1 mt-2">
            <SparkIcon size="sm" animated={false} />
            <span className={cn(
              'text-sm font-bold',
              canAfford ? 'text-spark' : 'text-muted-foreground'
            )}>
              {reward.cost}
            </span>
          </div>
        )}
      </motion.button>
    );
  };

  return (
    <div className="min-h-screen bg-background pb-20">
      {/* Header */}
      <header className="sticky top-0 z-40 bg-background/80 backdrop-blur-lg border-b border-border">
        <div className="max-w-lg mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <h1 className="text-2xl font-bold text-foreground">Rewards</h1>
            <SparkCounter count={user.sparks} size="md" />
          </div>
        </div>
      </header>

      {/* Content */}
      <main className="max-w-lg mx-auto px-4 py-6 space-y-8">
        {/* Themes */}
        <section>
          <h2 className="text-lg font-bold text-foreground mb-4 flex items-center gap-2">
            🎨 Themes
          </h2>
          <div className="grid grid-cols-2 gap-4">
            {groupedRewards.themes.map(reward => (
              <RewardCard key={reward.id} reward={reward} />
            ))}
          </div>
        </section>

        {/* Badges */}
        <section>
          <h2 className="text-lg font-bold text-foreground mb-4 flex items-center gap-2">
            🏆 Badges
          </h2>
          <div className="grid grid-cols-2 gap-4">
            {groupedRewards.badges.map(reward => (
              <RewardCard key={reward.id} reward={reward} />
            ))}
          </div>
        </section>

        {/* Packs */}
        <section>
          <h2 className="text-lg font-bold text-foreground mb-4 flex items-center gap-2">
            📦 Packs
          </h2>
          <div className="grid grid-cols-2 gap-4">
            {groupedRewards.packs.map(reward => (
              <RewardCard key={reward.id} reward={reward} />
            ))}
          </div>
        </section>

        {/* Avatars */}
        <section>
          <h2 className="text-lg font-bold text-foreground mb-4 flex items-center gap-2">
            🔥 Avatars
          </h2>
          <div className="grid grid-cols-2 gap-4">
            {groupedRewards.avatars.map(reward => (
              <RewardCard key={reward.id} reward={reward} />
            ))}
          </div>
        </section>
      </main>

      {/* Confirmation Modal */}
      <AnimatePresence>
        {showConfirm && selectedReward && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-background/80 backdrop-blur-sm p-4"
            onClick={() => setShowConfirm(false)}
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="bg-card rounded-3xl p-6 shadow-glow max-w-sm w-full"
              onClick={e => e.stopPropagation()}
            >
              <button
                onClick={() => setShowConfirm(false)}
                className="absolute top-4 right-4 text-muted-foreground hover:text-foreground"
              >
                <X className="w-5 h-5" />
              </button>

              <div className="text-center">
                <div className="text-5xl mb-4">{selectedReward.icon}</div>
                <h2 className="text-xl font-bold text-foreground mb-2">
                  {selectedReward.title}
                </h2>
                <p className="text-muted-foreground mb-4">
                  {selectedReward.description}
                </p>

                <div className="flex items-center justify-center gap-2 mb-6 p-3 bg-muted/50 rounded-xl">
                  <SparkIcon size="md" />
                  <span className="text-xl font-bold text-spark">{selectedReward.cost}</span>
                  <span className="text-muted-foreground">Sparks</span>
                </div>

                {error && (
                  <p className="text-destructive text-sm mb-4">{error}</p>
                )}

                <div className="flex gap-3">
                  <Button
                    variant="outline"
                    className="flex-1"
                    onClick={() => setShowConfirm(false)}
                  >
                    Cancel
                  </Button>
                  <Button
                    variant="hero"
                    className="flex-1"
                    onClick={handleUnlock}
                    disabled={isUnlocking || user.sparks < selectedReward.cost}
                  >
                    {isUnlocking ? 'Unlocking...' : 'Unlock'}
                  </Button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Unlock Celebration */}
      <BadgeUnlock
        isOpen={showUnlock}
        onClose={() => {
          setShowUnlock(false);
          setUnlockedReward(null);
        }}
        badge={unlockedReward ? {
          title: unlockedReward.title,
          description: unlockedReward.description,
          icon: unlockedReward.icon,
        } : null}
      />

      <Navigation />
    </div>
  );
}
