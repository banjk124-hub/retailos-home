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
const diagnostics = read("src/features/data/SnapshotDiagnosticsPanel.tsx");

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
assert.match(runtime, /dataset-verified/, "Runtime must report each validated dataset.");
assert.match(runtime, /dataDiagnostics.*=== ['"]1['"]/, "Diagnostics logging must require explicit opt-in.");
assert.match(diagnostics, /getCachedSnapshotDatasets/, "Diagnostics must inspect actual IndexedDB records.");
assert.match(cache, /getAllSnapshotTransferRecords/, "Diagnostics must inspect pending transfer journals even before the first active cache commit.");
assert.match(diagnostics, /getAllSnapshotTransferRecords/, "Diagnostics must inspect durable per-dataset transfer checkpoints.");
assert.match(diagnostics, /Transfer Journal/, "Diagnostics must expose the transfer journal for runtime acceptance.");
assert.match(diagnostics, /http-503-once/, "DEV diagnostics must support a one-shot simulated HTTP failure.");
assert.match(diagnostics, /checksum-corrupt-once/, "DEV diagnostics must support a one-shot checksum corruption test.");
assert.match(diagnostics, /FAULT_INJECTION_KEY/, "Fault injection must be controlled by a DEV-only diagnostic key.");
assert.match(runtime, /consumeSnapshotFault/, "Runtime must consume only explicitly queued diagnostic faults.");
assert.match(runtime, /Fault Injection: simulated HTTP 503/, "Runtime must support controlled one-shot HTTP failure.");
assert.match(runtime, /checksum-corrupt-once/, "Runtime must support controlled one-shot checksum corruption.");
assert.match(runtime, /pause-before-download-once/, "DEV QA must be able to hold a dataset at the pre-request boundary.");
assert.match(runtime, /pause-after-checkpoint-once/, "DEV QA must be able to interrupt after durable compressed bytes are checkpointed.");
assert.match(runtime, /dataset-paused-after-checkpoint/, "Checkpoint interruption must be observable to deterministic browser tests.");
assert.match(diagnostics, /Pause sau checkpoint/, "DEV diagnostics must expose the durable-checkpoint interruption scenario.");
assert.match(runtime, /waitForDiagnosticResume/, "A paused dataset must wait for an explicit operator resume.");
assert.match(runtime, /retailos:dev-snapshot-resume/, "The operator resume control must release a paused dataset.");
assert.match(runtime, /delay-10s-once/, "DEV QA must support a controlled artificial transfer delay.");
assert.match(runtime, /dataset-fetch-start/, "Diagnostics must distinguish actual dataset GET attempts.");
assert.match(runtime, /dataset-bytes-checkpointed/, "Diagnostics must expose the durable compressed-byte checkpoint boundary.");
assert.match(runtime, /controller\.signal\.aborted \|\| \(error instanceof DOMException && error\.name === 'AbortError'\)/, "An aborted transfer must not recreate a failed journal after cache reset.");
assert.match(diagnostics, /Pause trước GET/, "DEV diagnostics must expose a manual dataset pause control.");
assert.match(diagnostics, /Resume dataset đang pause/, "DEV diagnostics must expose a manual resume control.");
assert.match(diagnostics, /Delay 10 giây/, "DEV diagnostics must expose an artificial delay control.");

assert.match(diagnostics, /record\.data\.length - 1/, "Diagnostics must count rows from persisted payloads.");
assert.match(diagnostics, /dataDiagnostics.*=== ['"]1['"]/, "Diagnostics panel must be hidden unless explicitly enabled.");
assert.match(app, /SnapshotDiagnosticsPanel/, "DEV diagnostics panel must be mounted in the authenticated app.");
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

assert.match(diagnostics, /MODULE_SNAPSHOTS_UPDATED_EVENT/, "Diagnostics must subscribe to the committed Shared Cache update event.");
assert.match(diagnostics, /addEventListener\(MODULE_SNAPSHOTS_UPDATED_EVENT/, "Diagnostics must refresh IndexedDB automatically after a cache commit.");
assert.match(diagnostics, /removeEventListener\(MODULE_SNAPSHOTS_UPDATED_EVENT/, "Diagnostics must remove its cache listener on unmount.");
assert.match(diagnostics, /inspectSequence = useRef\(0\)/, "Overlapping cache inspections must not allow an older read to overwrite a newer read.");
assert.match(diagnostics, /Release ID/, "Diagnostics must show the actual active release ID for each dataset.");
assert.match(diagnostics, /Cached at/, "Diagnostics must show when each active dataset record was written.");
assert.match(diagnostics, /dataset:\{id\}/, "Diagnostics must identify the stable active key for each source dataset.");
assert.match(diagnostics, /min\(1100px, calc\(100vw - 32px\)\)/, "DEV diagnostics workspace must use a wide responsive layout.");
assert.match(diagnostics, /maxHeight: '88vh'/, "DEV diagnostics workspace must use most of the available viewport height.");
assert.match(diagnostics, /min\(360px, 38vh\)/, "Runtime event history must have enough vertical space for inspection.");
assert.match(cache, /moduleId: datasetCacheKey\(dataset\.datasetId\)/, "A new release must replace the active record at the same dataset key.");
assert.match(cache, /store\.put\(record\)/, "Shared dataset activation must use IndexedDB put semantics on the stable key.");
assert.match(cache, /withTransaction<void>\('readwrite'[\s\S]*store\.put\(record\)/, "All active dataset replacements must remain in one read-write transaction.");


assert.match(cache, /store\.getAllKeys\(\)/, "Scoped cache reset must enumerate keys without mutating an active cursor.");
assert.match(cache, /runSnapshotDp02IntegritySuite/, "DEV must expose an offline IndexedDB integrity suite.");
assert.match(cache, /qa:\' \+ runId/, "Integrity fixtures must use a unique isolated QA namespace.");
assert.match(cache, /Atomic rollback/, "Integrity suite must verify IndexedDB transaction rollback.");
assert.match(cache, /Unrelated cache preserved/, "Integrity suite must verify unrelated Feature cache records survive QA cleanup.");
assert.match(diagnostics, /Chạy DP-02 Integrity Test/, "Diagnostics must expose a one-click offline integrity test.");
assert.match(diagnostics, /runSnapshotDp02IntegritySuite\(\)/, "Panel must execute the isolated IndexedDB integrity suite.");
assert.match(cache, /clearSharedSnapshotCache/, "DEV QA must expose a dedicated Shared Snapshot cache reset operation.");
assert.match(cache, /activeKeys\.has\(key\)/, "Cache reset must remove only the five active shared dataset keys.");
assert.match(cache, /key\.startsWith\('transfer:'\)/, "Cache reset must remove transfer journals so a same-release download can start fresh.");
assert.match(cache, /MODULE_SNAPSHOTS_UPDATED_EVENT/, "Cache reset must notify diagnostics to re-read IndexedDB.");
assert.match(cache, /retailos:snapshot-cache-reset/, "Cache reset must request runtime release rediscovery.");
assert.match(cache, /SNAPSHOT_DATASET_IDS\.map\(\(datasetId\) => datasetCacheKey\(datasetId\)\)/, "Cache reset scope must be limited to the shared source datasets.");
assert.match(diagnostics, /Reset Snapshot Cache/, "DEV diagnostics must expose the snapshot cache reset control.");
assert.match(diagnostics, /window\.confirm/, "Snapshot cache reset must require explicit user confirmation.");
assert.match(diagnostics, /clearSharedSnapshotCache\(\)/, "Diagnostics must invoke the scoped cache reset operation.");
assert.match(runtime, /retailos:snapshot-cache-reset/, "Runtime must listen for local cache reset requests.");
assert.match(runtime, /release-restart-after-cache-reset/, "Runtime must restart cleanly when a cache reset aborts an active transfer.");
assert.match(runtime, /if \(pendingRelease && retryTimer === null && !stopped\)[\s\S]*queueMicrotask\(\(\) => \{ void processPendingRelease\(\); \}\)/, "A release queued during reset/abort must be drained after the active processor exits.");

console.log("RetailOS shared snapshot cache, publisher boundary and non-UI consumer contracts passed.");
