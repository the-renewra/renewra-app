import { useApp } from '@/contexts/AppContext';
import { motion, AnimatePresence } from 'framer-motion';

export function GlobalLoadingBar() {
  const { isLoading } = useApp();
  return (
    <AnimatePresence>
      {isLoading && (
        <motion.div
          key="global-loading-bar"
          initial={{ width: 0 }}
          animate={{ width: '100%' }}
          exit={{ width: 0 }}
          transition={{ duration: 0.4 }}
          className="fixed top-0 left-0 right-0 h-1 z-[9999] bg-gradient-to-r from-primary to-accent"
        />
      )}
    </AnimatePresence>
  );
}
