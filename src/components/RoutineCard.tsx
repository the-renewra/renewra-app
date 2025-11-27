import { useState, useEffect } from 'react';
import { motion, PanInfo, useMotionValue, useTransform } from 'framer-motion';
import { Play, Clock, Zap, CheckCircle2, ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { SparkIcon } from '@/components/SparkIcon';
import { Routine } from '@/lib/db';
import { cn } from '@/lib/utils';

interface RoutineCardProps {
  routine: Routine;
  onStart: (routine: Routine) => void;
  onComplete: (routineId: string) => void;
  index?: number;
}

const categoryColors: Record<string, string> = {
  health: 'from-green-500 to-emerald-600',
  career: 'from-blue-500 to-indigo-600',
  learning: 'from-purple-500 to-violet-600',
  habits: 'from-orange-500 to-amber-600',
};

const categoryIcons: Record<string, string> = {
  health: '💪',
  career: '🚀',
  learning: '📚',
  habits: '⚡',
};

export function RoutineCard({ routine, onStart, onComplete, index = 0 }: RoutineCardProps) {
  const [isActive, setIsActive] = useState(false);
  const [currentStep, setCurrentStep] = useState(0);
  const [timeLeft, setTimeLeft] = useState(routine.duration * 60);
  
  const x = useMotionValue(0);
  const rotate = useTransform(x, [-100, 0, 100], [-5, 0, 5]);
  const opacity = useTransform(x, [-200, 0, 200], [0.5, 1, 0.5]);

  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (isActive && timeLeft > 0) {
      interval = setInterval(() => {
        setTimeLeft(prev => prev - 1);
      }, 1000);
    } else if (timeLeft === 0 && isActive) {
      handleComplete();
    }
    return () => clearInterval(interval);
  }, [isActive, timeLeft]);

  const handleDragEnd = (_: any, info: PanInfo) => {
    if (Math.abs(info.offset.x) > 50) {
      // Swipe detected - could be used for quick actions
    }
  };

  const handleStart = () => {
    setIsActive(true);
    onStart(routine);
    // Haptic feedback
    if (navigator.vibrate) {
      navigator.vibrate([30]);
    }
  };

  const handleComplete = () => {
    setIsActive(false);
    onComplete(routine.id);
    // Stronger haptic feedback for completion
    if (navigator.vibrate) {
      navigator.vibrate([50, 50, 50]);
    }
  };

  const handleStepComplete = () => {
    if (currentStep < routine.steps.length - 1) {
      setCurrentStep(prev => prev + 1);
      if (navigator.vibrate) {
        navigator.vibrate([20]);
      }
    } else {
      handleComplete();
    }
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  if (routine.completed) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: index * 0.1 }}
        className="relative overflow-hidden rounded-2xl bg-card/50 p-6 border border-success/30"
      >
        <div className="flex items-center gap-3">
          <CheckCircle2 className="w-8 h-8 text-success" />
          <div>
            <h3 className="font-semibold text-foreground line-through opacity-60">{routine.title}</h3>
            <p className="text-sm text-muted-foreground">Completed! +{routine.xpReward} XP</p>
          </div>
        </div>
      </motion.div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.1 }}
      style={{ x, rotate, opacity }}
      drag="x"
      dragConstraints={{ left: 0, right: 0 }}
      dragElastic={0.1}
      onDragEnd={handleDragEnd}
      className={cn(
        'relative overflow-hidden rounded-2xl bg-card p-6 shadow-card cursor-grab active:cursor-grabbing',
        'hover:shadow-glow transition-shadow duration-300',
        isActive && 'ring-2 ring-primary'
      )}
    >
      {/* Category gradient bar */}
      <div className={cn(
        'absolute top-0 left-0 right-0 h-1 bg-gradient-to-r',
        categoryColors[routine.category]
      )} />

      {/* Seasonal badge */}
      {routine.seasonal && (
        <motion.div
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          className="absolute top-3 right-3 bg-primary/20 text-primary text-xs font-bold px-2 py-1 rounded-full"
        >
          🍂 Seasonal
        </motion.div>
      )}

      <div className="flex items-start gap-4">
        {/* Category icon */}
        <div className={cn(
          'w-12 h-12 rounded-xl flex items-center justify-center text-2xl bg-gradient-to-br',
          categoryColors[routine.category]
        )}>
          {categoryIcons[routine.category]}
        </div>

        <div className="flex-1 min-w-0">
          <h3 className="font-bold text-lg text-foreground truncate">{routine.title}</h3>
          <p className="text-sm text-muted-foreground mt-1 line-clamp-2">{routine.description}</p>

          {/* Stats */}
          <div className="flex items-center gap-4 mt-3">
            <div className="flex items-center gap-1 text-muted-foreground">
              <Clock className="w-4 h-4" />
              <span className="text-sm">{routine.duration} min</span>
            </div>
            <div className="flex items-center gap-1 text-muted-foreground">
              <Zap className="w-4 h-4 text-level" />
              <span className="text-sm">+{routine.xpReward} XP</span>
            </div>
            <div className="flex items-center gap-1">
              <SparkIcon size="sm" animated={false} />
              <span className="text-sm text-spark">+{routine.sparksReward}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Active state - timer and steps */}
      {isActive && (
        <motion.div
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: 'auto' }}
          className="mt-4 pt-4 border-t border-border"
        >
          {/* Timer */}
          <div className="flex items-center justify-between mb-4">
            <span className="text-3xl font-bold text-primary font-mono">
              {formatTime(timeLeft)}
            </span>
            <span className="text-sm text-muted-foreground">
              Step {currentStep + 1} of {routine.steps.length}
            </span>
          </div>

          {/* Current step */}
          <div className="bg-muted/50 rounded-xl p-4 mb-4">
            <p className="font-medium text-foreground">{routine.steps[currentStep]?.title}</p>
            <div className="mt-2 h-2 bg-muted rounded-full overflow-hidden">
              <motion.div
                className="h-full bg-gradient-to-r from-primary to-accent"
                initial={{ width: '0%' }}
                animate={{ width: `${((currentStep + 1) / routine.steps.length) * 100}%` }}
                transition={{ duration: 0.5 }}
              />
            </div>
          </div>

          <Button
            variant="success"
            className="w-full"
            onClick={handleStepComplete}
          >
            {currentStep < routine.steps.length - 1 ? (
              <>Next Step <ChevronRight className="w-4 h-4" /></>
            ) : (
              <>Complete Routine <CheckCircle2 className="w-4 h-4" /></>
            )}
          </Button>
        </motion.div>
      )}

      {/* Start button */}
      {!isActive && (
        <Button
          variant="hero"
          className="w-full mt-4"
          onClick={handleStart}
        >
          <Play className="w-4 h-4" />
          Start Routine
        </Button>
      )}
    </motion.div>
  );
}
