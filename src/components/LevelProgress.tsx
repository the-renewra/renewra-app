import { motion } from 'framer-motion';
import { cn } from '@/lib/utils';

interface LevelProgressProps {
  level: number;
  xp: number;
  className?: string;
}

export function LevelProgress({ level, xp, className }: LevelProgressProps) {
  const xpForCurrentLevel = (level - 1) * 500;
  const xpForNextLevel = level * 500;
  const currentLevelXp = xp - xpForCurrentLevel;
  const xpNeeded = 500;
  const progress = (currentLevelXp / xpNeeded) * 100;

  return (
    <div className={cn('space-y-2', className)}>
      <div className="flex items-center justify-between text-sm">
        <div className="flex items-center gap-2">
          <span className="font-bold text-level">Level {level}</span>
          <span className="text-muted-foreground">•</span>
          <span className="text-muted-foreground">{currentLevelXp} / {xpNeeded} XP</span>
        </div>
        <span className="text-muted-foreground">Level {level + 1}</span>
      </div>
      
      <div className="relative h-3 bg-muted rounded-full overflow-hidden">
        <motion.div
          className="absolute inset-y-0 left-0 bg-gradient-to-r from-primary via-accent to-level rounded-full"
          initial={{ width: 0 }}
          animate={{ width: `${progress}%` }}
          transition={{ duration: 0.5, ease: 'easeOut' }}
        />
        {/* Shimmer effect */}
        <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent animate-shimmer" />
      </div>
    </div>
  );
}
