import type { CachedSnapshotDataset, SnapshotDatasetId } from '../../shared/contracts/moduleSnapshot';
import type { SeasonalCatalogMeta } from '../seasonal/data/seasonalCatalogCache';
import type { SeasonalProcessorStatus } from '../seasonal/data/seasonalProcessorDiagnostics';

export type SharedSnapshotIndicatorState = 'ready' | 'partial' | 'mixed' | 'empty' | 'unavailable' | 'loading';
export type SeasonalCacheIndicatorState = 'ready' | 'processing' | 'waiting' | 'stale' | 'degraded' | 'error' | 'loading';

export type HomeDataIndicator = {
  state: SharedSnapshotIndicatorState | SeasonalCacheIndicatorState;
  label: string;
  detail: string;
};

export function formatSnapshotDate(value: string | undefined): string {
  if (!value) return '';
  const iso = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (iso) return `${iso[3]}/${iso[2]}/${iso[1]}`;
  const compact = /^(\d{4})(\d{2})(\d{2})$/.exec(value);
  if (compact) return `${compact[3]}/${compact[2]}/${compact[1]}`;
  return value;
}

function formatLocalTimestamp(value: string | undefined): string {
  if (!value) return '';
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? value : parsed.toLocaleString('vi-VN');
}

export function summarizeSharedSnapshotStatus(
  datasets: readonly CachedSnapshotDataset[],
  expectedDatasetIds: readonly SnapshotDatasetId[],
): HomeDataIndicator {
  const expected = [...new Set(expectedDatasetIds)];
  const expectedSet = new Set<string>(expected);
  const byId = new Map<string, CachedSnapshotDataset>();
  for (const dataset of datasets) {
    if (expectedSet.has(dataset.datasetId)) byId.set(dataset.datasetId, dataset);
  }
  const present = [...byId.values()];
  const count = present.length;
  const releases = new Set(present.map((dataset) => dataset.releaseId));
  const dates = new Set(present.map((dataset) => dataset.snapshotDate));
  const commits = new Set(present.map((dataset) => dataset.commitId ?? dataset.cachedAt));
  const mixed = releases.size > 1 || dates.size > 1 || commits.size > 1;
  const state: SharedSnapshotIndicatorState = count === 0
    ? 'empty'
    : mixed
      ? 'mixed'
      : count < expected.length
        ? 'partial'
        : 'ready';

  const date = dates.size === 1 ? formatSnapshotDate(present[0]?.snapshotDate) : '';
  const label = state === 'ready'
    ? `Shared Cache ${count}/${expected.length}${date ? ` · ${date}` : ''}`
    : state === 'partial'
      ? `Shared Cache ${count}/${expected.length}`
      : state === 'mixed'
        ? `Shared Cache ${count}/${expected.length} · không đồng nhất`
        : `Shared Cache 0/${expected.length}`;
  const detail = state === 'mixed'
    ? `Các dataset đang có release, snapshot date hoặc commit khác nhau: ${present.map((item) => `${item.datasetId}=${item.releaseId}/${item.snapshotDate}/${item.commitId ?? item.cachedAt}`).join('; ')}`
    : `Đã commit ${count}/${expected.length} dataset: ${present.map((item) => item.datasetId).join(', ') || 'chưa có'}.${date ? ` Snapshot date: ${date}.` : ''}`;
  return { state, label, detail };
}

export function summarizeSeasonalCacheStatus(
  snapshot: SeasonalCatalogMeta | undefined,
  processor: SeasonalProcessorStatus | undefined,
  readFailed = false,
  currentSource?: CachedSnapshotDataset,
): HomeDataIndicator {
  const rowCount = processor?.rowCount ?? snapshot?.rowCount;
  const rowLabel = typeof rowCount === 'number' ? rowCount.toLocaleString('vi-VN') : undefined;
  let state: SeasonalCacheIndicatorState = processor?.state ?? (snapshot ? 'ready' : 'waiting');
  if (!snapshot && (readFailed || state === 'ready' || state === 'stale' || state === 'degraded')) {
    state = 'error';
  }
  if (snapshot && currentSource && state === 'ready') {
    const currentSourceCommitId = currentSource.commitId ?? currentSource.cachedAt;
    const sourceMatches = snapshot.releaseId === currentSource.releaseId &&
      snapshot.snapshotDate === currentSource.snapshotDate &&
      snapshot.sourceCommitId === currentSourceCommitId &&
      snapshot.sourceSchemaVersion === currentSource.schemaVersion;
    if (!sourceMatches) state = 'stale';
  }

  const label = state === 'ready'
    ? `Seasonal ${rowLabel ?? 0} dòng`
    : state === 'processing'
      ? 'Seasonal đang xử lý'
      : state === 'waiting'
        ? 'Seasonal chờ nguồn'
        : state === 'stale'
          ? `Seasonal cache cũ${rowLabel ? ` · ${rowLabel} dòng` : ''}`
          : state === 'degraded'
            ? 'Seasonal lỗi · giữ cache cũ'
            : state === 'error'
              ? snapshot ? 'Seasonal lỗi · cache cần kiểm tra' : 'Seasonal chưa tạo được cache'
              : 'Seasonal đang kiểm tra';

  const error = processor?.lastError
    ? `${processor.lastError.code}: ${processor.lastError.message}`
    : '';
  const detail = [
    processor?.sourceReleaseId ? `Release: ${processor.sourceReleaseId}` : '',
    processor?.sourceCommitId ? `Source commit: ${processor.sourceCommitId}` : '',
    processor?.snapshotDate ? `Snapshot date: ${formatSnapshotDate(processor.snapshotDate)}` : '',
    processor?.lastAttemptAt ? `Last attempt: ${formatLocalTimestamp(processor.lastAttemptAt)}` : '',
    processor?.lastSuccessAt ? `Last success: ${formatLocalTimestamp(processor.lastSuccessAt)}` : '',
    typeof rowCount === 'number' ? `Rows: ${rowCount.toLocaleString('vi-VN')}` : '',
    processor ? `Processor v${processor.processorVersion}; failures: ${processor.consecutiveFailures}` : '',
    error,
    !processor && snapshot ? `Processor v${snapshot.processorVersion}; cache meta fallback.` : '',
    readFailed ? 'Không đọc được toàn vẹn Seasonal cache.' : '',
  ].filter(Boolean).join(' · ');

  return { state, label, detail: detail || 'Chưa có Seasonal Derived Cache trên thiết bị.' };
}
