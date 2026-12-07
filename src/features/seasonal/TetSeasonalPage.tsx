import { useCallback, useMemo } from 'react';
import { ArrowLeft, Gift, House } from 'lucide-react';
import type { JourneyPageProps } from '../../platform/journey/journeyPageRegistry';
import { useJourneyController } from '../../platform/journey/JourneyControllerProvider';
import { useShellNavigationRegistration } from '../../platform/shell/shellNavigationContext';
import './seasonalPageBase.css';
import './tetSeasonalPage.css';

const NAV_ITEMS = [
  { id: 'home', label: 'Trang chủ', icon: House },
  { id: 'tet', label: 'Tết', icon: Gift },
];

export default function TetSeasonalPage({}: JourneyPageProps) {
  const journey = useJourneyController();
  const returnHome = useCallback(() => {
    void journey.dispatch({ kind: 'popToHome' });
  }, [journey]);
  const handleShellSelect = useCallback((id: string) => {
    if (id === 'home') returnHome();
  }, [returnHome]);
  const navigationConfig = useMemo(() => ({
    items: NAV_ITEMS,
    activeId: 'tet',
    onSelect: handleShellSelect,
    label: 'Điều hướng không gian Tết',
  }), [handleShellSelect]);

  useShellNavigationRegistration('seasonal-tet', navigationConfig);

  return (
    <main className="app-shell has-shell-navigation seasonal-page seasonal-page--tet">
      <div className="seasonal-page__content">
        <header className="seasonal-page__topbar">
          <span className="seasonal-page__brand">RETAILOS <i /> SEASONAL</span>
          <button type="button" className="seasonal-page__back" onClick={returnHome}>
            <ArrowLeft size={16} /> Về Home
          </button>
        </header>
        <section className="seasonal-hero seasonal-hero--tet" aria-labelledby="tet-page-title">
          <div className="seasonal-hero__art seasonal-hero__art--tet" aria-hidden="true">
            <span className="seasonal-hero__sun" />
            <span className="seasonal-hero__ring seasonal-hero__ring--one" />
            <span className="seasonal-hero__ring seasonal-hero__ring--two" />
            <Gift size={46} strokeWidth={1.2} />
          </div>
          <div className="seasonal-hero__copy">
            <span className="seasonal-hero__eyebrow">LUNAR NEW YEAR · SEASONAL WORKSPACE</span>
            <h1 id="tet-page-title">Không gian Tết</h1>
            <p>Một điểm đến độc lập cho nghiệp vụ mùa Tết trong RetailOS.</p>
          </div>
        </section>
        <section className="seasonal-workspace-placeholder" aria-label="Khu vực nghiệp vụ Tết">
          <span className="seasonal-workspace-placeholder__index">TET / WORKSPACE</span>
          <div>
            <strong>Không gian đã được tích hợp</strong>
            <p>Cấu trúc dữ liệu, quy trình và giao diện nghiệp vụ sẽ được bổ sung theo đặc tả vận hành.</p>
          </div>
        </section>
      </div>
    </main>
  );
}
