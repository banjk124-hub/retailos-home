import { ArrowUpRight, Gift, MoonStar } from 'lucide-react';
import './seasonalLaunchers.css';

type SeasonalId = 'tet' | 'mid-autumn';

type Props = {
  onOpen: (seasonalId: SeasonalId) => void;
};

export function SeasonalLaunchers({ onOpen }: Props) {
  return (
    <section className="seasonal-launchers" aria-labelledby="seasonal-launchers-title">
      <div className="seasonal-launchers__heading">
        <div>
          <span className="seasonal-launchers__eyebrow">SEASONAL DESTINATIONS</span>
          <h2 id="seasonal-launchers-title">Không gian theo mùa</h2>
        </div>
        <span className="seasonal-launchers__count">02 WORKSPACES</span>
      </div>
      <div className="seasonal-launchers__grid">
        <button className="seasonal-launcher seasonal-launcher--tet" type="button" onClick={() => onOpen('tet')}>
          <span className="seasonal-launcher__art seasonal-launcher__art--tet" aria-hidden="true">
            <span className="seasonal-launcher__art-orbit" />
            <Gift size={34} strokeWidth={1.45} />
            <span className="seasonal-launcher__art-spark">✦</span>
          </span>
          <span className="seasonal-launcher__copy">
            <span className="seasonal-launcher__kicker">LUNAR NEW YEAR</span>
            <strong>Tết</strong>
            <span>Không gian nghiệp vụ mùa Tết</span>
          </span>
          <span className="seasonal-launcher__action" aria-hidden="true"><ArrowUpRight size={17} /></span>
        </button>
        <button className="seasonal-launcher seasonal-launcher--mid-autumn" type="button" onClick={() => onOpen('mid-autumn')}>
          <span className="seasonal-launcher__art seasonal-launcher__art--mid-autumn" aria-hidden="true">
            <span className="seasonal-launcher__moon" />
            <MoonStar size={34} strokeWidth={1.45} />
            <span className="seasonal-launcher__lantern">✧</span>
          </span>
          <span className="seasonal-launcher__copy">
            <span className="seasonal-launcher__kicker">MID-AUTUMN FESTIVAL</span>
            <strong>Trung Thu</strong>
            <span>Không gian nghiệp vụ mùa Trung Thu</span>
          </span>
          <span className="seasonal-launcher__action" aria-hidden="true"><ArrowUpRight size={17} /></span>
        </button>
      </div>
    </section>
  );
}
