import {
  getSeasonalCatalogSnapshot,
  SEASONAL_DERIVED_CACHE_UPDATED_EVENT,
  type SeasonalCatalogSnapshot,
  type SeasonalProductRow,
} from '../data/seasonalCatalogCache';
import { supabaseClient } from '../../auth/services/supabaseClient';
import { DISPLAY_PRICE_PARSER_VERSION, normalizeDisplaySearch, parseDisplayPrice, type DisplayPrice } from './displayPriceParser';
export { DISPLAY_PRICE_PARSER_VERSION, normalizeDisplaySearch, parseDisplayPrice } from './displayPriceParser';
export type { DisplayPrice } from './displayPriceParser';

export const DISPLAY_CATALOG_UPDATED_EVENT = 'retailos:hamper-display-catalog-updated';
const DATABASE_NAME = 'retailos-hamper-display-cache';
const DATABASE_VERSION = 1;
const META_STORE = 'meta';
const PRODUCT_STORE = 'products';
const WORKING_STORE = 'working';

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
  sourceFingerprint: string;
  stockAtSelection: number | null;
  collectionState: 'not-collected' | 'collected' | 'needs-resolution';
  sourceMissing: boolean;
};

export type DisplayWorkingState = {
  userId: string;
  sessionId: string;
  createdAt: string;
  updatedAt: string;
  sourceReleaseId: string;
  sourceSnapshotDate: string;
  lines: DisplayWorkingLine[];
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

function openDatabase(): Promise<IDBDatabase> {
  if (typeof indexedDB === 'undefined') return Promise.reject(new Error('Thiết bị không hỗ trợ IndexedDB cho Display Hamper.'));
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DATABASE_NAME, DATABASE_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(META_STORE)) db.createObjectStore(META_STORE, { keyPath: 'id' });
      if (!db.objectStoreNames.contains(PRODUCT_STORE)) {
        const products = db.createObjectStore(PRODUCT_STORE, { keyPath: 'rowId' });
        products.createIndex('name', 'name', { unique: false });
        products.createIndex('barcode', 'barcode', { unique: false });
      }
      if (!db.objectStoreNames.contains(WORKING_STORE)) db.createObjectStore(WORKING_STORE, { keyPath: 'userId' });
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('Không thể mở Display Hamper cache.'));
    request.onblocked = () => reject(new Error('Display Hamper cache đang được nâng cấp ở tab khác.'));
  });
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

function editDistanceWithin(left: string, right: string, maximum: number): number | null {
  if (Math.abs(left.length - right.length) > maximum) return null;
  let previous = Array.from({ length: right.length + 1 }, (_, index) => index);
  for (let row = 1; row <= left.length; row += 1) {
    const current = [row];
    let rowMinimum = row;
    for (let column = 1; column <= right.length; column += 1) {
      const cost = left[row - 1] === right[column - 1] ? 0 : 1;
      const value = Math.min(current[column - 1] + 1, previous[column] + 1, previous[column - 1] + cost);
      current[column] = value;
      rowMinimum = Math.min(rowMinimum, value);
    }
    if (rowMinimum > maximum) return null;
    previous = current;
  }
  return previous[right.length] <= maximum ? previous[right.length] : null;
}

function tokenMatchScore(token: string, fieldValue: string, weight: number, allowFuzzy: boolean): number {
  if (!fieldValue) return 0;
  const words = fieldValue.split(/\s+/).filter(Boolean);
  if (fieldValue === token || words.includes(token)) return weight * 6;
  if (fieldValue.startsWith(token) || words.some((word) => word.startsWith(token))) return weight * 4;
  if (fieldValue.includes(token) || words.some((word) => word.includes(token))) return weight * 2;
  if (!allowFuzzy || token.length < 5) return 0;
  const maximum = token.length >= 8 ? 2 : 1;
  const distance = words.reduce<number | null>((best, word) => {
    const candidate = editDistanceWithin(token, word, maximum);
    return candidate !== null && (best === null || candidate < best) ? candidate : best;
  }, null);
  return distance === null ? 0 : weight * (distance === 1 ? 1.5 : 0.8);
}

export function searchDisplayProducts(products: readonly DisplayProduct[], query: string, limit = 36): DisplayProduct[] {
  const normalized = normalizeDisplaySearch(query);
  if (!normalized) return [];
  const tokens = normalized.split(/\s+/).filter(Boolean);
  const identifierQuery = /^[a-z0-9]+$/.test(normalized.replace(/\s/g, '')) && /\d/.test(normalized);
  const ranked = products.map((product) => {
    const fields = [
      { value: normalizeDisplaySearch(product.barcode), weight: 24, fuzzy: false },
      { value: normalizeDisplaySearch(product.goldcode), weight: 22, fuzzy: false },
      { value: normalizeDisplaySearch(product.name), weight: 14, fuzzy: true },
      { value: normalizeDisplaySearch(product.information), weight: 5, fuzzy: true },
      { value: normalizeDisplaySearch(product.source), weight: 3, fuzzy: false },
      { value: normalizeDisplaySearch(product.regularPriceRaw + ' ' + product.displayPrice.raw), weight: 1, fuzzy: false },
    ];
    const exactIdentifier = fields.slice(0, 2).some((field) => field.value === normalized);
    let score = 0;
    for (const token of tokens) {
      let best = 0;
      for (const field of fields) {
        best = Math.max(best, tokenMatchScore(token, field.value, field.weight, field.fuzzy && !identifierQuery));
      }
      if (best === 0) return { product, score: 0 };
      score += best;
    }
    if (exactIdentifier) score += 10000;
    else if (normalizeDisplaySearch(product.name) === normalized) score += 5000;
    return { product, score };
  }).filter((item) => item.score > 0);
  return ranked.sort((a, b) => b.score - a.score || a.product.name.localeCompare(b.product.name, 'vi')).slice(0, limit).map((item) => item.product);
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

export async function readDisplayWorkingState(userId: string): Promise<DisplayWorkingState | undefined> {
  const db = await openDatabase();
  try {
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(WORKING_STORE, 'readonly');
      const request = tx.objectStore(WORKING_STORE).get(userId);
      request.onsuccess = () => resolve(request.result as DisplayWorkingState | undefined);
      request.onerror = () => reject(request.error ?? new Error('Không thể đọc Display Working State.'));
      tx.onerror = () => reject(tx.error ?? new Error('Display Working State read failed.'));
    });
  } finally {
    db.close();
  }
}

export async function saveDisplayWorkingState(state: DisplayWorkingState): Promise<void> {
  const db = await openDatabase();
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(WORKING_STORE, 'readwrite');
      tx.objectStore(WORKING_STORE).put(state);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error ?? new Error('Không thể lưu Display Working State.'));
      tx.onabort = () => reject(tx.error ?? new Error('Display Working State transaction aborted.'));
    });
  } finally {
    db.close();
  }
}

export async function clearDisplayWorkingState(userId: string): Promise<void> {
  const db = await openDatabase();
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(WORKING_STORE, 'readwrite');
      tx.objectStore(WORKING_STORE).delete(userId);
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
