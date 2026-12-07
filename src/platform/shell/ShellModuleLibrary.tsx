import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { AppWindow, Search, X } from 'lucide-react';
import { MODULE_LIBRARIES, MODULE_REGISTRY, type ModuleLibraryDefinition, type RetailModule } from '../../features/home/moduleRegistry';
import { getLibraryIcon, getModuleIcon } from '../../features/home/homeIconRegistry';
import { MotionIcon } from '../../shared/icons';
import { useJourneyController, useJourneySnapshot } from '../journey/JourneyControllerProvider';
import { getActiveJourneyDestination } from '../journey/journeyController';
import { isJourneyDestinationResolvable } from '../journey/journeyPageRegistry';
import './ShellModuleLibrary.css';

type Props = { onClose: () => void };

export function ShellModuleLibrary({ onClose }: Props) {
  const controller = useJourneyController();
  const snapshot = useJourneySnapshot();
  const destination = getActiveJourneyDestination(snapshot);
  const activeModuleId = destination.kind === 'feature' ? destination.moduleId : null;
  const [selectedLibrary, setSelectedLibrary] = useState<ModuleLibraryDefinition>(
    () => MODULE_LIBRARIES.find((library) => activeModuleId && library.moduleIds.includes(activeModuleId)) ?? MODULE_LIBRARIES[0],
  );
  const [search, setSearch] = useState('');
  const [message, setMessage] = useState('');
  const dialogRef = useRef<HTMLElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);

  const allModules = useMemo(() => MODULE_REGISTRY.map((module) => ({
    ...module,
    library: MODULE_LIBRARIES.find((library) => library.moduleIds.includes(module.id)),
  })), []);
  const query = search.trim().toLocaleLowerCase('vi');
  const visibleModules = useMemo(() => allModules.filter(({ title, description, group, library }) =>
    !query || `${title} ${description} ${group} ${library?.title ?? ''}`.toLocaleLowerCase('vi').includes(query),
  ), [allModules, query]);
  const groupedModules = useMemo(() => {
    const source = query ? visibleModules : visibleModules.filter((module) => module.library?.id === selectedLibrary.id);
    return MODULE_LIBRARIES.map((library) => ({
      library,
      modules: source.filter((module) => module.library?.id === library.id),
    })).filter((group) => group.modules.length > 0);
  }, [query, selectedLibrary, visibleModules]);

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    closeRef.current?.focus();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
        return;
      }
      if (event.key !== 'Tab' || !dialogRef.current) return;
      const focusable = Array.from(dialogRef.current.querySelectorAll<HTMLElement>('button:not(:disabled), input:not(:disabled), [href], [tabindex]:not([tabindex="-1"])'));
      if (!focusable.length) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [onClose]);

  const openModule = async (module: RetailModule) => {
    if (!isJourneyDestinationResolvable({ kind: 'feature', moduleId: module.id }) || module.id === activeModuleId) return;
    setMessage('');
    const moved = await controller.dispatch({ kind: 'push', destination: { kind: 'feature', moduleId: module.id } });
    if (moved) onClose();
    else setMessage('Chưa thể chuyển chức năng. Hãy xử lý thao tác đang chạy trước.');
  };

  return (
    <div className="shell-module-library-backdrop" role="presentation" onPointerDown={(event) => {
      if (event.target === event.currentTarget) onClose();
    }}>
      <section ref={dialogRef} className="shell-module-library" role="dialog" aria-modal="true" aria-labelledby="shell-module-library-title">
        <header className="shell-module-library__header">
          <div className="shell-module-library__brand">
            <span className="shell-module-library__brand-mark"><AppWindow size={23} /></span>
            <div>
              <span className="shell-module-library__eyebrow">RETAILOS / APPLICATION HUB</span>
              <h2 id="shell-module-library-title">Trung tâm ứng dụng</h2>
              <p>Tìm nhanh và mở trực tiếp chức năng cần dùng</p>
            </div>
          </div>
          <button ref={closeRef} className="shell-module-library__close" type="button" aria-label="Đóng Trung tâm ứng dụng" onClick={onClose}>
            <X size={19} />
          </button>
        </header>

        <div className="shell-module-library__search-row">
          <label className="shell-module-library__search">
            <Search size={17} />
            <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Tìm ứng dụng, tính năng hoặc nhóm..." aria-label="Tìm ứng dụng và tính năng" />
            {search && <button type="button" aria-label="Xóa tìm kiếm" onClick={() => setSearch('')}><X size={14} /></button>}
          </label>
          <span className="shell-module-library__count">{visibleModules.length} ứng dụng</span>
        </div>

        <div className="shell-module-library__body">
          <nav className="shell-module-library__group-list" aria-label="Danh mục ứng dụng">
            <div className="shell-module-library__section-heading">Danh mục</div>
            {MODULE_LIBRARIES.map((library, index) => {
              const Icon = getLibraryIcon(library.id);
              const active = selectedLibrary.id === library.id;
              const count = allModules.filter((module) => module.library?.id === library.id).length;
              return (
                <button key={library.id} type="button"
                  className={`shell-module-library__group tone-${library.tone}${active ? ' is-selected' : ''}`}
                  style={{ '--reveal-index': index } as CSSProperties}
                  aria-pressed={active}
                  onClick={() => { setSelectedLibrary(library); setSearch(''); setMessage(''); }}>
                  <span className="shell-module-library__group-icon"><MotionIcon icon={Icon} variant="module" size={19} active={active} /></span>
                  <span className="shell-module-library__group-copy"><strong>{library.title}</strong><small>{count} ứng dụng</small></span>
                  <span className="shell-module-library__group-chevron" aria-hidden="true">›</span>
                </button>
              );
            })}
          </nav>

          <div className="shell-module-library__module-panel" aria-live="polite">
            {groupedModules.map(({ library, modules }, groupIndex) => (
              <section className="shell-module-library__module-group" key={library.id}>
                <header className="shell-module-library__module-heading">
                  <div><span>{query ? 'KẾT QUẢ THEO DANH MỤC' : 'NHÓM ỨNG DỤNG'}</span><h3>{library.title}</h3></div>
                  <small>{modules.length} ứng dụng</small>
                </header>
                <div className="shell-module-library__module-list">
                  {modules.map((module, index) => {
                    const Icon = getModuleIcon(module.id);
                    const available = isJourneyDestinationResolvable({ kind: 'feature', moduleId: module.id });
                    const active = module.id === activeModuleId;
                    return (
                      <button key={module.id} type="button"
                        className={`shell-module-library__module tone-${module.tone}`}
                        style={{ '--reveal-index': groupIndex * 5 + index } as React.CSSProperties}
                        disabled={!available || active}
                        aria-current={active ? 'page' : undefined}
                        onClick={() => { void openModule(module); }}>
                        <span className="shell-module-library__module-icon"><MotionIcon icon={Icon} variant="module" size={23} /></span>
                        <span className="shell-module-library__module-copy"><strong>{module.title}</strong><small>{module.description}</small></span>
                        <span className={`shell-module-library__availability ${available ? 'is-ready' : 'is-unavailable'}`}>{active ? 'Đang mở' : available ? 'Mở ứng dụng' : 'Đang tích hợp'}</span>
                      </button>
                    );
                  })}
                </div>
              </section>
            ))}
            {groupedModules.length === 0 && <div className="shell-module-library__empty"><Search size={22} /><strong>Không tìm thấy ứng dụng</strong><span>Thử từ khóa khác hoặc chọn danh mục khác.</span></div>}
          </div>
        </div>
        {message && <p className="shell-module-library__message" role="status">{message}</p>}
      </section>
    </div>
  );
}
