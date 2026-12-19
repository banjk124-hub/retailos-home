import { useEffect, useState } from 'react';

function readViewportHeight(): number {
  if (typeof window === 'undefined') return 0;
  return Math.round(Math.min(window.innerHeight, window.visualViewport?.height ?? window.innerHeight));
}

/** Tracks the visible viewport (including mobile browser chrome and keyboard changes). */
export function useHamperViewportHeight(): number {
  const [height, setHeight] = useState(readViewportHeight);

  useEffect(() => {
    const update = () => setHeight(readViewportHeight());
    const visualViewport = window.visualViewport;
    window.addEventListener('resize', update);
    window.addEventListener('orientationchange', update);
    visualViewport?.addEventListener('resize', update);
    return () => {
      window.removeEventListener('resize', update);
      window.removeEventListener('orientationchange', update);
      visualViewport?.removeEventListener('resize', update);
    };
  }, []);

  return height;
}