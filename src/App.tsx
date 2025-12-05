import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate, useLocation, useNavigate } from "react-router-dom";
import { ClerkLoaded, ClerkLoading } from "@clerk/clerk-react";
import { track } from '@/lib/tracking'; // tracking import
import { toast } from '@/hooks/use-toast'; // toast import

const routerFutureFlags = {
  v7_startTransition: true,
  v7_relativeSplatPath: true,
};
import { AppProvider } from "./contexts/AppContext";
import { GlobalLoadingBar } from "@/components/GlobalLoadingBar";
import { EscapeActions } from "@/components/EscapeActions";
import { useUser } from "@clerk/clerk-react";
import Index from "./pages/Index";
import Onboarding from "./pages/Onboarding";
import Home from "./pages/Home";
import Auth from "./pages/Auth";
import Progress from "./pages/Progress";
import Rewards from "./pages/Rewards";
import Profile from "./pages/Profile";
import NotFound from "./pages/NotFound";
import React, { useEffect, useRef, useState } from "react";
import { checkIndexedDbHealth } from "@/utils/indexedDbHealth"; // IndexedDB health check import
import { waitForBackendHealth } from "@/utils/healthCheck";
import { useTokenReadiness } from "@/hooks/useTokenReadiness";

const queryClient = new QueryClient();

function App() {
  const [indexedDbStatus, setIndexedDbStatus] = useState<{ ok: boolean; message?: string } | null>(null);
  const isBackendPreReady = typeof window !== 'undefined' && (window as any).__BACKEND_READY__ === true;
  const [health, setHealth] = useState<{ ok: boolean; message?: string } | null>(isBackendPreReady ? { ok: true } : null);
  const [healthAttempt, setHealthAttempt] = useState(0);
  const AUTO_RETRY_DELAY_MS = 2000;
  const healthToastRef = useRef<string | null>(null);
  const indexedDbToastRef = useRef<string | null>(null);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const status = await checkIndexedDbHealth(3000);
        if (!active) return;
        setIndexedDbStatus(status);
        if (!status.ok) {
          track('indexeddb_unavailable', { message: status.message });
        }
      } catch (error) {
        if (!active) return;
        const message = error instanceof Error ? error.message : String(error);
        setIndexedDbStatus({ ok: false, message });
        track('indexeddb_unavailable', { message });
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const storageWarning = indexedDbStatus && !indexedDbStatus.ok
    ? 'IndexedDB unavailable; offline caching disabled. Continuing in Supabase-first mode.'
    : null;

  useEffect(() => {
    if (isBackendPreReady) {
      if (!health?.ok) {
        setHealth({ ok: true });
      }
      return;
    }

    let active = true;
    (async () => {
      const backend = await waitForBackendHealth({ initialDelayMs: 0, maxTotalMs: 5000, timeoutMs: 4000 });
      if (!active) return;
      setHealth(backend);
      if (typeof window !== 'undefined') {
        (window as any).__BACKEND_READY__ = backend.ok;
      }
    })();
    return () => {
      active = false;
    };
  }, [healthAttempt, isBackendPreReady, health?.ok]);

  useEffect(() => {
    if (!health) {
      return;
    }
    if (health.ok) {
      healthToastRef.current = null;
      return;
    }
    if (health.message && healthToastRef.current !== health.message) {
      healthToastRef.current = health.message;
      toast({
        title: 'Backend unavailable',
        description: health.message,
        variant: 'destructive',
      });
    }
  }, [health]);

  useEffect(() => {
    if (!indexedDbStatus) {
      return;
    }
    if (indexedDbStatus.ok) {
      indexedDbToastRef.current = null;
      return;
    }
    if (indexedDbStatus.message && indexedDbToastRef.current !== indexedDbStatus.message) {
      indexedDbToastRef.current = indexedDbStatus.message;
      toast({
        title: 'Offline cache disabled',
        description: indexedDbStatus.message,
        variant: 'default',
      });
    }
  }, [indexedDbStatus]);

  const handleRetry = () => {
    setHealth(null);
    setHealthAttempt(prev => prev + 1);
  };

  useEffect(() => {
    if (health?.ok === false) {
      const timer = window.setTimeout(() => {
        setHealthAttempt(prev => prev + 1);
      }, AUTO_RETRY_DELAY_MS);
      return () => clearTimeout(timer);
    }
    return;
  }, [health, AUTO_RETRY_DELAY_MS]);

  if (health === null) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <div className="animate-pulse text-2xl text-primary">Checking backend health...</div>
      </div>
    );
  }

  if (!health.ok) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-background">
        <div className="mb-4 text-2xl font-bold text-destructive">Backend/API Unavailable</div>
        <div className="mb-6 text-lg text-muted-foreground">{health.message || 'The backend or API is currently unreachable. Please try again later.'}</div>
        <button
          className="rounded bg-primary px-4 py-2 font-semibold text-white shadow hover:bg-primary/80"
          onClick={handleRetry}
        >
          Retry
        </button>
      </div>
    );
  }

  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <AppProvider>
          <GlobalLoadingBar />
          <Toaster />
          <Sonner />
          <ClerkLoading>
            <div className="flex min-h-screen items-center justify-center bg-background">
              <div className="animate-pulse text-2xl text-primary">Preparing your session...</div>
            </div>
          </ClerkLoading>
          <ClerkLoaded>
            <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
              <WorkflowGate>
                <AppRoutes />
              </WorkflowGate>
            </BrowserRouter>
          </ClerkLoaded>
          {storageWarning && (
            <div className="fixed bottom-4 left-1/2 z-50 max-w-md -translate-x-1/2 rounded-md bg-muted px-4 py-3 text-sm text-muted-foreground shadow">
              {storageWarning}
            </div>
          )}
        </AppProvider>
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;

// Universal atomic workflow guard (strict, atomic, actionable)
function WorkflowGate({ children }: { children: React.ReactNode }) {
  const { isSignedIn, user, isLoaded } = useUser();
  const { ready: backendReady, message: backendMessage } = useTokenReadiness();
  const location = useLocation();
  const navigate = useNavigate();
  const [escape, setEscape] = useState<string | null>(null);
  const [clerkTimedOut, setClerkTimedOut] = useState(false);
  const clerkToastRef = useRef(false);

  useEffect(() => {
    // clear escape state whenever path changes so we don't show stale banners
    setEscape(null);
  }, [location.pathname]);

  useEffect(() => {
    if (isLoaded) {
      setClerkTimedOut(false);
      clerkToastRef.current = false;
      return;
    }
    const timeout = window.setTimeout(() => {
      setClerkTimedOut(true);
      if (!clerkToastRef.current) {
        clerkToastRef.current = true;
        toast({
          title: 'Still preparing your session',
          description: 'Clerk is taking longer than expected. Use the escape actions below or retry.',
        });
      }
    }, 12000);
    return () => {
      window.clearTimeout(timeout);
    };
  }, [isLoaded]);

  useEffect(() => {
    if (!escape) return;
    toast({
      title: 'Access blocked',
      description: escape,
      variant: 'destructive',
    });
  }, [escape]);

  if (!backendReady) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <div className="text-center">
          <div className="animate-pulse text-2xl text-primary mb-2">Finalizing backend readiness...</div>
          {backendMessage && <p className="text-sm text-muted-foreground">{backendMessage}</p>}
        </div>
      </div>
    );
  }

  // Wait for Clerk to load (CRITICAL: never gate or redirect until Clerk is ready)
  if (!isLoaded) {
    if (clerkTimedOut) {
      return (
        <div className="flex min-h-screen flex-col items-center justify-center bg-background px-4 text-center">
          <div className="mb-2 text-2xl font-semibold text-primary">Clerk is still finalizing your session</div>
          <p className="text-sm text-muted-foreground mb-6 max-w-md">
            This usually resolves within a few seconds. If it does not, retry, re-onboard, or log out using the actions below.
          </p>
          <EscapeActions
            onRetry={() => window.location.reload()}
            onReonboard={() => navigate('/onboarding', { replace: true })}
            onLogout={() => navigate('/auth', { replace: true })}
            loading={false}
          />
        </div>
      );
    }
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <div className="animate-pulse text-2xl text-primary">Loading...</div>
      </div>
    );
  }

  // Compute workflow state
  const onboardingDone = !!(user && (user.unsafeMetadata?.onboardingComplete || user.onboardingComplete));
  const hasPreferences = !!(user && (user.unsafeMetadata?.preferences || user.preferences));
  const path = location.pathname;

  // Atomic gating logic
  // 1. Landing page always allowed
  if (path === '/') return <>{children}</>;

  // 2. Onboarding: only if not onboarded
  if (path === '/onboarding') {
    if (!isSignedIn && !onboardingDone) return <>{children}</>;
    if (isSignedIn && !onboardingDone) return <>{children}</>;
    setEscape('Onboarding already complete. Redirecting to Home.');
    return <Navigate to="/home" replace />;
  }

  // 3. Auth: only after onboarding, before app
  if (path === '/auth') {
    if (!isSignedIn && onboardingDone) return <>{children}</>;
    if (!isSignedIn && !onboardingDone) {
      setEscape('Must finish onboarding before signing in.');
      return <Navigate to="/onboarding" replace />;
    }
    setEscape('Auth route unavailable after onboarding. Redirecting home.');
    return <Navigate to="/home" replace />;
  }

  // 4. App routes: only after auth and onboarding
  const appRoutes = ['/home', '/progress', '/rewards', '/profile'];
  if (appRoutes.includes(path)) {
    if (isSignedIn && onboardingDone && hasPreferences) return <>{children}</>;
    setEscape('Complete onboarding and sign in to access the app.');
    return <Navigate to="/" replace />;
  }

  // 5. Fallback: always redirect to landing
  if (escape) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-background px-4 text-center">
        <div className="mb-4 text-2xl font-bold text-destructive">Access Blocked</div>
        <div className="mb-6 text-lg text-muted-foreground">{escape}</div>
        <EscapeActions
          onRetry={() => navigate('/', { replace: true })}
          onReonboard={() => navigate('/onboarding', { replace: true })}
          onLogout={() => navigate('/auth', { replace: true })}
          loading={false}
        />
      </div>
    );
  }
  // Default: redirect to landing if nothing matches
  return <Navigate to="/" replace />;
}


function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<Index />} />
      <Route path="/onboarding" element={<Onboarding />} />
      <Route path="/auth" element={<Auth />} />
      <Route path="/home" element={<Home />} />
      <Route path="/progress" element={<Progress />} />
      <Route path="/rewards" element={<Rewards />} />
      <Route path="/profile" element={<Profile />} />
      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}
