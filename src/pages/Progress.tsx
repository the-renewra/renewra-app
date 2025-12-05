import { useState, useEffect, useCallback } from 'react';
import { motion } from 'framer-motion';
import { Share2, TrendingUp, Target, Calendar } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Navigation } from '@/components/Navigation';
import { PhoenixMascot } from '@/components/PhoenixMascot';
import { CentralErrorBoundary } from '@/components/CentralErrorBoundary';
import { SparkCounter } from '@/components/SparkIcon';
import { StreakDisplay } from '@/components/StreakDisplay';
import { LevelProgress } from '@/components/LevelProgress';
import { ProgressSkeleton } from '@/components/skeletons/ProgressSkeleton';
import { useApp } from '@/contexts/AppContext';
import { getProgressHistory, ProgressEntry } from '@/lib/db';
import { cn } from '@/lib/utils';
import { useClerk } from '@clerk/clerk-react';
import { toast } from '@/components/ui/sonner';

export default function Progress() {
  const { user, routines, isLoading, refreshData, clearCacheAndRefresh, profileIssue } = useApp();
  const { signOut } = useClerk();
  const [history, setHistory] = useState<ProgressEntry[]>([]);
  const [selectedTab, setSelectedTab] = useState<'overview' | 'stats' | 'map'>('overview');
  const [error, setError] = useState<string | null>(null);

  // Robust data load with error handling
  const loadData = useCallback(async () => {
    setError(null);
    try {
      await refreshData();
      getProgressHistory(30).then(setHistory);
    } catch (err: any) {
      if (err?.message?.includes('sign in')) {
        setError('Session expired. Please log in again.');
      } else {
        setError('Failed to load progress. Please check your connection and try again.');
      }
      toast.error('Failed to load progress.');
    }
  }, [refreshData]);

  useEffect(() => {
    if (!isLoading && !user) {
      setError('Session expired or failed to load user. Please log in again.');
    } else if (!isLoading) {
      getProgressHistory(30).then(setHistory);
    }
  }, [isLoading, user]);

  if (isLoading) {
    return <ProgressSkeleton />;
  }

  if (profileIssue) {
    return (
      <CentralErrorBoundary
        error={profileIssue.message}
        onRetry={loadData}
        onReonboard={profileIssue.status === 403 || profileIssue.status === 404 ? () => { window.location.href = '/onboarding'; } : undefined}
        onClearCache={async () => { if (window.confirm('Clear all local cache and reload?')) { await clearCacheAndRefresh(); } }}
        onLogout={profileIssue.status === 401 ? async () => { await signOut(); window.location.href = '/auth'; } : undefined}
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

  if (!user) {
    return null; // Will redirect via router
  }

  const handleShare = async () => {
    if (!user) return;
    
    const shareData = {
      title: 'Renewra Progress',
      text: `I sparked Level ${user.level} in Renewra! 🔥 Join me in the seasonal reset challenge. #SeasonalReset #Renewra`,
      url: window.location.origin,
    };

    try {
      if (navigator.share) {
        await navigator.share(shareData);
      } else {
        await navigator.clipboard.writeText(`${shareData.text}\n${shareData.url}`);
        alert('Copied to clipboard!');
      }
    } catch (error) {
      console.log('Share failed:', error);
    }
  };

  if (!user) return null;

  const completedToday = routines.filter(r => {
    if (!r.completedAt) return false;
    const today = new Date().toISOString().split('T')[0];
    return r.completedAt.startsWith(today);
  }).length;

  const totalCompleted = routines.filter(r => r.completed).length;
  const totalXp = user.xp;
  const totalSparks = user.sparks;

  // Level milestones for the map
  const milestones = [
    { level: 1, title: 'Spark Ignited', icon: '✨', unlocked: user.level >= 1 },
    { level: 5, title: 'Rising Phoenix', icon: '🔥', unlocked: user.level >= 5 },
    { level: 10, title: 'Flame Master', icon: '🌟', unlocked: user.level >= 10 },
    { level: 15, title: 'Blaze Runner', icon: '⚡', unlocked: user.level >= 15 },
    { level: 20, title: 'Golden Phoenix', icon: '👑', unlocked: user.level >= 20 },
  ];

  return (
    <div className="min-h-screen bg-background pb-20">
      {/* Header */}
      <header className="bg-gradient-to-b from-primary/20 to-background pt-8 pb-6 px-4">
        <div className="max-w-lg mx-auto">
          <div className="flex items-center justify-between mb-6">
            <h1 className="text-2xl font-bold text-foreground">Progress</h1>
            <Button variant="outline" size="sm" onClick={handleShare}>
              <Share2 className="w-4 h-4 mr-2" />
              Share
            </Button>
          </div>

          {/* Phoenix with level */}
          <div className="flex flex-col items-center">
            <PhoenixMascot level={user.level} size="xl" />
            <div className="mt-4 w-full max-w-xs">
              <LevelProgress level={user.level} xp={user.xp} />
            </div>
          </div>
        </div>
      </header>

      {/* Tabs */}
      <div className="sticky top-0 z-40 bg-background border-b border-border">
        <div className="max-w-lg mx-auto px-4">
          <div className="flex">
            {[
              { id: 'overview', label: 'Overview', icon: TrendingUp },
              { id: 'stats', label: 'Stats', icon: Target },
              { id: 'map', label: 'Level Map', icon: Calendar },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setSelectedTab(tab.id as any)}
                className={cn(
                  'flex-1 flex items-center justify-center gap-2 py-4 border-b-2 transition-colors',
                  selectedTab === tab.id
                    ? 'border-primary text-primary'
                    : 'border-transparent text-muted-foreground hover:text-foreground'
                )}
              >
                <tab.icon className="w-4 h-4" />
                <span className="text-sm font-medium">{tab.label}</span>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Content */}
      <main className="max-w-lg mx-auto px-4 py-6">
        {selectedTab === 'overview' && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="space-y-6"
          >
            {/* Streak */}
            <div className="bg-card rounded-2xl p-6 shadow-card">
              <h3 className="font-bold text-foreground mb-4">Your Streak</h3>
              <StreakDisplay
                currentStreak={user.currentStreak}
                longestStreak={user.longestStreak}
              />
            </div>

            {/* Quick Stats */}
            <div className="grid grid-cols-2 gap-4">
              <div className="bg-card rounded-2xl p-4 shadow-card text-center">
                <SparkCounter count={totalSparks} showLabel={false} size="lg" />
                <p className="text-sm text-muted-foreground mt-2">Total Sparks</p>
              </div>
              <div className="bg-card rounded-2xl p-4 shadow-card text-center">
                <p className="text-3xl font-bold text-level">{totalXp}</p>
                <p className="text-sm text-muted-foreground mt-2">Total XP</p>
              </div>
            </div>

            {/* Today's Progress */}
            <div className="bg-card rounded-2xl p-6 shadow-card">
              <h3 className="font-bold text-foreground mb-4">Today</h3>
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Routines completed</span>
                <span className="font-bold text-primary">{completedToday}</span>
              </div>
            </div>
          </motion.div>
        )}

        {selectedTab === 'stats' && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="space-y-6"
          >
            {/* Stats Grid */}
            <div className="grid grid-cols-2 gap-4">
              {[
                { label: 'Total Routines', value: totalCompleted, color: 'text-primary' },
                { label: 'Current Level', value: user.level, color: 'text-level' },
                { label: 'Current Streak', value: `${user.currentStreak} days`, color: 'text-streak' },
                { label: 'Best Streak', value: `${user.longestStreak} days`, color: 'text-accent' },
              ].map((stat, index) => (
                <motion.div
                  key={stat.label}
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: index * 0.1 }}
                  className="bg-card rounded-2xl p-4 shadow-card"
                >
                  <p className={cn('text-2xl font-bold', stat.color)}>{stat.value}</p>
                  <p className="text-sm text-muted-foreground">{stat.label}</p>
                </motion.div>
              ))}
            </div>

            {/* Category Breakdown */}
            <div className="bg-card rounded-2xl p-6 shadow-card">
              <h3 className="font-bold text-foreground mb-4">By Category</h3>
              {['health', 'career', 'learning', 'habits'].map((category) => {
                const count = routines.filter(r => r.category === category && r.completed).length;
                const total = routines.filter(r => r.category === category).length;
                const percent = total > 0 ? (count / total) * 100 : 0;
                
                return (
                  <div key={category} className="mb-4 last:mb-0">
                    <div className="flex items-center justify-between text-sm mb-1">
                      <span className="capitalize text-foreground">{category}</span>
                      <span className="text-muted-foreground">{count}/{total}</span>
                    </div>
                    <div className="h-2 bg-muted rounded-full overflow-hidden">
                      <motion.div
                        className="h-full bg-primary rounded-full"
                        initial={{ width: 0 }}
                        animate={{ width: `${percent}%` }}
                        transition={{ duration: 0.5, delay: 0.2 }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </motion.div>
        )}

        {selectedTab === 'map' && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="space-y-4"
          >
            <p className="text-center text-muted-foreground mb-6">
              Your journey to becoming a Golden Phoenix
            </p>
            
            {/* Level Map */}
            <div className="relative">
              {/* Connecting line */}
              <div className="absolute left-8 top-0 bottom-0 w-0.5 bg-border" />
              
              {milestones.map((milestone, index) => (
                <motion.div
                  key={milestone.level}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: index * 0.1 }}
                  className={cn(
                    'relative flex items-center gap-4 p-4 ml-4 mb-4',
                    milestone.unlocked ? 'opacity-100' : 'opacity-50'
                  )}
                >
                  {/* Node */}
                  <div
                    className={cn(
                      'absolute left-0 w-8 h-8 rounded-full flex items-center justify-center -ml-4',
                      milestone.unlocked
                        ? 'bg-primary text-primary-foreground'
                        : 'bg-muted text-muted-foreground'
                    )}
                  >
                    <span className="text-sm">{milestone.icon}</span>
                  </div>
                  
                  {/* Content */}
                  <div className={cn(
                    'flex-1 bg-card rounded-xl p-4 ml-6',
                    milestone.unlocked && 'shadow-card'
                  )}>
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="font-bold text-foreground">{milestone.title}</p>
                        <p className="text-sm text-muted-foreground">Level {milestone.level}</p>
                      </div>
                      {milestone.unlocked && user.level === milestone.level && (
                        <span className="text-xs bg-primary/20 text-primary px-2 py-1 rounded-full">
                          Current
                        </span>
                      )}
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>
          </motion.div>
        )}
      </main>

      <Navigation />
    </div>
  );
}
