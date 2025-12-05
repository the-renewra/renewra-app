import { useState, useEffect, useCallback } from 'react';
import { motion } from 'framer-motion';
import { Settings, Bell, Palette, Download, LogOut, ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Navigation } from '@/components/Navigation';
import { PhoenixMascot } from '@/components/PhoenixMascot';
import { CentralErrorBoundary } from '@/components/CentralErrorBoundary';
import { SparkCounter } from '@/components/SparkIcon';
import { useApp } from '@/contexts/AppContext';
import { useClerk } from '@clerk/clerk-react';
import { cn } from '@/lib/utils';
import { toast } from '@/components/ui/sonner';

export default function Profile() {
  const { user, isLoading, refreshData, clearCacheAndRefresh, profileIssue } = useApp();
  const { signOut } = useClerk();
  const [showSettings, setShowSettings] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Robust data load with error handling
  const loadData = useCallback(async () => {
    setError(null);
    try {
      await refreshData();
    } catch (err: any) {
      if (err?.message?.includes('sign in')) {
        setError('Session expired. Please log in again.');
      } else {
        setError('Failed to load profile. Please check your connection and try again.');
      }
      toast.error('Failed to load profile.');
    }
  }, [refreshData]);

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

  if (!user || !user.preferences) {
    return (
      <CentralErrorBoundary
        error={!user ? "Session expired or failed to load user. Please log in again." : "Profile data incomplete. Please retry, re-onboard, or logout."}
        onRetry={loadData}
        onReonboard={() => { window.location.href = '/onboarding'; }}
        onClearCache={async () => { if (window.confirm('Clear all local cache and reload?')) { await clearCacheAndRefresh(); } }}
        onLogout={async () => { await signOut(); window.location.href = '/auth'; }}
      >
        <PhoenixMascot level={1} size="lg" showLevel={false} />
      </CentralErrorBoundary>
    );
  }

  useEffect(() => {
    if (!isLoading && !user) {
      setError('Session expired or failed to load user. Please log in again.');
    }
  }, [isLoading, user]);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ duration: 2, repeat: Infinity, ease: 'linear' }}
        >
          <PhoenixMascot level={1} size="lg" showLevel={false} />
        </motion.div>
      </div>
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

  const stats = [
    { label: 'Member since', value: user.createdAt ? new Date(user.createdAt).toLocaleDateString() : '' },
    { label: 'Reset Cycle', value: user.preferences?.resetCycle ? user.preferences.resetCycle.split('-').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ') : '' },
    { label: 'Intensity', value: user.preferences?.intensity ? ['Gentle', 'Easy', 'Moderate', 'Challenging', 'Intense'][user.preferences.intensity - 1] : '' },
  ];

  return (
    <div className="min-h-screen bg-background pb-20">
      {/* Header */}
      <header className="bg-gradient-to-b from-primary/20 to-background pt-12 pb-8 px-4">
        <div className="max-w-lg mx-auto text-center">
          <PhoenixMascot level={user.level} size="lg" />
          <h1 className="text-2xl font-bold text-foreground mt-4">{user.name}</h1>
          <p className="text-muted-foreground">Level {user.level} Renewra Member</p>
          <div className="flex justify-center mt-4">
            <SparkCounter count={user.sparks} />
          </div>
        </div>
      </header>

      {/* Content */}
      <main className="max-w-lg mx-auto px-4 py-6 space-y-6">
        {/* Focus Areas */}
        <section className="bg-card rounded-2xl p-6 shadow-card">
          <h2 className="font-bold text-foreground mb-4">Focus Areas</h2>
          <div className="flex flex-wrap gap-2">
            {user.preferences.focusAreas && user.preferences.focusAreas.map(area => (
              <span
                key={area}
                className="px-3 py-1 bg-primary/10 text-primary rounded-full text-sm font-medium capitalize"
              >
                {area}
              </span>
            ))}
          </div>
        </section>

        {/* Stats */}
        <section className="bg-card rounded-2xl p-6 shadow-card">
          <h2 className="font-bold text-foreground mb-4">Profile Info</h2>
          <div className="space-y-3">
            {stats.map(stat => (
              <div key={stat.label} className="flex items-center justify-between">
                <span className="text-muted-foreground">{stat.label}</span>
                <span className="font-medium text-foreground">{stat.value}</span>
              </div>
            ))}
          </div>
        </section>

        {/* Settings Menu */}
        <section className="bg-card rounded-2xl overflow-hidden shadow-card">
          <h2 className="font-bold text-foreground p-6 pb-4">Settings</h2>
          <div className="divide-y divide-border">
            {menuItems.map(item => (
              <motion.button
                key={item.label}
                whileTap={{ scale: 0.98 }}
                onClick={item.action}
                className="w-full flex items-center justify-between p-4 hover:bg-muted/50 transition-colors"
              >
                <div className="flex items-center gap-3">
                  <item.icon className="w-5 h-5 text-muted-foreground" />
                  <span className="text-foreground">{item.label}</span>
                </div>
                <div className="flex items-center gap-2">
                  {item.value && (
                    <span className="text-sm text-muted-foreground">{item.value}</span>
                  )}
                  <ChevronRight className="w-4 h-4 text-muted-foreground" />
                </div>
              </motion.button>
            ))}
          </div>
        </section>

        {/* Danger Zone */}
        <section className="space-y-3">
          <Button
            variant="outline"
            className="w-full justify-start text-destructive hover:text-destructive hover:bg-destructive/10"
            onClick={() => signOut()}
          >
            <LogOut className="w-4 h-4 mr-2" />
            Sign Out
          </Button>
        </section>

        {/* Version */}
        <p className="text-center text-sm text-muted-foreground">
          Renewra v1.0.0
        </p>
      </main>

      <Navigation />
    </div>
  );
}
