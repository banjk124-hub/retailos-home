import { createHash } from 'node:crypto';
import { gzipSync } from 'node:zlib';
import { expect, test, type Page, type WebSocketRoute } from '@playwright/test';
import { seedAuthenticatedSession } from './auth-fixtures';

const DATA_API = 'https://retailos-data-dev.go-retailos.workers.dev';
const RELEASE_A = '20261210-0123456789abcdef';
const RELEASE_B = '20261210-fedcba9876543210';
const SNAPSHOT_DATE = '2026-12-10';
const DATASETS = ['ton-gia', 'thay-doi-gia', 'thung-lo', 'date', 'in-gia'] as const;
type DatasetId = typeof DATASETS[number];

const HEADERS: Record<DatasetId, string[]> = {
  'ton-gia': ['NGUỒN', 'GOLDCODE', 'TÊN SẢN PHẨM', 'BARCODE', 'TỒN', 'GIÁ BÁN', 'NGÀY CẬP NHẬT', 'THÔNG TIN', 'ẢNH BARCODE', 'BANNER', 'GIÁ BÁN HIỂN THỊ'],
  'thay-doi-gia': ['GOLDCODE', 'BARCODE', 'TÊN SẢN PHẨM', 'GIÁ CŨ', 'GIÁ MỚI', 'NGÀY', 'PRICE_TYPE', 'SOURCE'],
  'thung-lo': ['CG', 'BARCODE', 'TÊN', 'GIÁ', 'GIÁ BÁN HIỆN TẠI', 'NGÀY CẬP NHẬT'],
  date: ['GOLDCODE', 'BARCODE', 'TÊN SẢN PHẨM', 'DATE', 'SL', 'NGÀY CẦN BÁO', 'CẢNH BÁO'],
  'in-gia': ['STT', 'BARCODE', 'NGÀY', 'ID'],
};

function makePayload(datasetId: DatasetId, releaseId: string, malformedHeader = false) {
  const headers = [...HEADERS[datasetId]];
  if (malformedHeader) headers[0] = 'INVALID_HEADER';
  const row = headers.map((_, index) => index === 0 ? releaseId : 'QA-' + datasetId + '-' + index);
  return gzipSync(Buffer.from(JSON.stringify([headers, row])));
}

function makeRelease(releaseId: string, malformedDataset?: DatasetId) {
  const bytes = Object.fromEntries(DATASETS.map((id) => [id, makePayload(id, releaseId, id === malformedDataset)])) as Record<DatasetId, Buffer>;
  const datasets = Object.fromEntries(DATASETS.map((id) => [id, {
    rows: 1,
    columns: HEADERS[id].length,
    sha256: createHash('sha256').update(bytes[id]).digest('hex'),
  }])) as Record<DatasetId, { rows: number; columns: number; sha256: string }>;
  return {
    message: {
      type: 'snapshot.release',
      schemaVersion: 1,
      releaseId,
      snapshotDate: SNAPSHOT_DATE,
      publishedAt: new Date().toISOString(),
      datasets,
    },
    bytes,
  };
}

async function readDiagnostics(page: Page) {
  return page.evaluate(() => {
    try { return JSON.parse(localStorage.getItem('retailos:dev-snapshot-diagnostics:v1') || '[]') as Array<{ stage: string; detail?: string }>; }
    catch { return []; }
  });
}

async function readCache(page: Page) {
  return page.evaluate(() => new Promise<Array<Record<string, unknown>>>((resolve, reject) => {
    const request = indexedDB.open('retailos-module-data', 1);
    request.onerror = () => reject(request.error);
    request.onsuccess = () => {
      const db = request.result;
      const tx = db.transaction('snapshots', 'readonly');
      const get = tx.objectStore('snapshots').getAll();
      get.onsuccess = () => { resolve(get.result as Array<Record<string, unknown>>); db.close(); };
      get.onerror = () => { reject(get.error); db.close(); };
    };
  }));
}

async function waitForStage(page: Page, stage: string, timeout = 20_000, detailIncludes?: string) {
  await expect.poll(async () => (await readDiagnostics(page)).some((event) => event.stage === stage && (!detailIncludes || event.detail?.includes(detailIncludes))), { timeout }).toBe(true);
}

async function setupRuntime(
  page: Page,
  initialRelease: ReturnType<typeof makeRelease>,
  fault?: { mode: string; datasetId: DatasetId },
) {
  const counts = new Map<string, number>();
  let activeSocket: WebSocketRoute | null = null;

  if (fault) {
    await page.addInitScript((value) => {
      localStorage.setItem('retailos:dev-snapshot-fault:v1', JSON.stringify(value));
    }, fault);
  }
  await seedAuthenticatedSession(page, 'owner');

  await page.route('**/v1/ws-check', (route) => route.fulfill({
    status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true }),
  }));
  await page.routeWebSocket(DATA_API + '/ws', (socket) => {
    activeSocket = socket;
    socket.send(JSON.stringify(initialRelease.message));
  });
  await page.route('**/v1/datasets/**', async (route) => {
    const url = new URL(route.request().url());
    const parts = url.pathname.split('/');
    const releaseId = parts.at(-2) || '';
    const datasetId = parts.at(-1) as DatasetId;
    const key = releaseId + ':' + datasetId;
    counts.set(key, (counts.get(key) || 0) + 1);
    const fixture = releaseId === initialRelease.message.releaseId ? initialRelease : null;
    if (!fixture || !DATASETS.includes(datasetId)) {
      await route.fulfill({ status: 404, body: 'unknown QA fixture' });
      return;
    }
    await route.fulfill({
      status: 200,
      contentType: 'application/gzip',
      headers: { 'x-dataset-sha256': fixture.message.datasets[datasetId].sha256 },
      body: fixture.bytes[datasetId],
    });
  });

  await page.goto('/?dataDiagnostics=1', { waitUntil: 'domcontentloaded' });
  await expect(page.getByRole('button', { name: /DEV · Snapshot diagnostics/ })).toBeVisible();
  return {
    counts,
    sendRelease: (release: ReturnType<typeof makeRelease>) => {
      if (!activeSocket) throw new Error('The fake Durable Object WebSocket has not connected.');
      activeSocket.send(JSON.stringify(release.message));
    },
    setEndpointFixture: async (release: ReturnType<typeof makeRelease>) => {
      // Route handler reads this map to serve the additional synthetic release.
      endpointFixtures.set(release.message.releaseId, release);
    },
  };
}

const endpointFixtures = new Map<string, ReturnType<typeof makeRelease>>();

test.beforeEach(async ({ page }) => {
  await page.goto('about:blank');
  await page.evaluate(() => new Promise<void>((resolve, reject) => {
    const request = indexedDB.deleteDatabase('retailos-module-data');
    request.onsuccess = () => resolve();
    request.onerror = () => reject(request.error);
    request.onblocked = () => reject(new Error('IndexedDB delete blocked by an existing test page.'));
  }));
  endpointFixtures.clear();
});

test('synthetic release runs through gzip, SHA-256, schema, checkpoint, atomic cache commit and read-back', async ({ page }) => {
  const fixture = makeRelease(RELEASE_A);
  const run = await setupRuntime(page, fixture);
  await waitForStage(page, 'transfer-journal-committed');
  const records = await readCache(page);
  const active = records.filter((record) => String(record.moduleId).startsWith('dataset:'));
  const journal = records.filter((record) => String(record.moduleId).startsWith('transfer:'));
  expect(active).toHaveLength(5);
  expect(active.every((record) => record.releaseId === RELEASE_A)).toBe(true);
  expect(active.every((record) => Array.isArray(record.data) && (record.data as unknown[][]).length === 2)).toBe(true);
  expect(journal).toHaveLength(5);
  expect(journal.every((record) => record.status === 'committed' && !('bytes' in record))).toBe(true);
  expect(DATASETS.every((id) => run.counts.get(RELEASE_A + ':' + id) === 1)).toBe(true);
  expect((await readDiagnostics(page)).some((event) => event.stage === 'indexeddb-readback-verified')).toBe(true);
});

test('a real HTTP 503 on one dataset retries only that dataset and never exposes a mixed active release', async ({ page }) => {
  const releaseA = makeRelease(RELEASE_A);
  const releaseB = makeRelease(RELEASE_B);
  const run = await setupRuntime(page, releaseA);
  await waitForStage(page, 'transfer-journal-committed');

  // Register the second release fixture and make the first request for thung-lo fail.
  endpointFixtures.set(RELEASE_B, releaseB);
  let failedOnce = false;
  await page.route('**/v1/datasets/' + RELEASE_B + '/thung-lo', async (route) => {
    if (!failedOnce) {
      failedOnce = true;
      await route.fulfill({ status: 503, contentType: 'application/json', body: JSON.stringify({ error: 'synthetic upstream unavailable' }) });
      return;
    }
    await route.fulfill({
      status: 200, contentType: 'application/gzip',
      headers: { 'x-dataset-sha256': releaseB.message.datasets['thung-lo'].sha256 },
      body: releaseB.bytes['thung-lo'],
    });
  });
  await page.route('**/v1/datasets/' + RELEASE_B + '/*', async (route) => {
    const id = new URL(route.request().url()).pathname.split('/').at(-1) as DatasetId;
    if (id === 'thung-lo') return route.fallback();
    await route.fulfill({
      status: 200, contentType: 'application/gzip',
      headers: { 'x-dataset-sha256': releaseB.message.datasets[id].sha256 },
      body: releaseB.bytes[id],
    });
  });
  run.sendRelease(releaseB);
  await waitForStage(page, 'release-failed');
  const duringFailure = await readCache(page);
  const activeDuringFailure = duringFailure.filter((record) => String(record.moduleId).startsWith('dataset:'));
  expect(activeDuringFailure).toHaveLength(5);
  expect(activeDuringFailure.every((record) => record.releaseId === RELEASE_A)).toBe(true);

  await waitForStage(page, 'transfer-journal-committed', 25_000, RELEASE_B);
  const finalRecords = await readCache(page);
  const finalActive = finalRecords.filter((record) => String(record.moduleId).startsWith('dataset:'));
  expect(finalActive).toHaveLength(5);
  expect(finalActive.every((record) => record.releaseId === RELEASE_B)).toBe(true);
  expect(failedOnce).toBe(true);
});

test('corrupted compressed bytes fail SHA-256 and are downloaded again before commit', async ({ page }) => {
  const fixture = makeRelease(RELEASE_A);
  const run = await setupRuntime(page, fixture, { mode: 'checksum-corrupt-once', datasetId: 'ton-gia' });
  await waitForStage(page, 'transfer-journal-committed', 25_000);
  expect(run.counts.get(RELEASE_A + ':ton-gia')).toBe(2);
  for (const id of DATASETS.filter((value) => value !== 'ton-gia')) {
    expect(run.counts.get(RELEASE_A + ':' + id)).toBe(1);
  }
  const events = await readDiagnostics(page);
  expect(events.some((event) => event.stage === 'dataset-transfer-failed' && event.detail?.includes('Checksum không khớp'))).toBe(true);
  const journal = (await readCache(page)).filter((record) => String(record.moduleId).startsWith('transfer:'));
  expect(journal.every((record) => record.status === 'committed' && !('bytes' in record))).toBe(true);
});

test('reload after durable downloaded checkpoint reuses staged bytes without a second GET', async ({ page }) => {
  const fixture = makeRelease(RELEASE_A);
  const run = await setupRuntime(page, fixture, { mode: 'pause-after-checkpoint-once', datasetId: 'ton-gia' });
  await waitForStage(page, 'dataset-paused-after-checkpoint');
  const staged = (await readCache(page)).find((record) => record.moduleId === 'transfer:' + RELEASE_A + ':ton-gia');
  expect(staged?.status).toBe('downloaded');
  expect(staged?.bytes).toBeTruthy();

  await page.reload({ waitUntil: 'domcontentloaded' });
  await waitForStage(page, 'transfer-journal-committed', 20_000);
  expect(run.counts.get(RELEASE_A + ':ton-gia')).toBe(1);
  expect(DATASETS.every((id) => run.counts.get(RELEASE_A + ':' + id) === 1)).toBe(true);
  const events = await readDiagnostics(page);
  expect(events.some((event) => event.stage === 'dataset-resumed' && event.detail?.startsWith('ton-gia'))).toBe(true);
});

test('reset during a paused transfer clears only Snapshot keys and rediscovers latest release', async ({ page }) => {
  const fixture = makeRelease(RELEASE_A);
  const run = await setupRuntime(page, fixture, { mode: 'pause-before-download-once', datasetId: 'ton-gia' });
  await waitForStage(page, 'dataset-paused-before-download');
  await page.getByRole('button', { name: /DEV · Snapshot diagnostics/ }).click();
  page.once('dialog', (dialog) => dialog.accept());
  await page.getByRole('button', { name: 'Reset Snapshot Cache' }).click();
  await waitForStage(page, 'transfer-journal-committed', 25_000);

  const records = await readCache(page);
  const active = records.filter((record) => String(record.moduleId).startsWith('dataset:'));
  const journals = records.filter((record) => String(record.moduleId).startsWith('transfer:'));
  expect(active).toHaveLength(5);
  expect(active.every((record) => record.releaseId === RELEASE_A)).toBe(true);
  expect(journals).toHaveLength(5);
  expect(journals.every((record) => record.status === 'committed')).toBe(true);
  expect(run.counts.get(RELEASE_A + ':ton-gia')).toBe(1);
  expect(DATASETS.filter((id) => id !== 'ton-gia').every((id) => run.counts.get(RELEASE_A + ':' + id) === 2)).toBe(true);
  const events = await readDiagnostics(page);
  expect(events.some((event) => event.stage === 'release-restart-after-cache-reset')).toBe(true);
});

test('invalid dataset header blocks activation of an incomplete release', async ({ page }) => {
  const fixture = makeRelease(RELEASE_A, 'thay-doi-gia');
  await setupRuntime(page, fixture);
  await waitForStage(page, 'release-failed');
  const records = await readCache(page);
  expect(records.filter((record) => String(record.moduleId).startsWith('dataset:'))).toHaveLength(0);
  const badJournal = records.find((record) => record.moduleId === 'transfer:' + RELEASE_A + ':thay-doi-gia');
  expect(badJournal?.status).toBe('failed');
  expect(badJournal?.lastError).toContain('Header dataset thay-doi-gia không khớp nguồn');
});
