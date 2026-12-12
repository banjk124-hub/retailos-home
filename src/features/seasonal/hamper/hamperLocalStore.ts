import type { HamperPriceBaseline, HamperProduct } from './hamperPricing';

const DATABASE_NAME = 'retailos-hamper-feature';
const DATABASE_VERSION = 1;
const CATALOG_STORE = 'catalog';
const WORKING_STATE_STORE = 'working-state';
const CATALOG_KEY = 'ton-gia';
const SCHEMA_VERSION = 1;

export type HamperSavedItemSnapshot = {
  id: string;
  hamper_id: string;
  goldcode: string;
  barcode: string;
  product_name: string;
  image_url: string | null;
  quantity: number;
  applied_price: number;
  regular_price: number | null;
  promotion_label: string | null;
  raw_display_price: string;
  snapshot_release_id: string;
  snapshot_date: string;
};

export type HamperSavedSnapshot = {
  id: string;
  name: string;
  revision: number;
  status: 'active' | 'archived';
  created_at: string;
  updated_at: string;
  items: HamperSavedItemSnapshot[];
};

export type HamperDraftItemSnapshot = {
  goldcode: string;
  quantity: number;
  savedItem?: HamperSavedItemSnapshot;
  priceBaseline?: HamperPriceBaseline;
};

export type HamperWorkingState = {
  userId: string;
  schemaVersion: number;
  selectedHamper: HamperSavedSnapshot | null;
  hamperName: string;
  draftItems: HamperDraftItemSnapshot[];
  dirty: true;
  updatedAt: string;
};

type HamperCatalogRecord = {
  key: typeof CATALOG_KEY;
  schemaVersion: number;
  releaseId: string;
  snapshotDate: string;
  publishedAt?: string;
  cachedAt: string;
  products: HamperProduct[];
};

function openDatabase(): Promise<IDBDatabase> {
  if (typeof indexedDB === 'undefined') {
    return Promise.reject(new Error('Thiết bị không hỗ trợ IndexedDB để lưu dữ liệu Hamper.'));
  }
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DATABASE_NAME, DATABASE_VERSION);
    request.onupgradeneeded = () => {
      const database = request.result;
      if (!database.objectStoreNames.contains(CATALOG_STORE)) {
        database.createObjectStore(CATALOG_STORE, { keyPath: 'key' });
      }
      if (!database.objectStoreNames.contains(WORKING_STATE_STORE)) {
        database.createObjectStore(WORKING_STATE_STORE, { keyPath: 'userId' });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('Không thể mở bộ nhớ cục bộ Hamper.'));
    request.onblocked = () => reject(new Error('Bộ nhớ Hamper đang được nâng cấp ở một tab khác.'));
  });
}

function transact<T>(
  storeName: string,
  mode: IDBTransactionMode,
  operation: (store: IDBObjectStore, resolve: (value: T) => void, reject: (error: unknown) => void) => void,
): Promise<T> {
  return openDatabase().then((database) => new Promise<T>((resolve, reject) => {
    const transaction = database.transaction(storeName, mode);
    let result: T | undefined;
    let resultReady = false;
    let settled = false;
    const fail = (error: unknown) => {
      if (settled) return;
      settled = true;
      reject(error);
    };
    transaction.oncomplete = () => {
      if (settled) return;
      if (!resultReady) {
        fail(new Error('Giao dịch bộ nhớ Hamper kết thúc nhưng không có kết quả xác minh.'));
        return;
      }
      settled = true;
      resolve(result as T);
    };
    transaction.onerror = () => fail(transaction.error ?? new Error('Giao dịch bộ nhớ Hamper thất bại.'));
    transaction.onabort = () => fail(transaction.error ?? new Error('Giao dịch bộ nhớ Hamper đã bị hủy.'));
    const abort = (error: unknown) => {
      try { transaction.abort(); } catch {}
      fail(error);
    };
    try {
      operation(transaction.objectStore(storeName), (value) => {
        result = value;
        resultReady = true;
      }, abort);
    } catch (error) {
      try { transaction.abort(); } catch {}
      fail(error);
    }
  }).finally(() => database.close()));
}

function isValidProduct(value: unknown): value is HamperProduct {
  if (!value || typeof value !== 'object') return false;
  const product = value as Partial<HamperProduct>;
  return typeof product.goldcode === 'string' &&
    typeof product.name === 'string' &&
    typeof product.barcode === 'string' &&
    typeof product.searchText === 'string' &&
    typeof product.displayPriceRaw === 'string' &&
    typeof product.price === 'object' && product.price !== null &&
    typeof product.price.valid === 'boolean' &&
    (product.price.appliedPrice === null || Number.isSafeInteger(product.price.appliedPrice));
}

function isValidCatalogRecord(value: unknown): value is HamperCatalogRecord {
  if (!value || typeof value !== 'object') return false;
  const record = value as Partial<HamperCatalogRecord>;
  return record.key === CATALOG_KEY &&
    record.schemaVersion === SCHEMA_VERSION &&
    typeof record.releaseId === 'string' && record.releaseId.length > 0 &&
    typeof record.snapshotDate === 'string' && record.snapshotDate.length > 0 &&
    (record.publishedAt === undefined || typeof record.publishedAt === 'string') &&
    Array.isArray(record.products) && record.products.every(isValidProduct);
}

function isValidSavedItem(value: unknown): value is HamperSavedItemSnapshot {
  if (!value || typeof value !== 'object') return false;
  const item = value as Partial<HamperSavedItemSnapshot>;
  return typeof item.id === 'string' &&
    typeof item.hamper_id === 'string' &&
    typeof item.goldcode === 'string' &&
    typeof item.product_name === 'string' &&
    typeof item.quantity === 'number' && Number.isSafeInteger(item.quantity) && item.quantity > 0 &&
    typeof item.applied_price === 'number' && Number.isSafeInteger(item.applied_price) &&
    typeof item.snapshot_release_id === 'string' &&
    typeof item.snapshot_date === 'string';
}

function isValidSavedHamper(value: unknown): value is HamperSavedSnapshot {
  if (!value || typeof value !== 'object') return false;
  const hamper = value as Partial<HamperSavedSnapshot>;
  return typeof hamper.id === 'string' &&
    typeof hamper.name === 'string' &&
    typeof hamper.revision === 'number' && Number.isSafeInteger(hamper.revision) &&
    (hamper.status === 'active' || hamper.status === 'archived') &&
    typeof hamper.created_at === 'string' &&
    typeof hamper.updated_at === 'string' &&
    Array.isArray(hamper.items) && hamper.items.every(isValidSavedItem);
}

function isValidPriceBaseline(value: unknown): value is HamperPriceBaseline {
  if (!value || typeof value !== 'object') return false;
  const baseline = value as Partial<HamperPriceBaseline>;
  return typeof baseline.appliedPrice === 'number' &&
    Number.isSafeInteger(baseline.appliedPrice) && baseline.appliedPrice > 0 &&
    (baseline.regularPrice === null || (typeof baseline.regularPrice === 'number' && Number.isSafeInteger(baseline.regularPrice))) &&
    (baseline.promotionLabel === null || typeof baseline.promotionLabel === 'string') &&
    typeof baseline.displayPriceRaw === 'string' &&
    typeof baseline.releaseId === 'string' &&
    typeof baseline.snapshotDate === 'string';
}

function isValidWorkingState(value: unknown, userId: string): value is HamperWorkingState {
  if (!value || typeof value !== 'object') return false;
  const state = value as Partial<HamperWorkingState>;
  return state.userId === userId &&
    state.schemaVersion === SCHEMA_VERSION &&
    state.dirty === true &&
    (state.selectedHamper === null || isValidSavedHamper(state.selectedHamper)) &&
    typeof state.hamperName === 'string' &&
    Array.isArray(state.draftItems) &&
    state.draftItems.every((item) => item && typeof item.goldcode === 'string' &&
      Number.isSafeInteger(item.quantity) && item.quantity > 0 &&
      (item.savedItem === undefined || isValidSavedItem(item.savedItem)) &&
      (item.priceBaseline === undefined || isValidPriceBaseline(item.priceBaseline)));
}

export async function getHamperCatalogCache(): Promise<HamperCatalogRecord | undefined> {
  return transact<HamperCatalogRecord | undefined>(CATALOG_STORE, 'readonly', (store, resolve, reject) => {
    const request = store.get(CATALOG_KEY);
    request.onsuccess = () => {
      const value = request.result;
      resolve(isValidCatalogRecord(value) ? value : undefined);
    };
    request.onerror = () => reject(request.error ?? new Error('Không thể đọc cache danh mục Hamper.'));
  });
}

/**
 * Replace the active feature catalog only after a complete, validated parse.
 * The previous last-known-good record remains intact if validation or the
 * IndexedDB transaction fails.
 */
export async function commitHamperCatalogCache(input: {
  releaseId: string;
  snapshotDate: string;
  publishedAt?: string;
  products: readonly HamperProduct[];
}): Promise<void> {
  if (!input.releaseId.trim() || !input.snapshotDate.trim() ||
      !Array.isArray(input.products) || !input.products.every(isValidProduct)) {
    throw new Error('Dữ liệu catalog Hamper không hợp lệ; cache hiện tại được giữ nguyên.');
  }
  const next: HamperCatalogRecord = {
    key: CATALOG_KEY,
    schemaVersion: SCHEMA_VERSION,
    releaseId: input.releaseId,
    snapshotDate: input.snapshotDate,
    ...(input.publishedAt ? { publishedAt: input.publishedAt } : {}),
    cachedAt: new Date().toISOString(),
    products: [...input.products],
  };
  await transact<void>(CATALOG_STORE, 'readwrite', (store, resolve, reject) => {
    const currentRequest = store.get(CATALOG_KEY);
    currentRequest.onerror = () => reject(currentRequest.error ?? new Error('Không thể kiểm tra catalog Hamper hiện tại.'));
    currentRequest.onsuccess = () => {
      const current = currentRequest.result as HamperCatalogRecord | undefined;
      if (isValidCatalogRecord(current)) {
        const currentPublishedAt = Date.parse(current.publishedAt ?? '');
        const incomingPublishedAt = Date.parse(next.publishedAt ?? '');
        const olderSameDateRelease = current.snapshotDate === next.snapshotDate &&
          current.releaseId !== next.releaseId &&
          (Number.isFinite(currentPublishedAt) && Number.isFinite(incomingPublishedAt)
            ? currentPublishedAt > incomingPublishedAt ||
              (currentPublishedAt === incomingPublishedAt && current.releaseId > next.releaseId)
            : Number.isFinite(currentPublishedAt) && !Number.isFinite(incomingPublishedAt));
        if (current.snapshotDate > next.snapshotDate || olderSameDateRelease) {
          reject(new Error('Catalog cũ hơn đang được sử dụng; không ghi đè cache Hamper mới hơn.'));
          return;
        }
      }
      const write = store.put(next);
      write.onerror = () => reject(write.error ?? new Error('Không thể lưu catalog Hamper.'));
      write.onsuccess = () => {
        const readBack = store.get(CATALOG_KEY);
        readBack.onerror = () => reject(readBack.error ?? new Error('Không thể xác minh catalog Hamper sau khi lưu.'));
        readBack.onsuccess = () => {
          if (!isValidCatalogRecord(readBack.result) ||
              readBack.result.releaseId !== next.releaseId ||
              readBack.result.snapshotDate !== next.snapshotDate ||
              readBack.result.publishedAt !== next.publishedAt ||
              readBack.result.products.length !== next.products.length) {
            reject(new Error('Xác minh cache catalog Hamper thất bại.'));
            return;
          }
          resolve();
        };
      };
    };
  });
}

export async function getHamperWorkingState(userId: string): Promise<HamperWorkingState | undefined> {
  if (!userId.trim()) return undefined;
  return transact<HamperWorkingState | undefined>(WORKING_STATE_STORE, 'readonly', (store, resolve, reject) => {
    const request = store.get(userId);
    request.onerror = () => reject(request.error ?? new Error('Không thể khôi phục bản nháp Hamper.'));
    request.onsuccess = () => {
      const value = request.result;
      if (value === undefined) {
        resolve(undefined);
      } else if (isValidWorkingState(value, userId)) {
        resolve(value);
      } else {
        reject(new Error('Bản nháp trên thiết bị không tương thích hoặc bị lỗi; bản ghi cũ được giữ nguyên.'));
      }
    };
  });
}

export async function saveHamperWorkingState(
  state: Omit<HamperWorkingState, 'schemaVersion' | 'updatedAt' | 'dirty'>,
): Promise<void> {
  if (!state.userId.trim() || typeof state.hamperName !== 'string' || !Array.isArray(state.draftItems) ||
      state.draftItems.some((item) => !item.goldcode.trim() || !Number.isSafeInteger(item.quantity) || item.quantity <= 0)) {
    throw new Error('Bản nháp Hamper không hợp lệ; không ghi vào bộ nhớ cục bộ.');
  }
  const record: HamperWorkingState = {
    ...state,
    schemaVersion: SCHEMA_VERSION,
    dirty: true,
    updatedAt: new Date().toISOString(),
  };
  await transact<void>(WORKING_STATE_STORE, 'readwrite', (store, resolve, reject) => {
    const request = store.put(record);
    request.onerror = () => reject(request.error ?? new Error('Không thể lưu bản nháp Hamper.'));
    request.onsuccess = () => {
      const readBack = store.get(record.userId);
      readBack.onerror = () => reject(readBack.error ?? new Error('Không thể xác minh bản nháp Hamper.'));
      readBack.onsuccess = () => {
        if (!isValidWorkingState(readBack.result, record.userId) ||
            readBack.result.updatedAt !== record.updatedAt) {
          reject(new Error('Xác minh bản nháp Hamper sau khi lưu thất bại.'));
          return;
        }
        resolve();
      };
    };
  });
}

export async function clearHamperWorkingState(userId: string): Promise<void> {
  if (!userId.trim()) return;
  await transact<void>(WORKING_STATE_STORE, 'readwrite', (store, resolve, reject) => {
    const request = store.delete(userId);
    request.onerror = () => reject(request.error ?? new Error('Không thể xóa bản nháp Hamper.'));
    request.onsuccess = () => resolve();
  });
}
