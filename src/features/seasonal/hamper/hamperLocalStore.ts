import type { HamperCatalogIdentityMode, HamperPriceBaseline, HamperProduct } from './hamperPricing';
import type { HamperSnapshotDiffSummary } from './hamperSnapshotDiff';

const DATABASE_NAME = 'retailos-hamper-feature';
const DATABASE_VERSION = 5;
const CATALOG_STORE = 'catalog';
const WORKING_STATE_STORE = 'working-state';
const WORKING_DRAFTS_STORE = 'working-drafts';
const ACTIVE_WORKING_DRAFT_STORE = 'active-working-drafts';
const WORKING_DRAFT_MIGRATIONS_STORE = 'working-draft-migrations';
const SHARED_CACHE_STORE = 'shared-cache';
const MUTATION_JOURNAL_STORE = 'mutation-journal';
const CATALOG_KEY = 'ton-gia';
const SCHEMA_VERSION = 1;
/** Increment when the source-to-catalog transformation semantics change. */
export const HAMPER_CATALOG_PROCESSOR_VERSION = 5;
const SHARED_CACHE_SCHEMA_VERSION = 2;
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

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

export type HamperCommittedProductLine = {
  lineId: string;
  catalogRowId: string | null;
  catalogIdentityMode: HamperCatalogIdentityMode | 'legacy-barcode' | null;
  goldcode: string;
  barcode: string;
  productName: string;
  imageUrl: string | null;
  quantityPerSet: number;
  appliedPrice: number;
  regularPrice: number | null;
  promotionLabel: string | null;
  rawDisplayPrice: string;
  snapshotReleaseId: string;
  snapshotDate: string;
};

export type HamperCommittedGiftSet = {
  giftSetId: string;
  name: string;
  setQuantity: number;
  sortOrder: number;
  lines: HamperCommittedProductLine[];
};

export type HamperSavedSnapshot = {
  id: string;
  name: string;
  revision: number;
  status: 'active' | 'archived';
  created_at: string;
  updated_at: string;
  items: HamperSavedItemSnapshot[];
  collectionType?: 'display' | 'customer';
  customer?: {
    customerName: string;
    customerPhone: string;
    plannedSetCount: number;
    budgetPerSet: number;
  } | null;
  schemaVersion?: number;
  giftSets?: HamperCommittedGiftSet[];
};

export type HamperDraftItemSnapshot = {
  /** Stable local row key for this draft line, independent of GOLDCODE. */
  lineId?: string;
  goldcode: string;
  /** BARCODE captured when this particular source row was selected. */
  barcode?: string;
  /** Identity rule observed at selection time. */
  catalogIdentityMode?: HamperCatalogIdentityMode | 'legacy-barcode';
  catalogRowId?: string;
  quantity: number;
  savedItem?: HamperSavedItemSnapshot;
  priceBaseline?: HamperPriceBaseline;
};

export type HamperPendingSaveMutation = {
  requestId: string;
  hamperId: string | null;
  expectedRevision: number;
  name: string;
  items: Array<Omit<HamperSavedItemSnapshot, 'id' | 'hamper_id'>>;
  fingerprint: string;
};

type ActiveHamperWorkingDraftRecord = { ownerId: string; draftId: string; updatedAt: string };

export type HamperWorkingState = {
  userId: string;
  schemaVersion: number;
  selectedHamper: HamperSavedSnapshot | null;
  hamperName: string;
  draftItems: HamperDraftItemSnapshot[];
  pendingMutation?: HamperPendingSaveMutation;
  dirty: true;
  updatedAt: string;
};

type HamperCatalogRecord = {
  key: typeof CATALOG_KEY;
  schemaVersion: number;
  processorVersion?: number;
  releaseId: string;
  snapshotDate: string;
  publishedAt?: string;
  sourceCachedAt?: string;
  sourceCommitId?: string;
  sourceSchemaVersion?: string;
  sourceDatasetId?: string;
  sourceDerivedSchemaVersion?: number;
  sourceDerivedProcessorVersion?: number;
  diffSummary?: HamperSnapshotDiffSummary;
  cachedAt: string;
  products: HamperProduct[];
};

function openDatabase(): Promise<IDBDatabase> {
  if (typeof indexedDB === 'undefined') {
    return Promise.reject(new Error('Thiết bị không hỗ trợ IndexedDB để lưu dữ liệu Hamper.'));
  }
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DATABASE_NAME, DATABASE_VERSION);
    request.onupgradeneeded = (event) => {
      const database = request.result;
      if (!database.objectStoreNames.contains(CATALOG_STORE)) {
        database.createObjectStore(CATALOG_STORE, { keyPath: 'key' });
      }
      if (!database.objectStoreNames.contains(WORKING_STATE_STORE)) {
        database.createObjectStore(WORKING_STATE_STORE, { keyPath: 'userId' });
      }
      if (!database.objectStoreNames.contains(WORKING_DRAFTS_STORE)) {
        const drafts = database.createObjectStore(WORKING_DRAFTS_STORE, { keyPath: 'draftId' });
        drafts.createIndex('ownerUpdatedAt', ['ownerId', 'updatedAt'], { unique: false });
        drafts.createIndex('ownerCreatedAt', ['ownerId', 'createdAt'], { unique: false });
      }
      if (!database.objectStoreNames.contains(ACTIVE_WORKING_DRAFT_STORE)) {
        database.createObjectStore(ACTIVE_WORKING_DRAFT_STORE, { keyPath: 'ownerId' });
      }
      if (!database.objectStoreNames.contains(WORKING_DRAFT_MIGRATIONS_STORE)) {
        database.createObjectStore(WORKING_DRAFT_MIGRATIONS_STORE, { keyPath: 'ownerId' });
      }
      if (!database.objectStoreNames.contains('working-draft-quarantine')) {
        const quarantine = database.createObjectStore('working-draft-quarantine', { keyPath: 'quarantineId' });
        quarantine.createIndex('ownerId', 'ownerId', { unique: false });
      } else {
        const quarantine = request.transaction!.objectStore('working-draft-quarantine');
        if (!quarantine.indexNames.contains('ownerId')) quarantine.createIndex('ownerId', 'ownerId', { unique: false });
      }
      if (event.oldVersion < 5) {
        const drafts = request.transaction!.objectStore(WORKING_DRAFTS_STORE);
        if (!drafts.indexNames.contains('ownerId')) drafts.createIndex('ownerId', 'ownerId', { unique: false });
      }
      if (event.oldVersion < 4) {
        const legacyStore = request.transaction!.objectStore(WORKING_STATE_STORE);
        const draftsStore = request.transaction!.objectStore(WORKING_DRAFTS_STORE);
        const activeStore = request.transaction!.objectStore(ACTIVE_WORKING_DRAFT_STORE);
        const migrationStore = request.transaction!.objectStore(WORKING_DRAFT_MIGRATIONS_STORE);
        const cursorRequest = legacyStore.openCursor();
        cursorRequest.onsuccess = () => {
          const cursor = cursorRequest.result;
          if (!cursor) return;
          const legacy = cursor.value as HamperWorkingState;
          if (legacy && typeof legacy.userId === 'string' && isValidWorkingState(legacy, legacy.userId)) {
            const now = legacy.updatedAt || new Date().toISOString();
            const migrated = {
              draftId: 'legacy:' + legacy.userId,
              ownerId: legacy.userId,
              schemaVersion: 1,
              localRevision: 0,
              baseCollectionId: legacy.selectedHamper?.id ?? null,
              baseRemoteRevision: legacy.selectedHamper?.revision ?? null,
              collection: {
                collectionType: 'display',
                name: legacy.hamperName || legacy.selectedHamper?.name || 'Bộ quà chưa đặt tên',
                customer: null,
                giftSets: [{
                  giftSetId: crypto.randomUUID(),
                  name: 'Gift Set 1',
                  setQuantity: 1,
                  lines: legacy.draftItems.map((item) => ({
                    lineId: crypto.randomUUID(),
                    goldcode: item.goldcode,
                    barcode: item.barcode ?? item.savedItem?.barcode ?? '',
                    ...(item.catalogRowId ? { catalogRowId: item.catalogRowId } : {}),
                    ...(item.catalogIdentityMode ? { catalogIdentityMode: item.catalogIdentityMode } : {}),
                    quantityPerSet: item.quantity,
                    ...(item.savedItem ? { savedItem: item.savedItem } : {}),
                    ...(item.priceBaseline ? { priceBaseline: item.priceBaseline } : {}),
                  })),
                }],
              },
              commitIntent: legacy.pendingMutation && legacy.pendingMutation.hamperId ? {
                requestId: legacy.pendingMutation.requestId,
                collectionId: legacy.pendingMutation.hamperId,
                expectedRemoteRevision: legacy.pendingMutation.expectedRevision,
                payloadFingerprint: legacy.pendingMutation.fingerprint,
                createdAt: now,
                outcomeUnknown: true,
              } : null,
              createdAt: now,
              updatedAt: now,
              lastOpenedAt: now,
              legacyState: legacy,
            };
            draftsStore.put(migrated);
            activeStore.put({ ownerId: legacy.userId, draftId: migrated.draftId, updatedAt: now });
            migrationStore.put({
              ownerId: legacy.userId,
              status: legacy.pendingMutation ? 'needs-recovery' : 'migrated',
              migratedDraftId: migrated.draftId,
              legacyRecordRetained: true,
              updatedAt: now,
            });
          } else {
            const ownerId = legacy && typeof legacy.userId === 'string' ? legacy.userId : String(cursor.primaryKey);
            migrationStore.put({
              ownerId,
              status: 'needs-recovery',
              legacyRecordRetained: true,
              updatedAt: new Date().toISOString(),
            });
          }
          cursor.continue();
        };
      }
      if (!database.objectStoreNames.contains(SHARED_CACHE_STORE)) {
        database.createObjectStore(SHARED_CACHE_STORE, { keyPath: 'key' });
      }
      if (!database.objectStoreNames.contains(MUTATION_JOURNAL_STORE)) {
        database.createObjectStore(MUTATION_JOURNAL_STORE, { keyPath: 'key' });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('Không thể mở bộ nhớ cục bộ Hamper.'));
    request.onblocked = () => reject(new Error('Bộ nhớ Hamper đang được nâng cấp ở một tab khác.'));
  });
}

/** Open/upgrade the feature database without reading a particular employee's legacy record. */
export async function ensureHamperLocalDatabaseReady(): Promise<void> {
  const database = await openDatabase();
  database.close();
}

function transactWorkingDraftStores<T>(
  mode: IDBTransactionMode,
  operation: (
    legacy: IDBObjectStore,
    drafts: IDBObjectStore,
    active: IDBObjectStore,
    migrations: IDBObjectStore,
    resolve: (value: T) => void,
    reject: (error: unknown) => void,
  ) => void,
): Promise<T> {
  return openDatabase().then((database) => new Promise<T>((resolve, reject) => {
    const transaction = database.transaction(
      [WORKING_STATE_STORE, WORKING_DRAFTS_STORE, ACTIVE_WORKING_DRAFT_STORE, WORKING_DRAFT_MIGRATIONS_STORE],
      mode,
    );
    let result!: T;
    let resultReady = false;
    let settled = false;
    const fail = (error: unknown) => {
      if (settled) return;
      settled = true;
      reject(error);
    };
    transaction.oncomplete = () => {
      if (settled) return;
      if (!resultReady) { fail(new Error('Giao dịch bản nháp kết thúc nhưng chưa xác minh kết quả.')); return; }
      settled = true;
      resolve(result);
    };
    transaction.onerror = () => fail(transaction.error ?? new Error('Giao dịch bản nháp Hamper thất bại.'));
    transaction.onabort = () => fail(transaction.error ?? new Error('Giao dịch bản nháp Hamper đã bị hủy.'));
    const abort = (error: unknown) => { try { transaction.abort(); } catch {} fail(error); };
    try {
      operation(
        transaction.objectStore(WORKING_STATE_STORE),
        transaction.objectStore(WORKING_DRAFTS_STORE),
        transaction.objectStore(ACTIVE_WORKING_DRAFT_STORE),
        transaction.objectStore(WORKING_DRAFT_MIGRATIONS_STORE),
        (value) => { result = value; resultReady = true; },
        abort,
      );
    } catch (error) {
      try { transaction.abort(); } catch {}
      fail(error);
    }
  }).finally(() => database.close()));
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
  const price = product.price;
  return typeof product.source === 'string' &&
    typeof product.goldcode === 'string' && product.goldcode.length > 0 && product.goldcode.length <= 40 &&
    typeof product.name === 'string' && product.name.length > 0 &&
    typeof product.barcode === 'string' &&
    (product.stock === null || (typeof product.stock === 'number' && Number.isSafeInteger(product.stock))) &&
    (product.imageUrl === null || (typeof product.imageUrl === 'string' && /^https?:\/\//i.test(product.imageUrl))) &&
    typeof product.searchText === 'string' &&
    typeof product.displayPriceRaw === 'string' &&
    (product.catalogRowId === undefined || (typeof product.catalogRowId === 'string' && product.catalogRowId.length > 0)) &&
    (product.catalogIdentityMode === undefined || product.catalogIdentityMode === 'goldcode' || product.catalogIdentityMode === 'goldcode-barcode') &&
    (product.catalogIdentityAmbiguous === undefined || typeof product.catalogIdentityAmbiguous === 'boolean') &&
    (product.sourceRowNumber === undefined || (Number.isSafeInteger(product.sourceRowNumber) && Number(product.sourceRowNumber) >= 2)) &&
    (product.stockRaw === undefined || typeof product.stockRaw === 'string') &&
    (product.sourceRegularPriceRaw === undefined || typeof product.sourceRegularPriceRaw === 'string') &&
    (product.sourceFingerprint === undefined || typeof product.sourceFingerprint === 'string') &&
    (product.sourceColumnsFingerprint === undefined || typeof product.sourceColumnsFingerprint === 'string') &&
    (product.sourceMetadataFingerprint === undefined || typeof product.sourceMetadataFingerprint === 'string') &&
    typeof price === 'object' && price !== null &&
    typeof price.valid === 'boolean' &&
    (price.appliedPrice === null || (Number.isSafeInteger(price.appliedPrice) && Number(price.appliedPrice) > 0)) &&
    (price.regularPrice === null || (Number.isSafeInteger(price.regularPrice) && Number(price.regularPrice) > 0)) &&
    (price.promotionLabel === null || typeof price.promotionLabel === 'string') &&
    Number.isSafeInteger(price.savingAmount) && price.savingAmount >= 0 &&
    Number.isFinite(price.savingPercent) && price.savingPercent >= 0 &&
    (!price.valid || (price.appliedPrice !== null && price.appliedPrice > 0));
}

function isValidDiffSummary(value: unknown): value is HamperSnapshotDiffSummary {
  if (!value || typeof value !== 'object') return false;
  const summary = value as Partial<HamperSnapshotDiffSummary>;
  const counts = [
    summary.totalRows, summary.unchangedRows, summary.updatedRows, summary.priceChangedRows,
    summary.stockChangedRows, summary.productInfoChangedRows, summary.identityChangedRows,
    summary.sourceMetadataChangedRows, summary.processorRebuildRows, summary.orderOnlyRows, summary.addedRows,
    summary.removedRows, summary.unknownPreviousRows, summary.unknownCurrentRows,
    summary.processedRows,
  ];
  return counts.every((count) => Number.isSafeInteger(count) && Number(count) >= 0);
}

function isValidCatalogRecord(value: unknown): value is HamperCatalogRecord {
  if (!value || typeof value !== 'object') return false;
  const record = value as Partial<HamperCatalogRecord>;
  return record.key === CATALOG_KEY &&
    record.schemaVersion === SCHEMA_VERSION &&
    typeof record.releaseId === 'string' && record.releaseId.length > 0 &&
    typeof record.snapshotDate === 'string' && record.snapshotDate.length > 0 &&
    (record.publishedAt === undefined || typeof record.publishedAt === 'string') &&
    (record.sourceCachedAt === undefined || typeof record.sourceCachedAt === 'string') &&
    (record.sourceCommitId === undefined || typeof record.sourceCommitId === 'string') &&
    (record.sourceSchemaVersion === undefined || typeof record.sourceSchemaVersion === 'string') &&
    (record.sourceDatasetId === undefined || typeof record.sourceDatasetId === 'string') &&
    (record.sourceDerivedSchemaVersion === undefined || (Number.isSafeInteger(record.sourceDerivedSchemaVersion) && Number(record.sourceDerivedSchemaVersion) >= 1)) &&
    (record.sourceDerivedProcessorVersion === undefined || (Number.isSafeInteger(record.sourceDerivedProcessorVersion) && Number(record.sourceDerivedProcessorVersion) >= 1)) &&
    (record.diffSummary === undefined || isValidDiffSummary(record.diffSummary)) &&
    (record.processorVersion === undefined || (Number.isSafeInteger(record.processorVersion) && Number(record.processorVersion) >= 1)) &&
    Array.isArray(record.products) && record.products.every(isValidProduct);
}

function isValidSavedItem(value: unknown): value is HamperSavedItemSnapshot {
  if (!value || typeof value !== 'object') return false;
  const item = value as Partial<HamperSavedItemSnapshot>;
  return typeof item.id === 'string' && item.id.length > 0 &&
    typeof item.hamper_id === 'string' && item.hamper_id.length > 0 &&
    typeof item.goldcode === 'string' && item.goldcode.length > 0 && item.goldcode.length <= 40 &&
    typeof item.barcode === 'string' &&
    typeof item.product_name === 'string' && item.product_name.length > 0 && item.product_name.length <= 240 &&
    (item.image_url === null || (typeof item.image_url === 'string' && /^https?:\/\//i.test(item.image_url))) &&
    typeof item.quantity === 'number' && Number.isSafeInteger(item.quantity) && item.quantity >= 1 && item.quantity <= 999 &&
    typeof item.applied_price === 'number' && Number.isSafeInteger(item.applied_price) && item.applied_price > 0 &&
    (item.regular_price === null || (typeof item.regular_price === 'number' && Number.isSafeInteger(item.regular_price) && item.regular_price > item.applied_price)) &&
    (item.promotion_label === null || typeof item.promotion_label === 'string') &&
    typeof item.raw_display_price === 'string' && item.raw_display_price.length >= 1 && item.raw_display_price.length <= 500 &&
    typeof item.snapshot_release_id === 'string' && item.snapshot_release_id.length > 0 && item.snapshot_release_id.length <= 160 &&
    typeof item.snapshot_date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(item.snapshot_date);
}

function isValidCommittedProductLine(value: unknown): value is HamperCommittedProductLine {
  if (!value || typeof value !== 'object') return false;
  const line = value as Partial<HamperCommittedProductLine>;
  return typeof line.lineId === 'string' && line.lineId.length > 0 &&
    (line.catalogRowId === null || typeof line.catalogRowId === 'string' || line.catalogRowId === undefined) &&
    (line.catalogIdentityMode === null || line.catalogIdentityMode === undefined ||
      ['goldcode', 'goldcode-barcode', 'legacy-barcode'].includes(line.catalogIdentityMode)) &&
    typeof line.goldcode === 'string' && line.goldcode.trim().length > 0 &&
    typeof line.barcode === 'string' &&
    typeof line.productName === 'string' && line.productName.trim().length > 0 &&
    (line.imageUrl === null || (typeof line.imageUrl === 'string' && /^https?:\/\//i.test(line.imageUrl))) &&
    typeof line.quantityPerSet === 'number' && Number.isSafeInteger(line.quantityPerSet) &&
    line.quantityPerSet >= 1 && line.quantityPerSet <= 999 &&
    typeof line.appliedPrice === 'number' && Number.isSafeInteger(line.appliedPrice) && line.appliedPrice > 0 &&
    (line.regularPrice === null || (typeof line.regularPrice === 'number' &&
      Number.isSafeInteger(line.regularPrice) && line.regularPrice > (line.appliedPrice ?? 0))) &&
    (line.promotionLabel === null || typeof line.promotionLabel === 'string') &&
    typeof line.rawDisplayPrice === 'string' && line.rawDisplayPrice.length > 0 &&
    typeof line.snapshotReleaseId === 'string' && line.snapshotReleaseId.length > 0 &&
    typeof line.snapshotDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(line.snapshotDate);
}

function isValidCommittedGiftSet(value: unknown): value is HamperCommittedGiftSet {
  if (!value || typeof value !== 'object') return false;
  const set = value as Partial<HamperCommittedGiftSet>;
  return typeof set.giftSetId === 'string' && set.giftSetId.length > 0 &&
    typeof set.name === 'string' && set.name.trim().length > 0 &&
    typeof set.setQuantity === 'number' && Number.isSafeInteger(set.setQuantity) && set.setQuantity > 0 &&
    typeof set.sortOrder === 'number' && Number.isSafeInteger(set.sortOrder) && set.sortOrder >= 0 &&
    Array.isArray(set.lines) && set.lines.every(isValidCommittedProductLine);
}

function isValidSavedHamper(value: unknown): value is HamperSavedSnapshot {
  if (!value || typeof value !== 'object') return false;
  const hamper = value as Partial<HamperSavedSnapshot>;
  const items = hamper.items;
  if (!Array.isArray(items)) return false;
  const validBase = typeof hamper.id === 'string' &&
    typeof hamper.name === 'string' &&
    typeof hamper.revision === 'number' && Number.isSafeInteger(hamper.revision) &&
    (hamper.status === 'active' || hamper.status === 'archived') &&
    typeof hamper.created_at === 'string' &&
    typeof hamper.updated_at === 'string' &&
    items.every(isValidSavedItem) &&
    items.every((item) => item.hamper_id === hamper.id) &&
    new Set(items.map((item) => item.id)).size === items.length;
  if (!validBase) return false;
  if (hamper.schemaVersion === undefined) return true;
  if ((hamper.schemaVersion !== 1 && hamper.schemaVersion !== 2) ||
      (hamper.collectionType !== 'display' && hamper.collectionType !== 'customer') ||
      !Array.isArray(hamper.giftSets) ||
      !hamper.giftSets.every(isValidCommittedGiftSet) ||
      new Set(hamper.giftSets.map((set) => set.giftSetId)).size !== hamper.giftSets.length) return false;
  if (hamper.status === 'archived' && hamper.customer === null &&
      items.length === 0 && hamper.giftSets.length === 0) return true;
  if (hamper.collectionType === 'display') return hamper.customer === null;
  const customer = hamper.customer;
  return Boolean(customer &&
    typeof customer.customerName === 'string' && customer.customerName.trim().length > 0 &&
    typeof customer.customerPhone === 'string' && customer.customerPhone.trim().length > 0 &&
    Number.isSafeInteger(customer.plannedSetCount) && customer.plannedSetCount > 0 &&
    Number.isSafeInteger(customer.budgetPerSet) && customer.budgetPerSet >= 0);
}

function isValidPriceBaseline(value: unknown): value is HamperPriceBaseline {
  if (!value || typeof value !== 'object') return false;
  const baseline = value as Partial<HamperPriceBaseline>;
  return typeof baseline.appliedPrice === 'number' &&
    Number.isSafeInteger(baseline.appliedPrice) && baseline.appliedPrice > 0 &&
    (baseline.regularPrice === null || (typeof baseline.regularPrice === 'number' && Number.isSafeInteger(baseline.regularPrice) && baseline.regularPrice > baseline.appliedPrice)) &&
    (baseline.promotionLabel === null || typeof baseline.promotionLabel === 'string') &&
    typeof baseline.displayPriceRaw === 'string' && baseline.displayPriceRaw.length > 0 &&
    typeof baseline.releaseId === 'string' && baseline.releaseId.length > 0 &&
    typeof baseline.snapshotDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(baseline.snapshotDate);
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
      (item.lineId === undefined || (typeof item.lineId === 'string' && item.lineId.length > 0)) &&
      (item.barcode === undefined || typeof item.barcode === 'string') &&
      (item.catalogRowId === undefined || (typeof item.catalogRowId === 'string' && item.catalogRowId.length > 0)) &&
      (item.catalogIdentityMode === undefined || item.catalogIdentityMode === 'goldcode' || item.catalogIdentityMode === 'goldcode-barcode' || item.catalogIdentityMode === 'legacy-barcode') &&
      (item.savedItem === undefined || isValidSavedItem(item.savedItem)) &&
      (item.priceBaseline === undefined || isValidPriceBaseline(item.priceBaseline))) &&
    (state.pendingMutation === undefined || (
      Boolean(state.pendingMutation) &&
      typeof state.pendingMutation.requestId === 'string' && UUID_PATTERN.test(state.pendingMutation.requestId) &&
      (state.pendingMutation.hamperId === null || typeof state.pendingMutation.hamperId === 'string') &&
      Number.isSafeInteger(state.pendingMutation.expectedRevision) && state.pendingMutation.expectedRevision >= 0 &&
      typeof state.pendingMutation.name === 'string' &&
      typeof state.pendingMutation.fingerprint === 'string' &&
      Array.isArray(state.pendingMutation.items) && state.pendingMutation.items.length > 0 &&
      state.pendingMutation.items.every((item) => item && typeof item.goldcode === 'string' && item.goldcode.length > 0 && item.goldcode.length <= 40 &&
        typeof item.barcode === 'string' &&
        typeof item.product_name === 'string' && item.product_name.length > 0 && item.product_name.length <= 240 &&
        (item.image_url === null || (typeof item.image_url === 'string' && /^https?:\/\//i.test(item.image_url))) &&
        Number.isSafeInteger(item.quantity) && item.quantity >= 1 && item.quantity <= 999 &&
        Number.isSafeInteger(item.applied_price) && item.applied_price > 0 &&
        (item.regular_price === null || (Number.isSafeInteger(item.regular_price) && item.regular_price > item.applied_price)) &&
        (item.promotion_label === null || typeof item.promotion_label === 'string') &&
        typeof item.raw_display_price === 'string' && item.raw_display_price.length > 0 && item.raw_display_price.length <= 500 &&
        typeof item.snapshot_release_id === 'string' && item.snapshot_release_id.length > 0 && item.snapshot_release_id.length <= 160 &&
        typeof item.snapshot_date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(item.snapshot_date)) &&
      state.pendingMutation.fingerprint === JSON.stringify({
        hamperId: state.pendingMutation.hamperId,
        expectedRevision: state.pendingMutation.expectedRevision,
        name: state.pendingMutation.name,
        items: state.pendingMutation.items,
      })
    ));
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
  sourceCachedAt?: string;
  sourceCommitId?: string;
  sourceSchemaVersion?: string;
  sourceDatasetId?: string;
  sourceDerivedSchemaVersion?: number;
  sourceDerivedProcessorVersion?: number;
  diffSummary?: HamperSnapshotDiffSummary;
  products: readonly HamperProduct[];
}): Promise<boolean> {
  if (!input.releaseId.trim() || !input.snapshotDate.trim() ||
      !Array.isArray(input.products) || !input.products.every(isValidProduct)) {
    throw new Error('Dữ liệu catalog Hamper không hợp lệ; cache hiện tại được giữ nguyên.');
  }
  const next: HamperCatalogRecord = {
    key: CATALOG_KEY,
    schemaVersion: SCHEMA_VERSION,
    processorVersion: HAMPER_CATALOG_PROCESSOR_VERSION,
    releaseId: input.releaseId,
    snapshotDate: input.snapshotDate,
    ...(input.publishedAt ? { publishedAt: input.publishedAt } : {}),
    ...(input.sourceCachedAt !== undefined ? { sourceCachedAt: input.sourceCachedAt } : {}),
    ...(input.sourceCommitId !== undefined ? { sourceCommitId: input.sourceCommitId } : {}),
    ...(input.sourceSchemaVersion !== undefined ? { sourceSchemaVersion: input.sourceSchemaVersion } : {}),
    ...(input.sourceDatasetId !== undefined ? { sourceDatasetId: input.sourceDatasetId } : {}),
    ...(input.sourceDerivedSchemaVersion !== undefined ? { sourceDerivedSchemaVersion: input.sourceDerivedSchemaVersion } : {}),
    ...(input.sourceDerivedProcessorVersion !== undefined ? { sourceDerivedProcessorVersion: input.sourceDerivedProcessorVersion } : {}),
    ...(input.diffSummary !== undefined ? { diffSummary: input.diffSummary } : {}),
    cachedAt: new Date().toISOString(),
    products: [...input.products],
  };
  return transact<boolean>(CATALOG_STORE, 'readwrite', (store, resolve, reject) => {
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
        // IndexedDB serializes read-write transactions across tabs. A sibling tab
        // that already committed this exact source+processor identity wins; avoid
        // duplicate writes and duplicate cache-updated events.
        if (current.releaseId === next.releaseId &&
            current.snapshotDate === next.snapshotDate &&
            current.sourceCachedAt === next.sourceCachedAt &&
            current.sourceCommitId === next.sourceCommitId &&
            current.sourceSchemaVersion === next.sourceSchemaVersion &&
            current.sourceDatasetId === next.sourceDatasetId &&
            current.sourceDerivedSchemaVersion === next.sourceDerivedSchemaVersion &&
            current.sourceDerivedProcessorVersion === next.sourceDerivedProcessorVersion &&
            current.processorVersion === next.processorVersion) {
          resolve(false);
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
              readBack.result.sourceCachedAt !== next.sourceCachedAt ||
              readBack.result.sourceCommitId !== next.sourceCommitId ||
              readBack.result.sourceSchemaVersion !== next.sourceSchemaVersion ||
              readBack.result.sourceDatasetId !== next.sourceDatasetId ||
              readBack.result.sourceDerivedSchemaVersion !== next.sourceDerivedSchemaVersion ||
              readBack.result.sourceDerivedProcessorVersion !== next.sourceDerivedProcessorVersion ||
              readBack.result.processorVersion !== next.processorVersion ||
              JSON.stringify(readBack.result.diffSummary ?? null) !== JSON.stringify(next.diffSummary ?? null) ||
              JSON.stringify(readBack.result.products) !== JSON.stringify(next.products)) {
            reject(new Error('Xác minh cache catalog Hamper thất bại.'));
            return;
          }
          resolve(true);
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
  const draftId = 'legacy:' + record.userId;
  await transactWorkingDraftStores<void>('readwrite', (legacy, drafts, active, migrations, resolve, reject) => {
    const currentRequest = drafts.get(draftId);
    currentRequest.onerror = () => reject(currentRequest.error ?? new Error('Không thể đọc bản nháp nhiều Draft trước khi cập nhật.'));
    currentRequest.onsuccess = () => {
      const current = currentRequest.result as any;
      if (current?.collection?.collectionType === 'customer' ||
          (Array.isArray(current?.collection?.giftSets) &&
            (current.collection.giftSets.length > 1 || current.collection.giftSets.some((set: any) => set.setQuantity !== 1)))) {
        reject(new Error('Bản nháp đã có cấu trúc Collection/Gift Set mới; không thể ghi đè bằng workspace cũ.'));
        return;
      }
      const now = record.updatedAt;
      const existingGiftSetId = current?.collection?.giftSets?.[0]?.giftSetId;
      const giftSetId = typeof existingGiftSetId === 'string' && UUID_PATTERN.test(existingGiftSetId) ? existingGiftSetId : crypto.randomUUID();
      const existingLines = current?.collection?.giftSets?.[0]?.lines ?? [];
      const migrated = {
        draftId,
        ownerId: record.userId,
        schemaVersion: 1,
        localRevision: Number.isSafeInteger(current?.localRevision) ? current.localRevision + 1 : 0,
        baseCollectionId: record.selectedHamper?.id ?? current?.baseCollectionId ?? null,
        baseRemoteRevision: record.selectedHamper?.revision ?? current?.baseRemoteRevision ?? null,
        collection: {
          collectionType: 'display',
          name: record.hamperName || record.selectedHamper?.name || 'Bộ quà chưa đặt tên',
          customer: null,
          giftSets: [{
            giftSetId,
            name: current?.collection?.giftSets?.[0]?.name || 'Gift Set 1',
            setQuantity: 1,
            lines: record.draftItems.map((item, index) => ({
              lineId: typeof item.lineId === 'string' && UUID_PATTERN.test(item.lineId) ? item.lineId :
                (typeof existingLines[index]?.lineId === 'string' && UUID_PATTERN.test(existingLines[index].lineId) ? existingLines[index].lineId : crypto.randomUUID()),
              goldcode: item.goldcode,
              barcode: item.barcode ?? item.savedItem?.barcode ?? '',
              ...(item.catalogRowId ? { catalogRowId: item.catalogRowId } : {}),
              ...(item.catalogIdentityMode ? { catalogIdentityMode: item.catalogIdentityMode } : {}),
              quantityPerSet: item.quantity,
              ...(item.savedItem ? { savedItem: item.savedItem } : {}),
              ...(item.priceBaseline ? { priceBaseline: item.priceBaseline } : {}),
            })),
          }],
        },
        commitIntent: record.pendingMutation?.hamperId ? {
          requestId: record.pendingMutation.requestId,
          collectionId: record.pendingMutation.hamperId,
          expectedRemoteRevision: record.pendingMutation.expectedRevision,
          payloadFingerprint: record.pendingMutation.fingerprint,
          createdAt: now,
          outcomeUnknown: true,
        } : current?.commitIntent ?? null,
        createdAt: current?.createdAt || now,
        updatedAt: now,
        lastOpenedAt: current?.lastOpenedAt || now,
        legacyState: record,
      };
      const activeRequest = active.get(record.userId);
      activeRequest.onerror = () => reject(activeRequest.error ?? new Error('Không thể đọc con trỏ Draft đang mở.'));
      activeRequest.onsuccess = () => {
        const pointer = activeRequest.result as ActiveHamperWorkingDraftRecord | undefined;
        const writeRequests: IDBRequest[] = [
          legacy.put(record),
          drafts.put(migrated),
          migrations.put({
            ownerId: record.userId,
            status: record.pendingMutation ? 'needs-recovery' : 'migrated',
            migratedDraftId: draftId,
            legacyRecordRetained: true,
            updatedAt: now,
          }),
        ];
        if (!pointer || pointer.draftId === draftId) {
          writeRequests.push(active.put({ ownerId: record.userId, draftId, updatedAt: now }));
        }

        let pendingWrites = writeRequests.length;
        for (const writeRequest of writeRequests) {
          writeRequest.onerror = () => reject(writeRequest.error ?? new Error('Không thể ghi đồng bộ Working State và Multi-Draft.'));
          writeRequest.onsuccess = () => {
            pendingWrites -= 1;
            if (pendingWrites === 0) resolve();
          };
        }
      };
    };
  });

  // Verify the committed multi-store transaction in a fresh readonly
  // transaction. This avoids depending on transaction activity while
  // scheduling readback requests from the final write-success callback.
  await transactWorkingDraftStores<void>('readonly', (legacy, drafts, _active, _migrations, resolve, reject) => {
    const legacyRead = legacy.get(record.userId);
    const draftRead = drafts.get(draftId);
    let verified = 0;
    const finish = () => {
      verified += 1;
      if (verified !== 2) return;
      if (!isValidWorkingState(legacyRead.result, record.userId) ||
          legacyRead.result.updatedAt !== record.updatedAt ||
          !Number.isSafeInteger(draftRead.result?.localRevision) ||
          draftRead.result?.updatedAt !== record.updatedAt) {
        reject(new Error('Xác minh đồng bộ Working State và Multi-Draft thất bại.'));
        return;
      }
      resolve();
    };
    legacyRead.onerror = () => reject(legacyRead.error ?? new Error('Không thể xác minh Working State cũ.'));
    draftRead.onerror = () => reject(draftRead.error ?? new Error('Không thể xác minh Multi-Draft.'));
    legacyRead.onsuccess = finish;
    draftRead.onsuccess = finish;
  });
}

export async function clearHamperWorkingState(userId: string, options: { confirmedCommit?: boolean } = {}): Promise<void> {
  if (!userId.trim()) return;
  const draftId = 'legacy:' + userId;
  await transactWorkingDraftStores<void>('readwrite', (legacy, drafts, active, migrations, resolve, reject) => {
    const legacyRead = legacy.get(userId);
    legacyRead.onerror = () => reject(legacyRead.error ?? new Error('Không thể kiểm tra Working State trước khi xóa.'));
    legacyRead.onsuccess = () => {
      if (legacyRead.result !== undefined && !isValidWorkingState(legacyRead.result, userId)) {
        reject(new Error('Working State cũ không hợp lệ; giữ nguyên để phục hồi thủ công.'));
        return;
      }
      if (!options.confirmedCommit && legacyRead.result?.pendingMutation) {
        reject(new Error('Giao dịch lưu chưa được xác định; giữ nguyên Draft để phục hồi.'));
        return;
      }
      const draftRead = drafts.get(draftId);
      draftRead.onerror = () => reject(draftRead.error ?? new Error('Không thể kiểm tra Draft legacy trước khi xóa.'));
      draftRead.onsuccess = () => {
        const current = draftRead.result;
        if (!options.confirmedCommit && current?.commitIntent) {
          reject(new Error('Commit Intent chưa được đối chiếu; giữ nguyên Draft để phục hồi.'));
          return;
        }
        const preserveModernDraft = Boolean(current && (
          current.collection?.collectionType === 'customer' ||
          (Array.isArray(current.collection?.giftSets) &&
            (current.collection.giftSets.length > 1 || current.collection.giftSets.some((set: any) => set.setQuantity !== 1)))
        ));
        const pointerRead = active.get(userId);
        pointerRead.onerror = () => reject(pointerRead.error ?? new Error('Không thể đọc con trỏ Draft đang mở.'));
        pointerRead.onsuccess = () => {
          const pointer = pointerRead.result as ActiveHamperWorkingDraftRecord | undefined;
          const requests: IDBRequest[] = [legacy.delete(userId)];
          if (!preserveModernDraft) {
            requests.push(drafts.delete(draftId), migrations.delete(userId));
            if (pointer?.draftId === draftId) requests.push(active.delete(userId));
          }
          let completed = 0;
          const verifyAfterDeletes = () => {
            const legacyVerify = legacy.get(userId);
            const draftVerify = drafts.get(draftId);
            let verified = 0;
            const finish = () => {
              verified += 1;
              if (verified !== 2) return;
              if (legacyVerify.result !== undefined ||
                  (preserveModernDraft ? draftVerify.result === undefined : draftVerify.result !== undefined)) {
                reject(new Error('Xác minh xóa Working State legacy thất bại.'));
                return;
              }
              resolve();
            };
            legacyVerify.onerror = () => reject(legacyVerify.error ?? new Error('Không thể xác minh xóa Working State.'));
            draftVerify.onerror = () => reject(draftVerify.error ?? new Error('Không thể xác minh Draft legacy.'));
            legacyVerify.onsuccess = finish;
            draftVerify.onsuccess = finish;
          };
          for (const request of requests) {
            request.onerror = () => reject(request.error ?? new Error('Không thể xóa Working State legacy.'));
            request.onsuccess = () => {
              completed += 1;
              if (completed === requests.length) verifyAfterDeletes();
            };
          }
        };
      };
    };
  });
}

export type HamperPendingArchiveMutation = {
  key: string;
  userId: string;
  requestId: string;
  hamper: HamperSharedSummary;
  createdAt: string;
};

function archiveMutationKey(userId: string): string {
  return 'archive:' + userId;
}

export async function savePendingHamperArchive(input: {
  userId: string;
  requestId: string;
  hamper: HamperSharedSummary;
}): Promise<void> {
  if (!input.userId.trim() || !UUID_PATTERN.test(input.requestId) || !isValidSharedSummary(input.hamper) || input.hamper.status !== 'active') {
    throw new Error('Thông tin khôi phục thao tác lưu trữ Hamper không hợp lệ.');
  }
  const record: HamperPendingArchiveMutation = {
    key: archiveMutationKey(input.userId),
    userId: input.userId,
    requestId: input.requestId,
    hamper: input.hamper,
    createdAt: new Date().toISOString(),
  };
  await transact<void>(MUTATION_JOURNAL_STORE, 'readwrite', (store, resolve, reject) => {
    const request = store.put(record);
    request.onerror = () => reject(request.error ?? new Error('Không thể lưu thông tin khôi phục thao tác lưu trữ Hamper.'));
    request.onsuccess = () => {
      const readBack = store.get(record.key);
      readBack.onerror = () => reject(readBack.error ?? new Error('Không thể xác minh thao tác lưu trữ Hamper.'));
      readBack.onsuccess = () => {
        const saved = readBack.result as HamperPendingArchiveMutation | undefined;
        if (!saved || saved.userId !== record.userId || saved.requestId !== record.requestId ||
            saved.hamper.id !== record.hamper.id || saved.hamper.revision !== record.hamper.revision) {
          reject(new Error('Xác minh thông tin khôi phục thao tác lưu trữ Hamper thất bại.'));
          return;
        }
        resolve();
      };
    };
  });
}

export async function getPendingHamperArchive(userId: string): Promise<HamperPendingArchiveMutation | undefined> {
  if (!userId.trim()) return undefined;
  return transact<HamperPendingArchiveMutation | undefined>(MUTATION_JOURNAL_STORE, 'readonly', (store, resolve, reject) => {
    const request = store.get(archiveMutationKey(userId));
    request.onerror = () => reject(request.error ?? new Error('Không thể khôi phục thao tác lưu trữ Hamper.'));
    request.onsuccess = () => {
      const value = request.result as HamperPendingArchiveMutation | undefined;
      if (value === undefined) { resolve(undefined); return; }
      if (value.key !== archiveMutationKey(userId) || value.userId !== userId ||
          typeof value.requestId !== 'string' || !UUID_PATTERN.test(value.requestId) ||
          !isValidSharedSummary(value.hamper) || value.hamper.status !== 'active' ||
          typeof value.createdAt !== 'string') {
        reject(new Error('Thông tin khôi phục thao tác lưu trữ Hamper không hợp lệ; dữ liệu cũ được giữ nguyên.'));
        return;
      }
      resolve(value);
    };
  });
}

export async function clearPendingHamperArchive(userId: string): Promise<void> {
  if (!userId.trim()) return;
  await transact<void>(MUTATION_JOURNAL_STORE, 'readwrite', (store, resolve, reject) => {
    const request = store.delete(archiveMutationKey(userId));
    request.onerror = () => reject(request.error ?? new Error('Không thể xóa thông tin khôi phục thao tác lưu trữ Hamper.'));
    request.onsuccess = () => resolve();
  });
}

export type HamperSharedSummary = {
  id: string;
  name: string;
  revision: number;
  status: 'active' | 'archived';
  created_at: string;
  updated_at: string;
  itemCount?: number;
};

export const HAMPER_SHARED_CACHE_SCOPE = 'app';

export type HamperSharedIndex = {
  scopeId: string;
  entries: HamperSharedSummary[];
  lastEventAt: number;
  syncedAt: string;
};

type HamperSharedIndexRecord = HamperSharedIndex & {
  key: string;
  schemaVersion: number;
};

type HamperSharedDetailRecord = {
  key: string;
  scopeId: string;
  hamperId: string;
  schemaVersion: number;
  revision: number;
  value: HamperSavedSnapshot;
  cachedAt: string;
};

function sharedIndexKey(scopeId: string): string {
  return 'index:' + scopeId;
}

function sharedDetailKey(scopeId: string, hamperId: string): string {
  return 'detail:' + scopeId + ':' + hamperId;
}

function isValidSharedSummary(value: unknown): value is HamperSharedSummary {
  if (!value || typeof value !== 'object') return false;
  const entry = value as Partial<HamperSharedSummary>;
  return typeof entry.id === 'string' &&
    typeof entry.name === 'string' &&
    typeof entry.revision === 'number' && Number.isSafeInteger(entry.revision) &&
    (entry.status === 'active' || entry.status === 'archived') &&
    typeof entry.created_at === 'string' &&
    typeof entry.updated_at === 'string' &&
    (entry.itemCount === undefined || (typeof entry.itemCount === 'number' && Number.isSafeInteger(entry.itemCount) && entry.itemCount >= 0));
}

function isValidSharedIndexRecord(value: unknown, scopeId: string): value is HamperSharedIndexRecord {
  if (!value || typeof value !== 'object') return false;
  const record = value as Partial<HamperSharedIndexRecord>;
  return record.key === sharedIndexKey(scopeId) &&
    record.scopeId === scopeId &&
    record.schemaVersion === SHARED_CACHE_SCHEMA_VERSION &&
    Array.isArray(record.entries) && record.entries.every(isValidSharedSummary) &&
    new Set(record.entries.map((entry) => entry.id)).size === record.entries.length &&
    typeof record.lastEventAt === 'number' && Number.isFinite(record.lastEventAt) && record.lastEventAt >= 0 &&
    typeof record.syncedAt === 'string';
}

function isValidSharedDetailRecord(value: unknown, scopeId: string, hamperId: string): value is HamperSharedDetailRecord {
  if (!value || typeof value !== 'object') return false;
  const record = value as Partial<HamperSharedDetailRecord>;
  return record.key === sharedDetailKey(scopeId, hamperId) &&
    record.scopeId === scopeId &&
    record.hamperId === hamperId &&
    record.schemaVersion === SHARED_CACHE_SCHEMA_VERSION &&
    typeof record.revision === 'number' && Number.isSafeInteger(record.revision) &&
    isValidSavedHamper(record.value) &&
    record.value.id === hamperId &&
    record.value.revision === record.revision &&
    typeof record.cachedAt === 'string';
}


type LegacySharedIndexRecord = {
  key: string;
  userId: string;
  schemaVersion: 1;
  entries: HamperSharedSummary[];
  lastEventAt: number;
  syncedAt: string;
};

type LegacySharedDetailRecord = {
  key: string;
  userId: string;
  hamperId: string;
  schemaVersion: 1;
  revision: number;
  value: HamperSavedSnapshot;
  cachedAt: string;
};

function isValidLegacySharedIndexRecord(value: unknown): value is LegacySharedIndexRecord {
  if (!value || typeof value !== 'object') return false;
  const record = value as Partial<LegacySharedIndexRecord>;
  return typeof record.userId === 'string' &&
    record.key === 'index:' + record.userId &&
    record.schemaVersion === 1 &&
    Array.isArray(record.entries) && record.entries.every(isValidSharedSummary) &&
    typeof record.lastEventAt === 'number' && Number.isFinite(record.lastEventAt) && record.lastEventAt >= 0 &&
    typeof record.syncedAt === 'string';
}

function isValidLegacySharedDetailRecord(value: unknown): value is LegacySharedDetailRecord {
  if (!value || typeof value !== 'object') return false;
  const record = value as Partial<LegacySharedDetailRecord>;
  return typeof record.userId === 'string' &&
    typeof record.hamperId === 'string' &&
    record.key === 'detail:' + record.userId + ':' + record.hamperId &&
    record.schemaVersion === 1 &&
    typeof record.revision === 'number' && Number.isSafeInteger(record.revision) &&
    isValidSavedHamper(record.value) &&
    record.value.id === record.hamperId &&
    record.value.revision === record.revision &&
    typeof record.cachedAt === 'string';
}

export async function getHamperSharedIndex(scopeId: string): Promise<HamperSharedIndex | undefined> {
  if (!scopeId.trim()) return undefined;
  return transact<HamperSharedIndex | undefined>(SHARED_CACHE_STORE, 'readwrite', (store, resolve, reject) => {
    const key = sharedIndexKey(scopeId);
    const request = store.get(key);
    request.onerror = () => reject(request.error ?? new Error('Không thể đọc danh sách Hamper đã lưu trên thiết bị.'));
    request.onsuccess = () => {
      const value = request.result;
      if (value !== undefined) {
        if (isValidSharedIndexRecord(value, scopeId)) {
          const { entries, lastEventAt, syncedAt } = value;
          resolve({ scopeId, entries, lastEventAt, syncedAt });
        } else {
          reject(new Error('Danh sách Hamper đã lưu trên thiết bị không tương thích; dữ liệu cũ được giữ nguyên.'));
        }
        return;
      }
      if (scopeId !== HAMPER_SHARED_CACHE_SCOPE) {
        resolve(undefined);
        return;
      }

      // Migrate legacy employee-partitioned cache into the App-scoped cache.
      // Pick the index with the newest replay cursor; merge details by highest revision.
      const allRequest = store.getAll();
      allRequest.onerror = () => reject(allRequest.error ?? new Error('Không thể kiểm tra cache Hamper cũ.'));
      allRequest.onsuccess = () => {
        const records = allRequest.result as unknown[];
        const legacyIndexes = records.filter(isValidLegacySharedIndexRecord)
          .sort((a, b) => b.lastEventAt - a.lastEventAt);
        if (legacyIndexes.length === 0) {
          resolve(undefined);
          return;
        }
        const latest = legacyIndexes[0];
        const next: HamperSharedIndexRecord = {
          key,
          scopeId,
          schemaVersion: SHARED_CACHE_SCHEMA_VERSION,
          entries: [...latest.entries],
          lastEventAt: latest.lastEventAt,
          syncedAt: latest.syncedAt,
        };
        const details = new Map<string, LegacySharedDetailRecord>();
        for (const record of records) {
          if (!isValidLegacySharedDetailRecord(record)) continue;
          const current = details.get(record.hamperId);
          if (!current || record.revision > current.revision) details.set(record.hamperId, record);
        }
        const writeIndex = store.put(next);
        writeIndex.onerror = () => reject(writeIndex.error ?? new Error('Không thể chuyển cache Hamper sang phạm vi App.'));
        for (const legacy of details.values()) {
          store.put({
            key: sharedDetailKey(scopeId, legacy.hamperId),
            scopeId,
            hamperId: legacy.hamperId,
            schemaVersion: SHARED_CACHE_SCHEMA_VERSION,
            revision: legacy.revision,
            value: legacy.value,
            cachedAt: legacy.cachedAt,
          } satisfies HamperSharedDetailRecord);
        }
        writeIndex.onsuccess = () => {
          const readBack = store.get(key);
          readBack.onerror = () => reject(readBack.error ?? new Error('Không thể xác minh cache Hamper sau migration.'));
          readBack.onsuccess = () => {
            if (!isValidSharedIndexRecord(readBack.result, scopeId)) {
              reject(new Error('Xác minh cache Hamper sau migration thất bại.'));
              return;
            }
            resolve({ scopeId, entries: readBack.result.entries, lastEventAt: readBack.result.lastEventAt, syncedAt: readBack.result.syncedAt });
          };
        };
      };
    };
  });
}

export async function commitHamperSharedIndex(input: {
  scopeId: string;
  entries: readonly HamperSharedSummary[];
  lastEventAt: number;
}): Promise<void> {
  if (!input.scopeId.trim() || !Number.isFinite(input.lastEventAt) || input.lastEventAt < 0 ||
      !Array.isArray(input.entries) || !input.entries.every(isValidSharedSummary) ||
    new Set(input.entries.map((entry) => entry.id)).size !== input.entries.length) {
    throw new Error('Danh sách Hamper dùng chung không hợp lệ; cache hiện tại được giữ nguyên.');
  }
  await transact<void>(SHARED_CACHE_STORE, 'readwrite', (store, resolve, reject) => {
    const key = sharedIndexKey(input.scopeId);
    const currentRequest = store.get(key);
    currentRequest.onerror = () => reject(currentRequest.error ?? new Error('Không thể kiểm tra cache danh sách Hamper.'));
    currentRequest.onsuccess = () => {
      const current = currentRequest.result;
      if (current !== undefined && !isValidSharedIndexRecord(current, input.scopeId)) {
        reject(new Error('Cache danh sách Hamper không tương thích; không ghi đè dữ liệu cũ.'));
        return;
      }
      if (isValidSharedIndexRecord(current, input.scopeId) && current.lastEventAt > input.lastEventAt) {
        reject(new Error('Danh sách Hamper đã nhận thay đổi mới trong lúc đối chiếu; giữ cache hiện tại.'));
        return;
      }
      const lastEventAt = isValidSharedIndexRecord(current, input.scopeId)
        ? Math.max(current.lastEventAt, input.lastEventAt)
        : input.lastEventAt;
      const next: HamperSharedIndexRecord = {
        key,
        scopeId: input.scopeId,
        schemaVersion: SHARED_CACHE_SCHEMA_VERSION,
        entries: [...input.entries],
        lastEventAt,
        syncedAt: new Date().toISOString(),
      };
      const write = store.put(next);
      write.onerror = () => reject(write.error ?? new Error('Không thể lưu danh sách Hamper trên thiết bị.'));
      write.onsuccess = () => {
        const readBack = store.get(key);
        readBack.onerror = () => reject(readBack.error ?? new Error('Không thể xác minh danh sách Hamper trên thiết bị.'));
        readBack.onsuccess = () => {
          if (!isValidSharedIndexRecord(readBack.result, input.scopeId) ||
              readBack.result.entries.length !== next.entries.length ||
              readBack.result.lastEventAt !== next.lastEventAt) {
            reject(new Error('Xác minh danh sách Hamper trên thiết bị thất bại.'));
            return;
          }
          resolve();
        };
      };
    };
  });
}


export async function commitHamperSharedSnapshot(input: {
  scopeId: string;
  hampers: readonly HamperSavedSnapshot[];
  lastEventAt: number;
}): Promise<void> {
  if (
    !input.scopeId.trim() ||
    !Number.isFinite(input.lastEventAt) ||
    input.lastEventAt < 0 ||
    !Array.isArray(input.hampers) ||
    !input.hampers.every(isValidSavedHamper) ||
    new Set(input.hampers.map((hamper) => hamper.id)).size !== input.hampers.length ||
    input.hampers.some((hamper) => hamper.status !== 'active')
  ) {
    throw new Error('Ảnh chụp danh sách Hamper không hợp lệ; cache hiện tại được giữ nguyên.');
  }

  await transact<void>(SHARED_CACHE_STORE, 'readwrite', (store, resolve, reject) => {
    const indexKey = sharedIndexKey(input.scopeId);
    const currentRequest = store.get(indexKey);
    currentRequest.onerror = () => reject(currentRequest.error ?? new Error('Không thể kiểm tra cache trước khi đồng bộ ảnh chụp Hamper.'));
    currentRequest.onsuccess = () => {
      const current = currentRequest.result;
      // A full server snapshot is the recovery authority for a malformed local index.
      // A valid newer index is still protected by the cursor guard immediately below.
      if (isValidSharedIndexRecord(current, input.scopeId) && current.lastEventAt > input.lastEventAt) {
        reject(new Error('Có thay đổi Hamper mới hơn trong lúc bootstrap; giữ cache hiện tại.'));
        return;
      }

      const currentEntries = new Map<string, HamperSharedSummary>(
        isValidSharedIndexRecord(current, input.scopeId)
          ? current.entries.map((entry) => [entry.id, entry])
          : [],
      );
      const snapshotIds = new Set(input.hampers.map((hamper) => hamper.id));
      const mergedEntries = new Map<string, HamperSharedSummary>();

      for (const hamper of input.hampers) {
        const summary: HamperSharedSummary = {
          id: hamper.id,
          name: hamper.name,
          revision: hamper.revision,
          status: hamper.status,
          created_at: hamper.created_at,
          updated_at: hamper.updated_at,
          itemCount: hamper.items.length,
        };
        const previous = currentEntries.get(hamper.id);
        mergedEntries.set(hamper.id, previous && previous.revision > summary.revision ? previous : summary);
      }

      // Keep locally committed entries created after the server snapshot began.
      for (const [id, previous] of currentEntries) {
        if (!snapshotIds.has(id) && Date.parse(previous.updated_at) > input.lastEventAt) {
          mergedEntries.set(id, previous);
        }
      }

      let pendingDetails = input.hampers.length;
      const finalize = () => {
        if (pendingDetails > 0) return;
        const entries = [...mergedEntries.values()].sort((a, b) => b.updated_at.localeCompare(a.updated_at));
        const next: HamperSharedIndexRecord = {
          key: indexKey,
          scopeId: input.scopeId,
          schemaVersion: SHARED_CACHE_SCHEMA_VERSION,
          entries,
          lastEventAt: input.lastEventAt,
          syncedAt: new Date().toISOString(),
        };
        const write = store.put(next);
        write.onerror = () => reject(write.error ?? new Error('Không thể lưu ảnh chụp Hamper vào cache.'));
        write.onsuccess = () => {
          const readBack = store.get(indexKey);
          readBack.onerror = () => reject(readBack.error ?? new Error('Không thể xác minh ảnh chụp Hamper trong cache.'));
          readBack.onsuccess = () => {
            if (
              !isValidSharedIndexRecord(readBack.result, input.scopeId) ||
              readBack.result.lastEventAt !== next.lastEventAt ||
              readBack.result.entries.length !== next.entries.length
            ) {
              reject(new Error('Xác minh ảnh chụp Hamper trong cache thất bại.'));
              return;
            }
            resolve();
          };
        };
      };

      for (const hamper of input.hampers) {
        const detailKey = sharedDetailKey(input.scopeId, hamper.id);
        const detailRequest = store.get(detailKey);
        detailRequest.onerror = () => reject(detailRequest.error ?? new Error('Không thể kiểm tra chi tiết Hamper trong cache.'));
        detailRequest.onsuccess = () => {
          const existing = detailRequest.result;
          // Replace a malformed detail only with the matching record from this full server snapshot.
          if (!isValidSharedDetailRecord(existing, input.scopeId, hamper.id) || existing.revision <= hamper.revision) {
            const nextDetail: HamperSharedDetailRecord = {
              key: detailKey,
              scopeId: input.scopeId,
              hamperId: hamper.id,
              schemaVersion: SHARED_CACHE_SCHEMA_VERSION,
              revision: hamper.revision,
              value: hamper,
              cachedAt: new Date().toISOString(),
            };
            const writeDetail = store.put(nextDetail);
            writeDetail.onerror = () => reject(writeDetail.error ?? new Error('Không thể lưu chi tiết Hamper trong cache.'));
            writeDetail.onsuccess = () => {
              pendingDetails -= 1;
              finalize();
            };
          } else {
            pendingDetails -= 1;
            finalize();
          }
        };
      }
      finalize();
    };
  });
}

export async function getHamperSharedDetail(scopeId: string, hamperId: string): Promise<HamperSavedSnapshot | undefined> {
  if (!scopeId.trim() || !hamperId.trim()) return undefined;
  return transact<HamperSavedSnapshot | undefined>(SHARED_CACHE_STORE, 'readonly', (store, resolve, reject) => {
    const request = store.get(sharedDetailKey(scopeId, hamperId));
    request.onerror = () => reject(request.error ?? new Error('Không thể đọc nội dung Hamper đã lưu trên thiết bị.'));
    request.onsuccess = () => {
      const value = request.result;
      if (value === undefined) resolve(undefined);
      else if (isValidSharedDetailRecord(value, scopeId, hamperId)) resolve(value.value);
      else reject(new Error('Nội dung Hamper đã lưu trên thiết bị không tương thích; dữ liệu cũ được giữ nguyên.'));
    };
  });
}

export async function commitHamperSharedDetail(scopeId: string, hamper: HamperSavedSnapshot): Promise<void> {
  if (!scopeId.trim() || !isValidSavedHamper(hamper)) {
    throw new Error('Nội dung Hamper đã chốt không hợp lệ; cache hiện tại được giữ nguyên.');
  }
  await transact<void>(SHARED_CACHE_STORE, 'readwrite', (store, resolve, reject) => {
    const indexKey = sharedIndexKey(scopeId);
    const indexRequest = store.get(indexKey);
    indexRequest.onerror = () => reject(indexRequest.error ?? new Error('Không thể kiểm tra danh sách Hamper trước khi lưu chi tiết.'));
    indexRequest.onsuccess = () => {
      const current = indexRequest.result;
      if (current !== undefined && !isValidSharedIndexRecord(current, scopeId)) {
        reject(new Error('Cache danh sách Hamper không tương thích; không ghi đè dữ liệu cũ.'));
        return;
      }
      const entries = isValidSharedIndexRecord(current, scopeId) ? [...current.entries] : [];
      const summary: HamperSharedSummary = {
        id: hamper.id,
        name: hamper.name,
        revision: hamper.revision,
        status: hamper.status,
        created_at: hamper.created_at,
        updated_at: hamper.updated_at,
        itemCount: hamper.items.length,
      };
      const existingIndex = entries.findIndex((entry) => entry.id === hamper.id);
      if (existingIndex >= 0) {
        if (entries[existingIndex].revision > hamper.revision) {
          reject(new Error('Chi tiết Hamper cũ hơn cache hiện tại; không ghi đè dữ liệu mới.'));
          return;
        }
        entries[existingIndex] = summary;
      } else {
        entries.push(summary);
      }
      entries.sort((a, b) => b.updated_at.localeCompare(a.updated_at));
      const nextIndex: HamperSharedIndexRecord = {
        key: indexKey,
        scopeId,
        schemaVersion: SHARED_CACHE_SCHEMA_VERSION,
        entries,
        lastEventAt: isValidSharedIndexRecord(current, scopeId) ? current.lastEventAt : 0,
        syncedAt: new Date().toISOString(),
      };
      const detail: HamperSharedDetailRecord = {
        key: sharedDetailKey(scopeId, hamper.id),
        scopeId,
        hamperId: hamper.id,
        schemaVersion: SHARED_CACHE_SCHEMA_VERSION,
        revision: hamper.revision,
        value: hamper,
        cachedAt: new Date().toISOString(),
      };
      const indexWrite = store.put(nextIndex);
      const detailWrite = store.put(detail);
      let completed = 0;
      const finish = () => {
        completed += 1;
        if (completed !== 2) return;
        const indexRead = store.get(indexKey);
        const detailRead = store.get(detail.key);
        let verified = 0;
        const verify = () => {
          verified += 1;
          if (verified !== 2) return;
          if (!isValidSharedIndexRecord(indexRead.result, scopeId) ||
              !isValidSharedDetailRecord(detailRead.result, scopeId, hamper.id) ||
              detailRead.result.revision !== hamper.revision) {
            reject(new Error('Xác minh nội dung Hamper sau khi lưu thất bại.'));
            return;
          }
          resolve();
        };
        indexRead.onerror = () => reject(indexRead.error ?? new Error('Không thể xác minh danh sách Hamper.'));
        detailRead.onerror = () => reject(detailRead.error ?? new Error('Không thể xác minh chi tiết Hamper.'));
        indexRead.onsuccess = verify;
        detailRead.onsuccess = verify;
      };
      indexWrite.onerror = () => reject(indexWrite.error ?? new Error('Không thể cập nhật danh sách Hamper.'));
      detailWrite.onerror = () => reject(detailWrite.error ?? new Error('Không thể cập nhật chi tiết Hamper.'));
      indexWrite.onsuccess = finish;
      detailWrite.onsuccess = finish;
    };
  });
}

export async function upsertHamperSharedSummary(
  scopeId: string,
  summary: HamperSharedSummary,
  lastEventAt?: number,
): Promise<void> {
  if (!scopeId.trim() || !isValidSharedSummary(summary) ||
      (lastEventAt !== undefined && (!Number.isFinite(lastEventAt) || lastEventAt < 0))) {
    throw new Error('Thông tin cập nhật Hamper không hợp lệ.');
  }
  await transact<void>(SHARED_CACHE_STORE, 'readwrite', (store, resolve, reject) => {
    const key = sharedIndexKey(scopeId);
    const request = store.get(key);
    request.onerror = () => reject(request.error ?? new Error('Không thể kiểm tra danh sách Hamper.'));
    request.onsuccess = () => {
      const current = request.result;
      if (current !== undefined && !isValidSharedIndexRecord(current, scopeId)) {
        reject(new Error('Cache danh sách Hamper không tương thích; không ghi đè dữ liệu cũ.'));
        return;
      }
      const entries = isValidSharedIndexRecord(current, scopeId) ? [...current.entries] : [];
      const index = entries.findIndex((entry) => entry.id === summary.id);
      if (index >= 0 && entries[index].revision >= summary.revision) {
        const nextIndex: HamperSharedIndexRecord = {
          key,
          scopeId,
          schemaVersion: SHARED_CACHE_SCHEMA_VERSION,
          entries,
          lastEventAt: lastEventAt === undefined
            ? (isValidSharedIndexRecord(current, scopeId) ? current.lastEventAt : 0)
            : Math.max(isValidSharedIndexRecord(current, scopeId) ? current.lastEventAt : 0, lastEventAt),
          syncedAt: new Date().toISOString(),
        };
        const write = store.put(nextIndex);
        write.onerror = () => reject(write.error ?? new Error('Không thể cập nhật mốc đồng bộ Hamper.'));
        write.onsuccess = () => resolve();
        return;
      }
      if (summary.status === 'archived') {
        if (index >= 0) entries.splice(index, 1);
        store.delete(sharedDetailKey(scopeId, summary.id));
      } else if (index >= 0) {
        entries[index] = summary;
      } else {
        entries.push(summary);
      }
      entries.sort((a, b) => b.updated_at.localeCompare(a.updated_at));
      const nextIndex: HamperSharedIndexRecord = {
        key,
        scopeId,
        schemaVersion: SHARED_CACHE_SCHEMA_VERSION,
        entries,
        lastEventAt: lastEventAt === undefined
          ? (isValidSharedIndexRecord(current, scopeId) ? current.lastEventAt : 0)
          : Math.max(isValidSharedIndexRecord(current, scopeId) ? current.lastEventAt : 0, lastEventAt),
        syncedAt: new Date().toISOString(),
      };
      const write = store.put(nextIndex);
      write.onerror = () => reject(write.error ?? new Error('Không thể cập nhật danh sách Hamper trên thiết bị.'));
      write.onsuccess = () => {
        const readBack = store.get(key);
        readBack.onerror = () => reject(readBack.error ?? new Error('Không thể xác minh danh sách Hamper trên thiết bị.'));
        readBack.onsuccess = () => {
          if (!isValidSharedIndexRecord(readBack.result, scopeId) ||
              readBack.result.lastEventAt !== nextIndex.lastEventAt ||
              readBack.result.entries.length !== nextIndex.entries.length) {
            reject(new Error('Xác minh cập nhật danh sách Hamper thất bại.'));
            return;
          }
          resolve();
        };
      };
    };
  });
}


