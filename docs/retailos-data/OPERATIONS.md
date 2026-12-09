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
| GET | `/v1/latest` | Latest release manifest | Employee bearer token (PR #324) |
| GET | `/v1/datasets/:releaseId/:datasetId` | Download immutable gzip dataset | Employee bearer token |
| POST | `/v1/publish/:releaseId/:datasetId` | Upload immutable dataset object | Publisher secret |
| POST | `/v1/publish/:releaseId/commit` | Verify objects, write manifest, update latest release | Publisher secret |
| GET | `/ws` | Legacy authenticated WebSocket compatibility | Employee token in subprotocol |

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

**PR #324 branch:** `feat/data-sl01-latest-release-discovery`, HEAD `5aa930264edd20ba90fcbd545defdbf7b21866d5`.

- `App.tsx` starts `startSnapshotReleaseRuntime` for the authenticated employee session and stops it on cleanup.
- Runtime uses authenticated `GET /v1/latest` at initial start, `online`, and foreground `visibilitychange`.
- It does not create a persistent WebSocket or periodic polling timer.
- It checks Cloud even when local cache is complete; same-release cache skips only payload download.
- It downloads all five current datasets with `Promise.all` and one `AbortController`.
- It verifies compressed SHA-256, gzip decode, exact hard-coded headers, row widths and manifest row/column counts.
- It commits the five records through the existing IndexedDB transaction and reads them back.
- No durable per-dataset journal, staging checkpoint, dataset-level resume or device acknowledgement is implemented.
- Retry is bounded to three delayed attempts per discovery/sync failure sequence; inspect source before changing retry policy.

**CI evidence:** the previous documentation-only HEAD `191537f` passed TypeScript/production build; the current HEAD `5aa9302` adds Worker latest-discovery edge-case tests and its CI run is in progress. Supabase Preview is skipped because this branch is not associated with a Supabase Branch. This is not DEV runtime or physical-device acceptance.

## 5. IndexedDB compatibility boundary

- Database: `retailos-module-data`
- Version: `1`
- Object store: `snapshots`
- Key path: `moduleId`
- Existing module records use module IDs.
- Shared dataset records use `dataset:<id>` as the `moduleId` value.

Before implementing DP-02 journal/staging:
1. Trace every reader/writer of `snapshots` and every record type.
2. Keep existing module and dataset record reads compatible.
3. Define a disjoint, validated key namespace for journal/staging if retained in this store.
4. Test upgrade/open behavior across tabs and existing IndexedDB records.
5. Do not bump DB version or create a new store/database without a demonstrated need and migration tests.

## 6. Legacy module sync — do not conflate

`moduleDataService.ts` still contains the Apps Script module-manifest synchronization path (`syncAuthorizedModuleData`) in addition to Shared Cache dataset APIs. Its active call sites and interaction with the new Snapshot runtime must be traced before removal or consolidation. Do not assume this path is inactive merely because PR #324 replaces the app-level Snapshot WebSocket.

## 7. Silent processing and diagnostics

- No employee-facing sync, loading, progress, badge, toast, banner, spinner or wait UI for background data lifecycle.
- Keep last-known-good cache readable during candidate work.
- Pipeline errors/retries belong in internal diagnostics and logs, not employee UI.
- Show a business warning only when a specific operation becomes unsafe/unavailable, and describe that impact rather than the internal pipeline failure.
- DEV diagnostics are opt-in via `?dataDiagnostics=1`; keep them out of normal employee experience and Production unless explicitly authorized.
- Never log access tokens, publisher secrets or dataset payloads.

## 8. Verification runbook

### Source and CI
1. Record exact branch and HEAD SHA.
2. Check exact-head CI result; distinguish build/test success from skipped integrations.
3. Inspect Worker route and client runtime source at the same commit.

### DEV runtime (not yet evidenced for PR #324)
1. Confirm deployed DEV Worker version and route availability.
2. Confirm unauthenticated `/v1/latest` is rejected and valid employee token returns the latest manifest or null release.
3. Open the DEV app, authenticate and confirm discovery at startup.
4. Test current release (no payload download), newer release (download/validate/commit), offline then online, and foreground return.
5. Verify all active dataset records share the expected release ID and pass read-back.
6. Confirm no employee-facing sync/loading/progress UI.
7. Close/reopen during transfer; until DP-02 is implemented, expect the current batch to abort and potentially redownload.

### Production
No Production deployment, migration or promotion is authorized by this PR/document update.

## 9. Troubleshooting

| Symptom | Check |
|---|---|
| Latest discovery fails | Employee session, `AUTH_SERVICE`, `/v1/latest`, Worker/DO logs |
| Dataset 401 | Token/session validity and Worker auth upstream |
| Dataset 404 | Release ID, dataset ID, R2 key and publication completeness |
| Checksum/header mismatch | Compare publisher payload, manifest metadata and client/Worker schema |
| IndexedDB transaction fails | Quota, blocked tab, transaction error and existing keyPath |
| Cache not refreshed | Cloud latest release, local release IDs, diagnostics; do not add polling as first response |
| Repeated download after app close | Expected limitation until DP-02 durable journal/resume is implemented |

## 10. Ownership

- [SYSTEM.md](./SYSTEM.md): architecture and boundaries.
- [LIFECYCLE.md](./LIFECYCLE.md): DP phase requirements and acceptance.
- [DATA_MAP.md](./DATA_MAP.md): current publisher inventory/schema.
- PCR-01 v1.1: rendered-content continuity and silent data processing.
- [PWA_RUNTIME_RELEASE.md](../ai-context/PWA_RUNTIME_RELEASE.md): application code/assets release, separate from data release.
