import { forwardRef } from 'react';
import type { ComponentPropsWithoutRef, CSSProperties } from 'react';
import { MOTION_PRESETS } from './motion.presets';
import '../components/surface/surface.css';
import './motion.css';

export type MotionOrigin = {
  x: number;
  y: number;
};

type MotionStyle = CSSProperties & {
  '--motion-origin-x': string;
  '--motion-origin-y': string;
};

type Props = ComponentPropsWithoutRef<'section'> & {
  origin?: MotionOrigin;
  exiting?: boolean;
};

export const MotionSheet = forwardRef<HTMLElement, Props>(function MotionSheet({
  origin,
  exiting = false,
  className = '',
  style,
  ...props
}, ref) {
  const motionStyle: MotionStyle = {
    ...style,
    '--motion-origin-x': origin ? `${origin.x}px` : '50vw',
    '--motion-origin-y': origin ? `${origin.y}px` : '50vh',
  };

  return (
    <section
      {...props}
      ref={ref}
      className={`motion-sheet surface surface--floating${className ? ` ${className}` : ''}`}
      data-motion-preset={MOTION_PRESETS.sheet}
      data-motion-state={exiting ? 'exit' : 'enter'}
      style={motionStyle}
    />
  );
});
