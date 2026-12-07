import { useCallback, useMemo } from 'react';
import { ArrowLeft, House, MoonStar } from 'lucide-react';
import type { JourneyPageProps } from '../../platform/journey/journeyPageRegistry';
import { useJourneyController } from '../../platform/journey/JourneyControllerProvider';
import { useShellNavigationRegistration } from '../../platform/shell/shellNavigationContext';
import './seasonalPageBase.css';
import './midAutumnSeasonalPage.css';

const NAV_ITEMS = [
  { id: 'home', label: 'Trang chủ', icon: House },
  { id: 'mid-autumn', label: 'Trung Thu', icon: MoonStar },
];

export default function MidAutumnSeasonalPage({}: JourneyPageProps) {
  const journey = useJourneyController();
  const returnHome = useCallback(() => {
    void journey.dispatch({ kind: 'popToHome' });
  }, [journey]);
  const handleShellSelect = useCallback((id: string) => {
    if (id === 'home') returnHome();
  }, [returnHome]);
  const navigationConfig = useMemo(() => ({
    items: NAV_ITEMS,
    activeId: 'mid-autumn',
    onSelect: handleShellSelect,
    label: 'Điều hướng không gian Trung Thu',
  }), [handleShellSelect]);

  useShellNavigationRegistration('seasonal-mid-autumn', navigationConfig);

  return (
    <main className="app-shell has-shell-navigation seasonal-page seasonal-page--mid-autumn">
      <div className="seasonal-page__content">
        <header className="seasonal-page__topbar">
          <span className="seasonal-page__brand">RETAILOS <i /> SEASONAL</span>
          <button type="button" className="seasonal-page__back" onClick={returnHome}>
            <ArrowLeft size={16} /> Về Home
          </button>
        </header>
        <section className="seasonal-hero seasonal-hero--mid-autumn" aria-labelledby="mid-autumn-page-title">
          <div className="seasonal-hero__art seasonal-hero__art--mid-autumn" aria-hidden="true">
            <span className="seasonal-hero__moon" />
            <span className="seasonal-hero__lantern seasonal-hero__lantern--one" />
            <span className="seasonal-hero__lantern seasonal-hero__lantern--two" />
            <MoonStar size={48} strokeWidth={1.2} />
          </div>
          <div className="seasonal-hero__copy">
            <span className="seasonal-hero__eyebrow">MID-AUTUMN FESTIVAL · SEASONAL WORKSPACE</span>
            <h1 id="mid-autumn-page-title">Không gian Trung Thu</h1>
            <p>Một điểm đến độc lập cho nghiệp vụ mùa Trung Thu trong RetailOS.</p>
          </div>
        </section>
        <section className="seasonal-workspace-placeholder" aria-label="Khu vực nghiệp vụ Trung Thu">
          <span className="seasonal-workspace-placeholder__index">MID-AUTUMN / WORKSPACE</span>
          <div>
            <strong>Không gian đã được tích hợp</strong>
            <p>Cấu trúc dữ liệu, quy trình và giao diện nghiệp vụ sẽ được bổ sung theo đặc tả vận hành.</p>
          </div>
        </section>
      </div>
    </main>
  );
}
