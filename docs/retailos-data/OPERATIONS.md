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

**MAIN baseline:** merged commit `734695699c5c47ec15604a5a8938c6fce5c2a03f` (PR #324).

- `App.tsx` starts `startSnapshotReleaseRuntime` for the authenticated employee session and stops it on cleanup.
- Runtime uses an authenticated app-level WebSocket `/ws` while the employee session is active.
- Durable Object sends its persisted latest release on connection and broadcasts newly committed releases to connected clients.
- Socket close triggers bounded exponential reconnect; reconnect receives the latest pointer and recovers missed signals.
- `online` and auth-session changes may reconnect; foreground return reconnects only if the socket is missing/closed. No periodic polling or unconditional foreground HTTP latest check.
- A complete local cache for the signaled release skips payload download.
- A new release validates its manifest and all five dataset payloads, stages compressed bytes through DP-02 checkpoints, and activates the complete candidate through one IndexedDB transaction.
- DP-03 adds a supersession-aware abort signal for activation, full read-back verification (dataset identity, release ID, snapshot date, headers, row/column dimensions and row shape), journal commit after verification, and the shared-data event only after that commit.
- DP-03 code and docs are on the current workstream branch; exact-head CI and DEV runtime acceptance must be checked separately.

**PR #324 merged baseline:** the HTTP `GET /v1/latest` replacement was removed before merge. MAIN retains authenticated WebSocket latest-on-connect and reconnect recovery. DP-02 adds only client-side IndexedDB transfer checkpoints; it does not change Worker routes.

## 5. IndexedDB compatibility boundary

- Database: `retailos-module-data`
- Version: `1`
- Object store: `snapshots`
- Key path: `moduleId`
- Existing module records use module IDs.
- Shared dataset records use `dataset:<id>` as the `moduleId` value.

DP-02 journal/staging compatibility requirements:
1. Trace every reader/writer of `snapshots` and every record type.
2. Keep existing module and dataset record reads compatible.
3. DP-02 uses the disjoint `transfer:<releaseId>:<datasetId>` namespace; preserve it and keep `dataset:<id>` records unchanged.
4. DP-03 must keep all active `dataset:<id>` writes in one transaction and must not emit the shared-data event before read-back and journal commit.
5. A newer release received during candidate processing must abort the older candidate before its transaction can complete.
6. Test upgrade/open behavior across tabs and existing IndexedDB records.
7. Do not bump DB version or create a new store/database without a demonstrated need and migration tests.

## 6. Legacy module sync — do not conflate

`moduleDataService.ts` still contains the Apps Script module-manifest synchronization path (`syncAuthorizedModuleData`) in addition to Shared Cache dataset APIs. Its active call sites and interaction with the MAIN Snapshot runtime must be traced before removal or consolidation. Do not assume this path is inactive merely because the Snapshot runtime uses WebSocket release signaling.

## 7. Silent processing and diagnostics

- No employee-facing sync, loading, progress, badge, toast, banner, spinner or wait UI for background data lifecycle.
- Keep last-known-good cache readable during candidate work.
- Pipeline errors/retries belong in internal diagnostics and logs, not employee UI.
- Show a business warning only when a specific operation becomes unsafe/unavailable, and describe that impact rather than the internal pipeline failure.
- The temporary DP-02 Diagnostics Panel, fault-injection controls and test-only browser harness were removed after their acceptance work; do not restore them as runtime dependencies.
- Real interruption and recovery acceptance is performed against the DEV browser runtime. Do not simulate force-close or claim background execution from an in-app diagnostic surface.
- For DP-03 acceptance, inspect active `dataset:<id>` records and the transfer journal through approved developer tooling or targeted verification; keep employee UI silent.

- Never log access tokens, publisher secrets or dataset payloads.

## 8. Verification runbook

### Source and CI
1. Record exact branch and HEAD SHA.
2. Check exact-head CI result; distinguish build/test success from skipped integrations.
3. Inspect Worker route and client runtime source at the same commit.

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
