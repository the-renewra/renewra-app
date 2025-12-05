import { useEffect, useState } from 'react';

export function useTokenReadiness() {
  const [ready, setReady] = useState(() => typeof window !== 'undefined' && !!(window as any).__BACKEND_READY__);
  const [message, setMessage] = useState<string | undefined>();

  useEffect(() => {
    if (typeof window === 'undefined') return;
    if ((window as any).__BACKEND_READY__) {
      setReady(true);
      return;
    }

    const handler = () => setReady(true);
    window.addEventListener('renewra-backend-ready', handler);
    const failSafe = window.setTimeout(() => {
      setMessage('Backend readiness still pending.');
    }, 8000);

    return () => {
      window.removeEventListener('renewra-backend-ready', handler);
      clearTimeout(failSafe);
    };
  }, []);

  return { ready, message };
}
