// Dev-only diagnostics: capture window errors, unhandled rejections, and a simple DOM probe.
// Non-blocking, best-effort reporting to /api/logs-debug (no sensitive data should be sent).
/* eslint-disable no-console */
try {
  // Only enable in dev builds
  // @ts-ignore
  if (!(import.meta && import.meta.env && import.meta.env.DEV)) {
    // do nothing in production
  } else {
    const send = async (payload: Record<string, any>) => {
      try {
        void fetch('/api/logs-debug', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
      } catch (e) {
        // ignore
      }
    };

    window.addEventListener('error', (ev: ErrorEvent) => {
      try {
        console.error('[DIAG][window.error]', ev.message, ev.filename, ev.lineno, ev.error);
        void send({ level: 'error', type: 'window.error', message: ev.message, stack: ev.error?.stack });
      } catch (e) {
        // ignore
      }
    });

    window.addEventListener('unhandledrejection', (ev: PromiseRejectionEvent) => {
      try {
        console.error('[DIAG][unhandledrejection]', ev.reason);
        void send({ level: 'error', type: 'unhandledrejection', reason: String(ev.reason) });
      } catch (e) {
        // ignore
      }
    });

    // Small DOM probe after mount
    setTimeout(() => {
      try {
        const root = document.getElementById('root') || document.body;
        const info = {
          ts: new Date().toISOString(),
          rootExists: !!root,
          rootChildCount: root ? root.children.length : 0,
          ua: navigator.userAgent,
        };
        console.log('[DIAG][probe]', info);
        void send({ level: 'info', type: 'probe', info });
      } catch (e) {
        console.warn('[DIAG] probe failed', e);
      }
    }, 300);
  }
} catch (err) {
  // import.meta may be undefined in some tooling; silence errors
}

/* eslint-enable no-console */
