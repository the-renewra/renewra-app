import { motion } from 'framer-motion';
import { cn } from '@/lib/utils';
import { ensurePath, ensurePathSequence } from '@/utils/svg';
import { track } from '@/lib/tracking';


interface PhoenixMascotProps {
  level?: number;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
  showLevel?: boolean;
}


export function PhoenixMascot({ level = 1, size = 'md', className, showLevel = true }: PhoenixMascotProps) {
  // Defensive: always use a valid number for level
  const safeLevel = Number.isFinite(Number(level)) && Number(level) > 0 ? Number(level) : 1;
  const safeSize = ['sm', 'md', 'lg', 'xl'].includes(size) ? size : 'md';
  const sizeClasses = {
    sm: 'w-16 h-16',
    md: 'w-24 h-24',
    lg: 'w-32 h-32',
    xl: 'w-48 h-48',
  };

  // Scale based on level (10% per level, capped at 2x)
  const scale = Math.min(1 + (safeLevel - 1) * 0.1, 2);

  // Color evolution based on level
  const getColors = (lvl: number) => {
    if (!Number.isFinite(lvl) || lvl < 1) lvl = 1;
    if (lvl >= 20) return { primary: '#FFD700', secondary: '#FF4500', accent: '#FF6B35' }; // Golden
    if (lvl >= 15) return { primary: '#FF6B35', secondary: '#FF4500', accent: '#FFD700' }; // Fiery
    if (lvl >= 10) return { primary: '#FF8C00', secondary: '#FF6347', accent: '#FFD700' }; // Orange
    if (lvl >= 5) return { primary: '#FFA500', secondary: '#FF7F50', accent: '#FFD700' }; // Warm
    return { primary: '#FF7F50', secondary: '#FF6347', accent: '#FFA500' }; // Starting
  };

  const colors = getColors(safeLevel);

  // Validate colors before rendering to prevent undefined SVG attributes
  if (!colors.primary || !colors.secondary || !colors.accent) {
    console.error('Invalid colors for PhoenixMascot:', colors);
    track('phoenix_render_error', { colors });
    return null;
  }

  return (
      <div className={cn('relative flex flex-col items-center', className)}>
      <motion.div
        className={cn('relative', sizeClasses[size])}
        animate={{ 
          y: [0, -5, 0],
          rotate: [0, 2, -2, 0],
        }}
        transition={{ 
          duration: 3,
          repeat: Infinity,
          ease: 'easeInOut',
        }}
        style={{ scale }}
      >
        <svg viewBox="0 0 100 100" className="w-full h-full drop-shadow-lg">
          {/* Glow effect */}
          <defs>
            <radialGradient id="phoenixGlow" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor={colors.accent} stopOpacity="0.6" />
              <stop offset="100%" stopColor={colors.accent} stopOpacity="0" />
            </radialGradient>
            <linearGradient id="bodyGradient" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor={colors.primary} />
              <stop offset="100%" stopColor={colors.secondary} />
            </linearGradient>
            <linearGradient id="wingGradient" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor={colors.accent} />
              <stop offset="100%" stopColor={colors.primary} />
            </linearGradient>
          </defs>
          
          {/* Background glow */}
          <circle cx="50" cy="50" r="45" fill="url(#phoenixGlow)" />
          
          {/* Tail feathers */}
          <motion.path
            d={ensurePath('M50 85 Q35 95 25 90 Q40 85 50 75')}
            fill={colors.secondary}
            animate={{ d: ensurePathSequence(['M50 85 Q35 95 25 90 Q40 85 50 75', 'M50 85 Q35 98 22 92 Q40 85 50 75', 'M50 85 Q35 95 25 90 Q40 85 50 75']) }}
            transition={{ duration: 2, repeat: Infinity }}
          />
          <motion.path
            d={ensurePath('M50 85 Q65 95 75 90 Q60 85 50 75')}
            fill={colors.secondary}
            animate={{ d: ensurePathSequence(['M50 85 Q65 95 75 90 Q60 85 50 75', 'M50 85 Q65 98 78 92 Q60 85 50 75', 'M50 85 Q65 95 75 90 Q60 85 50 75']) }}
            transition={{ duration: 2, repeat: Infinity }}
          />
          
          {/* Left wing */}
          <motion.path
            d={ensurePath('M25 50 Q5 35 15 20 Q25 35 35 45 Q30 50 25 50')}
            fill="url(#wingGradient)"
            animate={{ 
              d: ensurePathSequence([
                'M25 50 Q5 35 15 20 Q25 35 35 45 Q30 50 25 50',
                'M25 50 Q0 30 10 15 Q25 35 35 45 Q30 50 25 50',
                'M25 50 Q5 35 15 20 Q25 35 35 45 Q30 50 25 50'
              ])
            }}
            transition={{ duration: 1.5, repeat: Infinity }}
          />
          
          {/* Right wing */}
          <motion.path
            d={ensurePath('M75 50 Q95 35 85 20 Q75 35 65 45 Q70 50 75 50')}
            fill="url(#wingGradient)"
            animate={{ 
              d: ensurePathSequence([
                'M75 50 Q95 35 85 20 Q75 35 65 45 Q70 50 75 50',
                'M75 50 Q100 30 90 15 Q75 35 65 45 Q70 50 75 50',
                'M75 50 Q95 35 85 20 Q75 35 65 45 Q70 50 75 50'
              ])
            }}
            transition={{ duration: 1.5, repeat: Infinity }}
          />
          
          {/* Body */}
          <ellipse cx="50" cy="55" rx="20" ry="25" fill="url(#bodyGradient)" />
          
          {/* Head */}
          <circle cx="50" cy="30" r="15" fill="url(#bodyGradient)" />
          
          {/* Crest/Crown */}
          <motion.path
            d={ensurePath('M40 18 Q45 5 50 15 Q55 5 60 18')}
            fill={colors.accent}
            stroke={colors.primary}
            strokeWidth="1"
            animate={{ 
              d: ensurePathSequence([
                'M40 18 Q45 5 50 15 Q55 5 60 18',
                'M40 18 Q45 2 50 12 Q55 2 60 18',
                'M40 18 Q45 5 50 15 Q55 5 60 18'
              ])
            }}
            transition={{ duration: 2, repeat: Infinity }}
          />
          
          {/* Eyes */}
          <circle cx="43" cy="28" r="4" fill="#1a1a2e" />
          <circle cx="57" cy="28" r="4" fill="#1a1a2e" />
          <circle cx="44" cy="27" r="1.5" fill="white" />
          <circle cx="58" cy="27" r="1.5" fill="white" />
          
          {/* Beak */}
          <path d={ensurePath('M47 35 L50 42 L53 35 Z')} fill={colors.accent} />
          
          {/* Chest flame pattern */}
          <path
            d={ensurePath('M40 50 Q50 45 60 50 Q55 60 50 65 Q45 60 40 50')}
            fill={colors.accent}
            opacity="0.7"
          />
        </svg>
        
        {/* Floating particles */}
        {safeLevel >= 5 && (
          <>
            <motion.div
              className="absolute w-2 h-2 rounded-full bg-spark"
              style={{ top: '10%', left: '20%' }}
              animate={{ 
                y: [-10, -30, -10],
                opacity: [0, 1, 0],
                scale: [0.5, 1, 0.5],
              }}
              transition={{ duration: 2, repeat: Infinity, delay: 0 }}
            />
            <motion.div
              className="absolute w-1.5 h-1.5 rounded-full bg-streak"
              style={{ top: '15%', right: '25%' }}
              animate={{ 
                y: [-5, -25, -5],
                opacity: [0, 1, 0],
                scale: [0.5, 1, 0.5],
              }}
              transition={{ duration: 2.5, repeat: Infinity, delay: 0.5 }}
            />
          </>
        )}
      </motion.div>
      
      {showLevel && (
        <motion.div
          className="mt-2 flex items-center gap-1 bg-card rounded-full px-3 py-1 shadow-card"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <span className="text-xs text-muted-foreground">Level</span>
          <span className="font-bold text-level">{safeLevel}</span>
        </motion.div>
      )}
    </div>
  );
}
