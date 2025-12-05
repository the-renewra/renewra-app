import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface BadgeUnlockProps {
  isOpen: boolean;
  onClose: () => void;
  badge: {
    title: string;
    description: string;
    icon: string;
  } | null;
}

export function BadgeUnlock({ isOpen, onClose, badge }: BadgeUnlockProps) {
  const [confetti, setConfetti] = useState<{ id: number; x: number; color: string }[]>([]);

  useEffect(() => {
    if (isOpen && badge) {
      // Generate confetti
      const colors = ['#FFD700', '#FF6B35', '#FFA500', '#FF4500', '#FFB347'];
      const newConfetti = Array.from({ length: 50 }, (_, i) => ({
        id: i,
        x: Math.random() * 100,
        color: colors[Math.floor(Math.random() * colors.length)],
      }));
      setConfetti(newConfetti);

      // Haptic feedback
      if (navigator.vibrate) {
        navigator.vibrate([100, 50, 100, 50, 200]);
      }
    }
  }, [isOpen, badge]);

  if (!badge) return null;

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-background/80 backdrop-blur-sm"
          onClick={onClose}
        >
          {/* Confetti */}
          {confetti.map((piece) => (
            <motion.div
              key={piece.id}
              className="absolute w-3 h-3 rounded-full"
              style={{
                left: `${piece.x}%`,
                backgroundColor: piece.color,
              }}
              initial={{ y: '50%', opacity: 1, scale: 1 }}
              animate={{
                y: ['-50%', '150%'],
                opacity: [1, 1, 0],
                rotate: [0, 720],
                scale: [1, 0.5],
              }}
              transition={{
                duration: 2,
                ease: 'easeOut',
                delay: Math.random() * 0.5,
              }}
            />
          ))}

          <motion.div
            initial={{ scale: 0, rotate: -180 }}
            animate={{ scale: 1, rotate: 0 }}
            exit={{ scale: 0, rotate: 180 }}
            transition={{ 
              type: 'spring',
              duration: 3,
              bounce: 0.5,
            }}
            className="relative bg-card rounded-3xl p-8 shadow-glow max-w-sm mx-4 text-center"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              aria-label="Close badge unlock dialog"
              title="Close"
              onClick={onClose}
              className="absolute top-4 right-4 text-muted-foreground hover:text-foreground"
            >
              <X className="w-5 h-5" />
            </button>

            <motion.div
              animate={{ 
                scale: [1, 1.1, 1],
                rotate: [0, 5, -5, 0],
              }}
              transition={{ 
                duration: 2,
                repeat: Infinity,
                ease: 'easeInOut',
              }}
              className="text-7xl mb-4"
            >
              {badge.icon}
            </motion.div>

            <motion.h2
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3 }}
              className="text-2xl font-bold text-gradient mb-2"
            >
              Badge Unlocked!
            </motion.h2>

            <motion.h3
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.4 }}
              className="text-xl font-semibold text-foreground mb-2"
            >
              {badge.title}
            </motion.h3>

            <motion.p
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.5 }}
              className="text-muted-foreground mb-6"
            >
              {badge.description}
            </motion.p>

            <Button variant="hero" onClick={onClose} className="w-full">
              Awesome!
            </Button>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
