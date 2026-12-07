import { memo, useCallback, useRef, useState } from 'react';
import { LiquidDock } from './LiquidDock';
import type { LiquidDockProps } from './LiquidDock.types';
import { ShellModuleLibrary } from '../../platform/shell/ShellModuleLibrary';
import './MobileShellNavigation.css';

/** Mobile Dock owns the App Center entry and keeps it available from every registered page. */
export const MobileShellNavigation = memo(function MobileShellNavigation(props: LiquidDockProps) {
  const [appCenterOpen, setAppCenterOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const closeAppCenter = useCallback(() => {
    setAppCenterOpen(false);
    requestAnimationFrame(() => triggerRef.current?.focus());
  }, []);
  const selectItem = useCallback((id: string) => {
    if (id === 'modules') {
      setAppCenterOpen(true);
      return;
    }
    props.onSelect(id);
  }, [props.onSelect]);
  return (
    <div className="mobile-shell-navigation">
      <LiquidDock {...props} onSelect={selectItem} />
      {appCenterOpen && <ShellModuleLibrary onClose={closeAppCenter} />}
    </div>
  );
});
