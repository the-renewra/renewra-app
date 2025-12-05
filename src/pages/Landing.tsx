import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ChevronRight, Sparkles, Target, Zap, Users, Download } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { SeasonalParticles } from '@/components/SeasonalParticles';
import { PhoenixMascot } from '@/components/PhoenixMascot';
import { SparkIcon } from '@/components/SparkIcon';
import { getCurrentSeason } from '@/lib/db';
import { useEffect, useState } from 'react';

const features = [
  {
    icon: Target,
    title: '10-Min Micro-Routines',
    description: 'Quick, powerful routines that fit into any schedule',
  },
  {
    icon: Zap,
    title: 'Gamified Progress',
    description: 'Earn Sparks, level up, and unlock rewards',
  },
  {
    icon: Sparkles,
    title: 'Seasonal Resets',
    description: 'New Year, Ramadan, Back-to-School & more',
  },
  {
    icon: Users,
    title: 'Community Challenges',
    description: 'Join thousands in seasonal transformations',
  },
];

const testimonials = [
  {
    text: "Renewra helped me build a morning routine that actually sticks!",
    author: "Sarah K.",
    stat: "30-day streak",
  },
  {
    text: "Joined 50K in the Ramadan Renewra challenge. Life-changing!",
    author: "Ahmed M.",
    stat: "Level 12",
  },
  {
    text: "The micro-routines are perfect for my busy schedule.",
    author: "Mike T.",
    stat: "100+ Sparks",
  },
];

export default function Landing() {
  const navigate = useNavigate();
  const season = getCurrentSeason();
  const [canInstall, setCanInstall] = useState(false);
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);

  useEffect(() => {
    const handler = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e);
      setCanInstall(true);
    };

    window.addEventListener('beforeinstallprompt', handler);
    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  const handleInstall = async () => {
    if (deferredPrompt) {
      deferredPrompt.prompt();
      const { outcome } = await deferredPrompt.userChoice;
      if (outcome === 'accepted') {
        setCanInstall(false);
      }
      setDeferredPrompt(null);
    }
  };

  const getSeasonalMessage = () => {
    switch (season) {
      case 'winter':
        return 'Start Your New Year Reset';
      case 'spring':
        return 'Spring Into New Habits';
      case 'summer':
        return 'Summer Wellness Reset';
      case 'autumn':
      default:
        return 'Post-Holiday Detox Awaits';
    }
  };

  const handleStartReset = () => {
    navigate('/onboarding');
  };
  return (
    <div className="min-h-screen bg-background relative overflow-hidden">
      <SeasonalParticles />
      
      {/* Hero Section */}
      <section className="relative min-h-screen flex flex-col items-center justify-center px-4 py-20">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="text-center max-w-3xl mx-auto z-10"
        >
          {/* Logo/Mascot */}
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ type: 'spring', delay: 0.2 }}
            className="mb-8"
          >
            <PhoenixMascot level={1} size="xl" showLevel={false} />
          </motion.div>

          {/* Seasonal badge */}
          <motion.div
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.3 }}
            className="inline-flex items-center gap-2 bg-primary/10 text-primary rounded-full px-4 py-2 mb-6"
          >
            <SparkIcon size="sm" />
            <span className="text-sm font-medium">{getSeasonalMessage()}</span>
          </motion.div>

          {/* Main headline */}
          <motion.h1
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4 }}
            className="text-display-lg text-foreground mb-6"
          >
            Level Up Your Life with{' '}
            <span className="text-gradient">Seasonal Resets</span>
          </motion.h1>

          {/* Subheadline */}
          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.5 }}
            className="text-xl text-muted-foreground mb-8 max-w-xl mx-auto"
          >
            10-Min Micro-Routines for Real Upgrades – No Overwhelm, Just Wins.
          </motion.p>

          {/* CTA Buttons */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.6 }}
            className="flex flex-col sm:flex-row items-center justify-center gap-4"
          >
            <Button
              variant="hero"
              size="xl"
              onClick={handleStartReset}
              className="w-full sm:w-auto"
            >
              Start Your Reset
              <ChevronRight className="w-5 h-5" />
            </Button>
            
            {canInstall && (
              <Button
                variant="outline"
                size="lg"
                onClick={handleInstall}
                className="w-full sm:w-auto"
              >
                <Download className="w-4 h-4" />
                Install App
              </Button>
            )}
          </motion.div>
        </motion.div>

        {/* Scroll indicator */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1, y: [0, 10, 0] }}
          transition={{ delay: 1, duration: 2, repeat: Infinity }}
          className="absolute bottom-8 left-1/2 -translate-x-1/2"
        >
          <div className="w-6 h-10 rounded-full border-2 border-muted-foreground/30 flex items-start justify-center p-2">
            <div className="w-1.5 h-2.5 rounded-full bg-primary" />
          </div>
        </motion.div>
      </section>

      {/* Features Section */}
      <section className="py-20 px-4 bg-muted/30">
        <div className="max-w-5xl mx-auto">
          <motion.h2
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-display-md text-center text-foreground mb-12"
          >
            Your Path to <span className="text-gradient">Transformation</span>
          </motion.h2>

          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {features.map((feature, index) => (
              <motion.div
                key={feature.title}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: index * 0.1 }}
                className="bg-card rounded-2xl p-6 shadow-card hover:shadow-glow transition-shadow duration-300"
              >
                <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center mb-4">
                  <feature.icon className="w-6 h-6 text-primary" />
                </div>
                <h3 className="font-bold text-foreground mb-2">{feature.title}</h3>
                <p className="text-sm text-muted-foreground">{feature.description}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Testimonials Section */}
      <section className="py-20 px-4">
        <div className="max-w-5xl mx-auto">
          <motion.h2
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-display-md text-center text-foreground mb-12"
          >
            Join the <span className="text-gradient">Reset Movement</span>
          </motion.h2>

          <div className="flex overflow-x-auto gap-6 pb-4 snap-x snap-mandatory scrollbar-hide">
            {testimonials.map((testimonial, index) => (
              <motion.div
                key={index}
                initial={{ opacity: 0, scale: 0.9 }}
                whileInView={{ opacity: 1, scale: 1 }}
                viewport={{ once: true }}
                transition={{ delay: index * 0.1 }}
                className="flex-shrink-0 w-80 snap-center bg-card rounded-2xl p-6 shadow-card"
              >
                <p className="text-foreground mb-4 italic">"{testimonial.text}"</p>
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-foreground">{testimonial.author}</span>
                  <span className="text-sm text-primary font-medium">{testimonial.stat}</span>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Final CTA Section */}
      <section className="py-20 px-4 bg-gradient-to-b from-background to-muted/50">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="max-w-xl mx-auto text-center"
        >
          <h2 className="text-display-sm text-foreground mb-4">
            Ready to Transform?
          </h2>
          <p className="text-muted-foreground mb-8">
            Start with just 10 minutes a day. Your future self will thank you.
          </p>
          <Button
            variant="hero"
            size="xl"
            onClick={() => navigate('/onboarding')}
          >
            Begin Your Journey
            <ChevronRight className="w-5 h-5" />
          </Button>
        </motion.div>
      </section>

      {/* Footer */}
      <footer className="py-8 px-4 border-t border-border">
        <div className="max-w-5xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4 text-sm text-muted-foreground">
          <div className="flex items-center gap-2">
            <SparkIcon size="sm" animated={false} />
            <span className="font-semibold text-foreground">Renewra</span>
          </div>
          <div className="flex items-center gap-6">
            <a href="#" className="hover:text-foreground transition-colors">Privacy</a>
            <a href="#" className="hover:text-foreground transition-colors">Terms</a>
            <a href="#" className="hover:text-foreground transition-colors">Support</a>
          </div>
          <p>© 2024 Renewra. All rights reserved.</p>
        </div>
      </footer>
    </div>
  );
}
