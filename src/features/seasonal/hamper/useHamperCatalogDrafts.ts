import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { supabaseClient } from '../../auth/services/supabaseClient';
import { HAMPER_CATALOG_CACHE_UPDATED_EVENT } from './hamperCatalogSync';
import {
  getHamperCatalogCache,
} from './hamperLocalStore';
import {
  activateHamperWorkingDraft,
  createHamperWorkingDraft,
  deleteHamperWorkingDraft,
  getActiveHamperWorkingDraft,
  getHamperDraftMigrationStatus,
  getHamperWorkingDraft,
  getHamperQuarantinedDraft,
  listHamperDraftLibrary,
  renameHamperWorkingDraft,
  restoreHamperQuarantinedDraft,
  saveHamperWorkingDraft,
  updateHamperWorkingDraftContext,
  type HamperDraftCollection,
  type HamperDraftGiftSet,
  type HamperDraftRecord,
  type HamperQuarantinedDraftSummary,
} from './hamperDraftStore';
import {
  captureHamperPriceBaseline,
  getHamperCatalogRowId,
  searchHamperProducts,
  type HamperProduct,
} from './hamperPricing';

type CatalogMeta = { releaseId: string; snapshotDate: string };

function defaultGiftSet(name = 'Bộ quà 01'): HamperDraftGiftSet {
  return { giftSetId: crypto.randomUUID(), name, setQuantity: 1, lines: [] };
}

function toDraftError(error: unknown, fallback: string): string {
  const message = error instanceof Error ? error.message : fallback;
  if (message.includes('LOCAL_REVISION_CONFLICT')) return 'Bản nháp vừa được thay đổi ở một nơi khác. Đã làm mới danh sách; hãy chọn lại bản nháp trước khi tiếp tục.';
  if (message.includes('COMMIT_INTENT_UNRESOLVED')) return 'Bản nháp đang có thao tác lưu chưa xác định kết quả. Cần khôi phục thao tác đó trước khi chỉnh sửa.';
  return message || fallback;
}

function createCollection(name: string, type: 'display' | 'customer', customer: HamperDraftCollection['customer']): HamperDraftCollection {
  return { collectionType: type, name: name.trim(), customer, giftSets: [defaultGiftSet()] };
}

export function useHamperCatalogDrafts() {
  const [userId, setUserId] = useState<string | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [catalog, setCatalog] = useState<HamperProduct[]>([]);
  const [catalogMeta, setCatalogMeta] = useState<CatalogMeta | null>(null);
  const [drafts, setDrafts] = useState<HamperDraftRecord[]>([]);
  const [quarantinedDrafts, setQuarantinedDrafts] = useState<HamperQuarantinedDraftSummary[]>([]);
  const [activeDraft, setActiveDraft] = useState<HamperDraftRecord | null>(null);
  const [selectedGiftSetId, setSelectedGiftSetIdState] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [detailProduct, setDetailProduct] = useState<HamperProduct | null>(null);
  const [pendingQuantity, setPendingQuantity] = useState(1);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [catalogReady, setCatalogReady] = useState(false);
  const [draftsReady, setDraftsReady] = useState(false);
  const [authGeneration, setAuthGeneration] = useState(0);
  const [draftPanelOpen, setDraftPanelOpen] = useState(false);
  const [destinationOpen, setDestinationOpen] = useState(false);
  const [pendingProduct, setPendingProduct] = useState<HamperProduct | null>(null);
  const [migrationWarning, setMigrationWarning] = useState('');
  const operationRef = useRef(false);
  const draftLoadSequenceRef = useRef(0);
  const currentOwnerIdRef = useRef<string | null>(null);
  const authStateSequenceRef = useRef(0);
  const migrationNoticeShownRef = useRef(false);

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

  const refreshDrafts = useCallback(async (ownerId = userId) => {
    if (ownerId !== currentOwnerIdRef.current) return;
    const sequence = ++draftLoadSequenceRef.current;
    if (!ownerId) { setDrafts([]); setQuarantinedDrafts([]); setActiveDraft(null); setSelectedGiftSetIdState(null); setDraftsReady(true); return; }
    try {
      const [library, activeRecord, migration] = await Promise.all([
        listHamperDraftLibrary(ownerId),
        getActiveHamperWorkingDraft(ownerId),
        getHamperDraftMigrationStatus(ownerId),
      ]);
      if (sequence !== draftLoadSequenceRef.current || ownerId !== currentOwnerIdRef.current) return;
      setDrafts(library.drafts);
      setQuarantinedDrafts(library.quarantined);
      setActiveDraft((current) => activeRecord ?? (current ? library.drafts.find((draft) => draft.draftId === current.draftId) ?? null : null));
      if (activeRecord) setSelectedGiftSetIdState(activeRecord.lastSelectedGiftSetId && activeRecord.collection.giftSets.some((set) => set.giftSetId === activeRecord.lastSelectedGiftSetId)
        ? activeRecord.lastSelectedGiftSetId
        : activeRecord.collection.giftSets[0]?.giftSetId ?? null);
      if (migration?.status === 'needs-recovery') {
        setMigrationWarning('Có bản nháp cũ cần khôi phục. Dữ liệu gốc vẫn được giữ nguyên; chưa tự động ghi đè.');
      } else if (migration?.status === 'migrated' && migration.migratedDraftId && !migrationNoticeShownRef.current) {
        migrationNoticeShownRef.current = true;
        setNotice('Đã khôi phục bản nháp trước đây vào thư viện bản nháp trên thiết bị.');
      }
    } catch (cause) {
      if (sequence === draftLoadSequenceRef.current && ownerId === currentOwnerIdRef.current) setError(cause instanceof Error ? cause.message : 'Không thể đọc thư viện bản nháp.');
    } finally {
      if (sequence === draftLoadSequenceRef.current && ownerId === currentOwnerIdRef.current) setDraftsReady(true);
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
      // Preserve the employee's active Draft and open ED surface across sibling tabs.
      if (!ownerChanged) return;
      draftLoadSequenceRef.current += 1;
      setUserId(nextOwnerId);
      setDraftsReady(false);
      setDrafts([]);
      setQuarantinedDrafts([]);
      setActiveDraft(null);
      setSelectedGiftSetIdState(null);
      setDetailProduct(null);
      setPendingProduct(null);
      setPendingQuantity(1);
      setDestinationOpen(false);
      setDraftPanelOpen(false);
      setError('');
      setNotice('');
      setMigrationWarning('');
      migrationNoticeShownRef.current = false;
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
    void refreshDrafts(userId);
  }, [authReady, userId, refreshDrafts, authGeneration]);

  const results = useMemo(
    () => searchHamperProducts(catalog, query, 60),
    [catalog, query],
  );

  const openProduct = useCallback((product: HamperProduct) => {
    setDraftPanelOpen(false);
    setPendingProduct(product);
    setPendingQuantity(1);
    setDetailProduct(product);
  }, []);

  const closeProduct = useCallback(() => {
    setDetailProduct(null);
    setPendingQuantity(1);
  }, []);

  const persistExistingDraft = useCallback(async (
    draft: HamperDraftRecord,
    collection: HamperDraftCollection,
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
    const nextCollection: HamperDraftCollection = {
      ...collection,
      giftSets: collection.giftSets.map((item) => item.giftSetId !== giftSetId ? item : {
        ...item,
        lines: existing
          ? item.lines.map((line) => line.lineId === existing.lineId
            ? { ...line, quantityPerSet: Math.min(999, line.quantityPerSet + quantityPerSet) }
            : line)
          : [...item.lines, {
            lineId: crypto.randomUUID(),
            goldcode: product.goldcode,
            barcode: product.barcode,
            catalogRowId: rowId,
            catalogIdentityMode: product.catalogIdentityMode,
            quantityPerSet,
            priceBaseline: captureHamperPriceBaseline(product, catalogMeta?.releaseId ?? '', catalogMeta?.snapshotDate ?? ''),
          }],
      }),
    };
    const saved = await saveHamperWorkingDraft({
      ownerId,
      draftId: draft.draftId,
      expectedLocalRevision: draft.localRevision,
      collection: nextCollection,
    });
    const contextual = await updateHamperWorkingDraftContext({
      ownerId,
      draftId: saved.draftId,
      expectedLocalRevision: saved.localRevision,
      selectedGiftSetId: giftSetId,
    });
    await activateHamperWorkingDraft(ownerId, contextual.draftId);
    if (currentOwnerIdRef.current !== ownerId) return;
    setActiveDraft(contextual);
    setSelectedGiftSetIdState(giftSetId);
    await refreshDrafts(ownerId);
    if (currentOwnerIdRef.current === ownerId) setNotice('Đã thêm sản phẩm vào ' + set.name + '. Bản nháp được lưu trên thiết bị này.');
  }, [catalog, catalogMeta, currentOwnerIdRef, refreshDrafts, userId]);

  const addToDestination = useCallback(async (input: {
    draftId?: string;
    giftSetId?: string;
    createType?: 'display' | 'customer';
    collectionName?: string;
    customer?: HamperDraftCollection['customer'];
    giftSetName?: string;
  }): Promise<boolean> => {
    if (!pendingProduct || operationRef.current) return false;
    const ownerId = userId;
    if (!ownerId || currentOwnerIdRef.current !== ownerId) { setError('Cần phiên đăng nhập nhân viên hợp lệ để tạo bản nháp.'); return false; }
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
        firstSet.lines.push({
          lineId: crypto.randomUUID(),
          goldcode: product.goldcode,
          barcode: product.barcode,
          catalogRowId: getHamperCatalogRowId(product, catalog),
          catalogIdentityMode: product.catalogIdentityMode,
          quantityPerSet: pendingQuantity,
          priceBaseline: captureHamperPriceBaseline(product, catalogMeta?.releaseId ?? '', catalogMeta?.snapshotDate ?? ''),
        });
        const created = await createHamperWorkingDraft({ ownerId, collection });
        if (currentOwnerIdRef.current !== ownerId) return false;
        setActiveDraft(created);
        setSelectedGiftSetIdState(firstSet.giftSetId);
        await refreshDrafts(ownerId);
        if (currentOwnerIdRef.current === ownerId) setNotice('Đã tạo bản nháp và thêm sản phẩm đầu tiên. Bản nháp chỉ lưu trên thiết bị này.');
      } else if (input.draftId) {
        const draft = drafts.find((item) => item.draftId === input.draftId) ??
          await import('./hamperDraftStore').then(({ getHamperWorkingDraft }) => getHamperWorkingDraft(ownerId, input.draftId!));
        if (!draft) throw new Error('Không tìm thấy bản nháp được chọn.');
        if (draft.commitIntent) throw new Error('COMMIT_INTENT_UNRESOLVED');
        let collection = draft.collection;
        let targetId = input.giftSetId;
        if (!targetId) {
          const firstSet = defaultGiftSet();
          collection = { ...collection, giftSets: [...collection.giftSets, firstSet] };
          targetId = firstSet.giftSetId;
        }
        await persistExistingDraft(draft, collection, targetId, product, pendingQuantity);
      } else {
        throw new Error('Chưa xác định bộ quà đích.');
      }
      if (currentOwnerIdRef.current !== ownerId) return false;
      setDestinationOpen(false);
      setDraftPanelOpen(true);
      closeProduct();
      await refreshDrafts(ownerId);
      return true;
    } catch (cause) {
      if (currentOwnerIdRef.current !== ownerId) return false;
      const rawMessage = cause instanceof Error ? cause.message : '';
      if (rawMessage.includes('LOCAL_REVISION_CONFLICT')) await refreshDrafts(ownerId);
      const message = toDraftError(cause, 'Không thể lưu sản phẩm vào bản nháp.');
      if (currentOwnerIdRef.current === ownerId) setError(message);
      return false;
    } finally {
      operationRef.current = false;
      setBusy(false);
    }
  }, [catalog, catalogMeta, closeProduct, currentOwnerIdRef, drafts, pendingProduct, pendingQuantity, persistExistingDraft, refreshDrafts, userId]);

  const requestAdd = useCallback((product: HamperProduct) => {
    setPendingProduct(product);
    setDestinationOpen(true);
  }, []);

  const resumeDraft = useCallback(async (draftId: string): Promise<HamperDraftRecord | null> => {
    const ownerId = userId;
    if (!ownerId || currentOwnerIdRef.current !== ownerId) return null;
    try {
      await activateHamperWorkingDraft(ownerId, draftId);
      const draft = await getHamperWorkingDraft(ownerId, draftId);
      if (!draft) throw new Error('Không tìm thấy bản nháp.');
      if (currentOwnerIdRef.current !== ownerId) return null;
      setDrafts((current) => current.map((item) => item.draftId === draftId ? draft : item));
      setActiveDraft(draft);
      setSelectedGiftSetIdState(draft.lastSelectedGiftSetId && draft.collection.giftSets.some((set) => set.giftSetId === draft.lastSelectedGiftSetId)
        ? draft.lastSelectedGiftSetId
        : draft.collection.giftSets[0]?.giftSetId ?? null);
      setDraftPanelOpen(true);
      return draft;
    } catch (cause) {
      if (currentOwnerIdRef.current === ownerId) setError(cause instanceof Error ? cause.message : 'Không thể mở bản nháp.');
      return null;
    }
  }, [currentOwnerIdRef, userId]);

  const removeDraft = useCallback(async (draftId: string): Promise<boolean> => {
    const ownerId = userId;
    if (!ownerId || currentOwnerIdRef.current !== ownerId) return false;
    const draft = drafts.find((item) => item.draftId === draftId);
    if (!draft) { setError('Không tìm thấy bản nháp trong thư viện hiện tại. Hãy làm mới trước khi xóa.'); return false; }
    if (draft.commitIntent) { setError('Bản nháp đang có giao dịch lưu chưa xác định; không thể xóa.'); return false; }
    try {
      await deleteHamperWorkingDraft(ownerId, draftId, draft.localRevision);
      if (currentOwnerIdRef.current !== ownerId) return false;
      setDrafts((current) => current.filter((item) => item.draftId !== draftId));
      if (activeDraft?.draftId === draftId) setActiveDraft(null);
      return true;
    } catch (cause) {
      if (currentOwnerIdRef.current === ownerId) {
        if (cause instanceof Error && cause.message.includes('LOCAL_REVISION_CONFLICT')) await refreshDrafts(ownerId);
        setError(toDraftError(cause, 'Không thể xóa bản nháp.'));
      }
      return false;
    }
  }, [activeDraft, currentOwnerIdRef, drafts, refreshDrafts, userId]);

  const renameDraft = useCallback(async (draftId: string, name: string) => {
    const ownerId = userId;
    if (!ownerId || currentOwnerIdRef.current !== ownerId) return null;
    const draft = drafts.find((item) => item.draftId === draftId);
    if (!draft) { setError('Không tìm thấy bản nháp cần đổi tên.'); return null; }
    try {
      const renamed = await renameHamperWorkingDraft({
        ownerId,
        draftId,
        expectedLocalRevision: draft.localRevision,
        name,
      });
      if (currentOwnerIdRef.current !== ownerId) return null;
      setDrafts((current) => current.map((item) => item.draftId === draftId ? renamed : item));
      setActiveDraft((current) => current?.draftId === draftId ? renamed : current);
      setNotice('Đã đổi tên bản nháp trên thiết bị này.');
      return renamed;
    } catch (cause) {
      if (currentOwnerIdRef.current === ownerId) {
        if (cause instanceof Error && cause.message.includes('LOCAL_REVISION_CONFLICT')) await refreshDrafts(ownerId);
        setError(toDraftError(cause, 'Không thể đổi tên bản nháp.'));
      }
      return null;
    }
  }, [currentOwnerIdRef, drafts, refreshDrafts, userId]);

  const readQuarantinedDraft = useCallback(async (quarantineId: string) => {
    const ownerId = userId;
    if (!ownerId || currentOwnerIdRef.current !== ownerId) return undefined;
    return getHamperQuarantinedDraft(ownerId, quarantineId);
  }, [currentOwnerIdRef, userId]);

  const restoreQuarantinedDraft = useCallback(async (quarantineId: string) => {
    const ownerId = userId;
    if (!ownerId || currentOwnerIdRef.current !== ownerId) return null;
    try {
      const restored = await restoreHamperQuarantinedDraft(ownerId, quarantineId);
      if (currentOwnerIdRef.current !== ownerId) return null;
      setActiveDraft(restored);
      setSelectedGiftSetIdState(restored.lastSelectedGiftSetId ?? restored.collection.giftSets[0]?.giftSetId ?? null);
      await refreshDrafts(ownerId);
      if (currentOwnerIdRef.current === ownerId) setNotice('Đã khôi phục bản nháp vào thư viện trên thiết bị này.');
      return restored;
    } catch (cause) {
      if (currentOwnerIdRef.current === ownerId) setError(cause instanceof Error ? cause.message : 'Không thể khôi phục bản nháp.');
      return null;
    }
  }, [currentOwnerIdRef, refreshDrafts, userId]);

  const selectGiftSet = useCallback((giftSetId: string) => {
    setSelectedGiftSetIdState(giftSetId);
    const ownerId = userId;
    if (!activeDraft || !ownerId || currentOwnerIdRef.current !== ownerId ||
        !activeDraft.collection.giftSets.some((set) => set.giftSetId === giftSetId)) return;
    void updateHamperWorkingDraftContext({
      ownerId,
      draftId: activeDraft.draftId,
      expectedLocalRevision: activeDraft.localRevision,
      selectedGiftSetId: giftSetId,
    }).then((updated) => {
      if (currentOwnerIdRef.current !== ownerId) return;
      setActiveDraft(updated);
      setDrafts((current) => current.map((item) => item.draftId === updated.draftId ? updated : item));
    }).catch((cause) => {
      if (currentOwnerIdRef.current === ownerId) {
        setError(toDraftError(cause, 'Không thể lưu vị trí bộ quà đang mở.'));
        void refreshDrafts(ownerId);
      }
    });
  }, [activeDraft, currentOwnerIdRef, refreshDrafts, userId]);

  const updateDraftCollection = useCallback(async (collection: HamperDraftCollection) => {
    const ownerId = userId;
    if (!activeDraft || !ownerId || currentOwnerIdRef.current !== ownerId || busy || operationRef.current) return;
    if (activeDraft.commitIntent) { setError('Bản nháp đang có thao tác lưu chưa xác định kết quả. Cần khôi phục trước khi chỉnh sửa.'); return; }
    operationRef.current = true;
    setBusy(true);
    try {
      const saved = await saveHamperWorkingDraft({
        ownerId,
        draftId: activeDraft.draftId,
        expectedLocalRevision: activeDraft.localRevision,
        collection,
      });
      if (currentOwnerIdRef.current !== ownerId) return;
      setActiveDraft(saved);
      await refreshDrafts(ownerId);
    } catch (cause) {
      if (currentOwnerIdRef.current === ownerId) {
        setError(toDraftError(cause, 'Không thể lưu thay đổi bản nháp.'));
        await refreshDrafts(ownerId);
      }
    } finally {
      operationRef.current = false;
      setBusy(false);
    }
  }, [activeDraft, busy, currentOwnerIdRef, refreshDrafts, userId]);

  const selectedGiftSet = activeDraft?.collection.giftSets.find((item) => item.giftSetId === selectedGiftSetId) ?? null;

  return {
    userId, authReady, catalog, catalogMeta, catalogReady, results, query, setQuery,
    drafts, quarantinedDrafts, activeDraft, selectedGiftSet, selectedGiftSetId, setSelectedGiftSetId: selectGiftSet,
    detailProduct, pendingQuantity, setPendingQuantity, openProduct, closeProduct,
    destinationOpen, setDestinationOpen, pendingProduct, requestAdd, addToDestination,
    busy, error, setError, notice, setNotice, draftsReady, draftPanelOpen, setDraftPanelOpen,
    migrationWarning, refreshDrafts, resumeDraft, removeDraft, renameDraft, readQuarantinedDraft, restoreQuarantinedDraft, updateDraftCollection,
  };
}
