import { startSharedDatasetConsumer } from '../../data/sharedDatasetConsumer';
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
export function startHamperCatalogSync(options: { reconcileIntervalMs?: number } = {}): () => void {
  return startSharedDatasetConsumer({
    reconcileIntervalMs: options.reconcileIntervalMs ?? 60_000,
    label: 'Hamper catalog',
    datasetIds: ['ton-gia'],
    reconcile: async (datasets) => {
      const source = datasets.find((record) => record.datasetId === 'ton-gia');
      if (!source) return;

      const current = await getHamperCatalogCache();
      if (current?.releaseId === source.releaseId &&
          current.snapshotDate === source.snapshotDate &&
          current.sourceCachedAt === source.cachedAt &&
          current.sourceCommitId === (source.commitId ?? source.cachedAt) &&
          current.sourceSchemaVersion === source.schemaVersion &&
          current.processorVersion === HAMPER_CATALOG_PROCESSOR_VERSION) {
        // Another tab may already have committed this source identity. The local
        // workspace still needs an invalidation so it rereads the shared Feature Cache.
        window.dispatchEvent(new Event(HAMPER_CATALOG_CACHE_UPDATED_EVENT));
        return;
      }

      const products = parseTonGiaDataset(source.data);
      await commitHamperCatalogCache({
        releaseId: source.releaseId,
        snapshotDate: source.snapshotDate,
        publishedAt: source.publishedAt,
        sourceCachedAt: source.cachedAt,
        sourceCommitId: source.commitId ?? source.cachedAt,
        sourceSchemaVersion: source.schemaVersion,
        products,
      });
      // Notify this tab even when a sibling tab won the IndexedDB write race.
      window.dispatchEvent(new Event(HAMPER_CATALOG_CACHE_UPDATED_EVENT));
    },
  });
}
