import { memo } from 'react';
import { ArrowUpRight } from 'lucide-react';
import type { ModuleLibraryGroup } from '../moduleRegistry';
import { Surface } from '../../../shared/components/surface/Surface';
import { MotionCard } from '../../../shared/motion';
import { MotionIcon } from '../../../shared/icons';
import { getLibraryIcon, getModuleIcon } from '../homeIconRegistry';

type Props = {
  groups: ModuleLibraryGroup[];
  onOpen: (group: ModuleLibraryGroup, trigger: HTMLButtonElement) => void;
};

export const ModuleLibraryEngine = memo(function ModuleLibraryEngine({ groups, onOpen }: Props) {
  return (
    <div className="library-engine" aria-label="Nhóm chức năng">
      {groups.map((group, index) => {
        const GroupIcon = getLibraryIcon(group.id);
        return (
          <MotionCard key={group.id}>
            <Surface
              as="button"
              variant="panel"
              interactive
              type="button"
              className={`library-engine__group library-engine__tone-${group.tone}`}
              aria-label={`Mở thư viện ${group.title}, ${group.modules.length} chức năng`}
              onClick={(event) => onOpen(group, event.currentTarget)}
            >
              <span className="library-engine__index">{String(index + 1).padStart(2, '0')}</span>
              <span className="library-engine__main">
                <span className="library-engine__icon"><MotionIcon icon={GroupIcon} variant="module" size={22} /></span>
                <span className="library-engine__copy">
                  <strong className="library-engine__title">{group.title}</strong>
                  <span className="library-engine__description">{group.description}</span>
                  <span className="library-engine__module-count">{group.modules.length} chức năng trong nhóm</span>
                </span>
              </span>
              <span className="library-engine__preview">
                {group.modules.slice(0, 3).map((module) => <span key={module.id}>{module.title}</span>)}
                {group.modules.length > 3 && <span>+{group.modules.length - 3}</span>}
              </span>
              <span className="library-engine__open">Mở nhóm <ArrowUpRight size={16} aria-hidden="true" /></span>
            </Surface>
          </MotionCard>
        );
      })}
    </div>
  );
});
