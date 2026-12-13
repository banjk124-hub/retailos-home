import {
  SEASONAL_CATALOG_DATASET_ID,
  SEASONAL_CATALOG_PROCESSOR_VERSION,
  SEASONAL_DERIVED_CACHE_UPDATED_EVENT,
  getSeasonalCatalogSnapshot,
} from '../data/seasonalCatalogCache';
import {
  commitHamperCatalogCache,
  getHamperCatalogCache,
  HAMPER_CATALOG_PROCESSOR_VERSION,
} from './hamperLocalStore';
import { hasSameHamperSnapshotIdentity, reconcileHamperSnapshot } from './hamperSnapshotDiff';

/** Local presentation invalidation emitted only after a valid Hamper projection commit. */
export const HAMPER_CATALOG_CACHE_UPDATED_EVENT = 'retailos:hamper-catalog-cache-updated';

/**
 * Hamper keeps its own price/search projection and Working State, but consumes
 * normalized rows from the app-scoped Seasonal cache rather than reparsing source data.
 */
export function startHamperCatalogSync(): () => void {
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
    const delay = Math.min(30_000, 1_000 * (2 ** Math.min(failureCount - 1, 5)));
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
          const seasonal = await getSeasonalCatalogSnapshot();
          if (stopped || !seasonal) return;
          const { meta } = seasonal;
          const current = await getHamperCatalogCache();
          const isCurrent = hasSameHamperSnapshotIdentity(current, meta, HAMPER_CATALOG_PROCESSOR_VERSION) &&
            meta.processorVersion === SEASONAL_CATALOG_PROCESSOR_VERSION;
          if (isCurrent) {
            failureCount = 0;
            clearRetry();
            // Another tab may have committed this identity; refresh the active workspace without re-projecting rows.
            window.dispatchEvent(new CustomEvent(HAMPER_CATALOG_CACHE_UPDATED_EVENT, {
              detail: {
                releaseId: meta.releaseId,
                snapshotDate: meta.snapshotDate,
                sourceCommitId: meta.sourceCommitId,
                unchanged: true,
              },
            }));
            continue;
          }

          const diff = reconcileHamperSnapshot(current?.products ?? [], seasonal.products, {
            forceReprocess: current?.processorVersion !== HAMPER_CATALOG_PROCESSOR_VERSION,
          });
          await commitHamperCatalogCache({
            releaseId: meta.releaseId,
            snapshotDate: meta.snapshotDate,
            publishedAt: meta.publishedAt,
            sourceCachedAt: meta.sourceCachedAt,
            sourceCommitId: meta.sourceCommitId,
            sourceSchemaVersion: meta.sourceSchemaVersion,
            sourceDatasetId: meta.datasetId,
            sourceDerivedSchemaVersion: meta.schemaVersion,
            sourceDerivedProcessorVersion: meta.processorVersion,
            diffSummary: diff.summary,
            products: diff.products,
          });

          failureCount = 0;
          clearRetry();
          window.dispatchEvent(new CustomEvent(HAMPER_CATALOG_CACHE_UPDATED_EVENT, {
            detail: {
              releaseId: meta.releaseId,
              snapshotDate: meta.snapshotDate,
              sourceCommitId: meta.sourceCommitId,
              diff: diff.summary,
            },
          }));
        } catch (error) {
          failureCount += 1;
          console.warn('[Hamper catalog] Seasonal projection failed; last-known-good Feature Cache is retained.', error);
          scheduleRetry();
        }
      } while (rerunRequested && !stopped);
    } finally {
      running = false;
      if (rerunRequested && !stopped) queueMicrotask(() => { void reconcile(); });
    }
  };

  const handleSeasonalUpdate = (event: Event) => {
    const detail = (event as CustomEvent<{ datasetId?: string }>).detail;
    if (detail?.datasetId !== SEASONAL_CATALOG_DATASET_ID) return;
    clearRetry();
    void reconcile();
  };
  const handleLifecycleRestore = () => {
    if (document.visibilityState === 'visible') {
      clearRetry();
      void reconcile();
    }
  };

  window.addEventListener(SEASONAL_DERIVED_CACHE_UPDATED_EVENT, handleSeasonalUpdate);
  document.addEventListener('visibilitychange', handleLifecycleRestore);
  window.addEventListener('pageshow', handleLifecycleRestore);
  void reconcile();

  return () => {
    stopped = true;
    clearRetry();
    window.removeEventListener(SEASONAL_DERIVED_CACHE_UPDATED_EVENT, handleSeasonalUpdate);
    document.removeEventListener('visibilitychange', handleLifecycleRestore);
    window.removeEventListener('pageshow', handleLifecycleRestore);
  };
}
