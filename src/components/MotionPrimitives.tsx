import { type ReactNode } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Sun, Moon } from 'lucide-react';

export const KV_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

interface PageTransitionProps {
  pageKey: string;
  children: ReactNode;
}

/**
 * Lightweight fade + gentle upward entrance for view switches.
 */
export function PageTransition({ pageKey, children }: PageTransitionProps) {
  return (
    <motion.div
      key={pageKey}
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -6 }}
      transition={{ duration: 0.26, ease: KV_EASE }}
    >
      {children}
    </motion.div>
  );
}

interface ScrollRevealProps {
  children: ReactNode;
  className?: string;
  delay?: number;
}

/**
 * Subtle viewport reveal (runs once, never blocks critical content).
 */
export function ScrollReveal({ children, className = '', delay = 0 }: ScrollRevealProps) {
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y: 14 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.08 }}
      transition={{ duration: 0.38, delay, ease: KV_EASE }}
    >
      {children}
    </motion.div>
  );
}

interface StaggerGridProps {
  children: ReactNode;
  className?: string;
  gridKey?: string;
}

/**
 * Staggers child card entrances slightly for cohesive rhythm.
 */
export function StaggerGrid({ children, className = '', gridKey }: StaggerGridProps) {
  return (
    <motion.div
      key={gridKey}
      className={className}
      initial="hidden"
      animate="visible"
      variants={{
        hidden: {},
        visible: {
          transition: {
            staggerChildren: 0.045,
          },
        },
      }}
    >
      {children}
    </motion.div>
  );
}

interface StaggerItemProps {
  children: ReactNode;
  className?: string;
}

export function StaggerItem({ children, className = '' }: StaggerItemProps) {
  return (
    <motion.div
      className={className}
      variants={{
        hidden: { opacity: 0, y: 12 },
        visible: {
          opacity: 1,
          y: 0,
          transition: { duration: 0.32, ease: KV_EASE },
        },
      }}
    >
      {children}
    </motion.div>
  );
}

interface ThemeToggleIconProps {
  isDark: boolean;
  className?: string;
}

/**
 * Smooth rotating crossfade between Sun and Moon icons.
 */
export function ThemeToggleIcon({ isDark, className = 'w-3.5 h-3.5' }: ThemeToggleIconProps) {
  return (
    <span className="relative inline-flex items-center justify-center w-4 h-4">
      <AnimatePresence mode="wait" initial={false}>
        {isDark ? (
          <motion.span
            key="sun"
            initial={{ opacity: 0, rotate: -60, scale: 0.7 }}
            animate={{ opacity: 1, rotate: 0, scale: 1 }}
            exit={{ opacity: 0, rotate: 60, scale: 0.7 }}
            transition={{ duration: 0.22, ease: KV_EASE }}
            className="inline-flex items-center justify-center"
          >
            <Sun className={className} />
          </motion.span>
        ) : (
          <motion.span
            key="moon"
            initial={{ opacity: 0, rotate: 60, scale: 0.7 }}
            animate={{ opacity: 1, rotate: 0, scale: 1 }}
            exit={{ opacity: 0, rotate: -60, scale: 0.7 }}
            transition={{ duration: 0.22, ease: KV_EASE }}
            className="inline-flex items-center justify-center"
          >
            <Moon className={className} />
          </motion.span>
        )}
      </AnimatePresence>
    </span>
  );
}
