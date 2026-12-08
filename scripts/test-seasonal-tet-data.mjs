import assert from "node:assert/strict";
import fs from "node:fs";

const read = (path) => fs.readFileSync(path, "utf8");
const contract = read("src/shared/contracts/moduleSnapshot.ts");
const cache = read("src/features/data/moduleDataService.ts");
const runtime = read("src/features/data/snapshotReleaseRuntime.ts");
const app = read("src/App.tsx");
const seasonal = read("src/features/seasonal/TetSeasonalPage.tsx");
const worker = read("workers/retailos-data/index.js");
const publisher = read("scripts/STEP_7_SNAPSHOT_PUBLISHER.gs");

for (const datasetId of ["ton-gia", "thay-doi-gia", "thung-lo", "date", "in-gia"]) {
  assert.ok(contract.includes("'" + datasetId + "'"), "Shared contract must declare " + datasetId);
  assert.ok(cache.includes("'" + datasetId + "'"), "Shared cache must allow " + datasetId);
}
assert.match(cache, /DATABASE_VERSION = 1/);
assert.match(cache, /datasetCacheKey = \(datasetId: SnapshotDatasetId\): CachedSnapshotDataset\['moduleId'\] =>/);
assert.match(cache, /commitSnapshotDatasets/);
assert.match(cache, /withTransaction<void>\('readwrite'[\s\S]*store\.put\(record\)/);
assert.match(cache, /moduleIds\.has\(record\.moduleId\)/, "Logout must preserve shared snapshot datasets.");
assert.match(runtime, /new WebSocket/);
assert.match(runtime, /retailos-snapshot-v1/);
assert.doesNotMatch(runtime, /setInterval\s*\(/, "Snapshot runtime must not poll.");
assert.match(runtime, /commitSnapshotDatasets\(/);
assert.match(app, /startSnapshotReleaseRuntime/);
assert.match(seasonal, /getCachedSnapshotDatasets/);
assert.match(seasonal, /MODULE_SNAPSHOTS_UPDATED_EVENT/);
assert.match(worker, /class SnapshotHub/);
assert.match(worker, /env\.SNAPSHOTS\.put/);
assert.match(worker, /env\.SNAPSHOT_HUB/);
assert.match(publisher, /run_STEP7_PUBLISH_SNAPSHOT/);
assert.match(publisher, /Utilities\.gzip/);
assert.doesNotMatch(publisher, /PUBLISH_SECRET\s*=\s*["']/);

console.log("Seasonal Tết snapshot data contracts passed.");