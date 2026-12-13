import {
  getCachedSnapshotDatasets,
  SHARED_DATASETS_UPDATED_EVENT,
} from '../../data/moduleDataService';
import {
  commitHamperCatalogCache,
  getHamperCatalogCache,
  HAMPER_CATALOG_PROCESSOR_VERSION,
} from './hamperLocalStore';
import { parseTonGiaDataset } from './hamperPricing';

/** Local presentation invalidation emitted only after a valid catalog cache commit. */
export const HAMPER_CATALOG_CACHE_UPDATED_EVENT = 'retailos:hamper-catalog-cache-updated';

/**
 * Keeps Hamper's derived catalog synchronized independently of the Hamper screen.
 * Shared Cache remains the source of truth; this worker only rebuilds the feature cache.
 */
export function startHamperCatalogSync(): () => void {
  let stopped = false;
  let running = false;
  let rerunRequested = false;

  const refresh = async (): Promise<void> => {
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
          const [records, current] = await Promise.all([
            getCachedSnapshotDatasets(['ton-gia']),
            getHamperCatalogCache(),
          ]);
          if (stopped) return;
          const source = records.find((record) => record.datasetId === 'ton-gia');
          if (!source) continue;
          if (current?.releaseId === source.releaseId &&
              current.snapshotDate === source.snapshotDate &&
              current.processorVersion === HAMPER_CATALOG_PROCESSOR_VERSION) continue;

          const products = parseTonGiaDataset(source.data);
          if (stopped) return;
          await commitHamperCatalogCache({
            releaseId: source.releaseId,
            snapshotDate: source.snapshotDate,
            publishedAt: source.publishedAt,
            products,
          });
          if (!stopped) window.dispatchEvent(new Event(HAMPER_CATALOG_CACHE_UPDATED_EVENT));
        } catch (error) {
          if (!stopped) {
            console.warn('[Hamper] Background catalog refresh failed; last-known-good feature cache retained.', error);
          }
        }
      } while (rerunRequested && !stopped);
    } finally {
      running = false;
      if (rerunRequested && !stopped) void refresh();
    }
  };

  const handleSharedDataUpdate = (event: Event) => {
    const detail = (event as CustomEvent<{ updatedDatasetIds?: string[] }>).detail;
    if (detail?.updatedDatasetIds?.includes('ton-gia')) void refresh();
  };
  const handleVisibilityChange = () => {
    if (document.visibilityState === 'visible') void refresh();
  };
  const handleOnline = () => { void refresh(); };

  window.addEventListener(SHARED_DATASETS_UPDATED_EVENT, handleSharedDataUpdate);
  document.addEventListener('visibilitychange', handleVisibilityChange);
  window.addEventListener('online', handleOnline);
  void refresh();

  return () => {
    stopped = true;
    window.removeEventListener(SHARED_DATASETS_UPDATED_EVENT, handleSharedDataUpdate);
    document.removeEventListener('visibilitychange', handleVisibilityChange);
    window.removeEventListener('online', handleOnline);
  };
}
