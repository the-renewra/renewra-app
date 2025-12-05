import { createRoot } from "react-dom/client";
import { ClerkProvider } from '@clerk/clerk-react';
import { ErrorBoundary } from '@/components/ui/ErrorBoundary';
import App from "./App.tsx";
import "./index.css";
import { track } from '@/lib/tracking';
import { waitForBackendHealth } from "@/utils/healthCheck";
// Dev diagnostics and canonical auth guard
import './setupDiagnostics';
import AuthGuard from './components/AuthGuard';

// Error telemetry (optional Sentry integration)
if (import.meta.env.VITE_SENTRY_DSN) {
  import('@sentry/react').then((Sentry) => {
    Sentry.init({
      dsn: import.meta.env.VITE_SENTRY_DSN,
      integrations: [Sentry.browserTracingIntegration()],
      tracesSampleRate: 0.1,
      environment: import.meta.env.MODE,
    });
  }).catch(() => console.warn('Sentry not loaded'));
}

// IndexedDB health check (removed from module scope, now in App.tsx useEffect)

// Runtime check for required frontend env var

if (!import.meta.env.VITE_CLERK_PUBLISHABLE_KEY) {
	const errorDiv = document.createElement('div');
	errorDiv.style.background = '#fee';
	errorDiv.style.color = '#b00';
	errorDiv.style.padding = '2rem';
	errorDiv.style.fontSize = '1.2rem';
	errorDiv.style.fontFamily = 'monospace';
	errorDiv.style.textAlign = 'center';
	errorDiv.innerHTML = `
		<strong>ERROR:</strong> Missing <code>VITE_CLERK_PUBLISHABLE_KEY</code> in environment variables.<br>
		<br>
		Please copy <code>.env.example</code> to <code>.env</code> and set your Clerk publishable key.<br>
		See README for details.
	`;
	document.body.appendChild(errorDiv);
	throw new Error('Missing VITE_CLERK_PUBLISHABLE_KEY');
}

track('app_loaded', { mode: import.meta.env.MODE });

const rootEl = document.getElementById("root");
if (!rootEl) {
	const msg = 'FATAL: Root element not found. Check index.html for <div id="root"></div>';
	console.error(msg);
	document.body.innerHTML = `<div style="color:red;padding:2rem;font-family:monospace;">${msg}</div>`;
	throw new Error(msg);
}

const STATUS_CONTAINER = document.createElement('div');
STATUS_CONTAINER.className = 'health-placeholder';
STATUS_CONTAINER.style.cssText = 'min-height:100vh;display:flex;align-items:center;justify-content:center;background:#050505;color:#f4f4f4;font-family:monospace;font-size:1.25rem;';
STATUS_CONTAINER.innerText = 'Awaiting backend health...';
rootEl.appendChild(STATUS_CONTAINER);

const trackApp = () => {
	try {
		track('app_loaded', { mode: import.meta.env.MODE });
	} catch (err) {
		console.warn('[TRACKING] failed to fire app_loaded', err);
	}
};

const renderHealthError = (message?: string) => {
	rootEl.innerHTML = '';
	const fallback = document.createElement('div');
	fallback.style.cssText = 'min-height:100vh;display:flex;flex-direction:column;align-items:center;justify-content:center;background:#0a0a0a;color:#fefefe;font-family:monospace;padding:2rem;text-align:center;';
	fallback.innerHTML = `
		<div style="font-size:1.8rem;font-weight:600;margin-bottom:1rem;">Backend / API Unreachable</div>
		<div style="margin-bottom:1.5rem;">${message || 'The backend health check failed. Please retry in a moment.'}</div>
		<button style="padding:0.75rem 1.5rem;border:none;border-radius:6px;background:#2563eb;color:#fff;font-weight:600;cursor:pointer;" onclick="window.location.reload()">Retry</button>
	`;
	rootEl.appendChild(fallback);
};

const renderApp = () => {
	console.log('[MAIN] Backend healthy, mounting React app...');
	STATUS_CONTAINER.remove();
	createRoot(rootEl).render(
		<ClerkProvider
			publishableKey={import.meta.env.VITE_CLERK_PUBLISHABLE_KEY}
			appearance={{ layout: { unsafe_disableDevelopmentModeWarnings: true } }}
		>
			<ErrorBoundary>
				<AuthGuard>
					<App />
				</AuthGuard>
			</ErrorBoundary>
		</ClerkProvider>
	);
	console.log('[MAIN] React app mounted');
};

const start = async () => {
	try {
		const health = await waitForBackendHealth({
			initialDelayMs: 300,
			baseDelayMs: 500,
			attempts: 4,
			timeoutMs: 3000,
			maxTotalMs: 12000,
		});
		if (!health.ok) {
			console.warn('[MAIN] Backend health failed', health.message);
			renderHealthError(health.message);
			return;
		}
		(window as any).__BACKEND_READY__ = true;
		window.dispatchEvent(new Event('renewra-backend-ready'));
		trackApp();
		renderApp();
	} catch (err: any) {
		console.error('[MAIN] Failed to start app', err);
		renderHealthError(err?.message || 'Unexpected error while starting the app.');
	}
};

start();
