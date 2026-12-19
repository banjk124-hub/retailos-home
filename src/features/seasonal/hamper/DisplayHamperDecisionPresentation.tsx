import type { MouseEvent, ReactNode, Ref } from 'react';
import { createPortal } from 'react-dom';
import type { RetailPlatform } from '../../../shared/platform/platformCapabilities';

type Props = {
  platform: RetailPlatform;
  kind: 'review' | 'exit';
  dialogRef: Ref<HTMLElement>;
  labelledBy: string;
  onBackdropDismiss?: () => void;
  children: ReactNode;
};

/** Platform-specific modal shell; the workspace retains decision and review state. */
export function DisplayHamperDecisionPresentation({ platform, kind, dialogRef, labelledBy, onBackdropDismiss, children }: Props) {
  const className = 'display-hamper__' + (kind === 'review' ? 'review' : 'exit-dialog') + ' display-hamper__decision--' + platform;
  const dialog = { ref: dialogRef, className, role: 'dialog' as const, 'aria-modal': true, 'aria-labelledby': labelledBy, 'data-decision-platform': platform };
  const backdrop = 'display-hamper__sheet-backdrop display-hamper__decision-backdrop--' + platform;
  const handleBackdrop = onBackdropDismiss ? (event: MouseEvent<HTMLDivElement>) => { if (event.target === event.currentTarget) onBackdropDismiss(); } : undefined;

  const surface = platform === 'mobile' ? (
    <div className={backdrop} role="presentation" onMouseDown={handleBackdrop}><section {...dialog}>{children}</section></div>
  ) : (
    <div className={backdrop} role="presentation" onMouseDown={handleBackdrop}><aside {...dialog}>{children}</aside></div>
  );

  // Keep modal geometry viewport-relative even when the feature root is transformed.
  return typeof document === 'undefined' ? surface : createPortal(surface, document.body);
}