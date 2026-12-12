import { useCallback, useMemo, useState } from 'react';
import { ArrowLeft, Gift, House, Package, ShoppingBasket, Sparkles } from 'lucide-react';
import type { JourneyPageProps } from '../../platform/journey/journeyPageRegistry';
import { useJourneyController } from '../../platform/journey/JourneyControllerProvider';
import { useShellNavigationRegistration } from '../../platform/shell/shellNavigationContext';
import HamperBuilder from './hamper/HamperBuilder';
import './seasonalPageBase.css';
import './tetSeasonalPage.css';
import './tetSeasonalWorkspaces.css';

const NAV_ITEMS = [
  { id: 'home', label: 'Trang chủ', icon: House },
  { id: 'tet', label: 'Tết', icon: Gift },
];

type TetWorkspace = 'overview' | 'custom-hamper';

export default function TetSeasonalPage({ employee, isOffline, isPageActive = true }: JourneyPageProps) {
  const journey = useJourneyController();
  const [workspace, setWorkspace] = useState<TetWorkspace>('overview');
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
        {workspace === 'custom-hamper' ? (
          <HamperBuilder
            isOffline={isOffline}
            isPageActive={isPageActive}
            employeeName={employee.name}
            onBack={() => setWorkspace('overview')}
          />
        ) : (
          <>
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
                <p>Không gian chuẩn bị sản phẩm và quà Tết, kết nối lựa chọn hàng hóa với nghiệp vụ thực tế tại cửa hàng.</p>
              </div>
            </section>

            <section className="tet-seasonal-workspaces" aria-label="Các không gian nghiệp vụ Tết">
              <header className="tet-seasonal-workspaces__heading">
                <div><span>SEASONAL COLLECTION</span><h2>Không gian nghiệp vụ</h2></div>
                <small>CHỌN MỘT KHÔNG GIAN ĐỂ BẮT ĐẦU</small>
              </header>
              <div className="tet-seasonal-workspaces__grid">
                <article className="tet-seasonal-spotlight tet-seasonal-spotlight--catalog">
                  <span className="tet-seasonal-spotlight__art"><Package size={34} strokeWidth={1.4} /></span>
                  <div><span className="tet-seasonal-spotlight__kicker">TẾT COLLECTION</span><h3>Danh mục sản phẩm Tết</h3><p>Không gian tập hợp và giới thiệu các sản phẩm phục vụ mùa Tết.</p></div>
                  <span className="tet-seasonal-spotlight__status">Sắp triển khai</span>
                </article>
                <article className="tet-seasonal-spotlight tet-seasonal-spotlight--kit">
                  <span className="tet-seasonal-spotlight__art"><Gift size={34} strokeWidth={1.4} /></span>
                  <div><span className="tet-seasonal-spotlight__kicker">READY-MADE SETS</span><h3>Hamper Kit</h3><p>Không gian các bộ quà Tết được chuẩn bị sẵn theo bộ.</p></div>
                  <span className="tet-seasonal-spotlight__status">Sắp triển khai</span>
                </article>
                <button type="button" className="tet-seasonal-spotlight tet-seasonal-spotlight--custom" onClick={() => setWorkspace('custom-hamper')}>
                  <span className="tet-seasonal-spotlight__art"><ShoppingBasket size={34} strokeWidth={1.4} /></span>
                  <div><span className="tet-seasonal-spotlight__kicker">BUILD YOUR OWN</span><h3>Hamper tự chọn</h3><p>Tự chọn sản phẩm, kiểm tra giá và tồn kho, sau đó lưu danh sách dùng chung.</p></div>
                  <span className="tet-seasonal-spotlight__action"><Sparkles size={16} /> Mở không gian <ArrowLeft size={14} /></span>
                </button>
              </div>
            </section>
          </>
        )}
      </div>
    </main>
  );
}
