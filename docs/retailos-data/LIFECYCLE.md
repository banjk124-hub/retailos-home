# RetailOS Data Platform — Implementation Plan

**Authority:** Data Platform delivery scope and acceptance criteria.  
**Architecture baseline:** DEV `main` at `334717a82b6fb51ac73a689d382a3954127e4e36` (PR #335, 2026-12-10).  
**Runtime baseline:** authenticated app-level WebSocket to Cloudflare Worker / Durable Object; preserve latest-on-connect and reconnect recovery.  
**Status:** DP-01..DP-05 have an implemented source foundation. DP-02..DP-05 hardening is active on `fix/dp-02-05-integrity-recovery-events`: transactional read-back rollback, stale-release protection, bounded request timeout, non-exhausting retry and isolated Shared Cache event. Exact-head CI and DEV runtime acceptance remain pending. DP-06 retention, diagnostics and performance follows the DP-02..DP-05 hardening baseline.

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

**Implemented source contract:**
- Reuses IndexedDB database `retailos-module-data`, object store `snapshots`, keyPath `moduleId`; no DB version bump, new object store or new database.
- Uses a disjoint `transfer:<releaseId>:<datasetId>` key namespace. Existing `dataset:<id>` and legacy module keys are not overwritten.
- Each record stores release/dataset identity, snapshot date, expected SHA-256, row/column dimensions, attempt count, update timestamp, state and optional compressed `ArrayBuffer`.
- States: `pending` → `downloading` → `downloaded` → `verified` → `committed`; failures are `failed`; candidates superseded by a newer active release are `superseded`.
- Persists the pending work list before network requests and compressed bytes at each completed dataset boundary before gzip/JSON/schema validation.
- On restart, `downloaded`/`verified` bytes are rechecked locally; valid staged data is reused without another dataset GET. Invalid bytes are discarded and only that dataset is downloaded again.
- All required dataset tasks settle before activation. Verified siblings remain staged when another dataset fails.
- Each dataset request and response-body read has a 45-second timeout. A timeout is recorded as a dataset failure and enters the same retry/recovery path.
- Release retry does not exhaust after a fixed number of attempts. It retains the pending release and retries with exponential backoff from 5 seconds to a 60-second cap; an `online` transition wakes a pending retry immediately.
- A process killed before compressed bytes are persisted must download that dataset again. No byte-range resume, Background Sync guarantee, Web Push, device acknowledgement or employee-facing transfer UI.

**Multiple-tab policy:**
- Tabs may duplicate transfer work; no BroadcastChannel or global transfer coordinator is introduced.
- Active dataset commits are protected by a freshness check inside the same IndexedDB read-write transaction. The candidate compares snapshot date and publication timestamp with active records before writing. Because overlapping read-write transactions on the same object store are serialized, a stale tab cannot overwrite a newer committed release.
- A stale candidate is rejected and its temporary staged bytes are marked `superseded` and cleared. Same-release duplicate commits remain idempotent.
- This does not promise cross-tab transfer deduplication or browser execution after force-close.

**Acceptance:** interrupt after staging and reuse bytes on reopen; only failed datasets are downloaded again; retry beyond the former three-retry ceiling; request timeout returns to recovery; a stale tab cannot overwrite a newer active release; active last-known-good records remain unchanged until a verified transaction completes. Exact-head CI and DEV interruption/resume acceptance remain separate gates.

### DP-03 — Validate and Publish Shared Cache Release

**Purpose:** activate one complete, validated release without exposing a mixed or superseded candidate, while retaining last-known-good data.

**Implemented source contract:**
- Validate release type/schema version, release ID, real calendar snapshot date, publication timestamp, exact five-dataset manifest membership, dimensions and SHA-256 metadata before processing.
- Validate downloaded compressed bytes by SHA-256, gzip decompression, JSON array-of-arrays shape, exact dataset headers, row widths and manifest dimensions. Reused staged bytes pass the same validation again.
- Keep all five decoded datasets in candidate memory until every transfer task has settled and validated.
- In one read-write IndexedDB transaction, first read current active records and reject a candidate older than the active snapshot date/publication timestamp. This protects against a stale tab without adding a separate database or lock service.
- Write all candidate `dataset:<id>` records in that transaction, then read them back before the transaction completes. Verify dataset identity, release ID, snapshot date, publication timestamp, row count, column count, exact headers and every row width.
- Any read-back mismatch or verifier exception aborts the same transaction. The prior active dataset records remain intact; there is no post-commit read-back window that can report failure after replacing last-known-good data.
- After the transaction completes, mark the transfer journal committed and clear compressed staging bytes. Emit the Shared Cache event only after journal commit.
- If the browser terminates after active-cache transaction completion but before journal/event completion, the next runtime recognizes the complete active release, reconciles the journal and emits the missing change signal. It does not require execution to continue after force-close.

**Not claimed:** device-to-cloud acknowledgement, Background Sync, byte-range resume or generalized future-dataset publisher schemas.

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
- Shared Cache emits `retailos:shared-datasets-updated` with release ID, snapshot date, changed dataset IDs and commit timestamp.
- `retailos:module-snapshots-updated` remains reserved for the legacy Apps Script module-snapshot synchronization path; the two event contracts must not be conflated.
- Consumers re-read through Shared Cache APIs; do not place large dataset payloads in events.
- Events notify; they do not prescribe Feature calculations.
- Use in-process events first. Add cross-context messaging only when a real multi-tab/worker requirement is demonstrated.

### DP-06 — Recovery, Diagnostics, Performance & Retention

**Purpose:** make failures recoverable and measurable without exposing pipeline state to employees.

**Snapshot retention contract (two newest distinct snapshot dates):**
- Local IndexedDB retains transfer-journal entries for the two newest valid `snapshotDate` values, including multiple release IDs on either date. This is not a rolling 48-hour TTL.
- Pruning is scoped to `recordType === 'snapshot-transfer'`; legacy module records and active `dataset:<id>` Shared Cache records are never eligible. Active dataset dates anchor the retention window even when transfer history is absent.
- Recent `pending`/`downloading` checkpoints receive a 15-minute activity lease. Commit/supersede reconciliation triggers pruning; stale abandoned checkpoints become eligible after the lease.
- Cloud retention runs daily from the DEV Worker Cron, independently of publish. It paginates only the `releases/` prefix and deletes release groups older than the second-newest committed snapshot date.
- The Durable Object's latest release date is authoritative and its release ID is always protected. Multiple release IDs on either retained date remain. Missing or conflicting metadata is handled conservatively.
- New manifests carry `releaseId` and `snapshotDate` custom metadata; existing releases remain classifiable from dataset-object metadata.
- Any future fixed/permanent data namespace is outside this cleanup and needs a separately defined retention policy.
- Cleanup is idempotent/retryable and does not run inside `commitRelease()`; cleanup failure cannot roll back or block a successful publish.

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
8. Invalid/incomplete candidate or failed transaction read-back leaves active last-known-good cache unchanged.
9. Active-version comparison, writes and read-back verification occur in one IndexedDB read-write transaction.
10. Transfer journal commit completes before the Shared Cache event fires.
11. Shared Cache event is distinct from legacy module-snapshot sync event.
12. Consumers can read requested dataset IDs without platform business logic.
13. A stale tab cannot overwrite a newer active release; duplicate same-release commits remain safe.
14. Legacy module records, Working State and Application Release Lifecycle remain intact.
15. DEV runtime acceptance is verified separately from CI; Production is not changed by this plan.

## 7. Implementation order

Preserve and verify MAIN DP-01 signal/reconnect behavior → DP-02 durable transfer journal/resume → DP-03 coherent staging/commit recovery → DP-04 extensible dataset contract → DP-05 event contract → DP-06 diagnostics/performance.

Keep changes bounded and reversible. Extend the working architecture; do not replace it without measured evidence and explicit approval.
