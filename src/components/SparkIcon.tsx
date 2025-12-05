import { motion } from 'framer-motion';
import { cn } from '@/lib/utils';
import { ensurePath } from '@/utils/svg';

interface SparkIconProps {
  size?: 'sm' | 'md' | 'lg';
  animated?: boolean;
  className?: string;
}

export function SparkIcon({ size = 'md', animated = true, className }: SparkIconProps) {
  const sizeClasses = {
    sm: 'w-4 h-4',
    md: 'w-6 h-6',
    lg: 'w-8 h-8',
  };

  return (
    <motion.div
      className={cn('relative', sizeClasses[size], className)}
      animate={animated ? { scale: [1, 1.1, 1], opacity: [1, 0.8, 1] } : {}}
      transition={{ duration: 1.5, repeat: Infinity, ease: 'easeInOut' }}
    >
      <svg
        viewBox="0 0 24 24"
        fill="none"
        className="w-full h-full"
      >
        {/* Firefly body */}
        <motion.ellipse
          cx="12"
          cy="14"
          rx="6"
          ry="8"
          className="fill-spark"
          animate={animated ? { opacity: [1, 0.7, 1] } : {}}
          transition={{ duration: 1, repeat: Infinity }}
        />
        {/* Glow effect */}
        <ellipse
          cx="12"
          cy="14"
          rx="8"
          ry="10"
          className="fill-spark/30"
          filter="blur(4px)"
        />
        {/* Wings */}
        <path
          d={ensurePath('M6 10 Q3 8 4 5 Q7 7 8 10')}
          className="fill-spark-glow/60"
        />
        <path
          d={ensurePath('M18 10 Q21 8 20 5 Q17 7 16 10')}
          className="fill-spark-glow/60"
        />
        {/* Head */}
        <circle cx="12" cy="6" r="3" className="fill-foreground/80" />
        {/* Eyes */}
        <circle cx="10.5" cy="5.5" r="0.5" className="fill-background" />
        <circle cx="13.5" cy="5.5" r="0.5" className="fill-background" />
      </svg>
      {/* Sparkle particles */}
      {animated && (
        <>
          <motion.div
            className="absolute -top-1 -right-1 w-2 h-2 bg-spark rounded-full"
            animate={{ scale: [0, 1, 0], opacity: [0, 1, 0] }}
            transition={{ duration: 2, repeat: Infinity, delay: 0 }}
          />
          <motion.div
            className="absolute -bottom-1 -left-1 w-1.5 h-1.5 bg-spark-glow rounded-full"
            animate={{ scale: [0, 1, 0], opacity: [0, 1, 0] }}
            transition={{ duration: 2, repeat: Infinity, delay: 0.5 }}
          />
        </>
      )}
    </motion.div>
  );
}

interface SparkCounterProps {
  count: number;
  showLabel?: boolean;
  size?: 'sm' | 'md' | 'lg';
}

export function SparkCounter({ count, showLabel = true, size = 'md' }: SparkCounterProps) {
  const textSizes = {
    sm: 'text-sm',
    md: 'text-base',
    lg: 'text-lg',
  };
  const safeCount = typeof count === 'number' && !isNaN(count) ? count : 0;
  return (
    <motion.div
      className="flex items-center gap-2 bg-card/80 backdrop-blur-sm rounded-full px-3 py-1.5 shadow-card"
      whileHover={{ scale: 1.05 }}
      whileTap={{ scale: 0.95 }}
    >
      <SparkIcon size={size} />
      <span className={cn('font-bold text-foreground', textSizes[size])}>
        {safeCount.toLocaleString()}
      </span>
      {showLabel && (
        <span className="text-muted-foreground text-xs">Sparks</span>
      )}
    </motion.div>
  );
}
