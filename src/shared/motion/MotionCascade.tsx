import { createElement } from 'react';
import type { ComponentPropsWithoutRef, ElementType, ReactNode } from 'react';
import type { MotionPhase } from './motion.tokens';
import './motion.css';

export type MotionCascadeProps<T extends ElementType> = {
  as?: T;
  phase?: MotionPhase;
  step?: 'short' | 'medium' | 'long';
  className?: string;
  children?: ReactNode;
} & Omit<ComponentPropsWithoutRef<T>, 'as' | 'children' | 'className'>;

export function MotionCascade<T extends ElementType = 'div'>({
  as,
  phase = 'reveal',
  step = 'short',
  className = '',
  children,
  ...props
}: MotionCascadeProps<T>) {
  const Component = as ?? 'div';

  return createElement(Component, {
    ...props,
    className: `motion-cascade${className ? ` ${className}` : ''}`,
    'data-motion-phase': phase,
    'data-motion-step': step,
  }, children);
}
