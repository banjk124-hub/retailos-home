import {
  getCachedSnapshotDatasets,
  SHARED_DATASETS_UPDATED_EVENT,
} from './moduleDataService';
import type { CachedSnapshotDataset, SnapshotDatasetId } from '../../shared/contracts/moduleSnapshot';

export const SHARED_DATASET_RECONCILE_REQUEST_EVENT = 'retailos:shared-dataset-reconcile-request';

/** Request a lifecycle reconciliation for the named local datasets (no network access). */
export function requestSharedDatasetReconciliation(datasetIds: readonly SnapshotDatasetId[]): void {
  if (datasetIds.length === 0) return;
  window.dispatchEvent(new CustomEvent(SHARED_DATASET_RECONCILE_REQUEST_EVENT, {
    detail: { datasetIds: [...new Set(datasetIds)] },
  }));
}

type SharedDatasetConsumerOptions = {
  datasetIds: readonly SnapshotDatasetId[];
  reconcile: (datasets: readonly CachedSnapshotDataset[]) => Promise<void>;
  label: string;
  retryBaseMs?: number;
  retryMaxMs?: number;
};

/**
 * App/session-scoped lifecycle for a Feature that derives local state from Shared Cache.
 * Owns invalidation, startup/foreground/pageshow reconciliation, serialization and bounded retry only.
 * The Feature retains source identity, calculations, persistence, Working State and business rules.
 */
export function startSharedDatasetConsumer(options: SharedDatasetConsumerOptions): () => void {
  const datasetIds = [...new Set(options.datasetIds)];
  if (datasetIds.length === 0 || datasetIds.some((id) => !id.trim())) {
    throw new Error('A Shared Cache consumer must declare at least one valid dataset ID.');
  }

  const retryBaseMs = Math.max(250, options.retryBaseMs ?? 1_000);
  const retryMaxMs = Math.max(retryBaseMs, options.retryMaxMs ?? 30_000);
  let stopped = false;
  let running = false;
  let rerunRequested = false;
  let failureCount = 0;
  let retryTimer: number | null = null;

  const clearRetry = () => {
    if (retryTimer !== null) window.clearTimeout(retryTimer);
    retryTimer = null;
  };

  const scheduleRetry = () => {
    if (stopped || retryTimer !== null) return;
    const delay = Math.min(retryMaxMs, retryBaseMs * (2 ** Math.min(failureCount - 1, 8)));
    retryTimer = window.setTimeout(() => {
      retryTimer = null;
      void reconcile();
    }, delay);
  };

  const reconcile = async (): Promise<void> => {
    if (stopped) return;
    if (running) {
      rerunRequested = true;
      return;
    }

    running = true;
    try {
      do {
        rerunRequested = false;
        try {
          // Events are invalidation hints only. Always reread authoritative IndexedDB records.
          const datasets = await getCachedSnapshotDatasets(datasetIds);
          if (stopped) return;
          await options.reconcile(datasets);
          failureCount = 0;
          clearRetry();
        } catch (error) {
          failureCount += 1;
          console.warn(
            '[' + options.label + '] Shared Cache reconciliation failed; last-known-good feature-owned cache is retained.',
            error,
          );
          scheduleRetry();
        }
      } while (rerunRequested && !stopped);
    } finally {
      running = false;
      if (rerunRequested && !stopped) queueMicrotask(() => { void reconcile(); });
    }
  };

  const handleSharedDataUpdate = (event: Event) => {
    const detail = (event as CustomEvent<{ updatedDatasetIds?: string[] }>).detail;
    if (!detail?.updatedDatasetIds?.some((id) => datasetIds.includes(id))) return;
    clearRetry();
    void reconcile();
  };
  const handleReconcileRequest = (event: Event) => {
    const detail = (event as CustomEvent<{ datasetIds?: string[] }>).detail;
    if (!detail?.datasetIds?.some((id) => datasetIds.includes(id))) return;
    clearRetry();
    void reconcile();
  };
  const handleVisibilityChange = () => {
    if (document.visibilityState === 'visible') {
      clearRetry();
      void reconcile();
    }
  };
  const handleOnline = () => {
    clearRetry();
    void reconcile();
  };

  window.addEventListener(SHARED_DATASETS_UPDATED_EVENT, handleSharedDataUpdate);
  window.addEventListener(SHARED_DATASET_RECONCILE_REQUEST_EVENT, handleReconcileRequest);
  document.addEventListener('visibilitychange', handleVisibilityChange);
  window.addEventListener('online', handleOnline);
  window.addEventListener('pageshow', handleVisibilityChange);
  void reconcile();

  return () => {
    stopped = true;
    clearRetry();
    window.removeEventListener(SHARED_DATASETS_UPDATED_EVENT, handleSharedDataUpdate);
    window.removeEventListener(SHARED_DATASET_RECONCILE_REQUEST_EVENT, handleReconcileRequest);
    document.removeEventListener('visibilitychange', handleVisibilityChange);
    window.removeEventListener('online', handleOnline);
    window.removeEventListener('pageshow', handleVisibilityChange);
  };
}
