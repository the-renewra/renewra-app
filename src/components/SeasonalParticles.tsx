import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { getCurrentSeason } from '@/lib/db';

interface Particle {
  id: number;
  x: number;
  delay: number;
  duration: number;
  size: number;
}

export function SeasonalParticles() {
  const [particles, setParticles] = useState<Particle[]>([]);
  const season = getCurrentSeason();

  useEffect(() => {
    const newParticles: Particle[] = Array.from({ length: 20 }, (_, i) => ({
      id: i,
      x: Math.random() * 100,
      delay: Math.random() * 5,
      duration: 8 + Math.random() * 4,
      size: 8 + Math.random() * 8,
    }));
    setParticles(newParticles);
  }, []);

  const getParticleContent = () => {
    switch (season) {
      case 'winter':
        return '❄️';
      case 'spring':
        return '🌸';
      case 'summer':
        return '☀️';
      case 'autumn':
      default:
        return '🍂';
    }
  };

  return (
    <div className="fixed inset-0 pointer-events-none overflow-hidden z-0">
      {particles.map((particle) => (
        <motion.div
          key={particle.id}
          className="absolute opacity-40"
          style={{
            left: `${particle.x}%`,
            fontSize: particle.size,
          }}
          initial={{ y: -50, rotate: 0, opacity: 0 }}
          animate={{
            y: ['0vh', '110vh'],
            rotate: [0, 360],
            opacity: [0, 0.6, 0.6, 0],
          }}
          transition={{
            duration: particle.duration,
            delay: particle.delay,
            repeat: Infinity,
            ease: 'linear',
          }}
        >
          {getParticleContent()}
        </motion.div>
      ))}
    </div>
  );
}
