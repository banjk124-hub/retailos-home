import { createContext, useContext, useLayoutEffect, type ReactNode } from 'react';
import { MOTION_CONFIG } from './motion.config';
import { useMotionPreferences } from './hooks/useMotionPreferences';

type MotionPreferences = ReturnType<typeof useMotionPreferences>;

const MotionContext = createContext<MotionPreferences | null>(null);

type Props = {
  children: ReactNode;
};

export function MotionProvider({ children }: Props) {
  const preferences = useMotionPreferences();

  useLayoutEffect(() => {
    const root = document.documentElement;
    root.dataset.motionPreference = preferences.prefersReducedMotion ? 'reduced' : 'full';
    root.style.setProperty('--journey-page-transition-duration', `${MOTION_CONFIG.journey.pageTransitionMs}ms`);
    root.style.setProperty('--journey-page-transition-neutral-duration', `${MOTION_CONFIG.journey.pageTransitionNeutralMs}ms`);
    root.style.setProperty('--journey-page-transition-reduced-duration', `${MOTION_CONFIG.journey.pageTransitionReducedMs}ms`);
  }, [preferences.prefersReducedMotion]);

  return (
    <MotionContext.Provider value={preferences}>
      {children}
    </MotionContext.Provider>
  );
}

export function useMotionState() {
  const preferences = useContext(MotionContext);
  if (!preferences) {
    throw new Error('useMotionState must be used within MotionProvider.');
  }
  return preferences;
}
