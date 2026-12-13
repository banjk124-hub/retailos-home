import { expect, test } from '@playwright/test';

async function deleteDatabase(page: import('@playwright/test').Page, name: string) {
  await page.evaluate((databaseName) => new Promise<void>((resolve, reject) => {
    const request = indexedDB.deleteDatabase(databaseName);
    request.onsuccess = () => resolve();
    request.onerror = () => reject(request.error ?? new Error('Could not reset ' + databaseName));
    request.onblocked = () => reject(new Error('Database reset blocked: ' + databaseName));
  }), name);
}

test('HOME-DATA-01 reflects Shared Cache commits, same-release commit changes and Seasonal health', async ({ page }) => {
  await page.goto('/');
  await deleteDatabase(page, 'retailos-module-data');
  await deleteDatabase(page, 'retailos-seasonal-derived-cache');
  await deleteDatabase(page, 'retailos-seasonal-diagnostics');

  const result = await page.evaluate(async () => {
    const service: any = await import('/src/features/data/moduleDataService.ts');
    const diagnostics: any = await import('/src/features/seasonal/data/seasonalProcessorDiagnostics.ts');
    const seasonalCache: any = await import('/src/features/seasonal/data/seasonalCatalogCache.ts');
    const hookModule: any = await import('/src/features/home/hooks/useHomeSharedDataStatus.ts');
    const React: any = await import('react');
    const ReactDom: any = await import('react-dom/client');
    const container = document.createElement('div');
    document.body.appendChild(container);
    let latest: any;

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

    function Probe() {
      latest = hookModule.useHomeSharedDataStatus();
      return React.createElement('output', null,
        latest.sharedSnapshotStatus.label + ' | ' + latest.seasonalCacheStatus.label);
    }
    const root = ReactDom.createRoot(container);
    root.render(React.createElement(Probe));

    const waitFor = async (predicate: (value: any) => boolean) => {
      for (let attempt = 0; attempt < 300; attempt += 1) {
        if (latest && predicate(latest)) return latest;
        await new Promise((resolve) => window.setTimeout(resolve, 10));
      }
      throw new Error('Home shared data status did not reach the expected state.');
    };
    const getTonGiaSource = async () => (await service.getCachedSnapshotDatasets(['ton-gia']))[0];
    const commitSeasonal = async (source: any) => seasonalCache.commitSeasonalCatalogCache({
      source,
      products: seasonalCache.parseSeasonalCatalogRows(seasonalData),
    });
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

    try {
      const empty = await waitFor((value) => value.sharedSnapshotStatus.state === 'empty');

      await service.commitSharedSnapshotDatasets('release-13', '2026-12-13', ids.slice(0, 2).map(dataset));
      const partial = await waitFor((value) => value.sharedSnapshotStatus.state === 'partial');

      await service.commitSharedSnapshotDatasets('release-13', '2026-12-13', ids.map(dataset));
      const ready = await waitFor((value) => value.sharedSnapshotStatus.state === 'ready');

      let tonGiaSource = await getTonGiaSource();
      await commitSeasonal(tonGiaSource);
      let baseStatus = statusForSource(tonGiaSource);
      await diagnostics.saveSeasonalProcessorStatus({
        ...baseStatus,
        state: 'ready',
        lastError: null,
      });
      await waitFor((value) => value.seasonalCacheStatus.state === 'ready');

      // Same release/date, but a new source commit. Seasonal must be marked stale until reprocessed.
      await service.commitSharedSnapshotDatasets('release-13', '2026-12-13', ids.slice(0, 2).map(dataset));
      const mixed = await waitFor((value) => value.sharedSnapshotStatus.state === 'mixed' &&
        value.seasonalCacheStatus.state === 'stale');

      tonGiaSource = await getTonGiaSource();
      await commitSeasonal(tonGiaSource);
      baseStatus = statusForSource(tonGiaSource);
      await diagnostics.saveSeasonalProcessorStatus({
        ...baseStatus,
        state: 'ready',
        lastError: null,
      });
      const seasonalReady = await waitFor((value) => value.seasonalCacheStatus.state === 'ready');

      await diagnostics.saveSeasonalProcessorStatus({
        ...baseStatus,
        state: 'degraded',
        consecutiveFailures: 2,
        lastError: { code: 'SOURCE_ROW_INVALID', message: 'Dòng dữ liệu lỗi tại hàng 1203.' },
      });
      const seasonalDegraded = await waitFor((value) => value.seasonalCacheStatus.state === 'degraded');

      return {
        empty: empty.sharedSnapshotStatus.label,
        partial: partial.sharedSnapshotStatus.label,
        ready: ready.sharedSnapshotStatus.label,
        mixed: mixed.sharedSnapshotStatus.label,
        seasonalStale: mixed.seasonalCacheStatus.label,
        seasonalReady: seasonalReady.seasonalCacheStatus.label,
        seasonalDegraded: seasonalDegraded.seasonalCacheStatus.label,
        degradedDetail: seasonalDegraded.seasonalCacheStatus.detail,
      };
    } finally {
      root.unmount();
      container.remove();
    }
  });

  expect(result).toEqual({
    empty: 'Shared Cache 0/5',
    partial: 'Shared Cache 2/5',
    ready: 'Shared Cache 5/5 · 13/12/2026',
    mixed: 'Shared Cache 5/5 · không đồng nhất',
    seasonalStale: 'Seasonal cache cũ · 1 dòng',
    seasonalReady: 'Seasonal 1 dòng',
    seasonalDegraded: 'Seasonal lỗi · giữ cache cũ',
    degradedDetail: expect.stringContaining('SOURCE_ROW_INVALID'),
  });

  await page.reload();
  const restored = await page.evaluate(async () => {
    const hookModule: any = await import('/src/features/home/hooks/useHomeSharedDataStatus.ts');
    const React: any = await import('react');
    const ReactDom: any = await import('react-dom/client');
    const container = document.createElement('div');
    document.body.appendChild(container);
    let latest: any;
    function Probe() {
      latest = hookModule.useHomeSharedDataStatus();
      return React.createElement('output', null, latest.seasonalCacheStatus.label);
    }
    const root = ReactDom.createRoot(container);
    root.render(React.createElement(Probe));
    try {
      for (let attempt = 0; attempt < 300; attempt += 1) {
        if (latest?.sharedSnapshotStatus.state === 'mixed' && latest?.seasonalCacheStatus.state === 'degraded') {
          return {
            sourceState: latest.sharedSnapshotStatus.state,
            seasonalState: latest.seasonalCacheStatus.state,
            detail: latest.seasonalCacheStatus.detail,
          };
        }
        await new Promise((resolve) => window.setTimeout(resolve, 10));
      }
      throw new Error('Persisted Home data status was not restored after reload.');
    } finally {
      root.unmount();
      container.remove();
    }
  });
  expect(restored.sourceState).toBe('mixed');
  expect(restored.seasonalState).toBe('degraded');
  expect(restored.detail).toContain('SOURCE_ROW_INVALID');
});
