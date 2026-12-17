import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { supabaseClient } from '../../auth/services/supabaseClient';
import { HAMPER_CATALOG_CACHE_UPDATED_EVENT } from './hamperCatalogSync';
import {
  getHamperCatalogCache,
  type HamperSavedItemSnapshot,
} from './hamperLocalStore';
import {
  activateWorkingSession, startWorkingSession, abandonWorkingSession, getActiveWorkingSession,
  getWorkingSessionMigrationStatus, getWorkingSession, getWorkingSessionQuarantine, listWorkingSessions,
  restoreWorkingSessionQuarantine, checkpointWorkingSession, updateWorkingSessionContext,
  type WorkingCollection, type WorkingGiftSet, type WorkingSessionRecord, type WorkingSessionQuarantineSummary,
} from './hamperWorkingSession';
import { commitHamperWorkingSession } from './hamperCommitCoordinator';
import {
  captureHamperPriceBaseline,
  getHamperCatalogRowId,
  searchHamperProducts,
  type HamperProduct,
} from './hamperPricing';

type CatalogMeta = { releaseId: string; snapshotDate: string };

function defaultGiftSet(name = 'Bộ quà 01'): WorkingGiftSet {
  return { giftSetId: crypto.randomUUID(), name, setQuantity: 1, lines: [] };
}

function toWorkingError(error: unknown, fallback: string): string {
  const message = error instanceof Error ? error.message : fallback;
  if (message.includes('LOCAL_REVISION_CONFLICT')) return 'công việc chưa xác nhận vừa được thay đổi ở một nơi khác. Đã làm mới danh sách; hãy chọn lại công việc chưa xác nhận trước khi tiếp tục.';
  if (message.includes('COMMIT_INTENT_UNRESOLVED')) return 'Công việc chưa xác nhận đang có thao tác lưu chưa xác định kết quả. Cần khôi phục thao tác đó trước khi chỉnh sửa.';
  return message || fallback;
}

function createCollection(name: string, type: 'display' | 'customer', customer: WorkingCollection['customer']): WorkingCollection {
  return { collectionType: type, name: name.trim(), customer, giftSets: [defaultGiftSet()] };
}

function captureWorkingProductSnapshot(input: {
  lineId: string;
  product: HamperProduct;
  quantityPerSet: number;
  catalogMeta: CatalogMeta | null;
  baseCollectionId: string | null;
}): HamperSavedItemSnapshot {
  const { lineId, product, quantityPerSet, catalogMeta, baseCollectionId } = input;
  if (!catalogMeta?.releaseId || !catalogMeta.snapshotDate) {
    throw new Error('Thiếu Catalog release/snapshot metadata. Không thể tạo Product Line có provenance hợp lệ.');
  }
  if (!product.price.valid || product.price.appliedPrice === null) {
    throw new Error('Không thể ghi snapshot cho Product Line chưa xác định được giá.');
  }
  return {
    id: lineId,
    // Legacy local type compatibility only. New unsaved Collections have no server ID yet.
    // This field is excluded when building the nested Collection RPC payload.
    hamper_id: baseCollectionId ?? '',
    goldcode: product.goldcode,
    barcode: product.barcode,
    product_name: product.name,
    image_url: product.imageUrl,
    quantity: quantityPerSet,
    applied_price: product.price.appliedPrice,
    regular_price: product.price.regularPrice,
    promotion_label: product.price.promotionLabel,
    raw_display_price: product.displayPriceRaw,
    snapshot_release_id: catalogMeta.releaseId,
    snapshot_date: catalogMeta.snapshotDate,
  };
}

export function useHamperCatalogWorkingSession() {
  const [userId, setUserId] = useState<string | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [catalog, setCatalog] = useState<HamperProduct[]>([]);
  const [catalogMeta, setCatalogMeta] = useState<CatalogMeta | null>(null);
  const [workingSessions, setWorkingSessions] = useState<WorkingSessionRecord[]>([]);
  const [quarantinedSessions, setQuarantinedSessions] = useState<WorkingSessionQuarantineSummary[]>([]);
  const [activeSession, setActiveSession] = useState<WorkingSessionRecord | null>(null);
  const [selectedGiftSetId, setSelectedGiftSetIdState] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [detailProduct, setDetailProduct] = useState<HamperProduct | null>(null);
  const [pendingQuantity, setPendingQuantity] = useState(1);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [catalogReady, setCatalogReady] = useState(false);
  const [sessionsReady, setSessionsReady] = useState(false);
  const [authGeneration, setAuthGeneration] = useState(0);
  const [workingPanelOpen, setWorkingPanelOpen] = useState(false);
  const [destinationOpen, setDestinationOpen] = useState(false);
  const [pendingProduct, setPendingProduct] = useState<HamperProduct | null>(null);
  const [migrationWarning, setMigrationWarning] = useState('');
  const operationRef = useRef(false);
  const sessionLoadSequenceRef = useRef(0);
  const currentOwnerIdRef = useRef<string | null>(null);
  const authStateSequenceRef = useRef(0);
  const sessionMigrationNoticeShownRef = useRef(false);

  const refreshCatalog = useCallback(async () => {
    try {
      const cached = await getHamperCatalogCache();
      if (!cached) return;
      setCatalog(cached.products);
      setCatalogMeta({ releaseId: cached.releaseId, snapshotDate: cached.snapshotDate });
      setCatalogReady(true);
    } catch (cause) {
      console.warn('[Hamper] Could not read last-known-good catalog.', cause);
    }
  }, []);

  const refreshWorkingSessions = useCallback(async (ownerId = userId) => {
    if (ownerId !== currentOwnerIdRef.current) return;
    const sequence = ++sessionLoadSequenceRef.current;
    if (!ownerId) { setWorkingSessions([]); setQuarantinedSessions([]); setActiveSession(null); setSelectedGiftSetIdState(null); setSessionsReady(true); return; }
    try {
      const [library, activeRecord, migration] = await Promise.all([
        listWorkingSessions(ownerId),
        getActiveWorkingSession(ownerId),
        getWorkingSessionMigrationStatus(ownerId),
      ]);
      if (sequence !== sessionLoadSequenceRef.current || ownerId !== currentOwnerIdRef.current) return;
      setWorkingSessions(library.sessions);
      setQuarantinedSessions(library.quarantinedSessions);
      setActiveSession((current) => activeRecord ?? (current ? library.sessions.find((session) => session.workingSessionId === current.workingSessionId) ?? null : null));
      if (activeRecord) setSelectedGiftSetIdState(activeRecord.lastSelectedGiftSetId && activeRecord.collection.giftSets.some((set) => set.giftSetId === activeRecord.lastSelectedGiftSetId)
        ? activeRecord.lastSelectedGiftSetId
        : activeRecord.collection.giftSets[0]?.giftSetId ?? null);
      if (migration?.status === 'needs-recovery') {
        setMigrationWarning('Có công việc chưa xác nhận cũ cần khôi phục. Dữ liệu gốc vẫn được giữ nguyên; chưa tự động ghi đè.');
      } else if (migration?.status === 'migrated' && migration.migratedWorkingSessionId && !sessionMigrationNoticeShownRef.current) {
        sessionMigrationNoticeShownRef.current = true;
        setNotice('Đã khôi phục công việc chưa xác nhận trước đây vào danh sách công việc cần tiếp tục trên thiết bị.');
      }
    } catch (cause) {
      if (sequence === sessionLoadSequenceRef.current && ownerId === currentOwnerIdRef.current) setError(cause instanceof Error ? cause.message : 'Không thể đọc danh sách công việc cần tiếp tục.');
    } finally {
      if (sequence === sessionLoadSequenceRef.current && ownerId === currentOwnerIdRef.current) setSessionsReady(true);
    }
  }, [userId]);

  useEffect(() => {
    let alive = true;
    const client = supabaseClient;
    if (!client) { setAuthReady(true); return () => { alive = false; }; }
    const initialAuthSequence = authStateSequenceRef.current;
    void client.auth.getSession().then(({ data, error: sessionError }) => {
      if (!alive) return;
      if (sessionError) setError('Không thể xác định phiên nhân viên. Hãy đăng nhập lại.');
      if (authStateSequenceRef.current === initialAuthSequence) {
        currentOwnerIdRef.current = data.session?.user.id ?? null;
        setUserId(currentOwnerIdRef.current);
      }
      setAuthReady(true);
    });
    const { data } = client.auth.onAuthStateChange((_event, session) => {
      if (!alive) return;
      authStateSequenceRef.current += 1;
      const nextOwnerId = session?.user.id ?? null;
      const ownerChanged = currentOwnerIdRef.current !== nextOwnerId;
      currentOwnerIdRef.current = nextOwnerId;
      setAuthReady(true);
      // Token refreshes and same-owner SIGNED_IN events are not account switches.
      // Preserve the employee's active Working Session and open ED surface across sibling tabs.
      if (!ownerChanged) return;
      sessionLoadSequenceRef.current += 1;
      setUserId(nextOwnerId);
      setSessionsReady(false);
      setWorkingSessions([]);
      setQuarantinedSessions([]);
      setActiveSession(null);
      setSelectedGiftSetIdState(null);
      setDetailProduct(null);
      setPendingProduct(null);
      setPendingQuantity(1);
      setDestinationOpen(false);
      setWorkingPanelOpen(false);
      setError('');
      setNotice('');
      setMigrationWarning('');
      sessionMigrationNoticeShownRef.current = false;
      // Force a new owner-scoped read even if rapid auth events batch back to the same userId.
      setAuthGeneration((generation) => generation + 1);
    });
    return () => { alive = false; data.subscription.unsubscribe(); };
  }, []);

  useEffect(() => {
    let alive = true;
    void refreshCatalog();
    const handleUpdate = () => { if (alive) void refreshCatalog(); };
    window.addEventListener(HAMPER_CATALOG_CACHE_UPDATED_EVENT, handleUpdate);
    return () => {
      alive = false;
      window.removeEventListener(HAMPER_CATALOG_CACHE_UPDATED_EVENT, handleUpdate);
    };
  }, [refreshCatalog]);

  useEffect(() => {
    if (!authReady) return;
    void refreshWorkingSessions(userId);
  }, [authReady, userId, refreshWorkingSessions, authGeneration]);

  const results = useMemo(
    () => searchHamperProducts(catalog, query, 60),
    [catalog, query],
  );

  const openProduct = useCallback((product: HamperProduct) => {
    setWorkingPanelOpen(false);
    setPendingProduct(product);
    setPendingQuantity(1);
    setDetailProduct(product);
  }, []);

  const closeProduct = useCallback(() => {
    setDetailProduct(null);
    setPendingQuantity(1);
  }, []);

  const persistExistingWorkingSession = useCallback(async (
    session: WorkingSessionRecord,
    collection: WorkingCollection,
    giftSetId: string,
    product: HamperProduct,
    quantityPerSet: number,
  ) => {
    const ownerId = userId;
    if (!ownerId || currentOwnerIdRef.current !== ownerId) throw new Error('Phiên nhân viên không hợp lệ. Hãy đăng nhập lại.');
    const set = collection.giftSets.find((item) => item.giftSetId === giftSetId);
    if (!set) throw new Error('Bộ quà đích không còn tồn tại. Hãy chọn lại đích đến.');
    const rowId = getHamperCatalogRowId(product, catalog);
    const existing = set.lines.find((line) => line.catalogRowId === rowId);
    if (existing && existing.quantityPerSet + quantityPerSet > 999) {
      throw new Error('Số lượng tối đa của một dòng là 999.');
    }
    const nextCollection: WorkingCollection = {
      ...collection,
      giftSets: collection.giftSets.map((item) => item.giftSetId !== giftSetId ? item : {
        ...item,
        lines: existing
          ? item.lines.map((line) => line.lineId === existing.lineId
            ? {
                ...line,
                quantityPerSet: Math.min(999, line.quantityPerSet + quantityPerSet),
                // Preserve the original captured price/provenance when quantity is increased.
                // A missing legacy snapshot is populated once from the current validated catalog row.
                savedItem: line.savedItem
                  ? { ...line.savedItem, quantity: Math.min(999, line.quantityPerSet + quantityPerSet) }
                  : captureWorkingProductSnapshot({
                      lineId: line.lineId,
                      product,
                      quantityPerSet: Math.min(999, line.quantityPerSet + quantityPerSet),
                      catalogMeta,
                      baseCollectionId: session.baseCollectionId,
                    }),
              }
            : line)
          : (() => {
              const lineId = crypto.randomUUID();
              return [...item.lines, {
                lineId,
                goldcode: product.goldcode,
                barcode: product.barcode,
                catalogRowId: rowId,
                catalogIdentityMode: product.catalogIdentityMode,
                quantityPerSet,
                savedItem: captureWorkingProductSnapshot({
                  lineId, product, quantityPerSet, catalogMeta, baseCollectionId: session.baseCollectionId,
                }),
                priceBaseline: captureHamperPriceBaseline(product, catalogMeta?.releaseId ?? '', catalogMeta?.snapshotDate ?? ''),
              }];
            })(),
      }),
    };
    const saved = await checkpointWorkingSession({
      ownerId,
      workingSessionId: session.workingSessionId,
      expectedLocalRevision: session.localRevision,
      collection: nextCollection,
      lastSelectedGiftSetId: giftSetId,
    });
    await activateWorkingSession(ownerId, saved.workingSessionId);
    if (currentOwnerIdRef.current !== ownerId) return;
    setActiveSession(saved);
    setSelectedGiftSetIdState(giftSetId);
    await refreshWorkingSessions(ownerId);
    if (currentOwnerIdRef.current === ownerId) setNotice('Đã thêm sản phẩm vào ' + set.name + '. Công việc chưa xác nhận được lưu trên thiết bị này.');
  }, [catalog, catalogMeta, currentOwnerIdRef, refreshWorkingSessions, userId]);

  const addToDestination = useCallback(async (input: {
    workingSessionId?: string;
    giftSetId?: string;
    createType?: 'display' | 'customer';
    collectionName?: string;
    customer?: WorkingCollection['customer'];
    giftSetName?: string;
  }): Promise<boolean> => {
    if (!pendingProduct || operationRef.current) return false;
    const ownerId = userId;
    if (!ownerId || currentOwnerIdRef.current !== ownerId) { setError('Cần phiên đăng nhập nhân viên hợp lệ để tạo công việc chưa xác nhận.'); return false; }
    const product = pendingProduct;
    if (!product.price.valid || product.price.appliedPrice === null || product.catalogIdentityAmbiguous) {
      setError('Sản phẩm chưa đủ thông tin giá hoặc danh tính để thêm an toàn.');
      return false;
    }
    if (!Number.isSafeInteger(pendingQuantity) || pendingQuantity < 1 || pendingQuantity > 999) {
      setError('Số lượng trong một bộ phải là số nguyên dương, tối đa 999.');
      return false;
    }
    operationRef.current = true;
    setBusy(true);
    setError('');
    try {
      if (input.createType) {
        if (!input.collectionName?.trim()) throw new Error('Vui lòng nhập tên bộ quà.');
        const collection = createCollection(input.collectionName, input.createType, input.createType === 'customer' ? input.customer ?? null : null);
        const firstSet = collection.giftSets[0];
        firstSet.name = input.giftSetName?.trim() || 'Bộ quà 01';
        const lineId = crypto.randomUUID();
        firstSet.lines.push({
          lineId,
          goldcode: product.goldcode,
          barcode: product.barcode,
          catalogRowId: getHamperCatalogRowId(product, catalog),
          catalogIdentityMode: product.catalogIdentityMode,
          quantityPerSet: pendingQuantity,
          savedItem: captureWorkingProductSnapshot({
            lineId, product, quantityPerSet: pendingQuantity, catalogMeta, baseCollectionId: null,
          }),
          priceBaseline: captureHamperPriceBaseline(product, catalogMeta?.releaseId ?? '', catalogMeta?.snapshotDate ?? ''),
        });
        const created = await startWorkingSession({ ownerId, collection });
        if (currentOwnerIdRef.current !== ownerId) return false;
        setActiveSession(created);
        setSelectedGiftSetIdState(firstSet.giftSetId);
        await refreshWorkingSessions(ownerId);
        if (currentOwnerIdRef.current === ownerId) setNotice('Đã tạo công việc chưa xác nhận và thêm sản phẩm đầu tiên. Công việc chưa xác nhận chỉ lưu trên thiết bị này.');
      } else if (input.workingSessionId) {
        const session = workingSessions.find((item) => item.workingSessionId === input.workingSessionId) ??
          await getWorkingSession(ownerId, input.workingSessionId!);
        if (!session) throw new Error('Không tìm thấy công việc chưa xác nhận được chọn.');
        if (session.commitIntent) throw new Error('COMMIT_INTENT_UNRESOLVED');
        let collection = session.collection;
        let targetId = input.giftSetId;
        if (!targetId) {
          const firstSet = defaultGiftSet();
          collection = { ...collection, giftSets: [...collection.giftSets, firstSet] };
          targetId = firstSet.giftSetId;
        }
        await persistExistingWorkingSession(session, collection, targetId, product, pendingQuantity);
      } else {
        throw new Error('Chưa xác định bộ quà đích.');
      }
      if (currentOwnerIdRef.current !== ownerId) return false;
      setDestinationOpen(false);
      setWorkingPanelOpen(true);
      closeProduct();
      await refreshWorkingSessions(ownerId);
      return true;
    } catch (cause) {
      if (currentOwnerIdRef.current !== ownerId) return false;
      const rawMessage = cause instanceof Error ? cause.message : '';
      if (rawMessage.includes('LOCAL_REVISION_CONFLICT')) await refreshWorkingSessions(ownerId);
      const message = toWorkingError(cause, 'Không thể lưu sản phẩm vào công việc chưa xác nhận.');
      if (currentOwnerIdRef.current === ownerId) setError(message);
      return false;
    } finally {
      operationRef.current = false;
      setBusy(false);
    }
  }, [catalog, catalogMeta, closeProduct, currentOwnerIdRef, workingSessions, pendingProduct, pendingQuantity, persistExistingWorkingSession, refreshWorkingSessions, userId]);

  const requestAdd = useCallback((product: HamperProduct) => {
    setPendingProduct(product);
    setDestinationOpen(true);
  }, []);

  const resumeWorkingSession = useCallback(async (workingSessionId: string): Promise<WorkingSessionRecord | null> => {
    const ownerId = userId;
    if (!ownerId || currentOwnerIdRef.current !== ownerId) return null;
    try {
      await activateWorkingSession(ownerId, workingSessionId);
      const session = await getWorkingSession(ownerId, workingSessionId);
      if (!session) throw new Error('Không tìm thấy công việc chưa xác nhận.');
      if (currentOwnerIdRef.current !== ownerId) return null;
      setWorkingSessions((current) => current.map((item) => item.workingSessionId === workingSessionId ? session : item));
      setActiveSession(session);
      setSelectedGiftSetIdState(session.lastSelectedGiftSetId && session.collection.giftSets.some((set) => set.giftSetId === session.lastSelectedGiftSetId)
        ? session.lastSelectedGiftSetId
        : session.collection.giftSets[0]?.giftSetId ?? null);
      setWorkingPanelOpen(true);
      return session;
    } catch (cause) {
      if (currentOwnerIdRef.current === ownerId) setError(cause instanceof Error ? cause.message : 'Không thể mở công việc chưa xác nhận.');
      return null;
    }
  }, [currentOwnerIdRef, userId]);

  const abandonWorkingSessionFromUI = useCallback(async (workingSessionId: string): Promise<boolean> => {
    const ownerId = userId;
    if (!ownerId || currentOwnerIdRef.current !== ownerId) return false;
    const session = workingSessions.find((item) => item.workingSessionId === workingSessionId);
    if (!session) { setError('Không tìm thấy công việc chưa xác nhận trong danh sách tiếp tục hiện tại. Hãy làm mới trước khi bỏ công việc.'); return false; }
    if (session.commitIntent) { setError('Công việc chưa xác nhận đang có giao dịch lưu chưa xác định; không thể xóa.'); return false; }
    try {
      await abandonWorkingSession(ownerId, workingSessionId, session.localRevision);
      if (currentOwnerIdRef.current !== ownerId) return false;
      setWorkingSessions((current) => current.filter((item) => item.workingSessionId !== workingSessionId));
      if (activeSession?.workingSessionId === workingSessionId) setActiveSession(null);
      return true;
    } catch (cause) {
      if (currentOwnerIdRef.current === ownerId) {
        if (cause instanceof Error && cause.message.includes('LOCAL_REVISION_CONFLICT')) await refreshWorkingSessions(ownerId);
        setError(toWorkingError(cause, 'Không thể xóa công việc chưa xác nhận.'));
      }
      return false;
    }
  }, [activeSession, currentOwnerIdRef, workingSessions, refreshWorkingSessions, userId]);

  const commitActiveWorkingSession = useCallback(async () => {
    const ownerId = userId;
    const session = activeSession;
    if (!ownerId || !session || !supabaseClient || currentOwnerIdRef.current !== ownerId || operationRef.current || busy) return null;
    operationRef.current = true;
    setBusy(true);
    setError('');
    try {
      const result = await commitHamperWorkingSession({ client: supabaseClient, ownerId, workingSessionId: session.workingSessionId });
      if (currentOwnerIdRef.current !== ownerId) return null;
      setNotice(result.status === 'committed'
        ? (result.workingSessionRemoved ? 'Đã xác nhận và lưu Bộ quà.' : 'Bộ quà đã được xác nhận; dữ liệu phục hồi cục bộ được giữ lại.')
        : 'Bộ quà đã có phiên bản mới hơn trên hệ thống. Công việc cục bộ được giữ để đối chiếu.');
      await refreshWorkingSessions(ownerId);
      if (result.status === 'committed' && result.workingSessionRemoved) {
        setActiveSession(null);
        setWorkingPanelOpen(false);
      }
      return result;
    } catch (cause) {
      if (currentOwnerIdRef.current === ownerId) {
        setError(toWorkingError(cause, 'Không thể xác nhận Bộ quà. Công việc vẫn được bảo toàn để tiếp tục.'));
        await refreshWorkingSessions(ownerId);
      }
      return null;
    } finally {
      operationRef.current = false;
      setBusy(false);
    }
  }, [activeSession, busy, currentOwnerIdRef, refreshWorkingSessions, userId]);

  const readQuarantinedWorkingSession = useCallback(async (quarantineId: string) => {
    const ownerId = userId;
    if (!ownerId || currentOwnerIdRef.current !== ownerId) return undefined;
    return getWorkingSessionQuarantine(ownerId, quarantineId);
  }, [currentOwnerIdRef, userId]);

  const restoreQuarantinedWorkingSession = useCallback(async (quarantineId: string) => {
    const ownerId = userId;
    if (!ownerId || currentOwnerIdRef.current !== ownerId) return null;
    try {
      const restored = await restoreWorkingSessionQuarantine(ownerId, quarantineId);
      if (currentOwnerIdRef.current !== ownerId) return null;
      setActiveSession(restored);
      setSelectedGiftSetIdState(restored.lastSelectedGiftSetId ?? restored.collection.giftSets[0]?.giftSetId ?? null);
      await refreshWorkingSessions(ownerId);
      if (currentOwnerIdRef.current === ownerId) setNotice('Đã khôi phục công việc chưa xác nhận vào danh sách công việc cần tiếp tục trên thiết bị này.');
      return restored;
    } catch (cause) {
      if (currentOwnerIdRef.current === ownerId) setError(cause instanceof Error ? cause.message : 'Không thể khôi phục công việc chưa xác nhận.');
      return null;
    }
  }, [currentOwnerIdRef, refreshWorkingSessions, userId]);

  const selectGiftSet = useCallback((giftSetId: string) => {
    setSelectedGiftSetIdState(giftSetId);
    const ownerId = userId;
    if (!activeSession || !ownerId || currentOwnerIdRef.current !== ownerId ||
        !activeSession.collection.giftSets.some((set) => set.giftSetId === giftSetId)) return;
    void updateWorkingSessionContext({
      ownerId,
      workingSessionId: activeSession.workingSessionId,
      expectedLocalRevision: activeSession.localRevision,
      selectedGiftSetId: giftSetId,
    }).then((updated) => {
      if (currentOwnerIdRef.current !== ownerId) return;
      setActiveSession(updated);
      setWorkingSessions((current) => current.map((item) => item.workingSessionId === updated.workingSessionId ? updated : item));
    }).catch((cause) => {
      if (currentOwnerIdRef.current === ownerId) {
        setError(toWorkingError(cause, 'Không thể lưu vị trí bộ quà đang mở.'));
        void refreshWorkingSessions(ownerId);
      }
    });
  }, [activeSession, currentOwnerIdRef, refreshWorkingSessions, userId]);

  const updateWorkingCollection = useCallback(async (collection: WorkingCollection) => {
    const ownerId = userId;
    if (!activeSession || !ownerId || currentOwnerIdRef.current !== ownerId || busy || operationRef.current) return;
    if (activeSession.commitIntent) { setError('Công việc chưa xác nhận đang có thao tác lưu chưa xác định kết quả. Cần khôi phục trước khi chỉnh sửa.'); return; }
    operationRef.current = true;
    setBusy(true);
    try {
      const saved = await checkpointWorkingSession({
        ownerId,
        workingSessionId: activeSession.workingSessionId,
        expectedLocalRevision: activeSession.localRevision,
        collection,
      });
      if (currentOwnerIdRef.current !== ownerId) return;
      setActiveSession(saved);
      await refreshWorkingSessions(ownerId);
    } catch (cause) {
      if (currentOwnerIdRef.current === ownerId) {
        setError(toWorkingError(cause, 'Không thể lưu thay đổi công việc chưa xác nhận.'));
        await refreshWorkingSessions(ownerId);
      }
    } finally {
      operationRef.current = false;
      setBusy(false);
    }
  }, [activeSession, busy, currentOwnerIdRef, refreshWorkingSessions, userId]);

  const selectedGiftSet = activeSession?.collection.giftSets.find((item) => item.giftSetId === selectedGiftSetId) ?? null;

  return {
    userId, authReady, catalog, catalogMeta, catalogReady, results, query, setQuery,
    workingSessions, quarantinedSessions, activeSession, selectedGiftSet, selectedGiftSetId, setSelectedGiftSetId: selectGiftSet,
    detailProduct, pendingQuantity, setPendingQuantity, openProduct, closeProduct,
    destinationOpen, setDestinationOpen, pendingProduct, requestAdd, addToDestination,
    busy, error, setError, notice, setNotice, sessionsReady, workingPanelOpen, setWorkingPanelOpen,
    migrationWarning, refreshWorkingSessions, resumeWorkingSession, abandonWorkingSessionFromUI, readQuarantinedWorkingSession, restoreQuarantinedWorkingSession, updateWorkingCollection, commitActiveWorkingSession,
  };
}
