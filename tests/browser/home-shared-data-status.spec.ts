import { expect, test } from '@playwright/test';

async function deleteDatabase(page: import('@playwright/test').Page, name: string) {
  await page.evaluate((databaseName) => new Promise<void>((resolve, reject) => {
    const request = indexedDB.deleteDatabase(databaseName);
    request.onsuccess = () => resolve();
    request.onerror = () => reject(request.error ?? new Error('Could not reset ' + databaseName));
    request.onblocked = () => reject(new Error('Database reset blocked: ' + databaseName));
  }), name);
}

test('HOME-DATA-01 reports Shared Cache commit identity and Seasonal processor health', async ({ page }) => {
  await page.goto('/');
  await deleteDatabase(page, 'retailos-module-data');
  await deleteDatabase(page, 'retailos-seasonal-derived-cache');
  await deleteDatabase(page, 'retailos-seasonal-diagnostics');

  const result = await page.evaluate(async () => {
    const service: any = await import('/src/features/data/moduleDataService.ts');
    const diagnostics: any = await import('/src/features/seasonal/data/seasonalProcessorDiagnostics.ts');
    const seasonalCache: any = await import('/src/features/seasonal/data/seasonalCatalogCache.ts');
    const rules: any = await import('/src/features/home/sharedSnapshotStatusRules.ts');

    const eventCounts = { shared: 0, derived: 0, processor: 0 };
    window.addEventListener(service.SHARED_DATASETS_UPDATED_EVENT, () => { eventCounts.shared += 1; });
    window.addEventListener(seasonalCache.SEASONAL_DERIVED_CACHE_UPDATED_EVENT, () => { eventCounts.derived += 1; });
    window.addEventListener(diagnostics.SEASONAL_PROCESSOR_STATUS_UPDATED_EVENT, () => { eventCounts.processor += 1; });

    const seasonalHeaders = ['NGUỒN', 'GOLDCODE', 'TÊN SẢN PHẨM', 'BARCODE', 'TỒN', 'GIÁ BÁN', 'NGÀY CẬP NHẬT', 'THÔNG TIN', 'ẢNH BARCODE', 'BANNER', 'GIÁ BÁN HIỂN THỊ'];
    const seasonalData = [
      seasonalHeaders,
      ['KHO', '000123', 'Sản phẩm kiểm thử', '0893123', 1, 10000, '2026-12-13', '', '', '', 'THƯỜNG: 10.000đ'],
    ];
    const ids = service.SNAPSHOT_DATASET_IDS as string[];
    const dataset = (datasetId: string) => ({
      datasetId,
      schemaVersion: 'status-fixture-v1',
      data: datasetId === 'ton-gia' ? seasonalData : [],
    });
    const getTonGiaSource = async () => (await service.getCachedSnapshotDatasets(['ton-gia']))[0];
    const summarizeSource = async () => rules.summarizeSharedSnapshotStatus(
      await service.getCachedSnapshotDatasets(service.SNAPSHOT_DATASET_IDS),
      service.SNAPSHOT_DATASET_IDS,
    );
    const commitSeasonal = async (source: any) => seasonalCache.commitSeasonalCatalogCache({
      source,
      products: seasonalCache.parseSeasonalCatalogRows(seasonalData),
    });
    const dispatchSeasonalDerivedUpdate = () => {
      // The catalog transaction is storage-only; the processor emits this event after its commit.
      window.dispatchEvent(new CustomEvent(seasonalCache.SEASONAL_DERIVED_CACHE_UPDATED_EVENT, {
        detail: { datasetId: 'ton-gia' },
      }));
    };
    const statusForSource = (source: any) => ({
      processorVersion: 1,
      lastAttemptAt: source.cachedAt,
      lastSuccessAt: source.cachedAt,
      sourceReleaseId: source.releaseId,
      snapshotDate: source.snapshotDate,
      sourceCommitId: source.commitId,
      rowCount: 1,
      consecutiveFailures: 0,
    });
    const summarizeSeasonal = async () => rules.summarizeSeasonalCacheStatus(
      await seasonalCache.getSeasonalCatalogMeta(),
      await diagnostics.getSeasonalProcessorStatus(),
      false,
      await getTonGiaSource(),
    );

    const empty = await summarizeSource();
    await service.commitSharedSnapshotDatasets('release-13', '2026-12-13', ids.slice(0, 2).map(dataset));
    const partial = await summarizeSource();
    await service.commitSharedSnapshotDatasets('release-13', '2026-12-13', ids.map(dataset));
    const ready = await summarizeSource();

    let tonGiaSource = await getTonGiaSource();
    await commitSeasonal(tonGiaSource);
    dispatchSeasonalDerivedUpdate();
    let baseStatus = statusForSource(tonGiaSource);
    await diagnostics.saveSeasonalProcessorStatus({ ...baseStatus, state: 'ready', lastError: null });
    const seasonalReady = await summarizeSeasonal();

    // Same release/date, new commit: source set is mixed and the old Seasonal projection is stale.
    await service.commitSharedSnapshotDatasets('release-13', '2026-12-13', ids.slice(0, 2).map(dataset));
    const mixed = await summarizeSource();
    const seasonalStale = await summarizeSeasonal();

    tonGiaSource = await getTonGiaSource();
    await commitSeasonal(tonGiaSource);
    dispatchSeasonalDerivedUpdate();
    baseStatus = statusForSource(tonGiaSource);
    await diagnostics.saveSeasonalProcessorStatus({ ...baseStatus, state: 'ready', lastError: null });
    const seasonalRecovered = await summarizeSeasonal();

    await diagnostics.saveSeasonalProcessorStatus({
      ...baseStatus,
      state: 'degraded',
      consecutiveFailures: 2,
      lastError: { code: 'SOURCE_ROW_INVALID', message: 'Dòng dữ liệu lỗi tại hàng 1203.' },
    });
    const seasonalDegraded = await summarizeSeasonal();

    return {
      empty: empty.label,
      partial: partial.label,
      ready: ready.label,
      mixed: mixed.label,
      seasonalReady: seasonalReady.label,
      seasonalStale: seasonalStale.label,
      seasonalRecovered: seasonalRecovered.label,
      seasonalDegraded: seasonalDegraded.label,
      degradedDetail: seasonalDegraded.detail,
      eventCounts,
    };
  });

  expect(result).toEqual({
    empty: 'Shared Cache 0/5',
    partial: 'Shared Cache 2/5',
    ready: 'Shared Cache 5/5 · 13/12/2026',
    mixed: 'Shared Cache 5/5 · không đồng nhất',
    seasonalReady: 'Seasonal 1 dòng',
    seasonalStale: 'Seasonal cache cũ · 1 dòng',
    seasonalRecovered: 'Seasonal 1 dòng',
    seasonalDegraded: 'Seasonal lỗi · giữ cache cũ',
    degradedDetail: expect.stringContaining('SOURCE_ROW_INVALID'),
    eventCounts: { shared: 3, derived: 2, processor: 3 },
  });

  await page.reload();
  const restored = await page.evaluate(async () => {
    const service: any = await import('/src/features/data/moduleDataService.ts');
    const diagnostics: any = await import('/src/features/seasonal/data/seasonalProcessorDiagnostics.ts');
    const seasonalCache: any = await import('/src/features/seasonal/data/seasonalCatalogCache.ts');
    const rules: any = await import('/src/features/home/sharedSnapshotStatusRules.ts');
    const datasets = await service.getCachedSnapshotDatasets(service.SNAPSHOT_DATASET_IDS);
    const source = datasets.find((dataset: any) => dataset.datasetId === 'ton-gia');
    const shared = rules.summarizeSharedSnapshotStatus(datasets, service.SNAPSHOT_DATASET_IDS);
    const seasonal = rules.summarizeSeasonalCacheStatus(
      await seasonalCache.getSeasonalCatalogMeta(),
      await diagnostics.getSeasonalProcessorStatus(),
      false,
      source,
    );
    return { sourceState: shared.state, seasonalState: seasonal.state, detail: seasonal.detail };
  });
  expect(restored.sourceState).toBe('mixed');
  expect(restored.seasonalState).toBe('degraded');
  expect(restored.detail).toContain('SOURCE_ROW_INVALID');
});


test('HOME-DATA-02 detects mixed legacy dataset commits using cachedAt fallback', async ({ page }) => {
  await page.goto('/');
  const result = await page.evaluate(async () => {
    const rules: any = await import('/src/features/home/sharedSnapshotStatusRules.ts');
    const ids = ['ton-gia', 'thay-doi-gia'];
    const datasets = ids.map((datasetId, index) => ({
      moduleId: 'dataset:' + datasetId,
      datasetId,
      releaseId: 'legacy-release',
      snapshotDate: '2026-12-13',
      cachedAt: index === 0 ? '2026-12-13T01:00:00.000Z' : '2026-12-13T01:05:00.000Z',
      data: [],
    }));
    return rules.summarizeSharedSnapshotStatus(datasets, ids);
  });
  expect(result.state).toBe('mixed');
  expect(result.label).toContain('không đồng nhất');
  expect(result.detail).toContain('2026-12-13T01:00:00.000Z');
  expect(result.detail).toContain('2026-12-13T01:05:00.000Z');
});
