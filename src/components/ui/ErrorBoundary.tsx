import React from "react";
import { CentralErrorBoundary } from '@/components/CentralErrorBoundary';
import { PhoenixMascot } from '@/components/PhoenixMascot';
import { track } from '@/lib/tracking';

export class ErrorBoundary extends React.Component<{
  children: React.ReactNode;
}, { hasError: boolean }> {
  constructor(props: any) {
    super(props);
    this.state = { hasError: false };
  }
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  componentDidCatch(error: any, info: any) {
    // You can log error to a service here
    // eslint-disable-next-line no-console
    console.error('Global error boundary caught:', error, info);
    const message = error instanceof Error ? error.message : String(error);
    track('error_boundary_triggered', { message });
  }
  render() {
    if (this.state.hasError) {
      return (
        <CentralErrorBoundary
          error="Something went wrong. Please refresh or re-onboard."
          onRetry={() => window.location.reload()}
          onReonboard={() => { window.location.href = '/onboarding'; }}
          onClearCache={() => {
            if (window.confirm('Clear local data and reload?')) {
              localStorage.clear();
              indexedDB.databases?.().then((dbs) => dbs?.forEach(db => db.name && indexedDB.deleteDatabase(db.name!)));
              window.location.reload();
            }
          }}
          onLogout={() => { window.location.href = '/auth'; }}
        >
          <PhoenixMascot level={1} size="lg" showLevel={false} />
        </CentralErrorBoundary>
      );
    }
    return this.props.children;
  }
}
