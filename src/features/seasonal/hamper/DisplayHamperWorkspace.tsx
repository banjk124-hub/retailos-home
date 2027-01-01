import { useCallback, useDeferredValue, useEffect, useLayoutEffect, useMemo, useRef, useState, type SetStateAction } from 'react';
import {
  clearDisplayActiveWorkingState,
  deleteDisplayWorkingSession,
  deleteAllDisplayWorkingSessions,
  getDisplayCatalogSnapshot,
  getLatestDisplayProduct,
  reconcileDisplayCatalog,
  getDisplayWorkingScopeId,
  listDisplayWorkingSessions,
  readDisplayActiveWorkingState,
  readDisplayPendingCommitIntent,
  readDisplayPendingCommitIntentForUser,
  saveDisplayPendingCommitIntent,
  clearDisplayPendingCommitIntent,
  readDisplayWorkingSession,
  saveDisplayActiveWorkingState,
  saveDisplayWorkingSession,
  searchDisplayProducts,
  DISPLAY_CATALOG_UPDATED_EVENT,
  type DisplayCatalogMeta,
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
import { DisplayHamperBasket } from './DisplayHamperBasket';
import { DisplayHamperPresentationRoot } from './DisplayHamperPresentation';
import { reconcileWorkingLine, calculateDisplayComposition } from './displayWorkingState';
import { reviewDisplayContextWorkingState, createDisplayContextFromLines, flattenDisplayContextLines, addDisplayGiftSet, selectDisplayGiftSet, updateDisplayGiftSet, removeDisplayGiftSet } from './contextWorkingModel';
import type { DisplayContextWorkingState } from './contextWorkingModel';
import { claimDisplayTabWriterIdentity } from './displayTabWriterIdentity';
import { assessContextStock, type ContextStockSnapshot } from './contextStockReviewModel';
import { buildHamperCommitPayload } from './hamperCommitContract';
import { HamperCommitError, getHamperContext, resolveHamperCommit, saveHamperContext, type HamperCommitCommand, type HamperCommitReceipt } from './hamperCommitGateway';
import { getHamperCustomer } from './hamperCustomerGateway';
import type { HamperCustomerContextSummary, HamperReviewCustomerSelection } from './hamperCustomerGateway';
import { toDisplayContextEditState } from './hamperEditAdapter';
import { applyContextMergeConflictChoice, mergeCommittedContextThreeWay, type ContextMergeConflict } from './contextThreeWayMerge';
import type { HamperContextInvalidation } from './hamperRealtime';
import { useBodyScrollLock } from '../../../shared/hooks/useBodyScrollLock';
import { useMotionState } from '../../../shared/motion';
import { notifyPwaUpdateSafetyChanged, registerPwaUpdateBlocker } from '../../../shared/pwa/updateSafety';
import { useJourneyController, useJourneyPageIdentity } from '../../../platform/journey/JourneyControllerProvider';
import type { JourneyExitGuard } from '../../../platform/journey/journeyController';
import './display-hamper-workspace.css';
import './display-hamper-sessions.css';

type Props = {
  onBack: (committedContextId?: string) => void;
  initialEditContextId?: string | null;
  initialSupplementContextId?: string | null;
  contextInvalidations?: Record<string, HamperContextInvalidation>;
};
type FrozenHamperCommit = {
  payload: ReturnType<typeof buildHamperCommitPayload>;
  command: HamperCommitCommand;
  /** Customer ID is an opaque reference retained only in the account/session-scoped pending Save intent; no Customer PII is stored. */
  customerAction: 'none' | 'existing' | 'new';
};
type MergeReviewState = {
  context: DisplayContextWorkingState;
  conflicts: ContextMergeConflict[];
  remoteRevision: number;
  resolutions: Record<string, 'local' | 'remote'>;
};

function normalizeFrozenHamperCommit(value: unknown): FrozenHamperCommit | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  const record = value as Record<string, unknown>;
  if (record.payload && typeof record.payload === 'object' && !Array.isArray(record.payload)
    && record.command && typeof record.command === 'object' && !Array.isArray(record.command)) {
    const command = record.command as Record<string, unknown>;
    if ((command.operation === 'create'
        && command.contextId === null && command.expectedRevision === null)
      || ((command.operation === 'edit' || command.operation === 'supplement')
        && typeof command.contextId === 'string' && command.contextId.length > 0
        && typeof command.expectedRevision === 'number' && Number.isSafeInteger(command.expectedRevision)
        && command.expectedRevision > 0)) {
      const customerAction = record.customerAction === 'existing' || record.customerAction === 'new' ? record.customerAction : 'none';
      const payloadRecord = record.payload as Record<string, unknown>;
      const customerId = payloadRecord.customerId ?? null;
      if ((customerId !== null && typeof customerId !== 'string')
        || (customerAction === 'existing' && (typeof customerId !== 'string' || !customerId))
        || (customerAction !== 'existing' && customerId !== null)) return null;
      return {
        payload: { ...payloadRecord, customerId } as ReturnType<typeof buildHamperCommitPayload>,
        command: command as HamperCommitCommand,
        customerAction,
      };
    }
    return null;
  }

  // Compatibility with the earlier R5 create-only intent format. Reuse the
  // exact payload and request ID; never mint a new idempotency key on recovery.
  if (Array.isArray(record.giftSets) && record.stockEvidence
    && typeof record.stockEvidence === 'object' && 'requestedHamperQuantity' in record) {
    if (record.customerId !== undefined && record.customerId !== null) return null;
    return {
      payload: { ...record, customerId: null } as ReturnType<typeof buildHamperCommitPayload>,
      command: { operation: 'create', contextId: null, expectedRevision: null },
      customerAction: 'none',
    };
  }
  return null;
}
type ExitPromptMode = 'exit' | 'switch';
type SessionCandidate = DisplayWorkingState | DisplayWorkingSession;

function createId(): string {
  return typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : 'display-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 8);
}

export function DisplayHamperWorkspace({ onBack, initialEditContextId = null, initialSupplementContextId = null, contextInvalidations = {} }: Props) {
  const journeyController = useJourneyController();
  const journeyPageIdentity = useJourneyPageIdentity();
  const { prefersReducedMotion } = useMotionState();
  const [products, setProducts] = useState<DisplayProduct[]>([]);
  const [catalogMeta, setCatalogMeta] = useState<{ releaseId: string; snapshotDate: string } | null>(null);
  const [catalogSourceMeta, setCatalogSourceMeta] = useState<DisplayCatalogMeta | null>(null);
  const [catalogState, setCatalogState] = useState<'loading' | 'ready' | 'unavailable' | 'error'>('loading');
  const [catalogError, setCatalogError] = useState('');
  const [query, setQuery] = useState('');
  const deferredQuery = useDeferredValue(query);
  const [detail, setDetail] = useState<DisplayProduct | null>(null);
  const [detailQuantity, setDetailQuantity] = useState(1);
  const [addAccepted, setAddAccepted] = useState(false);
  const [workingContext, setWorkingContext] = useState<DisplayContextWorkingState | null>(null);
  const [basketExpanded, setBasketExpanded] = useState(false);
  const [scopeId, setScopeId] = useState<string | null>(null);
  const [savedSessions, setSavedSessions] = useState<DisplayWorkingSession[]>([]);
  const [interruptedWorking, setInterruptedWorking] = useState<DisplayWorkingState | null>(null);
  const [sessionSwitcherOpen, setSessionSwitcherOpen] = useState(false);
  const [workingStateReady, setWorkingStateReady] = useState(false);
  const [writerIdentityReady, setWriterIdentityReady] = useState(false);
  const [workingStateError, setWorkingStateError] = useState('');
  const [savingWorkingState, setSavingWorkingState] = useState(false);
  const [exitPrompt, setExitPrompt] = useState(false);
  const [exitPromptMode, setExitPromptMode] = useState<ExitPromptMode>('exit');
  const [reviewOpen, setReviewOpen] = useState(false);
  const [reviewCustomerSelection, setReviewCustomerSelection] = useState<HamperReviewCustomerSelection>({ kind: 'none' });
  const [reviewCustomerLocked, setReviewCustomerLocked] = useState(false);
  const [mergeReview, setMergeReview] = useState<MergeReviewState | null>(null);
  const [editLoading, setEditLoading] = useState(false);
  const [stockAcknowledgementKeys, setStockAcknowledgementKeys] = useState<string[]>([]);
  const [commitState, setCommitState] = useState<{
    status: 'idle' | 'saving' | 'resolving' | 'rejected' | 'unknown' | 'success' | 'conflict';
    message: string;
    receipt: HamperCommitReceipt | null;
  }>({ status: 'idle', message: '', receipt: null });
  const pendingCommitRef = useRef<{ requestId: string; payload: FrozenHamperCommit } | null>(null);
  const commitInFlightRef = useRef(false);
  const editLoadRef = useRef<string | null>(null);
  const editLoadInFlightRef = useRef<string | null>(null);
  const supplementLoadRef = useRef<string | null>(null);
  const supplementLoadInFlightRef = useRef<string | null>(null);
  const editReconcileRef = useRef(false);
  const lastRemoteRevisionRef = useRef(0);
  const [scannerOpen, setScannerOpen] = useState(false);
  const [scannerNotice, setScannerNotice] = useState('');
  const [cameraLeaseRequest, setCameraLeaseRequest] = useState<CameraLeaseRequest | null>(null);
  const platform = useRetailPlatform();
  const pendingBarcodeRef = useRef('');
  const persistWorkingRef = useRef(true);
  const pendingAddRowIdsRef = useRef(new Set<string>());
  const persistedFingerprintRef = useRef<string | null>(null);
  const sessionIdRef = useRef<string | null>(null);
  const writerIdRef = useRef('');
  const createdAtRef = useRef<string | null>(null);
  const restoreBasketExpandedRef = useRef(false);
  const lines = useMemo(() => workingContext?.giftSets.find((giftSet) => giftSet.id === workingContext.activeGiftSetId)?.lines ?? [], [workingContext]);
  const allLines = useMemo(() => workingContext ? flattenDisplayContextLines(workingContext) : [], [workingContext]);
  const activeGiftSet = useMemo(() => workingContext?.giftSets.find((giftSet) => giftSet.id === workingContext.activeGiftSetId) ?? null, [workingContext]);
  const setLines = useCallback((action: SetStateAction<DisplayWorkingLine[]>) => {
    setWorkingContext((current) => {
      const base = current ?? createDisplayContextFromLines(sessionIdRef.current ?? createId(), createId(), []);
      const targetId = base.activeGiftSetId;
      const target = base.giftSets.find((giftSet) => giftSet.id === targetId);
      if (!target) return base;
      const nextLines = typeof action === 'function' ? action(target.lines) : action;
      return { ...base, giftSets: base.giftSets.map((giftSet) => giftSet.id === targetId ? { ...giftSet, lines: nextLines } : giftSet) };
    });
  }, []);
  const detailBackdropRef = useRef<HTMLDivElement | null>(null);
  const detailDialogRef = useRef<HTMLElement | null>(null);
  const sessionSwitcherRef = useRef<HTMLElement | null>(null);
  const reviewDialogRef = useRef<HTMLElement | null>(null);
  const exitDialogRef = useRef<HTMLElement | null>(null);
  const detailClosingRef = useRef(false);
  const overlayClosingRef = useRef(new Set<string>());
  const activeModalRef = useRef<string | null>(null);
  const previousActiveModalRef = useRef<string | null>(null);
  const modalFocusInitializedRef = useRef(new Set<string>());
  const modalReturnFocusRef = useRef(new Map<string, HTMLElement | null>());
  const modalReturnFocusRowIdRef = useRef(new Map<string, string>());
  const addButtonRef = useRef<HTMLButtonElement | null>(null);
  const resultsRef = useRef<HTMLDivElement | null>(null);
  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const resultMotionRef = useRef(new Map<string, { price: string; stock: string; note: string }>());
  const detailMotionRef = useRef<{ rowId: string; fingerprint: string; price: string; stock: string; note: string } | null>(null);
  const guardStateRef = useRef({
    lines: [] as DisplayWorkingLine[],
    context: null as DisplayContextWorkingState | null,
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
        setCatalogSourceMeta(null);
        setCatalogState('unavailable');
        return;
      }
      setProducts(snapshot.products);
      setCatalogMeta({ releaseId: snapshot.meta.sourceReleaseId, snapshotDate: snapshot.meta.sourceSnapshotDate });
      setCatalogSourceMeta(snapshot.meta);
      setCatalogState('ready');
      setCatalogError('');
    } catch (error) {
      console.warn('[Display Hamper] Product list load failed.', error);
      setCatalogError('Chưa thể tải danh sách sản phẩm. Hãy thử lại.');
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
    let cancelled = false;
    void claimDisplayTabWriterIdentity().then((writerId) => {
      if (cancelled) return;
      writerIdRef.current = writerId;
      setWriterIdentityReady(true);
    }).catch((error) => {
      if (cancelled) return;
      setWorkingStateError(error instanceof Error
        ? 'Ứng dụng đang chuẩn bị phần đã cất. Hãy thử lại sau giây lát.'
        : 'Ứng dụng đang chuẩn bị phần đã cất. Hãy thử lại sau giây lát.');
    });
    return () => { cancelled = true; };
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
        console.warn('[Display Hamper] Could not read saved working baskets.', error);
        setWorkingStateError('Không thể đọc các giỏ đã cất trên thiết bị. Hãy thử lại.');
      }
      setWorkingStateReady(true);
    })();
    return () => { cancelled = true; };
  }, []);

  useEffect(() => {
    if (!initialEditContextId || !workingStateReady || !writerIdentityReady || !scopeId
      || catalogState !== 'ready' || !catalogSourceMeta) return;
    if (editLoadRef.current === initialEditContextId
      || editLoadInFlightRef.current === initialEditContextId) return;
    if (interruptedWorking?.lines.length || guardStateRef.current.lines.length) {
      setWorkingStateError('Bạn còn một giỏ đang làm dở. Hãy tiếp tục hoặc cất giỏ đó trước khi mở đơn đã lưu.');
      return;
    }
    editLoadInFlightRef.current = initialEditContextId;
    let cancelled = false;
    let completed = false;
    setEditLoading(true);
    setWorkingStateError('Đang mở đơn đã lưu…');
    void getHamperContext(initialEditContextId).then(async (committed) => {
      if (cancelled) return;
      if (!committed) throw new Error('Context này đã bị xóa trên máy chủ. Danh sách sẽ được đồng bộ lại.');
      const baseContext = toDisplayContextEditState(committed);
      const linkedCustomer = committed.customerId ? await getHamperCustomer(committed.customerId) : null;
      if (cancelled) return;
      setReviewCustomerSelection(committed.customerId
        ? { kind: 'existing', customer: linkedCustomer ?? { id: committed.customerId, customerName: null, customerPhone: null }, destination: null }
        : { kind: 'none' });
      setReviewCustomerLocked(true);
      const reconciled: DisplayContextWorkingState = {
        ...baseContext,
        giftSets: baseContext.giftSets.map((giftSet) => ({
          ...giftSet,
          lines: giftSet.lines.map((line) => reconcileWorkingLine(line, productById.get(line.rowId))),
        })),
      };
      sessionIdRef.current = createId();
      createdAtRef.current = new Date().toISOString();
      persistedFingerprintRef.current = null;
      persistWorkingRef.current = true;
      pendingCommitRef.current = null;
      lastRemoteRevisionRef.current = committed.revision;
      setMergeReview(null);
      setCommitState({ status: 'idle', message: 'Đang chỉnh sửa đơn đã lưu. Thay đổi chỉ được lưu khi bạn nhấn Lưu thay đổi.', receipt: null });
      setWorkingContext(reconciled);
      setStockAcknowledgementKeys([]);
      setBasketExpanded(false);
      setWorkingStateError('');
      editLoadRef.current = initialEditContextId;
      completed = true;
    }).catch((error) => {
      if (cancelled) return;
      console.warn('[Display Hamper] Saved order could not be opened.', error);
      setWorkingStateError('Không thể mở đơn đã lưu lúc này. Danh sách chưa bị thay đổi.');
    }).finally(() => {
      if (editLoadInFlightRef.current === initialEditContextId) editLoadInFlightRef.current = null;
      if (!cancelled) setEditLoading(false);
    });
    return () => {
      cancelled = true;
      if (!completed && editLoadInFlightRef.current === initialEditContextId) {
        editLoadInFlightRef.current = null;
      }
    };
  }, [initialEditContextId, workingStateReady, writerIdentityReady, scopeId, catalogState, catalogSourceMeta, interruptedWorking, productById]);

  useEffect(() => {
    if (!initialSupplementContextId || initialEditContextId || !workingStateReady
      || !writerIdentityReady || !scopeId || catalogState !== 'ready' || !catalogSourceMeta) return;
    if (supplementLoadRef.current === initialSupplementContextId
      || supplementLoadInFlightRef.current === initialSupplementContextId) return;
    if (interruptedWorking?.lines.length || guardStateRef.current.lines.length) {
      setWorkingStateError('Bạn còn một giỏ đang làm dở. Hãy tiếp tục hoặc cất giỏ đó trước khi bổ sung đơn khác.');
      return;
    }
    supplementLoadInFlightRef.current = initialSupplementContextId;
    let cancelled = false;
    let completed = false;
    setEditLoading(true);
    setWorkingStateError('Đang xác minh đơn cần bổ sung…');
    void getHamperContext(initialSupplementContextId).then(async (target) => {
      if (cancelled) return;
      if (!target) throw new Error('Đơn Hamper này đã bị xóa. Danh sách sẽ được đồng bộ lại.');
      if (!target.customerId) throw new Error('Đơn này không còn gắn khách hàng nên không thể bổ sung theo Customer.');
      const customer = await getHamperCustomer(target.customerId);
      if (cancelled) return;
      if (!customer) throw new Error('Khách hàng của đơn này không còn tồn tại. Hãy làm mới danh sách.');

      const summary: HamperCustomerContextSummary = {
        contextId: target.id,
        contextLabel: target.giftSets[0]?.name ?? 'Đơn Hamper',
        requestedHamperQuantity: target.requestedHamperQuantity,
        budgetPerHamper: target.budgetPerHamper,
        giftSetCount: target.giftSets.length,
        physicalHamperCount: target.giftSets.reduce((sum, giftSet) => sum + giftSet.physicalQuantity, 0),
        productLineCount: target.giftSets.reduce((sum, giftSet) => sum + giftSet.lines.length, 0),
        revision: target.revision,
        createdAt: target.createdAt,
        updatedAt: target.updatedAt,
      };
      const localSessionId = createId();
      const localContext = createDisplayContextFromLines(
        localSessionId,
        createId(),
        [],
        'Bộ Hamper bổ sung 1',
      );
      sessionIdRef.current = localSessionId;
      createdAtRef.current = new Date().toISOString();
      persistedFingerprintRef.current = null;
      persistWorkingRef.current = true;
      pendingCommitRef.current = null;
      lastRemoteRevisionRef.current = target.revision;
      setReviewCustomerSelection({
        kind: 'existing',
        customer,
        destination: { kind: 'supplement', context: summary },
      });
      setReviewCustomerLocked(true);
      setWorkingContext({
        ...localContext,
        budgetPerHamper: target.budgetPerHamper,
        supplement: {
          contextId: target.id,
          customerId: target.customerId,
          baseRevision: target.revision,
          contextLabel: summary.contextLabel ?? 'Đơn Hamper',
        },
      });
      setMergeReview(null);
      setCommitState({
        status: 'idle',
        message: 'Đang tạo bộ Hamper mới để bổ sung vào đơn ' + (summary.contextLabel ?? 'đã chọn')
          + '. Các bộ cũ sẽ được giữ nguyên.',
        receipt: null,
      });
      setStockAcknowledgementKeys([]);
      setBasketExpanded(false);
      setWorkingStateError('');
      supplementLoadRef.current = initialSupplementContextId;
      completed = true;
    }).catch((error) => {
      if (cancelled) return;
      console.warn('[Display Hamper] Supplement target could not be opened.', error);
      setWorkingStateError('Không thể xác minh đơn cần bổ sung. Đơn hiện tại chưa bị thay đổi.');
    }).finally(() => {
      if (supplementLoadInFlightRef.current === initialSupplementContextId) supplementLoadInFlightRef.current = null;
      if (!cancelled) setEditLoading(false);
    });
    return () => {
      cancelled = true;
      if (!completed && supplementLoadInFlightRef.current === initialSupplementContextId) {
        supplementLoadInFlightRef.current = null;
      }
    };
  }, [initialSupplementContextId, initialEditContextId, workingStateReady, writerIdentityReady, scopeId, catalogState, catalogSourceMeta, interruptedWorking, productById]);

  // A resumed Supplement session persists only the opaque target ID. Rehydrate Customer
  // display fields from the shared source instead of storing names/phones in IndexedDB.
  useEffect(() => {
    const supplement = workingContext?.supplement;
    if (!supplement || reviewCustomerSelection.kind !== 'none' || reviewCustomerLocked) return;
    let cancelled = false;
    void getHamperCustomer(supplement.customerId).then(async (customer) => {
      if (cancelled) return;
      if (!customer) {
        setCommitState({ status: 'conflict', message: 'Khách hàng của đơn bổ sung không còn tồn tại. Giữ nguyên giỏ đang làm và nhờ quản lý kiểm tra.', receipt: null });
        return;
      }
      const target = await getHamperContext(supplement.contextId);
      if (cancelled) return;
      if (!target || target.customerId !== supplement.customerId) {
        setCommitState({ status: 'conflict', message: 'Đơn đích không còn thuộc khách hàng đã chọn. Giữ nguyên giỏ bổ sung; không tự chuyển sang đơn khác.', receipt: null });
        return;
      }
      const summary: HamperCustomerContextSummary = {
        contextId: target.id,
        contextLabel: target.giftSets[0]?.name ?? supplement.contextLabel,
        requestedHamperQuantity: target.requestedHamperQuantity,
        budgetPerHamper: target.budgetPerHamper,
        giftSetCount: target.giftSets.length,
        physicalHamperCount: target.giftSets.reduce((sum, giftSet) => sum + giftSet.physicalQuantity, 0),
        productLineCount: target.giftSets.reduce((sum, giftSet) => sum + giftSet.lines.length, 0),
        revision: target.revision,
        createdAt: target.createdAt,
        updatedAt: target.updatedAt,
      };
      setReviewCustomerSelection({ kind: 'existing', customer, destination: { kind: 'supplement', context: summary } });
      setReviewCustomerLocked(true);
    }).catch(() => {
      if (!cancelled) setCommitState({ status: 'conflict', message: 'Chưa thể xác minh đơn đích sau khi mở lại phần bổ sung. Giữ nguyên nội dung và thử kết nối lại.', receipt: null });
    });
    return () => { cancelled = true; };
  }, [workingContext?.supplement?.contextId, workingContext?.supplement?.customerId, reviewCustomerSelection.kind, reviewCustomerLocked]);

  useEffect(() => {
    for (const rowId of pendingAddRowIdsRef.current) {
      if (lines.some((line) => line.rowId === rowId)) pendingAddRowIdsRef.current.delete(rowId);
    }
  }, [lines]);

  useEffect(() => {
    if (!products.length || !workingContext) return;
    setWorkingContext((current) => current ? ({ ...current, giftSets: current.giftSets.map((giftSet) => ({ ...giftSet, lines: giftSet.lines.map((line) => reconcileWorkingLine(line, productById.get(line.rowId))) })) }) : current);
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
          [{ opacity: 0 }, { opacity: 1 }],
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
      // Dynamic fact updates use the same semantic leaf as entrance motion.
      // Cancel its entrance effect before starting WAAPI so one element never
      // has CSS and WAAPI competing for opacity/transform at the same time.
      const animateDetailFact = (selector: string, frames: Keyframe[], options: KeyframeAnimationOptions) => {
        const target = detailDialogRef.current?.querySelector<HTMLElement>(selector);
        if (!target) return;
        target.getAnimations().forEach((animation) => animation.cancel());
        target.animate(frames, options);
      };
      if (previous.price !== current.price) {
        animateDetailFact('[data-detail-motion="price-value"]',
          [{ opacity: .55, transform: 'translate3d(0,4px,0) scale(.985)' }, { opacity: 1, transform: 'translate3d(0,0,0) scale(1)' }],
          { duration: 300, easing: 'cubic-bezier(.2,.8,.2,1)' });
      }
      if (previous.stock !== current.stock) {
        animateDetailFact('[data-detail-motion="stock-state"]',
          [{ opacity: .5, transform: 'scale(.94)' }, { opacity: 1, transform: 'scale(1)' }],
          { duration: 260, easing: 'cubic-bezier(.2,.85,.25,1.1)' });
      }
      if (previous.note !== current.note) {
        animateDetailFact('.display-hamper__promotion-note',
          [{ opacity: .45, transform: 'translate3d(4px,0,0)' }, { opacity: 1, transform: 'translate3d(0,0,0)' }],
          { duration: 260, easing: 'cubic-bezier(.2,.8,.2,1)' });
      }
    }
    detailMotionRef.current = current;
  }, [detail, prefersReducedMotion]);
  const reviewProjection = useMemo(() => reviewDisplayContextWorkingState(workingContext ?? createDisplayContextFromLines('empty-context', 'empty-gift-set', [])), [workingContext]);
  const activeComposition = useMemo(() => calculateDisplayComposition(lines), [lines, productById]);
  // Evaluate only against the ready feature-owned projection of one Seasonal release.
  // Selection-time stock is provenance and is deliberately never consulted here.
  const stockSnapshot = useMemo<ContextStockSnapshot | null>(() => {
    if (!catalogSourceMeta || catalogState !== 'ready') return null;
    return {
      provenance: {
        sourceReleaseId: catalogSourceMeta.sourceReleaseId,
        sourceSnapshotDate: catalogSourceMeta.sourceSnapshotDate,
        sourceCommitId: catalogSourceMeta.sourceCommitId,
        sourceSchemaVersion: catalogSourceMeta.sourceSchemaVersion,
        sourceProcessorVersion: catalogSourceMeta.sourceProcessorVersion,
        sourceRowSetFingerprint: catalogSourceMeta.sourceRowSetFingerprint,
        parserVersion: catalogSourceMeta.parserVersion,
        processedAt: catalogSourceMeta.processedAt,
        rowCount: catalogSourceMeta.rowCount,
        projectionFingerprint: catalogSourceMeta.projectionFingerprint,
      },
      rows: products.map((product) => ({
        rowId: product.rowId,
        sourceFingerprint: product.sourceFingerprint,
        stock: product.stock,
      })),
    };
  }, [catalogSourceMeta, catalogState, products]);
  const stockReview = useMemo(
    () => assessContextStock(
      reviewProjection.productDemand,
      stockSnapshot,
      stockAcknowledgementKeys.map((assessmentKey) => ({ assessmentKey })),
    ),
    [reviewProjection.productDemand, stockSnapshot, stockAcknowledgementKeys],
  );
  const stockAssessmentIdentity = useMemo(
    () => JSON.stringify(stockReview.assessments.map((entry) => [
      entry.rowId, entry.sourceFingerprint, entry.snapshotReleaseId, entry.snapshotDate,
      entry.requiredQuantity, entry.availableStock, entry.state, entry.assessmentKey,
    ])),
    [stockReview.assessments],
  );
  useEffect(() => {
    // Any source, stock, demand or release change starts a new acknowledgement cycle.
    setStockAcknowledgementKeys([]);
  }, [stockAssessmentIdentity]);
  const acknowledgeStockException = (assessmentKey: string, acknowledged: boolean) => {
    setStockAcknowledgementKeys((current) => acknowledged
      ? (current.includes(assessmentKey) ? current : [...current, assessmentKey])
      : current.filter((key) => key !== assessmentKey));
  };
  const { itemCount, total, unresolvedCount } = reviewProjection.summary;
  const issueCount = reviewProjection.blockingCount + reviewProjection.warningCount;
  const detailUnavailable = Boolean(detail && !productById.has(detail.rowId));
  const activeModal = exitPrompt ? 'exit'
    : sessionSwitcherOpen ? 'sessions'
      : reviewOpen ? 'review'
        : detail ? 'detail' : null;

  // Restore Detail focus only after React has committed the Search surface.
  // Resolve the invoking result by stable rowId because Search may reconcile while Detail is open.
  useLayoutEffect(() => {
    activeModalRef.current = activeModal;
    const previousModal = previousActiveModalRef.current;
    if (previousModal === 'detail' && activeModal === null) {
      const returnFocus = modalReturnFocusRef.current.get('detail');
      const rowId = modalReturnFocusRowIdRef.current.get('detail');
      const clearReturnFocus = () => {
        modalFocusInitializedRef.current.delete('detail');
        modalReturnFocusRef.current.delete('detail');
        modalReturnFocusRowIdRef.current.delete('detail');
      };
      // Restore focus only after the exiting portal is gone. Desktop can briefly
      // lose focus again while React finishes the exit commit, so verify the
      // active element across a small bounded frame window instead of assuming
      // that the first successful focus call will remain active.
      let focusAttempts = 0;
      const restoreFocus = () => {
        if (activeModalRef.current !== null) {
          clearReturnFocus();
          return;
        }
        const latestResult = rowId
          ? Array.from(document.querySelectorAll<HTMLElement>('[data-display-result-id]'))
            .find((row) => row.dataset.displayResultId === rowId)
          : null;
        const candidates = platform === 'mobile'
          ? [searchInputRef.current]
          : [latestResult, returnFocus?.isConnected ? returnFocus : null, searchInputRef.current];
        const target = candidates.find((candidate): candidate is HTMLElement => Boolean(
          candidate?.isConnected
          && !candidate.closest('[inert], [hidden], [aria-hidden="true"]')
          && !(candidate instanceof HTMLButtonElement && candidate.disabled)
          && candidate.tabIndex >= 0
        ));
        if (target && document.activeElement !== target) {
          target.focus({ preventScroll: true });
        }
        focusAttempts += 1;
        if (target && document.activeElement === target) {
          clearReturnFocus();
          return;
        }
        if (focusAttempts < 8) {
          requestAnimationFrame(restoreFocus);
          return;
        }
        // Search is the final safe fallback when the Desktop result cannot
        // accept focus after the bounded restoration window.
        if (platform === 'desktop') searchInputRef.current?.focus({ preventScroll: true });
        clearReturnFocus();
      };
      requestAnimationFrame(() => requestAnimationFrame(restoreFocus));
    }
    previousActiveModalRef.current = activeModal;
  }, [activeModal, platform]);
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

    const backdrop = detailBackdropRef.current;
    const dialog = detailDialogRef.current;
    if (dialog) {
      dialog.dataset.detailClosing = 'true';
      dialog.inert = true;
      dialog.setAttribute('aria-hidden', 'true');
    }

    // Mobile browsers may drop programmatic input focus after an awaited
    // exit animation. Move focus synchronously in the Escape/backdrop event,
    // after the Detail dialog becomes inert and before the async boundary.
    if (platform === 'mobile') {
      const searchTarget = searchInputRef.current;
      const canRestoreSearch = searchTarget?.isConnected
        && !searchTarget.closest('[inert], [hidden]')
        && searchTarget.tabIndex >= 0;
      if (canRestoreSearch) searchTarget.focus({ preventScroll: true });
    }

    if (!prefersReducedMotion && dialog && backdrop && typeof dialog.animate === 'function') {
      // Surface exit owns the entire Detail subtree. Stop semantic child motion
      // at its current frame before animating the shell exactly once.
      dialog.getAnimations({ subtree: true }).forEach((animation) => {
        // Basket is portalled into the Detail DOM but remains a persistent,
        // independently-owned workspace surface. Do not freeze/commit its
        // animation styles as part of the Detail exit lifecycle.
        const effect = animation.effect;
        const target = effect instanceof KeyframeEffect ? effect.target : null;
        if (target instanceof Element && target.closest('.display-hamper-basket')) return;
        try {
          animation.commitStyles();
        } catch {
          // commitStyles is unavailable in some Web Animations implementations.
        }
        animation.cancel();
      });
      backdrop.getAnimations().forEach((animation) => animation.cancel());
      const backdropExit = backdrop.animate(
        [{ opacity: 1 }, { opacity: 0 }],
        { duration: 210, easing: 'cubic-bezier(.4,0,.7,.2)', fill: 'forwards' },
      );
      const dialogExit = dialog.animate(
        [{ opacity: 1, transform: 'translate3d(0,0,0) scale(1)' }, { opacity: 0, transform: 'translate3d(0,3px,0) scale(.998)' }],
        { duration: 210, easing: 'cubic-bezier(.4,0,.7,.2)', fill: 'forwards' },
      );
      await Promise.all([backdropExit.finished.catch(() => undefined), dialogExit.finished.catch(() => undefined)]);
    }

    const returnFocusRowId = modalReturnFocusRowIdRef.current.get('detail');
    setDetail(null);
    setBasketExpanded(restoreBasket && lines.length > 0 ? restoreBasketExpandedRef.current : false);
    restoreBasketExpandedRef.current = false;
    detailClosingRef.current = false;

    // Restore the exact Desktop Search card after the Detail portal has
    // unmounted. The layout-effect fallback remains in place for reconciliation
    // cases, while this close-path restoration avoids a focus race with the
    // dialog's exit animation and focus-trap cleanup.
    if (platform === 'desktop' && restoreBasket) {
      requestAnimationFrame(() => requestAnimationFrame(() => {
        const result = returnFocusRowId
          ? Array.from(document.querySelectorAll<HTMLElement>('[data-display-result-id]'))
            .find((row) => row.dataset.displayResultId === returnFocusRowId)
          : null;
        const target = result?.isConnected
          && !result.closest('[inert], [hidden], [aria-hidden="true"]')
          ? result
          : searchInputRef.current;
        target?.focus({ preventScroll: true });
      }));
    }
  };

  const closeDisplayOverlay = async (key: string, surfaceRef: { current: HTMLElement | null }, onClose: () => void) => {
    if (overlayClosingRef.current.has(key)) return;
    overlayClosingRef.current.add(key);
    const surface = surfaceRef.current;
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

  const closeSessionSwitcher = () => closeDisplayOverlay('sessions', sessionSwitcherRef, () => setSessionSwitcherOpen(false));
  const closeReview = () => {
    // Unknown outcome keeps the frozen idempotent intent, but the employee
    // may leave Review and return to the basket to inspect the pending state.
    if (commitState.status === 'saving' || commitState.status === 'resolving' || commitState.status === 'success') return;
    return closeDisplayOverlay('review', reviewDialogRef, () => {
      setReviewOpen(false);
      setStockAcknowledgementKeys([]);
    });
  };
  const closeExitPrompt = () => closeDisplayOverlay('exit', exitDialogRef, () => setExitPrompt(false));

  const openProductDetail = (product: DisplayProduct) => {
    // Capture the invoking control before the modal render changes focus. This
    // is especially important on touch-sized layouts where the browser may
    // not retain the trigger as document.activeElement across the transition.
    captureModalReturnFocus('detail');
    modalReturnFocusRowIdRef.current.set('detail', product.rowId);
    restoreBasketExpandedRef.current = basketExpanded;
    if (basketExpanded) setBasketExpanded(false);
    setDetail(product);
    setDetailQuantity(1);
    setAddAccepted(false);
  };

  useEffect(() => {
    if (!activeModal) return;
    const dialog = activeModal === 'exit' ? exitDialogRef.current
      : activeModal === 'sessions' ? sessionSwitcherRef.current
        : activeModal === 'review' ? reviewDialogRef.current
          : detailDialogRef.current;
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
        if (returnFocus?.isConnected) {
          // Wait until the parent modal has completed its DOM commit before
          // restoring focus. On touch layouts, the closing surface can still
          // own an inert/aria-hidden subtree during the current cleanup turn.
          requestAnimationFrame(() => {
            if (activeModalRef.current !== nextModal || !returnFocus.isConnected) return;
            if (returnFocus.closest('[inert], [aria-hidden="true"]')) return;
            if (returnFocus instanceof HTMLButtonElement && returnFocus.disabled) return;
            returnFocus.focus({ preventScroll: true });
          });
        }
        modalFocusInitializedRef.current.delete(activeModal);
        modalReturnFocusRef.current.delete(activeModal);
        return;
      }
      if (nextModal === null) {
        // Detail focus restoration is handled by the layout effect after the
        // Search surface commits, not by passive-effect cleanup.
        return;
      }
      if (previousFocus?.isConnected) previousFocus.focus();
    };
  }, [activeModal]);

  guardStateRef.current = {
    lines: allLines,
    context: workingContext,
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
    // Once this tab loses the active writer lease, stop automatic retries.
    // A stale tab must not silently take over after another tab's lease expires.
    if (!persistWorkingRef.current) return false;
    const state = guardStateRef.current;
    if (!writerIdRef.current || !state.scopeId || !state.catalogMeta || !state.sessionId || !state.createdAt || state.lines.length === 0) return false;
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
        lines: state.context ? flattenDisplayContextLines(state.context) : state.lines,
        context: state.context ?? undefined,
        writerId: writerIdRef.current,
        leaseExpiresAt: new Date(Date.now() + 45_000).toISOString(),
      };
      await saveDisplayActiveWorkingState(checkpoint);
      persistedFingerprintRef.current = JSON.stringify({ sessionId: state.sessionId, context: state.context });
      guardStateRef.current.persistedFingerprint = persistedFingerprintRef.current;
      guardStateRef.current.workingStateError = '';
      setWorkingStateError('');
      return true;
    } catch (error) {
      console.warn('[Display Hamper] Could not persist local Working State.', error);
      const ownershipLost = error instanceof Error && error.message.includes('đang được một tab khác sở hữu');
      if (ownershipLost) persistWorkingRef.current = false;
      guardStateRef.current.workingStateError = ownershipLost
        ? 'Phiên này đang được một tab khác sở hữu. Tab hiện tại đã dừng ghi tự động để tránh ghi đè dữ liệu; hãy đóng tab còn lại hoặc tải lại sau khi phiên được nhả.'
        : 'Chưa thể cất giỏ này trên thiết bị. Hãy thử lại trước khi rời đi.';
      setWorkingStateError(guardStateRef.current.workingStateError);
      return false;
    } finally {
      guardStateRef.current.saving = false;
      setSavingWorkingState(false);
      notifyPwaUpdateSafetyChanged();
    }
  }, []);

  useEffect(() => {
    if (!writerIdentityReady || !workingStateReady || !scopeId || !catalogMeta || !sessionIdRef.current
      || allLines.length === 0 || !persistWorkingRef.current) return;
    const sessionId = sessionIdRef.current;
    const timeout = window.setTimeout(() => {
      if (!persistWorkingRef.current || sessionId !== sessionIdRef.current) return;
      void persistCurrentWorkingState();
    }, 180);
    return () => window.clearTimeout(timeout);
  }, [scopeId, catalogMeta, workingContext, allLines, workingStateReady, writerIdentityReady, persistCurrentWorkingState]);

  useEffect(() => {
    if (!writerIdentityReady || !workingStateReady || !scopeId || !sessionIdRef.current || allLines.length === 0 || !persistWorkingRef.current) return;
    const heartbeat = window.setInterval(() => { void persistCurrentWorkingState(); }, 15_000);
    return () => window.clearInterval(heartbeat);
  }, [workingStateReady, writerIdentityReady, scopeId, allLines.length, persistCurrentWorkingState]);

  const retainActiveWorkingSession = useCallback(async (): Promise<boolean> => {
    const state = guardStateRef.current;
    if (!state.scopeId || !state.catalogMeta || !state.sessionId || !state.createdAt || state.lines.length === 0) {
      setWorkingStateError('Chưa có giỏ nào để cất lại.');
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
        lines: state.context ? flattenDisplayContextLines(state.context) : state.lines,
        context: state.context ?? undefined,
      };
      const saved = await saveDisplayWorkingSession(snapshot);
      const verified = await readDisplayWorkingSession(snapshot.userId, snapshot.sessionId);
      if (!verified || verified.sessionId !== snapshot.sessionId
        || JSON.stringify(verified.lines) !== JSON.stringify(snapshot.lines)
        || JSON.stringify(verified.context ?? null) !== JSON.stringify(snapshot.context ?? null)
        || saved.sessionId !== snapshot.sessionId) {
        throw new Error('Bản ghi giữ lại không khớp sau khi đọc xác minh.');
      }
      await clearDisplayActiveWorkingState(snapshot.userId, snapshot.sessionId, writerIdRef.current);
      persistWorkingRef.current = false;
      sessionIdRef.current = null;
      createdAtRef.current = null;
      persistedFingerprintRef.current = null;
      setWorkingContext(null);
      setBasketExpanded(false);
      setInterruptedWorking(null);
      setWorkingStateError('');
      await refreshWorkingSessions();
      return true;
    } catch (error) {
      setWorkingStateError(error instanceof Error
        ? 'Chưa thể cất giỏ này. Nội dung vẫn được giữ trên thiết bị.'
        : 'Chưa thể cất giỏ này. Nội dung vẫn được giữ trên thiết bị.');
      return false;
    }
  }, [persistCurrentWorkingState, refreshWorkingSessions]);

  const discardActiveWorkingSession = useCallback(async (committedRequestId?: string): Promise<boolean> => {
    const state = guardStateRef.current;
    persistWorkingRef.current = false;
    try {
      if (state.scopeId && state.sessionId) {
        const pendingIntent = await readDisplayPendingCommitIntent<FrozenHamperCommit>(state.scopeId, state.sessionId);
        if (pendingIntent && pendingIntent.requestId !== committedRequestId) {
          persistWorkingRef.current = true;
          setWorkingStateError('Lần lưu trước chưa có kết quả rõ ràng. Hãy kiểm tra đơn trước khi bỏ phần đang làm.');
          return false;
        }
        const active = await readDisplayActiveWorkingState(state.scopeId);
        // Never clear a checkpoint that belongs to another session or writer.
        if (active?.sessionId === state.sessionId
          && (!active.writerId || active.writerId === writerIdRef.current)) {
          await clearDisplayActiveWorkingState(state.scopeId, state.sessionId, writerIdRef.current);
        }
        if (pendingIntent && committedRequestId === pendingIntent.requestId) {
          await clearDisplayPendingCommitIntent(state.scopeId, state.sessionId, pendingIntent.requestId);
        }
      }
      sessionIdRef.current = null;
      createdAtRef.current = null;
      persistedFingerprintRef.current = null;
      setWorkingContext(null);
      setBasketExpanded(false);
      setWorkingStateError('');
      setInterruptedWorking((current) => current?.sessionId === state.sessionId ? null : current);
      return true;
    } catch (error) {
      persistWorkingRef.current = true;
      setWorkingStateError(error instanceof Error
        ? 'Chưa thể bỏ giỏ đang làm. Nội dung vẫn được giữ trên thiết bị.'
        : 'Chưa thể bỏ giỏ đang làm. Nội dung vẫn được giữ trên thiết bị.');
      return false;
    }
  }, []);

  const openSessionSwitcher = async () => {
    if (pendingCommitRef.current) {
      setWorkingStateError('Hãy kiểm tra kết quả lần lưu trước khi chuyển sang giỏ khác.');
      return;
    }
    if (scopeId && sessionIdRef.current) {
      try {
        const pending = await readDisplayPendingCommitIntent<unknown>(scopeId, sessionIdRef.current);
        if (pending) {
          const frozen = normalizeFrozenHamperCommit(pending.payload);
          if (frozen) pendingCommitRef.current = { requestId: pending.requestId, payload: frozen };
          setCommitState({
            status: 'unknown',
            message: frozen
              ? 'Phiên hiện tại có yêu cầu Save đang chờ xác minh. Hãy mở Review để tiếp tục bằng đúng yêu cầu cũ.'
              : 'Phiên hiện tại có yêu cầu Save cũ không thể giải mã an toàn. Không chuyển phiên hoặc tạo giao dịch mới.',
            receipt: null,
          });
          setWorkingStateError('Hãy kiểm tra kết quả lần lưu trước khi chuyển sang giỏ khác.');
          return;
        }
      } catch (error) {
        setWorkingStateError(error instanceof Error
          ? 'Chưa thể kiểm tra lần lưu trước. Hãy mở lại Review rồi thử lại.'
          : 'Chưa thể kiểm tra lần lưu trước. Hãy mở lại Review rồi thử lại.');
        return;
      }
    }
    if (allLines.length > 0 && sessionIdRef.current) {
      setExitPromptMode('switch');
      setExitPrompt(true);
      return;
    }
    try {
      await refreshWorkingSessions();
      setSessionSwitcherOpen(true);
    } catch (error) {
      console.warn('[Display Hamper] Saved baskets could not be listed.', error);
      setWorkingStateError('Không thể đọc các giỏ đã cất trên thiết bị. Hãy thử lại.');
    }
  };

  const resumeSavedSession = async (session: SessionCandidate) => {
    if (pendingCommitRef.current) {
      setWorkingStateError('Hãy kiểm tra kết quả lần lưu trước khi mở một giỏ khác.');
      return;
    }
    if (allLines.length > 0 && sessionIdRef.current) {
      setExitPromptMode('switch');
      captureModalReturnFocus('exit');
      setExitPrompt(true);
      return;
    }
    if (!writerIdentityReady || !writerIdRef.current) {
      setWorkingStateError('Ứng dụng đang chuẩn bị phần đã cất. Hãy thử lại sau giây lát.');
      return;
    }
    if (!scopeId) {
      setWorkingStateError('Chưa thể mở phần đã cất bằng tài khoản hiện tại.');
      return;
    }
    try {
      const pending = await readDisplayPendingCommitIntent(scopeId, session.sessionId);
      if (pending) {
        const frozen = normalizeFrozenHamperCommit(pending.payload);
        if (!frozen) {
          setCommitState({
            status: 'unknown',
            message: 'Phiên này có yêu cầu Save cũ không thể giải mã an toàn. Không tạo giao dịch thay thế.',
            receipt: null,
          });
          setWorkingStateError('Phần đã cất có lần lưu chưa thể kiểm tra an toàn. Hãy nhờ quản lý hỗ trợ.');
          return;
        }
        pendingCommitRef.current = { requestId: pending.requestId, payload: frozen };
        setCommitState({
          status: 'unknown',
          message: 'Phiên này có yêu cầu Save chưa được xác minh. Mở Review để tiếp tục bằng đúng khóa giao dịch cũ.',
          receipt: null,
        });
      }
    } catch (error) {
      setWorkingStateError(error instanceof Error
        ? 'Chưa thể kiểm tra lần lưu trước của giỏ này. Không mở tiếp để tránh tạo đơn trùng.'
        : 'Chưa thể kiểm tra lần lưu trước của giỏ này. Không mở tiếp để tránh tạo đơn trùng.');
      return;
    }

    // Acquire the active checkpoint lease before exposing the restored session
    // as editable. A second tab cannot resume an actively owned checkpoint.
    const checkpoint: DisplayWorkingState = {
      ...session,
      retainedAt: undefined,
      updatedAt: new Date().toISOString(),
      writerId: writerIdRef.current,
      leaseExpiresAt: new Date(Date.now() + 45_000).toISOString(),
    };
    persistWorkingRef.current = false;
    try {
      await saveDisplayActiveWorkingState(checkpoint);
    } catch (error) {
      setWorkingStateError(error instanceof Error
        ? 'Phần làm việc này đang được mở ở một cửa sổ khác. Hãy đóng cửa sổ kia rồi thử lại.'
        : 'Phần làm việc này đang được mở ở một cửa sổ khác. Hãy đóng cửa sổ kia rồi thử lại.');
      return;
    }

    sessionIdRef.current = session.sessionId;
    createdAtRef.current = session.createdAt;
    persistedFingerprintRef.current = null;
    persistWorkingRef.current = true;
    setWorkingStateError('');
    setWorkingContext(session.context
      ? { ...session.context, giftSets: session.context.giftSets.map((giftSet) => ({ ...giftSet, lines: giftSet.lines.map((line) => reconcileWorkingLine(line, productById.get(line.rowId))) })) }
      : createDisplayContextFromLines(session.sessionId, createId(), session.lines.map((line) => reconcileWorkingLine(line, productById.get(line.rowId)))));
    setBasketExpanded(false);
    setInterruptedWorking((current) => current?.sessionId === session.sessionId ? null : current);
    void closeSessionSwitcher();
  };

  const deleteSavedSession = async (sessionId: string) => {
    if (!scopeId || !window.confirm('Xóa phiên đã giữ này khỏi thiết bị? Thao tác không thể hoàn tác.')) return;
    try {
      const pending = await readDisplayPendingCommitIntent(scopeId, sessionId);
      if (pending) {
        setWorkingStateError('Hãy kiểm tra kết quả lần lưu trước khi xóa giỏ này.');
        return;
      }
      await deleteDisplayWorkingSession(scopeId, sessionId);
      await refreshWorkingSessions();
    } catch (error) {
      // A failed IndexedDB transaction must not leave a stale optimistic list in the UI.
      try { await refreshWorkingSessions(); } catch { /* Preserve the original transaction error below. */ }
      console.warn('[Display Hamper] Saved basket delete failed.', error);
      setWorkingStateError('Chưa thể xóa phần đã cất. Nội dung vẫn được giữ trên thiết bị.');
    }
  };

  const deleteAllSavedSessions = async () => {
    if (!scopeId || savedSessions.length === 0 || !window.confirm('Xóa tất cả ' + savedSessions.length + ' giỏ đã cất? Giỏ đang làm dở sẽ không bị ảnh hưởng.')) return;
    try {
      const pending = await readDisplayPendingCommitIntentForUser(scopeId);
      if (pending) {
        setWorkingStateError('Hãy kiểm tra lần lưu đang chờ trước khi xóa các giỏ đã cất.');
        return;
      }
      await deleteAllDisplayWorkingSessions(scopeId);
      await refreshWorkingSessions();
    } catch (error) {
      // Re-read after failure; never clear the retained-session list optimistically.
      try { await refreshWorkingSessions(); } catch { /* Preserve the original transaction error below. */ }
      console.warn('[Display Hamper] Saved baskets clear failed.', error);
      setWorkingStateError('Chưa thể xóa các phần đã cất. Nội dung vẫn được giữ trên thiết bị.');
    }
  };

  const discardInterruptedWorking = async () => {
    if (!scopeId || !interruptedWorking) return;
    try {
      await clearDisplayActiveWorkingState(scopeId, interruptedWorking.sessionId);
      setInterruptedWorking(null);
      await refreshWorkingSessions();
    } catch (error) {
      console.warn('[Display Hamper] Interrupted basket discard failed.', error);
      setWorkingStateError('Chưa thể bỏ phần đang làm dở. Hãy thử lại.');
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
      if (state.saving || state.persistedFingerprint !== JSON.stringify({ sessionId: state.sessionId, context: state.context })) {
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
      || state.persistedFingerprint !== JSON.stringify({ sessionId: state.sessionId, context: state.context }))) {
      return 'Working Session của Hamper tự chọn chưa được lưu an toàn trên thiết bị.';
    }
    return null;
  }), []);

  useEffect(() => {
    notifyPwaUpdateSafetyChanged();
  }, [lines, workingContext, scannerOpen, detail, reviewOpen, exitPrompt, sessionSwitcherOpen, workingStateReady, workingStateError, savingWorkingState]);

  useEffect(() => {
    if (allLines.length !== 0 || !scopeId || !sessionIdRef.current || !workingStateReady) return;
    const emptySessionId = sessionIdRef.current;
    persistWorkingRef.current = false;
    sessionIdRef.current = null;
    createdAtRef.current = null;
    persistedFingerprintRef.current = null;
    setBasketExpanded(false);
    void clearDisplayActiveWorkingState(scopeId, emptySessionId, writerIdRef.current).then(() => {
      setInterruptedWorking((current) => current?.sessionId === emptySessionId ? null : current);
    }).catch((error) => {
      console.warn('[Display Hamper] Empty basket cleanup failed.', error);
      setWorkingStateError('Chưa thể dọn giỏ trống trên thiết bị. Hãy thử lại.');
    });
  }, [allLines.length, scopeId, workingStateReady]);

  const openProductDetailFromResult = (product: DisplayProduct) => openProductDetail(product);

  const createGiftSet = () => {
    let current = workingContext;
    if (!current) {
      const sessionId = createId();
      sessionIdRef.current = sessionId;
      createdAtRef.current = new Date().toISOString();
      current = createDisplayContextFromLines(sessionId, createId(), []);
    }
    if (!workingContext) { setWorkingContext(current); return; }
    const result = addDisplayGiftSet(current, { id: createId(), name: 'Hamper ' + (current.giftSets.length + 1), physicalQuantity: 1, budgetOverridePerHamper: null, lines: [] });
    if (result.ok) setWorkingContext(result.context);
  }; 
  const removeGiftSet = (giftSetId: string) => {
    if (!workingContext || workingContext.giftSets.length <= 1) return;
    const result = removeDisplayGiftSet(workingContext, giftSetId);
    if (result.ok) { setWorkingContext(result.context); setBasketExpanded(false); }
  };
  const chooseGiftSet = (giftSetId: string) => {
    if (!workingContext) return;
    const result = selectDisplayGiftSet(workingContext, giftSetId);
    if (result.ok) { setWorkingContext(result.context); setBasketExpanded(false); }
  };
  const changeGiftSetQuantity = (giftSetId: string, quantity: number) => {
    if (!workingContext) return;
    const result = updateDisplayGiftSet(workingContext, giftSetId, { physicalQuantity: quantity });
    if (result.ok) setWorkingContext(result.context);
  };

  // The Workspace is the sole owner of product acceptance into Working State.
  // Search and Detail supply an identity + quantity; neither surface owns line data.
  const addProductToHamper = async (rowId: string, quantity: number): Promise<boolean> => {
    if (!Number.isSafeInteger(quantity) || quantity < 1 || pendingAddRowIdsRef.current.has(rowId)) return false;
    pendingAddRowIdsRef.current.add(rowId);
    try {
      // Revalidate only the selected row against the authoritative Seasonal
      // cache. A full-catalog reconcile on the interaction path added avoidable
      // IndexedDB work and delayed both the basket and the new Working State.
      const product = await getLatestDisplayProduct(rowId);
      if (!product || product.identityAmbiguous) {
        pendingAddRowIdsRef.current.delete(rowId);
        // A rejected stale/ambiguous Add must also converge the visible Search projection.
        // Keep this full reconciliation off the successful interaction path.
        void reconcileDisplayCatalog().catch((error) => {
          console.warn('[Display Hamper] Product-list reconciliation failed.', error);
          setWorkingStateError('Chưa thể cập nhật thông tin sản phẩm lúc này. Hãy thử lại.');
        });
        return false;
      }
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
            ? { ...line, quantity: line.quantity + quantity }
            : line);
        }
        const line: DisplayWorkingLine = {
          rowId: product.rowId,
          name: product.name,
          goldcode: product.goldcode,
          barcode: product.barcode,
          quantity,
          appliedUnitPrice: product.displayPrice.effectiveUnitPrice,
          regularUnitPrice: product.displayPrice.regularUnitPrice,
          discountPercentage: product.displayPrice.discountPercentage,
          rawDisplayPrice: product.displayPrice.raw,
          promotionNote: product.displayPrice.promotionNote,
          pricePresentation: product.displayPrice.presentation,
          sourceFingerprint: product.sourceFingerprint,
          stockAtSelection: product.stock,
          sourceMissing: false,
        };
        return [...current, line];
      });
      return true;
    } catch (error) {
      pendingAddRowIdsRef.current.delete(rowId);
      console.warn('[Display Hamper] Selected product validation failed.', error);
      setWorkingStateError('Chưa thể kiểm tra lại thông tin sản phẩm. Hãy thử thêm sau.');
      return false;
    }
  };

  // Detail retains its existing acknowledgement and close choreography. Only
  // the business command is shared with Search Quick Add.
  const addToHamper = async () => {
    if (!detail || !(await addProductToHamper(detail.rowId, detailQuantity))) return;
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

  const requestBack = () => {
    if (allLines.length > 0) {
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
      console.warn('[Display Hamper] Saved baskets could not be listed.', error);
      setWorkingStateError('Không thể đọc các giỏ đã cất trên thiết bị. Hãy thử lại.');
    }
  };

  const reconcileEditWithLatest = useCallback(async (localContext: DisplayContextWorkingState | null = workingContext) => {
    if (!localContext?.edit || editReconcileRef.current) return;
    editReconcileRef.current = true;
    try {
      const latest = await getHamperContext(localContext.edit.contextId);
      if (!latest) {
        lastRemoteRevisionRef.current = Math.max(
          lastRemoteRevisionRef.current,
          contextInvalidations[localContext.edit.contextId]?.revision ?? localContext.edit.baseRevision,
        );
        setMergeReview(null);
        const message = 'Đơn này không còn trong danh sách. Nội dung đang chỉnh sửa vẫn được giữ; hãy kiểm tra với quản lý trước khi tiếp tục.';
        setWorkingStateError(message);
        setCommitState({ status: 'conflict', message, receipt: null });
        return;
      }
      if (latest.revision <= localContext.edit.baseRevision) {
        setCommitState({
          status: 'conflict',
          message: 'Đơn này vừa có thay đổi khác. Chưa thể tải bản mới nhất; nội dung bạn đang sửa vẫn được giữ.',
          receipt: null,
        });
        return;
      }
      let customerNotice = '';
      const locallySelectedCustomerId = reviewCustomerSelection.kind === 'existing'
        ? reviewCustomerSelection.customer.id
        : null;
      if (latest.customerId !== locallySelectedCustomerId) {
        const latestCustomer = latest.customerId ? await getHamperCustomer(latest.customerId) : null;
        if (latest.customerId && !latestCustomer) {
          throw new Error('The latest Customer association could not be verified.');
        }
        setReviewCustomerSelection(latestCustomer
          ? { kind: 'existing', customer: latestCustomer, destination: null }
          : { kind: 'none' });
        setReviewCustomerLocked(true);
        customerNotice = latestCustomer
          ? 'Khách hàng liên kết với đơn đã thay đổi trên thiết bị khác; rà soát đang dùng liên kết mới nhất.'
          : 'Khách hàng đã được gỡ khỏi đơn trên thiết bị khác; rà soát đã cập nhật sang đơn không gắn khách hàng.';
      }

      const remoteContext = toDisplayContextEditState(latest);
      const merged = mergeCommittedContextThreeWay(
        localContext.edit.base,
        localContext,
        remoteContext,
        latest.revision,
      );
      lastRemoteRevisionRef.current = Math.max(lastRemoteRevisionRef.current, latest.revision);
      setStockAcknowledgementKeys([]);
      persistedFingerprintRef.current = null;
      if (merged.conflicts.length > 0) {
        const message = [
          customerNotice,
          'Đơn này vừa được cập nhật ở nơi khác. Hãy chọn nội dung muốn giữ ở những mục đang khác nhau.',
        ].filter(Boolean).join(' ');
        setMergeReview({
          context: merged.context,
          conflicts: merged.conflicts,
          remoteRevision: latest.revision,
          resolutions: {},
        });
        setWorkingStateError(message);
        setCommitState({ status: 'conflict', message, receipt: null });
        return;
      }
      const message = [
        customerNotice,
        'Các thay đổi không trùng nhau đã được giữ lại. Hãy rà soát đơn rồi nhấn Lưu thay đổi.',
      ].filter(Boolean).join(' ');
      setWorkingContext(merged.context);
      setMergeReview(null);
      setWorkingStateError(message);
      setCommitState({ status: 'idle', message, receipt: null });
    } catch (error) {
      setCommitState({
        status: 'conflict',
        message: 'Chưa thể tải thay đổi mới nhất. Nội dung bạn đang sửa vẫn được giữ; hãy thử lại.',
        receipt: null,
      });
    } finally {
      editReconcileRef.current = false;
    }
  }, [workingContext, contextInvalidations, reviewCustomerSelection]);

  useEffect(() => {
    const edit = workingContext?.edit;
    if (!edit || ['saving', 'unknown', 'success'].includes(commitState.status)) return;
    const incomingRevision = contextInvalidations[edit.contextId]?.revision ?? 0;
    if (incomingRevision <= edit.baseRevision || incomingRevision <= lastRemoteRevisionRef.current) return;
    // Preserve any field choices already made while a previous conflict set is open.
    void reconcileEditWithLatest(mergeReview?.context ?? workingContext);
  }, [
    contextInvalidations,

    workingContext,
    mergeReview,
    commitState.status,
    reconcileEditWithLatest,
  ]);

  const resolveMergeConflict = (conflictId: string, choice: 'local' | 'remote') => {
    if (!mergeReview) return;
    const selected = mergeReview.conflicts.find((entry) => entry.id === conflictId);
    if (!selected) return;
    const nextContext = applyContextMergeConflictChoice(mergeReview.context, selected, choice);
    const remaining = mergeReview.conflicts.filter((entry) => entry.id !== conflictId);
    if (remaining.length === 0) {
      const message = 'Đã giải quyết các trường xung đột trên nền revision ' + mergeReview.remoteRevision + '. Hãy rà soát lại và lưu cập nhật.';
      setWorkingContext(nextContext);
      setMergeReview(null);
      setStockAcknowledgementKeys([]);
      persistedFingerprintRef.current = null;
      setWorkingStateError(message);
      setCommitState({ status: 'idle', message, receipt: null });
      return;
    }
    setMergeReview({ ...mergeReview, context: nextContext, conflicts: remaining });
  };

  const commitWorkingContext = async () => {
    if (commitInFlightRef.current || commitState.status === 'saving' || commitState.status === 'resolving' || commitState.status === 'success' || commitState.status === 'conflict') return;
    if (commitState.status !== 'unknown' && (!workingContext || !catalogSourceMeta)) {
      setCommitState({ status: 'rejected', message: 'Chưa có nội dung hợp lệ hoặc chưa có số liệu tồn phù hợp để lưu.', receipt: null });
      return;
    }
    if (commitState.status !== 'unknown' && reviewCustomerSelection.kind === 'new' && !reviewCustomerSelection.customerName.trim()) {
      setCommitState({ status: 'rejected', message: 'Nhập tên khách hàng hoặc chọn Hamper đơn trước khi lưu.', receipt: null });
      return;
    }
    if (commitState.status !== 'unknown' && !workingContext?.edit && !workingContext?.supplement && reviewCustomerSelection.kind === 'existing'
      && reviewCustomerSelection.destination?.kind !== 'new-context') {
      setCommitState({ status: 'rejected', message: 'Hãy chọn lại khách hàng hoặc bỏ qua bước này trước khi lưu.', receipt: null });
      return;
    }
    if (commitState.status !== 'unknown' && workingContext?.supplement && (
      reviewCustomerSelection.kind !== 'existing'
      || reviewCustomerSelection.customer.id !== workingContext.supplement.customerId
      || reviewCustomerSelection.destination?.kind !== 'supplement'
      || reviewCustomerSelection.destination.context.contextId !== workingContext.supplement.contextId
    )) {
      setCommitState({ status: 'rejected', message: 'Đơn đích hoặc khách hàng không còn khớp. Hãy kiểm tra lại đơn đích trước khi bổ sung.', receipt: null });
      return;
    }

    commitInFlightRef.current = true;
    const resolvingPendingCommit = commitState.status === 'unknown';
    if (resolvingPendingCommit) {
      setCommitState({ status: 'resolving', message: 'Đang xác minh giao dịch trước với máy chủ…', receipt: null });
    }

    try {
      const sessionId = sessionIdRef.current;
      if (!scopeId || !sessionId) {
        throw new HamperCommitError('Working Session chưa có định danh cục bộ để bảo vệ yêu cầu Save.', 'rejected', 'WORKING_SESSION_REQUIRED');
      }
      if (!pendingCommitRef.current) {
        const persisted = await readDisplayPendingCommitIntent<unknown>(scopeId, sessionId);
        if (persisted) {
          const frozen = normalizeFrozenHamperCommit(persisted.payload);
          if (!frozen) {
            throw new HamperCommitError(
              'Yêu cầu Save đang chờ không thể giải mã an toàn. Hệ thống giữ nguyên khóa idempotency và không tạo giao dịch mới.',
              'unknown',
              'PENDING_COMMIT_FORMAT_UNSUPPORTED',
            );
          }
          pendingCommitRef.current = { requestId: persisted.requestId, payload: frozen };
        }
      }
      if (resolvingPendingCommit) {
        if (!pendingCommitRef.current) {
          throw new HamperCommitError(
            'Không tìm thấy khóa giao dịch đang chờ trên thiết bị. Không tạo đơn mới để tránh lưu trùng.',
            'unknown',
            'PENDING_COMMIT_INTENT_MISSING',
          );
        }
        const resolved = await resolveHamperCommit(pendingCommitRef.current.requestId);
        if (resolved) {
          setCommitState({
            status: 'success',
            message: 'Đã xác nhận lần lưu trước bằng biên nhận máy chủ. Không gửi thêm giao dịch.',
            receipt: resolved,
          });
          return;
        }
      }
      if (!pendingCommitRef.current) {
        if (!workingContext || !catalogSourceMeta) {
          throw new HamperCommitError('Không còn đủ dữ liệu cục bộ để tạo giao dịch mới. Hãy giữ nguyên phiên và nhờ quản lý xác minh lần lưu trước.', 'unknown', 'PENDING_COMMIT_CONTEXT_UNAVAILABLE');
        }
        if (typeof crypto === 'undefined' || typeof crypto.randomUUID !== 'function') {
          throw new HamperCommitError('Thiết bị chưa hỗ trợ tạo khóa giao dịch an toàn.', 'rejected', 'IDEMPOTENCY_KEY_UNAVAILABLE');
        }
        const payload = {
          ...buildHamperCommitPayload(workingContext, stockReview, catalogSourceMeta),
          customerId: reviewCustomerSelection.kind === 'existing' ? reviewCustomerSelection.customer.id : null,
        };
        const command: HamperCommitCommand = workingContext.edit
          ? {
            operation: 'edit',
            contextId: workingContext.edit.contextId,
            expectedRevision: workingContext.edit.baseRevision,
          }
          : workingContext.supplement
            ? {
              operation: 'supplement',
              contextId: workingContext.supplement.contextId,
              expectedRevision: workingContext.supplement.baseRevision,
            }
            : { operation: 'create', contextId: null, expectedRevision: null };
        const frozen: FrozenHamperCommit = { payload, command, customerAction: reviewCustomerSelection.kind };
        const requestId = crypto.randomUUID();
        try {
          await saveDisplayPendingCommitIntent(scopeId, sessionId, {
            requestId,
            createdAt: new Date().toISOString(),
            payload: frozen,
          });
        } catch (error) {
          throw new HamperCommitError(
            'Không thể lưu trạng thái chờ trên thiết bị. Hãy thử lại trước khi gửi yêu cầu.',
            'rejected',
            'LOCAL_INTENT_STORAGE_FAILED',
          );
        }
        pendingCommitRef.current = { requestId, payload: frozen };
      }
      const frozen = pendingCommitRef.current.payload;
      if (frozen.customerAction !== 'none' && reviewCustomerSelection.kind === 'none') {
        const resolved = await resolveHamperCommit(pendingCommitRef.current.requestId);
        if (resolved) {
          setCommitState({ status: 'success', message: 'Đơn đã được lưu trước đó. Không cần gửi thêm lần nữa.', receipt: resolved });
          return;
        }
        // A missing receipt is not proof that the original request never reached
        // PostgreSQL. Keep the same idempotency key and let the employee reselect
        // the same Customer (opaque ID) or re-enter the Customer draft before retry.
        setCommitState({
          status: 'idle',
          message: frozen.customerAction === 'existing'
            ? 'Chưa xác định được lần lưu trước. Hãy chọn lại đúng khách hàng để tiếp tục kiểm tra; không tạo thêm đơn.'
            : 'Chưa xác định được lần lưu trước. Hãy nhập lại thông tin khách hàng đã dùng để tiếp tục kiểm tra; không tạo thêm đơn.',
          receipt: null,
        });
        return;
      }
      if (frozen.customerAction !== reviewCustomerSelection.kind
        || (frozen.customerAction === 'existing'
          && (reviewCustomerSelection.kind !== 'existing'
            || frozen.payload.customerId !== reviewCustomerSelection.customer.id))) {
        throw new HamperCommitError('Lựa chọn khách hàng không khớp với yêu cầu Save đang chờ. Hãy chọn lại đúng khách hàng; không tạo khóa giao dịch mới.', 'unknown', 'CUSTOMER_INTENT_MISMATCH');
      }
      setCommitState({ status: 'saving', message: '', receipt: null });
      const result = await saveHamperContext(
        pendingCommitRef.current.requestId,
        frozen.payload,
        frozen.command,
        reviewCustomerSelection,
      );
      setCommitState({
        status: 'success',
        message: result.superseded
          ? (result.context
            ? 'Đơn đã được lưu, nhưng sau đó có người cập nhật thêm. Mở danh sách để xem bản mới nhất; không cần lưu lại.'
            : 'Lần lưu đã hoàn tất nhưng đơn không còn trong danh sách. Hãy nhờ quản lý kiểm tra trước khi tạo đơn thay thế.')
          : frozen.command.operation === 'edit'
            ? 'Đã lưu thay đổi cho đơn Hamper này.'
            : frozen.command.operation === 'supplement'
              ? 'Đã bổ sung bộ Hamper mới vào đơn đã chọn. Các bộ cũ được giữ nguyên.'
              : 'Đã lưu đơn Hamper mới.',
        receipt: result.receipt,
      });
    } catch (error) {
      const isRevisionConflict = error instanceof HamperCommitError
        && error.code === '40001'
        && (workingContext?.edit !== undefined || workingContext?.supplement !== undefined);
      let knownRejection = error instanceof HamperCommitError && error.outcome === 'rejected';
      let message = isRevisionConflict
        ? 'Đơn này vừa được cập nhật ở thiết bị khác. Hãy xem lại nội dung mới nhất trước khi lưu.'
        : error instanceof HamperCommitError && error.code === 'PENDING_COMMIT_INTENT_MISSING'
          ? 'Không tìm thấy mã giao dịch đang chờ trên thiết bị. Giỏ vẫn được giữ; cần quản lý kiểm tra biên nhận trước khi tạo đơn khác.'
        : error instanceof HamperCommitError && error.code === 'PENDING_COMMIT_FORMAT_UNSUPPORTED'
          ? 'Dữ liệu xác minh lần lưu trước không tương thích. Giỏ vẫn được giữ; không tạo giao dịch mới.'
        : error instanceof HamperCommitError && error.code === '57014'
          ? 'Máy chủ đã hủy giao dịch vì bước xử lý vượt giới hạn thực thi. Dữ liệu chưa được commit; giỏ trên thiết bị vẫn được giữ. Không tạo đơn thay thế.'
          : error instanceof HamperCommitError && error.code === '55P03'
            ? 'Đơn đang được một thao tác khác khóa để cập nhật. Lần lưu này chưa được commit; giữ nguyên nội dung và làm mới danh sách trước khi thử lại.'
            : error instanceof HamperCommitError && error.code === '40P01'
              ? 'Máy chủ đã hủy giao dịch do xung đột cập nhật đồng thời. Dữ liệu chưa được commit; giữ nguyên nội dung và thử lại trên cùng đơn.'
              : error instanceof HamperCommitError && error.code === 'CUSTOMER_REPLAY_IDENTITY_MISMATCH'
          ? 'Lần lưu trước đã gắn đơn với thông tin khách hàng khác. Đơn cũ vẫn được giữ; hãy đóng phần rà soát và mở danh sách để kiểm tra. Không lưu lại.'
          : error instanceof HamperCommitError && ['CUSTOMER_READ_BACK_UNAVAILABLE', 'CUSTOMER_RECEIPT_ID_MISSING'].includes(error.code ?? '')
            ? 'Đơn đã được ghi nhận nhưng chưa thể kiểm tra lại thông tin khách hàng. Hãy xác minh trước khi tiếp tục; không tạo đơn mới.'
            : !knownRejection
              ? 'Chưa xác định được kết quả lưu. Nội dung vẫn được giữ trên thiết bị; hãy kiểm tra đơn trước khi thử tiếp.'
              : error instanceof HamperCommitError && error.code === '42501'
                ? 'Tài khoản hiện không có quyền lưu đơn này.'
                : error instanceof HamperCommitError && ['22003', '22023', '22P02', '23514', '23505'].includes(error.code ?? '')
                  ? 'Một số thông tin chưa hợp lệ. Kiểm tra sản phẩm, số lượng và giá rồi thử lại.'
                  : 'Chưa thể lưu đơn lúc này. Kiểm tra thông tin rồi thử lại.';

      if (knownRejection && pendingCommitRef.current && scopeId && sessionIdRef.current) {
        try {
          await clearDisplayPendingCommitIntent(scopeId, sessionIdRef.current, pendingCommitRef.current.requestId);
          pendingCommitRef.current = null;
        } catch (cleanupError) {
          knownRejection = false;
          console.warn('[Display Hamper] Could not clear rejected pending Save intent.', cleanupError);
          message = 'Chưa thể xác nhận việc lưu. Nội dung vẫn được giữ trên thiết bị; hãy thử kiểm tra lại.';
        }
      }

      if (isRevisionConflict && knownRejection) {
        if (workingContext?.edit) {
          await reconcileEditWithLatest(workingContext);
          return;
        }
        if (workingContext?.supplement) {
          setCommitState({
            status: 'conflict',
            message: 'Đơn đích vừa được thay đổi trên thiết bị khác. Bộ mới bạn đang làm vẫn được giữ; hãy kiểm tra phiên bản mới nhất trước khi bổ sung tiếp.',
            receipt: null,
          });
          return;
        }
      }

      setCommitState({
        status: knownRejection ? 'rejected' : 'unknown',
        message,
        receipt: null,
      });
    } finally {
      commitInFlightRef.current = false;
    }
  };

  const retrySupplementTarget = async () => {
    const supplement = workingContext?.supplement;
    if (!supplement || editLoading) return;
    setEditLoading(true);
    try {
      const latest = await getHamperContext(supplement.contextId);
      if (!latest || latest.customerId !== supplement.customerId) {
        setCommitState({
          status: 'conflict',
          message: 'Đơn đích đã bị xóa hoặc không còn thuộc khách hàng này. Bộ Hamper mới vẫn được giữ trên thiết bị; không thể tự chuyển sang đơn khác.',
          receipt: null,
        });
        return;
      }
      const summary: HamperCustomerContextSummary = {
        contextId: latest.id,
        contextLabel: latest.giftSets[0]?.name ?? supplement.contextLabel,
        requestedHamperQuantity: latest.requestedHamperQuantity,
        budgetPerHamper: latest.budgetPerHamper,
        giftSetCount: latest.giftSets.length,
        physicalHamperCount: latest.giftSets.reduce((sum, giftSet) => sum + giftSet.physicalQuantity, 0),
        productLineCount: latest.giftSets.reduce((sum, giftSet) => sum + giftSet.lines.length, 0),
        revision: latest.revision,
        createdAt: latest.createdAt,
        updatedAt: latest.updatedAt,
      };
      setWorkingContext((current) => current?.supplement ? {
        ...current,
        budgetPerHamper: latest.budgetPerHamper,
        supplement: {
          ...current.supplement,
          baseRevision: latest.revision,
          contextLabel: summary.contextLabel ?? current.supplement.contextLabel,
        },
      } : current);
      setReviewCustomerSelection((current) => current.kind === 'existing'
        ? { ...current, destination: { kind: 'supplement', context: summary } }
        : current);
      setStockAcknowledgementKeys([]);
      setCommitState({
        status: 'idle',
        message: 'Đã tải phiên bản mới nhất của đơn đích. Bộ Hamper bổ sung vẫn được giữ nguyên. Hãy kiểm tra lại nội dung rồi nhấn “Bổ sung vào đơn”.',
        receipt: null,
      });
    } catch {
      setCommitState({
        status: 'conflict',
        message: 'Chưa thể tải phiên bản mới nhất của đơn đích. Bộ Hamper bổ sung vẫn được giữ; hãy thử lại khi có kết nối.',
        receipt: null,
      });
    } finally {
      setEditLoading(false);
    }
  };

  const finishCommittedWorkingContext = async () => {
    if (commitState.status !== 'success') return;
    const committedContextId = commitState.receipt?.contextId;
    const committedRequestId = pendingCommitRef.current?.requestId;
    const cleared = await discardActiveWorkingSession(committedRequestId);
    if (!cleared) {
      setCommitState((current) => ({
        ...current,
        message: 'Đơn đã lưu. Chưa thể dọn giỏ trên thiết bị; hãy nhấn Xong thêm lần nữa. Không cần lưu lại.',
      }));
      return;
    }
    pendingCommitRef.current = null;
    setCommitState({ status: 'idle', message: '', receipt: null });
    setStockAcknowledgementKeys([]);
    setReviewCustomerSelection({ kind: 'none' });
    setReviewCustomerLocked(false);
    await closeDisplayOverlay('review', reviewDialogRef, () => setReviewOpen(false));
    onBack(committedContextId);
  };

  const openScanner = () => {
    if (!scannerAvailable) {
      setScannerNotice('Tính năng quét mã cần dùng thiết bị có camera.');
      return;
    }
    try {
      const request = requestCameraLease(DEFAULT_SCANNER_CAMERA_REQUEST);
      void unlockScannerAudio();
      setCameraLeaseRequest(request);
      setScannerOpen(true);
      setScannerNotice('');
    } catch (error) {
      console.warn('[Display Hamper] Camera request failed.', error);
      setScannerNotice('Không thể mở camera lúc này. Kiểm tra quyền camera rồi thử lại.');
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
        setScannerNotice('Mã vạch này khớp nhiều sản phẩm. Hãy chọn đúng sản phẩm trong danh sách.');
      } else setScannerNotice('Không tìm thấy sản phẩm phù hợp với mã vừa quét. Hãy tìm bằng tên hoặc mã khác.');
    }
  };

  const openReview = async () => {
    captureModalReturnFocus('review');
    setStockAcknowledgementKeys([]);
    const sessionId = sessionIdRef.current;
    if (scopeId && sessionId) {
      try {
        const pending = await readDisplayPendingCommitIntent<unknown>(scopeId, sessionId);
        if (pending) {
          const frozen = normalizeFrozenHamperCommit(pending.payload);
          if (!frozen) {
            throw new HamperCommitError(
              'Lần lưu trước chưa thể kiểm tra an toàn. Đơn được giữ nguyên; hãy nhờ quản lý hỗ trợ.',
              'unknown',
              'PENDING_COMMIT_FORMAT_UNSUPPORTED',
            );
          }
          pendingCommitRef.current = { requestId: pending.requestId, payload: frozen };
          setCommitState({
            status: 'unknown',
            message: 'Đang kiểm tra lần lưu trước. Chưa cần nhấn Lưu thêm lần nữa.',
            receipt: null,
          });
        }
      } catch (error) {
        setCommitState({
          status: 'unknown',
          message: error instanceof Error
            ? 'Chưa thể kiểm tra kết quả lần lưu trước. Hãy thử lại; đơn hiện tại vẫn được giữ.'
            : 'Chưa thể kiểm tra kết quả lần lưu trước. Hãy thử lại; đơn hiện tại vẫn được giữ.',
          receipt: null,
        });
      }
    }
    setReviewOpen(true);
  };

  const basketElement = lines.length > 0 ? (
    <DisplayHamperBasket
      platform={platform}
      locked={['saving', 'resolving', 'unknown', 'success'].includes(commitState.status) || Boolean(pendingCommitRef.current)}
      lines={lines}
      itemCount={activeComposition.itemCount}
      total={activeComposition.total}
      unresolvedCount={unresolvedCount}
      issueCount={issueCount}
      expanded={basketExpanded}
      detailOpen={Boolean(detail)}
      scannerOpen={scannerOpen}
      prefersReducedMotion={prefersReducedMotion}
      onExpandedChange={handleBasketExpandedChange}
      onQuantityChange={changeQuantity}
      onRemove={removeLine}
      onReview={() => { void openReview(); }}
    />
  ) : null;

  return (
    <DisplayHamperPresentationRoot
      platform={platform}
      workingStateReady={workingStateReady}
      savingWorkingState={savingWorkingState}
      lines={lines}
      context={workingContext}
      activeGiftSet={activeGiftSet}
      onCreateGiftSet={createGiftSet}
      onSelectGiftSet={chooseGiftSet}
      onRemoveGiftSet={removeGiftSet}
      onGiftSetQuantityChange={changeGiftSetQuantity}
      commitLocked={['saving', 'resolving', 'unknown', 'success'].includes(commitState.status) || Boolean(pendingCommitRef.current)}
      itemCount={itemCount}
      total={total}
      requestBack={requestBack}
      sessionSwitcherOpen={sessionSwitcherOpen}
      openSessionSwitcher={openSessionSwitcher}
      savedSessions={savedSessions}
      interruptedWorking={interruptedWorking}
      query={query}
      setQuery={setQuery}
      scannerAvailable={scannerAvailable}
      openScanner={openScanner}
      scannerNotice={scannerNotice}
      workingStateError={workingStateError}
      catalogMeta={catalogMeta}
      catalogState={catalogState}
      catalogError={catalogError}
      loadCatalog={loadCatalog}
      results={results}
      resultsRef={resultsRef}
      searchInputRef={searchInputRef}
      openProductDetailFromResult={openProductDetailFromResult}
      addProductToHamper={addProductToHamper}
      basketElement={basketElement}
      sessionSwitcherRef={sessionSwitcherRef}
      reviewDialogRef={reviewDialogRef}
      exitDialogRef={exitDialogRef}
      closeSessionSwitcher={closeSessionSwitcher}
      resumeSavedSession={resumeSavedSession}
      discardInterruptedWorking={discardInterruptedWorking}
      deleteSavedSession={deleteSavedSession}
      deleteAllSavedSessions={deleteAllSavedSessions}
      detail={detail}
      detailBackdropRef={detailBackdropRef}
      detailDialogRef={detailDialogRef}
      closeProductDetail={closeProductDetail}
      detailQuantity={detailQuantity}
      setDetailQuantity={setDetailQuantity}
      addButtonRef={addButtonRef}
      addAccepted={addAccepted}
      detailUnavailable={detailUnavailable}
      addToHamper={addToHamper}
      reviewOpen={reviewOpen}
      reviewProjection={reviewProjection}
      stockReview={stockReview}
      onAcknowledgeStockException={acknowledgeStockException}
      commitState={commitState}
      onCommit={commitWorkingContext}
      onFinishCommit={finishCommittedWorkingContext}
      reviewCustomerSelection={reviewCustomerSelection}
      onReviewCustomerSelectionChange={setReviewCustomerSelection}
      reviewCustomerLocked={reviewCustomerLocked}
      mergeReview={mergeReview}
      onResolveMergeConflict={resolveMergeConflict}
      onRetryEditConflict={() => { void reconcileEditWithLatest(workingContext); }}
      onRetrySupplementConflict={retrySupplementTarget}
      editLoading={editLoading}
      closeReview={closeReview}
      exitPrompt={exitPrompt}
      exitPromptMode={exitPromptMode}
      scopeId={scopeId}
      resolveExitPrompt={resolveExitPrompt}
      scannerOpen={scannerOpen}
      cameraLeaseRequest={cameraLeaseRequest}
      handleScannerDetected={handleScannerDetected}
      closeScanner={closeScanner}
    />
  );
}