// Fix for window.__APP_CONTEXT__ type
declare global {
  interface Window {
    __APP_CONTEXT__?: { refreshData?: () => Promise<void> };
  }
}
import { useState, useEffect, useRef, useCallback } from 'react';
import { useUser } from '@clerk/clerk-react';
// import { supabase } from '../lib/supabaseClient';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronRight, ChevronLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useApp } from '@/contexts/AppContext';
import { UserPreferences } from '@/lib/db';
import { cn } from '@/lib/utils';
import { track } from '@/lib/tracking';

const STORAGE_KEY = 'renewra:onboarding-cache';
const PENDING_KEY = 'renewra:onboarding-pending';

function Onboarding() {
  interface Question {
    id: string;
    title: string;
    subtitle: string;
    type: 'single' | 'multiple' | 'slider';
    options?: { value: string; label: string; emoji: string }[];
    min?: number;
    max?: number;
  }
  const questions: Question[] = [
    {
      id: 'resetCycle',
      title: 'What brings you to Renewra?',
      subtitle: 'Choose your primary reset cycle',
      type: 'single',
      options: [
        { value: 'new-year', label: 'New Year Resolution', emoji: '🎆' },
        { value: 'ramadan', label: 'Ramadan Reset', emoji: '🌙' },
        { value: 'back-to-school', label: 'Back to School', emoji: '📚' },
        { value: 'post-holiday', label: 'Post-Holiday Detox', emoji: '🍂' },
        { value: 'anytime', label: 'Just Ready for Change', emoji: '⚡' },
      ],
    },
    {
      id: 'focusAreas',
      title: 'What do you want to focus on?',
      subtitle: 'Select 1-3 areas',
      type: 'multiple',
      options: [
        { value: 'health', label: 'Health & Wellness', emoji: '💪' },
        { value: 'career', label: 'Career & Growth', emoji: '🚀' },
        { value: 'learning', label: 'Learning', emoji: '📖' },
        { value: 'habits', label: 'Habits', emoji: '🔗' },
      ],
    },
    {
      id: 'intensity',
      title: 'How intense do you want your reset?',
      subtitle: 'Pick your preferred challenge level',
      type: 'slider',
      min: 1,
      max: 5,
    },
    {
      id: 'bestTime',
      title: 'When do you want to do your routines?',
      subtitle: 'Pick your ideal time of day',
      type: 'single',
      options: [
        { value: 'morning', label: 'Morning', emoji: '🌅' },
        { value: 'afternoon', label: 'Afternoon', emoji: '🌞' },
        { value: 'evening', label: 'Evening', emoji: '🌙' },
        { value: 'flexible', label: 'Flexible', emoji: '🔄' },
      ],
    },
    {
      id: 'name',
      title: 'What should we call you?',
      subtitle: 'Enter your name (optional)',
      type: 'single',
    },
  ];

  const { initializeNewUser } = useApp();
  const navigate = useNavigate();
  const { isLoaded: isClerkLoaded, isSignedIn, user: clerkUser } = useUser();
  const [currentStep, setCurrentStep] = useState(0);
  const [answers, setAnswers] = useState<Record<string, any>>({
    resetCycle: '',
    focusAreas: [],
    intensity: 3,
    bestTime: '',
    name: '',
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [polling, setPolling] = useState(false);
  const [syncError, setSyncError] = useState(false);
  const [pendingSubmission, setPendingSubmission] = useState(false);
  const onboardingStartRef = useRef<number>(Date.now());

  const currentQuestion = questions[currentStep];
  const progress = ((currentStep + 1) / questions.length) * 100;

  useEffect(() => {
    onboardingStartRef.current = Date.now();
    track('onboarding_started');
  }, []);

  useEffect(() => {
    const stepId = questions[currentStep]?.id;
    if (stepId) {
      track('onboarding_step_viewed', { stepId, index: currentStep });
    }
  }, [currentStep]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const cached = window.sessionStorage.getItem(STORAGE_KEY);
    if (cached) {
      try {
        const payload = JSON.parse(cached);
        if (payload.answers) {
          setAnswers((prev) => ({ ...prev, ...payload.answers }));
        }
        if (typeof payload.currentStep === 'number') {
          setCurrentStep(Math.min(payload.currentStep, questions.length - 1));
        }
      } catch (err) {
        console.warn('Failed to restore onboarding cache', err);
      }
    }
    if (window.sessionStorage.getItem(PENDING_KEY) === 'true') {
      setPendingSubmission(true);
    }
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify({ answers, currentStep }));
  }, [answers, currentStep]);

  const handleSingleSelect = (value: string) => {
    setAnswers(prev => ({ ...prev, [currentQuestion.id]: value }));
  };

  const handleMultiSelect = (value: string) => {
    setAnswers(prev => ({
      ...prev,
      [currentQuestion.id]: prev[currentQuestion.id].includes(value)
        ? prev[currentQuestion.id].filter((v: string) => v !== value)
        : [...prev[currentQuestion.id], value],
    }));
  };

  const handleSlider = (value: number) => {
    setAnswers(prev => ({ ...prev, [currentQuestion.id]: value }));
  };

  const submitOnboarding = useCallback(async () => {
    setError(null);
    setIsSubmitting(true);
    const submissionStarted = Date.now();
    track('onboarding_submission_started', { focusAreas: answers.focusAreas?.length || 0 });
    const preferences: UserPreferences = {
      focusAreas: answers.focusAreas,
      resetCycle: answers.resetCycle,
      intensity: answers.intensity,
      notificationsEnabled: true,
      theme: 'autumn',
    };
    try {
      await initializeNewUser(answers.name || 'Member', preferences);
      setSyncError(false);
      setPolling(true);
      setPendingSubmission(false);
      if (typeof window !== 'undefined') {
        window.sessionStorage.removeItem(STORAGE_KEY);
        window.sessionStorage.removeItem(PENDING_KEY);
      }
      track('onboarding_submission_success', { duration: Date.now() - submissionStarted });
      track('onboarding_polling_started');
    } catch (err) {
      const msg = err?.message || (typeof err === 'string' ? err : 'Failed to create profile. Please try again.');
      setError(msg);
      console.error('Failed to create user:', err);
      setPendingSubmission(false);
      track('onboarding_submission_error', { message: msg });
      throw err;
    } finally {
      setIsSubmitting(false);
    }
  }, [answers, initializeNewUser]);

  const handleNext = async () => {
    setError(null);
    if (currentStep < questions.length - 1) {
      setCurrentStep(prev => prev + 1);
      return;
    }
    if (!isSignedIn) {
      if (typeof window !== 'undefined') {
        window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify({ answers, currentStep }));
        window.sessionStorage.setItem(PENDING_KEY, 'true');
      }
      setPendingSubmission(true);
      setError('Please sign in to finish your reset. Opening /auth in a new tab for you.');
      if (typeof window !== 'undefined') {
        window.open('/auth?returnTo=/onboarding', '_blank');
      }
      return;
    }
    try {
      await submitOnboarding();
    } catch (err) {
      /* error already surfaced */
    }
  };

  useEffect(() => {
    if (!isSignedIn || !pendingSubmission || isSubmitting) return;
    submitOnboarding().catch(() => {
      /* errors already surfaced */
    });
  }, [isSignedIn, pendingSubmission, isSubmitting, submitOnboarding]);

  const handleBack = () => {
    if (currentStep > 0) {
      setCurrentStep(prev => prev - 1);
    }
  };

  const canProceed = () => {
    const answer = answers[currentQuestion.id];
    if (currentQuestion.type === 'multiple') {
      return answer.length > 0;
    }
    if (currentQuestion.id === 'name') {
      return true; // Name is optional
    }
    return answer !== '' && answer !== undefined;
  };

  const getIntensityLabel = (value: number) => {
    const labels = ['Gentle', 'Easy', 'Moderate', 'Challenging', 'Intense'];
    return labels[value - 1];
  };

  // Poll for onboardingComplete in Clerk/IndexedDB, then navigate
  // Remove IndexedDB fallback: only poll Clerk user for onboardingComplete
  useEffect(() => {
    if (!polling) return;
    let active = true;
    let delay = 400;
    const maxDelay = 5000;
    const started = Date.now();
    const POLL_TIMEOUT = 15000;
    let timer: ReturnType<typeof setTimeout> | null = null;

    const scheduleNext = () => {
      timer = setTimeout(() => {
        poll();
      }, delay);
      delay = Math.min(delay * 2, maxDelay);
    };

    const completeOnboarding = async () => {
      setPolling(false);
      setSyncError(false);
      track('onboarding_completed', {
        duration: Date.now() - (onboardingStartRef.current ?? Date.now()),
      });
      try {
        if (typeof window !== 'undefined' && window.__APP_CONTEXT__ && typeof window.__APP_CONTEXT__.refreshData === 'function') {
          await window.__APP_CONTEXT__.refreshData();
        }
      } catch (err) {
        console.warn('Failed to refresh app context during onboarding sync:', err);
      }
      if (active) {
        navigate('/home', { replace: true });
      }
    };

    const poll = async () => {
      if (!active) return;
      try {
        if (clerkUser?.unsafeMetadata?.onboardingComplete) {
          await completeOnboarding();
          return;
        }
        const resp = await fetch('/api/user/profile', { credentials: 'include' });
        if (resp.ok) {
          const result = await resp.json();
          if (result?.user?.onboardingComplete) {
            await completeOnboarding();
            return;
          }
        } else if (resp.status === 401) {
          setPolling(false);
          setSyncError(true);
          track('onboarding_polling_failed', { status: resp.status });
          return;
        }
      } catch (err) {
        setPolling(false);
        setSyncError(true);
        const message = err instanceof Error ? err.message : String(err);
        track('onboarding_polling_failed', { message });
        return;
      }

      if (!active) return;
      if (Date.now() - started > POLL_TIMEOUT) {
        setPolling(false);
        setSyncError(true);
        track('onboarding_poll_timeout');
        return;
      }
      scheduleNext();
    };

    poll();

    return () => {
      active = false;
      if (timer) clearTimeout(timer);
    };
  }, [polling, clerkUser, navigate]);

  return (
    <div className="min-h-screen bg-background flex flex-col">
      {/* Progress bar */}
      <div className="fixed top-0 left-0 right-0 z-50 bg-background/80 backdrop-blur-sm">
        <div className="h-1 bg-muted">
          <motion.div
            className="h-full bg-gradient-to-r from-primary to-accent"
            initial={{ width: 0 }}
            animate={{ width: `${progress}%` }}
            transition={{ duration: 0.3 }}
          />
        </div>
        <div className="p-4 flex items-center justify-between">
          <button
            onClick={handleBack}
            disabled={currentStep === 0}
            className={cn(
              'p-2 rounded-full transition-opacity',
              currentStep === 0 ? 'opacity-0' : 'opacity-100 hover:bg-muted'
            )}
          >
            <ChevronLeft className="w-6 h-6 text-foreground" />
          </button>
          <span className="text-sm text-muted-foreground">
            {currentStep + 1} of {questions.length}
          </span>
          <div className="w-10" /> {/* Spacer */}
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 flex flex-col justify-center px-4 pt-24 pb-32">
        {/* Error display */}
        {error && (
          <div className="text-red-600 text-center mb-4 font-semibold">
            {error}
            {error && (
              <button
                className="mt-2 px-4 py-2 bg-primary text-white rounded"
                onClick={() => handleNext()}
                disabled={isSubmitting}
              >
                Retry
              </button>
            )}
          </div>
        )}
        {polling && (
          <div className="flex flex-col items-center justify-center mb-8">
            <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-primary mb-2" />
            <span className="text-primary font-semibold">Finalizing your profile...</span>
          </div>
        )}
        {syncError && (
          <div className="flex flex-col items-center justify-center mb-8">
            <span className="text-red-600 font-semibold mb-2">Failed to sync onboarding. Please check your connection and retry.</span>
            <Button onClick={() => { setSyncError(false); setPolling(true); }}>Retry</Button>
            <Button variant="outline" className="mt-2" onClick={() => { window.location.href = '/auth'; }}>Logout</Button>
          </div>
        )}
        <AnimatePresence mode="wait">
          <motion.div
            key={currentStep}
            initial={{ opacity: 0, x: 50 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -50 }}
            transition={{ duration: 0.3 }}
            className="max-w-md mx-auto w-full"
          >
            <h1 className="text-display-sm text-foreground mb-2 text-center">
              {currentQuestion.title}
            </h1>
            <p className="text-muted-foreground text-center mb-8">
              {currentQuestion.subtitle}
            </p>

            {/* Single select options */}
            {currentQuestion.type === 'single' && currentQuestion.options && currentQuestion.options.length > 0 && (
              <div className="space-y-3">
                {currentQuestion.options.map((option) => (
                  <motion.button
                    key={option.value}
                    whileTap={{ scale: 0.98 }}
                    onClick={() => handleSingleSelect(option.value)}
                    className={cn(
                      'w-full p-4 rounded-2xl border-2 text-left flex items-center gap-4 transition-all duration-200',
                      answers[currentQuestion.id] === option.value
                        ? 'border-primary bg-primary/10'
                        : 'border-border bg-card hover:border-primary/50'
                    )}
                  >
                    <span className="text-2xl">{option.emoji}</span>
                    <span className="font-medium text-foreground">{option.label}</span>
                  </motion.button>
                ))}
              </div>
            )}

            {/* Multiple select options */}
            {currentQuestion.type === 'multiple' && currentQuestion.options && (
              <div className="grid grid-cols-2 gap-3">
                {currentQuestion.options.map((option) => (
                  <motion.button
                    key={option.value}
                    whileTap={{ scale: 0.98 }}
                    onClick={() => handleMultiSelect(option.value)}
                    className={cn(
                      'p-4 rounded-2xl border-2 text-center transition-all duration-200',
                      answers[currentQuestion.id].includes(option.value)
                        ? 'border-primary bg-primary/10'
                        : 'border-border bg-card hover:border-primary/50'
                    )}
                  >
                    <span className="text-3xl mb-2 block">{option.emoji}</span>
                    <span className="font-medium text-foreground text-sm">{option.label}</span>
                  </motion.button>
                ))}
              </div>
            )}

            {/* Slider */}
            {currentQuestion.type === 'slider' && (
              <div className="space-y-6">
                <div className="text-center">
                  <span className="text-5xl font-bold text-gradient">
                    {getIntensityLabel(answers.intensity)}
                  </span>
                </div>
                <input
                  type="range"
                  min={currentQuestion.min}
                  max={currentQuestion.max}
                  value={answers.intensity}
                  onChange={(e) => handleSlider(parseInt(e.target.value))}
                  className="w-full h-2 bg-muted rounded-full appearance-none cursor-pointer accent-primary"
                />
                <div className="flex justify-between text-sm text-muted-foreground">
                  <span>Gentle</span>
                  <span>Intense</span>
                </div>
              </div>
            )}

            {/* Name input */}
            {currentQuestion.id === 'name' && (
              <input
                type="text"
                value={answers.name}
                onChange={(e) => setAnswers(prev => ({ ...prev, name: e.target.value }))}
                placeholder="Enter your name (optional)"
                className="w-full p-4 rounded-2xl border-2 border-border bg-card text-foreground text-lg text-center focus:outline-none focus:border-primary transition-colors"
              />
            )}
          </motion.div>
        </AnimatePresence>
      </div>

      {/* Footer */}
      <div className="fixed bottom-0 left-0 right-0 p-4 bg-background/80 backdrop-blur-sm border-t border-border">
        {currentStep === questions.length - 1 && !isSignedIn && (
          <div className="text-center text-sm text-muted-foreground mb-2">
            Sign in after finishing the quiz and we will save your answers automatically.
          </div>
        )}
        <Button
          variant="hero"
          size="xl"
          className="w-full max-w-md mx-auto"
          onClick={handleNext}
          disabled={!canProceed() || isSubmitting || polling}
        >
          {isSubmitting || polling ? (
            'Creating your profile...'
          ) : currentStep === questions.length - 1 ? (
            'Start My Reset Journey'
          ) : (
            <>
              Continue
              <ChevronRight className="w-5 h-5" />
            </>
          )}
        </Button>
      </div>
    </div>
  );
}

export default Onboarding;
