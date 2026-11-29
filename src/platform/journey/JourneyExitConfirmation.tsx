import { useEffect, useRef, useState, type AnimationEvent } from 'react';
import { createPortal } from 'react-dom';
import { useBodyScrollLock } from '../../shared/hooks/useBodyScrollLock';
import { useMotionState } from '../../shared/motion';
import { useJourneyController, useJourneySnapshot } from './JourneyControllerProvider';
import './JourneyExitConfirmation.css';

export function JourneyExitConfirmation() {
  const controller = useJourneyController();
  const { exitConfirmation } = useJourneySnapshot();
  const { prefersReducedMotion } = useMotionState();
  const [closing, setClosing] = useState<{ id: string; confirmed: boolean } | null>(null);
  const cancelRef = useRef<HTMLButtonElement>(null);
  const confirmRef = useRef<HTMLButtonElement>(null);
  const closingRef = useRef(false);
  const decisionRef = useRef<boolean | null>(null);

  useBodyScrollLock(Boolean(exitConfirmation));

  const beginClose = (confirmed: boolean) => {
    if (!exitConfirmation || closingRef.current) return;
    closingRef.current = true;
    decisionRef.current = confirmed;
    setClosing({ id: exitConfirmation.id, confirmed });
  };

  useEffect(() => {
    if (!exitConfirmation) return;
    closingRef.current = false;
    decisionRef.current = null;
    const previouslyFocused = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    cancelRef.current?.focus();
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
        if (!closingRef.current) beginClose(false);
        return;
      }
      if (event.key !== 'Tab') return;
      const first = cancelRef.current;
      const last = confirmRef.current;
      if (!first || !last) return;
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    document.addEventListener('keydown', handleKeyDown, true);
    return () => {
      document.removeEventListener('keydown', handleKeyDown, true);
      if (decisionRef.current !== true && previouslyFocused?.isConnected) previouslyFocused.focus();
    };
  }, [exitConfirmation?.id]);

  if (!exitConfirmation) return null;

  const isClosing = closing?.id === exitConfirmation.id;
  const finishClose = (event: AnimationEvent<HTMLDivElement>) => {
    if (event.target !== event.currentTarget || event.animationName !== 'journey-exit-overlay-close') return;
    if (!isClosing) return;
    controller.resolveExitConfirmation(exitConfirmation.id, closing?.confirmed === true);
    closingRef.current = false;
    setClosing(null);
  };

  return createPortal(
    <div
      className={`journey-exit-overlay${isClosing ? ' journey-exit-overlay--closing' : ''}`}
      data-motion={prefersReducedMotion ? 'reduced' : 'full'}
      onAnimationEnd={finishClose}
      onClick={(event) => {
        if (event.target === event.currentTarget) beginClose(false);
      }}
    >
      <section
        className="journey-exit-dialog"
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="journey-exit-title"
        aria-describedby="journey-exit-message"
      >
        <span className="journey-exit-dialog__eyebrow">XÁC NHẬN RỜI TRANG</span>
        <h2 id="journey-exit-title">{exitConfirmation.title}</h2>
        <p id="journey-exit-message">{exitConfirmation.message}</p>
        <div className="journey-exit-dialog__actions">
          <button ref={cancelRef} type="button" className="journey-exit-dialog__stay" disabled={isClosing} onClick={() => beginClose(false)}>
            {exitConfirmation.cancelLabel}
          </button>
          <button ref={confirmRef} type="button" className="journey-exit-dialog__confirm" disabled={isClosing} onClick={() => beginClose(true)}>
            {exitConfirmation.confirmLabel}
          </button>
        </div>
      </section>
    </div>,
    document.body,
  );
}
