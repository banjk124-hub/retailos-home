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
  assert.ok(cache.includes("'" + datasetId + "'"), "Initial release adapter must include " + datasetId);
  if (datasetId === "date") assert.match(runtime, /\bdate:\s*\[/, "Release runtime must validate date");
  else assert.ok(runtime.includes('"' + datasetId + '"'), "Release runtime must validate " + datasetId);
  assert.ok(publisher.includes('"' + datasetId + '"'), "Publisher must publish " + datasetId);
}
assert.match(contract, /SnapshotDatasetId = string/);
assert.match(contract, /data: unknown/);
assert.match(cache, /DATABASE_VERSION = 1/);
assert.match(cache, /datasetCacheKey = \(datasetId: SnapshotDatasetId\): CachedSnapshotDataset\['moduleId'\] =>/);
assert.match(cache, /commitSharedSnapshotDatasets/);
assert.match(cache, /getCachedSnapshotDataset/);
assert.match(cache, /commitSnapshotDatasets/);
assert.match(cache, /SnapshotTransferStatus = 'pending' \| 'downloading' \| 'downloaded' \| 'verified' \| 'committed' \| 'failed'/);
assert.match(cache, /transferCacheKey = \(releaseId: string, datasetId: SnapshotDatasetId\)/);
assert.match(cache, /getSnapshotTransferRecords/);
assert.match(cache, /putSnapshotTransferRecord/);
assert.match(cache, /putSnapshotTransferRecords/);
assert.match(cache, /markSnapshotTransfersCommitted/);
assert.match(cache, /DATABASE_VERSION = 1/, "DP-02 must preserve the existing IndexedDB schema version.");
assert.match(runtime, /getSnapshotTransferRecords\(release\.releaseId, SNAPSHOT_DATASET_IDS\)/);
assert.match(runtime, /Promise\.allSettled\(SNAPSHOT_DATASET_IDS\.map/, "Retry must wait for all dataset tasks to settle before starting another batch.");
assert.match(runtime, /status: "pending"/, "Transfer checkpoints must be initialized before dataset requests.");
assert.match(runtime, /putSnapshotTransferRecords\(pendingCheckpoints\)/, "Initial pending checkpoints must be batched into one IndexedDB transaction.");
assert.match(runtime, /status: "downloading"/);
assert.match(runtime, /status: "downloaded"/);
assert.match(runtime, /status: "verified"/);
assert.match(runtime, /checkpoint\.bytes instanceof ArrayBuffer/, "Restart must reuse persisted compressed dataset bytes.");
assert.match(runtime, /await persist\(\{ status: "downloaded", bytes: compressed \}\);[\s\S]*decodeDataset\(datasetId, compressed, metadata\)/,
  "Downloaded bytes must be durable before decompression/schema validation.");
assert.match(runtime, /markSnapshotTransfersCommitted\(release\.releaseId, SNAPSHOT_DATASET_IDS\)/,
  "Temporary transfer bytes must be released only after Shared Cache read-back.");

assert.match(cache, /withTransaction<void>\('readwrite'[\s\S]*store\.put\(record\)/);
assert.match(cache, /moduleIds\.has\(record\.moduleId\)/, "Logout must preserve shared snapshot datasets.");
assert.match(runtime, /new WebSocket\(endpoint, \[APP_PROTOCOL, "bearer\." \+ token\]\)/, "Snapshot runtime must use the authenticated MAIN WebSocket channel.");
assert.match(runtime, /scheduleReconnect/, "Snapshot runtime must recover a lost WebSocket connection.");
assert.match(runtime, /pendingRelease/, "Snapshot runtime must queue and process release signals.");
assert.match(worker, /url\.pathname === "\/ws"/, "Worker must retain the authenticated WebSocket route.");
assert.match(worker, /server\.send\(JSON\.stringify\(latest\)\)/, "Durable Object must send its persisted latest release on connect.");
assert.doesNotMatch(runtime, /\/v1\/latest/, "Runtime must not perform repeated HTTP latest-release discovery.");
assert.doesNotMatch(worker, /url\.pathname === "\/v1\/latest"/, "Worker must not expose the unused HTTP discovery route.");
assert.doesNotMatch(runtime, /setInterval\s*\(/, "Snapshot runtime must not poll.");
assert.match(runtime, /commitSnapshotDatasets\(/);
assert.match(app, /startSnapshotReleaseRuntime/);
assert.doesNotMatch(seasonal, /getCachedSnapshotDatasets|SNAPSHOT_DATASET_IDS|SHARED LOCAL CACHE|tet-data-panel/,
  "Seasonal must not expose technical data readiness before business requirements are defined.");
assert.match(runtime, /indexeddb-readback-verified/, "Runtime must read back and verify the committed cache.");
assert.match(runtime, /consumeSnapshotFault/, "Runtime must consume only explicitly queued diagnostic faults.");
assert.match(runtime, /Fault Injection: simulated HTTP 503/, "Runtime must support controlled one-shot HTTP failure.");
assert.match(runtime, /checksum-corrupt-once/, "Runtime must support controlled one-shot checksum corruption.");
assert.match(runtime, /pause-before-download-once/, "DEV QA must be able to hold a dataset at the pre-request boundary.");
assert.match(runtime, /waitForDiagnosticResume/, "A paused dataset must wait for an explicit operator resume.");
assert.match(runtime, /retailos:dev-snapshot-resume/, "The operator resume control must release a paused dataset.");
assert.match(runtime, /delay-10s-once/, "DEV QA must support a controlled artificial transfer delay.");
assert.match(runtime, /dataset-fetch-start/, "Diagnostics must distinguish actual dataset GET attempts.");
assert.match(runtime, /dataset-bytes-checkpointed/, "Diagnostics must expose the durable compressed-byte checkpoint boundary.");
assert.match(runtime, /controller\.signal\.aborted \|\| \(error instanceof DOMException && error\.name === 'AbortError'\)/, "An aborted transfer must not recreate a failed journal after cache reset.");

assert.match(worker, /class SnapshotHub/);
assert.match(worker, /env\.SNAPSHOTS\.put/);
assert.match(worker, /env\.SNAPSHOT_HUB/);
assert.match(publisher, /run_STEP7_PUBLISH_SNAPSHOT/);
assert.match(publisher, /Utilities\.gzip/);
assert.match(publisher, /R7_SOURCE_SPREADSHEET_ID = "1OfnElk3tkMb1tEgnHhKc9RikNtN3mosNvEy60CncgtM"/);
assert.match(publisher, /SpreadsheetApp\.openById\(R7_SOURCE_SPREADSHEET_ID\)/);
assert.doesNotMatch(publisher, /ID_TON_GIA3/, "STEP7 must not depend on a global declared in another project file.");
assert.doesNotMatch(publisher, /PUBLISH_SECRET\s*=\s*["']/);

assert.match(runtime, /document\.visibilityState === "visible"/, "Foreground recovery must reconnect only when the WebSocket is missing or closed.");
assert.match(runtime, /getCachedSnapshotDatasets\(SNAPSHOT_DATASET_IDS\)/, "Runtime must compare discovered release against local cache.");

assert.match(cache, /moduleId: datasetCacheKey\(dataset\.datasetId\)/, "A new release must replace the active record at the same dataset key.");
assert.match(cache, /store\.put\(record\)/, "Shared dataset activation must use IndexedDB put semantics on the stable key.");
assert.match(cache, /withTransaction<void>\('readwrite'[\s\S]*store\.put\(record\)/, "All active dataset replacements must remain in one read-write transaction.");

assert.match(cache, /store\.getAllKeys\(\)/, "Scoped cache reset must enumerate keys without mutating an active cursor.");
assert.match(cache, /qa:\' \+ runId/, "Integrity fixtures must use a unique isolated QA namespace.");
assert.match(cache, /activeKeys\.has\(key\)/, "Cache reset must remove only the five active shared dataset keys.");
assert.match(cache, /key\.startsWith\('transfer:'\)/, "Cache reset must remove transfer journals so a same-release download can start fresh.");
assert.match(cache, /SNAPSHOT_DATASET_IDS\.map\(\(datasetId\) => datasetCacheKey\(datasetId\)\)/, "Cache reset scope must be limited to the shared source datasets.");
assert.match(runtime, /if \(pendingRelease && retryTimer === null && !stopped\)[\s\S]*queueMicrotask\(\(\) => \{ void processPendingRelease\(\); \}\)/, "A release queued during reset/abort must be drained after the active processor exits.");

console.log("RetailOS shared snapshot cache, publisher boundary and non-UI consumer contracts passed.");
