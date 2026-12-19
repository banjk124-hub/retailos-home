import { useCallback, useDeferredValue, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, Barcode, Check, ChevronRight, Minus, Plus, Search, Trash2, X } from 'lucide-react';
import {
  clearDisplayActiveWorkingState,
  deleteDisplayWorkingSession,
  deleteAllDisplayWorkingSessions,
  getDisplayCatalogSnapshot,
  getDisplayWorkingScopeId,
  listDisplayWorkingSessions,
  readDisplayActiveWorkingState,
  readDisplayWorkingSession,
  saveDisplayActiveWorkingState,
  saveDisplayWorkingSession,
  searchDisplayProducts,
  DISPLAY_CATALOG_UPDATED_EVENT,
  type DisplayProduct,
  type DisplayWorkingLine,
  type DisplayWorkingSession,
  type DisplayWorkingState,
} from './displayHamperData';
import { requestCameraLease, type CameraLeaseRequest } from '../../../shared/services/cameraSession';
import { DEFAULT_SCANNER_CAMERA_REQUEST } from '../../../platform/scanner/contracts';
import { unlockScannerAudio } from '../../scanner/services/scannerAudio';
import { CAMERA_SCANNER_PLATFORM_AVAILABILITY, isScannerSupportedDevice } from '../../scanner/services/scannerCapabilities';
import { useRetailPlatform } from '../../../shared/platform/platformContext';
import { DisplaySeasonalScanner } from './DisplaySeasonalScanner';
import { DisplayHamperBasket } from './DisplayHamperBasket';
import { calculateDisplayComposition, reconcileWorkingLine } from './displayWorkingState';
import { useBodyScrollLock } from '../../../shared/hooks/useBodyScrollLock';
import { useMotionState } from '../../../shared/motion';
import { notifyPwaUpdateSafetyChanged, registerPwaUpdateBlocker } from '../../../shared/pwa/updateSafety';
import { useJourneyController, useJourneyPageIdentity } from '../../../platform/journey/JourneyControllerProvider';
import type { JourneyExitGuard } from '../../../platform/journey/journeyController';
import './display-hamper-workspace.css';
import './display-hamper-sessions.css';

type Props = { onBack: () => void };
type ExitPromptMode = 'exit' | 'switch';
type SessionCandidate = DisplayWorkingState | DisplayWorkingSession;

function money(value: number): string {
  return new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 0 }).format(value) + ' ₫';
}

function describeStock(stock: number | null): string {
  if (stock === null) return 'Tồn chưa rõ';
  return stock > 0 ? 'Còn hàng · ' + new Intl.NumberFormat('vi-VN').format(stock) : 'Hết hàng';
}

function stockTone(stock: number | null): string {
  return stock === null ? 'is-unknown' : stock > 0 ? 'is-in-stock' : 'is-out-of-stock';
}

function createId(): string {
  return typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : 'display-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 8);
}

function describeSession(state: DisplayWorkingState): string {
  return 'Phiên Display · ' + new Date(state.createdAt).toLocaleDateString('vi-VN');
}

function describeUpdatedAt(value: string): string {
  return new Date(value).toLocaleString('vi-VN', { dateStyle: 'short', timeStyle: 'short' });
}

export function DisplayHamperWorkspace({ onBack }: Props) {
  const journeyController = useJourneyController();
  const journeyPageIdentity = useJourneyPageIdentity();
  const { prefersReducedMotion } = useMotionState();
  const [products, setProducts] = useState<DisplayProduct[]>([]);
  const [catalogMeta, setCatalogMeta] = useState<{ releaseId: string; snapshotDate: string } | null>(null);
  const [catalogState, setCatalogState] = useState<'loading' | 'ready' | 'unavailable' | 'error'>('loading');
  const [catalogError, setCatalogError] = useState('');
  const [query, setQuery] = useState('');
  const deferredQuery = useDeferredValue(query);
  const [detail, setDetail] = useState<DisplayProduct | null>(null);
  const [detailQuantity, setDetailQuantity] = useState(1);
  const [addAccepted, setAddAccepted] = useState(false);
  const [lines, setLines] = useState<DisplayWorkingLine[]>([]);
  const [basketExpanded, setBasketExpanded] = useState(false);
  const [scopeId, setScopeId] = useState<string | null>(null);
  const [savedSessions, setSavedSessions] = useState<DisplayWorkingSession[]>([]);
  const [interruptedWorking, setInterruptedWorking] = useState<DisplayWorkingState | null>(null);
  const [sessionSwitcherOpen, setSessionSwitcherOpen] = useState(false);
  const [workingStateReady, setWorkingStateReady] = useState(false);
  const [workingStateError, setWorkingStateError] = useState('');
  const [savingWorkingState, setSavingWorkingState] = useState(false);
  const [exitPrompt, setExitPrompt] = useState(false);
  const [exitPromptMode, setExitPromptMode] = useState<ExitPromptMode>('exit');
  const [reviewOpen, setReviewOpen] = useState(false);
  const [scannerOpen, setScannerOpen] = useState(false);
  const [scannerNotice, setScannerNotice] = useState('');
  const [cameraLeaseRequest, setCameraLeaseRequest] = useState<CameraLeaseRequest | null>(null);
  const platform = useRetailPlatform();
  const pendingBarcodeRef = useRef('');
  const persistWorkingRef = useRef(true);
  const persistedFingerprintRef = useRef<string | null>(null);
  const sessionIdRef = useRef<string | null>(null);
  const createdAtRef = useRef<string | null>(null);
  const restoreBasketExpandedRef = useRef(false);
  const detailBackdropRef = useRef<HTMLDivElement | null>(null);
  const detailDialogRef = useRef<HTMLElement | null>(null);
  const sessionSwitcherRef = useRef<HTMLElement | null>(null);
  const detailClosingRef = useRef(false);
  const overlayClosingRef = useRef(new Set<string>());
  const activeModalRef = useRef<string | null>(null);
  const modalFocusInitializedRef = useRef(new Set<string>());
  const modalReturnFocusRef = useRef(new Map<string, HTMLElement | null>());
  const addButtonRef = useRef<HTMLButtonElement | null>(null);
  const resultsRef = useRef<HTMLDivElement | null>(null);
  const resultMotionRef = useRef(new Map<string, { price: string; stock: string; note: string }>());
  const detailMotionRef = useRef<{ rowId: string; fingerprint: string; price: string; stock: string; note: string } | null>(null);
  const guardStateRef = useRef({
    lines: [] as DisplayWorkingLine[],
    scopeId: null as string | null,
    sessionId: null as string | null,
    createdAt: null as string | null,
    catalogMeta: null as { releaseId: string; snapshotDate: string } | null,
    scannerOpen: false,
    detailOpen: false,
    reviewOpen: false,
    exitPrompt: false,
    sessionSwitcherOpen: false,
    workingStateReady: false,
    workingStateError: '',
    saving: false,
    persistedFingerprint: null as string | null,
  });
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

  const refreshWorkingSessions = useCallback(async () => {
    if (!scopeId) {
      setSavedSessions([]);
      setInterruptedWorking(null);
      return;
    }
    const [saved, interrupted] = await Promise.all([
      listDisplayWorkingSessions(scopeId),
      readDisplayActiveWorkingState(scopeId),
    ]);
    setSavedSessions(saved);
    setInterruptedWorking(interrupted && interrupted.lines.length > 0 ? interrupted : null);
  }, [scopeId]);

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
      if (!userId) {
        setWorkingStateReady(true);
        return;
      }
      try {
        const [saved, interrupted] = await Promise.all([
          listDisplayWorkingSessions(userId),
          readDisplayActiveWorkingState(userId),
        ]);
        if (cancelled) return;
        setSavedSessions(saved);
        setInterruptedWorking(interrupted && interrupted.lines.length > 0 ? interrupted : null);
      } catch (error) {
        if (cancelled) return;
        setWorkingStateError(error instanceof Error ? error.message : 'Không thể đọc Working Session cục bộ.');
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

  useEffect(() => {
    const root = resultsRef.current;
    if (!root) {
      resultMotionRef.current = new Map();
      return;
    }
    const previous = resultMotionRef.current;
    const next = new Map<string, { price: string; stock: string; note: string }>();
    const rows = Array.from(root.querySelectorAll<HTMLElement>('[data-display-result-id]'));
    rows.forEach((row) => {
      const id = row.dataset.displayResultId ?? '';
      const current = {
        price: row.dataset.displayPrice ?? 'unresolved',
        stock: row.dataset.displayStock ?? 'unknown',
        note: row.dataset.displayPromotionNote ?? '',
      };
      const before = previous.get(id);
      if (!prefersReducedMotion && before) {
        if (before.price !== current.price) {
          row.querySelector<HTMLElement>('[data-display-price-value]')?.animate(
            [{ opacity: .55, transform: 'translateY(3px) scale(.98)' }, { opacity: 1, transform: 'translateY(0) scale(1)' }],
            { duration: 280, easing: 'cubic-bezier(.2,.8,.2,1)' },
          );
        }
        if (before.stock !== current.stock) {
          row.querySelector<HTMLElement>('[data-display-stock-value]')?.animate(
            [{ opacity: .45, transform: 'scale(.96)' }, { opacity: 1, transform: 'scale(1)' }],
            { duration: 260, easing: 'cubic-bezier(.2,.85,.25,1.1)' },
          );
        }
        if (before.note !== current.note) {
          row.querySelector<HTMLElement>('[data-display-promotion-note-value]')?.animate(
            [{ opacity: .45, transform: 'translateY(3px)' }, { opacity: 1, transform: 'translateY(0)' }],
            { duration: 280, easing: 'cubic-bezier(.2,.8,.2,1)' },
          );
        }
      } else if (!prefersReducedMotion && !before) {
        row.animate(
          [{ opacity: 0, transform: 'translate3d(0,10px,0) scale(.99)' }, { opacity: 1, transform: 'translate3d(0,0,0) scale(1)' }],
          { duration: 260, easing: 'cubic-bezier(.2,.8,.2,1)' },
        );
      }
      next.set(id, current);
    });
    resultMotionRef.current = next;
  }, [results, prefersReducedMotion]);

  useEffect(() => {
    if (!detail) {
      detailMotionRef.current = null;
      return;
    }
    const current = {
      rowId: detail.rowId,
      fingerprint: detail.fingerprint,
      price: String(detail.displayPrice.effectiveUnitPrice ?? 'unresolved') + ':' + String(detail.displayPrice.presentation),
      stock: String(detail.stock ?? 'unknown'),
      note: detail.displayPrice.promotionNote ?? '',
    };
    const previous = detailMotionRef.current;
    if (previous && previous.rowId === current.rowId && previous.fingerprint !== current.fingerprint && !prefersReducedMotion) {
      if (previous.price !== current.price) {
        detailDialogRef.current?.querySelector<HTMLElement>('.display-hamper__detail-price')?.animate(
          [{ opacity: .55, transform: 'translateY(4px)' }, { opacity: 1, transform: 'translateY(0)' }],
          { duration: 320, easing: 'cubic-bezier(.2,.8,.2,1)' },
        );
      }
      if (previous.stock !== current.stock) {
        detailDialogRef.current?.querySelector<HTMLElement>('.display-hamper__detail-stock')?.animate(
          [{ opacity: .5, transform: 'scale(.97)' }, { opacity: 1, transform: 'scale(1)' }],
          { duration: 280, easing: 'cubic-bezier(.2,.85,.25,1.1)' },
        );
      }
      if (previous.note !== current.note) {
        detailDialogRef.current?.querySelector<HTMLElement>('.display-hamper__promotion-note')?.animate(
          [{ opacity: .45, transform: 'translateY(3px)' }, { opacity: 1, transform: 'translateY(0)' }],
          { duration: 280, easing: 'cubic-bezier(.2,.8,.2,1)' },
        );
      }
    }
    detailMotionRef.current = current;
  }, [detail, prefersReducedMotion]);
  const { itemCount, total, unresolvedCount } = useMemo(() => calculateDisplayComposition(lines), [lines]);
  const issueCount = useMemo(() => lines.filter((line) => line.appliedUnitPrice === null
    || line.sourceMissing || line.collectionState === 'needs-resolution').length, [lines]);
  const detailUnavailable = Boolean(detail && !productById.has(detail.rowId));
  const activeModal = exitPrompt ? 'exit'
    : sessionSwitcherOpen ? 'sessions'
      : reviewOpen ? 'review'
        : detail ? 'detail' : null;
  activeModalRef.current = activeModal;

  const captureModalReturnFocus = (modal: string) => {
    const activeElement = document.activeElement;
    if (activeElement instanceof HTMLElement) modalReturnFocusRef.current.set(modal, activeElement);
  };

  useLayoutEffect(() => {
    if (detailDialogRef.current) detailDialogRef.current.inert = reviewOpen;
  }, [detail, reviewOpen]);

  useLayoutEffect(() => {
    if (sessionSwitcherRef.current) sessionSwitcherRef.current.inert = exitPrompt;
  }, [sessionSwitcherOpen, exitPrompt]);

  const closeProductDetail = async (restoreBasket = true) => {
    if (!detail || detailClosingRef.current) return;
    detailClosingRef.current = true;
    if (!prefersReducedMotion) {
      const backdrop = detailBackdropRef.current;
      const dialog = detailDialogRef.current;
      if (backdrop && dialog) {
        backdrop.getAnimations().forEach((animation) => animation.cancel());
        const backdropExit = backdrop.animate(
          [{ opacity: 1 }, { opacity: 0 }],
          { duration: 180, easing: 'cubic-bezier(.4,0,.7,.2)', fill: 'forwards' },
        );
        const dialogExit = dialog.animate(
          [{ opacity: 1, transform: 'translateY(0) scale(1)' }, { opacity: 0, transform: 'translateY(14px) scale(.99)' }],
          { duration: 210, easing: 'cubic-bezier(.4,0,.7,.2)', fill: 'forwards' },
        );
        await Promise.all([backdropExit.finished.catch(() => undefined), dialogExit.finished.catch(() => undefined)]);
      }
    }
    setDetail(null);
    setBasketExpanded(restoreBasket && lines.length > 0 ? restoreBasketExpandedRef.current : false);
    restoreBasketExpandedRef.current = false;
    detailClosingRef.current = false;
  };

  const closeDisplayOverlay = async (key: string, selector: string, onClose: () => void) => {
    if (overlayClosingRef.current.has(key)) return;
    overlayClosingRef.current.add(key);
    const surface = document.querySelector<HTMLElement>(selector);
    const backdrop = surface?.parentElement;
    if (!prefersReducedMotion && surface && backdrop) {
      surface.getAnimations().forEach((animation) => animation.cancel());
      backdrop.getAnimations().forEach((animation) => animation.cancel());
      const surfaceExit = surface.animate(
        [{ opacity: 1, transform: 'translateY(0) scale(1)' }, { opacity: 0, transform: 'translateY(12px) scale(.99)' }],
        { duration: 190, easing: 'cubic-bezier(.4,0,.7,.2)', fill: 'forwards' },
      );
      const backdropExit = backdrop.animate(
        [{ opacity: 1 }, { opacity: 0 }],
        { duration: 170, easing: 'cubic-bezier(.4,0,.7,.2)', fill: 'forwards' },
      );
      await Promise.all([surfaceExit.finished.catch(() => undefined), backdropExit.finished.catch(() => undefined)]);
    }
    onClose();
    overlayClosingRef.current.delete(key);
  };

  const closeSessionSwitcher = () => closeDisplayOverlay('sessions', '.display-hamper__session-switcher', () => setSessionSwitcherOpen(false));
  const closeReview = () => closeDisplayOverlay('review', '.display-hamper__review', () => setReviewOpen(false));
  const closeExitPrompt = () => closeDisplayOverlay('exit', '.display-hamper__exit-dialog', () => setExitPrompt(false));

  const openProductDetail = (product: DisplayProduct) => {
    restoreBasketExpandedRef.current = basketExpanded;
    if (basketExpanded) setBasketExpanded(false);
    setDetail(product);
    setDetailQuantity(1);
    setAddAccepted(false);
  };

  useEffect(() => {
    if (!activeModal) return;
    const selector = activeModal === 'exit' ? '.display-hamper__exit-dialog'
      : activeModal === 'sessions' ? '.display-hamper__session-switcher'
        : activeModal === 'review' ? '.display-hamper__review'
          : '.display-hamper__detail-dialog';
    const dialog = document.querySelector<HTMLElement>(selector);
    if (!dialog) return;
    const previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const focusable = () => Array.from(dialog.querySelectorAll<HTMLElement>(
      'button:not([disabled]), input:not([disabled]), textarea:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])',
    )).filter((node) => !node.closest('[hidden], [aria-hidden="true"]') && node.getClientRects().length > 0);
    const nodes = focusable();
    const initialFocus = dialog.querySelector<HTMLElement>('[data-dialog-initial-focus]') ?? nodes[0];
    if (!modalFocusInitializedRef.current.has(activeModal)) {
      if (!modalReturnFocusRef.current.has(activeModal)) {
        modalReturnFocusRef.current.set(activeModal, document.activeElement instanceof HTMLElement ? document.activeElement : null);
      }
      initialFocus?.focus();
      modalFocusInitializedRef.current.add(activeModal);
    }
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
        if (activeModal === 'exit') void closeExitPrompt();
        else if (activeModal === 'sessions') void closeSessionSwitcher();
        else if (activeModal === 'review') void closeReview();
        else if (activeModal === 'detail') void closeProductDetail(true);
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
      const nextModal = activeModalRef.current;
      const openingNestedModal = (activeModal === 'detail' && nextModal === 'review')
        || (activeModal === 'sessions' && nextModal === 'exit');
      const returningToParentModal = (activeModal === 'review' && nextModal === 'detail')
        || (activeModal === 'exit' && nextModal === 'sessions');
      if (openingNestedModal) return;
      if (returningToParentModal) {
        const returnFocus = modalReturnFocusRef.current.get(activeModal) ?? previousFocus;
        if (returnFocus?.isConnected) returnFocus.focus();
        modalFocusInitializedRef.current.delete(activeModal);
        modalReturnFocusRef.current.delete(activeModal);
        return;
      }
      if (nextModal === null) {
        const returnFocus = modalReturnFocusRef.current.get(activeModal);
        if (returnFocus?.isConnected) returnFocus.focus();
        modalFocusInitializedRef.current.delete(activeModal);
        modalReturnFocusRef.current.delete(activeModal);
        return;
      }
      if (previousFocus?.isConnected) previousFocus.focus();
    };
  }, [activeModal]);

  guardStateRef.current = {
    lines,
    scopeId,
    sessionId: sessionIdRef.current,
    createdAt: createdAtRef.current,
    catalogMeta,
    scannerOpen,
    detailOpen: Boolean(detail),
    reviewOpen,
    exitPrompt,
    sessionSwitcherOpen,
    workingStateReady,
    workingStateError,
    saving: savingWorkingState,
    persistedFingerprint: persistedFingerprintRef.current,
  };
  useBodyScrollLock(Boolean(detail || reviewOpen || exitPrompt || sessionSwitcherOpen || scannerOpen));

  const persistCurrentWorkingState = useCallback(async (): Promise<boolean> => {
    const state = guardStateRef.current;
    if (!state.scopeId || !state.catalogMeta || !state.sessionId || !state.createdAt || state.lines.length === 0) return false;
    guardStateRef.current.saving = true;
    setSavingWorkingState(true);
    notifyPwaUpdateSafetyChanged();
    try {
      const checkpoint: DisplayWorkingState = {
        userId: state.scopeId,
        sessionId: state.sessionId,
        createdAt: state.createdAt,
        updatedAt: new Date().toISOString(),
        sourceReleaseId: state.catalogMeta.releaseId,
        sourceSnapshotDate: state.catalogMeta.snapshotDate,
        lines: state.lines,
      };
      await saveDisplayActiveWorkingState(checkpoint);
      persistedFingerprintRef.current = JSON.stringify({ sessionId: state.sessionId, lines: state.lines });
      guardStateRef.current.persistedFingerprint = persistedFingerprintRef.current;
      guardStateRef.current.workingStateError = '';
      setWorkingStateError('');
      return true;
    } catch (error) {
      console.warn('[Display Hamper] Could not persist local Working State.', error);
      guardStateRef.current.workingStateError = 'Không thể lưu Working Session trên thiết bị. Hãy thử lại trước khi rời không gian.';
      setWorkingStateError(guardStateRef.current.workingStateError);
      return false;
    } finally {
      guardStateRef.current.saving = false;
      setSavingWorkingState(false);
      notifyPwaUpdateSafetyChanged();
    }
  }, []);

  useEffect(() => {
    if (!workingStateReady || !scopeId || !catalogMeta || !sessionIdRef.current
      || lines.length === 0 || !persistWorkingRef.current) return;
    const sessionId = sessionIdRef.current;
    const timeout = window.setTimeout(() => {
      if (!persistWorkingRef.current || sessionId !== sessionIdRef.current) return;
      void persistCurrentWorkingState();
    }, 180);
    return () => window.clearTimeout(timeout);
  }, [scopeId, catalogMeta, lines, workingStateReady, persistCurrentWorkingState]);

  const retainActiveWorkingSession = useCallback(async (): Promise<boolean> => {
    const state = guardStateRef.current;
    if (!state.scopeId || !state.catalogMeta || !state.sessionId || !state.createdAt || state.lines.length === 0) {
      setWorkingStateError('Không có Working Session hợp lệ để giữ lại.');
      return false;
    }
    const persisted = await persistCurrentWorkingState();
    if (!persisted) return false;
    try {
      const snapshot: DisplayWorkingState = {
        userId: state.scopeId,
        sessionId: state.sessionId,
        createdAt: state.createdAt,
        updatedAt: new Date().toISOString(),
        sourceReleaseId: state.catalogMeta.releaseId,
        sourceSnapshotDate: state.catalogMeta.snapshotDate,
        lines: state.lines,
      };
      const saved = await saveDisplayWorkingSession(snapshot);
      const verified = await readDisplayWorkingSession(snapshot.userId, snapshot.sessionId);
      if (!verified || verified.sessionId !== snapshot.sessionId
        || JSON.stringify(verified.lines) !== JSON.stringify(snapshot.lines)
        || saved.sessionId !== snapshot.sessionId) {
        throw new Error('Bản ghi giữ lại không khớp sau khi đọc xác minh.');
      }
      await clearDisplayActiveWorkingState(snapshot.userId, snapshot.sessionId);
      persistWorkingRef.current = false;
      sessionIdRef.current = null;
      createdAtRef.current = null;
      persistedFingerprintRef.current = null;
      setLines([]);
      setBasketExpanded(false);
      setInterruptedWorking(null);
      setWorkingStateError('');
      await refreshWorkingSessions();
      return true;
    } catch (error) {
      setWorkingStateError(error instanceof Error
        ? 'Không thể xác minh phiên đã giữ lại: ' + error.message
        : 'Không thể xác minh phiên đã giữ lại. Phiên hiện tại vẫn được giữ trên thiết bị.');
      return false;
    }
  }, [persistCurrentWorkingState, refreshWorkingSessions]);

  const discardActiveWorkingSession = useCallback(async (): Promise<boolean> => {
    const state = guardStateRef.current;
    persistWorkingRef.current = false;
    try {
      if (state.scopeId && state.sessionId) {
        await clearDisplayActiveWorkingState(state.scopeId, state.sessionId);
      }
      sessionIdRef.current = null;
      createdAtRef.current = null;
      persistedFingerprintRef.current = null;
      setLines([]);
      setBasketExpanded(false);
      setWorkingStateError('');
      setInterruptedWorking((current) => current?.sessionId === state.sessionId ? null : current);
      return true;
    } catch (error) {
      persistWorkingRef.current = true;
      setWorkingStateError(error instanceof Error
        ? 'Không thể bỏ phiên đang làm: ' + error.message
        : 'Không thể xóa checkpoint cục bộ. Chưa rời Display để tránh phiên cũ xuất hiện lại.');
      return false;
    }
  }, []);

  const openSessionSwitcher = async () => {
    if (lines.length > 0 && sessionIdRef.current) {
      setExitPromptMode('switch');
      setExitPrompt(true);
      return;
    }
    try {
      await refreshWorkingSessions();
      setSessionSwitcherOpen(true);
    } catch (error) {
      setWorkingStateError(error instanceof Error ? error.message : 'Không thể đọc danh sách phiên.');
    }
  };

  const resumeSavedSession = (session: SessionCandidate) => {
    if (lines.length > 0 && sessionIdRef.current) {
      setExitPromptMode('switch');
      captureModalReturnFocus('exit');
      setExitPrompt(true);
      return;
    }
    sessionIdRef.current = session.sessionId;
    createdAtRef.current = session.createdAt;
    persistedFingerprintRef.current = null;
    persistWorkingRef.current = true;
    setWorkingStateError('');
    setLines(session.lines.map((line) => reconcileWorkingLine(line, productById.get(line.rowId))));
    setBasketExpanded(false);
    setInterruptedWorking((current) => current?.sessionId === session.sessionId ? null : current);
    void closeSessionSwitcher();
  };

  const deleteSavedSession = async (sessionId: string) => {
    if (!scopeId || !window.confirm('Xóa phiên đã giữ này khỏi thiết bị? Thao tác không thể hoàn tác.')) return;
    try {
      await deleteDisplayWorkingSession(scopeId, sessionId);
      await refreshWorkingSessions();
    } catch (error) {
      setWorkingStateError(error instanceof Error ? error.message : 'Không thể xóa phiên đã giữ.');
    }
  };

  const deleteAllSavedSessions = async () => {
    if (!scopeId || savedSessions.length === 0 || !window.confirm('Xóa toàn bộ ' + savedSessions.length + ' phiên đã giữ? Phiên đang hoạt động và phiên gián đoạn không bị xóa.')) return;
    try {
      await deleteAllDisplayWorkingSessions(scopeId);
      await refreshWorkingSessions();
    } catch (error) {
      await refreshWorkingSessions();
      setWorkingStateError(error instanceof Error ? error.message : 'Không thể xóa toàn bộ phiên đã giữ.');
    }
  };

  const discardInterruptedWorking = async () => {
    if (!scopeId || !interruptedWorking) return;
    try {
      await clearDisplayActiveWorkingState(scopeId, interruptedWorking.sessionId);
      setInterruptedWorking(null);
      await refreshWorkingSessions();
    } catch (error) {
      setWorkingStateError(error instanceof Error ? error.message : 'Không thể bỏ phiên gián đoạn.');
    }
  };

  const exitGuard = useMemo<JourneyExitGuard>(() => ({
    evaluate: () => {
      const state = guardStateRef.current;
      if (!state.workingStateReady) {
        return { status: 'block', reason: 'Display đang xác định Working Session của tài khoản.', resolution: 'stay' };
      }
      if (state.scannerOpen) {
        return { status: 'block', reason: 'Máy quét Display đang hoạt động. Hãy đóng camera trước khi rời trang.', resolution: 'stay' };
      }
      if (state.detailOpen || state.reviewOpen || state.exitPrompt || state.sessionSwitcherOpen) {
        return { status: 'block', reason: 'Display đang có một quyết định hoặc lớp tương tác cần hoàn tất.', resolution: 'stay' };
      }
      if (state.lines.length === 0) return { status: 'allow' };
      if (!state.scopeId || !state.catalogMeta || !state.sessionId || state.workingStateError) {
        return { status: 'block', reason: 'Working Session chưa có nơi lưu cục bộ hợp lệ. Hãy ở lại Display để xử lý an toàn.', resolution: 'stay' };
      }
      if (state.saving || state.persistedFingerprint !== JSON.stringify({ sessionId: state.sessionId, lines: state.lines })) {
        return { status: 'block', reason: 'Display đang lưu Working Session trước khi rời trang.', resolution: 'wait' };
      }
      return {
        status: 'confirm',
        title: 'Giữ phiên làm việc trước khi rời Display?',
        message: 'Xác nhận sẽ đưa phiên hiện tại vào danh sách phiên được giữ lại. Thao tác này không tạo Hamper record và không xác nhận đã commit / gom hàng.',
        confirmLabel: 'Giữ phiên và rời đi',
        cancelLabel: 'Tiếp tục làm',
      };
    },
    waitForSafeExit: async () => {
      const retained = await retainActiveWorkingSession();
      if (!retained) throw new Error('Không thể giữ Working Session an toàn.');
    },
  }), [retainActiveWorkingSession]);

  useLayoutEffect(
    () => journeyController.registerExitGuard('hamper-display', exitGuard, journeyPageIdentity),
    [journeyController, exitGuard, journeyPageIdentity],
  );

  useLayoutEffect(() => registerPwaUpdateBlocker('hamper-display', () => {
    const state = guardStateRef.current;
    if (!state.workingStateReady) return 'Display đang xác định Working Session.';
    if (state.scannerOpen) return 'Máy quét Display đang hoạt động.';
    if (state.detailOpen || state.reviewOpen || state.exitPrompt || state.sessionSwitcherOpen) return 'Display đang có lớp tương tác hoặc quyết định chưa hoàn tất.';
    if (state.lines.length > 0 && (!state.scopeId || !state.catalogMeta || !state.sessionId
      || state.saving || state.workingStateError
      || state.persistedFingerprint !== JSON.stringify({ sessionId: state.sessionId, lines: state.lines }))) {
      return 'Working Session của Hamper trưng bày chưa được lưu an toàn trên thiết bị.';
    }
    return null;
  }), []);

  useEffect(() => {
    notifyPwaUpdateSafetyChanged();
  }, [lines, scannerOpen, detail, reviewOpen, exitPrompt, sessionSwitcherOpen, workingStateReady, workingStateError, savingWorkingState]);

  useEffect(() => {
    if (lines.length !== 0 || !scopeId || !sessionIdRef.current || !workingStateReady) return;
    const emptySessionId = sessionIdRef.current;
    persistWorkingRef.current = false;
    sessionIdRef.current = null;
    createdAtRef.current = null;
    persistedFingerprintRef.current = null;
    setBasketExpanded(false);
    void clearDisplayActiveWorkingState(scopeId, emptySessionId).then(() => {
      setInterruptedWorking((current) => current?.sessionId === emptySessionId ? null : current);
    }).catch((error) => {
      setWorkingStateError(error instanceof Error ? error.message : 'Không thể dọn phiên rỗng khỏi thiết bị.');
    });
  }, [lines.length, scopeId, workingStateReady]);

  const openProductDetailFromResult = (product: DisplayProduct) => openProductDetail(product);

  const addToHamper = async () => {
    if (!detail) return;
    const product = productById.get(detail.rowId);
    if (!product || product.identityAmbiguous || (product.stock !== null && product.stock <= 0)) return;
    if (!sessionIdRef.current) {
      sessionIdRef.current = createId();
      createdAtRef.current = new Date().toISOString();
    }
    persistWorkingRef.current = true;
    persistedFingerprintRef.current = null;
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
        promotionNote: product.displayPrice.promotionNote,
        pricePresentation: product.displayPrice.presentation,
        sourceFingerprint: product.sourceFingerprint,
        stockAtSelection: product.stock,
        collectionState: 'not-collected',
        sourceMissing: false,
      };
      return [...current, line];
    });
    restoreBasketExpandedRef.current = false;
    setBasketExpanded(false);
    setAddAccepted(true);
    const button = addButtonRef.current;
    if (button && !prefersReducedMotion) {
      const accepted = button.animate(
        [{ transform: 'scale(1)', backgroundColor: '#762f37' }, { transform: 'scale(.97)', backgroundColor: '#52765b' }, { transform: 'scale(1)', backgroundColor: '#52765b' }],
        { duration: 220, easing: 'cubic-bezier(.2,.85,.25,1.1)', fill: 'forwards' },
      );
      await accepted.finished.catch(() => undefined);
    }
    await closeProductDetail(false);
    setAddAccepted(false);
  };

  const handleBasketExpandedChange = (nextExpanded: boolean) => {
    setBasketExpanded(nextExpanded);
    if (detail) restoreBasketExpandedRef.current = nextExpanded;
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
    if (lines.length > 0) {
      setExitPromptMode('exit');
      setExitPrompt(true);
    } else onBack();
  };

  const resolveExitPrompt = async (choice: 'keep' | 'discard' | 'stay') => {
    if (choice === 'stay') {
      await closeExitPrompt();
      return;
    }
    const mode = exitPromptMode;
    const success = choice === 'keep'
      ? await retainActiveWorkingSession()
      : await discardActiveWorkingSession();
    if (!success) return;
    await closeExitPrompt();
    if (mode === 'exit') {
      onBack();
      return;
    }
    try {
      await refreshWorkingSessions();
      setSessionSwitcherOpen(true);
    } catch (error) {
      setWorkingStateError(error instanceof Error ? error.message : 'Không thể đọc danh sách phiên.');
    }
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
        setScannerNotice('Barcode khớp nhiều dòng hàng. Chọn đúng sản phẩm trong kết quả; hệ thống không tự chọn dòng đầu tiên.');
      } else setScannerNotice('Barcode vừa quét chưa có trong Seasonal Derived Cache.');
    }
  };

  const basketElement = lines.length > 0 ? (
    <DisplayHamperBasket
      lines={lines}
      itemCount={itemCount}
      total={total}
      unresolvedCount={unresolvedCount}
      issueCount={issueCount}
      expanded={basketExpanded}
      detailOpen={Boolean(detail)}
      scannerOpen={scannerOpen}
      prefersReducedMotion={prefersReducedMotion}
      onExpandedChange={handleBasketExpandedChange}
      onQuantityChange={changeQuantity}
      onRemove={removeLine}
      onResolveCollection={resolveCollection}
      onReview={() => { captureModalReturnFocus('review'); setReviewOpen(true); }}
    />
  ) : null;

  return (
    <div className="display-hamper" aria-busy={!workingStateReady || savingWorkingState}>
      <header className="display-hamper__top" data-display-reveal="header">
        <button type="button" className="display-hamper__back" onClick={requestBack}><ArrowLeft size={16} /> Về Hamper Kit</button>
        <div className="display-hamper__identity"><span>DISPLAY ATELIER</span><strong>Hamper trưng bày</strong></div>
        <span className="display-hamper__session-state"><i /> {lines.length > 0 ? 'WORKING · CHƯA COMMIT' : 'WORKSPACE · EMPTY'}</span>
      </header>

      <section className="display-hamper__intro" data-display-reveal="title">
        <div><span className="display-hamper__eyebrow">TẾT COLLECTION / PRODUCT COMPOSITION</span><h1>Chọn sản phẩm</h1><p>Tìm theo tên, barcode, Goldcode hoặc thông tin nhận diện có trong nguồn Seasonal.</p></div>
        <button type="button" className="display-hamper__seal" data-display-reveal="ornament" onClick={() => void openSessionSwitcher()} aria-label="Mở các phiên làm việc" aria-haspopup="dialog" aria-expanded={sessionSwitcherOpen}>
          <span>GIFT</span><strong>贈</strong><small>WITH CARE</small>
          {savedSessions.length + (interruptedWorking ? 1 : 0) > 0 && <sup>{savedSessions.length + (interruptedWorking ? 1 : 0)}</sup>}
        </button>
      </section>

      {!workingStateReady && <div className="display-hamper__state" role="status"><strong>Đang kiểm tra phiên làm việc</strong><span>Danh mục và trạng thái cục bộ được đọc trong nền.</span></div>}
      <div className="display-hamper__toolbar" data-display-reveal="toolbar">
        <label className="display-hamper__search"><Search size={18} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Tên sản phẩm, barcode, Goldcode, thông tin…" aria-label="Tìm sản phẩm" /><kbd>⌕</kbd></label>
        {scannerAvailable && <button type="button" className="display-hamper__scan" onClick={openScanner}><Barcode size={17} /> Quét barcode</button>}
      </div>

      {scannerNotice && <p className="display-hamper__notice" role="status">{scannerNotice}</p>}
      {workingStateError && <p className="display-hamper__notice is-error" role="alert">{workingStateError}</p>}

      <div className={'display-hamper__body' + (lines.length > 0 ? ' has-basket' : '')}>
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
          {catalogState === 'ready' && results.length > 0 && <div ref={resultsRef} className="display-hamper__results" aria-live="polite">
            {results.map((product, index) => <button type="button" className="display-hamper__result" key={product.rowId}
              data-display-reveal="product" data-product-index={index} data-display-result-id={product.rowId}
              data-display-price={product.displayPrice.effectiveUnitPrice ?? 'unresolved'} data-display-stock={product.stock ?? 'unknown'} data-display-promotion-note={product.displayPrice.promotionNote ?? ''}
              onClick={() => openProductDetailFromResult(product)}>
              <span className="display-hamper__result-number">{String(index + 1).padStart(2, '0')}</span>
              <span className="display-hamper__result-copy"><strong>{product.name}</strong><small>{product.goldcode} {product.barcode ? '· ' + product.barcode : ''}</small><span>{product.source || 'Nguồn Seasonal'}{product.identityAmbiguous ? ' · Định danh trùng cần xác minh' : ''}</span></span>
              <span className="display-hamper__result-meta">
                <b data-display-price-value>{product.displayPrice.effectiveUnitPrice === null ? 'Chưa rõ giá' : money(product.displayPrice.effectiveUnitPrice)}</b>
                {product.displayPrice.presentation === 'discount' && product.displayPrice.discountPercentage !== null && product.displayPrice.regularUnitPrice !== null
                  && <small className="display-hamper__discount">-{product.displayPrice.discountPercentage}% · <s>{money(product.displayPrice.regularUnitPrice)}</s></small>}
                {product.displayPrice.promotionNote
                  && <small className="display-hamper__promotion-note-inline" data-display-promotion-note-value>{product.displayPrice.promotionNote}</small>}
                <small className={"display-hamper__stock-status " + stockTone(product.stock)} data-display-stock-value>{describeStock(product.stock)}</small>
              </span>
              <ChevronRight size={17} />
            </button>)}
          </div>}
        </section>

        {!detail && basketElement}
      </div>

      {sessionSwitcherOpen && <div className="display-hamper__sheet-backdrop display-hamper__session-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) void closeSessionSwitcher(); }}>
        <section ref={sessionSwitcherRef} className="display-hamper__session-switcher" role="dialog" aria-modal={!exitPrompt} aria-hidden={exitPrompt ? "true" : undefined} aria-labelledby="display-sessions-title">
          <button type="button" className="display-hamper__sheet-close" onClick={() => void closeSessionSwitcher()} aria-label="Đóng danh sách phiên"><X size={18} /></button>
          <span>LOCAL WORKING SESSIONS</span>
          <h2 id="display-sessions-title">Phiên làm việc</h2>
          <p>Workspace mới luôn bắt đầu rỗng. Chỉ mở lại một phiên khi bạn chủ động chọn đúng phiên cần tiếp tục.</p>

          {interruptedWorking && (
            <section className="display-hamper__session-group">
              <div className="display-hamper__session-group-heading"><strong>Phiên gián đoạn</strong><small>Chưa được xác nhận giữ lại trước khi rời lần trước</small></div>
              <button type="button" className="display-hamper__session-row is-interrupted" onClick={() => resumeSavedSession(interruptedWorking)}>
                <span><b>{describeSession(interruptedWorking)}</b><small>{interruptedWorking.lines.length} mặt hàng · {interruptedWorking.lines.reduce((sum, line) => sum + line.quantity, 0)} đơn vị · cập nhật {describeUpdatedAt(interruptedWorking.updatedAt)}</small></span>
                <strong>Tiếp tục phiên này</strong>
              </button>
              <button type="button" className="display-hamper__session-discard" onClick={() => void discardInterruptedWorking()}>Bỏ phần thao tác gián đoạn</button>
              <p className="display-hamper__session-hint">Xử lý phiên gián đoạn trước khi mở một phiên đã giữ khác. Bản đã giữ trước đó, nếu có, vẫn được bảo toàn.</p>
            </section>
          )}

          <section className="display-hamper__session-group">
            <div className="display-hamper__session-group-heading"><strong>Đã giữ để tiếp tục</strong><small>{savedSessions.length} phiên</small></div>
            {savedSessions.length === 0 ? (
              <div className="display-hamper__sessions-empty">Chưa có phiên nào được giữ lại.</div>
            ) : (
              <div className="display-hamper__session-list">
                {savedSessions.map((session) => {
                  const summary = calculateDisplayComposition(session.lines);
                  return (
                    <div className="display-hamper__session-row-wrap" key={session.sessionId}>
                      <button type="button" className="display-hamper__session-row" disabled={Boolean(interruptedWorking)} onClick={() => resumeSavedSession(session)}>
                        <span><b>{describeSession(session)}</b><small>{session.lines.length} mặt hàng · {summary.itemCount} đơn vị · {summary.total === null ? 'Chưa đủ dữ liệu giá' : money(summary.total)}<br />Giữ lúc {describeUpdatedAt(session.retainedAt)}</small></span>
                        <strong>Mở phiên</strong>
                      </button>
                      <button type="button" className="display-hamper__session-delete" onClick={() => void deleteSavedSession(session.sessionId)} aria-label={'Xóa ' + describeSession(session)}><Trash2 size={15} /></button>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          <footer className="display-hamper__session-footer">
            <button type="button" className="display-hamper__secondary" onClick={() => void closeSessionSwitcher()}>Đóng</button>
            <button type="button" className="display-hamper__session-delete-all" disabled={savedSessions.length === 0} onClick={() => void deleteAllSavedSessions()}>Xóa tất cả phiên đã giữ</button>
            <button type="button" className="display-hamper__primary" disabled={Boolean(interruptedWorking)} onClick={() => void closeSessionSwitcher()}>Bắt đầu phiên mới</button>
          </footer>
        </section>
      </div>}

      {detail && <div ref={detailBackdropRef} className="display-hamper__sheet-backdrop display-hamper__detail-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) void closeProductDetail(true); }}>
        <section ref={detailDialogRef} className="display-hamper__detail-dialog" role="dialog" aria-modal={!reviewOpen} aria-hidden={reviewOpen ? "true" : undefined} aria-labelledby="display-detail-title">
          {basketElement}
          <div className="display-hamper__sheet">
          <div className="display-hamper__sheet-handle" />
          <button type="button" className="display-hamper__sheet-close" data-dialog-initial-focus onClick={() => void closeProductDetail(true)} aria-label="Đóng chi tiết"><X size={18} /></button>
          <span className="display-hamper__detail-kicker">PRODUCT DETAIL · {detail.source || 'SEASONAL'}</span>
          <h2 id="display-detail-title">{detail.name}</h2>
          <div className="display-hamper__detail-identifiers"><span>Goldcode <b>{detail.goldcode || '—'}</b></span><span>Barcode <b>{detail.barcode || '—'}</b></span></div>
          <div className="display-hamper__detail-price">
            <div>
              <span>{detail.displayPrice.presentation === 'discount' ? 'Giá chương trình' : detail.displayPrice.presentation === 'special' ? 'Giá thường' : 'Giá bán'}</span>
              <strong>{detail.displayPrice.effectiveUnitPrice === null ? 'Chưa xác định' : money(detail.displayPrice.effectiveUnitPrice)}</strong>
              {detail.displayPrice.presentation === 'discount' && detail.displayPrice.discountPercentage !== null && detail.displayPrice.regularUnitPrice !== null
                && <small className="display-hamper__discount-detail"><s>{money(detail.displayPrice.regularUnitPrice)}</s> · Giảm {detail.displayPrice.discountPercentage}%</small>}
            </div>
            <div className="display-hamper__detail-stock">
              <span>Tình trạng hàng</span>
              <strong className={stockTone(detail.stock)}>{describeStock(detail.stock)}</strong>
            </div>
          </div>
          {detail.displayPrice.promotionNote && <p className="display-hamper__promotion-note">{detail.displayPrice.promotionNote}</p>}
          {detail.displayPrice.raw && <details className="display-hamper__source-price"><summary>Thông tin giá nguồn</summary><p>{detail.displayPrice.raw}</p></details>}
          {detail.information && <section className="display-hamper__detail-information"><span>THÔNG TIN SẢN PHẨM</span><p>{detail.information}</p></section>}
          <div className="display-hamper__detail-source"><span>Cập nhật nguồn</span><b>{detail.sourceUpdatedAt || 'Không có thông tin'}</b><span>Định danh</span><b>{detail.identityAmbiguous ? 'Chưa đủ duy nhất · Không thể chọn' : detail.identityMode}</b></div>
          <div className="display-hamper__detail-add">
            <div className="display-hamper__quantity"><button type="button" onClick={() => setDetailQuantity((value) => Math.max(1, value - 1))} aria-label="Giảm số lượng"><Minus size={14} /></button><b>{detailQuantity}</b><button type="button" onClick={() => setDetailQuantity((value) => value + 1)} aria-label="Tăng số lượng"><Plus size={14} /></button></div>
            <div className="display-hamper__add-control">
              <button ref={addButtonRef} type="button" className={'display-hamper__add' + (addAccepted ? ' is-accepted' : '')} disabled={detailUnavailable || detail.identityAmbiguous || (detail.stock !== null && detail.stock <= 0)} onClick={() => void addToHamper()}><span className="display-hamper__add-icon">{addAccepted ? <Check size={16} /> : <Plus size={16} />}</span><span>Thêm vào Giỏ Hamper</span></button>
              {(detailUnavailable || detail.identityAmbiguous || detail.stock === null || detail.stock <= 0) && <div key={detailUnavailable ? 'missing' : detail.identityAmbiguous ? 'ambiguous' : detail.stock === null ? 'unknown-stock' : 'out-of-stock'} className={'display-hamper__add-state ' + (detailUnavailable || detail.identityAmbiguous || detail.stock === null ? 'is-warning' : 'is-unavailable')} role="status">
                <span aria-hidden="true">{detailUnavailable || detail.identityAmbiguous || detail.stock === null ? '!' : '○'}</span>
                <strong>{detailUnavailable ? 'Không còn trong snapshot' : detail.identityAmbiguous ? 'Cần xác minh định danh' : detail.stock === null ? 'Chưa có dữ liệu tồn' : 'Hết hàng'}</strong>
                <small>{detailUnavailable ? 'Đóng chi tiết và tìm lại sản phẩm từ nguồn hiện tại.' : detail.identityAmbiguous ? 'Không tự chọn hoặc gộp dòng hàng trùng định danh.' : detail.stock === null ? 'Tồn kho chưa xác định; hệ thống không tự suy diễn là còn hàng.' : 'Tồn snapshot bằng 0; không thể thêm mới.'}</small>
              </div>}
            </div>
          </div>
          </div>
        </section>
      </div>}

      {reviewOpen && <div className="display-hamper__sheet-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) void closeReview(); }}>
        <section className="display-hamper__review" role="dialog" aria-modal="true" aria-labelledby="display-review-title">
          <button type="button" className="display-hamper__sheet-close" onClick={() => void closeReview()} aria-label="Đóng rà soát"><X size={18} /></button>
          <span>WORKING SESSION · REVIEW</span><h2 id="display-review-title">Rà soát Giỏ Hamper</h2>
          <p>{itemCount} đơn vị · {lines.length} mặt hàng · {total === null ? 'Tổng chưa thể xác định' : money(total)}.</p>
          <p>{lines.filter((line) => line.collectionState === 'needs-resolution' || line.sourceMissing).length} dòng còn trạng thái nguồn / thu gom cần xử lý.</p>
          <div className="display-hamper__review-lines">{lines.map((line) => <div key={line.rowId}><span>{line.name} × {line.quantity}</span><b>{line.appliedUnitPrice === null ? 'Chưa rõ giá' : money(line.appliedUnitPrice * line.quantity)}</b></div>)}</div>
          <button type="button" className="display-hamper__secondary" onClick={() => void closeReview()}>Quay lại Giỏ Hamper</button>
          <button type="button" className="display-hamper__commit" disabled>Commit chưa khả dụng</button>
          <small>Không giả lập thành công: commit cần trusted site scope và quyền ghi được xác thực phía server.</small>
        </section>
      </div>}

      {exitPrompt && <div className="display-hamper__sheet-backdrop" role="presentation">
        <section className="display-hamper__exit-dialog" role="dialog" aria-modal="true" aria-labelledby="display-exit-title">
          <span>WORKING SESSION</span>
          <h2 id="display-exit-title">{exitPromptMode === 'exit' ? 'Rời không gian trưng bày?' : 'Đổi phiên làm việc?'}</h2>
          <p>{scopeId
            ? 'Phiên hiện tại có ' + lines.length + ' mặt hàng. Hãy quyết định giữ lại để tiếp tục sau, bỏ phần thao tác đang làm, hoặc ở lại.'
            : 'Tài khoản hiện tại chưa có định danh lưu cục bộ. Chỉ có thể bỏ phiên đang làm hoặc ở lại workspace.'}</p>
          {workingStateError && <p className="display-hamper__notice is-error" role="alert">{workingStateError}</p>}
          {scopeId && <button type="button" className="display-hamper__primary" onClick={() => void resolveExitPrompt('keep')}>
            {exitPromptMode === 'exit' ? 'Giữ phiên và rời đi' : 'Giữ phiên và xem phiên khác'}
          </button>}
          <button type="button" className="display-hamper__discard" onClick={() => void resolveExitPrompt('discard')}>
            {exitPromptMode === 'exit' ? 'Bỏ phiên đang làm và rời đi' : 'Bỏ phiên đang làm'}
          </button>
          <button type="button" className="display-hamper__secondary" onClick={() => void resolveExitPrompt('stay')}>Ở lại phiên hiện tại</button>
        </section>
      </div>}

      {scannerOpen && <DisplaySeasonalScanner cameraLeaseRequest={cameraLeaseRequest} onDetected={handleScannerDetected} onClose={closeScanner} />}
    </div>
  );
}
