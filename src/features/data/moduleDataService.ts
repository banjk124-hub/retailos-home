import { notifyPwaUpdateSafetyChanged, registerPwaUpdateBlocker } from '../../shared/pwa/updateSafety';

import type { CachedModuleSnapshot, CachedSnapshotDataset, SnapshotDatasetId, SnapshotModuleId } from '../../shared/contracts/moduleSnapshot';

export const MODULE_DATA_IDS = [
  'inventory',
  'price',
  'orders',
  'sales',
  'products',
  'delivery',
  'product-dates',
  'stocktake',
] as const satisfies readonly SnapshotModuleId[];

export type ModuleDataId = typeof MODULE_DATA_IDS[number];
export type { CachedModuleSnapshot } from '../../shared/contracts/moduleSnapshot';
/** Legacy Apps Script module-snapshot event. Do not use for Shared Cache releases. */
export const MODULE_SNAPSHOTS_UPDATED_EVENT = 'retailos:module-snapshots-updated';
/** Generic Shared Cache notification emitted only after a verified dataset commit. */
export const SHARED_DATASETS_UPDATED_EVENT = 'retailos:shared-datasets-updated';

/** Source datasets share the existing IndexedDB cache without a module-specific copy. */
export const SNAPSHOT_DATASET_IDS = ['ton-gia', 'thay-doi-gia', 'thung-lo', 'date', 'in-gia'] as const satisfies readonly SnapshotDatasetId[];
const datasetCacheKey = (datasetId: SnapshotDatasetId): CachedSnapshotDataset['moduleId'] => ('dataset:' + datasetId) as CachedSnapshotDataset['moduleId'];

function createSharedCacheCommitId(): string {
  // getRandomValues has broader WebKit support than crypto.randomUUID.
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = Array.from(bytes, (value) => value.toString(16).padStart(2, '0'));
  return hex.slice(0, 4).join('') + '-' + hex.slice(4, 6).join('') + '-' +
    hex.slice(6, 8).join('') + '-' + hex.slice(8, 10).join('') + '-' + hex.slice(10).join('');
}


export type SnapshotTransferStatus = 'pending' | 'downloading' | 'downloaded' | 'verified' | 'committed' | 'failed' | 'superseded';

/**
 * Durable per-release/per-dataset transfer journal record.
 * Compressed bytes are staged in the existing IndexedDB store; active dataset records remain untouched.
 */
export type SnapshotTransferRecord = {
  moduleId: `transfer:${string}:${string}`;
  recordType: 'snapshot-transfer';
  releaseId: string;
  datasetId: SnapshotDatasetId;
  snapshotDate: string;
  expectedSha256: string;
  expectedRows: number;
  expectedColumns: number;
  status: SnapshotTransferStatus;
  attempts: number;
  updatedAt: string;
  bytes?: ArrayBuffer;
  lastError?: string;
};

const transferCacheKey = (releaseId: string, datasetId: SnapshotDatasetId): SnapshotTransferRecord['moduleId'] =>
  (`transfer:${releaseId}:${datasetId}`) as SnapshotTransferRecord['moduleId'];

function isIncomingSnapshotOlder(
  current: CachedSnapshotDataset,
  releaseId: string,
  snapshotDate: string,
  publishedAt?: string,
): boolean {
  if (current.releaseId === releaseId) return false;
  if (current.snapshotDate !== snapshotDate) return current.snapshotDate > snapshotDate;
  const currentPublishedAt = Date.parse(current.publishedAt ?? '');
  const incomingPublishedAt = Date.parse(publishedAt ?? '');
  if (Number.isFinite(currentPublishedAt) && Number.isFinite(incomingPublishedAt)) {
    if (currentPublishedAt !== incomingPublishedAt) return currentPublishedAt > incomingPublishedAt;
    return current.releaseId > releaseId;
  }
  // A timestamped release supersedes legacy cache records that predate this metadata.
  return Number.isFinite(currentPublishedAt) && !Number.isFinite(incomingPublishedAt);
}

export type ModuleManifestEntry = {
  version: string;
  snapshotDate: string;
};

export type ModuleManifest = {
  snapshotDate: string;
  authorizedModules: ModuleDataId[];
  modules: Partial<Record<ModuleDataId, ModuleManifestEntry>>;
};

export type ModuleSyncResult = {
  authorizedModules: ModuleDataId[];
  updatedModules: ModuleDataId[];
  unchangedModules: ModuleDataId[];
  failedModules: Array<{ moduleId: ModuleDataId; message: string }>;
  snapshotDate: string;
};

type SyncOptions = {
  accessToken: string;
  signal?: AbortSignal;
};

type SnapshotResponse = Omit<CachedModuleSnapshot, 'cachedAt'>;

const DATABASE_NAME = 'retailos-module-data';
const DATABASE_VERSION = 1;
const SNAPSHOT_STORE = 'snapshots';
const MODULE_DATA_ENDPOINT = import.meta.env.VITE_APPS_SCRIPT_DATA_URL;
let activeModuleDataOperations = 0;

registerPwaUpdateBlocker('module-data-lifecycle', () => (
  activeModuleDataOperations > 0
    ? 'RetailOS đang đồng bộ hoặc ghi dữ liệu snapshot. Bản mới sẽ chờ xác nhận sau khi thao tác hoàn tất.'
    : null
));

function beginModuleDataOperation() {
  activeModuleDataOperations += 1;
  notifyPwaUpdateSafetyChanged();
}

function endModuleDataOperation() {
  activeModuleDataOperations = Math.max(0, activeModuleDataOperations - 1);
  notifyPwaUpdateSafetyChanged();
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isModuleDataId(value: unknown): value is ModuleDataId {
  return typeof value === 'string' && MODULE_DATA_IDS.includes(value as ModuleDataId);
}

function isValidDate(value: unknown): value is string {
  return typeof value === 'string' && value.length > 0 && Number.isFinite(Date.parse(value));
}

function parseManifest(value: unknown): ModuleManifest {
  if (!isRecord(value) || !isValidDate(value.snapshotDate) || !Array.isArray(value.authorizedModules) || !isRecord(value.modules)) {
    throw new Error('Apps Script returned an invalid module manifest.');
  }

  const authorizedModules = [...new Set(value.authorizedModules.filter(isModuleDataId))];
  if (authorizedModules.length !== value.authorizedModules.length) {
    throw new Error('Manifest contains an unknown or duplicate module ID.');
  }

  const modules: Partial<Record<ModuleDataId, ModuleManifestEntry>> = {};
  for (const moduleId of authorizedModules) {
    const entry = value.modules[moduleId];
    if (!isRecord(entry) || typeof entry.version !== 'string' || !entry.version || !isValidDate(entry.snapshotDate)) {
      throw new Error(`Manifest entry for "${moduleId}" is invalid.`);
    }
    modules[moduleId] = { version: entry.version, snapshotDate: entry.snapshotDate };
  }

  return { snapshotDate: value.snapshotDate, authorizedModules, modules };
}

function parseSnapshot(value: unknown, expectedModuleId: ModuleDataId, expectedVersion: string): SnapshotResponse {
  if (!isRecord(value) || value.moduleId !== expectedModuleId || value.version !== expectedVersion ||
      !isValidDate(value.snapshotDate) || !('data' in value)) {
    throw new Error(`Apps Script returned an invalid snapshot for "${expectedModuleId}".`);
  }
  return {
    moduleId: expectedModuleId,
    version: expectedVersion,
    snapshotDate: value.snapshotDate,
    data: value.data,
  };
}

function openDatabase(): Promise<IDBDatabase> {
  if (!('indexedDB' in window)) return Promise.reject(new Error('This browser does not support IndexedDB cache.'));

  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DATABASE_NAME, DATABASE_VERSION);
    request.onupgradeneeded = () => {
      if (!request.result.objectStoreNames.contains(SNAPSHOT_STORE)) {
        request.result.createObjectStore(SNAPSHOT_STORE, { keyPath: 'moduleId' });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('Could not open the module data cache.'));
    request.onblocked = () => reject(new Error('Module data cache upgrade is blocked by another open app tab.'));
  });
}

async function withTransaction<T>(
  mode: IDBTransactionMode,
  operation: (store: IDBObjectStore) => Promise<T>,
): Promise<T> {
  const database = await openDatabase();
  try {
    return await new Promise<T>((resolve, reject) => {
      const transaction = database.transaction(SNAPSHOT_STORE, mode);
      let operationResolved = false;
      let transactionCompleted = false;
      let result: T;
      let settled = false;
      const fail = (error: unknown) => {
        if (settled) return;
        settled = true;
        reject(error);
      };
      const completeIfReady = () => {
        if (settled || !operationResolved || !transactionCompleted) return;
        settled = true;
        resolve(result);
      };

      transaction.oncomplete = () => {
        transactionCompleted = true;
        completeIfReady();
      };
      transaction.onerror = () => fail(transaction.error ?? new Error('Module data cache transaction failed.'));
      transaction.onabort = () => fail(transaction.error ?? new Error('Module data cache transaction was aborted.'));

      let operationResult: Promise<T>;
      try {
        operationResult = operation(transaction.objectStore(SNAPSHOT_STORE));
      } catch (error) {
        fail(error);
        return;
      }
      operationResult.then((value) => {
        result = value;
        operationResolved = true;
        completeIfReady();
      }, fail);
    });
  } finally {
    database.close();
  }
}

async function withStore<T>(
  mode: IDBTransactionMode,
  operation: (store: IDBObjectStore) => IDBRequest<T>,
): Promise<T> {
  return withTransaction(mode, (store) => new Promise<T>((resolve, reject) => {
    const request = operation(store);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('Module data cache operation failed.'));
  }));
}
export function getCachedModuleSnapshot(moduleId: ModuleDataId): Promise<CachedModuleSnapshot | undefined> {
  return withStore<CachedModuleSnapshot | undefined>('readonly', (store) => store.get(moduleId));
}

/**
 * Reads only requested module records through one IndexedDB connection and
 * one readonly transaction, avoiding a database open for each Home notice source.
 */
export async function getCachedModuleSnapshots(
  moduleIds: readonly ModuleDataId[],
): Promise<CachedModuleSnapshot[]> {
  const uniqueModuleIds = [...new Set(moduleIds)];
  if (uniqueModuleIds.length === 0) return [];

  return withTransaction('readonly', (store) => Promise.all(uniqueModuleIds.map((moduleId) =>
    new Promise<CachedModuleSnapshot | undefined>((resolve, reject) => {
      const request = store.get(moduleId);
      request.onsuccess = () => resolve(request.result as CachedModuleSnapshot | undefined);
      request.onerror = () => reject(request.error ?? new Error('Module data cache operation failed.'));
    }),
  )).then((snapshots) => snapshots.filter((snapshot): snapshot is CachedModuleSnapshot => snapshot !== undefined)));
}

/** Read only the requested shared source datasets through one IndexedDB transaction. */
export async function getCachedSnapshotDatasets(
  datasetIds: readonly SnapshotDatasetId[],
): Promise<CachedSnapshotDataset[]> {
  const uniqueDatasetIds = [...new Set(datasetIds)];
  if (uniqueDatasetIds.length === 0) return [];

  return withTransaction('readonly', (store) => Promise.all(uniqueDatasetIds.map((datasetId) =>
    new Promise<CachedSnapshotDataset | undefined>((resolve, reject) => {
      const request = store.get(datasetCacheKey(datasetId));
      request.onsuccess = () => resolve(request.result as CachedSnapshotDataset | undefined);
      request.onerror = () => reject(request.error ?? new Error('Shared snapshot cache read failed.'));
    }),
  )).then((datasets) => datasets.filter((dataset): dataset is CachedSnapshotDataset => dataset !== undefined)));
}

/** Notify Shared Cache consumers after the caller has completed commit verification. */
type SharedDatasetUpdateDetail = {
  releaseId: string;
  snapshotDate: string;
  updatedDatasetIds: string[];
  committedAt: string;
};

const SHARED_DATASETS_CHANNEL_NAME = 'retailos:shared-datasets-v1';
let sharedDatasetChannel: BroadcastChannel | null = null;
let sharedDatasetBridgeUsers = 0;

/**
 * Bridges verified Shared Cache commits between active app tabs.
 * The message contains versions/IDs only; consumers always reread IndexedDB.
 */
export function startSharedDatasetEventBridge(): () => void {
  sharedDatasetBridgeUsers += 1;
  if (!sharedDatasetChannel && typeof BroadcastChannel !== 'undefined') {
    sharedDatasetChannel = new BroadcastChannel(SHARED_DATASETS_CHANNEL_NAME);
    sharedDatasetChannel.addEventListener('message', (event: MessageEvent<SharedDatasetUpdateDetail>) => {
      const detail = event.data;
      if (!detail || typeof detail.releaseId !== 'string' ||
          typeof detail.snapshotDate !== 'string' ||
          !Array.isArray(detail.updatedDatasetIds) ||
          !detail.updatedDatasetIds.every((id) => typeof id === 'string')) return;
      window.dispatchEvent(new CustomEvent(SHARED_DATASETS_UPDATED_EVENT, { detail }));
    });
  }

  let stopped = false;
  return () => {
    if (stopped) return;
    stopped = true;
    sharedDatasetBridgeUsers = Math.max(0, sharedDatasetBridgeUsers - 1);
    if (sharedDatasetBridgeUsers === 0 && sharedDatasetChannel) {
      sharedDatasetChannel.close();
      sharedDatasetChannel = null;
    }
  };
}

export function dispatchSnapshotDatasetsUpdated(
  releaseId: string,
  snapshotDate: string,
  datasetIds: readonly SnapshotDatasetId[],
): void {
  const detail: SharedDatasetUpdateDetail = {
    releaseId,
    snapshotDate,
    updatedDatasetIds: [...datasetIds],
    committedAt: new Date().toISOString(),
  };
  window.dispatchEvent(new CustomEvent(SHARED_DATASETS_UPDATED_EVENT, { detail }));
  sharedDatasetChannel?.postMessage(detail);
}

/**
 * Commit any set of shared datasets atomically. Dataset IDs and payload shapes
 * are opaque to the cache; domain consumers own interpretation and calculations.
 * The existing IndexedDB database/store and key path are retained (no migration).
 */
export async function commitSharedSnapshotDatasets(
  releaseId: string,
  snapshotDate: string,
  datasets: ReadonlyArray<{ datasetId: SnapshotDatasetId; data: unknown; schemaVersion?: string }>,
  options: {
    emitEvent?: boolean;
    signal?: AbortSignal;
    publishedAt?: string;
    verifyReadBack?: (records: readonly CachedSnapshotDataset[]) => void;
  } = {},
): Promise<void> {
  if (!releaseId.trim() || !snapshotDate.trim()) throw new Error('Snapshot release identity is required.');
  if (datasets.length === 0) throw new Error('At least one shared dataset is required.');
  const ids = datasets.map((dataset) => dataset.datasetId);
  if (ids.some((id) => !id.trim()) || new Set(ids).size !== ids.length) {
    throw new Error('Shared dataset IDs must be non-empty and unique.');
  }

  const cachedAt = new Date().toISOString();
  const commitId = createSharedCacheCommitId();
  const records: CachedSnapshotDataset[] = datasets.map((dataset) => ({
    moduleId: datasetCacheKey(dataset.datasetId),
    datasetId: dataset.datasetId,
    releaseId,
    snapshotDate,
    ...(options.publishedAt ? { publishedAt: options.publishedAt } : {}),
    cachedAt,
    commitId,
    ...(dataset.schemaVersion ? { schemaVersion: dataset.schemaVersion } : {}),
    data: dataset.data,
  }));

  beginModuleDataOperation();
  try {
    await withTransaction<void>('readwrite', (store) => new Promise<void>((resolve, reject) => {
      const transaction = store.transaction;
      let failed = false;
      const abortWithError = (error: unknown) => {
        if (failed) return;
        failed = true;
        try { transaction.abort(); } catch {}
        reject(error);
      };
      const abortForSignal = () => abortWithError(
        options.signal?.reason ?? new DOMException('Snapshot activation aborted.', 'AbortError'),
      );
      if (options.signal?.aborted) {
        abortForSignal();
        return;
      }
      options.signal?.addEventListener('abort', abortForSignal, { once: true });
      const cleanup = () => options.signal?.removeEventListener('abort', abortForSignal);
      transaction.addEventListener('complete', cleanup, { once: true });
      transaction.addEventListener('abort', cleanup, { once: true });

      const verifyWrittenRecords = () => {
        const readBack = new Map<string, CachedSnapshotDataset>();
        let remainingReads = records.length;
        for (const expected of records) {
          const request = store.get(expected.moduleId);
          request.onsuccess = () => {
            const actual = request.result as CachedSnapshotDataset | undefined;
            if (!actual ||
                actual.moduleId !== expected.moduleId ||
                actual.datasetId !== expected.datasetId ||
                actual.releaseId !== releaseId ||
                actual.snapshotDate !== snapshotDate ||
                actual.publishedAt !== expected.publishedAt ||
                actual.commitId !== commitId ||
                actual.schemaVersion !== expected.schemaVersion) {
              abortWithError(new Error('Shared snapshot transaction read-back identity verification failed.'));
              return;
            }
            readBack.set(actual.datasetId, actual);
            remainingReads -= 1;
            if (remainingReads !== 0 || failed) return;
            const orderedRecords = records.map((record) => readBack.get(record.datasetId));
            if (orderedRecords.some((record) => !record)) {
              abortWithError(new Error('Shared snapshot transaction read-back is incomplete.'));
              return;
            }
            try {
              options.verifyReadBack?.(orderedRecords as CachedSnapshotDataset[]);
              resolve();
            } catch (error) {
              abortWithError(error);
            }
          };
          request.onerror = () => abortWithError(
            request.error ?? new Error('Shared snapshot transaction read-back failed.'),
          );
        }
      };

      const writeRecords = () => {
        let remainingWrites = records.length;
        for (const record of records) {
          const request = store.put(record);
          request.onsuccess = () => {
            remainingWrites -= 1;
            if (remainingWrites === 0 && !failed) verifyWrittenRecords();
          };
          request.onerror = () => abortWithError(
            request.error ?? new Error('Shared snapshot cache commit failed.'),
          );
        }
      };

      // Read active versions and decide freshness in the same read-write transaction.
      // IndexedDB serializes overlapping read-write transactions on this store, so a
      // stale tab cannot overwrite a newer release committed by another tab.
      let remainingCurrentReads = records.length;
      for (const expected of records) {
        const request = store.get(expected.moduleId);
        request.onsuccess = () => {
          const current = request.result as CachedSnapshotDataset | undefined;
          if (current && isIncomingSnapshotOlder(current, releaseId, snapshotDate, options.publishedAt)) {
            const staleError = new Error('A newer Shared Cache release is already active; stale candidate was rejected.');
            staleError.name = 'SupersededSnapshotError';
            abortWithError(staleError);
            return;
          }
          remainingCurrentReads -= 1;
          if (remainingCurrentReads === 0 && !failed) writeRecords();
        };
        request.onerror = () => abortWithError(
          request.error ?? new Error('Shared snapshot active-version check failed.'),
        );
      }
    }));
    if (options.emitEvent !== false) {
      dispatchSnapshotDatasetsUpdated(releaseId, snapshotDate, ids);
    }
  } finally {
    endModuleDataOperation();
  }
}


/** Read durable transfer checkpoints for the requested datasets in one IndexedDB transaction. */
export async function getSnapshotTransferRecords(
  releaseId: string,
  datasetIds: readonly SnapshotDatasetId[],
): Promise<SnapshotTransferRecord[]> {
  if (!releaseId.trim()) throw new Error('Snapshot release identity is required.');
  const uniqueDatasetIds = [...new Set(datasetIds)];
  if (uniqueDatasetIds.length === 0) return [];
  return withTransaction('readonly', (store) => Promise.all(uniqueDatasetIds.map((datasetId) =>
    new Promise<SnapshotTransferRecord | undefined>((resolve, reject) => {
      const request = store.get(transferCacheKey(releaseId, datasetId));
      request.onsuccess = () => resolve(request.result as SnapshotTransferRecord | undefined);
      request.onerror = () => reject(request.error ?? new Error('Snapshot transfer journal read failed.'));
    }),
  )).then((records) => records.filter((record): record is SnapshotTransferRecord =>
    record !== undefined && record.recordType === 'snapshot-transfer' && record.releaseId === releaseId,
  )));
}

/** Persist one or more dataset checkpoints in a single IndexedDB transaction. */
export async function putSnapshotTransferRecords(records: readonly SnapshotTransferRecord[]): Promise<void> {
  if (records.length === 0) return;
  const normalized = records.map((record): SnapshotTransferRecord => {
    if (!record.releaseId.trim() || !record.datasetId.trim() || !record.snapshotDate.trim() ||
        !/^[a-f0-9]{64}$/.test(record.expectedSha256) ||
        !Number.isInteger(record.expectedRows) || record.expectedRows < 0 ||
        !Number.isInteger(record.expectedColumns) || record.expectedColumns < 1 ||
        !Number.isInteger(record.attempts) || record.attempts < 0 ||
        !(['pending', 'downloading', 'downloaded', 'verified', 'committed', 'failed', 'superseded'] as const).includes(record.status) ||
        (record.bytes !== undefined && !(record.bytes instanceof ArrayBuffer))) {
      throw new Error('Snapshot transfer journal record is invalid.');
    }
    return {
      ...record,
      moduleId: transferCacheKey(record.releaseId, record.datasetId),
      recordType: 'snapshot-transfer',
      updatedAt: new Date().toISOString(),
    };
  });
  if (new Set(normalized.map((record) => record.moduleId)).size !== normalized.length) {
    throw new Error('Snapshot transfer journal keys must be unique within a batch.');
  }
  beginModuleDataOperation();
  try {
    await withTransaction<void>('readwrite', (store) => Promise.all(normalized.map((record) =>
      new Promise<void>((resolve, reject) => {
        const request = store.put(record);
        request.onsuccess = () => resolve();
        request.onerror = () => reject(request.error ?? new Error('Snapshot transfer journal write failed.'));
      }),
    )).then(() => undefined));
  } finally {
    endModuleDataOperation();
  }
}

export async function putSnapshotTransferRecord(record: SnapshotTransferRecord): Promise<void> {
  await putSnapshotTransferRecords([record]);
}

const SNAPSHOT_TRANSFER_ACTIVE_LEASE_MS = 15 * 60 * 1000;

function isValidSnapshotDateKey(value: unknown): value is string {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(value + 'T00:00:00.000Z');
  return Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}

/** Retain two newest snapshot dates; never touch legacy module or active dataset records. */
async function pruneSnapshotTransferJournal(): Promise<void> {
  beginModuleDataOperation();
  try {
    await withTransaction<void>('readwrite', (store) => new Promise<void>((resolve, reject) => {
      const records: Array<{ key: IDBValidKey; value: SnapshotTransferRecord }> = [];
      const snapshotDates = new Set<string>();
      const request = store.openCursor();
      request.onsuccess = () => {
        const cursor = request.result;
        if (cursor) {
          const value = cursor.value as Partial<SnapshotTransferRecord> & { moduleId?: string };
          if (value.recordType === 'snapshot-transfer' &&
              typeof value.releaseId === 'string' && typeof value.datasetId === 'string') {
            records.push({ key: cursor.primaryKey, value: value as SnapshotTransferRecord });
            if (isValidSnapshotDateKey(value.snapshotDate)) snapshotDates.add(value.snapshotDate);
          } else if (typeof value.moduleId === 'string' && value.moduleId.startsWith('dataset:') &&
                     isValidSnapshotDateKey(value.snapshotDate)) {
            snapshotDates.add(value.snapshotDate);
          }
          cursor.continue();
          return;
        }

        const dates = [...snapshotDates].sort((left, right) => right.localeCompare(left));
        const retainedDates = new Set(dates.slice(0, 2));
        const now = Date.now();
        const obsolete = records.filter(({ value }) => {
          if (!isValidSnapshotDateKey(value.snapshotDate) || retainedDates.has(value.snapshotDate)) return false;
          const activeStatus = value.status === 'pending' || value.status === 'downloading' ||
            value.status === 'downloaded' || value.status === 'verified';
          if (!activeStatus) return true;
          const updatedAt = Date.parse(value.updatedAt);
          return Number.isFinite(updatedAt) && now - updatedAt >= SNAPSHOT_TRANSFER_ACTIVE_LEASE_MS;
        });
        if (obsolete.length === 0) { resolve(); return; }
        let remaining = obsolete.length;
        for (const entry of obsolete) {
          const deletion = store.delete(entry.key);
          deletion.onsuccess = () => { remaining -= 1; if (remaining === 0) resolve(); };
          deletion.onerror = () => reject(deletion.error ?? new Error('Obsolete snapshot transfer cleanup failed.'));
        }
      };
      request.onerror = () => reject(request.error ?? new Error('Snapshot transfer journal scan failed.'));
    }));
  } catch (error) {
    // Retention is maintenance, never part of the active release commit's success condition.
    console.warn('[RetailOS Snapshot Runtime] Transfer journal retention will retry later.', error);
  } finally {
    endModuleDataOperation();
  }
}

/** Mark a stale candidate as superseded and release its temporary compressed bytes. */
export async function markSnapshotTransfersSuperseded(
  releaseId: string,
  datasetIds: readonly SnapshotDatasetId[],
): Promise<void> {
  const records = await getSnapshotTransferRecords(releaseId, datasetIds);
  if (records.length === 0) {
    await pruneSnapshotTransferJournal();
    return;
  }
  beginModuleDataOperation();
  try {
    await withTransaction<void>('readwrite', (store) => new Promise<void>((resolve, reject) => {
      let remaining = records.length;
      records.forEach((record) => {
        const superseded: SnapshotTransferRecord = {
          ...record,
          status: 'superseded',
          updatedAt: new Date().toISOString(),
          lastError: 'A newer release is already active.',
        };
        delete superseded.bytes;
        const request = store.put(superseded);
        request.onsuccess = () => {
          remaining -= 1;
          if (remaining === 0) resolve();
        };
        request.onerror = () => reject(request.error ?? new Error('Snapshot transfer supersession cleanup failed.'));
      });
    }));
  } finally {
    endModuleDataOperation();
  }
  await pruneSnapshotTransferJournal();
}

export async function markSnapshotTransfersCommitted(
  releaseId: string,
  datasetIds: readonly SnapshotDatasetId[],
): Promise<void> {
  const records = await getSnapshotTransferRecords(releaseId, datasetIds);
  if (records.length === 0) {
    await pruneSnapshotTransferJournal();
    return;
  }
  beginModuleDataOperation();
  try {
    await withTransaction<void>('readwrite', (store) => new Promise<void>((resolve, reject) => {
      let remaining = records.length;
      records.forEach((record) => {
        const committed: SnapshotTransferRecord = {
          ...record,
          status: 'committed',
          updatedAt: new Date().toISOString(),
        };
        delete committed.bytes;
        delete committed.lastError;
        const request = store.put(committed);
        request.onsuccess = () => {
          remaining -= 1;
          if (remaining === 0) resolve();
        };
        request.onerror = () => reject(request.error ?? new Error('Snapshot transfer journal commit failed.'));
      });
    }));
  } finally {
    endModuleDataOperation();
  }
  await pruneSnapshotTransferJournal();
}

/** Convenience reader for one dataset; consumers should request only what they use. */
export async function getCachedSnapshotDataset(
  datasetId: SnapshotDatasetId,
): Promise<CachedSnapshotDataset | undefined> {
  const records = await getCachedSnapshotDatasets([datasetId]);
  return records[0];
}

/** Backward-compatible entry point for the first five-dataset release contract. */
export async function commitSnapshotDatasets(
  releaseId: string,
  snapshotDate: string,
  datasets: Record<string, unknown[][]>,
  options: {
    emitEvent?: boolean;
    signal?: AbortSignal;
    publishedAt?: string;
    verifyReadBack?: (records: readonly CachedSnapshotDataset[]) => void;
  } = {},
): Promise<void> {
  const entries = SNAPSHOT_DATASET_IDS.map((datasetId) => {
    const data = datasets[datasetId];
    if (!Array.isArray(data) || data.length < 1) {
      throw new Error('Snapshot release is missing dataset: ' + datasetId);
    }
    return { datasetId, data };
  });
  await commitSharedSnapshotDatasets(releaseId, snapshotDate, entries, options);
}

function putCachedSnapshot(snapshot: CachedModuleSnapshot): Promise<IDBValidKey> {
  return withStore<IDBValidKey>('readwrite', (store) => store.put(snapshot));
}

async function deleteModuleSnapshotsExcept(authorizedModules: ModuleDataId[]): Promise<void> {
  await withTransaction<void>('readwrite', (store) => new Promise<void>((resolve, reject) => {
    const request = store.openCursor();
    request.onsuccess = () => {
      const cursor = request.result;
      if (!cursor) {
        resolve();
        return;
      }
      const snapshot = cursor.value as { moduleId?: string };
      const moduleId = snapshot.moduleId as ModuleDataId | undefined;
      if (moduleId && MODULE_DATA_IDS.includes(moduleId) && !authorizedModules.includes(moduleId)) cursor.delete();
      cursor.continue();
    };
    request.onerror = () => reject(request.error ?? new Error('Could not reconcile module cache access.'));
  }));
}
export async function clearCachedModuleData(): Promise<void> {
  beginModuleDataOperation();
  try {
    await withTransaction<void>('readwrite', (store) => new Promise<void>((resolve, reject) => {
      const moduleIds = new Set<string>(MODULE_DATA_IDS);
      const request = store.openCursor();
      request.onsuccess = () => {
        const cursor = request.result;
        if (!cursor) {
          resolve();
          return;
        }
        const record = cursor.value as { moduleId?: string };
        if (record.moduleId && moduleIds.has(record.moduleId)) cursor.delete();
        cursor.continue();
      };
      request.onerror = () => reject(request.error ?? new Error('Could not clear authorized module snapshots.'));
    }));
  } finally {
    endModuleDataOperation();
  }
}

async function requestJson<T>(url: URL, accessToken: string, signal?: AbortSignal): Promise<T> {
  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(new DOMException('Request timed out.', 'TimeoutError')), 20_000);
  const forwardAbort = () => controller.abort(signal?.reason);
  signal?.addEventListener('abort', forwardAbort, { once: true });

  try {
    const response = await fetch(url, {
      method: 'GET',
      cache: 'no-store',
      headers: {
        Accept: 'application/json',
        Authorization: `Bearer ${accessToken}`,
      },
      signal: controller.signal,
    });
    if (!response.ok) throw new Error(`Module data API returned HTTP ${response.status}.`);
    return await response.json() as T;
  } finally {
    window.clearTimeout(timeout);
    signal?.removeEventListener('abort', forwardAbort);
  }
}

function makeEndpoint(action: 'manifest' | 'snapshot', moduleId?: ModuleDataId, version?: string): URL {
  if (!MODULE_DATA_ENDPOINT) {
    throw new Error('Set VITE_APPS_SCRIPT_DATA_URL to the deployed Apps Script data API URL.');
  }
  const endpoint = new URL(MODULE_DATA_ENDPOINT);
  endpoint.searchParams.set('action', action);
  if (moduleId) endpoint.searchParams.set('module', moduleId);
  if (version) endpoint.searchParams.set('version', version);
  return endpoint;
}

/**
 * Reads one authorized manifest, then downloads only missing/changed module
 * snapshots. A verified replacement is committed as one IndexedDB record,
 * leaving the previous snapshot intact if a download fails.
 */
export async function syncAuthorizedModuleData(options: SyncOptions): Promise<ModuleSyncResult> {
  if (!options.accessToken.trim()) throw new Error('A valid data access token is required to sync module snapshots.');
  beginModuleDataOperation();
  try {
  const rawManifest = await requestJson<unknown>(makeEndpoint('manifest'), options.accessToken, options.signal);
  const manifest = parseManifest(rawManifest);
  await deleteModuleSnapshotsExcept(manifest.authorizedModules);

  const updatedModules: ModuleDataId[] = [];
  const unchangedModules: ModuleDataId[] = [];
  const failedModules: ModuleSyncResult['failedModules'] = [];

  for (const moduleId of manifest.authorizedModules) {
    const manifestEntry = manifest.modules[moduleId];
    if (!manifestEntry) continue;

    try {
      const cached = await getCachedModuleSnapshot(moduleId);
      if (cached?.version === manifestEntry.version) {
        unchangedModules.push(moduleId);
        continue;
      }

      const rawSnapshot = await requestJson<unknown>(
        makeEndpoint('snapshot', moduleId, manifestEntry.version),
        options.accessToken,
        options.signal,
      );
      const snapshot = parseSnapshot(rawSnapshot, moduleId, manifestEntry.version);
      await putCachedSnapshot({ ...snapshot, cachedAt: new Date().toISOString() });
      updatedModules.push(moduleId);
    } catch (error) {
      if (options.signal?.aborted) throw error;
      failedModules.push({
        moduleId,
        message: error instanceof Error ? error.message : 'Unknown module snapshot error.',
      });
    }
  }

  const result = {
    authorizedModules: manifest.authorizedModules,
    updatedModules,
    unchangedModules,
    failedModules,
    snapshotDate: manifest.snapshotDate,
  };
  if (updatedModules.length > 0) window.dispatchEvent(new Event(MODULE_SNAPSHOTS_UPDATED_EVENT));
  return result;
  } finally {
    endModuleDataOperation();
  }
}
