import type { ReactNode, Ref } from 'react';
import type { RetailPlatform } from '../../../shared/platform/platformCapabilities';

type Props = {
  platform: RetailPlatform;
  dialogRef: Ref<HTMLElement>;
  covered: boolean;
  onBackdropDismiss: () => void;
  children: ReactNode;
};

/**
 * Platform-owned Session Switcher shell. Session records and actions remain
 * controlled by DisplayHamperWorkspace; this component owns only the surface.
 */
export function DisplayHamperSessionPresentation({ platform, dialogRef, covered, onBackdropDismiss, children }: Props) {
  const backdropClass = 'display-hamper__sheet-backdrop display-hamper__session-backdrop display-hamper__session-backdrop--' + platform;
  const dialogClass = 'display-hamper__session-switcher display-hamper__session-switcher--' + platform;
  const common = {
    ref: dialogRef,
    className: dialogClass,
    role: 'dialog' as const,
    'aria-modal': !covered,
    'aria-hidden': covered ? true : undefined,
    'aria-labelledby': 'display-sessions-title',
    'data-session-platform': platform,
  };

  if (platform === 'mobile') {
    return (
      <div className={backdropClass} role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) onBackdropDismiss(); }}>
        <section {...common}>{children}</section>
      </div>
    );
  }

  return (
    <div className={backdropClass} role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) onBackdropDismiss(); }}>
      <aside {...common}>{children}</aside>
    </div>
  );
}