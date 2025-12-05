import React from 'react';

interface EscapeActionsProps {
  onRetry?: () => void;
  onReonboard?: () => void;
  onClearCache?: () => void;
  onLogout?: () => void;
  loading?: boolean;
}

export function EscapeActions({ onRetry, onReonboard, onClearCache, onLogout, loading }: EscapeActionsProps) {
  // Hard reset: clear all storage and reload
  const hardReset = () => {
    try {
      localStorage.clear();
      sessionStorage.clear();
      indexedDB.databases && indexedDB.databases().then(dbs => dbs.forEach(db => indexedDB.deleteDatabase(db.name)));
    } catch (e) {}
    window.location.reload();
  };
  const handleClick = (custom?: () => void, fallback?: () => void) => () => {
    if (loading) return;
    try {
      if (typeof custom === 'function') {
        custom();
        return;
      }
      if (typeof fallback === 'function') {
        fallback();
      } else {
        hardReset();
      }
    } catch (error) {
      console.error('[EscapeActions] handler failed', error);
      hardReset();
    }
  };
  return (
    <div className="mt-6 flex flex-col gap-3 w-full max-w-xs mx-auto">
      {onRetry && (
        <button
          aria-label="Retry"
          title="Retry"
          className="bg-primary text-primary-foreground rounded px-4 py-2 font-semibold hover:bg-primary/90 transition"
          onClick={handleClick(onRetry, hardReset)}
          disabled={loading}
        >
          Retry
        </button>
      )}
      {onReonboard && (
        <button
          aria-label="Re-onboard"
          title="Re-onboard"
          className="bg-accent text-accent-foreground rounded px-4 py-2 font-semibold border border-border hover:bg-accent/80 transition"
          onClick={handleClick(onReonboard, () => { hardReset(); window.location.href = '/onboarding'; })}
          disabled={loading}
        >
          Re-onboard
        </button>
      )}
      {onClearCache && (
        <button
          aria-label="Clear Cache"
          title="Clear Cache"
          className="bg-destructive text-destructive-foreground rounded px-4 py-2 font-semibold border border-border hover:bg-destructive/80 transition"
          onClick={handleClick(onClearCache)}
          disabled={loading}
        >
          Clear Cache
        </button>
      )}
      {onLogout && (
        <button
          aria-label="Logout"
          title="Logout"
          className="bg-muted text-muted-foreground rounded px-4 py-2 font-semibold border border-border hover:bg-muted/80 transition"
          onClick={handleClick(onLogout, () => { hardReset(); window.location.href = '/auth'; })}
          disabled={loading}
        >
          Logout
        </button>
      )}
    </div>
  );
}
