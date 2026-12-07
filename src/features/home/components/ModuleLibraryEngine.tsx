import { memo, useMemo, useState } from 'react';
import type { ModuleLibraryGroup } from '../moduleRegistry';
import { Surface } from '../../../shared/components/surface/Surface';
import { MotionIcon } from '../../../shared/icons';
import { getModuleIcon } from '../homeIconRegistry';

type Props = {
  groups: ModuleLibraryGroup[];
  onOpen: (group: ModuleLibraryGroup, trigger: HTMLButtonElement) => void;
};

export const ModuleLibraryEngine = memo(function ModuleLibraryEngine({ groups, onOpen }: Props) {
  const [selectedGroupId, setSelectedGroupId] = useState('all');
  const visibleGroups = useMemo(() => selectedGroupId === 'all'
    ? groups
    : groups.filter((group) => group.id === selectedGroupId), [groups, selectedGroupId]);
  const modules = useMemo(() => visibleGroups.flatMap((group) =>
    group.modules.map((module) => ({ module, group })),
  ), [visibleGroups]);

  return (
    <div className="library-engine" aria-label="Thư viện ứng dụng nghiệp vụ">
      <nav className="library-engine__categories" aria-label="Lọc theo nhóm nghiệp vụ">
        <button
          type="button"
          className={selectedGroupId === 'all' ? 'is-selected' : ''}
          aria-pressed={selectedGroupId === 'all'}
          onClick={() => setSelectedGroupId('all')}
        >
          Tất cả
        </button>
        {groups.map((group) => (
          <button
            key={group.id}
            type="button"
            className={selectedGroupId === group.id ? 'is-selected' : ''}
            aria-pressed={selectedGroupId === group.id}
            onClick={() => setSelectedGroupId(group.id)}
          >
            {group.title}
          </button>
        ))}
      </nav>

      <div className="library-engine__apps" aria-label="Ứng dụng">
        {modules.map(({ module, group }) => {
          const Icon = getModuleIcon(module.id);
          return (
            <Surface
              key={module.id}
              as="button"
              variant="panel"
              interactive
              type="button"
              className="library-engine__app"
              aria-label={`Mở ${module.title}, nhóm ${group.title}`}
              onClick={(event) => onOpen(group, event.currentTarget)}
            >
              <span className="library-engine__icon">
                <MotionIcon icon={Icon} variant="module" size={25} />
              </span>
              <strong className="library-engine__title">{module.title}</strong>
            </Surface>
          );
        })}
      </div>
    </div>
  );
});
