import { useCallback, useDeferredValue, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, Barcode, Check, ChevronRight, Minus, Plus, Search, ShoppingBag, X } from 'lucide-react';
import {
  clearDisplayWorkingState,
  getDisplayCatalogSnapshot,
  getDisplayWorkingScopeId,
  readDisplayWorkingState,
  saveDisplayWorkingState,
  searchDisplayProducts,
  DISPLAY_CATALOG_UPDATED_EVENT,
  type DisplayProduct,
  type DisplayWorkingLine,
  type DisplayWorkingState,
} from './displayHamperData';
import { requestCameraLease, type CameraLeaseRequest } from '../../../shared/services/cameraSession';
import { DEFAULT_SCANNER_CAMERA_REQUEST } from '../../../platform/scanner/contracts';
import { unlockScannerAudio } from '../../scanner/services/scannerAudio';
import { CAMERA_SCANNER_PLATFORM_AVAILABILITY, isScannerSupportedDevice } from '../../scanner/services/scannerCapabilities';
import { useRetailPlatform } from '../../../shared/platform/platformContext';
import { DisplaySeasonalScanner } from './DisplaySeasonalScanner';
import { useBodyScrollLock } from '../../../shared/hooks/useBodyScrollLock';
import { notifyPwaUpdateSafetyChanged, registerPwaUpdateBlocker } from '../../../shared/pwa/updateSafety';
import { useJourneyController, useJourneyPageIdentity } from '../../../platform/journey/JourneyControllerProvider';
import type { JourneyExitGuard } from '../../../platform/journey/journeyController';
import './display-hamper-workspace.css';

type Props = { onBack: () => void };

function money(value: number): string {
  return new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 0 }).format(value) + ' ₫';
}

function createId(): string {
  return typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : 'display-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 8);
}

function reconcileWorkingLine(line: DisplayWorkingLine, latest?: DisplayProduct): DisplayWorkingLine {
  if (!latest) return line.sourceMissing ? line : { ...line, sourceMissing: true };
  if (latest.sourceFingerprint === line.sourceFingerprint && line.sourceMissing === latest.identityAmbiguous) return line;
  const collectionState = latest.stock === 0 && line.stockAtSelection !== 0 && line.collectionState !== 'collected'
    ? 'needs-resolution'
    : line.collectionState === 'needs-resolution' && latest.stock !== 0 && latest.stock !== null
      ? 'not-collected'
      : line.collectionState;
  return {
    ...line,
    name: latest.name,
    goldcode: latest.goldcode,
    barcode: latest.barcode,
    appliedUnitPrice: latest.displayPrice.effectiveUnitPrice,
    regularUnitPrice: latest.displayPrice.regularUnitPrice,
    discountPercentage: latest.displayPrice.discountPercentage,
    rawDisplayPrice: latest.displayPrice.raw,
    sourceFingerprint: latest.sourceFingerprint,
    collectionState,
    sourceMissing: latest.identityAmbiguous,
  };
}

export function DisplayHamperWorkspace({ onBack }: Props) {
  const journeyController = useJourneyController();
  const journeyPageIdentity = useJourneyPageIdentity();
  const [products, setProducts] = useState<DisplayProduct[]>([]);
  const [catalogMeta, setCatalogMeta] = useState<{ releaseId: string; snapshotDate: string } | null>(null);
  const [catalogState, setCatalogState] = useState<'loading' | 'ready' | 'unavailable' | 'error'>('loading');
  const [catalogError, setCatalogError] = useState('');
  const [query, setQuery] = useState('');
  const deferredQuery = useDeferredValue(query);
  const [detail, setDetail] = useState<DisplayProduct | null>(null);
  const [detailQuantity, setDetailQuantity] = useState(1);
  const [lines, setLines] = useState<DisplayWorkingLine[]>([]);
  const [scopeId, setScopeId] = useState<string | null>(null);
  const [savedWorking, setSavedWorking] = useState<DisplayWorkingState | null>(null);
  const [resumeGate, setResumeGate] = useState(false);
  const [workingStateReady, setWorkingStateReady] = useState(false);
  const [workingStateError, setWorkingStateError] = useState('');
  const [savingWorkingState, setSavingWorkingState] = useState(false);
  const [exitPrompt, setExitPrompt] = useState(false);
  const [reviewOpen, setReviewOpen] = useState(false);
  const [mobileCompositionOpen, setMobileCompositionOpen] = useState(false);
  const [scannerOpen, setScannerOpen] = useState(false);
  const [scannerNotice, setScannerNotice] = useState('');
  const [cameraLeaseRequest, setCameraLeaseRequest] = useState<CameraLeaseRequest | null>(null);
  const platform = useRetailPlatform();
  const pendingBarcodeRef = useRef('');
  const persistWorkingRef = useRef(true);
  const persistedFingerprintRef = useRef<string | null>(null);
  const guardStateRef = useRef({
    lines: [] as DisplayWorkingLine[], scopeId: null as string | null,
    catalogMeta: null as { releaseId: string; snapshotDate: string } | null,
    scannerOpen: false, detailOpen: false, reviewOpen: false, exitPrompt: false,
    resumeGate: false, workingStateReady: false, workingStateError: '', saving: false,
    persistedFingerprint: null as string | null,
  });
  const sessionIdRef = useRef(createId());
  const createdAtRef = useRef(new Date().toISOString());
  const productById = useMemo(() => new Map(products.map((product) => [product.rowId, product])), [products]);
  const scannerAvailable = CAMERA_SCANNER_PLATFORM_AVAILABILITY[platform] === 'available' && isScannerSupportedDevice();

  const loadCatalog = useCallback(async () => {
    try {
      const snapshot = await getDisplayCatalogSnapshot();
      if (!snapshot) {
        setProducts([]);
        setCatalogMeta(null);
        setCatalogState('unavailable');
        return;
      }
      setProducts(snapshot.products);
      setCatalogMeta({ releaseId: snapshot.meta.sourceReleaseId, snapshotDate: snapshot.meta.sourceSnapshotDate });
      setCatalogState('ready');
      setCatalogError('');
    } catch (error) {
      setCatalogError(error instanceof Error ? error.message : 'Không thể đọc danh mục Display.');
      setCatalogState((current) => current === 'ready' ? 'ready' : 'error');
    }
  }, []);

  useEffect(() => {
    void loadCatalog();
    const onCatalogUpdate = () => { void loadCatalog(); };
    window.addEventListener(DISPLAY_CATALOG_UPDATED_EVENT, onCatalogUpdate);
    return () => window.removeEventListener(DISPLAY_CATALOG_UPDATED_EVENT, onCatalogUpdate);
  }, [loadCatalog]);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      const userId = await getDisplayWorkingScopeId();
      if (cancelled) return;
      setScopeId(userId);
      if (!userId) { setWorkingStateReady(true); return; }
      const saved = await readDisplayWorkingState(userId).catch(() => undefined);
      if (cancelled) return;
      if (saved && saved.lines.length > 0) {
        setSavedWorking(saved);
        setResumeGate(true);
      }
      setWorkingStateReady(true);
    })();
    return () => { cancelled = true; };
  }, []);

  useEffect(() => {
    if (!products.length || !lines.length) return;
    setLines((current) => current.map((line) => reconcileWorkingLine(line, productById.get(line.rowId))));
  }, [productById, products.length]);

  useEffect(() => {
    if (!detail) return;
    const latest = productById.get(detail.rowId);
    if (latest && latest.fingerprint !== detail.fingerprint) setDetail(latest);
  }, [detail, productById]);

  const results = useMemo(() => searchDisplayProducts(products, deferredQuery, 36), [products, deferredQuery]);
  const itemCount = lines.reduce((sum, line) => sum + line.quantity, 0);
  const totalKnown = lines.every((line) => line.appliedUnitPrice !== null && !line.sourceMissing);
  const total = lines.length > 0 && totalKnown ? lines.reduce((sum, line) => sum + (line.appliedUnitPrice ?? 0) * line.quantity, 0) : null;
  const unresolvedCount = lines.filter((line) => line.appliedUnitPrice === null || line.sourceMissing).length;
  const detailUnavailable = Boolean(detail && !productById.has(detail.rowId));
  const activeModal = exitPrompt ? 'exit' : resumeGate ? 'resume' : reviewOpen ? 'review' : detail ? 'detail' : null;

  useEffect(() => {
    if (!activeModal) return;
    const selector = activeModal === 'exit' ? '.display-hamper__exit-dialog'
      : activeModal === 'resume' ? '.display-hamper__resume-gate'
        : activeModal === 'review' ? '.display-hamper__review' : '.display-hamper__sheet';
    const dialog = document.querySelector<HTMLElement>(selector);
    if (!dialog) return;
    const previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const focusable = () => Array.from(dialog.querySelectorAll<HTMLElement>(
      'button:not([disabled]), input:not([disabled]), textarea:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])',
    )).filter((node) => !node.closest('[hidden], [aria-hidden="true"]') && node.getClientRects().length > 0);
    const nodes = focusable();
    nodes[0]?.focus();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
        if (activeModal === 'exit') setExitPrompt(false);
        else if (activeModal === 'review') setReviewOpen(false);
        else if (activeModal === 'detail') setDetail(null);
        return;
      }
      if (event.key !== 'Tab') return;
      const current = focusable();
      if (!current.length) { event.preventDefault(); dialog.focus(); return; }
      const first = current[0];
      const last = current[current.length - 1];
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
    };
    document.addEventListener('keydown', onKeyDown, true);
    return () => {
      document.removeEventListener('keydown', onKeyDown, true);
      if (previousFocus?.isConnected) previousFocus.focus();
    };
  }, [activeModal]);

  guardStateRef.current = {
    lines, scopeId, catalogMeta, scannerOpen, detailOpen: Boolean(detail), reviewOpen,
    exitPrompt, resumeGate, workingStateReady, workingStateError, saving: savingWorkingState,
    persistedFingerprint: persistedFingerprintRef.current,
  };
  useBodyScrollLock(Boolean(detail || reviewOpen || exitPrompt || resumeGate || scannerOpen));

  const persistCurrentWorkingState = useCallback(async (): Promise<boolean> => {
    const state = guardStateRef.current;
    if (!state.scopeId || !state.catalogMeta || state.lines.length === 0) return false;
    guardStateRef.current.saving = true;
    setSavingWorkingState(true);
    notifyPwaUpdateSafetyChanged();
    try {
      await saveDisplayWorkingState({
        userId: state.scopeId,
        sessionId: sessionIdRef.current,
        createdAt: createdAtRef.current,
        updatedAt: new Date().toISOString(),
        sourceReleaseId: state.catalogMeta.releaseId,
        sourceSnapshotDate: state.catalogMeta.snapshotDate,
        lines: state.lines,
      });
      persistedFingerprintRef.current = JSON.stringify(state.lines);
      guardStateRef.current.persistedFingerprint = persistedFingerprintRef.current;
      guardStateRef.current.workingStateError = '';
      setWorkingStateError('');
      return true;
    } catch (error) {
      console.warn('[Display Hamper] Could not persist local Working State.', error);
      guardStateRef.current.workingStateError = 'Không thể lưu Working State trên thiết bị. Hãy thử lại trước khi rời không gian.';
      setWorkingStateError(guardStateRef.current.workingStateError);
      return false;
    } finally {
      guardStateRef.current.saving = false;
      setSavingWorkingState(false);
      notifyPwaUpdateSafetyChanged();
    }
  }, []);

  useEffect(() => {
    if (!workingStateReady || !scopeId || !catalogMeta || lines.length === 0 || resumeGate || !persistWorkingRef.current) return;
    const sessionId = sessionIdRef.current;
    const timeout = window.setTimeout(() => {
      if (!persistWorkingRef.current || sessionId !== sessionIdRef.current) return;
      void persistCurrentWorkingState();
    }, 180);
    return () => window.clearTimeout(timeout);
  }, [scopeId, catalogMeta, lines, resumeGate, workingStateReady, persistCurrentWorkingState]);

  const exitGuard = useMemo<JourneyExitGuard>(() => ({
    evaluate: () => {
      const state = guardStateRef.current;
      if (!state.workingStateReady) {
        return { status: 'block', reason: 'Display đang xác định Working State của tài khoản.', resolution: 'stay' };
      }
      if (state.scannerOpen) {
        return { status: 'block', reason: 'Máy quét Display đang hoạt động. Hãy đóng camera trước khi rời trang.', resolution: 'stay' };
      }
      if (state.detailOpen || state.reviewOpen || state.exitPrompt || state.resumeGate) {
        return { status: 'block', reason: 'Display đang có một quyết định hoặc lớp tương tác cần hoàn tất.', resolution: 'stay' };
      }
      if (state.lines.length === 0) return { status: 'allow' };
      if (!state.scopeId || !state.catalogMeta || state.workingStateError) {
        return { status: 'block', reason: 'Working State chưa có nơi lưu cục bộ hợp lệ. Hãy ở lại Display để xử lý an toàn.', resolution: 'stay' };
      }
      if (state.saving || state.persistedFingerprint !== JSON.stringify(state.lines)) {
        return { status: 'block', reason: 'Display đang lưu Working State trước khi rời trang.', resolution: 'wait' };
      }
      return {
        status: 'confirm',
        title: 'Rời trang khi Hamper chưa commit?',
        message: 'Working State đã được lưu trên thiết bị và có thể được tiếp tục bằng lựa chọn rõ ràng ở lần mở sau. Rời trang không tạo Hamper record và không xác nhận đã gom hàng.',
        confirmLabel: 'Rời trang',
        cancelLabel: 'Tiếp tục làm',
      };
    },
    waitForSafeExit: async () => { await persistCurrentWorkingState(); },
  }), [persistCurrentWorkingState]);

  useLayoutEffect(
    () => journeyController.registerExitGuard('hamper-display', exitGuard, journeyPageIdentity),
    [journeyController, exitGuard, journeyPageIdentity],
  );

  useLayoutEffect(() => registerPwaUpdateBlocker('hamper-display', () => {
    const state = guardStateRef.current;
    if (!state.workingStateReady) return 'Display đang xác định Working State.';
    if (state.scannerOpen) return 'Máy quét Display đang hoạt động.';
    if (state.detailOpen || state.reviewOpen || state.exitPrompt || state.resumeGate) return 'Display đang có lớp tương tác hoặc quyết định chưa hoàn tất.';
    if (state.lines.length > 0 && (!state.scopeId || !state.catalogMeta || state.saving || state.workingStateError
      || state.persistedFingerprint !== JSON.stringify(state.lines))) {
      return 'Working State của Hamper trưng bày chưa được lưu an toàn trên thiết bị.';
    }
    return null;
  }), []);

  useEffect(() => {
    notifyPwaUpdateSafetyChanged();
  }, [lines, scannerOpen, detail, reviewOpen, exitPrompt, resumeGate, workingStateReady, workingStateError, savingWorkingState]);

  const resumeSavedSession = () => {
    if (!savedWorking) return;
    sessionIdRef.current = savedWorking.sessionId;
    createdAtRef.current = savedWorking.createdAt;
    const reconciledLines = savedWorking.lines.map((line) => reconcileWorkingLine(line, productById.get(line.rowId)));
    if (reconciledLines.some((line, index) => line.appliedUnitPrice !== savedWorking.lines[index].appliedUnitPrice)) {
      setSourceNotice('Nguồn Seasonal đã thay đổi trong thời gian phiên được lưu. Giá và trạng thái nguồn đã được đối soát trước khi tiếp tục.');
    }
    persistWorkingRef.current = true;
    persistedFingerprintRef.current = null;
    setWorkingStateError('');
    setLines(reconciledLines);
    setResumeGate(false);
    setSavedWorking(null);
  };

  const startFreshSession = async () => {
    persistWorkingRef.current = false;
    if (scopeId) {
      try { await clearDisplayWorkingState(scopeId); }
      catch {
        setWorkingStateError('Không thể xóa phiên đã lưu. Giữ nguyên phiên cũ để tránh mất dữ liệu.');
        persistWorkingRef.current = true;
        return;
      }
    }
    sessionIdRef.current = createId();
    createdAtRef.current = new Date().toISOString();
    persistedFingerprintRef.current = null;
    setWorkingStateError('');
    setSavedWorking(null);
    setResumeGate(false);
    setLines([]);
    persistedFingerprintRef.current = null;
    persistWorkingRef.current = true;
  };

  const openProductDetail = (product: DisplayProduct) => {
    setDetail(product);
    setDetailQuantity(1);
  };

  const addToHamper = () => {
    if (!detail) return;
    const product = productById.get(detail.rowId);
    if (!product || product.identityAmbiguous || product.stock === 0) return;
    setLines((current) => {
      const existing = current.find((line) => line.rowId === product.rowId);
      if (existing) {
        return current.map((line) => line.rowId === product.rowId
          ? { ...line, quantity: line.quantity + detailQuantity }
          : line);
      }
      const line: DisplayWorkingLine = {
        rowId: product.rowId,
        name: product.name,
        goldcode: product.goldcode,
        barcode: product.barcode,
        quantity: detailQuantity,
        appliedUnitPrice: product.displayPrice.effectiveUnitPrice,
        regularUnitPrice: product.displayPrice.regularUnitPrice,
        discountPercentage: product.displayPrice.discountPercentage,
        rawDisplayPrice: product.displayPrice.raw,
        sourceFingerprint: product.sourceFingerprint,
        stockAtSelection: product.stock,
        collectionState: 'not-collected',
        sourceMissing: false,
      };
      return [...current, line];
    });
    setDetail(null);
  };

  const changeQuantity = (rowId: string, delta: number) => {
    setLines((current) => current.map((line) => line.rowId === rowId
      ? { ...line, quantity: Math.max(1, line.quantity + delta) }
      : line));
  };

  const removeLine = (rowId: string) => setLines((current) => current.filter((line) => line.rowId !== rowId));

  const resolveCollection = (rowId: string, collected: boolean) => {
    if (!collected) {
      removeLine(rowId);
      return;
    }
    setLines((current) => current.map((line) => line.rowId === rowId
      ? { ...line, collectionState: 'collected', stockAtSelection: 0 }
      : line));
  };

  const requestBack = () => {
    if (lines.length > 0) setExitPrompt(true);
    else onBack();
  };

  const keepWorkingAndLeave = async () => {
    if (scopeId && catalogMeta && lines.length > 0) {
      const saved = await persistCurrentWorkingState();
      if (!saved) return;
    }
    persistWorkingRef.current = false;
    setWorkingStateError('');
    setExitPrompt(false);
    onBack();
  };

  const discardAndLeave = async () => {
    persistWorkingRef.current = false;
    if (scopeId) {
      try { await clearDisplayWorkingState(scopeId); }
      catch {
        setWorkingStateError('Không thể xóa Working State đã lưu. Chưa rời khỏi không gian để tránh phiên cũ xuất hiện lại.');
        persistWorkingRef.current = true;
        return;
      }
    }
    setLines([]);
    persistedFingerprintRef.current = null;
    setWorkingStateError('');
    setExitPrompt(false);
    onBack();
  };

  const openScanner = () => {
    if (!scannerAvailable) {
      setScannerNotice('Quét camera hiện chỉ được cung cấp trên thiết bị Mobile được hỗ trợ.');
      return;
    }
    try {
      const request = requestCameraLease(DEFAULT_SCANNER_CAMERA_REQUEST);
      void unlockScannerAudio();
      setCameraLeaseRequest(request);
      setScannerOpen(true);
      setScannerNotice('');
    } catch (error) {
      setScannerNotice(error instanceof Error ? error.message : 'Không thể yêu cầu camera.');
    }
  };

  const handleScannerDetected = (barcode: string) => {
    pendingBarcodeRef.current = barcode;
  };

  const closeScanner = () => {
    cameraLeaseRequest?.cancel();
    setCameraLeaseRequest(null);
    setScannerOpen(false);
    const barcode = pendingBarcodeRef.current;
    pendingBarcodeRef.current = '';
    if (barcode) {
      const matches = products.filter((item) => item.barcode === barcode);
      if (matches.length === 1) openProductDetail(matches[0]);
      else if (matches.length > 1) {
        setQuery(barcode);
        setMobileCompositionOpen(false);
        setScannerNotice('Barcode khớp nhiều dòng hàng. Chọn đúng sản phẩm trong kết quả; hệ thống không tự chọn dòng đầu tiên.');
      } else setScannerNotice('Barcode vừa quét chưa có trong Seasonal Derived Cache.');
    }
  };

  return (
    <div className="display-hamper">
      <header className="display-hamper__top" data-display-reveal="header">
        <button type="button" className="display-hamper__back" onClick={requestBack}><ArrowLeft size={16} /> Về Hamper Kit</button>
        <div className="display-hamper__identity"><span>DISPLAY ATELIER</span><strong>Hamper trưng bày</strong></div>
        <span className="display-hamper__session"><i /> WORKING · CHƯA COMMIT</span>
      </header>

      <section className="display-hamper__intro" data-display-reveal="title">
        <div><span className="display-hamper__eyebrow">TẾT COLLECTION / PRODUCT COMPOSITION</span><h1>Chọn sản phẩm</h1><p>Tìm theo tên, barcode, Goldcode hoặc thông tin nhận diện có trong nguồn Seasonal.</p></div>
        <div className="display-hamper__seal" data-display-reveal="ornament"><span>GIFT</span><strong>贈</strong><small>WITH CARE</small></div>
      </section>

      {!workingStateReady && <div className="display-hamper__resume-gate" role="status"><div><span>WORKING STATE</span><h2>Đang kiểm tra phiên làm việc</h2><p>Đang xác định phiên cục bộ thuộc tài khoản hiện tại.</p></div></div>}
      {resumeGate && savedWorking && <div className="display-hamper__resume-gate" role="dialog" aria-modal="true" aria-labelledby="display-resume-title">
        <div><span>LOCAL WORKING STATE</span><h2 id="display-resume-title">Có phiên làm việc đã lưu</h2><p>{savedWorking.lines.length} dòng sản phẩm · cập nhật {new Date(savedWorking.updatedAt).toLocaleString('vi-VN')}. Phiên không tự mở lại nếu bạn chưa chọn.</p></div>
        {workingStateError && <p className="display-hamper__notice is-error" role="alert">{workingStateError}</p>}
        <button type="button" className="display-hamper__primary" onClick={resumeSavedSession}>Tiếp tục phiên này</button>
        <button type="button" className="display-hamper__secondary" onClick={() => void startFreshSession()}>Bắt đầu phiên mới</button>
      </div>}

      <div className="display-hamper__toolbar" data-display-reveal="toolbar">
        <label className="display-hamper__search"><Search size={18} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Tên sản phẩm, barcode, Goldcode, thông tin…" aria-label="Tìm sản phẩm" /><kbd>⌕</kbd></label>
        {scannerAvailable && <button type="button" className="display-hamper__scan" onClick={openScanner}><Barcode size={17} /> Quét barcode</button>}
      </div>

      {scannerNotice && <p className="display-hamper__notice" role="status">{scannerNotice}</p>}
      {workingStateError && <p className="display-hamper__notice is-error" role="alert">{workingStateError}</p>}

      <div className="display-hamper__body">
        <section className="display-hamper__catalog">
          <div className="display-hamper__section-heading" data-display-reveal="section">
            <div><span>PRODUCT DISCOVERY</span><h2>Kết quả tìm kiếm</h2></div>
            <small>{query.trim() ? results.length + ' KẾT QUẢ HIỂN THỊ' : 'NHẬP THÔNG TIN ĐỂ TÌM'}{catalogMeta ? ' · SNAPSHOT ' + catalogMeta.snapshotDate : ''}</small>
          </div>

          {catalogState === 'loading' && <div className="display-hamper__state">Đang mở danh mục sản phẩm…</div>}
          {catalogState === 'unavailable' && <div className="display-hamper__state"><strong>Danh mục Seasonal chưa sẵn sàng</strong><span>Display chỉ đọc từ Seasonal Derived Cache. Hãy chờ nguồn dữ liệu hợp lệ được xử lý.</span></div>}
          {catalogState === 'error' && <div className="display-hamper__state is-error"><strong>Không thể đọc danh mục</strong><span>{catalogError}</span><button type="button" onClick={() => void loadCatalog()}>Thử đọc lại</button></div>}
          {catalogState === 'ready' && !query.trim() && <div className="display-hamper__empty-search"><Search size={25} /><strong>Bắt đầu bằng một thông tin bạn biết</strong><span>Nhập một phần tên, mã barcode, Goldcode hoặc chi tiết sản phẩm. Kết quả sẽ được xếp theo mức độ phù hợp.</span></div>}
          {catalogState === 'ready' && query.trim() && results.length === 0 && <div className="display-hamper__empty-search"><strong>Không tìm thấy kết quả phù hợp</strong><span>Thử một phần tên khác hoặc quét barcode trực tiếp.</span></div>}
          {catalogState === 'ready' && results.length > 0 && <div className="display-hamper__results" aria-live="polite">
            {results.map((product, index) => <button type="button" className="display-hamper__result" key={product.rowId}
              data-display-reveal="product" data-product-index={index} onClick={() => openProductDetail(product)}>
              <span className="display-hamper__result-number">{String(index + 1).padStart(2, '0')}</span>
              <span className="display-hamper__result-copy"><strong>{product.name}</strong><small>{product.goldcode} {product.barcode ? '· ' + product.barcode : ''}</small><span>{product.source || 'Nguồn Seasonal'}{product.identityAmbiguous ? ' · Định danh trùng cần xác minh' : ''}</span></span>
              <span className="display-hamper__result-meta"><b>{product.displayPrice.effectiveUnitPrice === null ? 'Chưa rõ giá' : money(product.displayPrice.effectiveUnitPrice)}</b>{product.displayPrice.discountPercentage !== null && <small className="display-hamper__discount">-{product.displayPrice.discountPercentage}% · <s>{money(product.displayPrice.regularUnitPrice ?? 0)}</s></small>}<small>{product.stock === null ? 'Tồn chưa rõ' : 'Tồn ' + product.stock}</small></span>
              <ChevronRight size={17} />
            </button>)}
          </div>}
        </section>

        <aside className={'display-hamper__composition' + (mobileCompositionOpen ? ' is-mobile-open' : '')} data-display-reveal="basket">
          <div className="display-hamper__composition-head"><div><span>YOUR COMPOSITION</span><h2>Composition</h2></div><b>{itemCount} MÓN</b></div>
          <div className="display-hamper__lines">
            {lines.length === 0 && <div className="display-hamper__composition-empty"><ShoppingBag size={25} /><strong>Chưa có sản phẩm</strong><span>Chọn một sản phẩm từ kết quả để xem chi tiết và thêm vào Hamper.</span></div>}
            {lines.map((line) => <article className="display-hamper__line" key={line.rowId}>
              <div className="display-hamper__line-main"><strong>{line.name}</strong><small>{line.goldcode} · {line.barcode || 'Chưa có barcode'}</small>
                <div className="display-hamper__line-controls"><button type="button" onClick={() => changeQuantity(line.rowId, -1)} aria-label="Giảm số lượng"><Minus size={12} /></button><b>{line.quantity}</b><button type="button" onClick={() => changeQuantity(line.rowId, 1)} aria-label="Tăng số lượng"><Plus size={12} /></button><button type="button" className="display-hamper__remove" onClick={() => removeLine(line.rowId)}>Bỏ</button></div>
              </div>
              <div className="display-hamper__line-price" key={String(line.appliedUnitPrice) + ':' + String(line.regularUnitPrice) + ':' + String(line.discountPercentage) + ':' + String(line.quantity)}>{line.appliedUnitPrice === null ? <span>Chưa xác định giá</span> : <>{line.discountPercentage !== null && line.regularUnitPrice !== null && <small className="display-hamper__regular-price"><s>{money(line.regularUnitPrice)}</s> · -{line.discountPercentage}%</small>}<small>{money(line.appliedUnitPrice)} × {line.quantity}</small><strong>{money(line.appliedUnitPrice * line.quantity)}</strong></>}</div>
              {line.sourceMissing && <div className="display-hamper__line-warning">Nguồn hoặc định danh sản phẩm đã thay đổi. Giữ nguyên ý định; cần xác minh trước khi tiếp tục.</div>}
              {line.collectionState === 'needs-resolution' && <div className="display-hamper__collection-resolution"><strong>Snapshot mới báo tồn bằng 0</strong><span>Sản phẩm này đã được gom thực tế hay chỉ chọn tham chiếu?</span><div><button type="button" onClick={() => resolveCollection(line.rowId, false)}>Chưa gom · Bỏ dòng</button><button type="button" onClick={() => resolveCollection(line.rowId, true)}><Check size={13} /> Đã gom · Giữ lại</button></div></div>}
            </article>)}
          </div>
          <div className="display-hamper__composition-foot">
            <div><span>Tạm tính theo giá áp dụng</span><strong key={total === null ? 'unresolved' : String(total)} className="display-hamper__total-value">{lines.length === 0 ? '—' : total === null ? 'Chưa đủ dữ liệu giá' : money(total)}</strong></div>
            {unresolvedCount > 0 && <small>{unresolvedCount} dòng cần xác minh giá hoặc nguồn trước khi tính tổng.</small>}
            <button type="button" disabled={lines.length === 0} onClick={() => setReviewOpen(true)}>Rà soát composition <ChevronRight size={15} /></button>
            <p>Working State chỉ nằm trên thiết bị của nhân viên; chưa tạo Hamper record và không giữ/trừ tồn kho.</p>
          </div>
        </aside>
      </div>

      <nav className="display-hamper__mobile-tabs"><button type="button" className={!mobileCompositionOpen ? 'is-active' : ''} onClick={() => setMobileCompositionOpen(false)}>Khám phá</button><button type="button" className={mobileCompositionOpen ? 'is-active' : ''} onClick={() => setMobileCompositionOpen(true)}>Composition ({itemCount})</button></nav>

      {detail && <div className="display-hamper__sheet-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setDetail(null); }}>
        <section className="display-hamper__sheet" role="dialog" aria-modal="true" aria-labelledby="display-detail-title">
          <div className="display-hamper__sheet-handle" />
          <button type="button" className="display-hamper__sheet-close" onClick={() => setDetail(null)} aria-label="Đóng chi tiết"><X size={18} /></button>
          <span className="display-hamper__detail-kicker">PRODUCT DETAIL · {detail.source || 'SEASONAL'}</span>
          <h2 id="display-detail-title">{detail.name}</h2>
          <div className="display-hamper__detail-identifiers"><span>Goldcode <b>{detail.goldcode || '—'}</b></span><span>Barcode <b>{detail.barcode || '—'}</b></span><span>Nguồn <b>{detail.source || '—'}</b></span></div>
          <div className="display-hamper__detail-price"><div><span>Giá áp dụng</span><strong>{detail.displayPrice.effectiveUnitPrice === null ? 'Chưa xác định' : money(detail.displayPrice.effectiveUnitPrice)}</strong>{detail.displayPrice.discountPercentage !== null && detail.displayPrice.regularUnitPrice !== null && <small className="display-hamper__discount-detail"><s>{money(detail.displayPrice.regularUnitPrice)}</s> · Giảm {detail.displayPrice.discountPercentage}%</small>}</div><div><span>Tồn snapshot</span><strong>{detail.stock === null ? 'Chưa rõ' : String(detail.stock)}</strong></div></div>
          {detail.displayPrice.promotionNote && <p className="display-hamper__promotion-note">{detail.displayPrice.promotionNote}</p>}
          {detail.displayPrice.raw && <details className="display-hamper__source-price"><summary>Thông tin giá nguồn</summary><p>{detail.displayPrice.raw}</p></details>}
          {detail.information && <section className="display-hamper__detail-information"><span>THÔNG TIN SẢN PHẨM</span><p>{detail.information}</p></section>}
          <div className="display-hamper__detail-source"><span>Cập nhật nguồn</span><b>{detail.sourceUpdatedAt || 'Không có thông tin'}</b><span>Định danh</span><b>{detail.identityAmbiguous ? 'Chưa đủ duy nhất · Không thể chọn' : detail.identityMode}</b></div>
          <div className="display-hamper__detail-add"><div className="display-hamper__quantity"><button type="button" onClick={() => setDetailQuantity((value) => Math.max(1, value - 1))} aria-label="Giảm số lượng"><Minus size={14} /></button><b>{detailQuantity}</b><button type="button" onClick={() => setDetailQuantity((value) => value + 1)} aria-label="Tăng số lượng"><Plus size={14} /></button></div>
            <button type="button" className="display-hamper__add" disabled={detailUnavailable || detail.identityAmbiguous || detail.stock === 0} onClick={addToHamper}>+ Thêm vào Hamper</button></div>
          {detailUnavailable && <p className="display-hamper__blocking-note">Sản phẩm không còn trong snapshot Seasonal hiện tại. Không thể thêm bằng thông tin cũ; hãy đóng chi tiết và tìm lại.</p>}
          {detail.identityAmbiguous && <p className="display-hamper__blocking-note">Dòng hàng có định danh trùng lặp trong Seasonal. Không chọn tự động hoặc gộp theo Goldcode.</p>}
          {detail.stock === 0 && <p className="display-hamper__blocking-note">Snapshot hiện báo tồn bằng 0. Không thể thêm mới sản phẩm này.</p>}
        </section>
      </div>}

      {reviewOpen && <div className="display-hamper__sheet-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setReviewOpen(false); }}>
        <section className="display-hamper__review" role="dialog" aria-modal="true" aria-labelledby="display-review-title">
          <button type="button" className="display-hamper__sheet-close" onClick={() => setReviewOpen(false)} aria-label="Đóng rà soát"><X size={18} /></button>
          <span>WORKING SESSION · REVIEW</span><h2 id="display-review-title">Kiểm tra composition</h2>
          <p>{itemCount} sản phẩm · {total === null ? 'Tổng chưa thể xác định' : money(total)}.</p>
          <p>{lines.filter((line) => line.collectionState === 'needs-resolution' || line.sourceMissing).length} dòng còn trạng thái nguồn/thu gom cần xử lý.</p>
          <div className="display-hamper__review-lines">{lines.map((line) => <div key={line.rowId}><span>{line.name} × {line.quantity}</span><b>{line.appliedUnitPrice === null ? 'Chưa rõ giá' : money(line.appliedUnitPrice * line.quantity)}</b></div>)}</div>
          <button type="button" className="display-hamper__secondary" onClick={() => setReviewOpen(false)}>Quay lại composition</button>
          <button type="button" className="display-hamper__commit" disabled>Commit chưa khả dụng</button>
          <small>Không giả lập thành công: commit cần trusted site scope và quyền ghi được xác thực phía server.</small>
        </section>
      </div>}

      {exitPrompt && <div className="display-hamper__sheet-backdrop" role="presentation">
        <section className="display-hamper__exit-dialog" role="dialog" aria-modal="true" aria-labelledby="display-exit-title">
          <span>WORKING STATE</span><h2 id="display-exit-title">Rời không gian trưng bày?</h2>
          <p>{scopeId ? 'Bạn có thể giữ phiên làm việc trên thiết bị để chủ động tiếp tục ở lần mở sau.' : 'Phiên hiện tại chưa có định danh tài khoản để lưu cục bộ. Nếu rời đi, nội dung sẽ không được giữ lại.'}</p>
          {workingStateError && <p className="display-hamper__notice is-error" role="alert">{workingStateError}</p>}
          <button type="button" className="display-hamper__secondary" onClick={() => setExitPrompt(false)}>Tiếp tục làm</button>
          {scopeId && <button type="button" className="display-hamper__primary" onClick={() => void keepWorkingAndLeave()}>Giữ phiên và rời đi</button>}
          <button type="button" className="display-hamper__discard" onClick={() => void discardAndLeave()}>Bỏ thay đổi và rời đi</button>
        </section>
      </div>}

      {scannerOpen && <DisplaySeasonalScanner cameraLeaseRequest={cameraLeaseRequest} onDetected={handleScannerDetected} onClose={closeScanner} />}
    </div>
  );
}
