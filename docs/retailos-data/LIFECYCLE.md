# RetailOS Data Platform — Implementation Plan

**Authority:** this document defines the Data Platform delivery scope.  
**Current baseline:** PR #324, branch `feat/data-sl01-latest-release-discovery`, HEAD `5aa930264edd20ba90fcbd545defdbf7b21866d5`.  
**Status:** DP-01 code and route edge-case tests are present on the PR branch; exact-head CI is running. DEV runtime acceptance is not yet evidenced. DP-02..DP-06 remain implementation work.

## 1. Scope and ownership

Data Platform owns only:
1. Discovering the latest committed Cloud release.
2. Downloading and verifying source datasets.
3. Persisting transfer progress and recovering interrupted work.
4. Publishing a coherent, verified release into the device Shared Cache.
5. Exposing dataset read APIs and notifying consumers after commit.
6. Internal diagnostics and recovery.

It does **not** decide what a Feature reads, which columns it selects, how it filters/joins/calculates data, how many pages or dashboards consume its outputs, or how its UI transitions. Each Feature owns those decisions and its own derived cache and Working State. Cross-Feature relationships are explicit integration contracts between the involved Features, not a central business dependency engine.

PCR-01 owns presentation continuity when displayed data changes, whether the cause is a Snapshot refresh or an employee action. Data Platform supplies reliable change/version signals; it does not dictate a page's animation or business presentation.

## 2. Operating constraints

- Snapshot discovery uses short-lived authenticated HTTP; no always-on WebSocket, periodic polling or Supabase Realtime subscription for Snapshot discovery.
- Discovery triggers: authenticated app startup, network recovery and foreground return. Closed-app immediate detection is not guaranteed; the next app lifecycle trigger reconciles to the latest release.
- Web Push is deferred and is not a prerequisite.
- All discovery, transfer, validation, cache writes and events are silent background work. No employee-facing loading, sync, progress, badge, toast, banner, spinner or wait state.
- Keep last-known-good Shared Cache available until the candidate release is valid and committed.
- App closure may terminate execution. Durable progress must be persisted so the next app launch can resume safely; do not promise that a PWA continues executing after force-close.
- Keep Application Release Lifecycle separate. Snapshot changes must not activate/reload the PWA or clear app assets/Working State.
- Preserve existing IndexedDB compatibility. Do not add a database or broad framework without source evidence and a migration plan.

## 3. Delivery phases

### DP-01 — Latest Release Discovery

**Purpose:** discover the durable latest manifest without a persistent connection.

Implementation baseline in PR #324:
- Worker authenticated `GET /v1/latest` reads `latestRelease` from `SnapshotHub`.
- Client checks at startup, `online`, and foreground `visibilitychange`.
- Cloud discovery always occurs before deciding the local cache is current.
- If the local release is already complete and matches, payload download is skipped.
- Existing WebSocket Worker routes remain for compatibility but are not used by this client runtime.

**Acceptance:** exact-head CI; deployed DEV Worker and DEV app verify authenticated response, empty release, current release, newer release, offline/online and foreground behavior; no employee-facing sync UI. CI pass alone is not runtime acceptance.

### DP-02 — Durable Transfer Manager

**Purpose:** resume safely after app closure, browser termination, network loss or auth expiry.

Required:
- Persist journal state by `releaseId + datasetId` in existing IndexedDB, subject to keyPath compatibility.
- Minimum states: pending, downloading, verified, committed, failed. Store manifest identity, expected checksum/dimensions, timestamps and failure metadata needed for recovery.
- Persist a dataset as reusable only after its bytes and decoded payload pass validation and its staging write completes.
- On restart, reuse verified staged datasets and request only missing/failed/unverified datasets.
- Keep candidate staging separate from active Shared Cache records.
- If a newer release is discovered, isolate its journal from the older candidate; safely supersede/clean old staging only when no active operation depends on it.
- Start with dataset-level resume. Do not add HTTP Range/byte resume until object semantics and integrity checkpoints justify it.
- Bound concurrency and retries; avoid tight retry loops.

**Acceptance:** force-close after any dataset boundary; reopen and continue without redownloading verified datasets; one failed dataset does not force unrelated verified datasets to download again; no staging data is visible as active.

### DP-03 — Validate and Publish Shared Cache Release

**Purpose:** publish one coherent release while retaining last-known-good data.

Required:
- Validate manifest identity, dataset identity, checksum, decompression, schema/header, row/column dimensions and row shape.
- Commit the release as one coherent active version when the manifest defines a coherent set. Do not expose mixed-release datasets as current.
- Preserve existing IndexedDB database `retailos-module-data`, object store `snapshots`, keyPath `moduleId`, and existing `dataset:<id>` record compatibility.
- Verify transaction completion and read back committed records before reporting local commit complete.
- Distinguish discovered, downloaded, verified, committed and (if later implemented) acknowledged states.
- A failed candidate must not replace the last-known-good active release.

**Acknowledgement:** device-to-cloud acknowledgement is not required to make local Shared Cache usable. Add it only with a concrete operational need, stable device identity, privacy boundary and idempotent API contract. It is not a prerequisite for DP-01..DP-05.

### DP-04 — Shared Cache Access API

**Purpose:** provide stable access to common source datasets.

Required:
- Dataset identity is stable and independent of UI module/page names.
- Consumer requests only the datasets it needs.
- Cache treats payload as opaque; no business filtering, joins, field selection or calculations in the platform.
- Keep current legacy module records and shared dataset records compatible.
- Dataset inventory and schema are publisher/manifest contracts, not permanent constants baked into the Data Platform. Current five datasets are a legacy operational payload set, not a platform limit.
- Future schema evolution must be additive or explicitly versioned with migration/rollback.

### DP-05 — Shared Data Event Contract

**Purpose:** tell consumers that committed shared source data changed.

Required:
- Emit only after successful Shared Cache commit and read-back.
- Event carries release ID, snapshot date, changed dataset IDs and commit timestamp; schema/version metadata may be added when actually available.
- Preserve the existing event name `retailos:module-snapshots-updated` during compatibility rollout or provide a documented bridge.
- Consumers re-read data through Shared Cache API; do not put large dataset payloads in event messages.
- Events notify; they do not prescribe Feature calculations.
- Use in-process events first. Add `BroadcastChannel` only if multiple tabs/workers demonstrably need cross-context notification and duplicate delivery is handled.

### DP-06 — Recovery, Diagnostics and Performance

**Purpose:** make failures recoverable and measurable without exposing pipeline state to employees.

Required:
- Internal diagnostics for discovery, transfer, validation, commit, retry, recovery and cleanup.
- Track release/dataset identifiers, bytes, durations, retry counts and failure category; never log credentials or sensitive payloads.
- Measure transfer/decompression CPU, peak memory where feasible, IndexedDB write/read time, storage pressure and cache footprint on representative devices.
- Clean obsolete staging/journal records safely with bounded retention.
- Keep diagnostics out of ordinary employee UI. A business warning is allowed only when a concrete operation becomes unsafe/unavailable and must describe that business impact.
- Optimize based on measurements; do not introduce Workers, chunking, normalization or deduplication speculatively.

## 4. Data contract boundaries

- Publisher owns source serialization and publication metadata.
- Cloud Worker owns authentication, immutable object delivery and latest-release lookup; it does not perform business transformations.
- Device Data Platform owns transfer, integrity validation, active Shared Cache and event emission.
- Feature owns input datasets/columns, filtering, joins, formulas, derived outputs, feature persistence, Working State and presentation.
- Cross-Feature integration is owned by the participating Features through explicit contracts. A dashboard can consume outputs from several pages/features; a specialist Feature can remain independent. Data Platform does not centralize these relationships.

## 5. Out of scope for Data Platform foundation

- Feature dependency registry or central business scheduler.
- Universal recalculation engine or generic multi-output Feature job coordinator.
- Feature Cache implementation before a concrete Feature requires it.
- Business transformations or field-level filtering in Worker/Shared Cache.
- Supabase Realtime for Snapshot distribution.
- Always-on WebSocket, periodic polling or mandatory Web Push.
- Byte-range resume before dataset-level resume is measured.
- New database/store unless current IndexedDB schema cannot safely support the required records and a migration is approved.

## 6. Acceptance gate for Data Platform foundation

1. Cold startup discovers latest release through authenticated HTTP.
2. No release/current release causes no payload download.
3. New release is transferred and validated silently.
4. Closing the app during transfer leaves recoverable journal/staging state.
5. Reopening reuses verified datasets and downloads only missing work.
6. A newer release cannot mix with an older candidate.
7. Invalid/incomplete candidate leaves active last-known-good cache unchanged.
8. Commit and read-back finish before the shared-data event fires.
9. Consumers can read only requested dataset IDs without platform business logic.
10. Legacy module records, Working State and Application Release Lifecycle remain intact.
11. DEV runtime acceptance is verified separately from CI; Production is not changed by this plan.

## 7. Implementation order

DP-01 (already coded on PR #324) → DP-02 → DP-03 → DP-04 → DP-05 → DP-06.

Keep changes bounded and reversible. Complete source tracing and contract tests for each phase; do not reopen architectural scope unless implementation evidence exposes a real constraint.
