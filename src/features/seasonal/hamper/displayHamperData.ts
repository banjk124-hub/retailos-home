import {
  getSeasonalCatalogSnapshot,
  getSeasonalCatalogProduct,
  SEASONAL_DERIVED_CACHE_UPDATED_EVENT,
  type SeasonalCatalogSnapshot,
  type SeasonalProductRow,
} from '../data/seasonalCatalogCache';
import { supabaseClient } from '../../auth/services/supabaseClient';
import { DISPLAY_PRICE_PARSER_VERSION, parseDisplayPrice, type DisplayPrice } from './displayPriceParser';
import { searchDisplayProducts } from './displayProductSearch';
import { createDisplayContextFromLines, type DisplayContextWorkingState } from './contextWorkingModel';
export { DISPLAY_PRICE_PARSER_VERSION, normalizeDisplaySearch, parseDisplayPrice } from './displayPriceParser';
export { searchDisplayProducts } from './displayProductSearch';
export type { DisplayPrice } from './displayPriceParser';

export const DISPLAY_CATALOG_UPDATED_EVENT = 'retailos:hamper-display-catalog-updated';
const DATABASE_NAME = 'retailos-hamper-display-cache';
const DATABASE_VERSION = 5;
const META_STORE = 'meta';
const PRODUCT_STORE = 'products';
const LEGACY_WORKING_STORE = 'working';
const ACTIVE_WORKING_STORE = 'working-active';
const WORKING_SESSIONS_STORE = 'working-sessions';
const PICKED_CONTEXT_STORE = 'picked-contexts';
const PENDING_COMMIT_STORE = 'pending-commits';

export type DisplayProduct = {
  rowId: string;
  sourceRowNumber: number;
  source: string;
  goldcode: string;
  name: string;
  barcode: string;
  stockRaw: string;
  stock: number | null;
  regularPriceRaw: string;
  sourceUpdatedAt: string;
  information: string;
  barcodeImageUrl: string | null;
  bannerUrl: string | null;
  identityMode: SeasonalProductRow['identityMode'];
  identityAmbiguous: boolean;
  sourceFingerprint: string;
  displayPrice: DisplayPrice;
  fingerprint: string;
};

export type DisplayCatalogMeta = {
  sourceReleaseId: string;
  sourceSnapshotDate: string;
  sourceCommitId: string;
  sourceSchemaVersion?: string;
  sourceProcessorVersion: number;
  sourceRowSetFingerprint: string;
  parserVersion: number;
  processedAt: string;
  rowCount: number;
  addedRows: number;
  updatedRows: number;
  removedRows: number;
  unchangedRows: number;
  projectionFingerprint: string;
};

export type DisplayCatalogSnapshot = {
  meta: DisplayCatalogMeta;
  products: DisplayProduct[];
};

export type DisplayWorkingLine = {
  rowId: string;
  name: string;
  goldcode: string;
  barcode: string;
  quantity: number;
  appliedUnitPrice: number | null;
  regularUnitPrice?: number | null;
  discountPercentage?: number | null;
  rawDisplayPrice: string;
  promotionNote?: string | null;
  pricePresentation?: DisplayPrice['presentation'];
  /** Stable Postgres Product Line identity; absent for an unsaved local line. */
  committedLineId?: string;
  sourceFingerprint: string;
  stockAtSelection: number | null;
  /** @deprecated Legacy persisted field; current stock Review ignores it. Kept optional for old IndexedDB records. */
  collectionState?: 'not-collected' | 'collected' | 'needs-resolution';
  sourceMissing: boolean;
  /** Sticky provenance marker: reconciliation updated source facts after selection. */
  sourceChanged?: boolean;
};

export type DisplayWorkingState = {
  userId: string;
  sessionId: string;
  createdAt: string;
  updatedAt: string;
  sourceReleaseId: string;
  sourceSnapshotDate: string;
  lines: DisplayWorkingLine[];
  /** Context-owned Gift Sets; absent only on legacy v2 records before migration. */
  context?: DisplayContextWorkingState;
  /** Active-tab ownership lease; retained sessions do not carry a lease. */
  writerId?: string;
  leaseExpiresAt?: string;
  retainedAt?: string;
};

export type DisplayWorkingSession = DisplayWorkingState & {
  retainedAt: string;
};

export type DisplayPickedContextCacheRecord<T = unknown> = {
  contextId: string;
  revision: number;
  updatedAt: string;
  value: T;
};

type DisplayPickedContextCacheRow<T = unknown> = DisplayPickedContextCacheRecord<T> & {
  userId: string;
};

type DisplayPickedContextCacheMeta = {
  id: string;
  verifiedAt: string;
  contextCount: number;
};

export type DisplayPendingCommitIntent<T = unknown> = {
  requestId: string;
  createdAt: string;
  payload: T;
};

type DisplayPendingCommitIntentRow<T = unknown> = DisplayPendingCommitIntent<T> & {
  userId: string;
  sessionId: string;
};

function textAt(row: SeasonalProductRow, index: number): string {
  const value = row.sourceColumns[index];
  return value === null || value === undefined ? '' : String(value).trim();
}

function projectProduct(row: SeasonalProductRow): DisplayProduct {
  const regularPriceRaw = textAt(row, 5);
  const displayPrice = parseDisplayPrice(row.displayPriceRaw, regularPriceRaw);
  const projected = {
    rowId: row.rowId,
    sourceRowNumber: row.sourceRowNumber,
    source: row.source,
    goldcode: row.goldcode,
    name: row.name,
    barcode: row.barcode,
    stockRaw: row.stockRaw,
    stock: row.stock,
    regularPriceRaw,
    sourceUpdatedAt: textAt(row, 6),
    information: textAt(row, 7),
    barcodeImageUrl: row.imageUrl,
    bannerUrl: /^https?:\/\//i.test(textAt(row, 9)) ? textAt(row, 9) : null,
    identityMode: row.identityMode,
    identityAmbiguous: row.identityAmbiguous,
    sourceFingerprint: row.fingerprint,
    displayPrice,
  };
  return { ...projected, fingerprint: JSON.stringify(projected) };
}

function workingStateSignature(state: DisplayWorkingState): string {
  return JSON.stringify({
    userId: state.userId,
    sessionId: state.sessionId,
    createdAt: state.createdAt,
    updatedAt: state.updatedAt,
    sourceReleaseId: state.sourceReleaseId,
    sourceSnapshotDate: state.sourceSnapshotDate,
    lines: state.lines,
    context: state.context ?? null,
    writerId: state.writerId ?? null,
    leaseExpiresAt: state.leaseExpiresAt ?? null,
    retainedAt: state.retainedAt ?? null,
  });
}

function isValidDisplayContext(value: unknown): value is DisplayContextWorkingState {
  if (!value || typeof value !== 'object') return false;
  const context = value as DisplayContextWorkingState;
  if (typeof context.id !== 'string' || !context.id.trim() || !Array.isArray(context.giftSets)) return false;
  const isValidGiftSets = (giftSets: unknown): giftSets is DisplayContextWorkingState['giftSets'] => {
    if (!Array.isArray(giftSets) || giftSets.length === 0) return false;
    const ids = new Set<string>();
    for (const giftSet of giftSets) {
      if (!giftSet || typeof giftSet.id !== 'string' || !giftSet.id.trim() || ids.has(giftSet.id)
        || typeof giftSet.name !== 'string' || !giftSet.name.trim()
        || !Number.isSafeInteger(giftSet.physicalQuantity) || giftSet.physicalQuantity <= 0
        || !Array.isArray(giftSet.lines)) return false;
      const lineIds = new Set<string>();
      for (const line of giftSet.lines) {
        if (!line || typeof line.rowId !== 'string' || !line.rowId.trim() || lineIds.has(line.rowId)
          || (line.committedLineId !== undefined && (typeof line.committedLineId !== 'string' || !line.committedLineId.trim()))
          || !Number.isSafeInteger(line.quantity) || line.quantity <= 0) return false;
        lineIds.add(line.rowId);
      }
      ids.add(giftSet.id);
    }
    return true;
  };
  if (!isValidGiftSets(context.giftSets)
    || (context.activeGiftSetId !== null && !context.giftSets.some((giftSet) => giftSet.id === context.activeGiftSetId))) {
    return false;
  }
  if (context.edit !== undefined && context.supplement !== undefined) return false;
  if (context.supplement !== undefined) {
    const supplement = context.supplement;
    if (!supplement || typeof supplement.contextId !== 'string' || !supplement.contextId.trim()
      || typeof supplement.customerId !== 'string' || !supplement.customerId.trim()
      || !Number.isSafeInteger(supplement.baseRevision) || supplement.baseRevision < 1
      || typeof supplement.contextLabel !== 'string' || !supplement.contextLabel.trim()) return false;
  }
  if (context.edit !== undefined) {
    const edit = context.edit;
    if (!edit || edit.contextId !== context.id
      || !Number.isSafeInteger(edit.baseRevision) || edit.baseRevision < 1
      || !edit.base
      || (edit.base.requestedHamperQuantity !== null
        && (!Number.isSafeInteger(edit.base.requestedHamperQuantity) || edit.base.requestedHamperQuantity <= 0))
      || (edit.base.budgetPerHamper !== null
        && (!Number.isSafeInteger(edit.base.budgetPerHamper) || edit.base.budgetPerHamper < 0))
      || !isValidGiftSets(edit.base.giftSets)) return false;
  }
  return true;
}

export function canWriteDisplayActiveState(current: DisplayWorkingState | undefined, writerId: string | undefined, now = Date.now()): boolean {
  if (!current?.writerId || current.writerId === writerId) return true;
  // A foreign writer may take ownership only when its lease is explicitly and
  // validly expired. Missing/malformed expiry is not proof that the owner left.
  const leaseExpiry = current.leaseExpiresAt ? Date.parse(current.leaseExpiresAt) : Number.NaN;
  return Number.isFinite(leaseExpiry) && leaseExpiry <= now;
}

function isWorkingStateRecord(value: unknown): value is DisplayWorkingState {
  if (!value || typeof value !== 'object') return false;
  const state = value as DisplayWorkingState;
  return typeof state.userId === 'string' && state.userId.length > 0
    && typeof state.sessionId === 'string' && state.sessionId.length > 0
    && typeof state.createdAt === 'string' && typeof state.updatedAt === 'string'
    && typeof state.sourceReleaseId === 'string' && typeof state.sourceSnapshotDate === 'string'
    && Array.isArray(state.lines)
    && (state.writerId === undefined || (typeof state.writerId === 'string' && state.writerId.length > 0))
    && (state.leaseExpiresAt === undefined || typeof state.leaseExpiresAt === 'string')
    && (state.context === undefined || isValidDisplayContext(state.context));
}

function openDatabase(): Promise<IDBDatabase> {
  if (typeof indexedDB === 'undefined') return Promise.reject(new Error('Thiết bị không hỗ trợ IndexedDB cho Display Hamper.'));
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DATABASE_NAME, DATABASE_VERSION);
    request.onupgradeneeded = (event) => {
      const db = request.result;
      const transaction = request.transaction;
      if (!transaction) return;
      if (!db.objectStoreNames.contains(META_STORE)) db.createObjectStore(META_STORE, { keyPath: 'id' });
      if (!db.objectStoreNames.contains(PRODUCT_STORE)) {
        const products = db.createObjectStore(PRODUCT_STORE, { keyPath: 'rowId' });
        products.createIndex('name', 'name', { unique: false });
        products.createIndex('barcode', 'barcode', { unique: false });
      }
      if (!db.objectStoreNames.contains(LEGACY_WORKING_STORE)) {
        db.createObjectStore(LEGACY_WORKING_STORE, { keyPath: 'userId' });
      }
      if (!db.objectStoreNames.contains(ACTIVE_WORKING_STORE)) {
        db.createObjectStore(ACTIVE_WORKING_STORE, { keyPath: 'userId' });
      }
      if (!db.objectStoreNames.contains(WORKING_SESSIONS_STORE)) {
        const sessions = db.createObjectStore(WORKING_SESSIONS_STORE, { keyPath: ['userId', 'sessionId'] });
        sessions.createIndex('by-user', 'userId', { unique: false });
      }
      if (!db.objectStoreNames.contains(PICKED_CONTEXT_STORE)) {
        const pickedContexts = db.createObjectStore(PICKED_CONTEXT_STORE, { keyPath: ['userId', 'contextId'] });
        pickedContexts.createIndex('by-user', 'userId', { unique: false });
      }
      if (!db.objectStoreNames.contains(PENDING_COMMIT_STORE)) {
        const pendingCommits = db.createObjectStore(PENDING_COMMIT_STORE, { keyPath: ['userId', 'sessionId'] });
        pendingCommits.createIndex('by-user', 'userId', { unique: false });
      }

      if (event.oldVersion < 2 && db.objectStoreNames.contains(LEGACY_WORKING_STORE)) {
        const legacyStore = transaction.objectStore(LEGACY_WORKING_STORE);
        const sessionsStore = transaction.objectStore(WORKING_SESSIONS_STORE);
        const legacyRequest = legacyStore.getAll();
        legacyRequest.onsuccess = () => {
          const legacyStates = Array.isArray(legacyRequest.result)
            ? legacyRequest.result as DisplayWorkingState[]
            : [];
          legacyStates.forEach((legacy) => {
            if (!isWorkingStateRecord(legacy)) {
              transaction.abort();
              return;
            }
            // Empty legacy envelopes are not promoted into recoverable sessions.
            if (legacy.lines.length === 0) {
              legacyStore.delete(legacy.userId);
              return;
            }
            const migrated: DisplayWorkingSession = {
              ...legacy,
              context: legacy.context ?? createDisplayContextFromLines(
                'context:' + legacy.sessionId,
                'gift-set:' + legacy.sessionId,
                legacy.lines,
              ),
              retainedAt: legacy.retainedAt ?? legacy.updatedAt,
            };
            const putRequest = sessionsStore.put(migrated);
            putRequest.onerror = () => transaction.abort();
            putRequest.onsuccess = () => {
              const verifyRequest = sessionsStore.get([migrated.userId, migrated.sessionId]);
              verifyRequest.onerror = () => transaction.abort();
              verifyRequest.onsuccess = () => {
                const verified = verifyRequest.result as DisplayWorkingSession | undefined;
                if (!verified || workingStateSignature(verified) !== workingStateSignature(migrated)) {
                  transaction.abort();
                  return;
                }
                // The version-change transaction is atomic: the legacy row is removed only
                // after the new multi-session row has been read back and verified.
                legacyStore.delete(migrated.userId);
              };
            };
          });
        };
        legacyRequest.onerror = () => transaction.abort();
      }

      // v3 promotes every v2 flat active/retained session to a Context-owned
      // envelope. The old flat lines remain as a compatibility projection;
      // source records are never deleted during this migration.
      if (event.oldVersion < 3) {
        const migrateStore = (store: IDBObjectStore, keyFor: (state: DisplayWorkingState) => IDBValidKey) => {
          const allRequest = store.getAll();
          allRequest.onsuccess = () => {
            const records = Array.isArray(allRequest.result) ? allRequest.result as DisplayWorkingState[] : [];
            for (const state of records) {
              if (!isWorkingStateRecord(state)) { transaction.abort(); return; }
              if (state.context) continue;
              const migrated: DisplayWorkingState = {
                ...state,
                context: createDisplayContextFromLines(
                  'context:' + state.sessionId,
                  'gift-set:' + state.sessionId,
                  state.lines,
                ),
              };
              const putRequest = store.put(migrated);
              putRequest.onerror = () => transaction.abort();
              putRequest.onsuccess = () => {
                const verifyRequest = store.get(keyFor(migrated));
                verifyRequest.onerror = () => transaction.abort();
                verifyRequest.onsuccess = () => {
                  const verified = verifyRequest.result as DisplayWorkingState | undefined;
                  if (!verified || workingStateSignature(verified) !== workingStateSignature(migrated)) transaction.abort();
                };
              };
            }
          };
          allRequest.onerror = () => transaction.abort();
        };
        migrateStore(transaction.objectStore(ACTIVE_WORKING_STORE), (state) => state.userId);
        migrateStore(transaction.objectStore(WORKING_SESSIONS_STORE), (state) => [state.userId, state.sessionId]);
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('Không thể mở Display Hamper cache.'));
    request.onblocked = () => reject(new Error('Display Hamper cache đang được nâng cấp ở tab khác.'));
  });
}

export async function readDisplayPickedContextCache<T = unknown>(
  userId: string,
): Promise<{ records: DisplayPickedContextCacheRecord<T>[]; verifiedAt: string | null }> {
  if (!userId.trim()) throw new Error('Thiếu tài khoản để đọc Picked Hamper cache.');
  const db = await openDatabase();
  try {
    return await new Promise((resolve, reject) => {
      const tx = db.transaction([PICKED_CONTEXT_STORE, META_STORE], 'readonly');
      const rowsRequest = tx.objectStore(PICKED_CONTEXT_STORE).index('by-user').getAll(userId);
      const metaRequest = tx.objectStore(META_STORE).get('picked-list:' + userId);
      let rows: DisplayPickedContextCacheRow<T>[] = [];
      let meta: DisplayPickedContextCacheMeta | undefined;
      let loaded = 0;
      const finish = () => {
        if (++loaded !== 2) return;
        if (!meta) {
          if (rows.length > 0) { reject(new Error('Picked Hamper cache thiếu mốc xác minh.')); return; }
          resolve({ records: [], verifiedAt: null });
          return;
        }
        if (!Number.isSafeInteger(meta.contextCount) || meta.contextCount !== rows.length
          || typeof meta.verifiedAt !== 'string' || !Number.isFinite(Date.parse(meta.verifiedAt))
          || rows.some((row) => row.userId !== userId || typeof row.contextId !== 'string'
            || !row.contextId || !Number.isSafeInteger(row.revision) || row.revision < 1
            || typeof row.updatedAt !== 'string' || !row.value || typeof row.value !== 'object')) {
          reject(new Error('Picked Hamper cache không toàn vẹn; cần tải lại từ dữ liệu chung.'));
          return;
        }
        resolve({ records: rows.map(({ userId: _userId, ...record }) => record), verifiedAt: meta.verifiedAt });
      };
      rowsRequest.onsuccess = () => { rows = Array.isArray(rowsRequest.result) ? rowsRequest.result as DisplayPickedContextCacheRow<T>[] : []; finish(); };
      metaRequest.onsuccess = () => { meta = metaRequest.result as DisplayPickedContextCacheMeta | undefined; finish(); };
      rowsRequest.onerror = () => reject(rowsRequest.error ?? new Error('Không thể đọc Picked Hamper cache.'));
      metaRequest.onerror = () => reject(metaRequest.error ?? new Error('Không thể đọc mốc xác minh Picked Hamper.'));
      tx.onerror = () => reject(tx.error ?? new Error('Picked Hamper cache read failed.'));
    });
  } finally {
    db.close();
  }
}

/** Replace one account's committed projection atomically, then verify the full read-back. */
export async function replaceDisplayPickedContextCache<T = unknown>(
  userId: string,
  records: readonly DisplayPickedContextCacheRecord<T>[],
): Promise<string> {
  if (!userId.trim()) throw new Error('Thiếu tài khoản để cập nhật Picked Hamper cache.');
  const ids = new Set<string>();
  for (const record of records) {
    if (!record.contextId.trim() || !Number.isSafeInteger(record.revision) || record.revision < 1
      || !record.updatedAt || !record.value || typeof record.value !== 'object' || ids.has(record.contextId)) {
      throw new Error('Dữ liệu Picked Hamper trả về không hợp lệ hoặc trùng Context.');
    }
    ids.add(record.contextId);
  }
  const verifiedAt = new Date().toISOString();
  const db = await openDatabase();
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction([PICKED_CONTEXT_STORE, META_STORE], 'readwrite');
      const store = tx.objectStore(PICKED_CONTEXT_STORE);
      const cursor = store.index('by-user').openKeyCursor(IDBKeyRange.only(userId));
      let verificationError: Error | null = null;
      cursor.onerror = () => { try { tx.abort(); } catch {} };
      cursor.onsuccess = () => {
        const current = cursor.result;
        if (current) {
          store.delete(current.primaryKey);
          current.continue();
          return;
        }
        for (const record of records) store.put({ ...record, userId } satisfies DisplayPickedContextCacheRow<T>);
        tx.objectStore(META_STORE).put({
          id: 'picked-list:' + userId,
          verifiedAt,
          contextCount: records.length,
        } satisfies DisplayPickedContextCacheMeta);
        const readBack = store.index('by-user').getAll(userId);
        readBack.onerror = () => { try { tx.abort(); } catch {} };
        readBack.onsuccess = () => {
          const rows = readBack.result as DisplayPickedContextCacheRow<T>[];
          const actual = new Map(rows.map((row) => [row.contextId, row]));
          if (actual.size !== records.length || records.some((expected) => {
            const found = actual.get(expected.contextId);
            return !found || found.revision !== expected.revision || found.updatedAt !== expected.updatedAt
              || JSON.stringify(found.value) !== JSON.stringify(expected.value);
          })) {
            verificationError = new Error('Picked Hamper cache không khớp sau khi ghi.');
            try { tx.abort(); } catch {}
          }
        };
      };
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(verificationError ?? tx.error ?? new Error('Không thể cập nhật Picked Hamper cache.'));
      tx.onabort = () => reject(verificationError ?? tx.error ?? new Error('Picked Hamper cache transaction aborted.'));
    });
    return verifiedAt;
  } finally {
    db.close();
  }
}

/** Apply one authoritative Context invalidation without replacing the full list. */
export async function upsertDisplayPickedContextCache<T = unknown>(
  userId: string,
  record: DisplayPickedContextCacheRecord<T>,
): Promise<boolean> {
  if (!userId.trim() || !record.contextId.trim() || !Number.isSafeInteger(record.revision)
    || record.revision < 1 || !record.updatedAt || !record.value || typeof record.value !== 'object') {
    throw new Error('Dữ liệu Context cập nhật vào Picked Hamper cache không hợp lệ.');
  }
  const db = await openDatabase();
  try {
    return await new Promise<boolean>((resolve, reject) => {
      const tx = db.transaction([PICKED_CONTEXT_STORE, META_STORE], 'readwrite');
      const store = tx.objectStore(PICKED_CONTEXT_STORE);
      const metaStore = tx.objectStore(META_STORE);
      const rowsRequest = store.index('by-user').getAll(userId);
      const metaRequest = metaStore.get('picked-list:' + userId);
      let loaded = 0;
      let changed = false;
      let verificationError: Error | null = null;
      let existing: DisplayPickedContextCacheRow<T> | undefined;
      const apply = () => {
        if (++loaded !== 2) return;
        const rows = Array.isArray(rowsRequest.result)
          ? rowsRequest.result as DisplayPickedContextCacheRow<T>[] : [];
        const meta = metaRequest.result as DisplayPickedContextCacheMeta | undefined;
        if (!meta || !meta.verifiedAt || meta.contextCount !== rows.length) {
          verificationError = new Error('Picked Hamper cache chưa có mốc xác minh đầy đủ; cần tải lại danh sách.');
          try { tx.abort(); } catch {}
          return;
        }
        existing = rows.find((row) => row.contextId === record.contextId);
        if (existing && existing.revision > record.revision) return;
        if (existing && existing.revision === record.revision) {
          if (existing.updatedAt !== record.updatedAt
            || JSON.stringify(existing.value) !== JSON.stringify(record.value)) {
            verificationError = new Error('Cùng revision nhưng Context cache nhận được nội dung khác nhau.');
            try { tx.abort(); } catch {}
          }
          return;
        }
        store.put({ ...record, userId } satisfies DisplayPickedContextCacheRow<T>);
        metaStore.put({
          ...meta,
          contextCount: rows.length + (existing ? 0 : 1),
        } satisfies DisplayPickedContextCacheMeta);
        const readBack = store.get([userId, record.contextId]);
        readBack.onerror = () => { verificationError = new Error('Không thể xác minh Context vừa cập nhật vào cache.'); try { tx.abort(); } catch {} };
        readBack.onsuccess = () => {
          const actual = readBack.result as DisplayPickedContextCacheRow<T> | undefined;
          if (!actual || actual.revision !== record.revision || actual.updatedAt !== record.updatedAt
            || JSON.stringify(actual.value) !== JSON.stringify(record.value)) {
            verificationError = new Error('Context cache không khớp sau khi cập nhật.');
            try { tx.abort(); } catch {}
          } else changed = true;
        };
      };
      rowsRequest.onsuccess = apply;
      metaRequest.onsuccess = apply;
      rowsRequest.onerror = () => { verificationError = new Error('Không thể đọc Picked Hamper cache trước khi cập nhật.'); try { tx.abort(); } catch {} };
      metaRequest.onerror = () => { verificationError = new Error('Không thể đọc mốc xác minh Picked Hamper cache.'); try { tx.abort(); } catch {} };
      tx.oncomplete = () => resolve(changed);
      tx.onerror = () => reject(verificationError ?? tx.error ?? new Error('Picked Hamper cache update failed.'));
      tx.onabort = () => reject(verificationError ?? tx.error ?? new Error('Picked Hamper cache update aborted.'));
    });
  } finally {
    db.close();
  }
}

/** Remove one Context only after its authoritative absence was confirmed. */
export async function removeDisplayPickedContextCache(
  userId: string,
  contextId: string,
): Promise<boolean> {
  if (!userId.trim() || !contextId.trim()) throw new Error('Thiếu định danh để xóa Context khỏi Picked Hamper cache.');
  const db = await openDatabase();
  try {
    return await new Promise<boolean>((resolve, reject) => {
      const tx = db.transaction([PICKED_CONTEXT_STORE, META_STORE], 'readwrite');
      const store = tx.objectStore(PICKED_CONTEXT_STORE);
      const metaStore = tx.objectStore(META_STORE);
      const rowsRequest = store.index('by-user').getAll(userId);
      const metaRequest = metaStore.get('picked-list:' + userId);
      let loaded = 0;
      let changed = false;
      let verificationError: Error | null = null;
      const apply = () => {
        if (++loaded !== 2) return;
        const rows = Array.isArray(rowsRequest.result)
          ? rowsRequest.result as DisplayPickedContextCacheRow[] : [];
        const meta = metaRequest.result as DisplayPickedContextCacheMeta | undefined;
        if (!meta || !meta.verifiedAt || meta.contextCount !== rows.length) {
          verificationError = new Error('Picked Hamper cache chưa có mốc xác minh đầy đủ; cần tải lại danh sách.');
          try { tx.abort(); } catch {}
          return;
        }
        const existing = rows.find((row) => row.contextId === contextId);
        if (!existing) return;
        store.delete([userId, contextId]);
        metaStore.put({
          ...meta,
          contextCount: rows.length - 1,
        } satisfies DisplayPickedContextCacheMeta);
        const readBack = store.get([userId, contextId]);
        readBack.onerror = () => { verificationError = new Error('Không thể xác minh Context đã xóa khỏi cache.'); try { tx.abort(); } catch {} };
        readBack.onsuccess = () => {
          if (readBack.result !== undefined) {
            verificationError = new Error('Context vẫn còn trong cache sau khi xóa.');
            try { tx.abort(); } catch {}
          } else changed = true;
        };
      };
      rowsRequest.onsuccess = apply;
      metaRequest.onsuccess = apply;
      rowsRequest.onerror = () => { verificationError = new Error('Không thể đọc Picked Hamper cache trước khi xóa.'); try { tx.abort(); } catch {} };
      metaRequest.onerror = () => { verificationError = new Error('Không thể đọc mốc xác minh Picked Hamper cache.'); try { tx.abort(); } catch {} };
      tx.oncomplete = () => resolve(changed);
      tx.onerror = () => reject(verificationError ?? tx.error ?? new Error('Picked Hamper cache removal failed.'));
      tx.onabort = () => reject(verificationError ?? tx.error ?? new Error('Picked Hamper cache removal aborted.'));
    });
  } finally {
    db.close();
  }
}

export async function readDisplayPendingCommitIntent<T = unknown>(
  userId: string,
  sessionId: string,
): Promise<DisplayPendingCommitIntent<T> | null> {
  const db = await openDatabase();
  try {
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(PENDING_COMMIT_STORE, 'readonly');
      const request = tx.objectStore(PENDING_COMMIT_STORE).get([userId, sessionId]);
      request.onsuccess = () => {
        const row = request.result as DisplayPendingCommitIntentRow<T> | undefined;
        if (!row) { resolve(null); return; }
        if (row.userId !== userId || row.sessionId !== sessionId
          || typeof row.requestId !== 'string' || !row.requestId
          || typeof row.createdAt !== 'string' || !Number.isFinite(Date.parse(row.createdAt))
          || !row.payload || typeof row.payload !== 'object' || Array.isArray(row.payload)) {
          reject(new Error('Yêu cầu Save đang chờ trên thiết bị không toàn vẹn.'));
          return;
        }
        resolve({ requestId: row.requestId, createdAt: row.createdAt, payload: row.payload });
      };
      request.onerror = () => reject(request.error ?? new Error('Không thể đọc yêu cầu Save đang chờ.'));
      tx.onerror = () => reject(tx.error ?? new Error('Pending Commit read failed.'));
    });
  } finally {
    db.close();
  }
}

/** Read the account's unresolved Save intent without exposing it to another account. */
export async function readDisplayPendingCommitIntentForUser<T = unknown>(
  userId: string,
): Promise<{ sessionId: string; requestId: string; createdAt: string; payload: T } | null> {
  if (!userId.trim()) return null;
  const db = await openDatabase();
  try {
    return await new Promise<{ sessionId: string; requestId: string; createdAt: string; payload: T } | null>((resolve, reject) => {
      const tx = db.transaction(PENDING_COMMIT_STORE, 'readonly');
      const request = tx.objectStore(PENDING_COMMIT_STORE).getAll();
      request.onsuccess = () => {
        const rows = (request.result as DisplayPendingCommitIntentRow<T>[]).filter((row) => row.userId === userId);
        if (rows.length > 1) {
          reject(new Error('Tài khoản có nhiều yêu cầu Save chưa xác minh ở các phiên khác nhau. Cần xử lý từng phiên trước khi tạo yêu cầu mới.'));
          return;
        }
        const row = rows[0];
        if (!row) { resolve(null); return; }
        if (typeof row.sessionId !== 'string' || !row.sessionId
          || typeof row.requestId !== 'string' || !row.requestId
          || typeof row.createdAt !== 'string' || !Number.isFinite(Date.parse(row.createdAt))
          || !row.payload || typeof row.payload !== 'object') {
          reject(new Error('Yêu cầu Save đang chờ trên thiết bị không toàn vẹn.'));
          return;
        }
        resolve({ sessionId: row.sessionId, requestId: row.requestId, createdAt: row.createdAt, payload: row.payload });
      };
      request.onerror = () => reject(request.error ?? new Error('Không thể đọc yêu cầu Save đang chờ.'));
      tx.onerror = () => reject(tx.error ?? new Error('Pending Commit account read failed.'));
    });
  } finally {
    db.close();
  }
}

/** Persist the exact idempotency key and frozen payload before the first network write. */
export async function saveDisplayPendingCommitIntent<T = unknown>(
  userId: string,
  sessionId: string,
  intent: DisplayPendingCommitIntent<T>,
): Promise<void> {
  if (!userId.trim() || !sessionId.trim() || !intent.requestId.trim()
    || !intent.payload || typeof intent.payload !== 'object') {
    throw new Error('Pending Commit intent chưa hợp lệ.');
  }
  const db = await openDatabase();
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(PENDING_COMMIT_STORE, 'readwrite');
      const store = tx.objectStore(PENDING_COMMIT_STORE);
      let validationError: Error | null = null;
      const current = store.getAll();
      current.onerror = () => { try { tx.abort(); } catch {} };
      current.onsuccess = () => {
        const rows = current.result as DisplayPendingCommitIntentRow<T>[];
        const otherSessionIntent = rows.find((row) => row.userId === userId && row.sessionId !== sessionId);
        if (otherSessionIntent) {
          validationError = new Error('Một phiên làm việc khác đang có yêu cầu Save chưa được xác minh. Hãy quay lại phiên đó trước khi lưu phiên mới.');
          try { tx.abort(); } catch {}
          return;
        }
        const existing = rows.find((row) => row.userId === userId && row.sessionId === sessionId);
        if (existing && (existing.requestId !== intent.requestId
          || JSON.stringify(existing.payload) !== JSON.stringify(intent.payload))) {
          validationError = new Error('Phiên này đã có yêu cầu Save chưa được giải quyết. Không được tạo yêu cầu mới.');
          try { tx.abort(); } catch {}
          return;
        }
        store.put({ ...intent, userId, sessionId } satisfies DisplayPendingCommitIntentRow<T>);
        const readBack = store.get([userId, sessionId]);
        readBack.onerror = () => { try { tx.abort(); } catch {} };
        readBack.onsuccess = () => {
          const verified = readBack.result as DisplayPendingCommitIntentRow<T> | undefined;
          if (!verified || verified.requestId !== intent.requestId
            || JSON.stringify(verified.payload) !== JSON.stringify(intent.payload)) {
            validationError = new Error('Không xác minh được yêu cầu Save đã lưu trên thiết bị.');
            try { tx.abort(); } catch {}
          }
        };
      };
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(validationError ?? tx.error ?? new Error('Không thể lưu yêu cầu Save trên thiết bị.'));
      tx.onabort = () => reject(validationError ?? tx.error ?? new Error('Pending Commit transaction aborted.'));
    });
  } finally {
    db.close();
  }
}

export async function clearDisplayPendingCommitIntent(
  userId: string,
  sessionId: string,
  requestId: string,
): Promise<void> {
  const db = await openDatabase();
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(PENDING_COMMIT_STORE, 'readwrite');
      const store = tx.objectStore(PENDING_COMMIT_STORE);
      let mismatchError: Error | null = null;
      const current = store.get([userId, sessionId]);
      current.onerror = () => { try { tx.abort(); } catch {} };
      current.onsuccess = () => {
        const existing = current.result as DisplayPendingCommitIntentRow | undefined;
        if (existing && existing.requestId !== requestId) {
          mismatchError = new Error('Yêu cầu Save trên thiết bị đã thay đổi; không xóa nhầm yêu cầu khác.');
          try { tx.abort(); } catch {}
          return;
        }
        if (existing) store.delete([userId, sessionId]);
      };
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(mismatchError ?? tx.error ?? new Error('Không thể dọn yêu cầu Save đã hoàn tất.'));
      tx.onabort = () => reject(mismatchError ?? tx.error ?? new Error('Pending Commit cleanup aborted.'));
    });
  } finally {
    db.close();
  }
}

function computeProjectionFingerprint(rows: readonly DisplayProduct[]): string {
  return JSON.stringify([...rows].sort((a, b) => a.sourceRowNumber - b.sourceRowNumber).map((row) => [row.rowId, row.fingerprint]));
}

function isValidDisplayProduct(value: unknown): value is DisplayProduct {
  if (!value || typeof value !== 'object') return false;
  const row = value as DisplayProduct;
  const { fingerprint, ...projected } = row;
  return typeof row.rowId === 'string' && typeof row.sourceFingerprint === 'string'
    && typeof row.name === 'string' && typeof row.goldcode === 'string'
    && typeof row.barcode === 'string' && typeof row.identityAmbiguous === 'boolean'
    && row.displayPrice?.parserVersion === DISPLAY_PRICE_PARSER_VERSION
    && fingerprint === JSON.stringify(projected);
}

function sameSource(meta: DisplayCatalogMeta | undefined, source: SeasonalCatalogSnapshot): boolean {
  return Boolean(meta
    && meta.sourceReleaseId === source.meta.releaseId
    && meta.sourceSnapshotDate === source.meta.snapshotDate
    && meta.sourceCommitId === source.meta.sourceCommitId
    && meta.sourceSchemaVersion === source.meta.sourceSchemaVersion
    && meta.sourceProcessorVersion === source.meta.processorVersion
    && meta.sourceRowSetFingerprint === source.meta.rowSetFingerprint
    && meta.parserVersion === DISPLAY_PRICE_PARSER_VERSION);
}

export async function reconcileDisplayCatalog(): Promise<boolean> {
  const source = await getSeasonalCatalogSnapshot();
  if (!source) return false;
  const db = await openDatabase();
  try {
    const existing = await new Promise<{ meta?: DisplayCatalogMeta; products: DisplayProduct[] }>((resolve, reject) => {
      const tx = db.transaction([META_STORE, PRODUCT_STORE], 'readonly');
      const metaRequest = tx.objectStore(META_STORE).get('display');
      const rowsRequest = tx.objectStore(PRODUCT_STORE).getAll();
      let meta: DisplayCatalogMeta | undefined;
      let products: DisplayProduct[] = [];
      let loaded = 0;
      const finish = () => { if (++loaded === 2) resolve({ meta, products }); };
      metaRequest.onsuccess = () => { meta = metaRequest.result as DisplayCatalogMeta | undefined; finish(); };
      rowsRequest.onsuccess = () => { products = Array.isArray(rowsRequest.result) ? rowsRequest.result as DisplayProduct[] : []; finish(); };
      metaRequest.onerror = () => reject(metaRequest.error);
      rowsRequest.onerror = () => reject(rowsRequest.error);
      tx.onerror = () => reject(tx.error ?? new Error('Không thể đọc Display projection.'));
    });
    if (sameSource(existing.meta, source) && existing.products.length === source.products.length
      && existing.products.every(isValidDisplayProduct)
      && computeProjectionFingerprint(existing.products) === existing.meta?.projectionFingerprint) return false;

    const oldById = new Map(existing.products.map((row) => [row.rowId, row]));
    const projected = source.products.map((row) => {
      const old = oldById.get(row.rowId);
      return old && isValidDisplayProduct(old) && old.sourceFingerprint === row.fingerprint
        ? old
        : projectProduct(row);
    });
    const nextById = new Map(projected.map((row) => [row.rowId, row]));
    let addedRows = 0;
    let updatedRows = 0;
    let unchangedRows = 0;
    const removedRows = existing.products.filter((row) => !nextById.has(row.rowId)).length;
    const nextMeta: DisplayCatalogMeta = {
      sourceReleaseId: source.meta.releaseId,
      sourceSnapshotDate: source.meta.snapshotDate,
      sourceCommitId: source.meta.sourceCommitId,
      sourceSchemaVersion: source.meta.sourceSchemaVersion,
      sourceProcessorVersion: source.meta.processorVersion,
      sourceRowSetFingerprint: source.meta.rowSetFingerprint,
      parserVersion: DISPLAY_PRICE_PARSER_VERSION,
      processedAt: new Date().toISOString(),
      rowCount: projected.length,
      addedRows: 0,
      updatedRows: 0,
      removedRows,
      unchangedRows: 0,
      projectionFingerprint: computeProjectionFingerprint(projected),
    };
    const tx = db.transaction([META_STORE, PRODUCT_STORE], 'readwrite');
    const metaStore = tx.objectStore(META_STORE);
    const productStore = tx.objectStore(PRODUCT_STORE);
    for (const oldRow of existing.products) if (!nextById.has(oldRow.rowId)) productStore.delete(oldRow.rowId);
    for (const row of projected) {
      const old = oldById.get(row.rowId);
      if (!old) { addedRows += 1; productStore.put(row); }
      else if (old.fingerprint !== row.fingerprint) { updatedRows += 1; productStore.put(row); }
      else unchangedRows += 1;
    }
    nextMeta.addedRows = addedRows;
    nextMeta.updatedRows = updatedRows;
    nextMeta.unchangedRows = unchangedRows;
    metaStore.put({ id: 'display', ...nextMeta });
    await new Promise<void>((resolve, reject) => {
      let verifiedMeta: unknown;
      let verifiedRows: unknown;
      let loaded = 0;
      let verified = false;
      let verificationError: Error | null = null;
      const verifyMeta = metaStore.get('display');
      const verifyRows = productStore.getAll();
      const fail = (message: string) => {
        verificationError = new Error(message);
        try { tx.abort(); } catch {}
      };
      const verify = () => {
        if (++loaded !== 2) return;
        const rows = Array.isArray(verifiedRows) ? verifiedRows as DisplayProduct[] : [];
        const meta = verifiedMeta as DisplayCatalogMeta | undefined;
        if (!meta || meta.rowCount !== nextMeta.rowCount
          || meta.projectionFingerprint !== nextMeta.projectionFingerprint
          || rows.length !== nextMeta.rowCount || !rows.every(isValidDisplayProduct)
          || computeProjectionFingerprint(rows) !== nextMeta.projectionFingerprint) {
          fail('Display projection read-back không khớp; giữ nguyên last-known-good.');
          return;
        }
        verified = true;
      };
      verifyMeta.onsuccess = () => { verifiedMeta = verifyMeta.result; verify(); };
      verifyRows.onsuccess = () => { verifiedRows = verifyRows.result; verify(); };
      verifyMeta.onerror = () => fail('Không thể xác minh Display metadata.');
      verifyRows.onerror = () => fail('Không thể xác minh Display product rows.');
      tx.oncomplete = () => verified ? resolve() : reject(new Error('Display projection commit thiếu read-back xác thực.'));
      tx.onerror = () => reject(verificationError ?? tx.error ?? new Error('Display projection transaction failed.'));
      tx.onabort = () => reject(verificationError ?? tx.error ?? new Error('Display projection transaction aborted.'));
    });
    window.dispatchEvent(new CustomEvent(DISPLAY_CATALOG_UPDATED_EVENT, { detail: { sourceCommitId: nextMeta.sourceCommitId } }));
    return true;
  } finally {
    db.close();
  }
}

/** Resolve the latest authoritative source row and project only that product for Add. */
export async function getLatestDisplayProduct(rowId: string): Promise<DisplayProduct | undefined> {
  const sourceRow = await getSeasonalCatalogProduct(rowId);
  return sourceRow ? projectProduct(sourceRow) : undefined;
}

export async function getDisplayCatalogSnapshot(): Promise<DisplayCatalogSnapshot | undefined> {
  const db = await openDatabase();
  try {
    return await new Promise((resolve, reject) => {
      const tx = db.transaction([META_STORE, PRODUCT_STORE], 'readonly');
      const metaRequest = tx.objectStore(META_STORE).get('display');
      const rowsRequest = tx.objectStore(PRODUCT_STORE).getAll();
      let meta: DisplayCatalogMeta | undefined;
      let products: DisplayProduct[] = [];
      let loaded = 0;
      const finish = () => {
        if (++loaded !== 2) return;
        if (!meta) { resolve(undefined); return; }
        if (products.length !== meta.rowCount || !products.every(isValidDisplayProduct)
          || computeProjectionFingerprint(products) !== meta.projectionFingerprint) {
          reject(new Error('Display cache không đầy đủ hoặc fingerprint không khớp; giữ nguyên last-known-good.'));
          return;
        }
        resolve({ meta, products });
      };
      metaRequest.onsuccess = () => { meta = metaRequest.result as DisplayCatalogMeta | undefined; finish(); };
      rowsRequest.onsuccess = () => { products = Array.isArray(rowsRequest.result) ? rowsRequest.result as DisplayProduct[] : []; finish(); };
      metaRequest.onerror = () => reject(metaRequest.error);
      rowsRequest.onerror = () => reject(rowsRequest.error);
      tx.onerror = () => reject(tx.error ?? new Error('Không thể đọc Display cache.'));
    });
  } finally {
    db.close();
  }
}


export async function getDisplayWorkingScopeId(): Promise<string | null> {
  if (!supabaseClient) return null;
  try {
    const { data, error } = await supabaseClient.auth.getSession();
    if (error) return null;
    return data.session?.user.id ?? null;
  } catch {
    return null;
  }
}

export async function listDisplayWorkingSessions(userId: string): Promise<DisplayWorkingSession[]> {
  const db = await openDatabase();
  try {
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(WORKING_SESSIONS_STORE, 'readonly');
      const index = tx.objectStore(WORKING_SESSIONS_STORE).index('by-user');
      const request = index.getAll(IDBKeyRange.only(userId));
      request.onsuccess = () => {
        const sessions = (Array.isArray(request.result) ? request.result : []) as DisplayWorkingSession[];
        resolve(sessions.filter((session) => session.lines.length > 0)
          .sort((left, right) => right.updatedAt.localeCompare(left.updatedAt)));
      };
      request.onerror = () => reject(request.error ?? new Error('Không thể đọc danh sách Working Session.'));
      tx.onerror = () => reject(tx.error ?? new Error('Display Working Session list read failed.'));
    });
  } finally {
    db.close();
  }
}

export async function readDisplayWorkingSession(userId: string, sessionId: string): Promise<DisplayWorkingSession | undefined> {
  const db = await openDatabase();
  try {
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(WORKING_SESSIONS_STORE, 'readonly');
      const request = tx.objectStore(WORKING_SESSIONS_STORE).get([userId, sessionId]);
      request.onsuccess = () => resolve(request.result as DisplayWorkingSession | undefined);
      request.onerror = () => reject(request.error ?? new Error('Không thể đọc Working Session được chọn.'));
      tx.onerror = () => reject(tx.error ?? new Error('Display Working Session read failed.'));
    });
  } finally {
    db.close();
  }
}

export async function saveDisplayWorkingSession(state: DisplayWorkingState): Promise<DisplayWorkingSession> {
  if (!state.lines.length) throw new Error('Không thể lưu một Working Session rỗng.');
  const saved: DisplayWorkingSession = { ...state, retainedAt: new Date().toISOString() };
  const db = await openDatabase();
  try {
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(WORKING_SESSIONS_STORE, 'readwrite');
      const store = tx.objectStore(WORKING_SESSIONS_STORE);
      let verified: DisplayWorkingSession | undefined;
      const put = store.put(saved);
      put.onerror = () => { try { tx.abort(); } catch {} };
      put.onsuccess = () => {
        const readBack = store.get([saved.userId, saved.sessionId]);
        readBack.onerror = () => { try { tx.abort(); } catch {} };
        readBack.onsuccess = () => {
          verified = readBack.result as DisplayWorkingSession | undefined;
          if (!verified || workingStateSignature(verified) !== workingStateSignature(saved)) {
            try { tx.abort(); } catch {}
          }
        };
      };
      tx.oncomplete = () => verified ? resolve(verified) : reject(new Error('Working Session không được xác minh sau khi lưu.'));
      tx.onerror = () => reject(tx.error ?? new Error('Không thể lưu Working Session.'));
      tx.onabort = () => reject(tx.error ?? new Error('Working Session transaction aborted.'));
    });
  } finally {
    db.close();
  }
}

export async function deleteDisplayWorkingSession(userId: string, sessionId: string): Promise<void> {
  const db = await openDatabase();
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(WORKING_SESSIONS_STORE, 'readwrite');
      tx.objectStore(WORKING_SESSIONS_STORE).delete([userId, sessionId]);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error ?? new Error('Không thể xóa Working Session.'));
      tx.onabort = () => reject(tx.error ?? new Error('Working Session delete aborted.'));
    });
  } finally {
    db.close();
  }
}

/** Delete all retained sessions for one scope in a single IndexedDB transaction.
 * The active checkpoint is deliberately stored separately and is never touched here.
 */
export async function deleteAllDisplayWorkingSessions(userId: string): Promise<void> {
  const db = await openDatabase();
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(WORKING_SESSIONS_STORE, 'readwrite');
      const store = tx.objectStore(WORKING_SESSIONS_STORE);
      const cursor = store.index('by-user').openKeyCursor(IDBKeyRange.only(userId));
      cursor.onsuccess = () => {
        const current = cursor.result;
        if (!current) return;
        store.delete(current.primaryKey);
        current.continue();
      };
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error ?? new Error('Không thể xóa các Working Session đã giữ.'));
      tx.onabort = () => reject(tx.error ?? new Error('Working Session bulk delete aborted.'));
    });
  } finally {
    db.close();
  }
}

export async function readDisplayActiveWorkingState(userId: string): Promise<DisplayWorkingState | undefined> {
  const db = await openDatabase();
  try {
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(ACTIVE_WORKING_STORE, 'readonly');
      const request = tx.objectStore(ACTIVE_WORKING_STORE).get(userId);
      request.onsuccess = () => resolve(request.result as DisplayWorkingState | undefined);
      request.onerror = () => reject(request.error ?? new Error('Không thể đọc phiên Display đang hoạt động.'));
      tx.onerror = () => reject(tx.error ?? new Error('Display active Working State read failed.'));
    });
  } finally {
    db.close();
  }
}

export async function saveDisplayActiveWorkingState(state: DisplayWorkingState): Promise<void> {
  if (!state.lines.length) throw new Error('Không lưu checkpoint cho workspace rỗng.');
  const db = await openDatabase();
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(ACTIVE_WORKING_STORE, 'readwrite');
      const store = tx.objectStore(ACTIVE_WORKING_STORE);
      let verified: DisplayWorkingState | undefined;
      let ownershipError: Error | null = null;
      const currentRequest = store.get(state.userId);
      currentRequest.onerror = () => { try { tx.abort(); } catch {} };
      currentRequest.onsuccess = () => {
        const current = currentRequest.result as DisplayWorkingState | undefined;
        if (!canWriteDisplayActiveState(current, state.writerId)) {
          ownershipError = new Error('Working Session đang được một tab khác sở hữu. Hãy mở phiên mới nhất sau khi tab đó nhả quyền hoặc lease hết hạn.');
          try { tx.abort(); } catch {}
          return;
        }
        const put = store.put(state);
        put.onerror = () => { try { tx.abort(); } catch {} };
        put.onsuccess = () => {
          const readBack = store.get(state.userId);
          readBack.onerror = () => { try { tx.abort(); } catch {} };
          readBack.onsuccess = () => {
            verified = readBack.result as DisplayWorkingState | undefined;
            if (!verified || workingStateSignature(verified) !== workingStateSignature(state)) {
              try { tx.abort(); } catch {}
            }
          };
        };
      };
      tx.oncomplete = () => verified ? resolve() : reject(new Error('Working State checkpoint chưa được xác minh.'));
      tx.onerror = () => reject(ownershipError ?? tx.error ?? new Error('Không thể lưu active Working State.'));
      tx.onabort = () => reject(ownershipError ?? tx.error ?? new Error('Active Working State transaction aborted.'));
    });
  } finally {
    db.close();
  }
}

export async function clearDisplayActiveWorkingState(userId: string, sessionId?: string, writerId?: string): Promise<void> {
  const db = await openDatabase();
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(ACTIVE_WORKING_STORE, 'readwrite');
      const store = tx.objectStore(ACTIVE_WORKING_STORE);
      let mismatchError: Error | null = null;
      const current = store.get(userId);
      current.onerror = () => { try { tx.abort(); } catch {} };
      current.onsuccess = () => {
        const state = current.result as DisplayWorkingState | undefined;
        if (state && sessionId && state.sessionId !== sessionId) {
          mismatchError = new Error('Active Working Session đã thay đổi; không xóa checkpoint của phiên khác.');
          try { tx.abort(); } catch {}
          return;
        }
        if (state && !canWriteDisplayActiveState(state, writerId)) {
          mismatchError = new Error('Working Session đang thuộc quyền ghi của tab khác; không xóa checkpoint đang hoạt động.');
          try { tx.abort(); } catch {}
          return;
        }
        if (state) store.delete(userId);
      };
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(mismatchError ?? tx.error ?? new Error('Không thể xóa active Working State.'));
      tx.onabort = () => reject(mismatchError ?? tx.error ?? new Error('Active Working State delete aborted.'));
    });
  } finally {
    db.close();
  }
}

// Compatibility wrappers for any older Display caller; current workspace uses the explicit APIs above.
export const readDisplayWorkingState = readDisplayActiveWorkingState;
export const saveDisplayWorkingState = saveDisplayActiveWorkingState;

export async function clearDisplayWorkingState(userId: string): Promise<void> {
  const db = await openDatabase();
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction([ACTIVE_WORKING_STORE, WORKING_SESSIONS_STORE], 'readwrite');
      tx.objectStore(ACTIVE_WORKING_STORE).delete(userId);
      const index = tx.objectStore(WORKING_SESSIONS_STORE).index('by-user');
      const cursor = index.openKeyCursor(IDBKeyRange.only(userId));
      cursor.onsuccess = () => {
        const current = cursor.result;
        if (!current) return;
        tx.objectStore(WORKING_SESSIONS_STORE).delete(current.primaryKey);
        current.continue();
      };
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error ?? new Error('Không thể xóa Display Working State.'));
      tx.onabort = () => reject(tx.error ?? new Error('Display Working State delete aborted.'));
    });
  } finally {
    db.close();
  }
}

export function startDisplayCatalogSync(): () => void {
  let stopped = false;
  let running = false;
  let rerun = false;
  const reconcile = async () => {
    if (stopped) return;
    if (running) { rerun = true; return; }
    running = true;
    try {
      do {
        rerun = false;
        try {
          await reconcileDisplayCatalog();
        } catch (error) {
          console.warn('[Display Hamper] Catalog reconciliation failed; last-known-good projection is retained.', error);
        }
      } while (rerun && !stopped);
    } finally {
      running = false;
      if (rerun && !stopped) queueMicrotask(() => { void reconcile(); });
    }
  };
  const onSeasonalUpdated = () => { void reconcile(); };
  const onForeground = () => { if (document.visibilityState === 'visible') void reconcile(); };
  window.addEventListener(SEASONAL_DERIVED_CACHE_UPDATED_EVENT, onSeasonalUpdated);
  window.addEventListener('online', onSeasonalUpdated);
  window.addEventListener('pageshow', onSeasonalUpdated);
  document.addEventListener('visibilitychange', onForeground);
  void reconcile();
  return () => {
    stopped = true;
    window.removeEventListener(SEASONAL_DERIVED_CACHE_UPDATED_EVENT, onSeasonalUpdated);
    window.removeEventListener('online', onSeasonalUpdated);
    window.removeEventListener('pageshow', onSeasonalUpdated);
    document.removeEventListener('visibilitychange', onForeground);
  };
}
