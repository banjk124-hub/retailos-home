import { useCallback, useDeferredValue, useEffect, useMemo, useRef, useState } from 'react';
import { supabaseClient } from '../../auth/services/supabaseClient';
import { useJourneyController, useJourneyPageIdentity } from '../../../platform/journey/JourneyControllerProvider';
import {
  searchHamperProducts,
  captureHamperPriceBaseline,
  hasHamperPriceChanged,
  getHamperDraftLineId,
  getHamperCatalogRowId,
  resolveHamperDraftProduct,
  type HamperPriceBaseline,
  type HamperProduct,
} from './hamperPricing';
import { HAMPER_CATALOG_CACHE_UPDATED_EVENT } from './hamperCatalogSync';
import { HAMPER_COLLECTION_CACHE_UPDATED_EVENT } from './hamperCollectionSync';
import { requestSharedDatasetReconciliation } from '../../data/sharedDatasetConsumer';
import {
  getSavedHamperSyncSnapshot,
  getSavedHamperCollectionSyncSnapshot,
  getSavedHamperCollection,
  saveSavedHamper,
  archiveSavedHamper,
  type HamperSaveItemInput,
  type HamperSaveResult,
} from './hamperRepository';
import {
  clearHamperWorkingState,
  getHamperCatalogCache,
  getHamperWorkingState,
  saveHamperWorkingState,
  getHamperSharedIndex,
  getPendingHamperArchive,
  savePendingHamperArchive,
  clearPendingHamperArchive,
  commitHamperSharedSnapshot,
  getHamperSharedDetail,
  commitHamperSharedDetail,
  upsertHamperSharedSummary,
  HAMPER_SHARED_CACHE_SCOPE,
  type HamperSharedSummary,
  type HamperDraftItemSnapshot,
  type HamperSavedItemSnapshot,
  type HamperSavedSnapshot,
} from './hamperLocalStore';

type SavedHamperItem = HamperSavedItemSnapshot;
type SavedHamper = HamperSavedSnapshot & { itemCount?: number };
type DraftItem = HamperDraftItemSnapshot;

type CatalogMeta = {
  releaseId: string;
  snapshotDate: string;
};

type PricedLine = {
  draft: DraftItem;
  product: HamperProduct | null;
  baseline: HamperPriceBaseline | null;
  priceChanged: boolean;
  stockExceeded: boolean;
};

function isDefinitiveMutationFailure(code?: string): boolean {
  if (!code) return false;
  return code === '40001' || code === '42501' || code === 'P0001' || code === 'P0002' ||
    /^(22|23|42)[0-9A-Z]{3}$/.test(code);
}

function getDraftPriceBaseline(draft: DraftItem): HamperPriceBaseline | null {
  if (draft.priceBaseline) return draft.priceBaseline;
  if (!draft.savedItem) return null;
  return {
    appliedPrice: Number(draft.savedItem.applied_price),
    regularPrice: draft.savedItem.regular_price === null ? null : Number(draft.savedItem.regular_price),
    promotionLabel: draft.savedItem.promotion_label ?? null,
    displayPriceRaw: draft.savedItem.raw_display_price,
    releaseId: draft.savedItem.snapshot_release_id,
    snapshotDate: draft.savedItem.snapshot_date,
  };
}

export function useHamperWorkspace({
  isOffline,
  isPageActive,
}: {
  isOffline: boolean;
  isPageActive: boolean;
}) {
  const client = supabaseClient;
  const journey = useJourneyController();
  const pageIdentity = useJourneyPageIdentity();
  const [catalog, setCatalog] = useState<HamperProduct[]>([]);
  const [catalogMeta, setCatalogMeta] = useState<CatalogMeta | null>(null);
  const [sharedHampers, setSharedHampers] = useState<SavedHamper[]>([]);
  const [sharedListReady, setSharedListReady] = useState(false);
  const [workspaceView, setWorkspaceView] = useState<'library' | 'builder'>('library');
  const [detailProductRowId, setDetailProductRowId] = useState<string | null>(null);
  const detailProduct = useMemo(() => {
    if (!detailProductRowId) return null;
    const exact = catalog.find((product) => getHamperCatalogRowId(product, catalog) === detailProductRowId);
    if (exact) return exact;
    const legacyMatches = catalog.filter((product) => product.goldcode === detailProductRowId);
    return legacyMatches.length === 1 ? legacyMatches[0] : null;
  }, [catalog, detailProductRowId]);
  const setDetailProduct = useCallback((product: HamperProduct | null) => {
    setDetailProductRowId(product ? getHamperCatalogRowId(product, catalog) : null);
  }, [catalog]);
  const [selectedHamper, setSelectedHamper] = useState<SavedHamper | null>(null);
  const [hamperName, setHamperName] = useState('');
  const [draftItems, setDraftItems] = useState<DraftItem[]>([]);
  const [query, setQuery] = useState('');
  const [scannerOpen, setScannerOpen] = useState(false);
  const [cartOpen, setCartOpen] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const [conflict, setConflict] = useState(false);
  const [workspaceUserId, setWorkspaceUserId] = useState<string | null>(null);
  const [workspaceRestored, setWorkspaceRestored] = useState(false);
  const [localDraftError, setLocalDraftError] = useState('');
  const [localDraftSaved, setLocalDraftSaved] = useState(false);
  const [accountSwitchBlocked, setAccountSwitchBlocked] = useState(false);
  const [showSwitchPrompt, setShowSwitchPrompt] = useState(false);
  const [pendingHamperId, setPendingHamperId] = useState<string | null>(null);
  const [pendingArchiveHamper, setPendingArchiveHamper] = useState<HamperSharedSummary | null>(null);
  const dirtyRef = useRef(dirty);
  const selectedRef = useRef(selectedHamper);
  const requestIdRef = useRef<string | null>(null);
  const pendingServerCommitRef = useRef<{ saved: SavedHamper; userId: string; fingerprint: string; items: HamperSaveItemInput[] } | null>(null);
  const pendingSaveMutationRef = useRef<{ requestId: string; hamperId: string | null; expectedRevision: number; name: string; items: HamperSaveItemInput[]; fingerprint: string } | null>(null);
  const archiveRequestRef = useRef<{ hamperId: string; requestId: string } | null>(null);
  const openRequestRef = useRef(0);
  const catalogLoadSequenceRef = useRef(0);
  const workingStateRef = useRef({ selectedHamper, hamperName, draftItems, dirty });
  const workingStateUserIdRef = useRef<string | null>(null);
  const pendingAccountSwitchRef = useRef<{ userId: string; draft: typeof workingStateRef.current } | null>(null);
  const restoreForUserRef = useRef<((userId: string | null) => Promise<void>) | null>(null);
  workingStateRef.current = { selectedHamper, hamperName, draftItems, dirty };
  const markDraftDirty = useCallback(() => {
    requestIdRef.current = null;
    dirtyRef.current = true;
    setDirty(true);
    setLocalDraftSaved(false);
  }, []);
  dirtyRef.current = dirty;
  selectedRef.current = selectedHamper;

  const loadCatalog = useCallback(async () => {
    const sequence = ++catalogLoadSequenceRef.current;
    try {
      const featureCache = await getHamperCatalogCache();
      if (sequence !== catalogLoadSequenceRef.current || !featureCache) return;
      setCatalog(featureCache.products);
      setCatalogMeta({ releaseId: featureCache.releaseId, snapshotDate: featureCache.snapshotDate });
    } catch (cacheError) {
      console.warn('[Hamper] Could not read the local product catalog; retaining the current in-memory catalog.', cacheError);
    }
  }, []);

  useEffect(() => {
    if (isPageActive) requestSharedDatasetReconciliation(['ton-gia']);
  }, [isPageActive]);

  const loadSharedHampers = useCallback(async (
    force = false,
    targetUserId?: string,
    _initialCursor?: number,
  ): Promise<SavedHamper[]> => {
    if (!client) {
      setSharedListReady(true);
      setError('Không thể mở thư viện bộ quà trong phiên làm việc hiện tại.');
      return [];
    }
    let userId = targetUserId ?? workspaceUserId;
    if (!userId) {
      const { data, error: sessionError } = await client.auth.getSession();
      if (sessionError) {
        setSharedListReady(true);
        setError('Phiên đăng nhập không còn hợp lệ. Vui lòng đăng nhập lại.');
        return [];
      }
      userId = data.session?.user.id ?? '';
    }
    if (!userId) {
      setSharedListReady(true);
      setError('Đăng nhập để xem danh sách bộ quà đã lưu.');
      return [];
    }

    let cachedIndex: Awaited<ReturnType<typeof getHamperSharedIndex>> = undefined;
    let cacheReadFailed = false;
    try {
      cachedIndex = await getHamperSharedIndex(HAMPER_SHARED_CACHE_SCOPE);
    } catch {
      // A cache read failure must not erase the in-memory list or prevent an online recovery read.
      cacheReadFailed = true;
    }
    const applyEntries = (entries: readonly HamperSharedSummary[]) => {
      if (!workspaceUserId || workspaceUserId === userId) {
        setSharedHampers(entries.map((entry) => ({ ...entry, items: [] })));
        setSharedListReady(true);
      }
      const current = selectedRef.current;
      if (current && dirtyRef.current) {
        const remote = entries.find((entry) => entry.id === current.id);
        if (!remote || remote.revision > current.revision) {
          setConflict(true);
          setNotice('Bộ quà đã được người khác thay đổi. Bản bạn đang làm trên thiết bị vẫn được giữ nguyên.');
        }
      }
    };
    if (cachedIndex) applyEntries(cachedIndex.entries);

    if (cachedIndex && !force) {
      setError('');
      return cachedIndex.entries.map((entry) => ({ ...entry, items: [] }));
    }
    if (isOffline || !navigator.onLine) {
      if (!cachedIndex) {
        setSharedListReady(true);
        if (cacheReadFailed) {
          setError('Thư viện bộ quà chưa thể mở khi đang ngoại tuyến. Kết nối mạng để thử lại.');
          return [];
        }
        setError('Thư viện chưa có dữ liệu trên thiết bị này. Kết nối mạng để mở lần đầu.');
      }
      return cachedIndex?.entries.map((entry) => ({ ...entry, items: [] })) ?? [];
    }

    try {
      const snapshot = await getSavedHamperCollectionSyncSnapshot(client);
      const snapshotCursor = Date.parse(snapshot.asOf);
      const summaries: HamperSharedSummary[] = snapshot.collections.map((collection) => ({
        id: collection.id,
        name: collection.name,
        revision: collection.revision,
        status: collection.status,
        created_at: collection.created_at,
        updated_at: collection.updated_at,
        itemCount: collection.items.length,
      }));
      try {
        await commitHamperSharedSnapshot({
          scopeId: HAMPER_SHARED_CACHE_SCOPE,
          hampers: snapshot.collections,
          lastEventAt: snapshotCursor,
        });
      } catch {
        // A Broadcast may have advanced the local cache while this read was in flight.
        // Keep that newer cache instead of replacing it with this older query result.
        let latest: Awaited<ReturnType<typeof getHamperSharedIndex>> = undefined;
        try {
          latest = await getHamperSharedIndex(HAMPER_SHARED_CACHE_SCOPE);
        } catch {
          // The existing record is unreadable; keep the server result in memory without overwriting it.
        }
        if (latest) {
          applyEntries(latest.entries);
          return latest.entries.map((entry) => ({ ...entry, items: [] }));
        }
        applyEntries(summaries);
        setError('Danh sách đã hiển thị nhưng chưa được lưu an toàn trên thiết bị. Giữ kết nối trước khi tiếp tục ngoại tuyến.');
        return summaries.map((entry) => ({ ...entry, items: [] }));
      }
      applyEntries(summaries);
      setError('');
      return summaries.map((entry) => ({ ...entry, items: [] }));
    } catch {
      setSharedListReady(true);
      setError(cachedIndex
        ? 'Không thể cập nhật danh sách mới. Các bộ quà đã lưu trên thiết bị vẫn dùng được.'
        : 'Thư viện bộ quà hiện chưa thể mở. Bạn vẫn có thể tạo bản nháp mới; hãy thử lại sau.');
      return cachedIndex?.entries.map((entry) => ({ ...entry, items: [] })) ?? [];
    }
  }, [client, workspaceUserId, isOffline]);

  const loadHamperDetails = useCallback(async (
    hamperId: string,
    force = false,
    targetUserId?: string,
  ): Promise<SavedHamper | null> => {
    if (!client) return null;
    let userId = targetUserId ?? workspaceUserId;
    if (!userId) {
      const { data, error: sessionError } = await client.auth.getSession();
      if (sessionError) return null;
      userId = data.session?.user.id ?? '';
    }
    if (!userId) return null;

    let cached: SavedHamper | undefined;
    try {
      const [index, detail] = await Promise.all([
        getHamperSharedIndex(HAMPER_SHARED_CACHE_SCOPE),
        getHamperSharedDetail(HAMPER_SHARED_CACHE_SCOPE, hamperId),
      ]);
      cached = detail;
      if (cached?.schemaVersion === 2) {
        setError('Bộ quà này đã dùng cấu trúc Collection mới. Cần mở bằng trải nghiệm Hamper mới để tránh làm phẳng Gift Set.');
        return null;
      }
      const summary = index?.entries.find((entry) => entry.id === hamperId);
      if (cached && !force && (!summary || cached.revision >= summary.revision)) return cached;
      if ((isOffline || !navigator.onLine) && cached) return cached;
      if ((isOffline || !navigator.onLine) && !cached) {
        setError('Chưa có bộ quà này trên thiết bị. Kết nối mạng để mở.');
        return null;
      }
    } catch {
      // Preserve the in-memory view; online recovery is a single full-snapshot bootstrap, not a detail read.
      // Keep the last-known-good UI silent while one full snapshot recovery is attempted.
    }
    if ((isOffline || !navigator.onLine) && !cached) {
      setError('Bộ quà này chưa có trên thiết bị. Kết nối mạng để mở.');
      return null;
    }

    try {
      const authoritative = await getSavedHamperCollection(client, hamperId);
      if (!authoritative) {
        await loadSharedHampers(true, userId);
        setError('Bộ quà này không còn trong thư viện hoặc chưa thể mở. Hãy thử lại sau.');
        return null;
      }
      const summary: HamperSharedSummary = {
        id: authoritative.id,
        name: authoritative.name,
        revision: authoritative.revision,
        status: authoritative.status,
        created_at: authoritative.created_at,
        updated_at: authoritative.updated_at,
        itemCount: authoritative.items.length,
      };
      if (authoritative.status === 'archived') {
        await upsertHamperSharedSummary(HAMPER_SHARED_CACHE_SCOPE, summary);
        setError('Bộ quà này đã được lưu trữ.');
        return null;
      }
      await commitHamperSharedDetail(HAMPER_SHARED_CACHE_SCOPE, authoritative);
      await upsertHamperSharedSummary(HAMPER_SHARED_CACHE_SCOPE, summary);
      if (authoritative.schemaVersion === 2) {
        setError('Bộ quà này đã dùng cấu trúc Collection mới. Cần mở bằng trải nghiệm Hamper mới để tránh làm phẳng Gift Set.');
        return null;
      }
      setError('');
      return authoritative;
    } catch {
      setError('Không thể đối chiếu bộ quà với dữ liệu đã lưu trên máy chủ. Bản cache trước đó vẫn được giữ nguyên.');
      return cached ?? null;
    }
  }, [client, workspaceUserId, isOffline]);

  const selectHamper = useCallback((hamper: SavedHamper) => {
    if (hamper.schemaVersion === 2) {
      setError('Bộ quà này đã dùng cấu trúc Collection mới. Không thể mở bằng workspace cũ.');
      return;
    }
    openRequestRef.current += 1;
    setSelectedHamper(hamper);
    setHamperName(hamper.name);
    setDraftItems(hamper.items.map((item) => ({
      lineId: item.id,
      goldcode: item.goldcode,
      barcode: item.barcode,
      catalogIdentityMode: 'legacy-barcode',
      quantity: Number(item.quantity),
      savedItem: item,
    })));
    setDirty(false);
    setLocalDraftSaved(true);
    setConflict(false);
    setLocalDraftError('');
    setError('');
    setNotice('');
    setCartOpen(false);
    requestIdRef.current = null;
  }, []);

  const startNewHamper = useCallback(async (draftAlreadyCleared = false) => {
    if (pendingSaveMutationRef.current || pendingServerCommitRef.current) {
      setError('Có giao dịch lưu chưa được đối chiếu với máy chủ. Hãy hoàn tất khôi phục trước khi tạo hoặc chuyển sang bộ quà khác.');
      return;
    }
    if (!draftAlreadyCleared && workspaceUserId) {
      try {
        await clearHamperWorkingState(workspaceUserId);
      } catch {
        setLocalDraftError('Không thể xóa bản nháp cũ khỏi thiết bị. Bản đang làm vẫn được giữ nguyên.');
        return;
      }
    }
    openRequestRef.current += 1;
    setSelectedHamper(null);
    setHamperName('');
    setDraftItems([]);
    setDirty(false);
    setLocalDraftSaved(false);
    setConflict(false);
    setLocalDraftError('');
    setError('');
    setNotice('');
    setCartOpen(false);
    setWorkspaceView('builder');
    requestIdRef.current = null;
  }, [workspaceUserId]);

  const openHamper = useCallback(async (hamperId: string, draftAlreadyCleared = false) => {
    if (pendingSaveMutationRef.current || pendingServerCommitRef.current) {
      setError('Có giao dịch lưu chưa được đối chiếu với máy chủ. Hãy hoàn tất khôi phục trước khi mở bộ quà khác.');
      return;
    }
    const requestId = openRequestRef.current + 1;
    openRequestRef.current = requestId;
    const details = await loadHamperDetails(hamperId);
    if (!details || requestId !== openRequestRef.current) return;
    if (!draftAlreadyCleared && workspaceUserId) {
      try {
        await clearHamperWorkingState(workspaceUserId);
      } catch {
        setLocalDraftError('Không thể xóa bản nháp khỏi thiết bị. Bản đang làm vẫn được giữ nguyên; chưa chuyển bộ quà.');
        return;
      }
    }
    if (requestId === openRequestRef.current) {
      selectHamper(details);
      setWorkspaceView('builder');
    }
  }, [loadHamperDetails, selectHamper, workspaceUserId]);

  const requestOpenHamper = (hamperId: string) => {
    if (pendingSaveMutationRef.current || pendingServerCommitRef.current) {
      setError('Có giao dịch lưu chưa được đối chiếu với máy chủ. Hãy hoàn tất khôi phục trước khi chuyển bộ quà.');
      return;
    }
    if (selectedHamper?.id === hamperId) {
      setWorkspaceView('builder');
      return;
    }
    if (dirty) {
      setPendingHamperId(hamperId);
      setShowSwitchPrompt(true);
      return;
    }
    void openHamper(hamperId);
  };

  const requestNewHamper = () => {
    if (pendingSaveMutationRef.current || pendingServerCommitRef.current) {
      setError('Có giao dịch lưu chưa được đối chiếu với máy chủ. Hãy hoàn tất khôi phục trước khi tạo bộ quà mới.');
      return;
    }
    if (dirty) {
      setPendingHamperId('new');
      setShowSwitchPrompt(true);
      return;
    }
    void startNewHamper();
  };

  const discardAndSwitchHamper = async () => {
    if (pendingSaveMutationRef.current || pendingServerCommitRef.current) {
      setError('Không thể bỏ bản nháp khi giao dịch lưu trước đó chưa được xác định. Hãy thử lưu lại để đối chiếu với máy chủ trước.');
      setShowSwitchPrompt(false);
      setPendingHamperId(null);
      return;
    }
    if (workspaceUserId) {
      try {
        await clearHamperWorkingState(workspaceUserId);
      } catch {
        setLocalDraftError('Không thể xóa bản nháp khỏi bộ nhớ thiết bị. Bản nháp vẫn được giữ nguyên; chưa chuyển Hamper.');
        return;
      }
    }
    const target = pendingHamperId;
    setShowSwitchPrompt(false);
    setPendingHamperId(null);
    setDirty(false);
    setDraftItems([]);
    setHamperName('');
    setSelectedHamper(null);
    if (target === 'new') void startNewHamper(true);
    else if (target) void openHamper(target, true);
  };

  useEffect(() => {
    let active = true;
    let currentUserId: string | null | undefined;
    let restoreSequence = 0;
    if (!client) {
      setWorkspaceRestored(true);
      return () => { active = false; };
    }

    const restoreForUser = async (userId: string | null) => {
      if (!active) return;
      if (pendingAccountSwitchRef.current) {
        setAccountSwitchBlocked(true);
        setWorkspaceRestored(false);
        return;
      }
      if (currentUserId === userId) return;
      const previousUserId = workingStateUserIdRef.current;
      currentUserId = userId;
      const sequence = ++restoreSequence;
      if (previousUserId && dirtyRef.current) {
        const previousDraft = workingStateRef.current;
        try {
          await saveHamperWorkingState({
            userId: previousUserId,
            selectedHamper: previousDraft.selectedHamper,
            hamperName: previousDraft.hamperName,
            draftItems: previousDraft.draftItems,
            ...(pendingSaveMutationRef.current ? { pendingMutation: pendingSaveMutationRef.current } : {}),
          });
        } catch {
          pendingAccountSwitchRef.current = { userId: previousUserId, draft: previousDraft };
          currentUserId = undefined;
          setAccountSwitchBlocked(true);
          setWorkspaceRestored(false);
          setWorkspaceUserId(null);
          workingStateUserIdRef.current = null;
          setSharedHampers([]);
          setSharedListReady(true);
          setWorkspaceView('library');
          setSelectedHamper(null);
          selectedRef.current = null;
          setHamperName('');
          setDraftItems([]);
          setDirty(false);
          dirtyRef.current = false;
          setConflict(false);
          setNotice('');
          setLocalDraftError('Chưa thể lưu bản nháp của tài khoản trước. Nội dung được giữ tạm trong phiên này; hãy thử lưu lại trước khi tiếp tục tài khoản mới. Không đóng hoặc tải lại trang.');
          return;
        }
      }
      if (!active || sequence !== restoreSequence) return;

      // Mutation retries are employee-scoped. The previous employee's durable
      // journal remains in IndexedDB and is restored only when that employee signs in again.
      pendingSaveMutationRef.current = null;
      pendingServerCommitRef.current = null;
      requestIdRef.current = null;
      archiveRequestRef.current = null;
      setAccountSwitchBlocked(false);
      setWorkspaceRestored(false);
      setWorkspaceUserId(userId);
      workingStateUserIdRef.current = userId;
      setSharedHampers([]);
      setSharedListReady(false);
      setWorkspaceView('library');
      setSelectedHamper(null);
      selectedRef.current = null;
      setHamperName('');
      setDraftItems([]);
      setDirty(false);
      dirtyRef.current = false;
      setConflict(false);
      setNotice('');
      setPendingArchiveHamper(null);

      try {
        if (userId) {
          const saved = await getHamperWorkingState(userId);
          if (!active || sequence !== restoreSequence) return;
          if (saved) {
            setSelectedHamper(saved.selectedHamper);
            selectedRef.current = saved.selectedHamper;
            setHamperName(saved.hamperName);
            setDraftItems(saved.draftItems);
            if (saved.pendingMutation) {
              pendingSaveMutationRef.current = saved.pendingMutation;
              requestIdRef.current = saved.pendingMutation.requestId;
            }
            setDirty(true);
            setLocalDraftSaved(true);
            dirtyRef.current = true;
            setConflict(false);
            setNotice('Đã khôi phục bản nháp được lưu trên thiết bị.');
            if (saved.selectedHamper) {
              try {
                const cachedIndex = await getHamperSharedIndex(HAMPER_SHARED_CACHE_SCOPE);
                if (!active || sequence !== restoreSequence) return;
                const latest = cachedIndex?.entries.find((entry) => entry.id === saved.selectedHamper?.id);
                if (!latest || latest.revision > saved.selectedHamper.revision) {
                  setConflict(true);
                  setNotice('Bộ quà đã có thay đổi mới. Bản nháp trên thiết bị vẫn được giữ nguyên để bạn quyết định.');
                } else if (latest.revision < saved.selectedHamper.revision) {
                  setNotice('Đã khôi phục bản nháp. Danh sách đã lưu sẽ được kiểm tra khi kết nối trở lại.');
                }
              } catch {
                setNotice('Đã mở lại bản nháp. Chưa thể kiểm tra bản đã lưu; nội dung bạn đang làm vẫn được giữ nguyên.');
              }
            }
          }
          const pendingArchive = await getPendingHamperArchive(userId);
          if (!active || sequence !== restoreSequence) return;
          if (pendingArchive) {
            archiveRequestRef.current = { hamperId: pendingArchive.hamper.id, requestId: pendingArchive.requestId };
            setPendingArchiveHamper(pendingArchive.hamper);
            setNotice('Đã khôi phục thao tác lưu trữ chưa xác nhận. Xác nhận lại để hoàn tất; hệ thống sẽ dùng cùng mã giao dịch.');
          }
        }
      } catch (restoreError) {
        if (active && sequence === restoreSequence) {
          console.warn('[Hamper] Local draft restore failed.', restoreError);
          setLocalDraftError('Chưa thể mở lại bản nháp. Dữ liệu cũ vẫn được giữ nguyên; hãy thử tải lại trang.');
        }
      } finally {
        if (active && sequence === restoreSequence) setWorkspaceRestored(true);
      }
    };

    restoreForUserRef.current = restoreForUser;

    const authListener = client.auth.onAuthStateChange((_event, session) => {
      const nextUserId = session?.user.id ?? null;
      queueMicrotask(() => { void restoreForUser(nextUserId); });
    });

    void client.auth.getSession().then(({ data, error: sessionError }) => {
      if (sessionError) throw sessionError;
      return restoreForUser(data.session?.user.id ?? null);
    }).catch((restoreError) => {
      if (active) {
        console.warn('[Hamper] Could not read the authenticated session for draft restore.', restoreError);
        setLocalDraftError('Chưa thể xác định tài khoản để mở lại bản nháp. Hãy thử tải lại trang.');
        setWorkspaceRestored(true);
      }
    });

    return () => {
      active = false;
      authListener.data.subscription.unsubscribe();
    };
  }, [client]);

  useEffect(() => {
    if (!workspaceRestored || !workspaceUserId || !dirty) return;
    const timeout = window.setTimeout(() => {
      void saveHamperWorkingState({
        userId: workspaceUserId,
        selectedHamper,
        hamperName,
        draftItems,
        ...(pendingSaveMutationRef.current ? { pendingMutation: pendingSaveMutationRef.current } : {}),
      }).then(() => {
        setLocalDraftError('');
        setLocalDraftSaved(true);
      }).catch((saveError) => {
        setLocalDraftSaved(false);
        console.warn('[Hamper] Local draft persistence failed.', saveError);
        setLocalDraftError('Bản nháp vẫn đang mở nhưng chưa được lưu trên thiết bị. Hãy giữ nguyên trang và thử lại.');
      });
    }, 150);
    return () => window.clearTimeout(timeout);
  }, [workspaceRestored, workspaceUserId, dirty, selectedHamper, hamperName, draftItems]);

  const retryPendingAccountSwitch = useCallback(async () => {
    const pending = pendingAccountSwitchRef.current;
    if (!pending || !client) return;
    setBusy(true);
    try {
      const { data, error: sessionError } = await client.auth.getSession();
      if (sessionError) throw sessionError;
      await saveHamperWorkingState({
        userId: pending.userId,
        selectedHamper: pending.draft.selectedHamper,
        hamperName: pending.draft.hamperName,
        draftItems: pending.draft.draftItems,
      });
      pendingAccountSwitchRef.current = null;
      setAccountSwitchBlocked(false);
      setLocalDraftError('');
      await restoreForUserRef.current?.(data.session?.user.id ?? null);
    } catch {
      setAccountSwitchBlocked(true);
      setWorkspaceRestored(false);
      setLocalDraftError('Chưa thể lưu bản nháp của tài khoản trước. Nội dung vẫn được giữ tạm trong phiên này; hãy thử lại và không đóng hoặc tải lại trang.');
    } finally {
      setBusy(false);
    }
  }, [client]);

  useEffect(() => {
    if (!isPageActive) return;
    const handleCatalogCacheUpdated = () => { void loadCatalog(); };
    window.addEventListener(HAMPER_CATALOG_CACHE_UPDATED_EVENT, handleCatalogCacheUpdated);
    void loadCatalog();
    // The app-scoped consumer owns source parsing and cache commits. This route only
    // hydrates its view state from the committed Feature Cache.
    return () => window.removeEventListener(HAMPER_CATALOG_CACHE_UPDATED_EVENT, handleCatalogCacheUpdated);
  }, [isPageActive, loadCatalog]);

  useEffect(() => {
    if (!client || !isPageActive || accountSwitchBlocked) return;
    let channel: ReturnType<typeof subscribeToHamperChanges> | null = null;
    let cancelled = false;
    let replayedMessages = 0;
    let reconciliationStarted = false;
    const authListener = client.auth.onAuthStateChange((_event, session) => {
      if (session?.access_token) client.realtime.setAuth(session.access_token);
    });

    const handleBroadcast = (message: HamperBroadcastMessage, userId: string) => {
      const payload = message.payload;
      const hamperId = payload?.hamperId;
      if (!hamperId || typeof payload.revision !== 'number') {
        if (!reconciliationStarted) {
          reconciliationStarted = true;
          void loadSharedHampers(true, userId);
        }
        return;
      }

      const replayed = message.meta?.replayed === true;
      const eventTimestamp = typeof payload.updatedAt === 'string' ? Date.parse(payload.updatedAt) : NaN;
      const eventAt = replayed || !Number.isFinite(eventTimestamp) ? undefined : eventTimestamp - 3000;
      const hasFullSnapshot = Boolean(
        payload.hamper &&
        payload.hamper.id === hamperId &&
        payload.hamper.revision === payload.revision &&
        payload.hamper.status === payload.status
      );

      if (
        typeof payload.name === 'string' &&
        (payload.status === 'active' || payload.status === 'archived') &&
        typeof payload.createdAt === 'string' &&
        typeof payload.updatedAt === 'string'
      ) {
        const summary: HamperSharedSummary = {
          id: hamperId,
          name: payload.name,
          revision: payload.revision,
          status: payload.status,
          created_at: payload.createdAt,
          updated_at: payload.updatedAt,
          ...(typeof payload.itemCount === 'number' ? { itemCount: payload.itemCount } : {}),
        };
        const writeSnapshot = payload.status === 'active' && hasFullSnapshot
          ? commitHamperSharedDetail(HAMPER_SHARED_CACHE_SCOPE, payload.hamper!)
          : Promise.resolve();
        void writeSnapshot
          .then(() => upsertHamperSharedSummary(HAMPER_SHARED_CACHE_SCOPE, summary, eventAt))
          .then(async () => {
            const index = await getHamperSharedIndex(HAMPER_SHARED_CACHE_SCOPE);
            if (index && (!workspaceUserId || workspaceUserId === userId)) {
              setSharedHampers(index.entries.map((entry) => ({ ...entry, items: [] })));
            }
          })
          .catch(() => {
            // Keep the last-known-good cache; a single full snapshot reconciliation repairs the gap.
            if (!reconciliationStarted) {
              reconciliationStarted = true;
              void loadSharedHampers(true, userId);
            }
          });
      } else if (!reconciliationStarted) {
        reconciliationStarted = true;
        void loadSharedHampers(true, userId);
      }

      if ((payload.requiresSnapshot || (payload.status === 'active' && !hasFullSnapshot)) && !reconciliationStarted) {
        reconciliationStarted = true;
        void loadSharedHampers(true, userId);
      }

      const current = selectedRef.current;
      if (current?.id === hamperId && payload.revision > current.revision) {
        if (dirtyRef.current) {
          setConflict(true);
          setNotice('Bộ quà này vừa được người khác thay đổi. Phần bạn đang làm vẫn được giữ nguyên.');
        } else if (payload.status === 'archived') {
          if (workspaceUserId === userId) {
            void clearHamperWorkingState(userId).catch(() => {
              setLocalDraftError('Bộ quà đã được lưu trữ trên thiết bị khác nhưng bản làm việc cũ chưa thể xóa khỏi thiết bị này.');
            });
          }
          setSelectedHamper(null);
          selectedRef.current = null;
          setDraftItems([]);
          setHamperName('');
          setDirty(false);
          dirtyRef.current = false;
          setWorkspaceView('library');
          setNotice('Bộ quà đã được xóa khỏi thư viện trên thiết bị khác.');
        } else if (hasFullSnapshot) {
          selectHamper(payload.hamper as SavedHamper);
        } else if (!reconciliationStarted) {
          reconciliationStarted = true;
          void loadSharedHampers(true, userId);
        }
      }

      if (replayed) {
        replayedMessages += 1;
        if (replayedMessages >= 100 && !reconciliationStarted) {
          reconciliationStarted = true;
          void loadSharedHampers(true, userId);
        }
      }
    };

    void (async () => {
      const { data, error: sessionError } = await client.auth.getSession();
      if (cancelled) return;
      if (sessionError || !data.session) {
        setSharedListReady(true);
        setError('Đăng nhập để xem danh sách bộ quà đã lưu.');
        return;
      }
      const userId = data.session.user.id;
      client.realtime.setAuth(data.session.access_token);

      let replaySince = Date.now() - 3000;
      try {
        const cachedIndex = await getHamperSharedIndex(HAMPER_SHARED_CACHE_SCOPE);
        if (cachedIndex) {
          replaySince = cachedIndex.lastEventAt || replaySince;
          // A valid cache hit is the primary read path: hydrate the library immediately
          // instead of waiting for a Realtime event that may never arrive.
          if (!workspaceUserId || workspaceUserId === userId) {
            setSharedHampers(cachedIndex.entries.map((entry) => ({ ...entry, items: [] })));
            setSharedListReady(true);
          }
        }
        const replayExpired = !cachedIndex || cachedIndex.lastEventAt === 0 ||
          Date.now() - cachedIndex.lastEventAt >= 3 * 24 * 60 * 60 * 1000;
        if (replayExpired) {
          replaySince = Date.now() - 3000;
          await loadSharedHampers(true, userId, replaySince);
        }
      } catch {
        // If IndexedDB cannot be read, attempt an authorized online reconciliation.
        // loadSharedHampers also exposes a usable offline/error state when that is impossible.
        replaySince = Date.now() - 3000;
        await loadSharedHampers(true, userId, replaySince);
      }
      if (cancelled) return;

      // The cache remains the read path; this channel only delivers committed-change signals.
      channel = subscribeToHamperChanges(
        client,
        replaySince,
        (message) => handleBroadcast(message, userId),
      );
    })();

    return () => {
      cancelled = true;
      authListener.data.subscription.unsubscribe();
      if (channel) void client.removeChannel(channel);
    };
  }, [client, isPageActive, accountSwitchBlocked, loadHamperDetails, loadSharedHampers, selectHamper, upsertHamperSharedSummary, workspaceUserId]);

  useEffect(() => {
    const handleOnline = () => {
      if (!isPageActive) return;
      void loadCatalog();
      // Supabase Realtime reconnect + Replay is responsible for shared-list changes.
      // Do not refetch the list or selected detail on every online transition.
    };
    window.addEventListener('online', handleOnline);
    return () => window.removeEventListener('online', handleOnline);
  }, [isPageActive, loadCatalog]);

  useEffect(() => {
    if (!isPageActive) {
      setScannerOpen(false);
      setCartOpen(false);
    }
  }, [isPageActive]);

  useEffect(() => journey.registerExitGuard('tet-hamper-working-state', {
    evaluate: () => accountSwitchBlocked
      ? {
          status: 'block',
          reason: 'Bản nháp của tài khoản trước chưa được lưu an toàn. Hãy hoàn tất khôi phục trước khi rời trang.',
          resolution: 'stay',
        }
      : busy
        ? {
            status: 'block',
            reason: 'Hamper đang được lưu. Vui lòng đợi giao dịch hoàn tất trước khi rời trang.',
            resolution: 'stay',
          }
        : dirty && (!localDraftSaved || localDraftError)
        ? {
            status: 'block',
            reason: 'Bản nháp chưa được lưu an toàn trên thiết bị. Hãy ở lại để hoàn tất lưu bản nháp.',
            resolution: 'stay',
          }
        : { status: 'allow' },
  }, pageIdentity), [busy, accountSwitchBlocked, dirty, localDraftError, journey, pageIdentity]);

  const pricedLines = useMemo<PricedLine[]>(() => draftItems.map((draft) => {
    const product = resolveHamperDraftProduct(draft, catalog);
    const baseline = getDraftPriceBaseline(draft);
    const priceChanged = Boolean(baseline && product && hasHamperPriceChanged(baseline, product));
    const stockExceeded = !product || product.stock === null || draft.quantity > product.stock;
    return { draft, product, baseline, priceChanged, stockExceeded };
  }), [draftItems, catalog]);

  const total = pricedLines.reduce((sum, line) => {
    const amount = line.product?.price.appliedPrice;
    return amount === null || amount === undefined ? sum : sum + amount * line.draft.quantity;
  }, 0);
  const changedPriceCount = pricedLines.filter((line) => line.priceChanged).length;
  const hasUnresolvedLine = pricedLines.some((line) => !line.product || !line.product.price.valid || line.product.price.appliedPrice === null);
  const hasStockIssue = pricedLines.some((line) => line.stockExceeded);
  const canSave = Boolean(
    client
    && !isOffline
    && navigator.onLine
    && workspaceRestored
    && catalogMeta
    && hamperName.trim()
    && draftItems.length
    && !hasUnresolvedLine
    && !hasStockIssue
    && !conflict
    && !busy,
  );

  const deferredQuery = useDeferredValue(query);
  const searchResults = useMemo(
    () => searchHamperProducts(catalog, deferredQuery, 30),
    [catalog, deferredQuery],
  );

  const addProduct = (product: HamperProduct) => {
    setError('');
    const goldcodeGroup = catalog.filter((item) => item.goldcode === product.goldcode);
    const sameBarcodeRows = goldcodeGroup.filter((item) => item.barcode === product.barcode);
    const identityAmbiguous = product.catalogIdentityAmbiguous
      ?? (goldcodeGroup.length > 1 && (!product.barcode || sameBarcodeRows.length > 1));
    if (identityAmbiguous) {
      setError('Dòng hàng này có GOLDCODE và BARCODE trùng với một dòng khác. Không thể xác định riêng để thêm vào bộ quà.');
      return;
    }
    if (!product.price.valid || product.price.appliedPrice === null) {
      setError('Giá hiển thị của sản phẩm chưa xác định được. Không thể thêm vào Hamper.');
      return;
    }
    if (product.stock === null || product.stock <= 0) {
      setError('Sản phẩm hiện không có tồn khả dụng để chọn.');
      return;
    }
    const existing = draftItems.find((item) => resolveHamperDraftProduct(item, catalog) === product);
    if (existing && existing.quantity + 1 > product.stock) {
      setError('Số lượng chọn đã chạm mức tồn hiện tại.');
      return;
    }
    setDraftItems((current) => {
      const found = current.find((item) => resolveHamperDraftProduct(item, catalog) === product);
      const baseline = catalogMeta
        ? captureHamperPriceBaseline(product, catalogMeta.releaseId, catalogMeta.snapshotDate)
        : undefined;
      if (found) {
        const foundLineId = getHamperDraftLineId(found);
        return current.map((item) => getHamperDraftLineId(item) === foundLineId
          ? { ...item, quantity: item.quantity + 1, priceBaseline: item.priceBaseline ?? (item.savedItem ? undefined : baseline) }
          : item);
      }
      const catalogIdentityMode = product.catalogIdentityMode
        ?? (goldcodeGroup.length === 1 ? 'goldcode' : 'goldcode-barcode');
      const catalogRowId = getHamperCatalogRowId(product, catalog);
      return [...current, {
        lineId: catalogRowId,
        catalogRowId,
        goldcode: product.goldcode,
        barcode: product.barcode,
        catalogIdentityMode,
        quantity: 1,
        ...(baseline ? { priceBaseline: baseline } : {}),
      }];
    });
    markDraftDirty();
    setNotice('');
  };

  const changeQuantity = (lineId: string, delta: number) => {
    const line = pricedLines.find((item) => getHamperDraftLineId(item.draft) === lineId);
    if (!line?.product) return;
    const next = line.draft.quantity + delta;
    if (next <= 0) {
      setDraftItems((current) => current.filter((item) => getHamperDraftLineId(item) !== lineId));
      markDraftDirty();
      return;
    }
    if (line.product.stock === null || next > line.product.stock) {
      setError('Số lượng không được vượt quá tồn hiện tại của sản phẩm.');
      return;
    }
    setDraftItems((current) => current.map((item) => getHamperDraftLineId(item) === lineId ? { ...item, quantity: next } : item));
    markDraftDirty();
    setError('');
  };

  const removeProduct = (lineId: string) => {
    setDraftItems((current) => current.filter((item) => getHamperDraftLineId(item) !== lineId));
    markDraftDirty();
    setError('');
  };

  const handleBack = () => {
    if (busy) return;
    setCartOpen(false);
    setDetailProduct(null);
    setWorkspaceView('library');
  };

  const handleSave = async () => {
    if (!client || !canSave || !catalogMeta || !workspaceRestored) return;
    const itemsPayload: HamperSaveItemInput[] = [];
    for (const line of pricedLines) {
      const product = line.product;
      const appliedPrice = product?.price.appliedPrice;
      if (!product || !product.price.valid || appliedPrice === null || appliedPrice === undefined) {
        setError('Có sản phẩm chưa xác định được giá bán. Hãy kiểm tra lại trước khi lưu.');
        return;
      }
      itemsPayload.push({
        goldcode: product.goldcode,
        barcode: product.barcode,
        product_name: product.name,
        image_url: product.imageUrl,
        quantity: line.draft.quantity,
        applied_price: appliedPrice,
        regular_price: product.price.regularPrice,
        promotion_label: product.price.promotionLabel,
        raw_display_price: product.displayPriceRaw,
        snapshot_release_id: catalogMeta.releaseId,
        snapshot_date: catalogMeta.snapshotDate,
      });
    }
    setBusy(true);
    setError('');
    setNotice('');
    const fingerprint = JSON.stringify({
      hamperId: selectedHamper?.id ?? null,
      expectedRevision: selectedHamper?.revision ?? 0,
      name: hamperName.trim(),
      items: itemsPayload,
    });
    const pendingCommit = pendingServerCommitRef.current;
    const pendingMutation = pendingSaveMutationRef.current;
    const activeMutation = pendingMutation ?? {
      requestId: requestIdRef.current ?? crypto.randomUUID(),
      hamperId: selectedHamper?.id ?? null,
      expectedRevision: selectedHamper?.revision ?? 0,
      name: hamperName.trim(),
      items: itemsPayload,
      fingerprint,
    };
    if (!pendingCommit && !pendingMutation) pendingSaveMutationRef.current = activeMutation;
    requestIdRef.current = activeMutation.requestId;
    const submittedItems = pendingCommit?.items ?? activeMutation.items;
    const submittedFingerprint = pendingCommit?.fingerprint ?? activeMutation.fingerprint;
    let serverCommitted = Boolean(pendingCommit);
    let mutationJournalWriteFailed = false;
    try {
      let savedResult: HamperSaveResult;
      if (!pendingCommit && !pendingMutation) {
        try {
          await saveHamperWorkingState({
            userId: workspaceUserId ?? (await client.auth.getSession()).data.session?.user.id ?? '',
            selectedHamper,
            hamperName,
            draftItems,
            pendingMutation: activeMutation,
          });
        } catch (journalError) {
          pendingSaveMutationRef.current = null;
          requestIdRef.current = null;
          mutationJournalWriteFailed = true;
          throw journalError;
        }
      }
      if (pendingCommit) {
        savedResult = {
          id: pendingCommit.saved.id,
          name: pendingCommit.saved.name,
          revision: pendingCommit.saved.revision,
          status: pendingCommit.saved.status,
          updated_at: pendingCommit.saved.updated_at,
        };
      } else {
        try {
          savedResult = await saveSavedHamper(client, {
            p_hamper_id: activeMutation.hamperId,
            p_expected_revision: activeMutation.expectedRevision,
            p_request_id: activeMutation.requestId,
            p_name: activeMutation.name,
            p_items: activeMutation.items,
          });
        } catch (saveError) {
        const failure = saveError as { code?: string; message?: string };
        const revisionConflict = failure.code === '40001' || String(failure.message).includes('HAMPer_REVISION_CONFLICT');
        const definitiveFailure = revisionConflict || isDefinitiveMutationFailure(failure.code);
        if (definitiveFailure) {
          const pendingToClear = pendingSaveMutationRef.current;
          pendingSaveMutationRef.current = null;
          requestIdRef.current = null;
          if (pendingToClear) {
            const userId = workspaceUserId ?? (await client.auth.getSession()).data.session?.user.id ?? '';
            if (userId) await saveHamperWorkingState({ userId, selectedHamper, hamperName, draftItems });
          }
        }
        if (revisionConflict) {
          setConflict(true);
          setError('Bộ quà đã được người khác cập nhật trước bạn. Bản đang làm vẫn được giữ nguyên. Hãy chọn cách xử lý trước khi lưu tiếp.');
          if (selectedHamper) await loadHamperDetails(selectedHamper.id, true);
        } else {
          setError('Không thể lưu bộ quà. Nội dung đang chỉnh sửa vẫn được giữ nguyên để thử lại.');
        }
        return;
        }
      }
      serverCommitted = true;
      const userId = pendingCommit?.userId ?? workspaceUserId ?? (await client.auth.getSession()).data.session?.user.id ?? '';
      if (!userId) throw new Error('Không xác định được nhân viên để cập nhật bản lưu trên thiết bị.');
      const localItems = submittedItems.map((item, index) => ({
        ...item,
        id: savedResult.id + ':' + index,
        hamper_id: savedResult.id,
      })) as SavedHamperItem[];
      const saved: SavedHamper = pendingCommit?.saved ?? {
        id: savedResult.id,
        name: savedResult.name,
        revision: Number(savedResult.revision),
        status: savedResult.status,
        created_at: selectedHamper?.created_at ?? savedResult.updated_at,
        updated_at: savedResult.updated_at,
        items: localItems,
      };
      if (!pendingCommit) pendingServerCommitRef.current = { saved, userId, fingerprint: submittedFingerprint, items: submittedItems };
      const draftStillMatchesCommittedPayload = submittedFingerprint === fingerprint;

      // The RPC response and submitted payload are authoritative for this device.
      // Persist them locally instead of issuing read-after-write list/detail queries.
      await commitHamperSharedDetail(HAMPER_SHARED_CACHE_SCOPE, saved);
      const updatedIndex = await getHamperSharedIndex(HAMPER_SHARED_CACHE_SCOPE);
      if (updatedIndex && (!workspaceUserId || workspaceUserId === userId)) {
        setSharedHampers(updatedIndex.entries.map((entry) => ({ ...entry, items: [] })));
      }
      requestIdRef.current = null;

      if (draftStillMatchesCommittedPayload) {
        try {
          await clearHamperWorkingState(userId, { confirmedCommit: true });
          setLocalDraftError('');
        } catch {
          setLocalDraftError('Bộ quà đã được lưu. Bản nháp cũ vẫn còn trên thiết bị; hãy mở bộ quà vừa lưu thay vì tạo thêm từ bản nháp này.');
        }
        selectHamper(saved);
      } else {
        // The server commit succeeded before a local failure, and the employee kept editing.
        // Rebase the still-open draft onto the committed revision without replacing its contents.
        setSelectedHamper(saved);
        selectedRef.current = saved;
        const pendingMutationToClear = pendingSaveMutationRef.current;
        pendingSaveMutationRef.current = null;
        try {
          await saveHamperWorkingState({ userId, selectedHamper: saved, hamperName, draftItems });
        } catch (draftSaveError) {
          pendingSaveMutationRef.current = pendingMutationToClear;
          throw draftSaveError;
        }
        setDirty(true);
        dirtyRef.current = true;
        setLocalDraftSaved(true);
        setLocalDraftError('');
      }
      pendingServerCommitRef.current = null;
      pendingSaveMutationRef.current = null;
      setNotice(draftStillMatchesCommittedPayload ? 'Đã lưu bộ quà.' : 'Đã khôi phục bản lưu trên máy chủ. Bản chỉnh sửa mới vẫn được giữ và có thể lưu tiếp.');
    } catch {
      setError(mutationJournalWriteFailed
        ? 'Chưa lưu được thông tin khôi phục trên thiết bị; yêu cầu chưa được gửi lên máy chủ. Giữ bản nháp và thử lại.'
        : serverCommitted
          ? 'Bộ quà đã được lưu trên máy chủ nhưng chưa đồng bộ an toàn vào thiết bị. Hãy thử lưu lại để hoàn tất khôi phục trước khi tiếp tục.'
          : 'Kết nối bị gián đoạn. Nội dung đang chỉnh sửa vẫn được giữ nguyên; bạn có thể thử lưu lại.');
    } finally {
      setBusy(false);
    }
  };

  const requestArchiveHamper = useCallback((hamper: HamperSharedSummary) => {
    if (busy || !workspaceRestored) return;
    if (isOffline || !navigator.onLine) {
      setError('Cần kết nối mạng để xóa bộ quà đã lưu. Bạn vẫn có thể xem và tạo bản nháp trên thiết bị.');
      return;
    }
    setError('');
    setPendingArchiveHamper(hamper);
  }, [busy, workspaceRestored, isOffline]);

  const cancelArchiveHamper = useCallback(() => {
    setPendingArchiveHamper(null);
  }, []);

  const confirmArchiveHamper = async () => {
    const target = pendingArchiveHamper;
    if (!target || !client || busy || !workspaceRestored || isOffline || !navigator.onLine) {
      if (target && (isOffline || !navigator.onLine)) setError('Cần kết nối mạng để xóa bộ quà đã lưu.');
      return;
    }
    setBusy(true);
    setError('');
    setNotice('');

    let archived: HamperSaveResult;
    const userId = workspaceUserId ?? (await client.auth.getSession()).data.session?.user.id ?? '';
    if (!userId) {
      setError('Không xác định được nhân viên để lưu thông tin khôi phục thao tác lưu trữ.');
      setBusy(false);
      return;
    }
    try {
      let pendingArchive = await getPendingHamperArchive(userId);
      if (pendingArchive && (pendingArchive.hamper.id !== target.id || pendingArchive.hamper.revision !== target.revision)) {
        setError('Đang có một thao tác lưu trữ khác cần hoàn tất trước.');
        setBusy(false);
        return;
      }
      const archiveRequestId = pendingArchive?.requestId ??
        (archiveRequestRef.current?.hamperId === target.id ? archiveRequestRef.current.requestId : crypto.randomUUID());
      archiveRequestRef.current = { hamperId: target.id, requestId: archiveRequestId };
      if (!pendingArchive) {
        await savePendingHamperArchive({ userId, requestId: archiveRequestId, hamper: target });
      }
      archived = await archiveSavedHamper(client, {
        p_hamper_id: target.id,
        p_expected_revision: target.revision,
        p_request_id: archiveRequestId,
      });
    } catch (archiveError) {
      const failure = archiveError as { code?: string; message?: string };
      const revisionConflict = failure.code === '40001' || String(failure.message).includes('HAMPer_REVISION_CONFLICT');
      const definitiveArchiveFailure = revisionConflict || isDefinitiveMutationFailure(failure.code);
      if (definitiveArchiveFailure) {
        archiveRequestRef.current = null;
        try { await clearPendingHamperArchive(userId); } catch { /* Keep the local recovery record if it cannot be cleared. */ }
        setPendingArchiveHamper(null);
      }
      setError(revisionConflict
        ? 'Bộ quà vừa được cập nhật trên thiết bị khác. Danh sách đã được yêu cầu làm mới; hãy kiểm tra lại trước khi thử xóa.'
        : 'Chưa xác định được kết quả lưu trữ. Thao tác đã được lưu trên thiết bị; xác nhận lại sẽ dùng cùng mã giao dịch.');
      void loadSharedHampers(true, workspaceUserId ?? undefined);
      setBusy(false);
      return;
    }

    try {
      await upsertHamperSharedSummary(HAMPER_SHARED_CACHE_SCOPE, {
        ...target,
        revision: archived.revision,
        status: 'archived',
        updated_at: archived.updated_at,
      }, Date.parse(archived.updated_at) - 3000);
      const index = await getHamperSharedIndex(HAMPER_SHARED_CACHE_SCOPE);
      if (index) setSharedHampers(index.entries.map((entry) => ({ ...entry, items: [] })));

      const archivedTargetHasDirtyDraft = selectedRef.current?.id === target.id && dirtyRef.current;
      if (selectedRef.current?.id === target.id) {
        if (archivedTargetHasDirtyDraft) {
          setConflict(true);
          setNotice('Bộ quà đã được lưu trữ. Bản nháp đang làm vẫn được giữ nguyên nhưng không thể ghi đè bộ quà đã lưu trữ.');
        } else {
          if (workspaceUserId) {
            try {
              await clearHamperWorkingState(workspaceUserId);
            } catch {
              setLocalDraftError('Bộ quà đã được lưu trữ nhưng bản nháp cũ vẫn còn trên thiết bị. Hãy kiểm tra trước khi tạo bộ quà mới.');
            }
          }
          setSelectedHamper(null);
          selectedRef.current = null;
          setDraftItems([]);
          setHamperName('');
          setDirty(false);
          dirtyRef.current = false;
          setWorkspaceView('library');
        }
      }
      await clearPendingHamperArchive(userId);
      archiveRequestRef.current = null;
      setPendingArchiveHamper(null);
      setNotice(archivedTargetHasDirtyDraft
        ? 'Bộ quà đã được lưu trữ. Bản nháp đang làm vẫn được giữ nguyên nhưng không thể ghi đè bộ quà đã lưu trữ.'
        : 'Đã xóa bộ quà khỏi thư viện.');
    } catch {
      // The server mutation is committed. Keep the durable journal and confirmation
      // target so the same idempotency key can reconcile the local shared cache later.
      setPendingArchiveHamper(target);
      setError('Bộ quà đã được lưu trữ trên máy chủ nhưng cache thiết bị chưa cập nhật. Xác nhận lại để đồng bộ kết quả đã commit.');
      void loadSharedHampers(true, workspaceUserId ?? undefined);
    } finally {
      setBusy(false);
    }
  };

  const reloadLatestVersion = async () => {
    if (!selectedHamper) return;
    setBusy(true);
    try {
      const refreshed = await loadHamperDetails(selectedHamper.id, true);
      if (refreshed) {
        if (workspaceUserId) await clearHamperWorkingState(workspaceUserId);
        selectHamper(refreshed);
      }
      else setError('Không thể kiểm tra phiên bản mới nhất. Bản sửa hiện tại vẫn được giữ nguyên.');
    } catch {
      setError('Không thể tải phiên bản mới nhất. Bản sửa hiện tại vẫn được giữ nguyên.');
    } finally {
      setBusy(false);
    }
  };

  const keepDraftOnLatestRevision = async () => {
    if (!selectedHamper) return;
    setBusy(true);
    try {
      const latest = await loadHamperDetails(selectedHamper.id, true);
      if (!latest) {
        setError('Không thể mở phiên bản mới nhất. Bản đang làm vẫn được giữ nguyên.');
        return;
      }
      requestIdRef.current = null;
      setSelectedHamper(latest);
      selectedRef.current = latest;
      setConflict(false);
      setNotice('Bạn đang giữ bản chỉnh sửa của mình. Khi lưu, nội dung này sẽ thay thế bộ quà mới nhất; hệ thống không tự gộp hai bản.');
    } catch {
      setError('Không thể tải bộ quà mới nhất. Bản đang làm vẫn được giữ nguyên.');
    } finally {
      setBusy(false);
    }
  };

  return {
    catalogMeta,
    sharedHampers,
    sharedListReady,
    workspaceView,
    setWorkspaceView,
    detailProduct,
    setDetailProduct,
    selectedHamper,
    hamperName,
    setHamperName,
    draftItems,
    query,
    setQuery,
    scannerOpen,
    setScannerOpen,
    cartOpen,
    setCartOpen,
    dirty,
    busy,
    notice,
    setNotice,
    error,
    conflict,
    workspaceRestored,
    localDraftError,
    localDraftSaved,
    accountSwitchBlocked,
    retryPendingAccountSwitch,
    showSwitchPrompt,
    setShowSwitchPrompt,
    pendingHamperId,
    setPendingHamperId,
    pendingArchiveHamper,
    requestArchiveHamper,
    cancelArchiveHamper,
    confirmArchiveHamper,
    pricedLines,
    total,
    changedPriceCount,
    hasUnresolvedLine,
    hasStockIssue,
    canSave,
    searchResults,
    handleBack,
    requestNewHamper,
    requestOpenHamper,
    addProduct,
    changeQuantity,
    removeProduct,
    reloadLatestVersion,
    keepDraftOnLatestRevision,
    handleSave,
    discardAndSwitchHamper,
    markDraftDirty,
  };
}
