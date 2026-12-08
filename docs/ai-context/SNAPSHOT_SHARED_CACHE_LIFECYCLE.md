# RetailOS Snapshot, Shared Cache & Feature Processing Lifecycle

**Status:** Architecture audit and target contract  
**Scope:** Snapshot Publisher, Cloudflare Data Worker / SnapshotHub, device delivery, IndexedDB Shared Cache, feature processing and feature-owned caches  
**Related standards:** `PCR-01_PROGRESSIVE_CONTENT_REVEAL.md`, `PWA_RUNTIME_RELEASE.md`  
**Audit baseline:** repository `main` at merge commit `8bbc6b7374d042055688a9938ceb7d7fd5c8bce7`; PR #322 is a separate, unmerged proposal and is not part of this baseline.

> This document separates verified implementation from the intended architecture. A target behavior described below is not considered implemented until source, tests and runtime evidence prove it.

## 1. Architectural intent

RetailOS data delivery is event-driven from Cloud to device, then locally orchestrated from Shared Cache to feature consumers. It is not a permanently connected client and it is not a one-time download that never checks for newer data.

There are three independent lifecycles:

1. **Cloud Snapshot Lifecycle** — publish immutable datasets, commit a complete manifest, identify the latest release and notify devices that a newer release exists.
2. **Device Shared Cache Lifecycle** — receive or discover the latest release, download only missing/changed data, verify it, atomically commit it to the shared local store, and acknowledge the committed release.
3. **Feature Processing / Feature Cache Lifecycle** — features declare which datasets and versions they depend on, read shared data locally, compute independently, persist their own outputs and resume incomplete work without restarting completed work.

The Cloud owns source publication and release identity. It does not own feature calculations. Shared Cache owns reusable source data. A feature owns its derived outputs and business workflow state.

## 2. Required end-to-end lifecycle

### 2.1 Cloud publishes and signals

1. Publisher uploads immutable dataset objects.
2. Publisher commits a manifest only after all required objects and metadata are verified.
3. Manifest identifies each dataset and its release/version, checksum, dimensions, schema and update policy.
4. Cloud advances a durable latest-release pointer only after successful commit.
5. Cloud signals connected devices that a newer release is available.
6. Devices that are offline or not running the app must be able to discover the latest committed release when they next become active. A missed live signal must never lose the update.

A signal is a notification, not the data payload and not proof of delivery. The manifest/latest-release endpoint is the source of truth. Notifications may be duplicated, delayed or missed; clients must be idempotent.

### 2.2 Device receives, downloads and commits

1. On app startup/resume, inspect local synchronization state and Shared Cache.
2. If a newer Cloud release is known or discovered, compare its manifest with the committed local manifest.
3. Download only datasets that are missing or whose version/checksum differs. Do not download an unchanged dataset just because another dataset changed.
4. Persist download progress/checkpoints at dataset and, where supported, chunk/range level. A restart resumes verified work; it does not blindly restart the whole release.
5. Verify compressed bytes, checksum, decompressed payload, schema/header, dimensions and row structure before making data visible.
6. Stage the candidate release separately from the currently committed release.
7. Commit the new manifest and dataset pointers atomically only when the required release set is complete and verified. Preserve the previous valid cache until then.
8. Persist a device acknowledgement containing release ID and committed dataset versions only after IndexedDB transaction completion and read-back verification.
9. Close the delivery connection after the release check / transfer / acknowledgement is complete. No permanent WebSocket is required.

A partial download is not a committed release. Consumers must continue using the last complete committed Shared Cache until the candidate is ready.

### 2.3 Feature processing and derived caches

After a Shared Cache commit, the local data coordinator publishes a versioned event such as `shared-cache:release-committed`, including release ID, changed dataset IDs and schema versions.

Each feature declares a dependency contract:

- feature ID and processing version;
- required source dataset IDs;
- compatible source schema/version range;
- output cache IDs (one feature may own multiple caches);
- invalidation/recalculation policy;
- checkpoint identity and resumability rules.

The coordinator schedules only features whose dependencies changed or whose outputs are missing/invalid. Features read the Shared Cache directly; they do not download source data independently.

A feature may produce multiple caches for distinct business purposes. Example: a Stocktake feature may have a read/display projection and a separate stocktake working dataset. These are not interchangeable and must have separate identities, ownership and invalidation rules.

Feature output records must identify the input release/dataset versions and processing version used to produce them. This allows the runtime to determine whether an output is reusable or stale without recalculating everything.

## 3. Connection and notification policy

The target policy is **event-driven, short-lived delivery**, not an always-open WebSocket.

- While the app is active, a device may use a short-lived authenticated connection to receive a release signal and then close it after synchronization.
- When the app is not active, use a supported push mechanism if implemented and available. A Web Push notification / Service Worker push event is a candidate; browser background execution is not guaranteed and must not be assumed.
- If background push is unavailable, the app checks the durable latest-release pointer when it next starts or returns to foreground.
- The Cloud retains the latest committed release pointer. A device that missed several releases downloads the latest required state, not every obsolete intermediate release.
- Duplicate signals for the same release are no-ops.
- If a newer release arrives during a transfer, finish or safely abandon the current staged candidate according to policy, then converge on the newest committed release. Never expose mixed-version datasets as a committed state.

The product requirement is not "never contact Cloud again after one download". It is "do not maintain unnecessary connections or repeatedly download unchanged data". A lightweight latest-release check or a push-triggered check is still required to discover a new release.

## 4. Failure recovery and resumability

### Cloud / delivery
- Publisher retries must be idempotent for the same immutable release ID and content.
- An incomplete manifest must never become the latest committed release.
- If a live notification fails after manifest commit, retain the release as latest and make it discoverable through the next foreground check.
- Device acknowledgement is separate from publisher success and separate from notification dispatch.

### Device download
- Persist per-dataset state: pending, downloading, verified, committed, failed; include release ID, checksum, expected bytes and last verified checkpoint.
- Resume only from a checkpoint whose integrity and server range semantics are verified. If range resume is unsupported, retry only the affected dataset, not every dataset in the release.
- A cancelled/closed app must leave the current committed cache untouched.
- Retry with bounded backoff on explicit app/network lifecycle events; do not create a reconnect loop.
- Expired authentication must pause transfer and resume after a valid session is available.

### Feature calculation
- Persist per-feature job state and per-output checkpoint.
- A feature that completed successfully must not rerun merely because another feature failed.
- A feature with several outputs resumes from the first incomplete output/checkpoint, while validating that its source release and processing version still match.
- If inputs change while a job is in progress, mark that job superseded and schedule the newest compatible input; do not publish a partially calculated output as current.
- Use idempotent output commits and explicit completion markers. "Data is present" is not equivalent to "calculation completed".

## 5. Manifest: data classes and update policy

The manifest must eventually distinguish at least:

| Data class | Update policy | Example |
|---|---|---|
| Daily snapshot | Cloud release signal; update when changed | Tồn giá, Thay đổi giá |
| Stable reference data | Manual publication or explicit version change | Lookup / mapping tables |
| Fixed-purpose data | Pinned to a specific workflow or calculation version | Approved calculation reference |
| Feature-derived data | Produced locally; invalidated by dependency/version changes | Home projection, Stocktake working cache |

Manifest entries should carry enough metadata to decide whether to fetch, reuse, pin or invalidate: dataset ID, data class, schema version, content version/checksum, size/dimensions, update policy, optional effective date and compatibility constraints.

Do not force all datasets into the daily release cadence. A manual-only dataset must remain unchanged until an authorized publisher explicitly advances its version. A feature output is not a Cloud source dataset merely because it is stored in IndexedDB.

The current five-dataset release is a valid initial contract, not a permanent limit. Extend it additively; preserve existing dataset IDs and legacy compatibility while introducing policy metadata.

## 6. PCR-01 relationship

PCR-01 governs presentation and interaction, not the correctness or scheduling of background computation.

- Show valid committed local data immediately.
- Do not block staff operations while unrelated features calculate.
- Reveal newly calculated regions progressively when each output is ready.
- Keep old valid output visible while a replacement is calculated.
- Never present a partial output as complete.
- Do not animate, reload or lock the whole app merely because a Snapshot or feature cache is updating.
- Respect active business work and dirty state; snapshot refresh must not overwrite a Stocktake session or other employee-owned working state.

Processing should use a bounded worker/task queue, prioritization and backpressure appropriate to device hardware. The exact execution mechanism must be selected after profiling existing Workers and the PCR-01 runtime constraints; do not assume every calculation can run in a Service Worker.

## 7. Verified implementation baseline (main)

The following items were verified in source on the stated main baseline:

| Area | Existing implementation | Status / limitation |
|---|---|---|
| Publisher | `scripts/STEP_7_SNAPSHOT_PUBLISHER.gs` reads five named sheets, gzip-compresses, hashes and uploads each dataset, then commits the release | Implemented for the fixed five-dataset daily release |
| Cloud manifest | Data Worker builds a manifest with release ID, snapshot date, published time, rows, columns, SHA-256 and R2 object keys | No per-dataset update class, manual-only policy or feature dependency metadata |
| Immutable objects | R2 keys are release-scoped; duplicate same-content upload is idempotent and conflicting content is rejected | Implemented |
| Latest release | SnapshotHub stores `latestRelease` in Durable Object storage | Implemented |
| Live notification | SnapshotHub broadcasts to currently connected WebSockets and sends latest release immediately to a newly connected socket | Implemented only while a client is connected / reconnects |
| Offline/missed notification | Latest release remains stored and can be delivered on next WebSocket connection | No push notification / Service Worker background wake-up evidence |
| Employee auth | Data Worker validates employee session through `AUTH_SERVICE` binding before WebSocket / dataset delivery | Implemented on current main baseline |
| Shared source cache | `moduleDataService.ts` stores `dataset:<id>` records in existing `retailos-module-data` IndexedDB store | Implemented |
| Shared-cache commit | `commitSharedSnapshotDatasets` writes a supplied set of dataset records in one read-write transaction and emits `retailos:module-snapshots-updated` | Event is emitted; a complete feature dependency coordinator is not established by this code alone |
| Snapshot client | Downloads the five release datasets, verifies SHA-256, structure and dimensions, commits them, then reads back and checks release/dimensions | Implemented for whole five-dataset release |
| Interrupted transfer | Active download uses AbortController; current release is not exposed until commit | No durable per-dataset/chunk checkpoint journal demonstrated; restart can repeat work |
| Feature data | `CachedModuleSnapshot` records and Apps Script manifest/snapshot sync exist separately from `dataset:<id>` source records | Separate module cache exists; dependency mapping from source dataset to derived outputs is not demonstrated |
| Feature resumability | Module sync iterates authorized modules and writes verified module records | No durable multi-output calculation job/checkpoint contract demonstrated |
| Manual/stable datasets | No class/policy in current Cloud manifest or STEP 7 publisher | Not implemented in this pipeline |
| Background delivery | No verified Web Push subscription / push handler in the audited snapshot flow | Not implemented / not evidenced |
| Per-device acknowledgement | No verified device sync acknowledgement endpoint/state in the audited flow | Not implemented / not evidenced |

Important: the existing `retailos:module-snapshots-updated` event proves a cache-change notification is dispatched. It does not by itself prove that all features subscribe, declare dependencies, schedule background computation or resume checkpoints.

## 8. PR #322 assessment

PR #322 (`perf/snapshot-on-demand-cache`) is not merged into the audit baseline. Its proposed behavior treats a structurally complete five-dataset local cache as sufficient reason to skip Cloud release discovery.

That is incompatible with the required lifecycle because a complete cache can still be stale. The PR must not be merged as written.

The useful parts to retain are:
- remove a permanently open WebSocket;
- bound connection lifetime;
- avoid repeated downloads of unchanged datasets;
- keep local cache usable offline;
- preserve old committed data while a candidate release is incomplete.

The design must change to:
- discover the latest Cloud release on a push signal or a short foreground check even when local cache is complete;
- compare manifest versions/checksums before downloading;
- acknowledge only after verified local commit;
- resume missing datasets/checkpoints;
- close the connection after the release check/sync cycle.

## 9. Recommended implementation sequence

1. **Baseline contract and tests:** add integration tests for publish → latest manifest → notification → device receive → acknowledgement; include offline/missed-signal recovery.
2. **Cloud release discovery:** add an authenticated lightweight latest-manifest check and define notification delivery semantics. Decide Web Push versus foreground short-lived check based on browser support and deployment constraints.
3. **Device sync journal:** persist release/dataset status and verified checkpoints; add idempotent resume and per-dataset delta download.
4. **Atomic release activation:** stage candidate data and switch the committed manifest only after required datasets verify. Preserve last-known-good data.
5. **Device acknowledgement:** persist and expose per-device committed release state; do not confuse WebSocket send/receive with successful local commit.
6. **Feature dependency registry:** register feature dependencies, processing version, output cache IDs and invalidation rules.
7. **Resumable feature jobs:** checkpoint each output and publish completion state; avoid rerunning completed features.
8. **Manifest data classes:** introduce daily, stable/manual and fixed-purpose policy metadata additively.
9. **Performance and deduplication:** profile payload overlap and derived output duplication; normalize reusable intermediate data only when measurement proves a benefit.
10. **PCR-01 integration and device QA:** verify visible data continuity, no blocking interaction, low-end device performance and recovery after force-close/network loss.

## 10. Acceptance criteria

- No permanent WebSocket is required for snapshot delivery.
- A connected device learns about a new release without a manual sync action.
- A device that missed a signal converges to the latest release on next foreground/start.
- Complete but stale cache is detected as stale through release metadata, not treated as permanently current.
- Unchanged datasets are not downloaded again.
- An interrupted dataset transfer resumes from a verified checkpoint or retries only that dataset.
- Old committed Shared Cache remains readable until the candidate release is complete and verified.
- Device acknowledgement is recorded only after successful local commit/read-back.
- Features run only when dependencies require them and do not block staff operations.
- Completed feature outputs are reused; only missing/invalid outputs resume.
- Multiple outputs from one feature have independent cache identities and completion states.
- Manual/stable datasets do not refresh on daily release unless explicitly authorized.
- A missed/duplicated/out-of-order signal cannot roll the device back to an older release.
- PCR-01 presentation and business-state continuity are preserved.

## 11. Change-control

Before implementation, update this document's status table and the relevant source/tests together. Do not describe target capabilities as implemented until evidence exists. Keep application-shell release lifecycle separate from business-data lifecycle. DEV and PROD remain separate deployment targets; no production promotion is implied by this architecture document.
