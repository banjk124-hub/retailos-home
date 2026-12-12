import { useCallback, useEffect, useState, type AnimationEvent } from 'react';
import { useMotionState } from './MotionProvider';

export function useMotionSheetPresence(open: boolean, onClose?: () => void) {
  const [isPresent, setIsPresent] = useState(open);
  const [isExiting, setIsExiting] = useState(false);
  const { prefersReducedMotion } = useMotionState();

  useEffect(() => {
    if (open) {
      setIsPresent(true);
      setIsExiting(false);
      return;
    }
    if (!isPresent || isExiting) return;
    if (prefersReducedMotion) setIsPresent(false);
    else setIsExiting(true);
  }, [open, isPresent, isExiting, prefersReducedMotion]);

  const requestClose = useCallback(() => {
    if (!isPresent || isExiting) return;
    if (prefersReducedMotion) setIsPresent(false);
    else setIsExiting(true);
    onClose?.();
  }, [isPresent, isExiting, prefersReducedMotion, onClose]);

  const onAnimationEnd = useCallback((event: AnimationEvent<HTMLElement>) => {
    if (
      isExiting &&
      event.target === event.currentTarget &&
      event.animationName === 'motion-sheet-exit'
    ) {
      setIsPresent(false);
      setIsExiting(false);
    }
  }, [isExiting]);

  return { isPresent, isExiting, requestClose, onAnimationEnd };
}
