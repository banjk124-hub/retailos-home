import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ArrowLeft, Check, ChevronRight, CircleAlert, ClipboardList, Minus, PackagePlus, Plus, Search, ShoppingBag, ShoppingBasket, Trash2, X, Camera } from 'lucide-react';
import { Icon } from '../../../shared/icons';
import { MotionButton, MotionCascade, MotionSheet, useMotionSheetPresence } from '../../../shared/motion';
import { Surface } from '../../../shared/components/surface/Surface';
import BarcodeScanner from '../../scanner/components/BarcodeScanner';
import { isScannerSupportedDevice } from '../../scanner/integration';
import { formatHamperMoney, formatHamperSnapshotDate, getHamperCatalogRowId, hasHamperPriceChanged, resolveHamperDraftProduct, type HamperProduct } from './hamperPricing';
import { useHamperCatalogWorkingSession } from './useHamperCatalogDrafts';
import HamperWorkingSessionRecoveryView from './HamperWorkingSessionRecoveryView';
import { useModalFocus } from './useModalFocus';
import { useBodyScrollLock } from '../../../shared/hooks/useBodyScrollLock';
import { useShellNavigationOverlay } from '../../../platform/shell/shellNavigationContext';
import type { WorkingCollection, WorkingSessionRecord } from './hamperWorkingSession';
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

function WorkingSessionSummary({ session }: { session: WorkingSessionRecord }) {
  const lineCount = session.collection.giftSets.reduce((sum, set) => sum + set.lines.length, 0);
  const setCount = session.collection.giftSets.length;
  const name = session.collection.name || 'Bộ quà chưa đặt tên';
  return (
    <span className="hamper-vs01__draft-summary">
      <strong>{name}</strong>
      <small>{session.collection.collectionType === 'customer' ? 'Khách hàng' : 'Trưng bày'} · {setCount} bộ · {lineCount} dòng sản phẩm</small>
    </span>
  );
}

export default function HamperBuilder({ isOffline, employeeName, onBack }: Props) {
  const vm = useHamperCatalogWorkingSession();
  const [recoveryViewOpen, setRecoveryViewOpen] = useState(false);
  const [recoveryViewModalOpen, setRecoveryViewModalOpen] = useState(false);
  const [startNewWorkingSession, setStartNewWorkingSession] = useState(false);
  const detailReturnFocusRef = useRef<HTMLElement | null>(null);
  const workingPanelReturnFocusRef = useRef<HTMLElement | null>(null);
  const workingPanelWasOpenRef = useRef(false);
  const [scannerOpen, setScannerOpen] = useState(false);
  const [destinationSessionId, setDestinationSessionId] = useState('');
  const [destinationGiftSetId, setDestinationGiftSetId] = useState('');
  const [destinationType, setDestinationType] = useState<DestinationType>('display');
  const [collectionName, setCollectionName] = useState('');
  const [destinationError, setDestinationError] = useState('');
  const [giftSetName, setGiftSetName] = useState('Bộ quà 01');
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [plannedSetCount, setPlannedSetCount] = useState('1');
  const [budgetPerSet, setBudgetPerSet] = useState('0');
  const [showCreateDestination, setShowCreateDestination] = useState(false);
  const [retainedDetailProduct, setRetainedDetailProduct] = useState<HamperProduct | null>(null);
  const [isMobileViewport, setIsMobileViewport] = useState(false);
  const [reviewOpen, setReviewOpen] = useState(false);

  const activeSet = vm.selectedGiftSet;
  const activeLines = useMemo(() => (activeSet?.lines ?? []).map((line) => ({
    line,
    product: resolveHamperDraftProduct(line, vm.catalog),
  })), [activeSet, vm.catalog]);
  const activeSetTotal = activeLines.reduce((sum, item) => {
    const price = item.product?.price.valid ? item.product.price.appliedPrice : item.line.priceBaseline?.appliedPrice ?? null;
    return sum + (price ?? 0) * item.line.quantityPerSet;
  }, 0);
  const reviewSets = useMemo(() => (vm.activeSession?.collection.giftSets ?? []).map((set) => {
    const lines = set.lines.map((line) => {
      const product = resolveHamperDraftProduct(line, vm.catalog);
      const currentPrice = product?.price.valid ? product.price.appliedPrice : null;
      const capturedPrice = line.savedItem?.applied_price ?? line.priceBaseline?.appliedPrice ?? null;
      const price = currentPrice ?? capturedPrice;
      const quantity = line.quantityPerSet * set.setQuantity;
      return {
        lineId: line.lineId, name: product?.name ?? line.savedItem?.product_name ?? line.goldcode,
        price, quantity, total: price === null ? null : price * quantity,
        priceChanged: Boolean(product && line.priceBaseline && hasHamperPriceChanged(line.priceBaseline, product)),
        stockUnknown: !product || product.stock === null,
        stockShort: Boolean(product && product.stock !== null && product.stock < quantity),
      };
    });
    const subtotal = lines.reduce((sum, line) => sum + (line.total ?? 0), 0);
    return { giftSetId: set.giftSetId, name: set.name, setQuantity: set.setQuantity, lines, subtotal, hasUnknownPrice: lines.some((line) => line.price === null) };
  }), [vm.activeSession, vm.catalog]);
  const reviewSubtotal = reviewSets.reduce((sum, set) => sum + set.subtotal, 0);
  const reviewHasUnknownPrice = reviewSets.some((set) => set.hasUnknownPrice);
  const canCommitCollection = Boolean(vm.activeSession?.collection.giftSets.length) &&
    (vm.activeSession?.collection.giftSets ?? []).every((set) => set.lines.length > 0);
  const reviewDialogRef = useModalFocus<HTMLElement>(reviewOpen, () => setReviewOpen(false));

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
  const closeWorkingPanel = () => {
    vm.setWorkingPanelOpen(false);
    const target = workingPanelReturnFocusRef.current;
    workingPanelReturnFocusRef.current = null;
    if (target?.isConnected) target.focus();
    else if (detailReturnFocusRef.current?.isConnected) detailReturnFocusRef.current.focus();
  };
  const workingPanelRef = useModalFocus<HTMLElement>(isMobileViewport && vm.workingPanelOpen && !reviewOpen, closeWorkingPanel, false);
  // Page-owned modal surfaces must sit above the persistent Shell and lock the viewport.
  // Keep both contracts active through the complete presence/exit lifecycle.
  const hasBlockingOverlay = scannerOpen || destinationMotion.isPresent || recoveryViewModalOpen || reviewOpen
    || (isMobileViewport && (vm.workingPanelOpen || detailMotion.isPresent));
  useShellNavigationOverlay(hasBlockingOverlay);
  useBodyScrollLock(hasBlockingOverlay);
  useEffect(() => {
    if (vm.workingPanelOpen && !workingPanelWasOpenRef.current && !workingPanelReturnFocusRef.current) {
      workingPanelReturnFocusRef.current = detailReturnFocusRef.current;
    }
    if (!vm.workingPanelOpen) workingPanelReturnFocusRef.current = null;
    workingPanelWasOpenRef.current = vm.workingPanelOpen;
  }, [vm.workingPanelOpen]);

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
    setDestinationSessionId(startNewWorkingSession ? '' : vm.activeSession?.workingSessionId ?? '');
    setDestinationGiftSetId(vm.selectedGiftSetId ?? '');
    setShowCreateDestination(startNewWorkingSession);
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
      if (created) setStartNewWorkingSession(false);
      return;
    }
    if (!destinationSessionId) {
      setDestinationError('Chọn công việc đang chuẩn bị hoặc tạo bộ quà mới để tiếp tục.');
      return;
    }
    const added = await vm.addToDestination({
      workingSessionId: destinationSessionId,
      giftSetId: destinationGiftSetId || undefined,
      giftSetName,
    });
    if (added) setStartNewWorkingSession(false);
  };

  const changeLineQuantity = (lineId: string, delta: number) => {
    if (!vm.activeSession || !activeSet || vm.busy) return;
    const next: WorkingCollection = {
      ...vm.activeSession.collection,
      giftSets: vm.activeSession.collection.giftSets.map((set) => set.giftSetId !== activeSet.giftSetId ? set : {
        ...set,
        lines: set.lines.map((line) => {
          if (line.lineId !== lineId) return line;
          const quantityPerSet = Math.max(1, Math.min(999, line.quantityPerSet + delta));
          return {
            ...line,
            quantityPerSet,
            ...(line.savedItem ? { savedItem: { ...line.savedItem, quantity: quantityPerSet } } : {}),
          };
        }),
      }),
    };
    void vm.updateWorkingCollection(next);
  };

  const removeLine = (lineId: string) => {
    if (!vm.activeSession || !activeSet || vm.busy) return;
    const next: WorkingCollection = {
      ...vm.activeSession.collection,
      giftSets: vm.activeSession.collection.giftSets.map((set) => set.giftSetId !== activeSet.giftSetId ? set : {
        ...set,
        lines: set.lines.filter((line) => line.lineId !== lineId),
      }),
    };
    void vm.updateWorkingCollection(next);
  };

  if (recoveryViewOpen) {
    return (
      <HamperWorkingSessionRecoveryView
        employeeName={employeeName}
        onModalStateChange={setRecoveryViewModalOpen}
        sessions={vm.workingSessions}
        quarantinedSessions={vm.quarantinedSessions}
        sessionsReady={vm.sessionsReady}
        activeSessionId={vm.activeSession?.workingSessionId ?? null}
        busy={vm.busy}
        notice={vm.notice}
        error={vm.error}
        onDismissNotice={() => vm.setNotice('')}
        onDismissError={() => vm.setError('')}
        onBack={() => setRecoveryViewOpen(false)}
        onResume={vm.resumeWorkingSession}
        onAbandon={vm.abandonWorkingSessionFromUI}
        onReadQuarantine={vm.readQuarantinedWorkingSession}
        onRestoreQuarantine={vm.restoreQuarantinedWorkingSession}
      />
    );
  }

  return (
    <section className="hamper-vs01" aria-label="Hamper tự chọn">
      <header className={"hamper-vs01__header" + (vm.workingPanelOpen ? " is-working-panel" : "")}>
        <button type="button" className="hamper-vs01__back" onClick={onBack} aria-label="Quay lại Tết"><Icon icon={ArrowLeft} size={19} /></button>
        <div className="hamper-vs01__brand">
          <span className="hamper-vs01__eyebrow">TẾT · RETAILOS GIFT WORKBENCH</span>
          <h1>Chọn quà theo cách của bạn</h1>
          <p>Khám phá sản phẩm, kiểm tra giá và ghép thành bộ quà.</p>
        </div>
        <div className="hamper-vs01__header-actions">
          <span className="hamper-vs01__employee">{employeeName}</span>
          <MotionButton variant="control" type="button" className={vm.workingPanelOpen || recoveryViewOpen ? 'is-active' : ''} onClick={() => {
            if (vm.workingPanelOpen) {
              vm.setWorkingPanelOpen(false);
              setRecoveryViewOpen(true);
              return;
            }
            setRecoveryViewOpen(false);
            vm.setWorkingPanelOpen(true);
          }}>
            <Icon icon={ClipboardList} size={17} /> Công việc <span className="hamper-vs01__count">{vm.workingSessions.length + vm.quarantinedSessions.length}</span>
          </MotionButton>
        </div>
      </header>

      {vm.migrationWarning && <div className="hamper-vs01__notice is-warning" role="status"><Icon icon={CircleAlert} size={17} />{vm.migrationWarning}</div>}
      {vm.error && !destinationMotion.isPresent && !vm.workingPanelOpen && <div className="hamper-vs01__notice is-error" role="alert"><span>{vm.error}</span><button type="button" onClick={() => vm.setError('')} aria-label="Đóng"><Icon icon={X} size={16} /></button></div>}
      {vm.notice && !destinationMotion.isPresent && !vm.workingPanelOpen && <div className="hamper-vs01__notice" role="status"><Icon icon={Check} size={17} />{vm.notice}<button type="button" onClick={() => vm.setNotice('')} aria-label="Đóng"><Icon icon={X} size={16} /></button></div>}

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
                <p>Tìm theo tên, mã hàng hoặc quét mã vạch. Bạn có thể xem thông tin trước; chưa có công việc chưa xác nhận nào được tạo cho đến khi xác nhận thêm sản phẩm.</p>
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

        {vm.workingPanelOpen && <button type="button" className="hamper-vs01__draft-backdrop" aria-label="Đóng bảng công việc" onClick={closeWorkingPanel} />}
        <aside ref={workingPanelRef} aria-label="Bảng công việc đang chuẩn bị" role={isMobileViewport && vm.workingPanelOpen ? 'dialog' : undefined} aria-modal={isMobileViewport && vm.workingPanelOpen ? true : undefined} tabIndex={isMobileViewport && vm.workingPanelOpen ? -1 : undefined} className={'hamper-vs01__inspector' + (vm.workingPanelOpen ? ' is-draft' : '')}>
          {vm.workingPanelOpen ? (
            <section className="hamper-vs01__draft-inspector">
              <header><div><span className="hamper-vs01__section-kicker">02 / CÔNG VIỆC CỦA BẠN</span><h2>{vm.activeSession ? 'Bộ quà đang làm' : 'Công việc trên thiết bị'}</h2></div><button type="button" className="hamper-vs01__icon-button" onClick={closeWorkingPanel} aria-label="Đóng bảng công việc"><Icon icon={X} size={18} /></button></header>
              {vm.error && !destinationMotion.isPresent && <div className="hamper-vs01__notice is-error" role="alert"><span>{vm.error}</span><button type="button" onClick={() => vm.setError('')} aria-label="Đóng"><Icon icon={X} size={16} /></button></div>}
              {vm.notice && !destinationMotion.isPresent && <div className="hamper-vs01__notice" role="status"><Icon icon={Check} size={17} />{vm.notice}<button type="button" onClick={() => vm.setNotice('')} aria-label="Đóng"><Icon icon={X} size={16} /></button></div>}
              {!vm.sessionsReady ? <p className="hamper-vs01__muted">Đang kiểm tra công việc đã lưu…</p> : vm.activeSession ? (
                <>
                  <button type="button" className="hamper-vs01__text-action" onClick={() => { vm.setWorkingPanelOpen(false); setRecoveryViewOpen(true); }}>Công việc cần tiếp tục</button>
                  <div className="hamper-vs01__active-draft-name"><span>{vm.activeSession.collection.collectionType === 'customer' ? 'KHÁCH HÀNG' : 'TRƯNG BÀY'}</span><strong>{vm.activeSession.collection.name}</strong><small>Lưu tự động trên thiết bị này</small></div>
                  {vm.activeSession.commitIntent && <div className="hamper-vs01__notice is-warning" role="status">Có giao dịch xác nhận chưa rõ kết quả. Không chỉnh sửa trong lúc đang đối chiếu.</div>}
                  <label className="hamper-vs01__field"><span>Bộ quà đang chỉnh sửa</span><select disabled={Boolean(vm.activeSession.commitIntent)} value={vm.selectedGiftSetId ?? ''} onChange={(event) => vm.setSelectedGiftSetId(event.target.value)}>{vm.activeSession.collection.giftSets.map((set) => <option key={set.giftSetId} value={set.giftSetId}>{set.name}</option>)}</select></label>
                  {activeSet ? (
                    <>
                      <div className="hamper-vs01__set-heading"><div><span>BỘ QUÀ</span><h3>{activeSet.name}</h3></div><span>{activeSet.lines.length} dòng</span></div>
                      {activeLines.length === 0 ? <div className="hamper-vs01__empty-small"><Icon icon={ShoppingBasket} size={24} /><strong>Chưa có sản phẩm</strong><span>Quay lại danh mục và chọn sản phẩm để thêm vào bộ quà này.</span></div> : (
                        <div className="hamper-vs01__draft-lines">
                          {activeLines.map(({ line, product }) => (
                            <article className="hamper-vs01__draft-line" key={line.lineId}>
                              {product ? <ProductArtwork product={product} /> : <span className="hamper-vs01__product-placeholder"><Icon icon={ShoppingBasket} size={20} /></span>}
                              <div className="hamper-vs01__draft-line-info"><strong>{product?.name ?? line.goldcode}</strong><small>{formatHamperMoney(product?.price.valid ? product.price.appliedPrice ?? 0 : line.priceBaseline?.appliedPrice ?? 0)} / sản phẩm</small>{(!product || !product.price.valid) && <em className="hamper-vs01__line-warning">Giá hiện tại chưa xác định · đang giữ giá đã ghi nhận</em>}{(!product || product.stock === null || product.stock < line.quantityPerSet) && <em className="hamper-vs01__line-warning">Tồn hiện tại không còn đáp ứng số lượng trong một bộ</em>}{product && line.priceBaseline && hasHamperPriceChanged(line.priceBaseline, product) && <em className="hamper-vs01__line-warning">Giá bán đã thay đổi so với lúc thêm</em>}<div className="hamper-vs01__stepper"><button type="button" aria-label="Giảm số lượng trong một bộ" disabled={line.quantityPerSet <= 1 || vm.busy || Boolean(vm.activeSession?.commitIntent)} onClick={() => changeLineQuantity(line.lineId, -1)}><Icon icon={Minus} size={13} /></button><b>{line.quantityPerSet}</b><button type="button" aria-label="Tăng số lượng trong một bộ" disabled={line.quantityPerSet >= 999 || vm.busy || Boolean(vm.activeSession?.commitIntent)} onClick={() => changeLineQuantity(line.lineId, 1)}><Icon icon={Plus} size={13} /></button><span>trong 1 bộ</span></div></div>
                              <button type="button" className="hamper-vs01__icon-button is-danger" aria-label={'Bỏ ' + (product?.name ?? line.goldcode)} disabled={Boolean(vm.activeSession?.commitIntent)} onClick={() => removeLine(line.lineId)}><Icon icon={Trash2} size={16} /></button>
                            </article>
                          ))}
                        </div>
                      )}
                      <footer className="hamper-vs01__set-total"><span>Tạm tính một bộ</span><strong>{formatHamperMoney(activeSetTotal)}</strong></footer>
                      <section className="hamper-vs01__collection-review-entry" aria-label="Xem lại toàn bộ Bộ quà">
                        <div><span>TOÀN BỘ COLLECTION</span><strong>{formatHamperMoney(reviewSubtotal)}</strong><small>{reviewSets.length} Gift Set · tổng theo số bộ thực tế</small></div>
                        <MotionButton variant="brand" type="button" disabled={!canCommitCollection || vm.busy || isOffline} onClick={() => setReviewOpen(true)}>
                          {vm.activeSession.commitIntent?.receipt ? 'Đối chiếu kết quả' : vm.activeSession.commitIntent ? 'Tiếp tục xác nhận' : 'Xem lại và xác nhận'}
                          <Icon icon={ChevronRight} size={17} />
                        </MotionButton>
                        {isOffline && <small>Cần kết nối để xác nhận và chia sẻ Bộ quà.</small>}
                      </section>
                    </>
                  ) : <p className="hamper-vs01__muted">Công việc chưa có Gift Set. Hãy thêm sản phẩm để tạo bộ đầu tiên.</p>}
                </>
              ) : (
                <>
                  <p className="hamper-vs01__muted">Chưa có công việc nào đang mở. Các phiên có thể tiếp tục được lưu riêng trên thiết bị này.</p>
                  <button type="button" className="hamper-vs01__text-action" onClick={() => { vm.setWorkingPanelOpen(false); setRecoveryViewOpen(true); }}>Xem công việc cần tiếp tục</button>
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
              {vm.activeSession && <button type="button" className="hamper-vs01__active-draft-chip" onClick={() => vm.setWorkingPanelOpen(true)}><Icon icon={ClipboardList} size={16} /><span>{vm.activeSession.collection.name}</span><Icon icon={ChevronRight} size={16} /></button>}
            </div>
          )}
        </aside>
      </MotionCascade>

      {isMobileViewport && detailMotion.isPresent && retainedDetailProduct && (
        <div className="hamper-vs01__mobile-detail">
          <div className="hamper-vs01__mobile-detail-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) detailMotion.requestClose(); }} />
          <MotionSheet className="hamper-vs01__mobile-detail-sheet" exiting={detailMotion.isExiting} onAnimationEnd={detailMotion.onAnimationEnd}>
            <ProductDetail product={retainedDetailProduct} quantity={vm.pendingQuantity} setQuantity={vm.setPendingQuantity} onClose={detailMotion.requestClose} onAdd={() => openDestination(retainedDetailProduct)} busy={vm.busy} canAdd={vm.authReady && Boolean(vm.userId)} modal={!vm.destinationOpen && !vm.workingPanelOpen} restoreFocus={false} />
          </MotionSheet>
        </div>
      )}

      {reviewOpen && vm.activeSession && (
        <div className="hamper-vs01__destination-layer">
          <button type="button" className="hamper-vs01__destination-backdrop" aria-label="Đóng xem lại" onClick={() => setReviewOpen(false)} />
          <section ref={reviewDialogRef} className="hamper-vs01__review-sheet" role="dialog" aria-modal="true" aria-labelledby="hamper-review-title" tabIndex={-1}>
            <header><div><span className="hamper-vs01__section-kicker">03 / REVIEW & COMMIT</span><h2 id="hamper-review-title">Xem lại Bộ quà</h2><p>{vm.activeSession.collection.name} · {vm.activeSession.collection.collectionType === 'customer' ? 'Khách hàng' : 'Trưng bày'}</p></div><button type="button" className="hamper-vs01__icon-button" onClick={() => setReviewOpen(false)} aria-label="Đóng"><Icon icon={X} size={18} /></button></header>
            {vm.activeSession.collection.customer && <div className="hamper-vs01__review-customer"><strong>{vm.activeSession.collection.customer.customerName}</strong><span>{vm.activeSession.collection.customer.customerPhone}</span><small>{vm.activeSession.collection.customer.plannedSetCount} bộ dự kiến · ngân sách {formatHamperMoney(vm.activeSession.collection.customer.budgetPerSet)}/bộ</small></div>}
            {vm.activeSession.commitIntent && <div className="hamper-vs01__notice is-warning" role="status">{vm.activeSession.commitIntent.receipt ? 'Máy chủ đã trả Commit Receipt. Tiếp tục sẽ đọc lại bản ghi authoritative và cập nhật cache.' : 'Giao dịch đang chờ đối chiếu. Tiếp tục sẽ dùng đúng request ID và payload đã đóng băng.'}</div>}
            {reviewHasUnknownPrice && <div className="hamper-vs01__notice is-warning" role="status">Có dòng chưa xác định được giá. Kiểm tra snapshot giá trước khi xác nhận.</div>}
            <div className="hamper-vs01__review-sets">
              {reviewSets.map((set) => <article key={set.giftSetId}>
                <header><div><strong>{set.name}</strong><small>{set.setQuantity} bộ giống nhau</small></div><strong>{formatHamperMoney(set.subtotal)}</strong></header>
                <ul>{set.lines.map((line) => <li key={line.lineId}>
                  <span>{line.name}<small>{line.price === null ? 'Chưa rõ giá' : formatHamperMoney(line.price)} × {line.quantity}</small>
                    {line.priceChanged && <em>Giá đã thay đổi so với lúc thêm</em>}
                    {line.stockShort && <em>Tồn hiện tại thấp hơn nhu cầu dự kiến</em>}
                    {line.stockUnknown && <em>Chưa xác định tồn hiện tại</em>}
                  </span><strong>{line.total === null ? '—' : formatHamperMoney(line.total)}</strong>
                </li>)}</ul>
              </article>)}
            </div>
            <div className="hamper-vs01__review-total"><span>Tổng ước tính toàn bộ Collection</span><strong>{formatHamperMoney(reviewSubtotal)}</strong></div>
            <p className="hamper-vs01__review-disclaimer">Giá và tồn kho là snapshot tham khảo tại thời điểm lập. Xác nhận không giữ hàng, không xuất kho và không thay thế giao dịch POS. Chênh lệch giá/tồn là thông tin cần kiểm tra theo quy trình vận hành.</p>
            <footer><MotionButton variant="control" type="button" disabled={vm.busy} onClick={() => setReviewOpen(false)}>Quay lại chỉnh sửa</MotionButton><MotionButton variant="brand" type="button" disabled={vm.busy || isOffline || !canCommitCollection} onClick={async () => { setReviewOpen(false); await vm.commitActiveWorkingSession(); }}>{vm.busy ? 'Đang xác nhận…' : vm.activeSession.commitIntent ? 'Đối chiếu / tiếp tục giao dịch' : 'Xác nhận Bộ quà'}</MotionButton></footer>
          </section>
        </div>
      )}
      {destinationMotion.isPresent && vm.pendingProduct && (
        <div className="hamper-vs01__destination-layer">
          <button type="button" className="hamper-vs01__destination-backdrop" aria-label="Đóng chọn đích đến" onClick={destinationMotion.requestClose} />
          <MotionSheet ref={destinationRef} className="hamper-vs01__destination" role="dialog" aria-modal="true" aria-labelledby="hamper-destination-title" tabIndex={-1} exiting={destinationMotion.isExiting} onAnimationEnd={destinationMotion.onAnimationEnd}>
            <header><div><span className="hamper-vs01__section-kicker">XÁC NHẬN ĐÍCH ĐẾN</span><h2 id="hamper-destination-title">Thêm vào bộ quà nào?</h2><p>{vm.pendingProduct.name} · {vm.pendingQuantity} sản phẩm trong một bộ</p></div><button type="button" className="hamper-vs01__icon-button" onClick={destinationMotion.requestClose} aria-label="Đóng"><Icon icon={X} size={18} /></button></header>
            {(destinationError || vm.error) && <div className="hamper-vs01__notice is-error" role="alert">{destinationError || vm.error}</div>}
            <div className="hamper-vs01__destination-tabs"><button type="button" aria-pressed={!showCreateDestination} className={!showCreateDestination ? 'is-active' : ''} onClick={() => { setShowCreateDestination(false); setStartNewWorkingSession(false); }}>Công việc đang chuẩn bị</button><button type="button" aria-pressed={showCreateDestination} className={showCreateDestination ? 'is-active' : ''} onClick={() => { setShowCreateDestination(true); setStartNewWorkingSession(true); }}>Tạo công việc mới</button></div>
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
                {vm.workingSessions.length === 0 ? <div className="hamper-vs01__empty-small"><Icon icon={ClipboardList} size={24} /><strong>Chưa có công việc lưu cục bộ</strong><span>Tạo công việc mới để bắt đầu.</span></div> : vm.workingSessions.map((session) => (
                  <div className={'hamper-vs01__destination-draft' + (destinationSessionId === session.workingSessionId ? ' is-selected' : '')} key={session.workingSessionId}>
                    <button type="button" aria-pressed={destinationSessionId === session.workingSessionId} className="hamper-vs01__destination-draft-main" disabled={Boolean(session.commitIntent)} onClick={() => { setDestinationSessionId(session.workingSessionId); setDestinationGiftSetId(session.collection.giftSets[0]?.giftSetId ?? ''); }}>
                      <WorkingSessionSummary session={session} /><Icon icon={destinationSessionId === session.workingSessionId ? Check : ChevronRight} size={17} />
                    </button>
                    {destinationSessionId === session.workingSessionId && (session.commitIntent ? <small className="hamper-vs01__line-warning">Đang xác minh thao tác lưu; chưa thể thêm sản phẩm.</small> : <label className="hamper-vs01__field"><span>Thêm vào bộ quà</span><select value={destinationGiftSetId} onChange={(event) => setDestinationGiftSetId(event.target.value)}><option value="">Tạo Gift Set mới trong công việc này</option>{session.collection.giftSets.map((set) => <option key={set.giftSetId} value={set.giftSetId}>{set.name}</option>)}</select></label>)}
                  </div>
                ))}
              </div>
            )}
            <footer><MotionButton variant="control" type="button" onClick={destinationMotion.requestClose}>Để sau</MotionButton><MotionButton variant="brand" type="button" disabled={vm.busy || (!showCreateDestination && !destinationSessionId)} onClick={() => void submitDestination()}>{vm.busy ? 'Đang lưu…' : 'Xác nhận thêm'} <Icon icon={ChevronRight} size={17} /></MotionButton></footer>
          </MotionSheet>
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
        {!sessionCanAdd && <p className="hamper-vs01__warning">Cần phiên đăng nhập nhân viên hợp lệ để bắt đầu công việc.</p>}
        {sessionCanAdd && !product.price.valid && <p className="hamper-vs01__warning">Giá bán hiện tại chưa được xác định; chưa thể thêm dòng hàng này.</p>}
        {product.catalogIdentityAmbiguous && <p className="hamper-vs01__warning">Không thể phân biệt an toàn dòng hàng này trong danh mục hiện tại.</p>}
        {(product.stock === null || product.stock < quantity) && <p className="hamper-vs01__warning">{product.stock === null ? 'Chưa xác định tồn hiện tại. Bạn vẫn có thể lập bộ quà để lên kế hoạch.' : 'Số lượng dự kiến cao hơn tồn hiện tại. Thao tác này không giữ hoặc xuất hàng.'}</p>}
        <div className="hamper-vs01__quantity"><div><span>Số lượng trong một bộ</span><small>Đây là số lượng của dòng sản phẩm trong mỗi Gift Set.</small></div><div className="hamper-vs01__stepper"><button type="button" aria-label="Giảm số lượng" disabled={quantity <= 1} onClick={() => setQuantity(Math.max(1, quantity - 1))}><Icon icon={Minus} size={15} /></button><b>{quantity}</b><button type="button" aria-label="Tăng số lượng" disabled={quantity >= 999} onClick={() => setQuantity(Math.min(999, quantity + 1))}><Icon icon={Plus} size={15} /></button></div></div>
        <MotionButton variant="brand" type="button" className="hamper-vs01__detail-add" disabled={!canAdd || busy || quantity > 999} onClick={onAdd}><Icon icon={PackagePlus} size={18} /> Thêm vào bộ quà</MotionButton>
      </div>
    </section>
  );
}
