export const SEASONAL_PROCESSOR_STATUS_UPDATED_EVENT = 'retailos:seasonal-processor-status-updated';
export const SEASONAL_PROCESSOR_STATUS_DATASET_ID = 'ton-gia' as const;

export type SeasonalProcessorState =
  | 'waiting'
  | 'processing'
  | 'ready'
  | 'stale'
  | 'degraded'
  | 'error';

export type SeasonalProcessorErrorCode =
  | 'SOURCE_SCHEMA_MISMATCH'
  | 'SOURCE_ROW_INVALID'
  | 'STALE_SOURCE'
  | 'LOCAL_STORAGE'
  | 'PROCESSOR_ERROR';

export type SeasonalProcessorError = {
  code: SeasonalProcessorErrorCode;
  message: string;
};

export type SeasonalProcessorStatus = {
  datasetId: typeof SEASONAL_PROCESSOR_STATUS_DATASET_ID;
  state: SeasonalProcessorState;
  processorVersion: number;
  lastAttemptAt: string;
  lastSuccessAt?: string;
  sourceReleaseId?: string;
  snapshotDate?: string;
  sourceCommitId?: string;
  rowCount?: number;
  addedRows?: number;
  updatedRows?: number;
  removedRows?: number;
  unchangedRows?: number;
  consecutiveFailures: number;
  lastError?: SeasonalProcessorError | null;
  updatedAt: string;
};

export type SeasonalProcessorStatusUpdate = Omit<
  SeasonalProcessorStatus,
  'datasetId' | 'updatedAt'
>;

const DATABASE_NAME = 'retailos-seasonal-diagnostics';
const DATABASE_VERSION = 1;
const STATUS_STORE = 'processor-status';

const VALID_STATES = new Set<SeasonalProcessorState>([
  'waiting', 'processing', 'ready', 'stale', 'degraded', 'error',
]);

function isValidStatus(value: unknown): value is SeasonalProcessorStatus {
  if (!value || typeof value !== 'object') return false;
  const status = value as Partial<SeasonalProcessorStatus>;
  const optionalCounts = [status.rowCount, status.addedRows, status.updatedRows, status.removedRows, status.unchangedRows];
  const countsValid = optionalCounts.every((count) => count === undefined ||
    (Number.isSafeInteger(count) && Number(count) >= 0));
  const optionalStrings = [status.lastSuccessAt, status.sourceReleaseId, status.snapshotDate, status.sourceCommitId];
  const stringsValid = optionalStrings.every((value) => value === undefined || typeof value === 'string');
  const lastError = status.lastError;
  const errorValid = lastError === undefined || lastError === null ||
    (typeof lastError === 'object' && typeof lastError.code === 'string' && typeof lastError.message === 'string');
  return status.datasetId === SEASONAL_PROCESSOR_STATUS_DATASET_ID &&
    typeof status.state === 'string' && VALID_STATES.has(status.state as SeasonalProcessorState) &&
    Number.isSafeInteger(status.processorVersion) && Number(status.processorVersion) > 0 &&
    typeof status.lastAttemptAt === 'string' &&
    Number.isSafeInteger(status.consecutiveFailures) && Number(status.consecutiveFailures) >= 0 &&
    typeof status.updatedAt === 'string' && countsValid && stringsValid && errorValid;
}

function openDiagnosticsDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DATABASE_NAME, DATABASE_VERSION);
    request.onupgradeneeded = () => {
      const database = request.result;
      if (!database.objectStoreNames.contains(STATUS_STORE)) {
        database.createObjectStore(STATUS_STORE, { keyPath: 'datasetId' });
      }
    };
    request.onsuccess = () => {
      const database = request.result;
      database.onversionchange = () => database.close();
      resolve(database);
    };
    request.onerror = () => reject(request.error ?? new Error('Seasonal diagnostics database open failed.'));
    request.onblocked = () => reject(new Error('Seasonal diagnostics database upgrade is blocked by another tab.'));
  });
}

export async function getSeasonalProcessorStatus(): Promise<SeasonalProcessorStatus | undefined> {
  const database = await openDiagnosticsDatabase();
  return new Promise((resolve, reject) => {
    const transaction = database.transaction(STATUS_STORE, 'readonly');
    const request = transaction.objectStore(STATUS_STORE).get(SEASONAL_PROCESSOR_STATUS_DATASET_ID);
    request.onsuccess = () => resolve(isValidStatus(request.result) ? request.result : undefined);
    request.onerror = () => reject(request.error ?? new Error('Seasonal diagnostics read failed.'));
    transaction.onabort = () => reject(transaction.error ?? new Error('Seasonal diagnostics read transaction aborted.'));
    transaction.oncomplete = () => database.close();
    transaction.onerror = () => database.close();
  });
}

/** Persist local diagnostics separately so a processor failure never mutates the last-known-good catalog. */
export async function saveSeasonalProcessorStatus(
  update: SeasonalProcessorStatusUpdate,
): Promise<SeasonalProcessorStatus> {
  const database = await openDiagnosticsDatabase();
  return new Promise((resolve, reject) => {
    const transaction = database.transaction(STATUS_STORE, 'readwrite');
    const store = transaction.objectStore(STATUS_STORE);
    const currentRequest = store.get(SEASONAL_PROCESSOR_STATUS_DATASET_ID);
    let nextStatus: SeasonalProcessorStatus | undefined;
    let verified = false;

    currentRequest.onsuccess = () => {
      const current = isValidStatus(currentRequest.result) ? currentRequest.result : undefined;
      nextStatus = {
        ...current,
        ...update,
        datasetId: SEASONAL_PROCESSOR_STATUS_DATASET_ID,
        updatedAt: new Date().toISOString(),
      };
      const putRequest = store.put(nextStatus);
      putRequest.onerror = () => reject(putRequest.error ?? new Error('Seasonal diagnostics write failed.'));
      const readBackRequest = store.get(SEASONAL_PROCESSOR_STATUS_DATASET_ID);
      readBackRequest.onsuccess = () => {
        verified = isValidStatus(readBackRequest.result) &&
          readBackRequest.result.state === nextStatus?.state &&
          readBackRequest.result.lastAttemptAt === nextStatus?.lastAttemptAt &&
          readBackRequest.result.processorVersion === nextStatus?.processorVersion &&
          readBackRequest.result.consecutiveFailures === nextStatus?.consecutiveFailures &&
          readBackRequest.result.rowCount === nextStatus?.rowCount &&
          readBackRequest.result.sourceCommitId === nextStatus?.sourceCommitId &&
          readBackRequest.result.lastSuccessAt === nextStatus?.lastSuccessAt &&
          readBackRequest.result.sourceReleaseId === nextStatus?.sourceReleaseId &&
          readBackRequest.result.snapshotDate === nextStatus?.snapshotDate &&
          JSON.stringify(readBackRequest.result.lastError ?? null) === JSON.stringify(nextStatus?.lastError ?? null);
      };
      readBackRequest.onerror = () => reject(readBackRequest.error ?? new Error('Seasonal diagnostics read-back failed.'));
    };
    currentRequest.onerror = () => reject(currentRequest.error ?? new Error('Seasonal diagnostics read failed.'));
    transaction.oncomplete = () => {
      database.close();
      if (!nextStatus || !verified) {
        reject(new Error('Seasonal diagnostics read-back verification failed.'));
        return;
      }
      window.dispatchEvent(new CustomEvent(SEASONAL_PROCESSOR_STATUS_UPDATED_EVENT, {
        detail: {
          datasetId: SEASONAL_PROCESSOR_STATUS_DATASET_ID,
          state: nextStatus.state,
          updatedAt: nextStatus.updatedAt,
        },
      }));
      resolve(nextStatus);
    };
    transaction.onerror = () => {
      database.close();
      reject(transaction.error ?? new Error('Seasonal diagnostics transaction failed.'));
    };
    transaction.onabort = () => {
      database.close();
      reject(transaction.error ?? new Error('Seasonal diagnostics transaction aborted.'));
    };
  });
}

export function classifySeasonalProcessorError(error: unknown): SeasonalProcessorError {
  const rawMessage = error instanceof Error ? error.message : String(error ?? 'Unknown processor error');
  const message = rawMessage.replace(/\s+/g, ' ').trim().slice(0, 220) || 'Không xác định được lỗi xử lý.';
  const normalized = message.toLocaleLowerCase('vi-VN');
  let code: SeasonalProcessorErrorCode = 'PROCESSOR_ERROR';
  if (normalized.includes('cấu trúc cột')) code = 'SOURCE_SCHEMA_MISMATCH';
  else if (normalized.includes('dòng dữ liệu') || normalized.includes('goldcode') || normalized.includes('barcode')) code = 'SOURCE_ROW_INVALID';
  else if (normalized.includes('cũ hơn') || normalized.includes('older')) code = 'STALE_SOURCE';
  else if (normalized.includes('indexeddb') || normalized.includes('transaction') || normalized.includes('database')) code = 'LOCAL_STORAGE';
  return { code, message };
}
