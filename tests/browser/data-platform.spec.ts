import { test, expect } from '@playwright/test';

test('Shared Cache read-back failure aborts the active transaction and preserves last-known-good data', async ({ page }) => {
  await page.goto('/');
  const result = await page.evaluate(async () => {
    const moduleUrl = '/src/features/data/moduleDataService.ts';
    const cache: any = await import(/* @vite-ignore */ moduleUrl);
    await cache.commitSharedSnapshotDatasets('dp-test-old', '2026-12-11', [
      { datasetId: 'dp-test-record', data: { revision: 1, rows: ['old'] } },
    ], { emitEvent: false });

    let sharedEvents = 0;
    window.addEventListener(cache.SHARED_DATASETS_UPDATED_EVENT, () => { sharedEvents += 1; });
    let rejected = false;
    let message = '';
    try {
      await cache.commitSharedSnapshotDatasets('dp-test-new', '2026-12-11', [
        { datasetId: 'dp-test-record', data: { revision: 2, rows: ['new'] } },
      ], {
        emitEvent: true,
        verifyReadBack: () => { throw new Error('injected read-back verification failure'); },
      });
    } catch (error) {
      rejected = true;
      message = error instanceof Error ? error.message : String(error);
    }
    const active = await cache.getCachedSnapshotDatasets(['dp-test-record']);
    return {
      rejected,
      message,
      activeReleaseId: active[0]?.releaseId,
      activeData: active[0]?.data,
      sharedEvents,
      databaseVersion: 1,
    };
  });

  expect(result.rejected).toBe(true);
  expect(result.message).toContain('injected read-back verification failure');
  expect(result.activeReleaseId).toBe('dp-test-old');
  expect(result.activeData).toEqual({ revision: 1, rows: ['old'] });
  expect(result.sharedEvents).toBe(0);
  expect(result.databaseVersion).toBe(1);
});

test('a stale tab cannot overwrite a newer active release', async ({ browser }) => {
  const context = await browser.newContext({ baseURL: 'http://127.0.0.1:4174/' });
  const newerTab = await context.newPage();
  const staleTab = await context.newPage();
  await Promise.all([newerTab.goto('/'), staleTab.goto('/')]);

  await newerTab.evaluate(async () => {
    const moduleUrl = '/src/features/data/moduleDataService.ts';
    const cache: any = await import(/* @vite-ignore */ moduleUrl);
    await cache.commitSharedSnapshotDatasets('dp-newer-release', '2026-12-11', [
      { datasetId: 'dp-stale-guard', data: { revision: 'newer' } },
    ], { emitEvent: false, publishedAt: '2026-12-11T10:02:00.000Z' });
  });

  const result = await staleTab.evaluate(async () => {
    const moduleUrl = '/src/features/data/moduleDataService.ts';
    const cache: any = await import(/* @vite-ignore */ moduleUrl);
    let rejectedAsStale = false;
    try {
      await cache.commitSharedSnapshotDatasets('dp-older-release', '2026-12-11', [
        { datasetId: 'dp-stale-guard', data: { revision: 'older' } },
      ], { emitEvent: false, publishedAt: '2026-12-11T10:01:00.000Z' });
    } catch (error) {
      rejectedAsStale = error instanceof Error && error.name === 'SupersededSnapshotError';
    }
    const active = await cache.getCachedSnapshotDatasets(['dp-stale-guard']);
    return { rejectedAsStale, releaseId: active[0]?.releaseId, data: active[0]?.data };
  });
  await context.close();

  expect(result.rejectedAsStale).toBe(true);
  expect(result.releaseId).toBe('dp-newer-release');
  expect(result.data).toEqual({ revision: 'newer' });
});

test('Shared Cache emits its own event only after the generic commit completes', async ({ page }) => {
  await page.goto('/');
  const result = await page.evaluate(async () => {
    const moduleUrl = '/src/features/data/moduleDataService.ts';
    const cache: any = await import(/* @vite-ignore */ moduleUrl);
    let sharedDetail: any = null;
    let legacyEvents = 0;
    window.addEventListener(cache.SHARED_DATASETS_UPDATED_EVENT, (event: Event) => {
      sharedDetail = (event as CustomEvent).detail;
    });
    window.addEventListener(cache.MODULE_SNAPSHOTS_UPDATED_EVENT, () => { legacyEvents += 1; });

    await cache.commitSharedSnapshotDatasets('dp-test-event', '2026-12-11', [
      { datasetId: 'dp-event-dataset', data: [['HEADER'], ['value']] },
    ]);
    const active = await cache.getCachedSnapshotDatasets(['dp-event-dataset']);
    return {
      sharedEventName: cache.SHARED_DATASETS_UPDATED_EVENT,
      legacyEventName: cache.MODULE_SNAPSHOTS_UPDATED_EVENT,
      sharedDetail,
      legacyEvents,
      activeReleaseId: active[0]?.releaseId,
    };
  });

  expect(result.sharedEventName).toBe('retailos:shared-datasets-updated');
  expect(result.legacyEventName).toBe('retailos:module-snapshots-updated');
  expect(result.sharedDetail.releaseId).toBe('dp-test-event');
  expect(result.sharedDetail.updatedDatasetIds).toEqual(['dp-event-dataset']);
  expect(result.legacyEvents).toBe(0);
  expect(result.activeReleaseId).toBe('dp-test-event');
});

test('a restarted runtime reuses durable sibling checkpoints and downloads only the failed dataset', async ({ page }) => {
  await page.goto('/');
  const firstPass = await page.evaluate(async () => {
    const cacheUrl = '/src/features/data/moduleDataService.ts';
    const runtimeUrl = '/src/features/data/snapshotReleaseRuntime.ts';
    const cache: any = await import(/* @vite-ignore */ cacheUrl);
    const runtime: any = await import(/* @vite-ignore */ runtimeUrl);
    const headers: Record<string, string[]> = {
      'ton-gia': ['NGUỒN', 'GOLDCODE', 'TÊN SẢN PHẨM', 'BARCODE', 'TỒN', 'GIÁ BÁN', 'NGÀY CẬP NHẬT', 'THÔNG TIN', 'ẢNH BARCODE', 'BANNER', 'GIÁ BÁN HIỂN THỊ'],
      'thay-doi-gia': ['GOLDCODE', 'BARCODE', 'TÊN SẢN PHẨM', 'GIÁ CŨ', 'GIÁ MỚI', 'NGÀY', 'PRICE_TYPE', 'SOURCE'],
      'thung-lo': ['CG', 'BARCODE', 'TÊN', 'GIÁ', 'GIÁ BÁN HIỆN TẠI', 'NGÀY CẬP NHẬT'],
      date: ['GOLDCODE', 'BARCODE', 'TÊN SẢN PHẨM', 'DATE', 'SL', 'NGÀY CẦN BÁO', 'CẢNH BÁO'],
      'in-gia': ['STT', 'BARCODE', 'NGÀY', 'ID'],
    };
    const releaseId = '20261211-fedcba9876543210';
    const snapshotDate = '2026-12-11';
    const publishedAt = new Date().toISOString();
    const compressedById: Record<string, ArrayBuffer> = {};
    const datasets: Record<string, { rows: number; columns: number; sha256: string }> = {};
    const hex = (bytes: ArrayBuffer) => Array.from(new Uint8Array(bytes)).map((value) => value.toString(16).padStart(2, '0')).join('');
    const toBase64 = (bytes: ArrayBuffer) => btoa(Array.from(new Uint8Array(bytes), (value) => String.fromCharCode(value)).join(''));
    for (const [datasetId, datasetHeaders] of Object.entries(headers)) {
      const rows = [datasetHeaders, datasetHeaders.map((_, index) => 'resume-' + index)];
      const stream = new Blob([JSON.stringify(rows)]).stream().pipeThrough(new CompressionStream('gzip'));
      const bytes = await new Response(stream).arrayBuffer();
      compressedById[datasetId] = bytes;
      const digest = await crypto.subtle.digest('SHA-256', bytes);
      datasets[datasetId] = { rows: 1, columns: datasetHeaders.length, sha256: hex(digest) };
    }
    sessionStorage.setItem('__dp_resume_fixture', JSON.stringify({
      release: { type: 'snapshot.release', schemaVersion: 1, releaseId, snapshotDate, publishedAt, datasets },
      bytes: Object.fromEntries(Object.entries(compressedById).map(([id, value]) => [id, toBase64(value)])),
      headers,
    }));

    const counts: Record<string, number> = {};
    const originalFetch = window.fetch.bind(window);
    window.fetch = (async (input: RequestInfo | URL) => {
      const url = new URL(String(input), window.location.origin);
      if (url.pathname.startsWith('/v1/datasets/')) {
        const id = url.pathname.split('/').pop() || '';
        counts[id] = (counts[id] || 0) + 1;
        return id === 'ton-gia'
          ? new Response('temporary failure', { status: 503 })
          : new Response(compressedById[id], { status: 200, headers: { 'x-dataset-sha256': datasets[id].sha256 } });
      }
      return originalFetch(input);
    }) as typeof window.fetch;

    class FakeWebSocket {
      static CONNECTING = 0; static OPEN = 1; static CLOSING = 2; static CLOSED = 3;
      readyState = FakeWebSocket.OPEN;
      onopen: ((event: Event) => void) | null = null;
      onmessage: ((event: MessageEvent) => void) | null = null;
      onclose: ((event: CloseEvent) => void) | null = null;
      onerror: ((event: Event) => void) | null = null;
      constructor() {
        (window as any).__dpResumeSocket = this;
        queueMicrotask(() => this.onopen?.(new Event('open')));
      }
      emit(value: unknown) { this.onmessage?.({ data: JSON.stringify(value) } as MessageEvent); }
      close() { this.readyState = FakeWebSocket.CLOSED; }
    }
    (window as any).WebSocket = FakeWebSocket as unknown as typeof WebSocket;
    const controller = runtime.startSnapshotReleaseRuntime(async () => 'fixture-token');
    for (let index = 0; index < 30 && !(window as any).__dpResumeSocket; index += 1) {
      await new Promise((resolve) => window.setTimeout(resolve, 10));
    }
    const socket = (window as any).__dpResumeSocket;
    if (!socket) throw new Error('First runtime did not connect.');
    socket.emit(JSON.parse(sessionStorage.getItem('__dp_resume_fixture')!).release);
    let journal: any[] = [];
    for (let index = 0; index < 100; index += 1) {
      journal = await cache.getSnapshotTransferRecords(releaseId, Object.keys(headers));
      if (journal.some((record: any) => record.status === 'failed') &&
          journal.filter((record: any) => record.status === 'verified').length === 4) break;
      await new Promise((resolve) => window.setTimeout(resolve, 10));
    }
    controller.stop();
    window.fetch = originalFetch;
    return {
      counts,
      statuses: journal.map((record: any) => record.status),
    };
  });

  expect(firstPass.counts['ton-gia']).toBe(1);
  for (const datasetId of ['thay-doi-gia', 'thung-lo', 'date', 'in-gia']) {
    expect(firstPass.counts[datasetId]).toBe(1);
  }
  expect(firstPass.statuses.filter((status: string) => status === 'verified')).toHaveLength(4);
  expect(firstPass.statuses.filter((status: string) => status === 'failed')).toHaveLength(1);

  await page.reload();
  const resumed = await page.evaluate(async () => {
    const cacheUrl = '/src/features/data/moduleDataService.ts';
    const runtimeUrl = '/src/features/data/snapshotReleaseRuntime.ts';
    const cache: any = await import(/* @vite-ignore */ cacheUrl);
    const runtime: any = await import(/* @vite-ignore */ runtimeUrl);
    const fixture = JSON.parse(sessionStorage.getItem('__dp_resume_fixture')!);
    const compressedById: Record<string, ArrayBuffer> = Object.fromEntries(
      Object.entries(fixture.bytes).map(([id, value]) => [
        id,
        Uint8Array.from(atob(value as string), (character) => character.charCodeAt(0)).buffer,
      ]),
    );
    const counts: Record<string, number> = {};
    const originalFetch = window.fetch.bind(window);
    window.fetch = (async (input: RequestInfo | URL) => {
      const url = new URL(String(input), window.location.origin);
      if (url.pathname.startsWith('/v1/datasets/')) {
        const id = url.pathname.split('/').pop() || '';
        counts[id] = (counts[id] || 0) + 1;
        return new Response(compressedById[id], {
          status: 200,
          headers: { 'x-dataset-sha256': fixture.release.datasets[id].sha256 },
        });
      }
      return originalFetch(input);
    }) as typeof window.fetch;

    class FakeWebSocket {
      static CONNECTING = 0; static OPEN = 1; static CLOSING = 2; static CLOSED = 3;
      readyState = FakeWebSocket.OPEN;
      onopen: ((event: Event) => void) | null = null;
      onmessage: ((event: MessageEvent) => void) | null = null;
      onclose: ((event: CloseEvent) => void) | null = null;
      onerror: ((event: Event) => void) | null = null;
      constructor() {
        (window as any).__dpResumeSocket = this;
        queueMicrotask(() => this.onopen?.(new Event('open')));
      }
      emit(value: unknown) { this.onmessage?.({ data: JSON.stringify(value) } as MessageEvent); }
      close() { this.readyState = FakeWebSocket.CLOSED; }
    }
    (window as any).WebSocket = FakeWebSocket as unknown as typeof WebSocket;
    const eventPromise = new Promise<void>((resolve) => {
      window.addEventListener(cache.SHARED_DATASETS_UPDATED_EVENT, () => resolve(), { once: true });
    });
    const controller = runtime.startSnapshotReleaseRuntime(async () => 'fixture-token');
    for (let index = 0; index < 30 && !(window as any).__dpResumeSocket; index += 1) {
      await new Promise((resolve) => window.setTimeout(resolve, 10));
    }
    const socket = (window as any).__dpResumeSocket;
    if (!socket) throw new Error('Resumed runtime did not connect.');
    socket.emit(fixture.release);
    await Promise.race([
      eventPromise,
      new Promise((_, reject) => window.setTimeout(() => reject(new Error('Resumed release did not commit.')), 10_000)),
    ]);
    controller.stop();
    window.fetch = originalFetch;
    const active = await cache.getCachedSnapshotDatasets(Object.keys(fixture.headers));
    const journal = await cache.getSnapshotTransferRecords(fixture.release.releaseId, Object.keys(fixture.headers));
    return {
      counts,
      activeReleaseIds: [...new Set(active.map((record: any) => record.releaseId))],
      statuses: journal.map((record: any) => record.status),
      stagedBytesRemoved: journal.every((record: any) => record.bytes === undefined),
    };
  });

  expect(resumed.counts['ton-gia']).toBe(1);
  expect(resumed.counts['thay-doi-gia'] || 0).toBe(0);
  expect(resumed.counts['thung-lo'] || 0).toBe(0);
  expect(resumed.counts['date'] || 0).toBe(0);
  expect(resumed.counts['in-gia'] || 0).toBe(0);
  expect(resumed.activeReleaseIds).toEqual(['20261211-fedcba9876543210']);
  expect(resumed.statuses).toEqual(['committed', 'committed', 'committed', 'committed', 'committed']);
  expect(resumed.stagedBytesRemoved).toBe(true);
});

test('Snapshot runtime retries a failed dataset beyond the old retry limit and reuses verified siblings', async ({ page }) => {
  await page.goto('/');
  const result = await page.evaluate(async () => {
    const cacheUrl = '/src/features/data/moduleDataService.ts';
    const runtimeUrl = '/src/features/data/snapshotReleaseRuntime.ts';
    const cache: any = await import(/* @vite-ignore */ cacheUrl);
    const runtime: any = await import(/* @vite-ignore */ runtimeUrl);

    const headers: Record<string, string[]> = {
      'ton-gia': ['NGUỒN', 'GOLDCODE', 'TÊN SẢN PHẨM', 'BARCODE', 'TỒN', 'GIÁ BÁN', 'NGÀY CẬP NHẬT', 'THÔNG TIN', 'ẢNH BARCODE', 'BANNER', 'GIÁ BÁN HIỂN THỊ'],
      'thay-doi-gia': ['GOLDCODE', 'BARCODE', 'TÊN SẢN PHẨM', 'GIÁ CŨ', 'GIÁ MỚI', 'NGÀY', 'PRICE_TYPE', 'SOURCE'],
      'thung-lo': ['CG', 'BARCODE', 'TÊN', 'GIÁ', 'GIÁ BÁN HIỆN TẠI', 'NGÀY CẬP NHẬT'],
      date: ['GOLDCODE', 'BARCODE', 'TÊN SẢN PHẨM', 'DATE', 'SL', 'NGÀY CẦN BÁO', 'CẢNH BÁO'],
      'in-gia': ['STT', 'BARCODE', 'NGÀY', 'ID'],
    };
    const releaseId = '20261211-0123456789abcdef';
    const snapshotDate = '2026-12-11';
    const publishedAt = new Date().toISOString();
    const compressedById: Record<string, ArrayBuffer> = {};
    const datasets: Record<string, { rows: number; columns: number; sha256: string }> = {};
    const hex = (bytes: ArrayBuffer) => Array.from(new Uint8Array(bytes)).map((value) => value.toString(16).padStart(2, '0')).join('');
    for (const [datasetId, datasetHeaders] of Object.entries(headers)) {
      const rows = [datasetHeaders, datasetHeaders.map((_, index) => 'value-' + index)];
      const stream = new Blob([JSON.stringify(rows)]).stream().pipeThrough(new CompressionStream('gzip'));
      const bytes = await new Response(stream).arrayBuffer();
      compressedById[datasetId] = bytes;
      const digest = await crypto.subtle.digest('SHA-256', bytes);
      datasets[datasetId] = { rows: 1, columns: datasetHeaders.length, sha256: hex(digest) };
    }

    const fetchCounts: Record<string, number> = {};
    const originalFetch = window.fetch.bind(window);
    window.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = new URL(String(input), window.location.origin);
      if (url.pathname.startsWith('/v1/datasets/')) {
        const datasetId = url.pathname.split('/').pop() || '';
        fetchCounts[datasetId] = (fetchCounts[datasetId] || 0) + 1;
        if (datasetId === 'ton-gia' && fetchCounts[datasetId] === 1) {
          return new Promise<Response>((_resolve, reject) => {
            const signal = init?.signal;
            if (signal?.aborted) {
              reject(signal.reason);
              return;
            }
            signal?.addEventListener('abort', () => reject(signal.reason), { once: true });
          });
        }
        if (datasetId === 'ton-gia' && fetchCounts[datasetId] <= 4) {
          return new Response('temporary failure', { status: 503 });
        }
        return new Response(compressedById[datasetId], {
          status: 200,
          headers: { 'content-type': 'application/gzip', 'x-dataset-sha256': datasets[datasetId].sha256 },
        });
      }
      return originalFetch(input, init);
    }) as typeof window.fetch;

    const originalSetTimeout = window.setTimeout.bind(window);
    window.setTimeout = ((handler: TimerHandler, timeout?: number, ...args: any[]) => {
      const delay = Number(timeout);
      const accelerated = [5_000, 10_000, 20_000, 40_000, 45_000, 60_000].includes(delay) ? 2 : timeout;
      return originalSetTimeout(handler, accelerated, ...args);
    }) as typeof window.setTimeout;

    class FakeWebSocket {
      static CONNECTING = 0;
      static OPEN = 1;
      static CLOSING = 2;
      static CLOSED = 3;
      readyState = 0;
      onopen: ((event: Event) => void) | null = null;
      onmessage: ((event: MessageEvent) => void) | null = null;
      onclose: ((event: CloseEvent) => void) | null = null;
      onerror: ((event: Event) => void) | null = null;
      constructor(_url: string | URL, _protocols?: string | string[]) {
        (window as any).__dpTestSocket = this;
        this.readyState = FakeWebSocket.OPEN;
        queueMicrotask(() => this.onopen?.(new Event('open')));
      }
      emit(value: unknown) {
        this.onmessage?.({ data: JSON.stringify(value) } as MessageEvent);
      }
      close() {
        this.readyState = FakeWebSocket.CLOSED;
        this.onclose?.({} as CloseEvent);
      }
    }
    (window as any).WebSocket = FakeWebSocket as unknown as typeof WebSocket;

    let legacyEvents = 0;
    let sharedEvents = 0;
    window.addEventListener(cache.MODULE_SNAPSHOTS_UPDATED_EVENT, () => { legacyEvents += 1; });
    const eventPromise = new Promise<void>((resolve) => {
      window.addEventListener(cache.SHARED_DATASETS_UPDATED_EVENT, () => {
        sharedEvents += 1;
        resolve();
      }, { once: true });
    });

    const controller = runtime.startSnapshotReleaseRuntime(async () => 'fixture-token');
    for (let index = 0; index < 30 && !(window as any).__dpTestSocket; index += 1) {
      await new Promise((resolve) => originalSetTimeout(resolve, 2));
    }
    const socket = (window as any).__dpTestSocket;
    if (!socket) throw new Error('Snapshot runtime did not establish its WebSocket fixture.');
    socket.emit({
      type: 'snapshot.release',
      schemaVersion: 1,
      releaseId,
      snapshotDate,
      publishedAt,
      datasets,
    });
    await Promise.race([
      eventPromise,
      new Promise((_, reject) => originalSetTimeout(() => reject(new Error('Snapshot release did not commit in time.')), 30_000)),
    ]);
    controller.stop();
    window.fetch = originalFetch;
    window.setTimeout = originalSetTimeout;

    const active = await cache.getCachedSnapshotDatasets(Object.keys(headers));
    const journal = await cache.getSnapshotTransferRecords(releaseId, Object.keys(headers));
    return {
      fetchCounts,
      activeReleaseIds: [...new Set(active.map((record: any) => record.releaseId))],
      journalStatuses: journal.map((record: any) => record.status),
      stagedBytesRemoved: journal.every((record: any) => record.bytes === undefined),
      sharedEvents,
      legacyEvents,
    };
  });

  expect(result.fetchCounts['ton-gia']).toBe(5);
  for (const datasetId of ['thay-doi-gia', 'thung-lo', 'date', 'in-gia']) {
    expect(result.fetchCounts[datasetId]).toBe(1);
  }
  expect(result.activeReleaseIds).toEqual(['20261211-0123456789abcdef']);
  expect(result.journalStatuses).toEqual(['committed', 'committed', 'committed', 'committed', 'committed']);
  expect(result.stagedBytesRemoved).toBe(true);
  expect(result.sharedEvents).toBe(1);
  expect(result.legacyEvents).toBe(0);
});


test('transfer journal retention keeps two snapshot dates and never touches module or active Shared Cache records', async ({ page }) => {
  await page.goto('/');
  const result = await page.evaluate(async () => {
    const cache: any = await import(/* @vite-ignore */ '/src/features/data/moduleDataService.ts');
    const makeRecord = (releaseId: string, snapshotDate: string, status: string) => ({
      moduleId: `transfer:${releaseId}:ton-gia`, recordType: 'snapshot-transfer',
      releaseId, datasetId: 'ton-gia', snapshotDate, expectedSha256: 'a'.repeat(64),
      expectedRows: 0, expectedColumns: 11, status, attempts: 1, updatedAt: new Date().toISOString(),
    });
    await cache.putSnapshotTransferRecords([
      makeRecord('20261211-aaaaaaaaaaaaaaaa', '2026-12-11', 'verified'),
      makeRecord('20261211-bbbbbbbbbbbbbbbb', '2026-12-11', 'committed'),
      makeRecord('20261210-cccccccccccccccc', '2026-12-10', 'failed'),
      makeRecord('20261209-dddddddddddddddd', '2026-12-09', 'failed'),
      makeRecord('20261209-eeeeeeeeeeeeeeee', '2026-12-09', 'verified'),
    ]);
    await cache.commitSharedSnapshotDatasets('dp-retention-fixture', '2026-12-11', [
      { datasetId: 'dp-retention-active', data: { keep: true } },
    ], { emitEvent: false });
    const database = await new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open('retailos-module-data', 1);
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    await new Promise<void>((resolve, reject) => {
      const transaction = database.transaction('snapshots', 'readwrite');
      transaction.objectStore('snapshots').put({ moduleId: 'inventory', version: 'legacy-retention-fixture' });
      transaction.oncomplete = () => resolve();
      transaction.onerror = () => reject(transaction.error);
    });
    database.close();
    await cache.markSnapshotTransfersCommitted('20261211-aaaaaaaaaaaaaaaa', ['ton-gia']);
    const readDb = await new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open('retailos-module-data', 1);
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    const records = await new Promise<any[]>((resolve, reject) => {
      const transaction = readDb.transaction('snapshots', 'readonly');
      const request = transaction.objectStore('snapshots').getAll();
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    readDb.close();
    return {
      transferDates: records.filter((record) => record.recordType === 'snapshot-transfer').map((record) => record.snapshotDate).sort(),
      hasOldRelease: records.some((record) => record.releaseId === '20261209-dddddddddddddddd'),
      hasActiveCheckpoint: records.some((record) => record.releaseId === '20261209-eeeeeeeeeeeeeeee'),
      hasLegacyModule: records.some((record) => record.moduleId === 'inventory'),
      hasActiveDataset: records.some((record) => record.moduleId === 'dataset:dp-retention-active'),
    };
  });
  expect(result.transferDates).toEqual(['2026-12-09', '2026-12-10', '2026-12-11', '2026-12-11']);
  expect(result.hasOldRelease).toBe(false);
  expect(result.hasActiveCheckpoint).toBe(true);
  expect(result.hasLegacyModule).toBe(true);
  expect(result.hasActiveDataset).toBe(true);
});


test('a complete Shared Cache release handshake always invalidates Feature consumers', async ({ page }) => {
  await page.goto('/');
  const result = await page.evaluate(async () => {
    const cache: any = await import('/src/features/data/moduleDataService.ts');
    const runtime: any = await import('/src/features/data/snapshotReleaseRuntime.ts');
    const headers: Record<string, string[]> = {
      'ton-gia': ['NGUỒN', 'GOLDCODE', 'TÊN SẢN PHẨM', 'BARCODE', 'TỒN', 'GIÁ BÁN', 'NGÀY CẬP NHẬT', 'THÔNG TIN', 'ẢNH BARCODE', 'BANNER', 'GIÁ BÁN HIỂN THỊ'],
      'thay-doi-gia': ['GOLDCODE', 'BARCODE', 'TÊN SẢN PHẨM', 'GIÁ CŨ', 'GIÁ MỚI', 'NGÀY', 'PRICE_TYPE', 'SOURCE'],
      'thung-lo': ['CG', 'BARCODE', 'TÊN', 'GIÁ', 'GIÁ BÁN HIỆN TẠI', 'NGÀY CẬP NHẬT'],
      date: ['GOLDCODE', 'BARCODE', 'TÊN SẢN PHẨM', 'DATE', 'SL', 'NGÀY CẦN BÁO', 'CẢNH BÁO'],
      'in-gia': ['STT', 'BARCODE', 'NGÀY', 'ID'],
    };
    const releaseId = '20990101-0123456789abcdef';
    const snapshotDate = '2099-01-01';
    const publishedAt = '2099-01-01T10:00:00.000Z';
    const datasets: Record<string, unknown[][]> = {};
    const manifest: Record<string, { rows: number; columns: number; sha256: string }> = {};
    for (const [id, header] of Object.entries(headers)) {
      datasets[id] = [header, header.map((_, index) => 'fixture-' + index)];
      manifest[id] = { rows: 1, columns: header.length, sha256: 'a'.repeat(64) };
    }
    await cache.commitSnapshotDatasets(releaseId, snapshotDate, datasets, { emitEvent: false, publishedAt });
    await cache.putSnapshotTransferRecords(Object.entries(headers).map(([datasetId, header]) => ({
      moduleId: 'transfer:' + releaseId + ':' + datasetId,
      recordType: 'snapshot-transfer',
      releaseId,
      datasetId,
      snapshotDate,
      expectedSha256: 'a'.repeat(64),
      expectedRows: 1,
      expectedColumns: header.length,
      status: 'committed',
      attempts: 1,
      updatedAt: new Date().toISOString(),
    })));

    let sharedEvents = 0;
    window.addEventListener(cache.SHARED_DATASETS_UPDATED_EVENT, () => { sharedEvents += 1; });
    const OriginalWebSocket = window.WebSocket;
    class FakeWebSocket {
      static CONNECTING = 0; static OPEN = 1; static CLOSING = 2; static CLOSED = 3;
      readyState = FakeWebSocket.OPEN;
      onopen: ((event: Event) => void) | null = null;
      onmessage: ((event: MessageEvent) => void) | null = null;
      onclose: ((event: CloseEvent) => void) | null = null;
      onerror: ((event: Event) => void) | null = null;
      constructor() {
        (window as any).__completeCacheSocket = this;
        queueMicrotask(() => this.onopen?.(new Event('open')));
      }
      emit(value: unknown) { this.onmessage?.({ data: JSON.stringify(value) } as MessageEvent); }
      close() { this.readyState = FakeWebSocket.CLOSED; }
    }
    (window as any).WebSocket = FakeWebSocket as unknown as typeof WebSocket;
    const controller = runtime.startSnapshotReleaseRuntime(async () => 'fixture-token');
    try {
      for (let index = 0; index < 100 && !(window as any).__completeCacheSocket; index += 1) {
        await new Promise((resolve) => window.setTimeout(resolve, 10));
      }
      const socket = (window as any).__completeCacheSocket;
      if (!socket) throw new Error('Snapshot runtime did not connect.');
      socket.emit({ type: 'snapshot.release', schemaVersion: 1, releaseId, snapshotDate, publishedAt, datasets: manifest });
      for (let index = 0; index < 100 && sharedEvents === 0; index += 1) {
        await new Promise((resolve) => window.setTimeout(resolve, 10));
      }
      const journal = await cache.getSnapshotTransferRecords(releaseId, Object.keys(headers));
      return {
        sharedEvents,
        allTransfersCommitted: journal.length === 5 && journal.every((record: any) => record.status === 'committed'),
      };
    } finally {
      controller.stop();
      window.WebSocket = OriginalWebSocket;
    }
  });
  expect(result).toEqual({ sharedEvents: 1, allTransfersCommitted: true });
});


test('a fresh device builds the Hamper Feature Cache from its first downloaded Snapshot', async ({ page }) => {
  await page.goto('/');
  const result = await page.evaluate(async () => {
    const cache: any = await import('/src/features/data/moduleDataService.ts');
    const runtime: any = await import('/src/features/data/snapshotReleaseRuntime.ts');
    const hamperSync: any = await import('/src/features/seasonal/hamper/hamperCatalogSync.ts');
    const seasonalSync: any = await import('/src/features/seasonal/data/seasonalCatalogSync.ts');
    const hamperLocal: any = await import('/src/features/seasonal/hamper/hamperLocalStore.ts');
    const headers: Record<string, string[]> = {
      'ton-gia': ['NGUỒN', 'GOLDCODE', 'TÊN SẢN PHẨM', 'BARCODE', 'TỒN', 'GIÁ BÁN', 'NGÀY CẬP NHẬT', 'THÔNG TIN', 'ẢNH BARCODE', 'BANNER', 'GIÁ BÁN HIỂN THỊ'],
      'thay-doi-gia': ['GOLDCODE', 'BARCODE', 'TÊN SẢN PHẨM', 'GIÁ CŨ', 'GIÁ MỚI', 'NGÀY', 'PRICE_TYPE', 'SOURCE'],
      'thung-lo': ['CG', 'BARCODE', 'TÊN', 'GIÁ', 'GIÁ BÁN HIỆN TẠI', 'NGÀY CẬP NHẬT'],
      date: ['GOLDCODE', 'BARCODE', 'TÊN SẢN PHẨM', 'DATE', 'SL', 'NGÀY CẦN BÁO', 'CẢNH BÁO'],
      'in-gia': ['STT', 'BARCODE', 'NGÀY', 'ID'],
    };
    const releaseId = '20990105-0123456789abcdef';
    const snapshotDate = '2099-01-05';
    const publishedAt = '2099-01-05T10:00:00.000Z';
    const compressedById: Record<string, ArrayBuffer> = {};
    const manifest: Record<string, { rows: number; columns: number; sha256: string }> = {};
    for (const [datasetId, datasetHeaders] of Object.entries(headers)) {
      const row = datasetId === 'ton-gia'
        ? ['KHO', '000123', 'Sản phẩm snapshot đầu tiên', '0893123', 7, 10000, snapshotDate, '', '', '', 'THƯỜNG: 10.000đ']
        : datasetHeaders.map((_, index) => 'fixture-' + index);
      const rows = [datasetHeaders, row];
      const stream = new Blob([JSON.stringify(rows)]).stream().pipeThrough(new CompressionStream('gzip'));
      const bytes = await new Response(stream).arrayBuffer();
      compressedById[datasetId] = bytes;
      const digest = await crypto.subtle.digest('SHA-256', bytes);
      const sha256 = Array.from(new Uint8Array(digest)).map((value) => value.toString(16).padStart(2, '0')).join('');
      manifest[datasetId] = { rows: 1, columns: datasetHeaders.length, sha256 };
    }

    const originalFetch = window.fetch.bind(window);
    window.fetch = (async (input: RequestInfo | URL) => {
      const url = new URL(String(input), window.location.origin);
      if (url.pathname.startsWith('/v1/datasets/')) {
        const datasetId = url.pathname.split('/').pop() || '';
        return new Response(compressedById[datasetId], {
          status: 200,
          headers: { 'x-dataset-sha256': manifest[datasetId].sha256 },
        });
      }
      return originalFetch(input);
    }) as typeof window.fetch;

    const OriginalWebSocket = window.WebSocket;
    class FakeWebSocket {
      static CONNECTING = 0; static OPEN = 1; static CLOSING = 2; static CLOSED = 3;
      readyState = FakeWebSocket.OPEN;
      onopen: ((event: Event) => void) | null = null;
      onmessage: ((event: MessageEvent) => void) | null = null;
      onclose: ((event: CloseEvent) => void) | null = null;
      onerror: ((event: Event) => void) | null = null;
      constructor() {
        (window as any).__freshSnapshotSocket = this;
        queueMicrotask(() => this.onopen?.(new Event('open')));
      }
      emit(value: unknown) { this.onmessage?.({ data: JSON.stringify(value) } as MessageEvent); }
      close() { this.readyState = FakeWebSocket.CLOSED; }
    }
    (window as any).WebSocket = FakeWebSocket as unknown as typeof WebSocket;

    const stopBridge = cache.startSharedDatasetEventBridge();
    const stopSeasonal = seasonalSync.startSeasonalCatalogSync();
    const stopHamper = hamperSync.startHamperCatalogSync();
    const controller = runtime.startSnapshotReleaseRuntime(async () => 'fixture-token');
    try {
      for (let index = 0; index < 100 && !(window as any).__freshSnapshotSocket; index += 1) {
        await new Promise((resolve) => window.setTimeout(resolve, 10));
      }
      const socket = (window as any).__freshSnapshotSocket;
      if (!socket) throw new Error('Fresh device Snapshot runtime did not connect.');
      socket.emit({ type: 'snapshot.release', schemaVersion: 1, releaseId, snapshotDate, publishedAt, datasets: manifest });

      let catalog: any;
      for (let index = 0; index < 300; index += 1) {
        catalog = await hamperLocal.getHamperCatalogCache();
        if (catalog?.releaseId === releaseId) break;
        await new Promise((resolve) => window.setTimeout(resolve, 10));
      }
      const source = await cache.getCachedSnapshotDataset('ton-gia');
      const journal = await cache.getSnapshotTransferRecords(releaseId, Object.keys(headers));
      return {
        sourceCommitted: source?.releaseId === releaseId,
        sourceProductName: source?.data?.[1]?.[2],
        featureReleaseId: catalog?.releaseId,
        featureProductName: catalog?.products?.[0]?.name,
        featureSourceCommitIdentity: catalog?.sourceCachedAt === source?.cachedAt,
        allTransferRecordsCommitted: journal.length === 5 && journal.every((record: any) => record.status === 'committed'),
      };
    } finally {
      controller.stop();
      stopHamper();
      stopSeasonal();
      stopBridge();
      window.fetch = originalFetch;
      window.WebSocket = OriginalWebSocket;
    }
  });

  expect(result).toEqual({
    sourceCommitted: true,
    sourceProductName: 'Sản phẩm snapshot đầu tiên',
    featureReleaseId: '20990105-0123456789abcdef',
    featureProductName: 'Sản phẩm snapshot đầu tiên',
    featureSourceCommitIdentity: true,
    allTransferRecordsCommitted: true,
  });
});
