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
export function startHamperCatalogSync(): () => void {
  return startSharedDatasetConsumer({
    label: 'Hamper catalog',
    datasetIds: ['ton-gia'],
    reconcile: async (datasets) => {
      const source = datasets.find((record) => record.datasetId === 'ton-gia');
      if (!source) return;

      const current = await getHamperCatalogCache();
      if (current?.releaseId === source.releaseId &&
          current.snapshotDate === source.snapshotDate &&
          current.sourceCachedAt === source.cachedAt &&
          current.sourceSchemaVersion === source.schemaVersion &&
          current.processorVersion === HAMPER_CATALOG_PROCESSOR_VERSION) return;

      const products = parseTonGiaDataset(source.data);
      const committed = await commitHamperCatalogCache({
        releaseId: source.releaseId,
        snapshotDate: source.snapshotDate,
        publishedAt: source.publishedAt,
        sourceCachedAt: source.cachedAt,
        sourceSchemaVersion: source.schemaVersion,
        products,
      });
      if (committed) window.dispatchEvent(new Event(HAMPER_CATALOG_CACHE_UPDATED_EVENT));
    },
  });
}
