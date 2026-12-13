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
import {
  classifySeasonalProcessorError,
  getSeasonalProcessorStatus,
  saveSeasonalProcessorStatus,
  type SeasonalProcessorStatusUpdate,
} from './seasonalProcessorDiagnostics';

/**
 * Seasonal owns normalization and row-level reconciliation. This runs once per
 * authenticated app session, independently of which Seasonal page is mounted.
 */
export function startSeasonalCatalogSync(): () => void {
  let consecutiveFailures: number | null = null;

  const ensureFailureCount = async () => {
    if (consecutiveFailures !== null) return;
    const previous = await getSeasonalProcessorStatus().catch(() => undefined);
    consecutiveFailures = previous?.consecutiveFailures ?? 0;
  };

  const saveStatusSafely = async (status: SeasonalProcessorStatusUpdate) => {
    try {
      await saveSeasonalProcessorStatus(status);
    } catch (error) {
      // Diagnostics are best-effort and must never block the source-derived cache commit.
      console.warn('[Seasonal catalog] Could not persist local processor diagnostics.', error);
    }
  };

  return startSharedDatasetConsumer({
    label: 'Seasonal catalog',
    datasetIds: [SEASONAL_CATALOG_DATASET_ID],
    reconcile: async (datasets) => {
      await ensureFailureCount();
      const source = datasets.find((record) => record.datasetId === SEASONAL_CATALOG_DATASET_ID);
      const attemptedAt = new Date().toISOString();

      if (!source) {
        const lastKnownGood = await getSeasonalCatalogSnapshot().catch(() => undefined);
        await saveStatusSafely({
          state: lastKnownGood ? 'stale' : 'waiting',
          processorVersion: SEASONAL_CATALOG_PROCESSOR_VERSION,
          lastAttemptAt: attemptedAt,
          consecutiveFailures: consecutiveFailures ?? 0,
          sourceReleaseId: lastKnownGood?.meta.releaseId,
          snapshotDate: lastKnownGood?.meta.snapshotDate,
          sourceCommitId: lastKnownGood?.meta.sourceCommitId,
          rowCount: lastKnownGood?.meta.rowCount,
          lastError: null,
        });
        return;
      }

      const sourceCommitId = source.commitId ?? source.cachedAt;
      await saveStatusSafely({
        state: 'processing',
        processorVersion: SEASONAL_CATALOG_PROCESSOR_VERSION,
        lastAttemptAt: attemptedAt,
        consecutiveFailures: consecutiveFailures ?? 0,
        sourceReleaseId: source.releaseId,
        snapshotDate: source.snapshotDate,
        sourceCommitId,
      });

      try {
        let current: SeasonalCatalogSnapshot | undefined;
        try {
          current = await getSeasonalCatalogSnapshot();
        } catch (error) {
          console.warn('[Seasonal catalog] Existing derived cache failed integrity validation; rebuilding from the committed source.', error);
          current = undefined;
        }

        const isCurrent = current?.meta.releaseId === source.releaseId &&
          current.meta.snapshotDate === source.snapshotDate &&
          current.meta.sourceCachedAt === source.cachedAt &&
          current.meta.sourceCommitId === sourceCommitId &&
          current.meta.sourceSchemaVersion === source.schemaVersion &&
          current.meta.processorVersion === SEASONAL_CATALOG_PROCESSOR_VERSION;

        let meta = current?.meta;
        let addedRows = 0;
        let updatedRows = 0;
        let removedRows = 0;
        let unchangedRows = current?.meta.rowCount ?? 0;

        if (!isCurrent) {
          const products = parseSeasonalCatalogRows(source.data);
          const result = await commitSeasonalCatalogCache({ source, products });
          meta = result.meta;
          addedRows = meta.addedRows;
          updatedRows = meta.updatedRows;
          removedRows = meta.removedRows;
          unchangedRows = meta.unchangedRows;
        }

        if (!meta) throw new Error('Seasonal Derived Cache chưa có metadata sau reconciliation.');

        consecutiveFailures = 0;
        await saveStatusSafely({
          state: 'ready',
          processorVersion: SEASONAL_CATALOG_PROCESSOR_VERSION,
          lastAttemptAt: attemptedAt,
          lastSuccessAt: new Date().toISOString(),
          consecutiveFailures: 0,
          sourceReleaseId: source.releaseId,
          snapshotDate: source.snapshotDate,
          sourceCommitId,
          rowCount: meta.rowCount,
          addedRows,
          updatedRows,
          removedRows,
          unchangedRows,
          lastError: null,
        });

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
      } catch (error) {
        consecutiveFailures = (consecutiveFailures ?? 0) + 1;
        const lastKnownGood = await getSeasonalCatalogSnapshot().catch(() => undefined);
        await saveStatusSafely({
          state: lastKnownGood ? 'degraded' : 'error',
          processorVersion: SEASONAL_CATALOG_PROCESSOR_VERSION,
          lastAttemptAt: attemptedAt,
          consecutiveFailures,
          sourceReleaseId: source.releaseId,
          snapshotDate: source.snapshotDate,
          sourceCommitId,
          rowCount: lastKnownGood?.meta.rowCount,
          lastError: classifySeasonalProcessorError(error),
        });
        throw error;
      }
    },
  });
}
