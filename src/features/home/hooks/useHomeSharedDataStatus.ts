import { useEffect, useState } from 'react';
import {
  getCachedSnapshotDatasets,
  SHARED_DATASETS_UPDATED_EVENT,
  SNAPSHOT_DATASET_IDS,
} from '../../data/moduleDataService';
import {
  getSeasonalCatalogMeta,
  SEASONAL_DERIVED_CACHE_UPDATED_EVENT,
} from '../../seasonal/data/seasonalCatalogCache';
import {
  getSeasonalProcessorStatus,
  SEASONAL_PROCESSOR_STATUS_UPDATED_EVENT,
} from '../../seasonal/data/seasonalProcessorDiagnostics';
import {
  summarizeSeasonalCacheStatus,
  summarizeSharedSnapshotStatus,
  type HomeDataIndicator,
} from '../sharedSnapshotStatusRules';

const LOADING_SHARED_STATUS: HomeDataIndicator = {
  state: 'loading',
  label: 'Đang kiểm tra Shared Cache',
  detail: 'Đang đọc trạng thái các dataset đã commit trên thiết bị.',
};
const LOADING_SEASONAL_STATUS: HomeDataIndicator = {
  state: 'loading',
  label: 'Đang kiểm tra Seasonal',
  detail: 'Đang đọc trạng thái Seasonal Derived Cache.',
};

function getErrorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error ?? 'Unknown local cache error');
}

/** Reads local IndexedDB only; it reads Seasonal metadata, not all product rows, and never queries Cloudflare, Supabase or legacy module snapshots. */
export function useHomeSharedDataStatus() {
  const [sharedSnapshotStatus, setSharedSnapshotStatus] = useState<HomeDataIndicator>(LOADING_SHARED_STATUS);
  const [seasonalCacheStatus, setSeasonalCacheStatus] = useState<HomeDataIndicator>(LOADING_SEASONAL_STATUS);

  useEffect(() => {
    let isMounted = true;
    let latestRequestId = 0;

    const refresh = async () => {
      if (document.visibilityState === 'hidden') return;
      const requestId = ++latestRequestId;
      const [sourceResult, seasonalResult, processorResult] = await Promise.allSettled([
        getCachedSnapshotDatasets(SNAPSHOT_DATASET_IDS),
        getSeasonalCatalogMeta(),
        getSeasonalProcessorStatus(),
      ]);
      if (!isMounted || requestId !== latestRequestId) return;

      if (sourceResult.status === 'fulfilled') {
        setSharedSnapshotStatus(summarizeSharedSnapshotStatus(sourceResult.value, SNAPSHOT_DATASET_IDS));
      } else {
        setSharedSnapshotStatus({
          state: 'unavailable',
          label: 'Shared Cache không đọc được',
          detail: getErrorMessage(sourceResult.reason),
        });
      }

      const seasonalSnapshot = seasonalResult.status === 'fulfilled' ? seasonalResult.value : undefined;
      const processorStatus = processorResult.status === 'fulfilled' ? processorResult.value : undefined;
      const currentTonGiaSource = sourceResult.status === 'fulfilled'
        ? sourceResult.value.find((dataset) => dataset.datasetId === 'ton-gia')
        : undefined;
      const seasonalIndicator = summarizeSeasonalCacheStatus(
        seasonalSnapshot,
        processorStatus,
        seasonalResult.status === 'rejected',
        currentTonGiaSource,
      );
      if (processorResult.status === 'rejected') {
        seasonalIndicator.detail = [seasonalIndicator.detail, getErrorMessage(processorResult.reason)].filter(Boolean).join(' · ');
      }
      setSeasonalCacheStatus(seasonalIndicator);
    };

    const handleRefresh = () => { void refresh(); };
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') handleRefresh();
    };

    handleRefresh();
    window.addEventListener(SHARED_DATASETS_UPDATED_EVENT, handleRefresh);
    window.addEventListener(SEASONAL_DERIVED_CACHE_UPDATED_EVENT, handleRefresh);
    window.addEventListener(SEASONAL_PROCESSOR_STATUS_UPDATED_EVENT, handleRefresh);
    window.addEventListener('pageshow', handleRefresh);
    window.addEventListener('online', handleRefresh);
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      isMounted = false;
      latestRequestId += 1;
      window.removeEventListener(SHARED_DATASETS_UPDATED_EVENT, handleRefresh);
      window.removeEventListener(SEASONAL_DERIVED_CACHE_UPDATED_EVENT, handleRefresh);
      window.removeEventListener(SEASONAL_PROCESSOR_STATUS_UPDATED_EVENT, handleRefresh);
      window.removeEventListener('pageshow', handleRefresh);
      window.removeEventListener('online', handleRefresh);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, []);

  return { sharedSnapshotStatus, seasonalCacheStatus };
}
