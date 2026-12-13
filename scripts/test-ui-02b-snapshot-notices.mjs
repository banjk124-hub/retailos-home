import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import ts from 'typescript';

const home = readFileSync(new URL('../src/features/home/HomeScreen.tsx', import.meta.url), 'utf8');
const hook = readFileSync(new URL('../src/features/home/hooks/useHomeSnapshotNotices.ts', import.meta.url), 'utf8');
const homeDataHook = readFileSync(new URL('../src/features/home/hooks/useHomeSharedDataStatus.ts', import.meta.url), 'utf8');
const homeStatusRules = readFileSync(new URL('../src/features/home/sharedSnapshotStatusRules.ts', import.meta.url), 'utf8');
const seasonalDiagnostics = readFileSync(new URL('../src/features/seasonal/data/seasonalProcessorDiagnostics.ts', import.meta.url), 'utf8');
const seasonalCache = readFileSync(new URL('../src/features/seasonal/data/seasonalCatalogCache.ts', import.meta.url), 'utf8');
const seasonalSync = readFileSync(new URL('../src/features/seasonal/data/seasonalCatalogSync.ts', import.meta.url), 'utf8');


assert.match(home, /useHomeSnapshotNotices\(\)/);
assert.match(home, /useHomeSharedDataStatus\(\)/);
assert.match(home, /sharedSnapshotStatus\.label/);
assert.match(home, /seasonalCacheStatus\.label/);
assert.doesNotMatch(home, /home-command__snapshot--\$\{snapshotNoticeStatus\}/,
  'the legacy module-notice status must not drive the Shared Cache indicator');
assert.match(homeDataHook, /getCachedSnapshotDatasets\(SNAPSHOT_DATASET_IDS\)/);
assert.match(homeDataHook, /SHARED_DATASETS_UPDATED_EVENT/);
assert.match(homeDataHook, /SEASONAL_DERIVED_CACHE_UPDATED_EVENT/);
assert.match(homeDataHook, /SEASONAL_PROCESSOR_STATUS_UPDATED_EVENT/);
assert.match(homeDataHook, /getSeasonalCatalogMeta/);
assert.doesNotMatch(homeDataHook, /getSeasonalCatalogSnapshot/,
  'Home must read Seasonal metadata rather than scan all product rows.');
const seasonalMetaReaderStart = seasonalCache.indexOf('export async function getSeasonalCatalogMeta');
const seasonalMetaReaderEnd = seasonalCache.indexOf('export async function getSeasonalCatalogSnapshot', seasonalMetaReaderStart);
assert.ok(seasonalMetaReaderStart >= 0 && seasonalMetaReaderEnd > seasonalMetaReaderStart);
assert.match(seasonalCache.slice(seasonalMetaReaderStart, seasonalMetaReaderEnd), /ROW_STORE/);
assert.match(seasonalCache.slice(seasonalMetaReaderStart, seasonalMetaReaderEnd), /\.count\(\)/);
assert.doesNotMatch(seasonalCache.slice(seasonalMetaReaderStart, seasonalMetaReaderEnd), /getAll/,
  'Home metadata reads must not scan the full Seasonal row store.');
assert.doesNotMatch(homeDataHook, /getCachedModuleSnapshots|MODULE_SNAPSHOTS_UPDATED_EVENT/);
assert.match(homeStatusRules, /summarizeSharedSnapshotStatus/);
assert.match(homeStatusRules, /summarizeSeasonalCacheStatus/);
assert.match(seasonalDiagnostics, /retailos-seasonal-diagnostics/);
assert.match(seasonalDiagnostics, /SEASONAL_PROCESSOR_STATUS_UPDATED_EVENT/);
assert.match(seasonalSync, /SEASONAL_DERIVED_CACHE_UPDATED_EVENT/);
assert.doesNotMatch(seasonalDiagnostics, /supabase|cloudflare|fetch\(/i);
const statusRulesSource = readFileSync(new URL('../src/features/home/sharedSnapshotStatusRules.ts', import.meta.url), 'utf8');
const statusRulesCompiled = ts.transpileModule(statusRulesSource, {
  compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
}).outputText;
const statusRulesUrl = 'data:text/javascript;base64,' + Buffer.from(statusRulesCompiled).toString('base64');
const statusRules = await import(statusRulesUrl);
const expectedIds = ['ton-gia', 'thay-doi-gia', 'thung-lo', 'date', 'in-gia'];
const makeDataset = (datasetId, releaseId = 'release-13', snapshotDate = '2026-12-13') => ({
  moduleId: `dataset:${datasetId}`,
  datasetId,
  releaseId,
  snapshotDate,
  commitId: 'commit-' + releaseId,
  publishedAt: '2026-12-13T01:00:00.000Z',
  cachedAt: '2026-12-13T01:01:00.000Z',
  schemaVersion: '1',
  data: [],
});
assert.equal(statusRules.summarizeSharedSnapshotStatus([], expectedIds).state, 'empty');
assert.equal(statusRules.summarizeSharedSnapshotStatus(expectedIds.slice(0, 2).map((id) => makeDataset(id)), expectedIds).label, 'Shared Cache 2/5');
const completeDatasets = expectedIds.map((id) => makeDataset(id));
const completeStatus = statusRules.summarizeSharedSnapshotStatus(completeDatasets, expectedIds);
assert.equal(completeStatus.state, 'ready');
assert.equal(completeStatus.label, 'Shared Cache 5/5 · 13/12/2026');
const mixedStatus = statusRules.summarizeSharedSnapshotStatus(
  [...completeDatasets.slice(0, 4), makeDataset(expectedIds[4], 'release-12', '2026-12-12')],
  expectedIds,
);
assert.equal(mixedStatus.state, 'mixed');
const mixedCommitStatus = statusRules.summarizeSharedSnapshotStatus(
  [...completeDatasets.slice(0, 4), { ...makeDataset(expectedIds[4]), commitId: 'different-commit' }],
  expectedIds,
);
assert.equal(mixedCommitStatus.state, 'mixed');

const seasonalSnapshot = {
  releaseId: 'release-13',
  snapshotDate: '2026-12-13',
  sourceCommitId: 'commit-13',
  sourceSchemaVersion: '1',
  processorVersion: 1,
  rowCount: 7473,
};
const readyProcessor = {
  datasetId: 'ton-gia', state: 'ready', processorVersion: 1,
  lastAttemptAt: '2026-12-13T01:02:00.000Z', lastSuccessAt: '2026-12-13T01:02:01.000Z',
  sourceReleaseId: 'release-13', snapshotDate: '2026-12-13', sourceCommitId: 'commit-13',
  rowCount: 7473, consecutiveFailures: 0, updatedAt: '2026-12-13T01:02:01.000Z',
};
assert.equal(statusRules.summarizeSeasonalCacheStatus(seasonalSnapshot, readyProcessor).label, 'Seasonal 7.473 dòng');
const staleSeasonalStatus = statusRules.summarizeSeasonalCacheStatus(
  seasonalSnapshot,
  readyProcessor,
  false,
  { ...makeDataset('ton-gia'), commitId: 'new-ton-gia-commit' },
);
assert.equal(staleSeasonalStatus.state, 'stale');
const degradedProcessor = {
  ...readyProcessor, state: 'degraded', consecutiveFailures: 2,
  lastError: { code: 'SOURCE_ROW_INVALID', message: 'Dòng dữ liệu lỗi tại hàng 10.' },
};
const degradedStatus = statusRules.summarizeSeasonalCacheStatus(seasonalSnapshot, degradedProcessor);
assert.equal(degradedStatus.state, 'degraded');
assert.match(degradedStatus.detail, /SOURCE_ROW_INVALID/);
assert.equal(statusRules.summarizeSeasonalCacheStatus(undefined, { ...degradedProcessor, state: 'error' }, true).state, 'error');
assert.equal(statusRules.formatSnapshotDate('20261213'), '13/12/2026');


assert.doesNotMatch(home, /getCachedModuleSnapshots|MODULE_SNAPSHOTS_UPDATED_EVENT|setPriorityNotices|setSnapshotNoticeStatus/);
assert.match(hook, /getCachedModuleSnapshots\(HOME_NOTICE_MODULE_IDS\)/);
assert.match(hook, /calculateSnapshotNotices\(snapshots\)/);
assert.match(hook, /snapshots\.length === 0 \? 'empty' : 'ready'/);
assert.match(hook, /'unavailable'/);
assert.match(hook, /let latestRequestId = 0/);
assert.match(hook, /const requestId = \+\+latestRequestId/);
assert.equal((hook.match(/requestId !== latestRequestId/g) || []).length, 2,
  'both success and error paths must reject stale requests');
assert.match(hook, /latestRequestId \+= 1/);
assert.match(hook, /removeEventListener\(MODULE_SNAPSHOTS_UPDATED_EVENT/);

// Regression model: an older request resolving after a newer request must not
// be allowed to commit, and a rejected stale request must not replace status.
let latestRequestId = 0;
const commits = [];
const beginRequest = () => ++latestRequestId;
const commitIfCurrent = (id, value) => {
  if (id !== latestRequestId) return;
  commits.push(value);
};
const oldRequest = beginRequest();
const newRequest = beginRequest();
commitIfCurrent(newRequest, 'new-result');
commitIfCurrent(oldRequest, 'stale-result');
assert.deepEqual(commits, ['new-result']);

const rejectedOldRequest = beginRequest();
const currentRequest = beginRequest();
commitIfCurrent(currentRequest, 'current-result');
commitIfCurrent(rejectedOldRequest, 'stale-error-status');
assert.deepEqual(commits, ['new-result', 'current-result']);

console.log('UI-02B snapshot notice ownership, Shared Cache status and Seasonal diagnostics tests passed.');
