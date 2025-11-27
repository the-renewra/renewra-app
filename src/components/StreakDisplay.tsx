import { motion } from 'framer-motion';
import { cn } from '@/lib/utils';

interface StreakDisplayProps {
  currentStreak: number;
  longestStreak: number;
  className?: string;
}

export function StreakDisplay({ currentStreak, longestStreak, className }: StreakDisplayProps) {
  const displayCount = Math.min(currentStreak, 7);
  const hasMore = currentStreak > 7;

  return (
    <div className={cn('flex flex-col gap-2', className)}>
      <div className="flex items-center gap-1">
        {Array.from({ length: displayCount }).map((_, i) => (
          <motion.span
            key={i}
            initial={{ scale: 0, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ delay: i * 0.1, type: 'spring', stiffness: 500 }}
            className="text-2xl animate-spark"
            style={{ animationDelay: `${i * 0.1}s` }}
          >
            🔥
          </motion.span>
        ))}
        {hasMore && (
          <motion.span
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="text-sm font-bold text-streak ml-1"
          >
            +{currentStreak - 7}
          </motion.span>
        )}
        {currentStreak === 0 && (
          <span className="text-muted-foreground text-sm">Start your streak today!</span>
        )}
      </div>
      <div className="flex items-center gap-4 text-sm">
        <div className="flex items-center gap-1">
          <span className="text-muted-foreground">Current:</span>
          <span className="font-bold text-streak">{currentStreak} days</span>
        </div>
        <div className="flex items-center gap-1">
          <span className="text-muted-foreground">Best:</span>
          <span className="font-bold text-level">{longestStreak} days</span>
        </div>
      </div>
    </div>
  );
}

interface MiniStreakProps {
  streak: number;
}

export function MiniStreak({ streak }: MiniStreakProps) {
  if (streak === 0) return null;
  
  return (
    <motion.div
      className="flex items-center gap-1 bg-streak/10 rounded-full px-2 py-1"
      initial={{ scale: 0 }}
      animate={{ scale: 1 }}
      whileHover={{ scale: 1.1 }}
    >
      <span className="text-sm">🔥</span>
      <span className="text-xs font-bold text-streak">{streak}</span>
    </motion.div>
  );
}
