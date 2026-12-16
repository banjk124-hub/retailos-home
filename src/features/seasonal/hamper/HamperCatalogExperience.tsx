import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ArrowLeft, Check, ChevronRight, CircleAlert, ClipboardList, Minus, PackagePlus, Plus, Search, ShoppingBag, ShoppingBasket, Trash2, X, Camera } from 'lucide-react';
import { Icon } from '../../../shared/icons';
import { MotionButton, MotionCascade, MotionSheet, useMotionSheetPresence } from '../../../shared/motion';
import { Surface } from '../../../shared/components/surface/Surface';
import BarcodeScanner from '../../scanner/components/BarcodeScanner';
import { isScannerSupportedDevice } from '../../scanner/integration';
import { formatHamperMoney, formatHamperSnapshotDate, getHamperCatalogRowId, hasHamperPriceChanged, resolveHamperDraftProduct, type HamperProduct } from './hamperPricing';
import { useHamperCatalogDrafts } from './useHamperCatalogDrafts';
import HamperDraftLibraryView from './HamperDraftLibraryView';
import { useModalFocus } from './useModalFocus';
import { useBodyScrollLock } from '../../../shared/hooks/useBodyScrollLock';
import { useShellNavigationOverlay } from '../../../platform/shell/shellNavigationContext';
import type { HamperDraftCollection, HamperDraftRecord } from './hamperDraftStore';
import './hamper-vs01.css';

type Props = { isOffline: boolean; isPageActive?: boolean; employeeName: string; onBack: () => void };
type DestinationType = 'display' | 'customer';

function normalizeCustomerPhone(value: string): string {
  return value.replace(/[\u0000-\u001F\u007F]/g, '').replace(/\s+/g, ' ').trim();
}

function ProductArtwork({ product }: { product: HamperProduct }) {
  const [imageFailed, setImageFailed] = useState(false);
  useEffect(() => { setImageFailed(false); }, [product.imageUrl]);
  return product.imageUrl && !imageFailed
    ? <img className="hamper-vs01__product-image" src={product.imageUrl} alt="" loading="lazy" onError={() => setImageFailed(true)} />
    : <span className="hamper-vs01__product-placeholder"><Icon icon={ShoppingBasket} size={24} /></span>;
}

function DraftSummary({ draft }: { draft: HamperDraftRecord }) {
  const lineCount = draft.collection.giftSets.reduce((sum, set) => sum + set.lines.length, 0);
  const setCount = draft.collection.giftSets.length;
  const name = draft.collection.name || 'Bộ quà chưa đặt tên';
  return (
    <span className="hamper-vs01__draft-summary">
      <strong>{name}</strong>
      <small>{draft.collection.collectionType === 'customer' ? 'Khách hàng' : 'Trưng bày'} · {setCount} bộ · {lineCount} dòng sản phẩm</small>
    </span>
  );
}

export default function HamperBuilder({ employeeName, onBack }: Props) {
  const vm = useHamperCatalogDrafts();
  const [draftLibraryOpen, setDraftLibraryOpen] = useState(false);
  const [draftLibraryModalOpen, setDraftLibraryModalOpen] = useState(false);
  const [startNewDraft, setStartNewDraft] = useState(false);
  const detailReturnFocusRef = useRef<HTMLElement | null>(null);
  const draftPanelReturnFocusRef = useRef<HTMLElement | null>(null);
  const draftPanelWasOpenRef = useRef(false);
  const [scannerOpen, setScannerOpen] = useState(false);
  const [destinationDraftId, setDestinationDraftId] = useState('');
  const [destinationGiftSetId, setDestinationGiftSetId] = useState('');
  const [destinationType, setDestinationType] = useState<DestinationType>('display');
  const [collectionName, setCollectionName] = useState('');
  const [destinationError, setDestinationError] = useState('');
  const [giftSetName, setGiftSetName] = useState('Bộ quà 01');
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [plannedSetCount, setPlannedSetCount] = useState('1');
  const [budgetPerSet, setBudgetPerSet] = useState('0');
  const [deleteTarget, setDeleteTarget] = useState<HamperDraftRecord | null>(null);
  const [showCreateDestination, setShowCreateDestination] = useState(false);
  const [retainedDetailProduct, setRetainedDetailProduct] = useState<HamperProduct | null>(null);
  const [isMobileViewport, setIsMobileViewport] = useState(false);

  const activeSet = vm.selectedGiftSet;
  const activeLines = useMemo(() => (activeSet?.lines ?? []).map((line) => ({
    line,
    product: resolveHamperDraftProduct(line, vm.catalog),
  })), [activeSet, vm.catalog]);
  const activeSetTotal = activeLines.reduce((sum, item) => {
    const price = item.product?.price.valid ? item.product.price.appliedPrice : item.line.priceBaseline?.appliedPrice ?? null;
    return sum + (price ?? 0) * item.line.quantityPerSet;
  }, 0);
  const destinationMotion = useMotionSheetPresence(vm.destinationOpen, () => vm.setDestinationOpen(false));
  const destinationRef = useModalFocus<HTMLElement>(destinationMotion.isPresent && !destinationMotion.isExiting, destinationMotion.requestClose);
  const detailMotion = useMotionSheetPresence(Boolean(vm.detailProduct), vm.closeProduct);
  const detailWasPresentRef = useRef(false);
  useEffect(() => {
    if (detailMotion.isPresent) {
      detailWasPresentRef.current = true;
      return;
    }
    if (!detailWasPresentRef.current) return;
    detailWasPresentRef.current = false;
    const target = detailReturnFocusRef.current;
    if (target?.isConnected) target.focus();
  }, [detailMotion.isPresent]);
  useEffect(() => { if (vm.detailProduct) setRetainedDetailProduct(vm.detailProduct); }, [vm.detailProduct]);
  useEffect(() => {
    const media = window.matchMedia('(max-width: 760px)');
    const update = () => setIsMobileViewport(media.matches);
    update();
    media.addEventListener('change', update);
    return () => media.removeEventListener('change', update);
  }, []);
  const closeDraftPanel = () => {
    vm.setDraftPanelOpen(false);
    const target = draftPanelReturnFocusRef.current;
    draftPanelReturnFocusRef.current = null;
    if (target?.isConnected) target.focus();
    else if (detailReturnFocusRef.current?.isConnected) detailReturnFocusRef.current.focus();
  };
  const deleteDialogRef = useModalFocus<HTMLElement>(Boolean(deleteTarget), () => setDeleteTarget(null));
  const draftPanelRef = useModalFocus<HTMLElement>(isMobileViewport && vm.draftPanelOpen, closeDraftPanel, false);
  // Page-owned modal surfaces must sit above the persistent Shell and lock the viewport.
  // Keep both contracts active through the complete presence/exit lifecycle.
  const hasBlockingOverlay = scannerOpen || destinationMotion.isPresent || Boolean(deleteTarget) || draftLibraryModalOpen
    || (isMobileViewport && (vm.draftPanelOpen || detailMotion.isPresent));
  useShellNavigationOverlay(hasBlockingOverlay);
  useBodyScrollLock(hasBlockingOverlay);
  useEffect(() => {
    if (vm.draftPanelOpen && !draftPanelWasOpenRef.current && !draftPanelReturnFocusRef.current) {
      draftPanelReturnFocusRef.current = detailReturnFocusRef.current;
    }
    if (!vm.draftPanelOpen) draftPanelReturnFocusRef.current = null;
    draftPanelWasOpenRef.current = vm.draftPanelOpen;
  }, [vm.draftPanelOpen]);

  const openProduct = (product: HamperProduct, trigger?: HTMLElement) => {
    detailReturnFocusRef.current = trigger ?? (document.activeElement instanceof HTMLElement ? document.activeElement : null);
    vm.openProduct(product);
  };

  const closeDesktopProduct = () => {
    vm.closeProduct();
    if (!isMobileViewport) detailReturnFocusRef.current?.focus();
  };

  const openDestination = (product: HamperProduct) => {
    vm.requestAdd(product);
    setDestinationError('');
    vm.setError('');
    setDestinationDraftId(startNewDraft ? '' : vm.activeDraft?.draftId ?? '');
    setDestinationGiftSetId(vm.selectedGiftSetId ?? '');
    setShowCreateDestination(startNewDraft);
    setCollectionName('');
    setGiftSetName('Bộ quà 01');
    setDestinationType('display');
    setCustomerName('');
    setCustomerPhone('');
    setPlannedSetCount('1');
    setBudgetPerSet('0');
  };

  const submitDestination = async () => {
    if (!vm.pendingProduct) return;
    setDestinationError('');
    vm.setError('');
    if (showCreateDestination) {
      if (!collectionName.trim()) {
        setDestinationError('Vui lòng nhập tên bộ quà.');
        return;
      }
      if (destinationType === 'customer' && (!customerName.trim() || !normalizeCustomerPhone(customerPhone) ||
          !Number.isSafeInteger(Number(plannedSetCount)) || Number(plannedSetCount) < 1 ||
          !budgetPerSet.trim() || !Number.isSafeInteger(Number(budgetPerSet)) || Number(budgetPerSet) < 0)) {
        setDestinationError('Vui lòng nhập đủ tên, số điện thoại, số bộ dự kiến và ngân sách mỗi bộ.');
        return;
      }
      const created = await vm.addToDestination({
        createType: destinationType,
        collectionName,
        giftSetName,
        customer: destinationType === 'customer' ? {
          customerName: customerName.trim(),
          customerPhone: normalizeCustomerPhone(customerPhone),
          plannedSetCount: Number(plannedSetCount),
          budgetPerSet: Number(budgetPerSet),
        } : null,
      });
      if (created) setStartNewDraft(false);
      return;
    }
    if (!destinationDraftId) {
      setDestinationError('Chọn một bản nháp hoặc tạo bộ quà mới để tiếp tục.');
      return;
    }
    const added = await vm.addToDestination({
      draftId: destinationDraftId,
      giftSetId: destinationGiftSetId || undefined,
      giftSetName,
    });
    if (added) setStartNewDraft(false);
  };

  const changeLineQuantity = (lineId: string, delta: number) => {
    if (!vm.activeDraft || !activeSet || vm.busy) return;
    const next: HamperDraftCollection = {
      ...vm.activeDraft.collection,
      giftSets: vm.activeDraft.collection.giftSets.map((set) => set.giftSetId !== activeSet.giftSetId ? set : {
        ...set,
        lines: set.lines.map((line) => line.lineId !== lineId ? line : {
          ...line,
          quantityPerSet: Math.max(1, Math.min(999, line.quantityPerSet + delta)),
        }),
      }),
    };
    void vm.updateDraftCollection(next);
  };

  const removeLine = (lineId: string) => {
    if (!vm.activeDraft || !activeSet || vm.busy) return;
    const next: HamperDraftCollection = {
      ...vm.activeDraft.collection,
      giftSets: vm.activeDraft.collection.giftSets.map((set) => set.giftSetId !== activeSet.giftSetId ? set : {
        ...set,
        lines: set.lines.filter((line) => line.lineId !== lineId),
      }),
    };
    void vm.updateDraftCollection(next);
  };

  const selectDraft = async (draft: HamperDraftRecord) => {
    const resumed = await vm.resumeDraft(draft.draftId);
    if (!resumed) return;
    setDestinationDraftId(resumed.draftId);
    setDestinationGiftSetId(resumed.collection.giftSets[0]?.giftSetId ?? '');
  };

  const renderDraftList = (forDestination = false) => (
    <div className="hamper-vs01__draft-list">
      {vm.drafts.length === 0 ? (
        <div className="hamper-vs01__empty-small">
          <Icon icon={ClipboardList} size={24} />
          <strong>Chưa có bản nháp nào</strong>
          <span>Bản nháp chỉ được tạo khi bạn xác nhận thêm sản phẩm.</span>
        </div>
      ) : vm.drafts.map((draft) => (
        <Surface as="article" variant="raised" className={'hamper-vs01__draft-card' + (vm.activeDraft?.draftId === draft.draftId ? ' is-active' : '')} key={draft.draftId}>
          <button type="button" aria-pressed={forDestination ? destinationDraftId === draft.draftId : vm.activeDraft?.draftId === draft.draftId} className="hamper-vs01__draft-main" onClick={() => forDestination ? setDestinationDraftId(draft.draftId) : void selectDraft(draft)}>
            <DraftSummary draft={draft} />
            <Icon icon={forDestination && destinationDraftId === draft.draftId ? Check : ChevronRight} size={18} />
          </button>
          {!forDestination && (
            <button type="button" className="hamper-vs01__icon-button is-danger" aria-label={'Xóa bản nháp ' + draft.collection.name} disabled={Boolean(draft.commitIntent)} onClick={() => setDeleteTarget(draft)}>
              <Icon icon={Trash2} size={17} />
            </button>
          )}
        </Surface>
      ))}
    </div>
  );

  if (draftLibraryOpen) {
    return (
      <HamperDraftLibraryView
        employeeName={employeeName}
        onModalStateChange={setDraftLibraryModalOpen}
        drafts={vm.drafts}
        quarantinedDrafts={vm.quarantinedDrafts}
        draftsReady={vm.draftsReady}
        activeDraftId={vm.activeDraft?.draftId ?? null}
        busy={vm.busy}
        notice={vm.notice}
        error={vm.error}
        onDismissNotice={() => vm.setNotice('')}
        onDismissError={() => vm.setError('')}
        onBack={() => setDraftLibraryOpen(false)}
        onCreate={() => {
          setStartNewDraft(true);
          vm.setDraftPanelOpen(false);
          vm.setNotice('Chọn sản phẩm rồi xác nhận “Tạo bộ quà mới” tại bước Add Destination.');
          setDraftLibraryOpen(false);
        }}
        onResume={async (draftId) => {
          const resumed = await vm.resumeDraft(draftId);
          if (resumed) { setStartNewDraft(false); setDraftLibraryOpen(false); }
          return resumed;
        }}
        onRename={vm.renameDraft}
        onDelete={vm.removeDraft}
        onReadQuarantine={vm.readQuarantinedDraft}
        onRestore={vm.restoreQuarantinedDraft}
      />
    );
  }

  return (
    <section className="hamper-vs01" aria-label="Hamper tự chọn">
      <header className="hamper-vs01__header">
        <button type="button" className="hamper-vs01__back" onClick={onBack} aria-label="Quay lại Tết"><Icon icon={ArrowLeft} size={19} /></button>
        <div className="hamper-vs01__brand">
          <span className="hamper-vs01__eyebrow">TẾT · RETAILOS GIFT WORKBENCH</span>
          <h1>Chọn quà theo cách của bạn</h1>
          <p>Khám phá sản phẩm, kiểm tra giá và ghép thành bộ quà.</p>
        </div>
        <div className="hamper-vs01__header-actions">
          <span className="hamper-vs01__employee">{employeeName}</span>
          <MotionButton variant="control" type="button" className={draftLibraryOpen ? 'is-active' : ''} onClick={() => {
            vm.setDraftPanelOpen(false);
            setDraftLibraryOpen(true);
          }}>
            <Icon icon={ClipboardList} size={17} /> Bản nháp <span className="hamper-vs01__count">{vm.drafts.length + vm.quarantinedDrafts.length}</span>
          </MotionButton>
        </div>
      </header>

      {vm.migrationWarning && <div className="hamper-vs01__notice is-warning" role="status"><Icon icon={CircleAlert} size={17} />{vm.migrationWarning}</div>}
      {vm.error && !destinationMotion.isPresent && !vm.draftPanelOpen && <div className="hamper-vs01__notice is-error" role="alert"><span>{vm.error}</span><button type="button" onClick={() => vm.setError('')} aria-label="Đóng"><Icon icon={X} size={16} /></button></div>}
      {vm.notice && !destinationMotion.isPresent && !vm.draftPanelOpen && <div className="hamper-vs01__notice" role="status"><Icon icon={Check} size={17} />{vm.notice}<button type="button" onClick={() => vm.setNotice('')} aria-label="Đóng"><Icon icon={X} size={16} /></button></div>}

      {scannerOpen && createPortal(
        <BarcodeScanner mode="single" onDetected={(value) => { vm.setQuery(value); }} onClose={() => setScannerOpen(false)} />,
        document.body,
      )}

      <MotionCascade as="div" className="hamper-vs01__workspace" step="short">
        <main className="hamper-vs01__catalog">
          <div className="hamper-vs01__catalog-heading">
            <div>
              <span className="hamper-vs01__section-kicker">01 / KHÁM PHÁ</span>
              <h2>Danh mục sản phẩm</h2>
              <p>Giá bán và tồn kho từ danh mục Tồn Giá đã xác nhận.</p>
            </div>
            {isScannerSupportedDevice() && (
              <MotionButton variant="control" type="button" className="hamper-vs01__scan" disabled={!vm.catalogReady} onClick={() => setScannerOpen(true)}>
                <Icon icon={Camera} size={18} /> Quét mã
              </MotionButton>
            )}
          </div>

          <label className="hamper-vs01__search">
            <Icon icon={Search} size={20} />
            <input aria-label="Tìm sản phẩm" value={vm.query} onChange={(event) => vm.setQuery(event.target.value)} disabled={!vm.catalogReady} placeholder="Tên sản phẩm, mã hàng hoặc mã vạch…" />
            {vm.query && <button type="button" aria-label="Xóa tìm kiếm" onClick={() => vm.setQuery('')}><Icon icon={X} size={17} /></button>}
          </label>

          {vm.catalogMeta && <div className="hamper-vs01__freshness">Danh mục ngày {formatHamperSnapshotDate(vm.catalogMeta.snapshotDate)} <span>·</span> Giá và tồn được kiểm tra từ dữ liệu đã lưu trên thiết bị</div>}

          {!vm.catalogReady ? (
            <div className="hamper-vs01__catalog-empty">
              <div className="hamper-vs01__empty-mark"><Icon icon={ShoppingBag} size={30} /></div>
              <h3>Danh mục đang chưa sẵn sàng</h3>
              <p>Thiết bị chưa có danh mục sản phẩm hợp lệ. Kết nối mạng và chờ dữ liệu cửa hàng được cập nhật trước khi chọn quà.</p>
            </div>
          ) : !vm.query.trim() ? (
            <div className="hamper-vs01__discovery">
              <div className="hamper-vs01__discovery-art"><span>GIFT</span><i>✳</i><b>WORKSHOP</b></div>
              <div>
                <span className="hamper-vs01__section-kicker">BẮT ĐẦU TỪ MỘT Ý TƯỞNG</span>
                <h3>Món quà phù hợp bắt đầu từ một sản phẩm.</h3>
                <p>Tìm theo tên, mã hàng hoặc quét mã vạch. Bạn có thể xem thông tin trước; chưa có bản nháp nào được tạo cho đến khi xác nhận thêm sản phẩm.</p>
              </div>
            </div>
          ) : vm.results.length === 0 ? (
            <div className="hamper-vs01__no-results"><Icon icon={Search} size={24} /><strong>Chưa tìm thấy sản phẩm</strong><span>Thử từ khóa khác hoặc quét lại mã vạch.</span></div>
          ) : (
            <div className="hamper-vs01__results" aria-live="polite">
              {vm.results.map((product) => (
                <Surface as="article" variant="raised" interactive className="hamper-vs01__product" key={getHamperCatalogRowId(product, vm.catalog)}>
                  <button type="button" className="hamper-vs01__product-open" onClick={(event) => openProduct(product, event.currentTarget)}>
                    <ProductArtwork product={product} />
                    <span className="hamper-vs01__product-info">
                      <small>{product.source}</small>
                      <strong>{product.name}</strong>
                      <span className="hamper-vs01__product-price">
                        {product.price.valid && product.price.appliedPrice !== null ? formatHamperMoney(product.price.appliedPrice) : 'Chưa xác định giá'}
                        {product.price.regularPrice !== null && <del>{formatHamperMoney(product.price.regularPrice)}</del>}
                      </span>
                      <span className="hamper-vs01__product-meta">
                        {product.price.promotionLabel && <em>{product.price.promotionLabel}</em>}
                        <span className={product.stock === null || product.stock <= 0 ? 'is-low' : 'is-stock'}>
                          {product.stock === null ? 'Chưa rõ tồn' : product.stock <= 0 ? 'Hết hàng' : 'Còn ' + new Intl.NumberFormat('vi-VN').format(product.stock)}
                        </span>
                      </span>
                    </span>
                  </button>
                  <MotionButton variant="brand" type="button" className="hamper-vs01__product-add"  onClick={(event) => openProduct(product, event.currentTarget)}>
                    <Icon icon={Plus} size={17} /><span>Chọn</span>
                  </MotionButton>
                </Surface>
              ))}
            </div>
          )}
        </main>

        {vm.draftPanelOpen && <button type="button" className="hamper-vs01__draft-backdrop" aria-label="Đóng bảng bản nháp" onClick={closeDraftPanel} />}
        <aside ref={draftPanelRef} aria-label="Bảng thông tin và bản nháp" role={isMobileViewport && vm.draftPanelOpen ? 'dialog' : undefined} aria-modal={isMobileViewport && vm.draftPanelOpen ? true : undefined} tabIndex={isMobileViewport && vm.draftPanelOpen ? -1 : undefined} className={'hamper-vs01__inspector' + (vm.draftPanelOpen ? ' is-draft' : '')}>
          {vm.draftPanelOpen ? (
            <section className="hamper-vs01__draft-inspector">
              <header><div><span className="hamper-vs01__section-kicker">02 / CÔNG VIỆC CỦA BẠN</span><h2>{vm.activeDraft ? 'Bộ quà đang làm' : 'Bản nháp trên thiết bị'}</h2></div><button type="button" className="hamper-vs01__icon-button" onClick={closeDraftPanel} aria-label="Đóng bảng bản nháp"><Icon icon={X} size={18} /></button></header>
              {vm.error && !destinationMotion.isPresent && <div className="hamper-vs01__notice is-error" role="alert"><span>{vm.error}</span><button type="button" onClick={() => vm.setError('')} aria-label="Đóng"><Icon icon={X} size={16} /></button></div>}
              {vm.notice && !destinationMotion.isPresent && <div className="hamper-vs01__notice" role="status"><Icon icon={Check} size={17} />{vm.notice}<button type="button" onClick={() => vm.setNotice('')} aria-label="Đóng"><Icon icon={X} size={16} /></button></div>}
              {!vm.draftsReady ? <p className="hamper-vs01__muted">Đang mở bản nháp…</p> : vm.activeDraft ? (
                <>
                  <button type="button" className="hamper-vs01__text-action" onClick={() => { vm.setDraftPanelOpen(false); setDraftLibraryOpen(true); }}>Mở thư viện bản nháp</button>
                  <div className="hamper-vs01__active-draft-name"><span>{vm.activeDraft.collection.collectionType === 'customer' ? 'KHÁCH HÀNG' : 'TRƯNG BÀY'}</span><strong>{vm.activeDraft.collection.name}</strong><small>Lưu tự động trên thiết bị này</small></div>
                  {vm.activeDraft.commitIntent && <div className="hamper-vs01__notice is-warning" role="status">Bản nháp đang có thao tác lưu chưa xác định. Chỉ xem được cho đến khi khôi phục xong.</div>}
                  <label className="hamper-vs01__field"><span>Bộ quà đang chỉnh sửa</span><select disabled={Boolean(vm.activeDraft.commitIntent)} value={vm.selectedGiftSetId ?? ''} onChange={(event) => vm.setSelectedGiftSetId(event.target.value)}>{vm.activeDraft.collection.giftSets.map((set) => <option key={set.giftSetId} value={set.giftSetId}>{set.name}</option>)}</select></label>
                  {activeSet ? (
                    <>
                      <div className="hamper-vs01__set-heading"><div><span>BỘ QUÀ</span><h3>{activeSet.name}</h3></div><span>{activeSet.lines.length} dòng</span></div>
                      {activeLines.length === 0 ? <div className="hamper-vs01__empty-small"><Icon icon={ShoppingBasket} size={24} /><strong>Chưa có sản phẩm</strong><span>Quay lại danh mục và chọn sản phẩm để thêm vào bộ quà này.</span></div> : (
                        <div className="hamper-vs01__draft-lines">
                          {activeLines.map(({ line, product }) => (
                            <article className="hamper-vs01__draft-line" key={line.lineId}>
                              {product ? <ProductArtwork product={product} /> : <span className="hamper-vs01__product-placeholder"><Icon icon={ShoppingBasket} size={20} /></span>}
                              <div className="hamper-vs01__draft-line-info"><strong>{product?.name ?? line.goldcode}</strong><small>{formatHamperMoney(product?.price.valid ? product.price.appliedPrice ?? 0 : line.priceBaseline?.appliedPrice ?? 0)} / sản phẩm</small>{(!product || !product.price.valid) && <em className="hamper-vs01__line-warning">Giá hiện tại chưa xác định · đang giữ giá đã ghi nhận</em>}{(!product || product.stock === null || product.stock < line.quantityPerSet) && <em className="hamper-vs01__line-warning">Tồn hiện tại không còn đáp ứng số lượng trong một bộ</em>}{product && line.priceBaseline && hasHamperPriceChanged(line.priceBaseline, product) && <em className="hamper-vs01__line-warning">Giá bán đã thay đổi so với lúc thêm</em>}<div className="hamper-vs01__stepper"><button type="button" aria-label="Giảm số lượng trong một bộ" disabled={line.quantityPerSet <= 1 || vm.busy || Boolean(vm.activeDraft?.commitIntent)} onClick={() => changeLineQuantity(line.lineId, -1)}><Icon icon={Minus} size={13} /></button><b>{line.quantityPerSet}</b><button type="button" aria-label="Tăng số lượng trong một bộ" disabled={line.quantityPerSet >= 999 || vm.busy || Boolean(vm.activeDraft?.commitIntent)} onClick={() => changeLineQuantity(line.lineId, 1)}><Icon icon={Plus} size={13} /></button><span>trong 1 bộ</span></div></div>
                              <button type="button" className="hamper-vs01__icon-button is-danger" aria-label={'Bỏ ' + (product?.name ?? line.goldcode)} disabled={Boolean(vm.activeDraft?.commitIntent)} onClick={() => removeLine(line.lineId)}><Icon icon={Trash2} size={16} /></button>
                            </article>
                          ))}
                        </div>
                      )}
                      <footer className="hamper-vs01__set-total"><span>Tạm tính một bộ</span><strong>{formatHamperMoney(activeSetTotal)}</strong></footer>
                    </>
                  ) : <p className="hamper-vs01__muted">Bản nháp chưa có bộ quà. Hãy thêm sản phẩm để tạo bộ đầu tiên.</p>}
                </>
              ) : (
                <>
                  <p className="hamper-vs01__muted">Các bản nháp độc lập chỉ lưu trên thiết bị này. Mở thư viện để kiểm tra, đổi tên, tiếp tục hoặc quản lý dữ liệu cần khôi phục.</p>
                  <button type="button" className="hamper-vs01__text-action" onClick={() => { vm.setDraftPanelOpen(false); setDraftLibraryOpen(true); }}>Mở thư viện bản nháp</button>
                  {renderDraftList()}
                </>
              )}
            </section>
          ) : vm.detailProduct ? (
            <ProductDetail product={vm.detailProduct} quantity={vm.pendingQuantity} setQuantity={vm.setPendingQuantity} onClose={closeDesktopProduct} onAdd={() => openDestination(vm.detailProduct!)} busy={vm.busy} canAdd={vm.authReady && Boolean(vm.userId)} modal={false} />
          ) : (
            <div className="hamper-vs01__inspector-empty">
              <div className="hamper-vs01__inspector-mark">✳</div>
              <span className="hamper-vs01__section-kicker">GIFT WORKBENCH</span>
              <h2>Chọn một sản phẩm để xem chi tiết</h2>
              <p>Thông tin sản phẩm sẽ xuất hiện tại đây mà không làm mất vị trí trong danh mục.</p>
              {vm.activeDraft && <button type="button" className="hamper-vs01__active-draft-chip" onClick={() => vm.setDraftPanelOpen(true)}><Icon icon={ClipboardList} size={16} /><span>{vm.activeDraft.collection.name}</span><Icon icon={ChevronRight} size={16} /></button>}
            </div>
          )}
        </aside>
      </MotionCascade>

      {isMobileViewport && detailMotion.isPresent && retainedDetailProduct && (
        <div className="hamper-vs01__mobile-detail">
          <div className="hamper-vs01__mobile-detail-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) detailMotion.requestClose(); }} />
          <MotionSheet className="hamper-vs01__mobile-detail-sheet" exiting={detailMotion.isExiting} onAnimationEnd={detailMotion.onAnimationEnd}>
            <ProductDetail product={retainedDetailProduct} quantity={vm.pendingQuantity} setQuantity={vm.setPendingQuantity} onClose={detailMotion.requestClose} onAdd={() => openDestination(retainedDetailProduct)} busy={vm.busy} canAdd={vm.authReady && Boolean(vm.userId)} modal={!vm.destinationOpen && !vm.draftPanelOpen} restoreFocus={false} />
          </MotionSheet>
        </div>
      )}

      {destinationMotion.isPresent && vm.pendingProduct && (
        <div className="hamper-vs01__destination-layer">
          <button type="button" className="hamper-vs01__destination-backdrop" aria-label="Đóng chọn đích đến" onClick={destinationMotion.requestClose} />
          <MotionSheet ref={destinationRef} className="hamper-vs01__destination" role="dialog" aria-modal="true" aria-labelledby="hamper-destination-title" tabIndex={-1} exiting={destinationMotion.isExiting} onAnimationEnd={destinationMotion.onAnimationEnd}>
            <header><div><span className="hamper-vs01__section-kicker">XÁC NHẬN ĐÍCH ĐẾN</span><h2 id="hamper-destination-title">Thêm vào bộ quà nào?</h2><p>{vm.pendingProduct.name} · {vm.pendingQuantity} sản phẩm trong một bộ</p></div><button type="button" className="hamper-vs01__icon-button" onClick={destinationMotion.requestClose} aria-label="Đóng"><Icon icon={X} size={18} /></button></header>
            {(destinationError || vm.error) && <div className="hamper-vs01__notice is-error" role="alert">{destinationError || vm.error}</div>}
            <div className="hamper-vs01__destination-tabs"><button type="button" aria-pressed={!showCreateDestination} className={!showCreateDestination ? 'is-active' : ''} onClick={() => { setShowCreateDestination(false); setStartNewDraft(false); }}>Bản nháp có sẵn</button><button type="button" aria-pressed={showCreateDestination} className={showCreateDestination ? 'is-active' : ''} onClick={() => { setShowCreateDestination(true); setStartNewDraft(true); }}>Tạo bộ quà mới</button></div>
            {showCreateDestination ? (
              <div className="hamper-vs01__destination-form">
                <div className="hamper-vs01__type-switch"><button type="button" aria-pressed={destinationType === 'display'} className={destinationType === 'display' ? 'is-active' : ''} onClick={() => setDestinationType('display')}>Bộ trưng bày</button><button type="button" aria-pressed={destinationType === 'customer'} className={destinationType === 'customer' ? 'is-active' : ''} onClick={() => setDestinationType('customer')}>Bộ khách hàng</button></div>
                <label className="hamper-vs01__field"><span>Tên bộ quà</span><input required value={collectionName} onChange={(event) => setCollectionName(event.target.value)} maxLength={80} placeholder="Ví dụ: Quà Tết gia đình" /></label>
                {destinationType === 'customer' && <div className="hamper-vs01__customer-fields">
                  <label className="hamper-vs01__field"><span>Tên khách hàng</span><input required value={customerName} onChange={(event) => setCustomerName(event.target.value)} /></label>
                  <label className="hamper-vs01__field"><span>Số điện thoại</span><input required value={customerPhone} onChange={(event) => setCustomerPhone(event.target.value)} inputMode="tel" /></label>
                  <label className="hamper-vs01__field"><span>Số bộ dự kiến</span><input required value={plannedSetCount} onChange={(event) => setPlannedSetCount(event.target.value)} inputMode="numeric" /></label>
                  <label className="hamper-vs01__field"><span>Ngân sách mỗi bộ (₫)</span><input required value={budgetPerSet} onChange={(event) => setBudgetPerSet(event.target.value)} inputMode="numeric" /></label>
                </div>}
                <label className="hamper-vs01__field"><span>Tên bộ quà đầu tiên</span><input value={giftSetName} onChange={(event) => setGiftSetName(event.target.value)} maxLength={80} /></label>
              </div>
            ) : (
              <div className="hamper-vs01__destination-existing">
                {vm.drafts.length === 0 ? <div className="hamper-vs01__empty-small"><Icon icon={ClipboardList} size={24} /><strong>Chưa có bản nháp</strong><span>Tạo bộ quà mới để bắt đầu.</span></div> : vm.drafts.map((draft) => (
                  <div className={'hamper-vs01__destination-draft' + (destinationDraftId === draft.draftId ? ' is-selected' : '')} key={draft.draftId}>
                    <button type="button" aria-pressed={destinationDraftId === draft.draftId} className="hamper-vs01__destination-draft-main" disabled={Boolean(draft.commitIntent)} onClick={() => { setDestinationDraftId(draft.draftId); setDestinationGiftSetId(draft.collection.giftSets[0]?.giftSetId ?? ''); }}>
                      <DraftSummary draft={draft} /><Icon icon={destinationDraftId === draft.draftId ? Check : ChevronRight} size={17} />
                    </button>
                    {destinationDraftId === draft.draftId && (draft.commitIntent ? <small className="hamper-vs01__line-warning">Đang xác minh thao tác lưu; chưa thể thêm sản phẩm.</small> : <label className="hamper-vs01__field"><span>Thêm vào bộ quà</span><select value={destinationGiftSetId} onChange={(event) => setDestinationGiftSetId(event.target.value)}><option value="">Tạo bộ quà mới trong bản nháp</option>{draft.collection.giftSets.map((set) => <option key={set.giftSetId} value={set.giftSetId}>{set.name}</option>)}</select></label>)}
                  </div>
                ))}
              </div>
            )}
            <footer><MotionButton variant="control" type="button" onClick={destinationMotion.requestClose}>Để sau</MotionButton><MotionButton variant="brand" type="button" disabled={vm.busy || (!showCreateDestination && !destinationDraftId)} onClick={() => void submitDestination()}>{vm.busy ? 'Đang lưu…' : 'Xác nhận thêm'} <Icon icon={ChevronRight} size={17} /></MotionButton></footer>
          </MotionSheet>
        </div>
      )}

      {deleteTarget && (
        <div className="hamper-vs01__destination-layer">
          <button type="button" className="hamper-vs01__destination-backdrop" aria-label="Hủy xóa" onClick={() => setDeleteTarget(null)} />
          <section ref={deleteDialogRef} className="hamper-vs01__confirm" role="alertdialog" aria-modal="true" aria-labelledby="hamper-delete-title">
            <span className="hamper-vs01__confirm-icon"><Icon icon={Trash2} size={22} /></span><h2 id="hamper-delete-title">Xóa bản nháp này?</h2><p>“{deleteTarget.collection.name}” chỉ bị xóa khỏi thiết bị này. Bộ quà đã lưu chung không bị ảnh hưởng.</p>
            <footer><MotionButton variant="control" type="button" onClick={() => setDeleteTarget(null)}>Giữ lại</MotionButton><MotionButton variant="brand" type="button" onClick={() => { void vm.removeDraft(deleteTarget.draftId); setDeleteTarget(null); }}>Xóa bản nháp</MotionButton></footer>
          </section>
        </div>
      )}
    </section>
  );
}

function ProductDetail({ product, quantity, setQuantity, onClose, onAdd, busy, canAdd: sessionCanAdd, modal = false, restoreFocus = true }: {
  product: HamperProduct; quantity: number; setQuantity: (value: number) => void;
  onClose: () => void; onAdd: () => void; busy: boolean; canAdd: boolean; modal?: boolean; restoreFocus?: boolean;
}) {
  const dialogRef = useModalFocus<HTMLElement>(Boolean(modal), onClose, restoreFocus);
  const canAdd = sessionCanAdd && product.price.valid && product.price.appliedPrice !== null && !product.catalogIdentityAmbiguous;
  return (
    <section ref={dialogRef} className="hamper-vs01__detail" role={modal ? 'dialog' : undefined} aria-modal={modal || undefined} aria-label={modal ? 'Chi tiết sản phẩm' : undefined} tabIndex={modal ? -1 : undefined}>
      <header><span className="hamper-vs01__section-kicker">THÔNG TIN SẢN PHẨM</span><button type="button" className="hamper-vs01__icon-button" onClick={onClose} aria-label="Đóng chi tiết"><Icon icon={X} size={19} /></button></header>
      <div className="hamper-vs01__detail-art"><ProductArtwork product={product} /></div>
      <div className="hamper-vs01__detail-body">
        <small>{product.source}</small><h2>{product.name}</h2>
        <div className="hamper-vs01__detail-price">{product.price.appliedPrice !== null ? formatHamperMoney(product.price.appliedPrice) : 'Chưa xác định giá'}{product.price.regularPrice !== null && <del>{formatHamperMoney(product.price.regularPrice)}</del>}</div>
        {product.price.promotionLabel && <span className="hamper-vs01__promotion">{product.price.promotionLabel}</span>}
        <div className={'hamper-vs01__stock' + (product.stock === null || product.stock <= 0 ? ' is-low' : '')}><span>{product.stock === null ? 'Chưa xác định tồn' : product.stock <= 0 ? 'Hiện đã hết hàng' : 'Tồn hiện tại'}</span><strong>{product.stock === null ? '—' : new Intl.NumberFormat('vi-VN').format(product.stock)}</strong></div>
        <dl className="hamper-vs01__identifiers"><div><dt>Mã hàng</dt><dd>{product.goldcode}</dd></div><div><dt>Mã vạch</dt><dd>{product.barcode || 'Chưa có'}</dd></div></dl>
        {!sessionCanAdd && <p className="hamper-vs01__warning">Cần phiên đăng nhập nhân viên hợp lệ để tạo bản nháp.</p>}
        {sessionCanAdd && !product.price.valid && <p className="hamper-vs01__warning">Giá bán hiện tại chưa được xác định; chưa thể thêm dòng hàng này.</p>}
        {product.catalogIdentityAmbiguous && <p className="hamper-vs01__warning">Không thể phân biệt an toàn dòng hàng này trong danh mục hiện tại.</p>}
        {(product.stock === null || product.stock < quantity) && <p className="hamper-vs01__warning">{product.stock === null ? 'Chưa xác định tồn hiện tại. Bạn vẫn có thể lập bộ quà để lên kế hoạch.' : 'Số lượng dự kiến cao hơn tồn hiện tại. Thao tác này không giữ hoặc xuất hàng.'}</p>}
        <div className="hamper-vs01__quantity"><div><span>Số lượng trong một bộ</span><small>Đây là số lượng của dòng sản phẩm trong mỗi Gift Set.</small></div><div className="hamper-vs01__stepper"><button type="button" aria-label="Giảm số lượng" disabled={quantity <= 1} onClick={() => setQuantity(Math.max(1, quantity - 1))}><Icon icon={Minus} size={15} /></button><b>{quantity}</b><button type="button" aria-label="Tăng số lượng" disabled={quantity >= 999} onClick={() => setQuantity(Math.min(999, quantity + 1))}><Icon icon={Plus} size={15} /></button></div></div>
        <MotionButton variant="brand" type="button" className="hamper-vs01__detail-add" disabled={!canAdd || busy || quantity > 999} onClick={onAdd}><Icon icon={PackagePlus} size={18} /> Thêm vào bộ quà</MotionButton>
      </div>
    </section>
  );
}
