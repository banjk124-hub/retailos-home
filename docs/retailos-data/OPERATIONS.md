# RetailOS Data Platform — Operations

## 1. DEV infrastructure baseline

| Component | Current configured value |
|---|---|
| Data Worker | `retailos-data-dev` |
| Worker URL | `https://retailos-data-dev.go-retailos.workers.dev` |
| R2 bucket | `retailos-home` (private) |
| R2 binding | `SNAPSHOTS` |
| Durable Object | `SnapshotHub`, instance name `retailos-snapshot` |
| Auth binding | `AUTH_SERVICE` |
| Publisher secret | `PUBLISH_SECRET` (Cloudflare secret; never commit) |
| Apps Script properties | `RETAILOS_DATA_WORKER_URL`, `RETAILOS_DATA_PUBLISH_SECRET` |

These are documented DEV settings, not proof that the current deployed Worker matches the open PR branch. Verify the deployed version before runtime acceptance. Do not infer Production settings.

## 2. Worker API contract

| Method | Path | Purpose | Auth |
|---|---|---|---|
| GET | `/v1/health` | Worker health | Public health |
| GET | `/ws` | Authenticated live release signal; latest release sent on connect | Employee token in subprotocol |
| GET | `/v1/datasets/:releaseId/:datasetId` | Download immutable gzip dataset | Employee bearer token |
| POST | `/v1/publish/:releaseId/:datasetId` | Upload immutable dataset object | Publisher secret |
| POST | `/v1/publish/:releaseId/commit` | Verify objects, write manifest, update latest release | Publisher secret |


Worker validates employee sessions through the `AUTH_SERVICE` service binding. R2 object keys use `releases/{releaseId}/{datasetId}.json.gz`; manifest is `releases/{releaseId}/manifest.json`.

## 3. Publisher workflow

Current STEP7 publisher:
1. Opens the existing workbook by configured spreadsheet ID.
2. Reads and validates the current five sheets and their fixed headers.
3. Serializes each sheet as JSON array-of-arrays.
4. Compresses payloads with gzip and calculates SHA-256.
5. Uploads immutable dataset objects.
6. Commits the release only after Worker confirms all five objects and metadata exist.

Current dataset names and headers are recorded in [DATA_MAP.md](./DATA_MAP.md). They are the current legacy publisher contract, not the final generic dataset architecture. Adding/changing a dataset currently requires coordinated publisher, Worker and client validation changes.

## 4. Client runtime source baseline

**Current DEV MAIN baseline:** `42984ecd268b85f6bbf2142300378cdebb4ea244` (PR #336, 2026-12-11).  
**Active DP-06 branch:** `feat/dp-06-snapshot-retention`, PR #337, based on the DEV MAIN baseline.  
**Runtime acceptance target:** Cloudflare Pages DEV at `https://retailos-home-eah.pages.dev` with DEV Data Worker `retailos-data-dev`. Use the merged MAIN app for acceptance; Preview does not provide the full MAIN Worker/Auth/Database integration. Production remains out of scope.

- `App.tsx` starts `startSnapshotReleaseRuntime` for the authenticated employee session and stops it on cleanup.
- Runtime uses authenticated app-level WebSocket `/ws`; Durable Object sends its persisted latest release on connect and broadcasts newly committed releases.
- Socket close triggers bounded exponential reconnect; reconnect receives the latest pointer. No periodic polling or unconditional foreground HTTP latest check.
- A complete local cache for the signaled release skips payload download.
- DP-02 persists compressed bytes per dataset before decode/validation, reuses verified bytes after restart, applies a 45-second request/body timeout and retains failed releases for capped exponential retry (5 seconds to 60 seconds).
- DP-03 compares candidate metadata and performs active writes plus read-back verification in one IndexedDB read-write transaction. A stale candidate or failed verifier cannot replace last-known-good records.
- Transfer journal commit clears staged bytes after active commit; Shared Cache event remains distinct from legacy module sync.
- DP-06 adds local transfer-journal retention and scheduled R2 release retention. Runtime acceptance must verify current/previous snapshot preservation and that older release objects are deleted only after the DEV Cron runs.
- No Production deployment or Production bucket operation is part of this work.


## 5. IndexedDB compatibility boundary

- Database: `retailos-module-data`
- Version: `1`
- Object store: `snapshots`
- Key path: `moduleId`
- Existing module records use module IDs.
- Shared dataset records use `dataset:<id>` as the `moduleId` value and may carry optional `publishedAt` metadata for release freshness comparison.

DP-02 journal/staging compatibility requirements:
1. Trace every reader/writer of `snapshots` and every record type.
2. Keep existing module and dataset record reads compatible.
3. DP-02 uses the disjoint `transfer:<releaseId>:<datasetId>` namespace; preserve it and keep `dataset:<id>` records unchanged.
4. DP-03 compares active release metadata, writes all candidate `dataset:<id>` records and verifies them by read-back inside one read-write transaction.
5. A read-back mismatch aborts that transaction and preserves the previous active records.
6. A candidate older than an active record is rejected in the same transaction; superseded transfer bytes are cleared.
7. Shared Cache event fires only after transaction completion and transfer-journal commit.
8. Keep legacy module event and Shared Cache event separate.
9. Test existing module/dataset records and multiple-tab stale-candidate ordering.
10. Do not bump DB version or create a new store/database without a demonstrated need and migration tests.

## 6. Legacy module sync — do not conflate

`moduleDataService.ts` still contains the Apps Script module-manifest synchronization path (`syncAuthorizedModuleData`) in addition to Shared Cache dataset APIs. Its active call sites and interaction with the MAIN Snapshot runtime must be traced before removal or consolidation. Do not assume this path is inactive merely because the Snapshot runtime uses WebSocket release signaling.

## 7. Silent processing and diagnostics

- No employee-facing sync, loading, progress, badge, toast, banner, spinner or wait UI for background data lifecycle.
- Keep last-known-good cache readable during candidate work.
- Pipeline errors/retries belong in internal diagnostics and logs, not employee UI.
- Show a business warning only when a specific operation becomes unsafe/unavailable, and describe that impact rather than the internal pipeline failure.
- The temporary DP-02 Diagnostics Panel, fault-injection controls and test-only browser harness were removed after their acceptance work; do not restore them as runtime dependencies.
- Real interruption and recovery acceptance is performed against the DEV browser runtime. Do not simulate force-close or claim background execution from an in-app diagnostic surface.
- For DP-03 acceptance, inspect active `dataset:<id>` records and the transfer journal through approved developer tooling or targeted verification; verify a forced read-back mismatch rolls back the transaction and preserves the previous active release.
- For DP-05 acceptance, confirm Shared Cache updates emit only `retailos:shared-datasets-updated`; legacy Apps Script module sync continues to emit only `retailos:module-snapshots-updated`.
- For multi-tab acceptance, commit a newer release first and verify an older candidate is rejected by the transaction freshness guard.

- Never log access tokens, publisher secrets or dataset payloads.

## 8. Verification runbook

### Source and CI
1. Record exact branch and HEAD SHA.
2. Check exact-head CI result; distinguish build/test success from skipped integrations.
3. Run the targeted Chromium Data Platform suite (`npm run test:data-platform`) in addition to preflight and Worker tests.
4. Inspect Worker route and client runtime source at the same commit.

### DEV runtime (verify MAIN + DP-02)
1. Confirm deployed DEV Worker version and route availability.
2. Confirm unauthenticated WebSocket handshake is rejected and valid employee session establishes the RetailOS snapshot protocol.
3. Open the DEV app, authenticate and confirm latest release is sent on WebSocket connect.
4. Publish while connected; confirm signal and dataset transfer. Disconnect, publish, reconnect; confirm latest-on-connect recovery.
5. Test DP-02: interrupt after a dataset's compressed bytes are staged, reopen/reconnect and verify that dataset is reused without another GET; confirm only missing/invalid datasets are fetched.
6. Test DP-03: verify a complete candidate activates all five dataset keys in one transaction; an aborted/failed candidate leaves the prior release intact.
7. Verify read-back of all five active records against release ID, snapshot date, headers, row/column dimensions and row shape.
8. Verify the shared-data event fires only after read-back and transfer journal commit, and that a newer release signal prevents the older candidate from activating.
9. Confirm no employee-facing sync/loading/progress UI.

### Production
No Production deployment, migration or promotion is authorized by this PR/document update.

## 9. Troubleshooting

| Symptom | Check |
|---|---|
| Release signal missing | Employee session, WebSocket handshake, Worker/DO logs, reconnect state and latest pointer |
| Dataset 401 | Token/session validity and Worker auth upstream |
| Dataset 404 | Release ID, dataset ID, R2 key and publication completeness |
| Checksum/header mismatch | Compare publisher payload, manifest metadata and client/Worker schema |
| IndexedDB transaction fails | Quota, blocked tab, transaction error and existing keyPath |
| Cache not refreshed | Cloud latest release, local release IDs, diagnostics; do not add polling as first response |
| Repeated download after app close | Inspect `transfer:<releaseId>:<datasetId>` state, expected metadata, stored bytes and decode/validation result |

## 10. Ownership

- [SYSTEM.md](./SYSTEM.md): architecture and boundaries.
- [LIFECYCLE.md](./LIFECYCLE.md): DP phase requirements and acceptance.
- [DATA_MAP.md](./DATA_MAP.md): current publisher inventory/schema.
- PCR-01 v1.1: rendered-content continuity and silent data processing.
- [PWA_RUNTIME_RELEASE.md](../ai-context/PWA_RUNTIME_RELEASE.md): application code/assets release, separate from data release.


## 11. Snapshot retention and cleanup

- DEV Worker Cron: daily at 11:00 UTC (18:00 Vietnam time), after the normal publisher window; configured in `workers/retailos-data/wrangler.toml`.
- The Worker reads the authoritative latest release from the existing `SnapshotHub` Durable Object, then paginates only R2 keys under `releases/` with custom metadata.
- Retention is based on the two newest distinct committed `snapshotDate` values, not a rolling 48-hour timestamp. Multiple release IDs on either date are retained.
- The latest Durable Object pointer and its snapshot date are protected even if older object metadata is incomplete. A release group with missing or conflicting date metadata is skipped rather than guessed.
- Expired release keys are deleted in batches of at most 1,000. No other bucket prefix is listed or deleted.
- Local Transfer Journal cleanup uses the existing IndexedDB `snapshots` store and only deletes `recordType: snapshot-transfer` records outside the two-date window. Active records have a 15-minute lease; legacy module and `dataset:<id>` records are excluded.
- Cron cleanup is independent from `commitRelease()`; failures are logged and retried at the next scheduled invocation. No Production deployment or bucket operation is part of this change.
