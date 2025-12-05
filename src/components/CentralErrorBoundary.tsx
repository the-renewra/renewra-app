import React from 'react';
import { PhoenixMascot } from './PhoenixMascot';
import { EscapeActions } from './EscapeActions';

// Defensive mascot wrapper: always renders a valid mascot, never throws
export function DefensiveMascot({ level, ...props }: { level?: any; [key: string]: any }) {
  let safeLevel = 1;
  if (typeof level === 'number' && Number.isFinite(level) && level > 0) safeLevel = level;
  else if (typeof level === 'string' && !isNaN(Number(level)) && Number(level) > 0) safeLevel = Number(level);
  return <PhoenixMascot level={safeLevel} {...props} />;
}

interface ErrorBoundaryProps {
  error: string;
  onRetry?: () => void;
  onReonboard?: () => void;
  onClearCache?: () => void;
  onLogout?: () => void;
  children?: React.ReactNode;
}

export function CentralErrorBoundary({ error, onRetry, onReonboard, onClearCache, onLogout, children }: ErrorBoundaryProps) {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-background px-4 text-center">
      <h2 className="mt-6 text-xl font-bold text-red-600">{error}</h2>
      <EscapeActions onRetry={onRetry} onReonboard={onReonboard} onClearCache={onClearCache} onLogout={onLogout} />
      <DefensiveMascot size="lg" showLevel={false} />
      {children}
    </div>
  );
}
