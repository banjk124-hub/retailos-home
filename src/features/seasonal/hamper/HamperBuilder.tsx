import { useCallback, useDeferredValue, useEffect, useMemo, useRef, useState } from 'react';
import type { RealtimeChannel } from '@supabase/supabase-js';
import { AlertTriangle, Camera, ChevronRight, Minus, Plus, Search, ShoppingBasket, Trash2, X } from 'lucide-react';
import { getCachedSnapshotDatasets, SHARED_DATASETS_UPDATED_EVENT } from '../../data/moduleDataService';
import { supabaseClient } from '../../auth/services/supabaseClient';
import BarcodeScanner from '../../scanner/components/BarcodeScanner';
import { isScannerSupportedDevice } from '../../scanner/integration';
import { useJourneyController, useJourneyPageIdentity } from '../../../platform/journey/JourneyControllerProvider';
import {
  parseTonGiaDataset,
  searchHamperProducts,
  captureHamperPriceBaseline,
  hasHamperPriceChanged,
  type HamperPriceBaseline,
  type HamperProduct,
} from './hamperPricing';
import {
  clearHamperWorkingState,
  commitHamperCatalogCache,
  getHamperCatalogCache,
  getHamperWorkingState,
  saveHamperWorkingState,
  getHamperSharedIndex,
  commitHamperSharedIndex,
  getHamperSharedDetail,
  commitHamperSharedDetail,
  upsertHamperSharedSummary,
  type HamperSharedSummary,
  type HamperDraftItemSnapshot,
  type HamperSavedItemSnapshot,
  type HamperSavedSnapshot,
} from './hamperLocalStore';
import './hamperBuilder.css';

type SavedHamperItem = HamperSavedItemSnapshot;
type SavedHamper = HamperSavedSnapshot & { itemCount?: number };
type DraftItem = HamperDraftItemSnapshot;

type CatalogMeta = {
  releaseId: string;
  snapshotDate: string;
};

type Props = {
  isOffline: boolean;
  isPageActive?: boolean;
  employeeName: string;
  onBack: () => void;
};

type PricedLine = {
  draft: DraftItem;
  product: HamperProduct | null;
  priceChanged: boolean;
  stockExceeded: boolean;
};

const money = new Intl.NumberFormat('vi-VN', {
  style: 'currency',
  currency: 'VND',
  maximumFractionDigits: 0,
});

function formatMoney(value: number): string {
  return money.format(value);
}

function formatHamperDate(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'Vừa cập nhật';
  return new Intl.DateTimeFormat('vi-VN', { day: '2-digit', month: 'short', year: 'numeric' }).format(date);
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

export default function HamperBuilder({ isOffline, isPageActive = true, employeeName, onBack }: Props) {
  const client = supabaseClient;
  const journey = useJourneyController();
  const pageIdentity = useJourneyPageIdentity();
  const [catalog, setCatalog] = useState<HamperProduct[]>([]);
  const [catalogMeta, setCatalogMeta] = useState<CatalogMeta | null>(null);
  const [catalogError, setCatalogError] = useState('');
  const [sharedHampers, setSharedHampers] = useState<SavedHamper[]>([]);
  const [sharedListReady, setSharedListReady] = useState(false);
  const [workspaceView, setWorkspaceView] = useState<'library' | 'builder'>('library');
  const [detailProduct, setDetailProduct] = useState<HamperProduct | null>(null);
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
  const [showSwitchPrompt, setShowSwitchPrompt] = useState(false);
  const [pendingHamperId, setPendingHamperId] = useState<string | null>(null);
  const dirtyRef = useRef(dirty);
  const selectedRef = useRef(selectedHamper);
  const requestIdRef = useRef<string | null>(null);
  const openRequestRef = useRef(0);
  const catalogLoadSequenceRef = useRef(0);
  const workingStateRef = useRef({ selectedHamper, hamperName, draftItems, dirty });
  const workingStateUserIdRef = useRef<string | null>(null);
  workingStateRef.current = { selectedHamper, hamperName, draftItems, dirty };
  const markDraftDirty = useCallback(() => {
    requestIdRef.current = null;
    setDirty(true);
    setLocalDraftSaved(false);
  }, []);
  dirtyRef.current = dirty;
  selectedRef.current = selectedHamper;

  const loadCatalog = useCallback(async () => {
    const sequence = ++catalogLoadSequenceRef.current;
    let featureCache: Awaited<ReturnType<typeof getHamperCatalogCache>> = undefined;
    try {
      featureCache = await getHamperCatalogCache();
      if (sequence !== catalogLoadSequenceRef.current) return;
      if (featureCache) {
        setCatalog(featureCache.products);
        setCatalogMeta({ releaseId: featureCache.releaseId, snapshotDate: featureCache.snapshotDate });
        setCatalogError('');
      }
    } catch (cacheError) {
      if (sequence === catalogLoadSequenceRef.current) {
        setCatalogError('Không thể đọc danh mục sản phẩm đã lưu trên thiết bị.');
      }
    }

    try {
      const records = await getCachedSnapshotDatasets(['ton-gia']);
      if (sequence !== catalogLoadSequenceRef.current) return;
      const record = records.find((item) => item.datasetId === 'ton-gia');
      if (!record) {
        if (!featureCache) setCatalogError('Thiết bị chưa có dữ liệu sản phẩm. Kết nối mạng để tải danh mục mới nhất.');
        return;
      }
      if (featureCache?.releaseId === record.releaseId && featureCache.snapshotDate === record.snapshotDate) {
        setCatalogError('');
        return;
      }

      // Parse the complete snapshot before replacing the last-known-good feature catalog.
      const products = parseTonGiaDataset(record.data);
      if (sequence !== catalogLoadSequenceRef.current) return;
      try {
        await commitHamperCatalogCache({
          releaseId: record.releaseId,
          snapshotDate: record.snapshotDate,
          publishedAt: record.publishedAt,
          products,
        });
      } catch (cacheWriteError) {
        if (sequence !== catalogLoadSequenceRef.current) return;
        // A valid source snapshot may still be used in this session, but a failed
        // feature-cache commit must never erase the previous durable catalog.
        if (cacheWriteError instanceof Error && cacheWriteError.message.includes('Catalog cũ hơn')) {
          const activeCache = await getHamperCatalogCache().catch(() => featureCache);
          if (activeCache) {
            setCatalog(activeCache.products);
            setCatalogMeta({ releaseId: activeCache.releaseId, snapshotDate: activeCache.snapshotDate });
          }
          setCatalogError('Dữ liệu cũ đã được bỏ qua; thông tin mới hơn trên thiết bị vẫn được giữ.');
          return;
        }
        setCatalog(products);
        setCatalogMeta({ releaseId: record.releaseId, snapshotDate: record.snapshotDate });
        setCatalogError('Đã đọc được danh mục mới nhưng chưa thể lưu vào thiết bị. Danh mục trước đó vẫn được giữ.');
        return;
      }
      if (sequence !== catalogLoadSequenceRef.current) return;
      setCatalog(products);
      setCatalogMeta({ releaseId: record.releaseId, snapshotDate: record.snapshotDate });
      setCatalogError('');
    } catch (loadError) {
      if (sequence !== catalogLoadSequenceRef.current) return;
      setCatalogError(featureCache
        ? 'Không thể cập nhật dữ liệu sản phẩm mới. Danh mục hợp lệ gần nhất trên thiết bị vẫn được giữ.'
        : 'Không thể đọc dữ liệu sản phẩm. Kết nối mạng để thử lại.');
    }
  }, []);

  const loadSharedHampers = useCallback(async (
    force = false,
    targetUserId?: string,
    initialCursor?: number,
  ): Promise<SavedHamper[]> => {
    if (!client) {
      setSharedListReady(true);
      setError('Danh sách bộ quà chưa sẵn sàng.');
      return [];
    }
    let userId = targetUserId ?? workspaceUserId;
    if (!userId) {
      const { data, error: sessionError } = await client.auth.getSession();
      if (sessionError) {
        setError('Không thể xác định nhân viên đang đăng nhập.');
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
    try {
      cachedIndex = await getHamperSharedIndex(userId);
    } catch {
      // A cache read failure must not erase the in-memory list or prevent an online recovery read.
      setError('Không thể đọc bản lưu trên thiết bị. Đang thử lấy danh sách mới nhất.');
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
        setError('Chưa có danh sách bộ quà trên thiết bị này. Kết nối mạng để tải lần đầu.');
      }
      return cachedIndex?.entries.map((entry) => ({ ...entry, items: [] })) ?? [];
    }

    const cursor = initialCursor ?? cachedIndex?.lastEventAt ?? Date.now() - 5000;
    try {
      const { data: rows, error: listError } = await client.rpc('list_tet_hampers');
      if (listError) {
        setSharedListReady(true);
        setError(cachedIndex
          ? 'Chưa thể làm mới danh sách bộ quà. Bản đã lưu trên thiết bị vẫn dùng được.'
          : 'Không thể tải danh sách bộ quà. Vui lòng thử lại khi có kết nối.');
        return cachedIndex?.entries.map((entry) => ({ ...entry, items: [] })) ?? [];
      }
      const summaries = (rows ?? []).map((row: {
        id: string;
        name: string;
        revision: number | string;
        status: 'active' | 'archived';
        created_at: string;
        updated_at: string;
        item_count: number | string;
      }) => ({
        id: row.id,
        name: row.name,
        revision: Number(row.revision),
        status: row.status,
        created_at: row.created_at,
        updated_at: row.updated_at,
        itemCount: Number(row.item_count ?? 0),
      })) as HamperSharedSummary[];
      try {
        await commitHamperSharedIndex({ userId, entries: summaries, lastEventAt: cursor });
      } catch {
        // A Broadcast may have advanced the local cache while this read was in flight.
        // Keep that newer cache instead of replacing it with this older query result.
        let latest: Awaited<ReturnType<typeof getHamperSharedIndex>> = undefined;
        try {
          latest = await getHamperSharedIndex(userId);
        } catch {
          // The existing record is unreadable; keep the server result in memory without overwriting it.
        }
        if (latest) {
          applyEntries(latest.entries);
          return latest.entries.map((entry) => ({ ...entry, items: [] }));
        }
        applyEntries(summaries);
        setError('Danh sách đã tải nhưng chưa thể lưu bản sao trên thiết bị. Hãy giữ kết nối để tiếp tục.');
        return summaries.map((entry) => ({ ...entry, items: [] }));
      }
      applyEntries(summaries);
      setError('');
      return summaries.map((entry) => ({ ...entry, items: [] }));
    } catch {
      setSharedListReady(true);
      setError(cachedIndex
        ? 'Chưa thể đối chiếu danh sách bộ quà. Bản đã lưu trên thiết bị vẫn dùng được.'
        : 'Không thể tải danh sách bộ quà. Vui lòng thử lại khi có kết nối.');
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
        getHamperSharedIndex(userId),
        getHamperSharedDetail(userId, hamperId),
      ]);
      cached = detail;
      const summary = index?.entries.find((entry) => entry.id === hamperId);
      if (cached && !force && (!summary || cached.revision >= summary.revision)) return cached;
      if ((isOffline || !navigator.onLine) && cached) return cached;
      if ((isOffline || !navigator.onLine) && !cached) {
        setError('Bộ quà này chưa được lưu trên thiết bị. Kết nối mạng để mở.');
        return null;
      }
    } catch {
      // Preserve the in-memory view and try the authorized server read when online.
      setError('Không thể đọc bản lưu trên thiết bị. Đang thử mở bộ quà từ hệ thống.');
    }
    if ((isOffline || !navigator.onLine) && !cached) {
      setError('Bộ quà này chưa có trên thiết bị. Kết nối mạng để mở.');
      return null;
    }

    try {
      const { data: detailData, error: detailError } = await client.rpc('get_tet_hamper_detail', {
        p_hamper_id: hamperId,
      });
      if (detailError || !detailData || typeof detailData !== 'object') {
        setError('Không thể mở bộ quà đã chọn.');
        return cached ?? null;
      }
      const row = detailData as {
        id: string;
        name: string;
        revision: number | string;
        status: 'active' | 'archived';
        created_at: string;
        updated_at: string;
        items: Array<Omit<SavedHamperItem, 'applied_price' | 'regular_price' | 'quantity'> & {
          applied_price: number | string;
          regular_price: number | string | null;
          quantity: number | string;
        }>;
      };
      if (row.id !== hamperId || !Array.isArray(row.items)) {
        setError('Thông tin bộ quà nhận được chưa đầy đủ.');
        return cached ?? null;
      }
      const result = {
        ...row,
        revision: Number(row.revision),
        items: row.items.map((item) => ({
          ...item,
          quantity: Number(item.quantity),
          applied_price: Number(item.applied_price),
          regular_price: item.regular_price === null ? null : Number(item.regular_price),
        })),
      } as SavedHamper;
      try {
        await commitHamperSharedDetail(userId, result);
      } catch {
        setError('Đã mở được bộ quà nhưng chưa thể lưu bản sao trên thiết bị. Hãy giữ kết nối để hoàn tất.');
      }
      if (!workspaceUserId || workspaceUserId === userId) {
        setSharedHampers((current) => {
          const summary = {
            id: result.id, name: result.name, revision: result.revision, status: result.status,
            created_at: result.created_at, updated_at: result.updated_at, itemCount: result.items.length, items: [],
          } as SavedHamper;
          const next = current.filter((entry) => entry.id !== result.id);
          return [summary, ...next].sort((a, b) => b.updated_at.localeCompare(a.updated_at));
        });
      }
      setError('');
      return result;
    } catch {
      setError('Không thể tải bộ quà đã chọn. Bản đã lưu trên thiết bị vẫn được giữ nguyên.');
      return cached ?? null;
    }
  }, [client, workspaceUserId, isOffline]);

  const selectHamper = useCallback((hamper: SavedHamper) => {
    openRequestRef.current += 1;
    setSelectedHamper(hamper);
    setHamperName(hamper.name);
    setDraftItems(hamper.items.map((item) => ({
      goldcode: item.goldcode,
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
    if (dirty) {
      setPendingHamperId('new');
      setShowSwitchPrompt(true);
      return;
    }
    void startNewHamper();
  };

  const discardAndSwitchHamper = async () => {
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
      if (!active || currentUserId === userId) return;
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
          });
        } catch {
          setLocalDraftError('Không thể xác nhận lưu bản nháp trước khi đổi tài khoản. Bản nháp cũ vẫn được giữ trong bộ nhớ hiện tại cho đến khi phiên làm việc kết thúc.');
        }
      }
      if (!active || sequence !== restoreSequence) return;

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

      try {
        if (userId) {
          const saved = await getHamperWorkingState(userId);
          if (!active || sequence !== restoreSequence) return;
          if (saved) {
            setSelectedHamper(saved.selectedHamper);
            selectedRef.current = saved.selectedHamper;
            setHamperName(saved.hamperName);
            setDraftItems(saved.draftItems);
            setDirty(true);
            setLocalDraftSaved(true);
            dirtyRef.current = true;
            setConflict(false);
            setNotice('Đã khôi phục bản nháp được lưu trên thiết bị.');
            if (saved.selectedHamper) {
              try {
                const cachedIndex = await getHamperSharedIndex(userId);
                if (!active || sequence !== restoreSequence) return;
                const latest = cachedIndex?.entries.find((entry) => entry.id === saved.selectedHamper?.id);
                if (!latest || latest.revision > saved.selectedHamper.revision) {
                  setConflict(true);
                  setNotice('Bộ quà đã có thay đổi mới. Bản nháp trên thiết bị vẫn được giữ nguyên để bạn quyết định.');
                } else if (latest.revision < saved.selectedHamper.revision) {
                  setNotice('Đã khôi phục bản nháp. Danh sách đã lưu sẽ được kiểm tra khi kết nối trở lại.');
                }
              } catch {
                setNotice('Đã khôi phục bản nháp. Chưa thể đối chiếu danh sách đã lưu trên thiết bị; nội dung vẫn được giữ nguyên.');
              }
            }
          }
        }
      } catch (restoreError) {
        if (active && sequence === restoreSequence) {
          setLocalDraftError('Không thể khôi phục bản nháp trên thiết bị. Dữ liệu cũ vẫn được giữ lại để kiểm tra.');
        }
      } finally {
        if (active && sequence === restoreSequence) setWorkspaceRestored(true);
      }
    };

    const authListener = client.auth.onAuthStateChange((_event, session) => {
      const nextUserId = session?.user.id ?? null;
      queueMicrotask(() => { void restoreForUser(nextUserId); });
    });

    void client.auth.getSession().then(({ data, error: sessionError }) => {
      if (sessionError) throw sessionError;
      return restoreForUser(data.session?.user.id ?? null);
    }).catch((restoreError) => {
      if (active) {
        setLocalDraftError(restoreError instanceof Error
          ? 'Không thể xác định phiên làm việc để khôi phục bản nháp: ' + restoreError.message
          : 'Không thể xác định phiên làm việc để khôi phục bản nháp.');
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
      }).then(() => {
        setLocalDraftError('');
        setLocalDraftSaved(true);
      }).catch((saveError) => {
        setLocalDraftSaved(false);
        setLocalDraftError(saveError instanceof Error
          ? 'Bản nháp vẫn đang mở nhưng chưa lưu bền vững được trên thiết bị: ' + saveError.message
          : 'Không thể lưu bản nháp trên thiết bị.');
      });
    }, 150);
    return () => window.clearTimeout(timeout);
  }, [workspaceRestored, workspaceUserId, dirty, selectedHamper, hamperName, draftItems]);

  useEffect(() => {
    if (!isPageActive) return;
    void loadCatalog();
    // The Realtime bootstrap owns the single initial shared-list read; repeat mounts use cache.
  }, [isPageActive, loadCatalog]);

  useEffect(() => {
    const handleSnapshotUpdate = (event: Event) => {
      if (!isPageActive) return;
      const detail = (event as CustomEvent<{ updatedDatasetIds?: string[] }>).detail;
      if (!detail?.updatedDatasetIds?.includes('ton-gia')) return;
      void loadCatalog();
    };
    window.addEventListener(SHARED_DATASETS_UPDATED_EVENT, handleSnapshotUpdate);
    return () => window.removeEventListener(SHARED_DATASETS_UPDATED_EVENT, handleSnapshotUpdate);
  }, [isPageActive, loadCatalog]);

  useEffect(() => {
    if (!client || !isPageActive) return;
    let channel: RealtimeChannel | null = null;
    let cancelled = false;
    let replayedMessages = 0;
    let reconciliationStarted = false;
    const authListener = client.auth.onAuthStateChange((_event, session) => {
      if (session?.access_token) client.realtime.setAuth(session.access_token);
    });

    type HamperBroadcastPayload = {
      hamperId?: string;
      revision?: number;
      action?: 'created' | 'updated';
      name?: string;
      status?: 'active' | 'archived';
      itemCount?: number;
      createdAt?: string;
      updatedAt?: string;
    };
    type HamperBroadcastMessage = {
      payload: HamperBroadcastPayload;
      meta?: { replayed?: boolean };
    };

    const handleBroadcast = (message: HamperBroadcastMessage, userId: string) => {
      const payload = message.payload;
      const hamperId = payload?.hamperId;
      if (!hamperId || typeof payload.revision !== 'number') return;
      const eventAt = Date.now() - 3000;

      if (typeof payload.name === 'string' && (payload.status === 'active' || payload.status === 'archived') &&
          typeof payload.createdAt === 'string' && typeof payload.updatedAt === 'string') {
        const summary: HamperSharedSummary = {
          id: hamperId,
          name: payload.name,
          revision: payload.revision,
          status: payload.status,
          created_at: payload.createdAt,
          updated_at: payload.updatedAt,
          ...(typeof payload.itemCount === 'number' ? { itemCount: payload.itemCount } : {}),
        };
        void upsertHamperSharedSummary(userId, summary, eventAt).then(async () => {
          const index = await getHamperSharedIndex(userId);
          if (index && (!workspaceUserId || workspaceUserId === userId)) {
            setSharedHampers(index.entries.map((entry) => ({ ...entry, items: [] })));
          }
        }).catch(() => {
          // A failed local cache write must not clear the last-known-good list.
        });
      } else if (!reconciliationStarted) {
        // A payload without the committed summary indicates schema drift; reconcile once, not once per item.
        reconciliationStarted = true;
        void loadSharedHampers(true, userId, Date.now() - 3000);
      }

      const current = selectedRef.current;
      if (current?.id === hamperId && payload.revision > current.revision) {
        if (dirtyRef.current) {
          setConflict(true);
          setNotice('Bộ quà này vừa được người khác thay đổi. Phần bạn đang làm vẫn được giữ nguyên.');
        } else {
          void loadHamperDetails(hamperId, true, userId).then((refreshed) => {
            if (refreshed && !dirtyRef.current && selectedRef.current?.id === hamperId) {
              selectHamper(refreshed);
            }
          });
        }
      }

      if (message.meta?.replayed) {
        replayedMessages += 1;
        if (replayedMessages >= 100 && !reconciliationStarted) {
          reconciliationStarted = true;
          void loadSharedHampers(true, userId, Date.now() - 3000);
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
        const cachedIndex = await getHamperSharedIndex(userId);
        if (cachedIndex) replaySince = cachedIndex.lastEventAt || replaySince;
        const replayExpired = !cachedIndex || cachedIndex.lastEventAt === 0 ||
          Date.now() - cachedIndex.lastEventAt >= 3 * 24 * 60 * 60 * 1000;
        if (replayExpired) {
          replaySince = Date.now() - 3000;
          await loadSharedHampers(true, userId, replaySince);
        }
      } catch {
        // Keep the current in-memory list. A failed cache read must not trigger a destructive reset.
      }
      if (cancelled) return;

      const targetChannel = client.channel('tet-hampers', {
        config: {
          private: true,
          broadcast: { replay: { since: replaySince, limit: 100 } },
        },
      });
      const registerBroadcast = targetChannel.on as unknown as (
        type: 'broadcast',
        filter: { event: string },
        callback: (message: HamperBroadcastMessage) => void,
      ) => RealtimeChannel;
      channel = registerBroadcast.call(
        targetChannel,
        'broadcast',
        { event: 'hamper.changed' },
        (message) => handleBroadcast(message, userId),
      ).subscribe((status) => {
        // Cache is the read path. SUBSCRIBED only confirms the notification channel;
        // Replay delivers missed committed changes without reloading the whole list.
        if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
          // Keep the cached list available; the channel will reconnect and Replay on recovery.
        }
      });
    })();

    return () => {
      cancelled = true;
      authListener.data.subscription.unsubscribe();
      if (channel) void client.removeChannel(channel);
    };
  }, [client, isPageActive, loadHamperDetails, loadSharedHampers, selectHamper, upsertHamperSharedSummary, workspaceUserId]);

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
    evaluate: () => busy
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
  }, pageIdentity), [busy, dirty, localDraftError, journey, pageIdentity]);

  const productMap = useMemo(() => new Map(catalog.map((product) => [product.goldcode, product])), [catalog]);
  const pricedLines = useMemo<PricedLine[]>(() => draftItems.map((draft) => {
    const product = productMap.get(draft.goldcode) ?? null;
    const baseline = getDraftPriceBaseline(draft);
    const priceChanged = Boolean(baseline && product && hasHamperPriceChanged(baseline, product));
    const stockExceeded = !product || product.stock === null || draft.quantity > product.stock;
    return { draft, product, priceChanged, stockExceeded };
  }), [draftItems, productMap]);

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
    if (!product.price.valid || product.price.appliedPrice === null) {
      setError('Giá hiển thị của sản phẩm chưa xác định được. Không thể thêm vào Hamper.');
      return;
    }
    if (product.stock === null || product.stock <= 0) {
      setError('Sản phẩm hiện không có tồn khả dụng để chọn.');
      return;
    }
    const existing = draftItems.find((item) => item.goldcode === product.goldcode);
    if (existing && existing.quantity + 1 > product.stock) {
      setError('Số lượng chọn đã chạm mức tồn hiện tại.');
      return;
    }
    setDraftItems((current) => {
      const found = current.find((item) => item.goldcode === product.goldcode);
      const baseline = catalogMeta
        ? captureHamperPriceBaseline(product, catalogMeta.releaseId, catalogMeta.snapshotDate)
        : undefined;
      if (found) return current.map((item) => item.goldcode === product.goldcode
        ? { ...item, quantity: item.quantity + 1, priceBaseline: item.priceBaseline ?? (item.savedItem ? undefined : baseline) }
        : item);
      return [...current, { goldcode: product.goldcode, quantity: 1, ...(baseline ? { priceBaseline: baseline } : {}) }];
    });
    markDraftDirty();
    setNotice('');
  };

  const changeQuantity = (goldcode: string, delta: number) => {
    const line = pricedLines.find((item) => item.draft.goldcode === goldcode);
    if (!line?.product) return;
    const next = line.draft.quantity + delta;
    if (next <= 0) {
      setDraftItems((current) => current.filter((item) => item.goldcode !== goldcode));
      markDraftDirty();
      return;
    }
    if (line.product.stock === null || next > line.product.stock) {
      setError('Số lượng không được vượt quá tồn hiện tại của sản phẩm.');
      return;
    }
    setDraftItems((current) => current.map((item) => item.goldcode === goldcode ? { ...item, quantity: next } : item));
    markDraftDirty();
    setError('');
  };

  const removeProduct = (goldcode: string) => {
    setDraftItems((current) => current.filter((item) => item.goldcode !== goldcode));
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
    const itemsPayload = pricedLines.map((line) => {
      const product = line.product!;
      return {
        goldcode: product.goldcode,
        barcode: product.barcode,
        product_name: product.name,
        image_url: product.imageUrl,
        quantity: line.draft.quantity,
        applied_price: product.price.appliedPrice,
        regular_price: product.price.regularPrice,
        promotion_label: product.price.promotionLabel,
        raw_display_price: product.displayPriceRaw,
        snapshot_release_id: catalogMeta.releaseId,
        snapshot_date: catalogMeta.snapshotDate,
      };
    });
    setBusy(true);
    setError('');
    setNotice('');
    requestIdRef.current = requestIdRef.current ?? crypto.randomUUID();
    let serverCommitted = false;
    try {
      const { data, error: saveError } = await client.rpc('save_tet_hamper', {
        p_hamper_id: selectedHamper?.id ?? null,
        p_expected_revision: selectedHamper?.revision ?? 0,
        p_request_id: requestIdRef.current,
        p_name: hamperName.trim(),
        p_items: itemsPayload,
      });
      if (saveError) {
        if (saveError.code === '40001' || String(saveError.message).includes('HAMPer_REVISION_CONFLICT')) {
          setConflict(true);
          setError('Bộ quà đã được người khác cập nhật trước bạn. Bản đang làm vẫn được giữ nguyên. Hãy chọn cách xử lý trước khi lưu tiếp.');
          if (selectedHamper) await loadHamperDetails(selectedHamper.id, true);
        } else {
          setError('Không thể lưu bộ quà. Nội dung đang chỉnh sửa vẫn được giữ nguyên để thử lại.');
        }
        return;
      }

      const savedResult = data as {
        id: string;
        name: string;
        revision: number;
        status: 'active' | 'archived';
        updated_at: string;
      } | null;
      if (!savedResult?.id || !savedResult.updated_at) {
        throw new Error('Phản hồi lưu bộ quà không đầy đủ.');
      }
      serverCommitted = true;
      const userId = workspaceUserId ?? (await client.auth.getSession()).data.session?.user.id ?? '';
      if (!userId) throw new Error('Không xác định được nhân viên để cập nhật bản lưu trên thiết bị.');
      const localItems = itemsPayload.map((item, index) => ({
        ...item,
        id: savedResult.id + ':' + index,
        hamper_id: savedResult.id,
      })) as SavedHamperItem[];
      const saved: SavedHamper = {
        id: savedResult.id,
        name: savedResult.name,
        revision: Number(savedResult.revision),
        status: savedResult.status,
        created_at: selectedHamper?.created_at ?? savedResult.updated_at,
        updated_at: savedResult.updated_at,
        items: localItems,
      };

      // The RPC response and submitted payload are authoritative for this device.
      // Persist them locally instead of issuing read-after-write list/detail queries.
      await commitHamperSharedDetail(userId, saved);
      const updatedIndex = await getHamperSharedIndex(userId);
      if (updatedIndex && (!workspaceUserId || workspaceUserId === userId)) {
        setSharedHampers(updatedIndex.entries.map((entry) => ({ ...entry, items: [] })));
      }
      requestIdRef.current = null;

      try {
        await clearHamperWorkingState(userId);
        setLocalDraftError('');
      } catch {
        setLocalDraftError('Bộ quà đã lưu và chia sẻ, nhưng bản nháp trên thiết bị chưa được dọn. Đừng tạo thêm bản mới từ bản nháp cũ.');
      }
      selectHamper(saved);
      setNotice('Đã lưu bộ quà và chia sẻ với nhân viên.');
    } catch {
      setError(serverCommitted
        ? 'Bộ quà đã được lưu trên hệ thống nhưng thiết bị chưa cập nhật xong bản lưu cục bộ. Nội dung vẫn được giữ lại để hoàn tất.'
        : 'Kết nối bị gián đoạn. Nội dung đang chỉnh sửa vẫn được giữ nguyên; bạn có thể thử lưu lại.');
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
      else setError('Không thể tải phiên bản mới nhất. Bản sửa hiện tại vẫn được giữ nguyên.');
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
        setError('Không thể tải bộ quà mới nhất. Bản đang làm vẫn được giữ nguyên.');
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

  const renderCart = () => (
    <section className="tet-hamper-cart" aria-label="Bộ quà đang chọn">
      <header className="tet-hamper-cart__header">
        <div>
          <span className="tet-hamper-kicker">BỘ QUÀ ĐANG TẠO</span>
          <h2>Sản phẩm đã chọn</h2>
        </div>
        <span className="tet-hamper-cart__count">{draftItems.length} sản phẩm</span>
      </header>
      <label className="tet-hamper-name">
        <span>Tên bộ quà</span>
        <input value={hamperName} maxLength={80} disabled={busy || !workspaceRestored} onChange={(event) => { setHamperName(event.target.value); markDraftDirty(); }} placeholder="Ví dụ: Quà Tết gia đình" />
      </label>
      {draftItems.length === 0 ? (
        <div className="tet-hamper-cart__empty">
          <ShoppingBasket size={28} />
          <strong>Bộ quà chưa có sản phẩm</strong>
          <p>Tìm sản phẩm hoặc quét mã để bắt đầu.</p>
        </div>
      ) : (
        <div className="tet-hamper-cart__items">
          {pricedLines.map((line) => {
            const product = line.product;
            const applied = product?.price.appliedPrice;
            const baseline = getDraftPriceBaseline(line.draft);
            return (
              <article className="tet-hamper-line" key={line.draft.goldcode}>
                {product?.imageUrl
                  ? <img src={product.imageUrl} alt="" loading="lazy" />
                  : <div className="tet-hamper-line__image"><ShoppingBasket size={20} /></div>}
                <div className="tet-hamper-line__body">
                  <strong>{product?.name ?? line.draft.savedItem?.product_name ?? line.draft.goldcode}</strong>
                  <small>Mã hàng {line.draft.goldcode}{product?.source ? ' · ' + product.source : ''}</small>
                  {applied !== null && applied !== undefined
                    ? <span className="tet-hamper-line__price">{formatMoney(applied)} / sản phẩm</span>
                    : <span className="tet-hamper-line__warning">Chưa xác định được giá mới</span>}
                  {line.priceChanged && baseline && applied !== null && applied !== undefined && (
                    <span className="tet-hamper-line__warning">Giá bán đã thay đổi: {formatMoney(baseline.appliedPrice)} → {formatMoney(applied)}. Tổng tiền đã được tính lại.</span>
                  )}
                  {line.stockExceeded && <span className="tet-hamper-line__warning">Tồn hiện tại {product?.stock ?? 'không xác định'} · Đang chọn {line.draft.quantity}</span>}
                  <div className="tet-hamper-quantity">
                    <button type="button" aria-label="Giảm số lượng" disabled={busy || !workspaceRestored} onClick={() => changeQuantity(line.draft.goldcode, -1)}><Minus size={14} /></button>
                    <strong>{line.draft.quantity}</strong>
                    <button type="button" aria-label="Tăng số lượng" disabled={busy || !product || product.stock === null || line.draft.quantity >= product.stock} onClick={() => changeQuantity(line.draft.goldcode, 1)}><Plus size={14} /></button>
                    <button type="button" className="tet-hamper-quantity__remove" aria-label="Xóa sản phẩm" disabled={busy || !workspaceRestored} onClick={() => removeProduct(line.draft.goldcode)}><Trash2 size={14} /></button>
                  </div>
                </div>
                <strong className="tet-hamper-line__total">{applied !== null && applied !== undefined ? formatMoney(applied * line.draft.quantity) : '—'}</strong>
              </article>
            );
          })}
        </div>
      )}
      <div className="tet-hamper-total">
        <span>Tổng tạm tính</span>
        <strong>{hasUnresolvedLine ? 'Chưa xác định' : formatMoney(total)}</strong>
      </div>
      <p className="tet-hamper-stock-note">Số lượng được kiểm tra theo tồn hiện tại. Việc tạo bộ quà không giữ chỗ hoặc trừ tồn.</p>
      {changedPriceCount > 0 && <div className="tet-hamper-alert tet-hamper-alert--warning" role="status">
        <AlertTriangle size={16} />
        <span>{changedPriceCount} sản phẩm đã thay đổi giá so với lần lưu gần nhất. Tổng tiền đã được tính lại theo giá mới.</span>
      </div>}
      {hasUnresolvedLine && <div className="tet-hamper-alert tet-hamper-alert--warning" role="alert">Có sản phẩm chưa xác định được giá mới. Hãy cập nhật hoặc xóa sản phẩm đó trước khi lưu.</div>}
      {hasStockIssue && <div className="tet-hamper-alert tet-hamper-alert--warning" role="alert">Có sản phẩm vượt tồn hiện tại. Hãy điều chỉnh số lượng trước khi lưu.</div>}
      {error && <div className="tet-hamper-alert tet-hamper-alert--error" role="alert">{error}</div>}
      {conflict && selectedHamper && (
        <div className="tet-hamper-conflict">
          <strong>Bộ quà đã được thay đổi</strong>
          <p>Bản bạn đang làm vẫn được giữ nguyên. Chọn cách tiếp tục.</p>
          <button type="button" onClick={() => void reloadLatestVersion()}>Dùng bản mới nhất</button>
          <button type="button" onClick={() => void keepDraftOnLatestRevision()}>Giữ bản của tôi và lưu tiếp</button>
        </div>
      )}

      <button type="button" className="tet-hamper-save" disabled={!canSave} onClick={() => void handleSave()}>
        {busy ? 'Đang lưu…' : selectedHamper ? 'Lưu thay đổi' : 'Lưu và chia sẻ bộ quà'}
      </button>
      {isOffline && <p className="tet-hamper-offline">Bạn vẫn có thể tiếp tục chọn sản phẩm. Bộ quà chỉ được chia sẻ sau khi bạn xác nhận lưu khi có mạng.</p>}
    </section>
  );

  const renderProductDetail = () => {
    if (!detailProduct) return null;
    const product = detailProduct;
    const hasPrice = product.price.valid && product.price.appliedPrice !== null;
    const canAdd = !busy && workspaceRestored && hasPrice && product.stock !== null && product.stock > 0;
    return (
      <div
        className="tet-hamper-detail-layer"
        role="presentation"
        onMouseDown={(event) => { if (event.target === event.currentTarget) setDetailProduct(null); }}
      >
        <section className="tet-hamper-detail" role="dialog" aria-modal="true" aria-labelledby="tet-hamper-detail-title">
          <header className="tet-hamper-detail__header">
            <span>Thông tin sản phẩm</span>
            <button type="button" aria-label="Đóng thông tin sản phẩm" onClick={() => setDetailProduct(null)}><X size={19} /></button>
          </header>
          <div className="tet-hamper-detail__media">
            {product.imageUrl
              ? <img src={product.imageUrl} alt={product.name} />
              : <ShoppingBasket size={42} />}
          </div>
          <div className="tet-hamper-detail__content">
            <span className="tet-hamper-detail__source">{product.source}</span>
            <h2 id="tet-hamper-detail-title">{product.name}</h2>
            {hasPrice ? (
              <div className="tet-hamper-detail__price">
                <strong>{formatMoney(product.price.appliedPrice!)}</strong>
                {product.price.regularPrice !== null && <del>{formatMoney(product.price.regularPrice)}</del>}
                {product.price.promotionLabel && <span>{product.price.promotionLabel}</span>}
              </div>
            ) : (
              <p className="tet-hamper-alert tet-hamper-alert--warning">{product.price.error || 'Chưa xác định được giá bán.'}</p>
            )}
            <div className={'tet-hamper-detail__stock' + (product.stock === null || product.stock <= 0 ? ' is-low' : '')}>
              <span>{product.stock === null ? 'Chưa xác định tồn' : product.stock <= 0 ? 'Hiện đã hết hàng' : 'Còn hàng'}</span>
              {product.stock !== null && <strong>{new Intl.NumberFormat('vi-VN').format(product.stock)}</strong>}
            </div>
            {product.price.savingAmount > 0 && (
              <p className="tet-hamper-detail__saving">Tiết kiệm {formatMoney(product.price.savingAmount)} ({Math.round(product.price.savingPercent)}%)</p>
            )}
            <dl className="tet-hamper-detail__identifiers">
              <div><dt>Mã hàng</dt><dd>{product.goldcode}</dd></div>
              <div><dt>Mã vạch</dt><dd>{product.barcode || 'Chưa có'}</dd></div>
            </dl>
            <button type="button" className="tet-hamper-detail__add" disabled={!canAdd} onClick={() => { addProduct(product); setDetailProduct(null); }}>
              <Plus size={18} /> Thêm vào bộ quà
            </button>
          </div>
        </section>
      </div>
    );
  };

  return (
    <section className="tet-hamper-builder" aria-label="Hamper tự chọn">
      {scannerOpen && (
        <BarcodeScanner
          mode="single"
          onDetected={(value) => { setQuery(value); setScannerOpen(false); }}
          onClose={() => setScannerOpen(false)}
        />
      )}

      {workspaceView === 'library' ? (
        <>
          <header className="tet-hamper-builder__top">
            <button type="button" className="tet-hamper-back" disabled={busy} onClick={onBack}>‹ <span>Không gian Tết</span></button>
            <div>
              <span className="tet-hamper-kicker">QUÀ TẾT · BỘ QUÀ CỦA CỬA HÀNG</span>
              <h1>Hamper tự chọn</h1>
              <p>Tạo bộ quà theo nhu cầu và chia sẻ với đồng nghiệp.</p>
            </div>
            <span className="tet-hamper-employee">{employeeName}</span>
          </header>

          {!workspaceRestored && <div className="tet-hamper-toast" role="status">Đang khôi phục công việc trên thiết bị…</div>}
          {localDraftError && <div className="tet-hamper-alert tet-hamper-alert--warning" role="status">{localDraftError}</div>}
          {notice && <div className="tet-hamper-toast" role="status"><span>{notice}</span><button type="button" aria-label="Đóng thông báo" onClick={() => setNotice('')}>×</button></div>}
          {error && <div className="tet-hamper-alert tet-hamper-alert--error" role="alert">{error}</div>}

          <div className="tet-hamper-library">
            <section className="tet-hamper-library__intro">
              <div>
                <span className="tet-hamper-kicker">BẮT ĐẦU TỪ ĐÂU?</span>
                <h2>Những bộ quà đã lưu</h2>
                <p>Mở một bộ quà để xem và chỉnh sửa, hoặc bắt đầu một bộ quà mới.</p>
              </div>
              <button type="button" className="tet-hamper-library__create" disabled={busy || !workspaceRestored} onClick={requestNewHamper}>
                <Plus size={18} /> Tạo bộ quà
              </button>
            </section>

            {dirty && (
              <button type="button" className="tet-hamper-draft-card" onClick={() => setWorkspaceView('builder')}>
                <span className="tet-hamper-draft-card__eyebrow">BỘ QUÀ ĐANG LÀM</span>
                <strong>{hamperName.trim() || 'Bộ quà chưa đặt tên'}</strong>
                <span>{draftItems.length} sản phẩm · {localDraftSaved ? 'Đã lưu trên thiết bị này' : 'Đang lưu trên thiết bị này'}</span>
                <span className="tet-hamper-draft-card__action">Tiếp tục <ChevronRight size={17} /></span>
              </button>
            )}

            <section className="tet-hamper-library__collection" aria-label="Bộ quà đã lưu">
              <header>
                <div><h2>Bộ quà đã lưu</h2><p>Danh sách được lưu và chia sẻ trong phạm vi được cấp quyền.</p></div>
                <span>{sharedHampers.length} bộ</span>
              </header>
              {!sharedListReady ? (
                <div className="tet-hamper-library__loading">Đang mở danh sách bộ quà…</div>
              ) : sharedHampers.length === 0 ? (
                <div className="tet-hamper-library__empty">
                  <ShoppingBasket size={30} />
                  <h3>Chưa có bộ quà nào</h3>
                  <p>Bắt đầu chọn sản phẩm để tạo bộ quà đầu tiên.</p>
                  <button type="button" disabled={busy || !workspaceRestored} onClick={requestNewHamper}>Tạo bộ quà đầu tiên <ChevronRight size={17} /></button>
                </div>
              ) : (
                <div className="tet-hamper-library__grid">
                  {sharedHampers.map((hamper, index) => (
                    <button
                      type="button"
                      disabled={busy || !workspaceRestored}
                      key={hamper.id}
                      className="tet-hamper-library-card"
                      onClick={() => requestOpenHamper(hamper.id)}
                    >
                      <span className="tet-hamper-library-card__index">{String(index + 1).padStart(2, '0')}</span>
                      <span className="tet-hamper-library-card__body">
                        <strong>{hamper.name}</strong>
                        <small>{hamper.itemCount !== undefined ? hamper.itemCount + ' sản phẩm' : 'Bộ quà đã lưu'} · {formatHamperDate(hamper.updated_at)}</small>
                      </span>
                      <ChevronRight size={19} />
                    </button>
                  ))}
                </div>
              )}
            </section>
          </div>
        </>
      ) : (
        <>
          <header className="tet-hamper-builder__top">
            <button type="button" className="tet-hamper-back" disabled={busy} onClick={handleBack}>‹ <span>Danh sách bộ quà</span></button>
            <div>
              <span className="tet-hamper-kicker">HAMper TỰ CHỌN</span>
              <h1>{selectedHamper ? 'Chỉnh sửa bộ quà' : 'Tạo bộ quà mới'}</h1>
              <p>{hamperName.trim() || 'Tìm sản phẩm, kiểm tra thông tin và thêm vào bộ quà.'}</p>
            </div>
            <span className="tet-hamper-employee">{employeeName}</span>
          </header>

          {!workspaceRestored && <div className="tet-hamper-toast" role="status">Đang khôi phục bản nháp trên thiết bị…</div>}
          {localDraftError && <div className="tet-hamper-alert tet-hamper-alert--warning" role="status">{localDraftError}</div>}
          {notice && <div className="tet-hamper-toast" role="status"><span>{notice}</span><button type="button" aria-label="Đóng thông báo" onClick={() => setNotice('')}>×</button></div>}

          <div className="tet-hamper-builder__layout">
            <div className="tet-hamper-builder__main">
              <section className="tet-hamper-search" aria-label="Tìm và chọn sản phẩm">
                <div className="tet-hamper-search__heading">
                  <div>
                    <span className="tet-hamper-kicker">KHÁM PHÁ SẢN PHẨM</span>
                    <h2>Thêm sản phẩm vào bộ quà</h2>
                    <p>Tìm theo tên, mã hàng hoặc quét mã vạch.</p>
                  </div>
                  {isScannerSupportedDevice() && (
                    <button type="button" className="tet-hamper-scan" disabled={busy || !workspaceRestored} onClick={() => setScannerOpen(true)}>
                      <Camera size={18} /> Quét mã
                    </button>
                  )}
                </div>
                <div className="tet-hamper-search__field">
                  <Search size={19} />
                  <input
                    value={query}
                    onChange={(event) => setQuery(event.target.value)}
                    placeholder="Tên sản phẩm, mã hàng hoặc mã vạch…"
                    aria-label="Tìm sản phẩm theo tên hoặc mã"
                  />
                  {query && <button type="button" aria-label="Xóa nội dung tìm kiếm" onClick={() => setQuery('')}><X size={16} /></button>}
                </div>
                <div className="tet-hamper-snapshot">
                  {catalogMeta ? 'Giá bán và tồn hiện tại được lấy từ dữ liệu mới nhất trên thiết bị.' : catalogError || 'Đang chuẩn bị dữ liệu sản phẩm.'}
                </div>
                {catalogError && <div className="tet-hamper-alert tet-hamper-alert--warning" role="status">{catalogError}</div>}

                {query.trim() ? (
                  <div className="tet-hamper-products">
                    {searchResults.length === 0 ? (
                      <div className="tet-hamper-empty-search">
                        <Search size={25} />
                        <strong>Chưa tìm thấy sản phẩm phù hợp</strong>
                        <span>Thử tên khác hoặc quét lại mã vạch.</span>
                      </div>
                    ) : searchResults.map((product) => (
                      <article className="tet-hamper-product" key={product.goldcode}>
                        <button
                          type="button"
                          className="tet-hamper-product__detail"
                          onClick={() => setDetailProduct(product)}
                          aria-label={'Xem thông tin ' + product.name}
                        >
                          {product.imageUrl
                            ? <img src={product.imageUrl} alt="" loading="lazy" />
                            : <span className="tet-hamper-product__image"><ShoppingBasket size={25} /></span>}
                          <span className="tet-hamper-product__body">
                            <small className="tet-hamper-product__source">{product.source}</small>
                            <strong>{product.name}</strong>
                            {product.price.valid && product.price.appliedPrice !== null ? (
                              <span className="tet-hamper-product__price">
                                <strong>{formatMoney(product.price.appliedPrice)}</strong>
                                {product.price.regularPrice !== null && <del>{formatMoney(product.price.regularPrice)}</del>}
                              </span>
                            ) : (
                              <span className="tet-hamper-line__warning">{product.price.error || 'Chưa xác định được giá bán'}</span>
                            )}
                            <span className="tet-hamper-product__meta">
                              {product.price.promotionLabel && <em>{product.price.promotionLabel}</em>}
                              <span className={product.stock === null || product.stock <= 0 ? 'is-low' : 'is-available'}>
                                {product.stock === null ? 'Chưa rõ tồn' : product.stock <= 0 ? 'Hết hàng' : 'Còn ' + new Intl.NumberFormat('vi-VN').format(product.stock)}
                              </span>
                            </span>
                          </span>
                        </button>
                        <button
                          type="button"
                          className="tet-hamper-add"
                          disabled={busy || !workspaceRestored || !product.price.valid || product.stock === null || product.stock <= 0}
                          onClick={() => addProduct(product)}
                        >
                          <Plus size={17} /><span>Thêm</span>
                        </button>
                      </article>
                    ))}
                  </div>
                ) : (
                  <div className="tet-hamper-search-empty">
                    <span className="tet-hamper-search-empty__icon"><Search size={28} /></span>
                    <strong>Tìm món quà phù hợp</strong>
                    <p>Nhập tên hoặc mã sản phẩm. Bạn cũng có thể quét mã vạch để tìm nhanh.</p>
                  </div>
                )}
              </section>
            </div>
            <aside className="tet-hamper-builder__aside">{renderCart()}</aside>
          </div>

          <div className="tet-hamper-mobile-bar">
            <span><small>TỔNG BỘ QUÀ</small><strong>{hasUnresolvedLine ? 'Chưa xác định' : formatMoney(total)}</strong></span>
            <button type="button" onClick={() => setCartOpen(true)}>Sản phẩm đã chọn ({draftItems.length}) <ChevronRight size={17} /></button>
          </div>

          {cartOpen && (
            <div className="tet-hamper-sheet-layer" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setCartOpen(false); }}>
              <div className="tet-hamper-sheet" role="dialog" aria-modal="true" aria-label="Sản phẩm đã chọn">
                <button type="button" className="tet-hamper-sheet__close" aria-label="Đóng danh sách sản phẩm" onClick={() => setCartOpen(false)}><X size={20} /></button>
                {renderCart()}
              </div>
            </div>
          )}

          {renderProductDetail()}
        </>
      )}

      {showSwitchPrompt && (
        <div className="tet-hamper-exit-layer">
          <section className="tet-hamper-exit-dialog" role="dialog" aria-modal="true" aria-labelledby="tet-hamper-switch-title">
            <strong id="tet-hamper-switch-title">Bản nháp chưa lưu</strong>
            <p>Chuyển sang bộ quà khác sẽ xóa bản nháp hiện tại trên thiết bị. Bạn có muốn tiếp tục?</p>
            <button type="button" onClick={() => { setShowSwitchPrompt(false); setPendingHamperId(null); }}>Ở lại với bản nháp</button>
            <button type="button" onClick={discardAndSwitchHamper}>Bỏ bản nháp và chuyển</button>
          </section>
        </div>
      )}
    </section>
  );
}
