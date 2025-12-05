import React, { useEffect, useState } from 'react';
import { useUser } from '@clerk/clerk-react';

export default function AuthGuard({ children }: { children: React.ReactNode }) {
  const { isLoaded, isSignedIn } = useUser();
  const [status, setStatus] = useState<{ ready: boolean; signedIn: boolean } | null>(null);

  useEffect(() => {
    const check = () => {
      setStatus({ ready: !!isLoaded, signedIn: !!isSignedIn });
      if (isLoaded && !isSignedIn) {
        // If Clerk finished loading and user not signed in -> go to landing
        if (location.pathname !== '/') {
          // use replace so back button isn't confusing
          location.replace('/');
        }
      }
    };
    check();
    // Poll a bit while Clerk initializes
    const t = setInterval(check, 500);
    const timeout = setTimeout(() => clearInterval(t), 10000);
    return () => {
      clearInterval(t);
      clearTimeout(timeout);
    };
  }, [isLoaded, isSignedIn]);

  if (!status) {
    return (
      <div style={{ paddingTop: 12 }}>
        <div style={{ background: '#ffefcc', color: '#5a3e00', padding: '8px 12px', textAlign: 'center', fontWeight: 600 }}>
          Auth initializing...
        </div>
        <div style={{ opacity: 0.25 }}>{children}</div>
      </div>
    );
  }

  if (!status.ready) {
    return (
      <div>
        <div style={{ background: '#ffecec', color: '#a10000', padding: '12px', textAlign: 'center', fontWeight: 700 }}>
          Auth not ready — retrying. Try: Clear cookies / Reload.
        </div>
        <div style={{ opacity: 0.25 }}>{children}</div>
      </div>
    );
  }

  if (status.signedIn) return <>{children}</>;

  return (
    <div>
      <div style={{ background: '#fff3cd', color: '#856404', padding: '10px', textAlign: 'center', fontWeight: 700 }}>
        Not signed in — redirecting to landing...
      </div>
    </div>
  );
}
