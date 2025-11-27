import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronRight, ChevronLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useApp } from '@/contexts/AppContext';
import { UserPreferences } from '@/lib/db';
import { cn } from '@/lib/utils';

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
    title: 'Where do you want to grow?',
    subtitle: 'Select all that apply',
    type: 'multiple',
    options: [
      { value: 'health', label: 'Health & Wellness', emoji: '💪' },
      { value: 'career', label: 'Career & Productivity', emoji: '🚀' },
      { value: 'learning', label: 'Learning & Skills', emoji: '🧠' },
      { value: 'habits', label: 'Daily Habits', emoji: '⚡' },
    ],
  },
  {
    id: 'intensity',
    title: 'How intense should we go?',
    subtitle: 'Slide to set your pace',
    type: 'slider',
    min: 1,
    max: 5,
  },
  {
    id: 'bestTime',
    title: 'When are you most productive?',
    subtitle: 'We\'ll optimize your routines',
    type: 'single',
    options: [
      { value: 'morning', label: 'Early Bird', emoji: '🌅' },
      { value: 'afternoon', label: 'Afternoon Hustler', emoji: '☀️' },
      { value: 'evening', label: 'Night Owl', emoji: '🌙' },
      { value: 'flexible', label: 'Flexible', emoji: '🔄' },
    ],
  },
  {
    id: 'name',
    title: 'What should we call you?',
    subtitle: 'Let\'s make this personal',
    type: 'single',
    options: [],
  },
];

export default function Onboarding() {
  const navigate = useNavigate();
  const { initializeNewUser } = useApp();
  const [currentStep, setCurrentStep] = useState(0);
  const [answers, setAnswers] = useState<Record<string, any>>({
    resetCycle: '',
    focusAreas: [],
    intensity: 3,
    bestTime: '',
    name: '',
  });
  const [isSubmitting, setIsSubmitting] = useState(false);

  const currentQuestion = questions[currentStep];
  const progress = ((currentStep + 1) / questions.length) * 100;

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

  const handleNext = async () => {
    if (currentStep < questions.length - 1) {
      setCurrentStep(prev => prev + 1);
    } else {
      // Submit and create user
      setIsSubmitting(true);
      try {
        const preferences: UserPreferences = {
          focusAreas: answers.focusAreas,
          resetCycle: answers.resetCycle,
          intensity: answers.intensity,
          notificationsEnabled: true,
          theme: 'autumn',
        };
        await initializeNewUser(answers.name || 'Member', preferences);
        navigate('/home');
      } catch (error) {
        console.error('Failed to create user:', error);
      } finally {
        setIsSubmitting(false);
      }
    }
  };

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
        <Button
          variant="hero"
          size="xl"
          className="w-full max-w-md mx-auto"
          onClick={handleNext}
          disabled={!canProceed() || isSubmitting}
        >
          {isSubmitting ? (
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
