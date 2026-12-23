import type { CachedSnapshotDataset } from '../../../shared/contracts/moduleSnapshot';

export const SEASONAL_CATALOG_DATASET_ID = 'ton-gia' as const;
export const SEASONAL_CATALOG_SCHEMA_VERSION = 1;
export const SEASONAL_CATALOG_PROCESSOR_VERSION = 1;
export const SEASONAL_DERIVED_CACHE_UPDATED_EVENT = 'retailos:seasonal-derived-cache-updated';

const DATABASE_NAME = 'retailos-seasonal-derived-cache';
const DATABASE_VERSION = 1;
const META_STORE = 'dataset-meta';
const ROW_STORE = 'product-rows';

const EXPECTED_TON_GIA_HEADERS = [
  'NGUỒN', 'GOLDCODE', 'TÊN SẢN PHẨM', 'BARCODE', 'TỒN',
  'GIÁ BÁN', 'NGÀY CẬP NHẬT', 'THÔNG TIN', 'ẢNH BARCODE', 'BANNER', 'GIÁ BÁN HIỂN THỊ',
] as const;

export type SeasonalProductIdentityMode = 'goldcode' | 'goldcode-barcode';

export type SeasonalProductRow = {
  datasetId: typeof SEASONAL_CATALOG_DATASET_ID;
  rowId: string;
  sourceRowNumber: number;
  /** All 11 source cells, unchanged in order and value type, for future Seasonal consumers. */
  sourceColumns: unknown[];
  source: string;
  goldcode: string;
  name: string;
  barcode: string;
  stockRaw: string;
  stock: number | null;
  imageUrl: string | null;
  displayPriceRaw: string;
  identityMode: SeasonalProductIdentityMode;
  identityAmbiguous: boolean;
  fingerprint: string;
};

export type SeasonalCatalogMeta = {
  datasetId: typeof SEASONAL_CATALOG_DATASET_ID;
  schemaVersion: number;
  processorVersion: number;
  releaseId: string;
  snapshotDate: string;
  publishedAt?: string;
  sourceCachedAt: string;
  sourceCommitId: string;
  sourceSchemaVersion?: string;
  processedAt: string;
  rowCount: number;
  rowSetFingerprint: string;
  addedRows: number;
  updatedRows: number;
  removedRows: number;
  unchangedRows: number;
};

export type SeasonalCatalogSnapshot = {
  meta: SeasonalCatalogMeta;
  products: SeasonalProductRow[];
};

export type SeasonalCatalogCommitResult = {
  committed: boolean;
  meta: SeasonalCatalogMeta;
};

function toText(value: unknown): string {
  if (value === null || value === undefined) return '';
  return String(value).trim();
}

export function parseSeasonalStock(value: unknown): number | null {
  if (typeof value === 'number') return Number.isSafeInteger(value) ? value : null;
  const text = toText(value);
  if (!text || !/^-?(?:\d+|\d{1,3}(?:[.,]\d{3})+)$/.test(text)) return null;
  const parsed = Number(text.replace(/[.,]/g, ''));
  return Number.isSafeInteger(parsed) ? parsed : null;
}

function rowFingerprint(row: Omit<SeasonalProductRow, 'fingerprint'>): string {
  return JSON.stringify([
    row.sourceRowNumber, row.sourceColumns, row.rowId,
    row.source, row.goldcode, row.name, row.barcode,
    row.stockRaw, row.stock, row.imageUrl, row.displayPriceRaw,
    row.identityMode, row.identityAmbiguous,
  ]);
}

function computeRowSetFingerprint(rows: readonly SeasonalProductRow[]): string {
  return JSON.stringify([...rows]
    .sort((a, b) => a.sourceRowNumber - b.sourceRowNumber)
    .map((row) => [row.rowId, row.fingerprint]));
}

/** Normalize source columns once for all Seasonal consumers; preserve every non-empty row. */
export function parseSeasonalCatalogRows(data: unknown): SeasonalProductRow[] {
  if (!Array.isArray(data) || data.length < 1 || !Array.isArray(data[0])) {
    throw new Error('Dataset TỒN GIÁ không có cấu trúc bảng hợp lệ.');
  }
  const header = data[0].map(toText);
  if (header.length !== EXPECTED_TON_GIA_HEADERS.length ||
      EXPECTED_TON_GIA_HEADERS.some((value, index) => header[index] !== value)) {
    throw new Error('Cấu trúc cột TỒN GIÁ không khớp hợp đồng Seasonal.');
  }

  const rows: Array<Omit<SeasonalProductRow, 'rowId' | 'identityMode' | 'identityAmbiguous' | 'fingerprint'>> = [];
  data.slice(1).forEach((rawRow, index) => {
    if (!Array.isArray(rawRow) || rawRow.length !== EXPECTED_TON_GIA_HEADERS.length) {
      throw new Error('Dòng dữ liệu TỒN GIÁ thứ ' + (index + 2) + ' không đủ 11 cột.');
    }
    if (rawRow.every((value) => toText(value) === '')) return;
    const goldcode = toText(rawRow[1]);
    const name = toText(rawRow[2]);
    const barcode = toText(rawRow[3]);
    if (!goldcode || !name) {
      throw new Error('Dòng dữ liệu TỒN GIÁ thứ ' + (index + 2) + ' thiếu GOLDCODE hoặc TÊN SẢN PHẨM.');
    }
    const image = toText(rawRow[8]);
    rows.push({
      datasetId: SEASONAL_CATALOG_DATASET_ID,
      sourceRowNumber: index + 2,
      sourceColumns: rawRow.slice(),
      source: toText(rawRow[0]),
      goldcode,
      name,
      barcode,
      stockRaw: toText(rawRow[4]),
      stock: parseSeasonalStock(rawRow[4]),
      imageUrl: /^https?:\/\//i.test(image) ? image : null,
      displayPriceRaw: toText(rawRow[10]),
    });
  });

  const goldcodeCounts = new Map<string, number>();
  const pairCounts = new Map<string, number>();
  for (const row of rows) {
    goldcodeCounts.set(row.goldcode, (goldcodeCounts.get(row.goldcode) ?? 0) + 1);
    const pair = JSON.stringify([row.goldcode, row.barcode]);
    pairCounts.set(pair, (pairCounts.get(pair) ?? 0) + 1);
  }

  return rows.map((row) => {
    const groupCount = goldcodeCounts.get(row.goldcode) ?? 0;
    const pairCount = pairCounts.get(JSON.stringify([row.goldcode, row.barcode])) ?? 0;
    const identityMode: SeasonalProductIdentityMode = groupCount === 1 ? 'goldcode' : 'goldcode-barcode';
    const identityAmbiguous = groupCount > 1 && (!row.barcode || pairCount > 1);
    const rowId = groupCount === 1
      ? 'gold:' + encodeURIComponent(row.goldcode)
      : identityAmbiguous
        ? 'ambiguous:' + encodeURIComponent(row.goldcode) + ':' + row.sourceRowNumber
        : 'gold-bar:' + encodeURIComponent(row.goldcode) + ':' + encodeURIComponent(row.barcode);
    const normalized = { ...row, rowId, identityMode, identityAmbiguous };
    return { ...normalized, fingerprint: rowFingerprint(normalized) };
  });
}

function openDatabase(): Promise<IDBDatabase> {
  if (typeof indexedDB === 'undefined') {
    return Promise.reject(new Error('Thiết bị không hỗ trợ IndexedDB cho Seasonal Derived Cache.'));
  }
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DATABASE_NAME, DATABASE_VERSION);
    request.onupgradeneeded = () => {
      const database = request.result;
      if (!database.objectStoreNames.contains(META_STORE)) {
        database.createObjectStore(META_STORE, { keyPath: 'datasetId' });
      }
      if (!database.objectStoreNames.contains(ROW_STORE)) {
        const rows = database.createObjectStore(ROW_STORE, { keyPath: ['datasetId', 'rowId'] });
        rows.createIndex('datasetId', 'datasetId', { unique: false });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('Không thể mở Seasonal Derived Cache.'));
    request.onblocked = () => reject(new Error('Seasonal Derived Cache đang được nâng cấp ở tab khác.'));
  });
}

function isValidProductRow(value: unknown): value is SeasonalProductRow {
  if (!value || typeof value !== 'object') return false;
  const row = value as Partial<SeasonalProductRow>;
  return row.datasetId === SEASONAL_CATALOG_DATASET_ID &&
    typeof row.rowId === 'string' && row.rowId.length > 0 &&
    Number.isSafeInteger(row.sourceRowNumber) && Number(row.sourceRowNumber) >= 2 &&
    Array.isArray(row.sourceColumns) && row.sourceColumns.length === EXPECTED_TON_GIA_HEADERS.length &&
    typeof row.source === 'string' &&
    typeof row.goldcode === 'string' && row.goldcode.length > 0 &&
    typeof row.name === 'string' && row.name.length > 0 &&
    typeof row.barcode === 'string' &&
    typeof row.stockRaw === 'string' &&
    (row.stock === null || (typeof row.stock === 'number' && Number.isSafeInteger(row.stock))) &&
    (row.imageUrl === null || (typeof row.imageUrl === 'string' && /^https?:\/\//i.test(row.imageUrl))) &&
    typeof row.displayPriceRaw === 'string' &&
    (row.identityMode === 'goldcode' || row.identityMode === 'goldcode-barcode') &&
    typeof row.identityAmbiguous === 'boolean' &&
    typeof row.fingerprint === 'string' &&
    row.fingerprint === rowFingerprint({
      datasetId: row.datasetId as typeof SEASONAL_CATALOG_DATASET_ID,
      rowId: row.rowId,
      sourceRowNumber: Number(row.sourceRowNumber),
      sourceColumns: row.sourceColumns,
      source: row.source,
      goldcode: row.goldcode,
      name: row.name,
      barcode: row.barcode,
      stockRaw: row.stockRaw,
      stock: row.stock,
      imageUrl: row.imageUrl,
      displayPriceRaw: row.displayPriceRaw,
      identityMode: row.identityMode,
      identityAmbiguous: row.identityAmbiguous,
    });
}

function isValidMeta(value: unknown): value is SeasonalCatalogMeta {
  if (!value || typeof value !== 'object') return false;
  const meta = value as Partial<SeasonalCatalogMeta>;
  return meta.datasetId === SEASONAL_CATALOG_DATASET_ID &&
    meta.schemaVersion === SEASONAL_CATALOG_SCHEMA_VERSION &&
    Number.isSafeInteger(meta.processorVersion) && Number(meta.processorVersion) >= 1 &&
    typeof meta.releaseId === 'string' && meta.releaseId.length > 0 &&
    typeof meta.snapshotDate === 'string' && meta.snapshotDate.length > 0 &&
    (meta.publishedAt === undefined || typeof meta.publishedAt === 'string') &&
    typeof meta.sourceCachedAt === 'string' &&
    typeof meta.sourceCommitId === 'string' &&
    (meta.sourceSchemaVersion === undefined || typeof meta.sourceSchemaVersion === 'string') &&
    typeof meta.processedAt === 'string' &&
    Number.isSafeInteger(meta.rowCount) && Number(meta.rowCount) >= 0 &&
    typeof meta.rowSetFingerprint === 'string' && meta.rowSetFingerprint.length > 0 &&
    Number.isSafeInteger(meta.addedRows) && Number(meta.addedRows) >= 0 &&
    Number.isSafeInteger(meta.updatedRows) && Number(meta.updatedRows) >= 0 &&
    Number.isSafeInteger(meta.removedRows) && Number(meta.removedRows) >= 0 &&
    Number.isSafeInteger(meta.unchangedRows) && Number(meta.unchangedRows) >= 0;
}

function isOlderSource(current: SeasonalCatalogMeta, incoming: {
  releaseId: string; snapshotDate: string; publishedAt?: string;
}): boolean {
  if (current.snapshotDate !== incoming.snapshotDate) return current.snapshotDate > incoming.snapshotDate;
  if (current.releaseId === incoming.releaseId) return false;
  const currentTime = Date.parse(current.publishedAt ?? '');
  const incomingTime = Date.parse(incoming.publishedAt ?? '');
  if (Number.isFinite(currentTime) && Number.isFinite(incomingTime)) {
    return currentTime > incomingTime || (currentTime === incomingTime && current.releaseId > incoming.releaseId);
  }
  return Number.isFinite(currentTime) && !Number.isFinite(incomingTime);
}

/**
 * Atomically reconcile only added/changed/removed rows. The source Shared Cache remains
 * authoritative; this local Seasonal cache is a reusable normalized projection.
 */
export async function commitSeasonalCatalogCache(input: {
  source: CachedSnapshotDataset;
  products: readonly SeasonalProductRow[];
}): Promise<SeasonalCatalogCommitResult> {
  const source = input.source;
  if (source.datasetId !== SEASONAL_CATALOG_DATASET_ID ||
      !source.releaseId.trim() || !source.snapshotDate.trim() ||
      !Array.isArray(input.products) || !input.products.every(isValidProductRow)) {
    throw new Error('Seasonal catalog input không hợp lệ; cache cũ được giữ nguyên.');
  }

  const nextIdentity = {
    releaseId: source.releaseId,
    snapshotDate: source.snapshotDate,
    publishedAt: source.publishedAt,
    sourceCachedAt: source.cachedAt,
    sourceCommitId: source.commitId ?? source.cachedAt,
    sourceSchemaVersion: source.schemaVersion,
  };
  const database = await openDatabase();
  return new Promise<SeasonalCatalogCommitResult>((resolve, reject) => {
    const transaction = database.transaction([META_STORE, ROW_STORE], 'readwrite');
    const metaStore = transaction.objectStore(META_STORE);
    const rowStore = transaction.objectStore(ROW_STORE);
    let result: SeasonalCatalogCommitResult | null = null;
    let settled = false;
    const fail = (error: unknown) => {
      if (settled) return;
      settled = true;
      try { transaction.abort(); } catch {}
      reject(error);
    };
    transaction.onerror = () => fail(transaction.error ?? new Error('Seasonal cache transaction failed.'));
    transaction.onabort = () => fail(transaction.error ?? new Error('Seasonal cache transaction aborted.'));
    transaction.oncomplete = () => {
      database.close();
      if (settled) return;
      settled = true;
      if (!result) reject(new Error('Seasonal cache commit completed without verified read-back.'));
      else resolve(result);
    };

    const currentMetaRequest = metaStore.get(SEASONAL_CATALOG_DATASET_ID);
    const currentRowsRequest = rowStore.index('datasetId').getAll(SEASONAL_CATALOG_DATASET_ID);
    let currentMeta: unknown;
    let currentRows: unknown;
    let loaded = 0;
    const apply = () => {
      if (++loaded !== 2) return;
      const meta = isValidMeta(currentMeta) ? currentMeta : null;
      const rawExistingRows = Array.isArray(currentRows) ? currentRows : [];
      const existingRows = rawExistingRows.filter(isValidProductRow);
      const hasInvalidRows = existingRows.length !== rawExistingRows.length;
      if (meta && isOlderSource(meta, nextIdentity)) {
        fail(new Error('Seasonal source cũ hơn cache hiện tại; giữ nguyên dữ liệu mới nhất.'));
        return;
      }

      const sameIdentity = meta &&
        meta.releaseId === nextIdentity.releaseId &&
        meta.snapshotDate === nextIdentity.snapshotDate &&
        meta.sourceCachedAt === nextIdentity.sourceCachedAt &&
        meta.sourceCommitId === nextIdentity.sourceCommitId &&
        meta.sourceSchemaVersion === nextIdentity.sourceSchemaVersion &&
        meta.processorVersion === SEASONAL_CATALOG_PROCESSOR_VERSION;
      if (sameIdentity && !hasInvalidRows && existingRows.length === meta.rowCount &&
          computeRowSetFingerprint(existingRows) === meta.rowSetFingerprint) {
        result = { committed: false, meta };
        return;
      }

      if (hasInvalidRows) rowStore.clear();
      const oldById = new Map((hasInvalidRows ? [] : existingRows).map((row) => [row.rowId, row]));
      const nextById = new Map(input.products.map((row) => [row.rowId, row]));
      let addedRows = 0;
      let updatedRows = 0;
      let unchangedRows = 0;

      for (const oldRow of existingRows) {
        if (!nextById.has(oldRow.rowId)) rowStore.delete([SEASONAL_CATALOG_DATASET_ID, oldRow.rowId]);
      }
      for (const row of input.products) {
        const oldRow = oldById.get(row.rowId);
        if (!oldRow) {
          addedRows += 1;
          rowStore.put(row);
        } else if (oldRow.fingerprint !== row.fingerprint) {
          updatedRows += 1;
          rowStore.put(row);
        } else {
          unchangedRows += 1;
        }
      }
      const removedRows = hasInvalidRows ? 0 : Math.max(0, existingRows.length - [...oldById.keys()].filter((key) => nextById.has(key)).length);
      const nextMeta: SeasonalCatalogMeta = {
        datasetId: SEASONAL_CATALOG_DATASET_ID,
        schemaVersion: SEASONAL_CATALOG_SCHEMA_VERSION,
        processorVersion: SEASONAL_CATALOG_PROCESSOR_VERSION,
        ...nextIdentity,
        processedAt: new Date().toISOString(),
        rowCount: input.products.length,
        rowSetFingerprint: computeRowSetFingerprint(input.products),
        addedRows,
        updatedRows,
        removedRows,
        unchangedRows,
      };
      metaStore.put(nextMeta);

      const readMeta = metaStore.get(SEASONAL_CATALOG_DATASET_ID);
      const readRows = rowStore.index('datasetId').getAll(SEASONAL_CATALOG_DATASET_ID);
      readMeta.onerror = () => fail(readMeta.error ?? new Error('Không thể xác minh Seasonal metadata.'));
      readRows.onerror = () => fail(readRows.error ?? new Error('Không thể xác minh Seasonal rows.'));
      let metaVerified = false;
      let rowsVerified = false;
      const verify = () => {
        if (!metaVerified || !rowsVerified || settled) return;
        if (!isValidMeta(readMeta.result) || readMeta.result.sourceCommitId !== nextMeta.sourceCommitId ||
            readMeta.result.processorVersion !== nextMeta.processorVersion ||
            readMeta.result.rowSetFingerprint !== nextMeta.rowSetFingerprint ||
            !Array.isArray(readRows.result) || readRows.result.length !== nextMeta.rowCount ||
            !readRows.result.every(isValidProductRow) ||
            computeRowSetFingerprint(readRows.result) !== nextMeta.rowSetFingerprint) {
          fail(new Error('Seasonal cache read-back không khớp; transaction đã bị hủy.'));
          return;
        }
        result = { committed: true, meta: nextMeta };
      };
      readMeta.onsuccess = () => { metaVerified = true; verify(); };
      readRows.onsuccess = () => { rowsVerified = true; verify(); };
    };
    currentMetaRequest.onerror = () => fail(currentMetaRequest.error ?? new Error('Không thể đọc Seasonal metadata hiện tại.'));
    currentRowsRequest.onerror = () => fail(currentRowsRequest.error ?? new Error('Không thể đọc Seasonal rows hiện tại.'));
    currentMetaRequest.onsuccess = () => { currentMeta = currentMetaRequest.result; apply(); };
    currentRowsRequest.onsuccess = () => { currentRows = currentRowsRequest.result; apply(); };
  }).finally(() => {
    if (database.objectStoreNames.length > 0) database.close();
  });
}

/** Lightweight metadata/count read for Home status; it never materializes the product rows. */
export async function getSeasonalCatalogMeta(): Promise<SeasonalCatalogMeta | undefined> {
  const database = await openDatabase();
  return new Promise((resolve, reject) => {
    const transaction = database.transaction([META_STORE, ROW_STORE], 'readonly');
    const metaRequest = transaction.objectStore(META_STORE).get(SEASONAL_CATALOG_DATASET_ID);
    const rowCountRequest = transaction.objectStore(ROW_STORE).count();
    let meta: SeasonalCatalogMeta | undefined;
    let storedRowCount: number | undefined;

    metaRequest.onsuccess = () => {
      meta = isValidMeta(metaRequest.result) ? metaRequest.result : undefined;
    };
    metaRequest.onerror = () => reject(metaRequest.error ?? new Error('Seasonal Derived Cache metadata read failed.'));
    rowCountRequest.onsuccess = () => { storedRowCount = rowCountRequest.result; };
    rowCountRequest.onerror = () => reject(rowCountRequest.error ?? new Error('Seasonal Derived Cache row count read failed.'));
    transaction.oncomplete = () => {
      database.close();
      resolve(meta && storedRowCount === meta.rowCount ? meta : undefined);
    };
    transaction.onerror = () => {
      database.close();
      reject(transaction.error ?? new Error('Seasonal Derived Cache metadata transaction failed.'));
    };
    transaction.onabort = () => {
      database.close();
      reject(transaction.error ?? new Error('Seasonal Derived Cache metadata transaction aborted.'));
    };
  });
}

/** Read one authoritative row for action-time validation without loading the full catalog. */
export async function getSeasonalCatalogProduct(rowId: string): Promise<SeasonalProductRow | undefined> {
  const database = await openDatabase();
  try {
    return await new Promise((resolve, reject) => {
      const transaction = database.transaction([META_STORE, ROW_STORE], 'readonly');
      const metaRequest = transaction.objectStore(META_STORE).get(SEASONAL_CATALOG_DATASET_ID);
      const rowRequest = transaction.objectStore(ROW_STORE).get([SEASONAL_CATALOG_DATASET_ID, rowId]);
      let meta: unknown;
      let row: unknown;
      let loaded = 0;
      const finish = () => {
        if (++loaded !== 2) return;
        if (!isValidMeta(meta) || !isValidProductRow(row)) {
          resolve(undefined);
          return;
        }
        resolve(row);
      };
      metaRequest.onsuccess = () => { meta = metaRequest.result; finish(); };
      rowRequest.onsuccess = () => { row = rowRequest.result; finish(); };
      metaRequest.onerror = () => reject(metaRequest.error ?? new Error('Không thể đọc Seasonal metadata.'));
      rowRequest.onerror = () => reject(rowRequest.error ?? new Error('Không thể đọc Seasonal product row.'));
      transaction.onerror = () => reject(transaction.error ?? new Error('Seasonal row lookup failed.'));
      transaction.onabort = () => reject(transaction.error ?? new Error('Seasonal row lookup aborted.'));
    });
  } finally {
    database.close();
  }
}

export async function getSeasonalCatalogSnapshot(): Promise<SeasonalCatalogSnapshot | undefined> {
  const database = await openDatabase();
  try {
    return await new Promise<SeasonalCatalogSnapshot | undefined>((resolve, reject) => {
      const transaction = database.transaction([META_STORE, ROW_STORE], 'readonly');
      const metaRequest = transaction.objectStore(META_STORE).get(SEASONAL_CATALOG_DATASET_ID);
      const rowsRequest = transaction.objectStore(ROW_STORE).index('datasetId').getAll(SEASONAL_CATALOG_DATASET_ID);
      let meta: unknown;
      let rows: unknown;
      let loaded = 0;
      const finish = () => {
        if (++loaded !== 2) return;
        if (meta === undefined) {
          resolve(undefined);
          return;
        }
        if (!isValidMeta(meta) || !Array.isArray(rows) || rows.length !== meta.rowCount || !rows.every(isValidProductRow)) {
          reject(new Error('Seasonal Derived Cache không đầy đủ hoặc không tương thích; không trả catalog một phần.'));
          return;
        }
        const products = [...rows].sort((a, b) => a.sourceRowNumber - b.sourceRowNumber);
        if (computeRowSetFingerprint(products) !== meta.rowSetFingerprint) {
          reject(new Error('Seasonal Derived Cache fingerprint không khớp; không trả catalog đã bị thay đổi.'));
          return;
        }
        resolve({ meta, products });
      };
      metaRequest.onerror = () => reject(metaRequest.error ?? new Error('Không thể đọc Seasonal metadata.'));
      rowsRequest.onerror = () => reject(rowsRequest.error ?? new Error('Không thể đọc Seasonal rows.'));
      metaRequest.onsuccess = () => { meta = metaRequest.result; finish(); };
      rowsRequest.onsuccess = () => { rows = rowsRequest.result; finish(); };
      transaction.onerror = () => reject(transaction.error ?? new Error('Seasonal cache read failed.'));
    });
  } finally {
    database.close();
  }
}
