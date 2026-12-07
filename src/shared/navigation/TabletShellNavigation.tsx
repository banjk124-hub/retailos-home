import { memo, useCallback, useState } from 'react';
import { LibraryBig } from 'lucide-react';
import { LiquidDock } from './LiquidDock';
import { MotionIcon } from '../icons';
import { Surface } from '../components/surface/Surface';
import type { LiquidDockProps } from './LiquidDock.types';
import { ShellModuleLibrary } from '../../platform/shell/ShellModuleLibrary';
import './TabletShellNavigation.css';

/** Tablet compatibility layout with a shared Shell-owned Application Hub. */
export const TabletShellNavigation = memo(function TabletShellNavigation({
  items, activeId, onSelect, action, label = 'Điều hướng chính',
}: LiquidDockProps) {
  const isHomeNavigation = items.some((item) => item.id === 'modules');
  const [appCenterOpen, setAppCenterOpen] = useState(false);
  const closeAppCenter = useCallback(() => setAppCenterOpen(false), []);
  const selectItem = useCallback((id: string) => {
    if (id === 'modules') {
      setAppCenterOpen(true);
      return;
    }
    onSelect(id);
  }, [onSelect]);
  return (
    <div className="shell-navigation shell-navigation--tablet-compat">
      <Surface as="nav" variant="floating" className="shell-navigation__desktop" aria-label={label}>
        <div className="shell-navigation__items">
          {items.map((item) => {
            const active = item.id === activeId && !item.disabled;
            return <button key={item.id} type="button"
              className={`shell-navigation__item${active ? ' is-active' : ''}`}
              aria-label={item.id === 'modules' ? 'Ứng dụng' : item.label} aria-current={active ? 'location' : undefined}
              aria-disabled={item.disabled || undefined} disabled={item.disabled}
              title={item.id === 'modules' ? 'Ứng dụng' : item.label} onClick={() => selectItem(item.id)}>
              <span className="shell-navigation__icon"><MotionIcon icon={item.icon} variant={item.id === 'home' ? 'home' : 'navigation'} active={active} state={item.disabled ? 'disabled' : active ? 'active' : 'idle'} size={21} /></span>
              <span className="shell-navigation__label">{item.id === 'modules' ? 'Ứng dụng' : item.label}</span>
              {Boolean(item.noticeCount) && <span className="shell-navigation__badge" aria-label={`${item.noticeCount} thông báo đang chờ`}>{item.noticeCount}</span>}
            </button>;
          })}
        </div>
        {!isHomeNavigation && <div className="shell-navigation__utility"><button type="button" className="shell-navigation__action"
          aria-label="Mở Trung tâm ứng dụng" title="Trung tâm ứng dụng" aria-expanded={appCenterOpen} onClick={() => setAppCenterOpen((open) => !open)}>
          <MotionIcon icon={LibraryBig} variant="navigation" size={21} /><span>Ứng dụng</span>
        </button></div>}
        {action && <div className="shell-navigation__utility"><button type="button"
          className="shell-navigation__action" aria-label={action.label} title={action.label}
          disabled={action.disabled} onClick={(event) => action.onSelect(event)}>
          <MotionIcon icon={action.icon} variant="navigation" state={action.disabled ? 'disabled' : 'idle'} size={21} /><span>{action.label}</span>
        </button></div>}
      </Surface>
      <div className="shell-navigation__mobile"><LiquidDock items={items} activeId={activeId} onSelect={selectItem} action={action} label={label} /></div>
      {appCenterOpen && <ShellModuleLibrary onClose={closeAppCenter} />}
    </div>
  );
});
