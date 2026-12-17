import { useCallback, useMemo } from 'react';
import { ArrowLeft, Gift, House, Package, ShoppingBasket } from 'lucide-react';
import { useJourneyController } from '../../platform/journey/JourneyControllerProvider';
import { useShellNavigationRegistration } from '../../platform/shell/shellNavigationContext';
import './seasonalPageBase.css';
import './tetSeasonalPage.css';
import './tetSeasonalWorkspaces.css';

const NAV_ITEMS = [
  { id: 'home', label: 'Trang chủ', icon: House },
  { id: 'tet', label: 'Tết', icon: Gift },
];

export default function TetSeasonalPage() {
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
          <div className="seasonal-hero__art" aria-hidden="true">
            <span className="seasonal-hero__sun" />
            <span className="seasonal-hero__ring" />
            <span className="seasonal-hero__ring seasonal-hero__ring--two" />
            <Gift size={48} strokeWidth={1.15} />
          </div>
          <div className="seasonal-hero__copy">
            <span className="seasonal-hero__eyebrow">TẾT CONTEMPORARY RETAIL · SEASONAL WORKSPACE</span>
            <h1 id="tet-page-title">Không gian Tết</h1>
            <p>Không gian khám phá và chuẩn bị danh mục sản phẩm phục vụ mùa Tết tại cửa hàng.</p>
          </div>
        </section>
        <section className="tet-seasonal-workspaces" aria-label="Danh mục mùa Tết">
          <header className="tet-seasonal-workspaces__heading">
            <div><span>TẾT COLLECTION</span><h2>Danh mục mùa Tết</h2></div>
            <small>KHÔNG GIAN ĐANG ĐƯỢC HOÀN THIỆN</small>
          </header>
          <div className="tet-seasonal-workspaces__grid">
            <article className="tet-seasonal-spotlight tet-seasonal-spotlight--catalog">
              <span className="tet-seasonal-spotlight__art"><Package size={34} strokeWidth={1.4} /></span>
              <div>
                <span className="tet-seasonal-spotlight__kicker">TẾT COLLECTION</span>
                <h3>Danh mục sản phẩm Tết</h3>
                <p>Không gian tập hợp và giới thiệu các sản phẩm phục vụ mùa Tết.</p>
              </div>
              <span className="tet-seasonal-spotlight__status">Sắp triển khai</span>
            </article>
            <article className="tet-seasonal-spotlight tet-seasonal-spotlight--custom" aria-label="Hamper Kit, sắp triển khai">
              <span className="tet-seasonal-spotlight__art"><ShoppingBasket size={34} strokeWidth={1.4} /></span>
              <div>
                <span className="tet-seasonal-spotlight__kicker">HAMPER KIT</span>
                <h3>Hamper Kit</h3>
                <p>Không gian Hamper Kit đang được chuẩn bị.</p>
              </div>
              <span className="tet-seasonal-spotlight__status">Sắp triển khai</span>
            </article>
          </div>
        </section>
      </div>
    </main>
  );
}
