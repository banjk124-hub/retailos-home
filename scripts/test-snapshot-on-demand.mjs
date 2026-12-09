import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const runtime = await readFile(new URL('../src/features/data/snapshotReleaseRuntime.ts', import.meta.url), 'utf8');
const cacheService = await readFile(new URL('../src/features/data/moduleDataService.ts', import.meta.url), 'utf8');

assert.match(runtime, /getCachedSnapshotDatasets\(SNAPSHOT_DATASET_IDS\)/,
  'runtime must inspect the shared IndexedDB cache before contacting Cloudflare');
assert.match(runtime, /if \(isCompleteSnapshotCache\(cached\)\)/,
  'a complete five-dataset cache must short-circuit remote release discovery');
assert.match(runtime, /Cloud check skipped/,
  'diagnostics must distinguish local cache reuse from a remote check');
assert.match(runtime, /one-shot release check required/,
  'only an incomplete cache may trigger a remote release check');
assert.match(runtime, /connectionTimeoutTimer = window\.setTimeout/,
  'the release signal connection must have a bounded lifetime');
assert.match(runtime, /closeSocket\("Snapshot cache ready"\)/,
  'the WebSocket must close after the shared cache is hydrated');
assert.doesNotMatch(runtime, /scheduleReconnect|RECONNECT_BASE_MS|RECONNECT_MAX_MS/,
  'the runtime must not maintain an automatic reconnect loop');
assert.match(runtime, /document\.visibilityState === "visible"/,
  'an incomplete cache may retry a one-shot check when the app returns to foreground');
assert.match(runtime, /await commitSnapshotDatasets\(release\.releaseId, release\.snapshotDate, datasets\)/,
  'verified datasets must be committed through the existing shared-cache transaction');
assert.match(cacheService, /await withTransaction<void>\('readwrite'/,
  'shared datasets must retain the existing atomic IndexedDB write transaction');
assert.match(runtime, /indexeddb-readback-verified/,
  'the runtime must verify persisted data before considering hydration complete');

console.log('Snapshot on-demand cache hydration and bounded connection contract tests passed.');
