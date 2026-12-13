# Home Shared Data Status and Seasonal Diagnostics

**Status:** P4 implementation branch. All status is read from local IndexedDB; no new cloud endpoint, Supabase subscription or Worker is involved.

## 1. Two separate status domains

Home now distinguishes two data domains that were previously conflated:

| Indicator | Source | Purpose |
|---|---|---|
| Shared Cache | `getCachedSnapshotDatasets(SNAPSHOT_DATASET_IDS)` | Shows the five committed source datasets currently available on this device |
| Seasonal | Seasonal Derived Cache + local processor diagnostics | Shows whether `ton-gia` was normalized successfully and whether a last-known-good catalog is still being used |
| Notice calculation | Existing legacy module snapshot cache | Continues to calculate business notices; it does not represent Shared Cache release availability |

The top-level Home statusline no longer uses `snapshotNoticeStatus` as proof that Shared Cache is empty or ready. Legacy notice status remains scoped to the notification/briefing calculation and its copy now explicitly says “dữ liệu module”.

## 2. Shared Cache indicator

The hook reads the five required IDs from the existing Shared Local Cache:
- `ton-gia`
- `thay-doi-gia`
- `thung-lo`
- `date`
- `in-gia`

States:
- `loading`: initial local read is in progress.
- `empty`: no expected dataset is committed locally.
- `partial`: one or more but not all expected datasets are present.
- `ready`: all expected datasets are present with a consistent release ID, snapshot date and commit ID.
- `mixed`: present datasets span different release IDs, snapshot dates or commit IDs.
- `unavailable`: IndexedDB read failed.

The indicator displays dataset count and the committed snapshot date. A same-release/date upload with a new commit ID is still detected as a mixed source set until all expected datasets belong to the same commit. It does not infer cloud availability or claim a dataset is current merely because a browser is online.

## 3. Seasonal processor diagnostics

Home reads Seasonal metadata and an IndexedDB `count()` check (row count, source identity and processor version), not the full product-row payload. The Home statusline therefore does not materialize or scan the complete 7k-row catalog on each invalidation; the full row fingerprints remain validated by the catalog consumer. It compares the Seasonal metadata release/date/commit/schema identity with the currently committed `ton-gia` dataset. A same-release/date but new commit marks the derived cache as `stale` until Seasonal processing catches up.

The processor writes status to a separate local database, `retailos-seasonal-diagnostics`. This separation prevents a diagnostic failure from mutating or blocking the Seasonal catalog transaction.

Status fields include:
- State: `waiting`, `processing`, `ready`, `stale`, `degraded`, or `error`.
- Processor version and source release/date/commit identity.
- Last attempt and last successful processing timestamps.
- Row count and added/updated/removed/unchanged counts.
- Consecutive failure count.
- Sanitized error code/message (no stack trace or raw product payload).

A failed processing attempt retains the previous Seasonal catalog. If a last-known-good catalog exists, Home reports `degraded` and indicates that the old cache is being retained. Without a usable catalog, Home reports `error`.

Diagnostics writes are best-effort. A failure to write diagnostics never blocks a valid catalog commit.

## 4. Refresh lifecycle

The Home hook rereads IndexedDB on:
- Initial Home mount.
- Verified Shared Cache commit event.
- Seasonal derived-cache update event.
- Seasonal processor status update event.
- Page restore, visibility restore and browser online event.

There is no timer or polling loop. Events are invalidation hints; Home rereads the local database. The hook uses a monotonically increasing request ID so an older asynchronous read cannot overwrite a newer status.

## 5. Provider and cost boundary

- No Cloudflare Worker, R2, KV or D1 changes.
- No Supabase table, RPC, Realtime, Broadcast or Presence changes.
- No new network requests.
- Status is local and device-specific, matching the local cache that the user is actually consuming.

## 6. P4 acceptance

- [ ] Exact-head CI and browser tests pass.
- [x] Home reports 0/5, partial, ready and mixed release/date/commit states accurately.
- [x] Shared Cache commit events refresh Home without polling.
- [x] Seasonal ready/stale/degraded/error states render accurately.
- [x] Legacy module-notice status no longer drives the Shared Cache indicator.
- [x] Diagnostics survive reload and never replace the last-known-good catalog.
- [x] No cloud/Supabase resource or production data change.
