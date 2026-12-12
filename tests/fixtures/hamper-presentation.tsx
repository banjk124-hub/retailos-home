import { useMemo, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { ChevronRight, Search, X } from 'lucide-react';
import { Icon } from '../../src/shared/icons';
import { MotionButton, MotionCascade, MotionSheet, useMotionSheetPresence } from '../../src/shared/motion';
import { MotionProvider } from '../../src/shared/motion/MotionProvider';
import HamperLibraryView from '../../src/features/seasonal/hamper/HamperLibraryView';
import HamperArchiveConfirmation from '../../src/features/seasonal/hamper/HamperArchiveConfirmation';
import HamperProductDetailSheet from '../../src/features/seasonal/hamper/HamperProductDetailSheet';
import HamperProductResults from '../../src/features/seasonal/hamper/HamperProductResults';
import HamperSelectedProductsPanel from '../../src/features/seasonal/hamper/HamperSelectedProductsPanel';
import { captureHamperPriceBaseline, formatHamperMoney, type HamperProduct, type HamperPriceBaseline } from '../../src/features/seasonal/hamper/hamperPricing';
import type { HamperDraftItemSnapshot, HamperSharedSummary } from '../../src/features/seasonal/hamper/hamperLocalStore';
import { useModalFocus } from '../../src/features/seasonal/hamper/useModalFocus';
import '../../src/features/seasonal/hamper/hamperBuilder.css';

const product: HamperProduct = {
  source: 'KHO',
  goldcode: '00001726',
  name: 'Bơ lạt Anchor 200G',
  barcode: '8930000000001',
  stock: 35,
  imageUrl: null,
  displayPriceRaw: 'THE1: 103.500đ\\nTHƯỜNG: 136.500đ',
  searchText: 'bo lat anchor 200g 00001726 8930000000001',
  price: {
    valid: true,
    appliedPrice: 103500,
    regularPrice: 136500,
    promotionLabel: 'THE1',
    savingAmount: 33000,
    savingPercent: 24.2,
  },
};

const savedHampers: HamperSharedSummary[] = [{
  id: 'saved-hamper-1',
  name: 'Bộ quà gia đình',
  revision: 2,
  status: 'active',
  created_at: '2026-12-12T08:00:00.000Z',
  updated_at: '2026-12-12T09:00:00.000Z',
  itemCount: 3,
}];

type PricedLine = {
  draft: HamperDraftItemSnapshot;
  product: HamperProduct | null;
  baseline: HamperPriceBaseline | null;
  priceChanged: boolean;
  stockExceeded: boolean;
};

function Harness() {
  const [view, setView] = useState<'builder' | 'library'>('builder');
  const [query, setQuery] = useState('anchor');
  const [hamperName, setHamperName] = useState('Bộ quà gia đình');
  const [draftItems, setDraftItems] = useState<HamperDraftItemSnapshot[]>([]);
  const [detailProduct, setDetailProduct] = useState<HamperProduct | null>(null);
  const [cartOpen, setCartOpen] = useState(false);
  const [libraryHampers, setLibraryHampers] = useState(savedHampers);
  const [pendingArchive, setPendingArchive] = useState<HamperSharedSummary | null>(null);
  const [notice, setNotice] = useState('');
  const cartMotion = useMotionSheetPresence(cartOpen, () => setCartOpen(false));
  const cartDialogRef = useModalFocus<HTMLElement>(cartMotion.isPresent, cartMotion.requestClose);

  const pricedLines = useMemo<PricedLine[]>(() => draftItems.map((draft) => ({
    draft,
    product: draft.goldcode === product.goldcode ? product : null,
    baseline: draft.priceBaseline ?? null,
    priceChanged: false,
    stockExceeded: draft.quantity > (product.stock ?? 0),
  })), [draftItems]);
  const total = pricedLines.reduce((sum, line) => (
    sum + (line.product?.price.appliedPrice ?? 0) * line.draft.quantity
  ), 0);
  const hasUnresolvedLine = pricedLines.some((line) => (
    !line.product || !line.product.price.valid || line.product.price.appliedPrice === null
  ));
  const hasStockIssue = pricedLines.some((line) => line.stockExceeded);

  const addProduct = (selected: HamperProduct) => {
    setDraftItems((current) => {
      const existing = current.find((item) => item.goldcode === selected.goldcode);
      if (existing) {
        return current.map((item) => item.goldcode === selected.goldcode
          ? { ...item, quantity: Math.min(item.quantity + 1, selected.stock ?? item.quantity) }
          : item);
      }
      return [...current, {
        goldcode: selected.goldcode,
        quantity: 1,
        priceBaseline: captureHamperPriceBaseline(selected, 'release-fixture', '2026-12-12'),
      }];
    });
  };
  const changeQuantity = (goldcode: string, delta: number) => {
    setDraftItems((current) => current.map((item) => item.goldcode === goldcode
      ? { ...item, quantity: Math.max(1, Math.min(item.quantity + delta, product.stock ?? item.quantity)) }
      : item));
  };
  const removeProduct = (goldcode: string) => {
    setDraftItems((current) => current.filter((item) => item.goldcode !== goldcode));
  };
  const panelProps = {
    draftItems,
    pricedLines,
    hamperName,
    setHamperName,
    markDraftDirty: () => undefined,
    busy: false,
    workspaceRestored: true,
    onChangeQuantity: changeQuantity,
    onRemove: removeProduct,
    total,
    hasUnresolvedLine,
    changedPriceCount: 0,
    hasStockIssue,
    error: '',
    conflict: false,
    selectedHamper: false,
    onReloadLatest: () => undefined,
    onKeepDraft: () => undefined,
    canSave: draftItems.length > 0 && Boolean(hamperName.trim()) && !hasUnresolvedLine && !hasStockIssue,
    onSave: () => setNotice('Đã lưu bộ quà.'),
    isOffline: false,
  };

  if (view === 'library') {
    return (
      <>
        <MotionCascade as="div" step="medium" className="tet-hamper-library-view-enter">
          <HamperLibraryView
            employeeName="Nhân viên kiểm thử"
            workspaceRestored
            busy={false}
            isOffline={false}
            onBack={() => setView('builder')}
            localDraftError=""
            notice={notice}
            onDismissNotice={() => setNotice('')}
            error=""
            dirty={draftItems.length > 0}
            hamperName={hamperName}
            draftItemCount={draftItems.length}
            localDraftSaved
            onResumeDraft={() => setView('builder')}
            onCreate={() => { setDraftItems([]); setHamperName(''); setView('builder'); }}
            sharedListReady
            sharedHampers={libraryHampers}
            onOpenHamper={() => setView('builder')}
            onArchiveHamper={setPendingArchive}
          />
        </MotionCascade>
        <HamperArchiveConfirmation
          hamper={pendingArchive}
          busy={false}
          isOffline={false}
          onCancel={() => setPendingArchive(null)}
          onConfirm={() => {
            if (pendingArchive) setLibraryHampers((current) => current.filter((item) => item.id !== pendingArchive.id));
            setPendingArchive(null);
            setNotice('Đã xóa bộ quà khỏi thư viện.');
          }}
        />
      </>
    );
  }

  return (
    <MotionCascade as="section" className="tet-hamper-builder" step="medium">
      <header className="tet-hamper-builder__top">
        <MotionButton variant="control" type="button" className="tet-hamper-back" onClick={() => setView('library')}>
          <span>Danh sách bộ quà</span>
        </MotionButton>
        <div>
          <span className="tet-hamper-kicker">QUÀ TẾT · TỰ CHỌN</span>
          <h1>Tạo bộ quà mới</h1>
          <p>Tìm sản phẩm phù hợp và ghép thành bộ quà.</p>
        </div>
        <span className="tet-hamper-employee">Nhân viên kiểm thử</span>
      </header>

      <MotionCascade as="div" className="tet-hamper-builder__layout" step="short">
        <main className="tet-hamper-builder__main">
          <section className="tet-hamper-search">
            <div className="tet-hamper-search__heading">
              <div>
                <span className="tet-hamper-kicker">KHÁM PHÁ SẢN PHẨM</span>
                <h2>Thêm sản phẩm vào bộ quà</h2>
                <p>Tìm theo tên, mã hàng hoặc quét mã vạch.</p>
              </div>
            </div>
            <div className="tet-hamper-search__field">
              <Icon icon={Search} size={19} />
              <input value={query} onChange={(event) => setQuery(event.target.value)} aria-label="Tìm sản phẩm theo tên hoặc mã" />
              {query && <MotionButton variant="control" type="button" aria-label="Xóa nội dung tìm kiếm" onClick={() => setQuery('')}><Icon icon={X} size={16} /></MotionButton>}
            </div>
            <div className="tet-hamper-snapshot">Giá và tồn đang dùng danh mục ngày 12/12/2026.</div>
            <HamperProductResults
              query={query}
              catalogReady
              products={query.trim() ? [product] : []}
              busy={false}
              workspaceRestored
              onOpenProduct={setDetailProduct}
              onAddProduct={addProduct}
            />
          </section>
        </main>
        <aside className="tet-hamper-builder__aside">
          <HamperSelectedProductsPanel {...panelProps} />
        </aside>
      </MotionCascade>

      <div className="tet-hamper-mobile-bar">
        <span><small>TỔNG BỘ QUÀ</small><strong>{hasUnresolvedLine ? 'Chưa xác định' : formatHamperMoney(total)}</strong></span>
        <MotionButton variant="control" type="button" onClick={() => setCartOpen(true)}>Sản phẩm đã chọn ({draftItems.length}) <Icon icon={ChevronRight} size={17} /></MotionButton>
      </div>

      {cartMotion.isPresent && (
        <div
          className="tet-hamper-sheet-layer motion-backdrop" data-motion-cascade-ignore
          data-motion-state={cartMotion.isExiting ? 'exit' : 'enter'}
          role="presentation"
          onMouseDown={(event) => { if (event.target === event.currentTarget) cartMotion.requestClose(); }}
        >
          <MotionSheet
            ref={cartDialogRef}
            className="tet-hamper-sheet"
            exiting={cartMotion.isExiting}
            onAnimationEnd={cartMotion.onAnimationEnd}
            role="dialog"
            aria-modal="true"
            aria-label="Sản phẩm đã chọn"
            tabIndex={-1}
          >
            <MotionButton variant="control" type="button" className="tet-hamper-sheet__close" aria-label="Đóng danh sách sản phẩm" onClick={cartMotion.requestClose}><Icon icon={X} size={20} /></MotionButton>
            <HamperSelectedProductsPanel {...panelProps} />
          </MotionSheet>
        </div>
      )}

      <HamperProductDetailSheet
        product={detailProduct}
        busy={false}
        workspaceRestored
        onClose={() => setDetailProduct(null)}
        onAdd={addProduct}
      />
    </MotionCascade>
  );
}

createRoot(document.getElementById('root')!).render(<MotionProvider><Harness /></MotionProvider>);
