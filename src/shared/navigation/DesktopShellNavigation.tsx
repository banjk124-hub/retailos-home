import { memo, useCallback, useRef, useState } from 'react';
import { LibraryBig } from 'lucide-react';
import { MotionIcon } from '../icons';
import { Surface } from '../components/surface/Surface';
import type { LiquidDockProps } from './LiquidDock.types';
import { DesktopShellModuleLibrary } from '../../platform/shell/DesktopShellModuleLibrary';
import './DesktopShellNavigation.css';

/** Desktop-owned navigation rendering over the shared destination contract. */
export const DesktopShellNavigation = memo(function DesktopShellNavigation({
  items, activeId, onSelect, action, label = 'Điều hướng chính',
}: LiquidDockProps) {
  const isHomeNavigation = items.some((item) => item.id === 'modules');
  const [libraryOpen, setLibraryOpen] = useState(false);
  const libraryButtonRef = useRef<HTMLButtonElement>(null);
  const closeLibrary = useCallback(() => {
    setLibraryOpen(false);
    requestAnimationFrame(() => libraryButtonRef.current?.focus());
  }, []);

  return (
    <>
      <Surface as="nav" variant="floating" className="desktop-shell-navigation" aria-label={label}>
        <div className="desktop-shell-navigation__items">
          {items.map((item) => {
            const active = item.id === activeId && !item.disabled;
            const isHomeLibraryAnchor = isHomeNavigation && item.id === 'modules';
            return (
              <button key={item.id} type="button"
                className={`desktop-shell-navigation__item${active ? ' is-active' : ''}`}
                aria-label={isHomeLibraryAnchor ? 'Ứng dụng' : item.label} aria-current={active ? 'location' : undefined}
                aria-disabled={item.disabled || undefined} disabled={item.disabled}
                title={isHomeLibraryAnchor ? 'Ứng dụng' : item.label} onClick={() => isHomeLibraryAnchor ? setLibraryOpen(true) : onSelect(item.id)}>
                <span className="desktop-shell-navigation__icon">
                  {isHomeLibraryAnchor
                    ? <LibraryBig size={21} />
                    : <MotionIcon icon={item.icon} variant={item.id === 'home' ? 'home' : 'navigation'} active={active} state={item.disabled ? 'disabled' : active ? 'active' : 'idle'} size={21} />}
                </span>
                <span className="desktop-shell-navigation__label">{isHomeLibraryAnchor ? 'Ứng dụng' : item.label}</span>
                {Boolean(item.noticeCount) && <span className="desktop-shell-navigation__badge" aria-label={`${item.noticeCount} thông báo đang chờ`}>{item.noticeCount}</span>}
              </button>
            );
          })}
        </div>
        {!isHomeNavigation && <>
          <div className="desktop-shell-navigation__library-utility">
            <button ref={libraryButtonRef} type="button" className={`desktop-shell-navigation__library${libraryOpen ? ' is-open' : ''}`}
              aria-label="Mở Trung tâm ứng dụng" aria-expanded={libraryOpen} aria-haspopup="dialog" title="Trung tâm ứng dụng"
              onClick={() => setLibraryOpen((open) => !open)}>
              <LibraryBig size={20} />
              <span>Ứng dụng</span>
            </button>
          </div>
          {libraryOpen && <DesktopShellModuleLibrary triggerRef={libraryButtonRef} onClose={closeLibrary} />}
        </>}
        {action && <div className="desktop-shell-navigation__utility">
          <button type="button" className="desktop-shell-navigation__action"
            aria-label={action.label} title={action.label} disabled={action.disabled}
            onClick={(event) => action.onSelect(event)}>
            <MotionIcon icon={action.icon} variant="navigation" state={action.disabled ? 'disabled' : 'idle'} size={21} />
            <span>{action.label}</span>
          </button>
        </div>}
      </Surface>
    </>
  );
});
