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
export const MODULE_SNAPSHOTS_UPDATED_EVENT = 'retailos:module-snapshots-updated';

/** Source datasets share the existing IndexedDB cache without a module-specific copy. */
export const SNAPSHOT_DATASET_IDS = ['ton-gia', 'thay-doi-gia', 'thung-lo', 'date', 'in-gia'] as const satisfies readonly SnapshotDatasetId[];
const datasetCacheKey = (datasetId: SnapshotDatasetId): CachedSnapshotDataset['moduleId'] => ('dataset:' + datasetId) as CachedSnapshotDataset['moduleId'];


export type SnapshotTransferStatus = 'pending' | 'downloading' | 'downloaded' | 'verified' | 'committed' | 'failed';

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

/**
 * Commit any set of shared datasets atomically. Dataset IDs and payload shapes
 * are opaque to the cache; domain consumers own interpretation and calculations.
 * The existing IndexedDB database/store and key path are retained (no migration).
 */
export async function commitSharedSnapshotDatasets(
  releaseId: string,
  snapshotDate: string,
  datasets: ReadonlyArray<{ datasetId: SnapshotDatasetId; data: unknown; schemaVersion?: string }>,
): Promise<void> {
  if (!releaseId.trim() || !snapshotDate.trim()) throw new Error('Snapshot release identity is required.');
  if (datasets.length === 0) throw new Error('At least one shared dataset is required.');
  const ids = datasets.map((dataset) => dataset.datasetId);
  if (ids.some((id) => !id.trim()) || new Set(ids).size !== ids.length) {
    throw new Error('Shared dataset IDs must be non-empty and unique.');
  }

  const cachedAt = new Date().toISOString();
  const records: CachedSnapshotDataset[] = datasets.map((dataset) => ({
    moduleId: datasetCacheKey(dataset.datasetId),
    datasetId: dataset.datasetId,
    releaseId,
    snapshotDate,
    cachedAt,
    ...(dataset.schemaVersion ? { schemaVersion: dataset.schemaVersion } : {}),
    data: dataset.data,
  }));

  beginModuleDataOperation();
  try {
    await withTransaction<void>('readwrite', (store) => new Promise<void>((resolve, reject) => {
      let remaining = records.length;
      records.forEach((record) => {
        const request = store.put(record);
        request.onsuccess = () => {
          remaining -= 1;
          if (remaining === 0) resolve();
        };
        request.onerror = () => reject(request.error ?? new Error('Shared snapshot cache commit failed.'));
      });
    }));
    window.dispatchEvent(new CustomEvent(MODULE_SNAPSHOTS_UPDATED_EVENT, {
      detail: { releaseId, updatedDatasetIds: ids },
    }));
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

/** Read all transfer journal metadata without materializing large active dataset payloads. */
export async function getAllSnapshotTransferRecords(): Promise<SnapshotTransferRecord[]> {
  return withTransaction('readonly', (store) => new Promise<SnapshotTransferRecord[]>((resolve, reject) => {
    const records: SnapshotTransferRecord[] = [];
    const cursorRequest = store.openKeyCursor();
    cursorRequest.onsuccess = () => {
      const cursor = cursorRequest.result;
      if (!cursor) {
        resolve(records.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)));
        return;
      }
      const key = String(cursor.key);
      if (key.startsWith('transfer:')) {
        const getRequest = store.get(cursor.key);
        getRequest.onsuccess = () => {
          const record = getRequest.result as SnapshotTransferRecord | undefined;
          if (record?.recordType === 'snapshot-transfer') records.push(record);
          cursor.continue();
        };
        getRequest.onerror = () => reject(getRequest.error ?? new Error('Snapshot transfer journal scan failed.'));
      } else {
        cursor.continue();
      }
    };
    cursorRequest.onerror = () => reject(cursorRequest.error ?? new Error('Snapshot transfer journal scan failed.'));
  }));
}

/**
 * Reset only the shared Snapshot Data Platform cache.
 * Removes the five active dataset records and their per-release transfer journals,
 * while preserving legacy module snapshots and Feature-owned cache records.
 */
export async function clearSharedSnapshotCache(): Promise<void> {
  const activeKeys = new Set<string>(SNAPSHOT_DATASET_IDS.map((datasetId) => datasetCacheKey(datasetId)));
  beginModuleDataOperation();
  try {
    // Read keys first, then enqueue all deletes synchronously in the same
    // transaction. This avoids cursor mutation/continuation races in browsers.
    await withTransaction<void>('readwrite', (store) => new Promise<void>((resolve, reject) => {
      const request = store.getAllKeys();
      request.onsuccess = () => {
        try {
          for (const rawKey of request.result) {
            const key = String(rawKey);
            const isActiveDataset = activeKeys.has(key);
            const isSnapshotTransfer = key.startsWith('transfer:') &&
              SNAPSHOT_DATASET_IDS.some((datasetId) => key.endsWith(':' + datasetId));
            if (isActiveDataset || isSnapshotTransfer) store.delete(rawKey);
          }
          resolve();
        } catch (error) {
          reject(error);
        }
      };
      request.onerror = () => reject(request.error ?? new Error('Could not enumerate shared snapshot cache keys.'));
    }));
    window.dispatchEvent(new CustomEvent(MODULE_SNAPSHOTS_UPDATED_EVENT, {
      detail: { reset: true, clearedDatasetIds: [...SNAPSHOT_DATASET_IDS] },
    }));
    window.dispatchEvent(new CustomEvent('retailos:snapshot-cache-reset'));
  } finally {
    endModuleDataOperation();
  }
}

export type SnapshotDp02IntegrityReport = {
  runId: string;
  startedAt: string;
  finishedAt: string;
  checks: Array<{ name: string; passed: boolean; detail: string }>;
  passed: boolean;
};

/**
 * DEV diagnostics self-test. All records use a run-scoped qa: namespace in the
 * existing IndexedDB store; active dataset keys and transfer journals are never
 * read, overwritten, or deleted by this suite.
 */
export async function runSnapshotDp02IntegritySuite(): Promise<SnapshotDp02IntegrityReport> {
  const runId = (typeof crypto !== 'undefined' && 'randomUUID' in crypto)
    ? crypto.randomUUID()
    : Date.now().toString(36) + '-' + Math.random().toString(36).slice(2);
  const startedAt = new Date().toISOString();
  const prefix = 'qa:' + runId + ':';
  const datasetKeys = SNAPSHOT_DATASET_IDS.map((id) => prefix + 'dataset:' + id);
  const journalKeys = SNAPSHOT_DATASET_IDS.map((id) => prefix + 'transfer:release-test:' + id);
  const sentinelKey = 'feature:dp02-qa-preservation-probe:' + runId;
  const checks: SnapshotDp02IntegrityReport['checks'] = [];
  const check = (name: string, passed: boolean, detail: string) => checks.push({ name, passed, detail });

  try {
    await withTransaction<void>('readwrite', (store) => new Promise<void>((resolve, reject) => {
      try {
        store.put({ moduleId: sentinelKey, marker: 'must-survive' });
        SNAPSHOT_DATASET_IDS.forEach((datasetId, index) => {
          store.put({ moduleId: datasetKeys[index], datasetId, releaseId: 'qa-release-a', data: [[ 'HEADER' ], ['A-' + datasetId]] });
          store.put({ moduleId: journalKeys[index], recordType: 'snapshot-transfer', datasetId, releaseId: 'qa-release-a', status: 'verified', bytes: new ArrayBuffer(8) });
        });
        resolve();
      } catch (error) { reject(error); }
    }));
    check('QA fixture seeded', true, '5 dataset records + 5 transfer checkpoints created in isolated qa: namespace.');

    const seeded = await withTransaction<Array<{ moduleId: string; releaseId: string }>>('readonly', (store) =>
      Promise.all(datasetKeys.map((key) => new Promise<{ moduleId: string; releaseId: string } | undefined>((resolve, reject) => {
        const request = store.get(key);
        request.onsuccess = () => resolve(request.result as { moduleId: string; releaseId: string } | undefined);
        request.onerror = () => reject(request.error);
      })))).then((records) => records.filter((record): record is { moduleId: string; releaseId: string } => Boolean(record)));
    check('IndexedDB read-back', seeded.length === 5 && seeded.every((row) => row.releaseId === 'qa-release-a'),
      'Expected 5 isolated records from one release; read ' + seeded.length + '.');

    let abortObserved = false;
    try {
      await withTransaction<void>('readwrite', (store) => new Promise<void>((resolve, reject) => {
        try {
          store.put({ moduleId: datasetKeys[0], datasetId: SNAPSHOT_DATASET_IDS[0], releaseId: 'qa-release-b', data: [['MUTATED']] });
          const duplicate = store.add({ moduleId: datasetKeys[0], releaseId: 'qa-duplicate' });
          duplicate.onsuccess = () => resolve();
          duplicate.onerror = () => reject(duplicate.error ?? new Error('Expected duplicate-key failure.'));
        } catch (error) { reject(error); }
      }));
    } catch { abortObserved = true; }
    const afterAbort = await withTransaction<{ releaseId?: string } | undefined>('readonly', (store) =>
      new Promise((resolve, reject) => {
        const request = store.get(datasetKeys[0]);
        request.onsuccess = () => resolve(request.result as { releaseId?: string } | undefined);
        request.onerror = () => reject(request.error);
      }));
    check('Atomic rollback', abortObserved && afterAbort?.releaseId === 'qa-release-a',
      'Forced duplicate-key failure observed=' + abortObserved + '; original active QA record preserved=' + (afterAbort?.releaseId === 'qa-release-a') + '.');

    await withTransaction<void>('readwrite', (store) => new Promise<void>((resolve, reject) => {
      const request = store.getAllKeys();
      request.onsuccess = () => {
        try {
          request.result.filter((key) => String(key).startsWith(prefix)).forEach((key) => store.delete(key));
          resolve();
        } catch (error) { reject(error); }
      };
      request.onerror = () => reject(request.error);
    }));
    const remaining = await withTransaction<IDBValidKey[]>('readonly', (store) =>
      new Promise((resolve, reject) => {
        const request = store.getAllKeys();
        request.onsuccess = () => resolve(request.result.filter((key) => String(key).startsWith(prefix)));
        request.onerror = () => reject(request.error);
      }));
    const sentinel = await withTransaction<{ marker?: string } | undefined>('readonly', (store) =>
      new Promise((resolve, reject) => {
        const request = store.get(sentinelKey);
        request.onsuccess = () => resolve(request.result as { marker?: string } | undefined);
        request.onerror = () => reject(request.error);
      }));
    check('Scoped QA cleanup', remaining.length === 0, 'Remaining records in this run namespace: ' + remaining.length + '.');
    check('Unrelated cache preserved', sentinel?.marker === 'must-survive',
      'Feature-owned sentinel preserved=' + (sentinel?.marker === 'must-survive') + '.');
    await withTransaction<void>('readwrite', (store) => new Promise<void>((resolve, reject) => {
      const request = store.delete(sentinelKey);
      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error);
    }));
  } catch (error) {
    check('Suite execution', false, error instanceof Error ? error.message : String(error));
    // Best-effort cleanup is strictly limited to this run's unique namespace.
    try {
      await withTransaction<void>('readwrite', (store) => new Promise<void>((resolve, reject) => {
        const request = store.getAllKeys();
        request.onsuccess = () => {
          try {
            request.result.filter((key) => String(key).startsWith(prefix)).forEach((key) => store.delete(key));
            resolve();
          } catch (cause) { reject(cause); }
        };
        request.onerror = () => reject(request.error);
      }));
    } catch { /* Preserve the original diagnostic failure. */ }
  }
  return { runId, startedAt, finishedAt: new Date().toISOString(), checks, passed: checks.length > 0 && checks.every((item) => item.passed) };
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
        !(['pending', 'downloading', 'downloaded', 'verified', 'committed', 'failed'] as const).includes(record.status) ||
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

/** Mark a successfully published dataset checkpoint and release its temporary compressed bytes. */
export async function markSnapshotTransfersCommitted(
  releaseId: string,
  datasetIds: readonly SnapshotDatasetId[],
): Promise<void> {
  const records = await getSnapshotTransferRecords(releaseId, datasetIds);
  if (records.length === 0) return;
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
): Promise<void> {
  const entries = SNAPSHOT_DATASET_IDS.map((datasetId) => {
    const data = datasets[datasetId];
    if (!Array.isArray(data) || data.length < 1) {
      throw new Error('Snapshot release is missing dataset: ' + datasetId);
    }
    return { datasetId, data };
  });
  await commitSharedSnapshotDatasets(releaseId, snapshotDate, entries);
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
