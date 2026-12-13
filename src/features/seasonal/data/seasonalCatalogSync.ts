import { startSharedDatasetConsumer } from '../../data/sharedDatasetConsumer';
import type { SeasonalCatalogSnapshot } from './seasonalCatalogCache';
import {
  commitSeasonalCatalogCache,
  getSeasonalCatalogSnapshot,
  parseSeasonalCatalogRows,
  SEASONAL_CATALOG_DATASET_ID,
  SEASONAL_CATALOG_PROCESSOR_VERSION,
  SEASONAL_DERIVED_CACHE_UPDATED_EVENT,
} from './seasonalCatalogCache';

/**
 * Seasonal owns normalization and row-level reconciliation. This runs once per
 * authenticated app session, independently of which Seasonal page is mounted.
 */
export function startSeasonalCatalogSync(): () => void {
  return startSharedDatasetConsumer({
    label: 'Seasonal catalog',
    datasetIds: [SEASONAL_CATALOG_DATASET_ID],
    reconcile: async (datasets) => {
      const source = datasets.find((record) => record.datasetId === SEASONAL_CATALOG_DATASET_ID);
      if (!source) return;

      let current: SeasonalCatalogSnapshot | undefined;
      try {
        current = await getSeasonalCatalogSnapshot();
      } catch (error) {
        console.warn('[Seasonal catalog] Existing derived cache failed integrity validation; rebuilding from the committed source.', error);
        current = undefined;
      }
      const sourceCommitId = source.commitId ?? source.cachedAt;
      const isCurrent = current?.meta.releaseId === source.releaseId &&
        current.meta.snapshotDate === source.snapshotDate &&
        current.meta.sourceCachedAt === source.cachedAt &&
        current.meta.sourceCommitId === sourceCommitId &&
        current.meta.sourceSchemaVersion === source.schemaVersion &&
        current.meta.processorVersion === SEASONAL_CATALOG_PROCESSOR_VERSION;

      if (!isCurrent) {
        const products = parseSeasonalCatalogRows(source.data);
        await commitSeasonalCatalogCache({ source, products });
      }

      // Always invalidate local consumers, including when a sibling tab committed first.
      window.dispatchEvent(new CustomEvent(SEASONAL_DERIVED_CACHE_UPDATED_EVENT, {
        detail: {
          datasetId: SEASONAL_CATALOG_DATASET_ID,
          releaseId: source.releaseId,
          snapshotDate: source.snapshotDate,
          sourceCommitId,
          processorVersion: SEASONAL_CATALOG_PROCESSOR_VERSION,
        },
      }));
    },
  });
}
