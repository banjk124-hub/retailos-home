# RetailOS Data Platform — Implementation Plan

**Authority:** Data Platform delivery scope and acceptance criteria.  
**Architecture baseline:** merged `main` at `734695699c5c47ec15604a5a8938c6fce5c2a03f` (PR #324).  
**Runtime baseline:** authenticated app-level WebSocket to Cloudflare Worker / Durable Object; this is the mechanism to preserve and extend.  
**Status:** DP-01 WebSocket release signaling and DP-02 durable per-dataset transfer checkpoints are merged on MAIN. DP-03 client-side candidate validation, abortable atomic activation, read-back verification and post-verification event ordering are implemented on the current workstream branch; exact-head CI and DEV runtime acceptance remain pending. DP-04..DP-06 remain open.

## 1. Scope and ownership

Data Platform owns:
1. Release notification and recovery of the latest committed release.
2. Downloading and verifying source datasets.
3. Durable transfer progress and recovery after interruption.
4. Publishing a coherent verified release into device Shared Cache.
5. Dataset read APIs and post-commit change/version events.
6. Internal diagnostics and recovery.

It does **not** decide what a Feature reads, which columns it selects, how it filters/joins/calculates data, how many pages or dashboards consume its outputs, or how its UI transitions. Each Feature owns those decisions, its derived cache and its Working State. Cross-Feature relationships are explicit integration contracts between participating Features, not a central business dependency engine.

PCR-01 owns presentation continuity when displayed data changes, whether caused by Snapshot refresh or employee action. Data Platform supplies reliable committed-data/version signals; it does not dictate business presentation or animation.

## 2. Operating constraints

- **WebSocket is the primary release-signal channel while the authenticated app runtime is active.** Keep the existing MAIN connection/reconnect architecture; do not replace it with HTTP latest checks on every foreground event.
- On authenticated runtime start, establish the authenticated WebSocket. The Durable Object sends its persisted latest release immediately after connection.
- When a new release is committed, the Durable Object broadcasts a small release/version signal to connected clients. Dataset payloads remain in private R2 and are fetched only when required.
- If the connection closes, reconnect with bounded exponential backoff. On reconnect, the server sends the current latest release, recovering any signal missed while disconnected.
- Browser `online` and auth-session changes may initiate connection recovery. Foreground return reconnects only when the socket is missing/closed; it must not create an unconditional latest-release HTTP request.
- No periodic polling and no Supabase Realtime subscription for Snapshot discovery. Do not keep a WebSocket alive after app/session termination; reconcile on the next authenticated startup/reconnect.
- Web Push is optional future work, not a prerequisite for correctness.
- A complete local cache suppresses payload download for the same release, but it does not suppress the server's latest-release message on a new/recovered WebSocket connection.
- All signal handling, transfer, validation, cache writes and events are silent background work. No employee-facing loading, sync, progress, badge, toast, banner, spinner or wait state.
- Keep last-known-good Shared Cache available until a candidate release is valid and committed.
- App closure may terminate execution. Persist transfer progress so the next app runtime can resume safely; do not promise PWA execution after force-close.
- Keep Application Release Lifecycle separate. Snapshot changes must not activate/reload the PWA or clear app assets/Working State.
- Preserve existing IndexedDB compatibility. Do not add a database or broad framework without source evidence and a migration plan.

## 3. Delivery phases

### DP-01 — Release Signal & Recovery

**Purpose:** receive new release signals efficiently while the app is active, and recover the latest state after a connection interruption.

**Existing MAIN implementation:**
- App runtime opens authenticated WebSocket `/ws` using the RetailOS snapshot protocol and employee bearer token.
- `SnapshotHub` sends its persisted `latestRelease` to a newly connected client.
- Publisher commit updates the Durable Object latest pointer and broadcasts the release to connected sockets.
- Client deduplicates/queues release signals and processes the pending release.
- Socket close triggers bounded exponential reconnect; successful stable connection resets backoff.
- `online` and auth lifecycle can reconnect. Foreground recovery is conditional on a missing/closed socket.
- No periodic polling or app-level HTTP `GET /v1/latest` loop is required.

**Acceptance:**
- Authenticated startup connects and receives the current release (or remains idle when none exists).
- A publish while the app is connected produces a release signal without staff action.
- A publish during disconnection is discovered after reconnect because the hub sends its persisted latest release.
- Duplicate and out-of-order signals do not cause duplicate or stale commits.
- No repeated latest-release request is generated merely because the employee backgrounds/foregrounds the app.
- CI and deployed DEV runtime verification are separate gates.

### DP-02 — Durable Transfer Manager

**Purpose:** resume safely after app closure, browser termination, network loss or auth expiry without replacing MAIN WebSocket discovery or changing the active Shared Cache contract.

**Implemented in `feat/data-dp-02-durable-transfer`:**
- Reuses IndexedDB database `retailos-module-data`, object store `snapshots`, keyPath `moduleId`; no DB version bump, new object store or new database.
- Uses a disjoint `transfer:<releaseId>:<datasetId>` key namespace in the existing store. Existing `dataset:<id>` and module keys are not overwritten.
- Each record stores release/dataset identity, snapshot date, expected SHA-256, row/column dimensions, attempt count, update timestamp, state and optional compressed `ArrayBuffer`.
- States: `pending` → `downloading` → `downloaded` → `verified` → `committed`; failures are recorded as `failed`.
- Persists the pending work list before network requests. Persists compressed bytes at each completed dataset boundary before gzip/JSON/schema validation.
- On restart, `downloaded`/`verified` bytes are rechecked (SHA-256, gzip, JSON, headers, row widths and manifest dimensions) locally; valid staged data is reused without another dataset GET.
- Invalid/mismatched staged bytes are discarded and that dataset alone is downloaded again.
- Existing all-datasets commit boundary remains (dataset tasks settle with `Promise.allSettled`): active Shared Cache is not written until every required dataset has been downloaded and validated. Verified compressed bytes remain staged if another dataset fails.
- After Shared Cache commit and full read-back succeeds, records become `committed` and compressed staging bytes are removed. DP-03 owns the final activation guard and post-verification event ordering.

**Known boundaries / not claimed yet:**
- Exact-head CI and deployed DEV force-close/resume acceptance are pending.
- A process killed before a dataset's bytes have been persisted must download that dataset again.
- Compressed staging consumes temporary IndexedDB quota; quota/storage-pressure behavior needs device validation.
- DP-03 adds the explicit activation guard and event ordering; cross-tab ownership and bounded staging cleanup remain separate follow-up concerns.
- No byte-range resume, Background Sync guarantee, Web Push, device acknowledgement or employee-facing transfer UI.

**Acceptance:** force-close after a dataset is staged; reopen and reuse its bytes without a dataset GET; force-close after validation and resume; one failed dataset does not force verified datasets to download again; active last-known-good records remain unchanged until the existing coherent commit.

### DP-03 — Validate and Publish Shared Cache Release

**Purpose:** activate one complete, validated release without exposing a mixed or superseded candidate, while retaining last-known-good data.

**Implemented in the DP-03 workstream branch:**
- Validate release type/schema version, release ID format, real calendar snapshot date, publication timestamp, exact five-dataset manifest membership, per-dataset row/column dimensions and SHA-256 format before processing.
- Validate downloaded compressed bytes by SHA-256, gzip decompression, JSON array-of-arrays shape, exact dataset headers, row widths and manifest dimensions. Reused DP-02 staged bytes pass the same validation again.
- Keep all five decoded datasets in candidate memory until every transfer task has settled and validated.
- Activate all candidate datasets through one read-write IndexedDB transaction, preserving database `retailos-module-data`, version `1`, object store `snapshots`, keyPath `moduleId`, and existing `dataset:<id>` keys.
- Abort the activation transaction when a newer release signal arrives before the transaction completes. A superseded candidate cannot continue to publish after the runtime has learned of a newer release.
- Read back the full active dataset set and verify dataset identity, release ID, snapshot date, row count, column count, exact headers and every row width.
- Mark the transfer journal committed and remove temporary compressed bytes only after read-back succeeds.
- Emit `retailos:module-snapshots-updated` only after read-back and journal commit. The event includes release ID, snapshot date, changed dataset IDs and commit timestamp. Consumers re-read Shared Cache; the event carries no dataset payload.
- Failed validation, failed activation transaction or aborted superseded candidate does not partially replace the last-known-good cache. IndexedDB transaction rollback preserves the previous active set.

**Recovery boundary:** if the browser terminates after cache transaction completion but before journal/event completion, the next runtime verifies the already-active release against the manifest and reconciles its journal. A new runtime reads the active cache on startup; browser execution after force-close is not promised.

**Not claimed:** cross-tab mutual exclusion, device-to-cloud acknowledgement, Background Sync, byte-range resume or generalized future-dataset schemas. Those require separate evidence and scope.

### DP-04 — Shared Cache Access & Dataset Contract

**Purpose:** provide stable access to common source datasets without imposing business semantics.

Required:
- Dataset identity is stable and independent of UI module/page names.
- Consumers request only dataset IDs they need.
- Cache treats payload as opaque; no business filtering, joins, field selection or calculations in the platform.
- Keep current legacy module records and shared dataset records compatible.
- Current five datasets are the present publisher payload, not a permanent platform limit. Future dataset/schema changes require coordinated publisher, manifest, Worker and client validation support.
- Schema evolution must be additive or explicitly versioned with migration/rollback.

### DP-05 — Shared Data Event Contract

**Purpose:** notify consumers only after committed Shared Cache data changes.

Required:
- Emit after successful Shared Cache commit and read-back.
- Signal release ID, snapshot date, changed dataset IDs and commit timestamp where available.
- Preserve the existing event name `retailos:module-snapshots-updated` during compatibility rollout or provide a documented bridge.
- Consumers re-read through Shared Cache APIs; do not place large dataset payloads in events.
- Events notify; they do not prescribe Feature calculations.
- Use in-process events first. Add cross-context messaging only when a real multi-tab/worker requirement is demonstrated.

### DP-06 — Recovery, Diagnostics and Performance

**Purpose:** make failures recoverable and measurable without exposing pipeline state to employees.

Required:
- Internal diagnostics for connection, release receipt, transfer, validation, commit, retry, recovery and cleanup.
- Track release/dataset IDs, bytes, durations, retry counts and failure category; never log credentials or sensitive payloads.
- Measure transfer/decompression CPU, memory where feasible, IndexedDB write/read time, storage pressure and cache footprint on representative devices.
- Clean obsolete staging/journal records safely with bounded retention.
- Keep diagnostics out of ordinary employee UI. A business warning is allowed only when a concrete operation becomes unsafe/unavailable and must describe that business impact.
- Optimize based on measurements; do not introduce Workers, chunking, normalization or deduplication speculatively.

## 4. Data contract boundaries

- Publisher owns source serialization and publication metadata.
- Cloud Worker owns authentication, immutable object delivery and release coordination/signaling; it does not perform business transformations.
- Durable Object owns the latest committed release pointer and live WebSocket fan-out; it does not store Snapshot payloads.
- Device Data Platform owns signal handling, transfer, integrity validation, active Shared Cache and event emission.
- Feature owns input datasets/columns, filtering, joins, formulas, derived outputs, feature persistence, Working State and presentation.
- Cross-Feature integration is owned by participating Features through explicit contracts. A dashboard may consume outputs from several pages/features; a specialist Feature may remain independent. Data Platform does not centralize these relationships.

## 5. Out of scope for Data Platform foundation

- Feature dependency registry or central business scheduler.
- Universal recalculation engine or generic multi-output Feature job coordinator.
- Feature Cache implementation before a concrete Feature requires it.
- Business transformations or field-level filtering in Worker/Shared Cache.
- Supabase Realtime for Snapshot distribution.
- Periodic HTTP polling or unconditional HTTP latest checks on foreground.
- Mandatory Web Push.
- Byte-range resume before dataset-level resume is measured.
- New database/store unless current IndexedDB schema cannot safely support required records and a migration is approved.

## 6. Acceptance gate for Data Platform foundation

1. Authenticated startup establishes the MAIN WebSocket and receives the persisted latest release.
2. A release published while connected is signaled without a foreground/manual action.
3. A release published while disconnected is discovered on reconnect.
4. Duplicate release signals do not cause duplicate downloads/commits.
5. Closing the app during transfer leaves recoverable journal/staging state.
6. Reopening reuses verified datasets and downloads only missing work.
7. A newer release cannot mix with an older candidate.
8. Invalid/incomplete candidate leaves active last-known-good cache unchanged.
9. Commit and read-back finish before shared-data event fires.
10. Consumers can read requested dataset IDs without platform business logic.
11. Legacy module records, Working State and Application Release Lifecycle remain intact.
12. DEV runtime acceptance is verified separately from CI; Production is not changed by this plan.

## 7. Implementation order

Preserve and verify MAIN DP-01 signal/reconnect behavior → DP-02 durable transfer journal/resume → DP-03 coherent staging/commit recovery → DP-04 extensible dataset contract → DP-05 event contract → DP-06 diagnostics/performance.

Keep changes bounded and reversible. Extend the working architecture; do not replace it without measured evidence and explicit approval.
