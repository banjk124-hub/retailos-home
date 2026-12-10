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
- A new release downloads the five current datasets, verifies compressed SHA-256, gzip decode, exact headers, row widths and manifest dimensions, commits through the existing IndexedDB transaction and reads the records back.
- DP-02 workstream adds per-release/per-dataset transfer checkpoints in the existing `snapshots` store using `transfer:<releaseId>:<datasetId>` keys. Compressed bytes are persisted before decode/schema validation and reused after restart. This branch still requires CI and DEV interruption/resume acceptance.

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
4. Test upgrade/open behavior across tabs and existing IndexedDB records.
5. Do not bump DB version or create a new store/database without a demonstrated need and migration tests.

## 6. Legacy module sync — do not conflate

`moduleDataService.ts` still contains the Apps Script module-manifest synchronization path (`syncAuthorizedModuleData`) in addition to Shared Cache dataset APIs. Its active call sites and interaction with the MAIN Snapshot runtime must be traced before removal or consolidation. Do not assume this path is inactive merely because the Snapshot runtime uses WebSocket release signaling.

## 7. Silent processing and diagnostics

- No employee-facing sync, loading, progress, badge, toast, banner, spinner or wait UI for background data lifecycle.
- Keep last-known-good cache readable during candidate work.
- Pipeline errors/retries belong in internal diagnostics and logs, not employee UI.
- Show a business warning only when a specific operation becomes unsafe/unavailable, and describe that impact rather than the internal pipeline failure.
- DEV diagnostics are opt-in via `?dataDiagnostics=1`; keep them out of normal employee experience and Production unless explicitly authorized.
- The temporary DEV Diagnostics Panel is the DP-02 acceptance harness: it reads active Shared Cache and the per-release Transfer Journal, and records runtime events.
- Fault Injection controls are one-shot and dataset-scoped: simulated HTTP 503 before the GET, or a locally corrupted compressed payload to exercise checksum rejection. Queue/cancel faults only from the opt-in DEV panel; verify the corresponding `fault-injection-consumed` / `fault-injection-applied` events.
- Real interruption tests (offline, browser close/force-close, reopen) must be performed from the browser/device. The panel does not fake app termination or claim background execution.
- After each scenario, refresh the panel and verify checkpoint state, attempt count, staged bytes, error detail, and that active `dataset:<id>` records still reference the last-known-good release until coherent commit.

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
6. Verify all active dataset records share the expected release ID and pass read-back.
7. Confirm no employee-facing sync/loading/progress UI.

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
