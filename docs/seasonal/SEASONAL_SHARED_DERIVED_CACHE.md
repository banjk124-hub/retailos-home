# Seasonal Shared Derived Cache

**Status:** Implemented on `main`; P6 source audit completed. Mainline CI #3625 passed the preflight and Data Platform IndexedDB/recovery runtime suite. Source data remains in Data Platform Shared Local Cache. No Cloudflare or Supabase schema, API, or Realtime change is part of this layer.

## 1. Ownership and data path

`Cloudflare Snapshot Worker / R2` publishes immutable source releases. The authenticated app runtime downloads and verifies a release, then Data Platform atomically commits the source datasets into its existing IndexedDB Shared Local Cache.

Seasonal consumes that committed local source and creates a normalized, row-preserving projection:

```text
Snapshot release
  → Data Platform Shared Local Cache (source of truth)
  → Seasonal Shared Derived Cache (normalized reusable rows)
      → Hamper Feature Cache (Hamper price/search projection)
      → Tết catalog (future consumer; not implemented in P3)
      → Hamper Kit (future consumer; not implemented in P3)
```

The Seasonal cache is a local IndexedDB projection, not a second cloud data platform. It does not fetch source data, publish releases, or communicate with Supabase. No new server cost or network dependency is introduced.

## 2. Current input contract

P3 processes only the committed dataset ID `ton-gia`. The source workbook, header order, raw dataset, release manifest and Data Platform cache schema are unchanged.

Seasonal owns the common normalization of:
- Source row number and source label.
- GOLDCODE and BARCODE as strings.
- Product name.
- Stock raw text and parsed integer.
- Validated image URL.
- Raw `GIÁ BÁN HIỂN THỊ` text.
- All 11 original source cells in `sourceColumns`, retaining original column order and value types for future Seasonal consumers.

Hamper retains its own price interpretation, price baseline, search projection, quantity validation, Feature Cache and Working State. In particular, Hamper's price parser does not fall back to `GIÁ BÁN`.

## 3. Row preservation and identity

Every non-empty source row remains an independent Seasonal row. The processor does not aggregate, deduplicate, split barcodes or merge products.

Identity is conditional on current source multiplicity:
- One row for a GOLDCODE: `gold:<GOLDCODE>`.
- Multiple rows: `gold-bar:<GOLDCODE>:<BARCODE>` when the pair is unique.
- Repeated/blank BARCODE inside a multi-row GOLDCODE group: an explicitly ambiguous row key including the source row number. Consumers must not guess a match.

The row number is snapshot-local diagnostic/order metadata, not a permanent product ID. A multi-row barcode change is not silently resolved to a different row.

## 4. Cache storage and reconciliation

IndexedDB database: `retailos-seasonal-derived-cache`.

- `dataset-meta`: source identity, processor/schema versions, row count and last reconciliation statistics.
- `product-rows`: one record per `(datasetId, rowId)`, with a normalized row fingerprint that covers both the complete original source row and normalized fields, plus a row-set fingerprint stored in metadata.

The commit runs in one read-write transaction. It compares the incoming normalized rows with the current rows:
- New row ID → insert.
- Same row ID with changed normalized fingerprint → update.
- Existing row ID absent from the new source → delete.
- Same row ID and fingerprint → no row write.

The metadata and all row writes are read back before the transaction is accepted. Each row fingerprint is revalidated on read; the row-set fingerprint detects missing, extra or reordered records. Corrupt derived rows are rebuilt from the still-authoritative source cache. Consumers never receive a partial cache. A malformed source, invalid row, older source or failed IndexedDB transaction leaves the last-known-good cache intact.

The processor identity includes:
- Dataset ID.
- Release ID and snapshot date.
- Exact Shared Cache commit identity (`commitId`, with legacy `cachedAt` fallback).
- Source schema version.
- Seasonal cache schema and processor versions.

A source commit can change while release ID/date remain the same. That still invalidates the derived cache. If all source and processor identity fields match, processing and writes are skipped.

## 5. Lifecycle and events

`startSeasonalCatalogSync` runs from the authenticated App runtime, not from the Seasonal route. It uses the existing app/session-scoped `startSharedDatasetConsumer` lifecycle.

Reconciliation is triggered by:
- Authenticated app/session startup.
- Relevant committed Shared Cache invalidation.
- Explicit feature-entry reconciliation request.
- Visibility/pageshow restoration and online recovery.
- Capped retry after an actual processing/storage failure.

There is no periodic timer, Cloud/API polling, Supabase Realtime, Presence or background Worker business logic. The derived-cache event contains dataset/source identity metadata only; consumers reread IndexedDB instead of receiving product rows in the event payload.

## 6. Consumer boundary

Hamper consumes the Seasonal rows and creates its own Hamper Feature Cache. This preserves the independent lifecycles:
- Data Platform Shared Local Cache owns source snapshots.
- Seasonal Shared Derived Cache owns normalized Seasonal source rows.
- Hamper Feature Cache owns Hamper pricing/search projection and its processor version.
- Hamper Working State owns the employee's in-progress edits on that device.
- Saved finalized Hampers remain in the existing Supabase shared workflow.

The Tết product catalog and Hamper Kit are not activated by P3. They may consume the same Seasonal contract when their own data rules and workflows are defined; P3 does not invent their schemas or screens.

## 7. Explicit exclusions

- No Supabase migration, table, RPC, Broadcast topic or Realtime subscription.
- No Cloudflare Worker, R2 object, KV or D1 changes.
- No source workbook/ETL changes.
- No universal Feature Cache coordinator or central business scheduler.
- No deduplication, aggregation or inferred product identity.
- No change to the visibility/ownership of temporary employee working baskets.

## 8. P3 acceptance

- [x] Mainline CI #3625 and production build pass.
- [x] Duplicate GOLDCODE rows remain distinct through Seasonal cache and Hamper projection (SEASONAL-01).
- [x] Same release/date with a different Shared Cache commit reprocesses (HAM-10).
- [x] Same processed identity skips recomputation and writes (HAM-10).
- [x] Changed input updates changed row records; new/removed rows are reconciled (SEASONAL-01).
- [x] Older or malformed input retains last-known-good cache (HAM-01/HAM-11).
- [x] Fresh install builds the derived cache from the committed Shared Local Cache (HAM-12).
- [x] Two tabs converge through local Shared Cache invalidation without polling (HAM-13).
- [x] Catalog, Feature Cache and Working State have independent persistence lifecycles; authenticated physical-device draft-preservation acceptance remains open.
- [x] P4 diagnostics and Home indicator ownership are merged and covered by the Home status browser suite.

## 9. P6 — Hamper Snapshot Sync validation

P6 traces the consumer chain from Data Platform Shared Local Cache through Seasonal normalization and Hamper projection. The detailed source audit is recorded in [P6 — Hamper Snapshot Sync Audit](./P6_HAMPER_SYNC_AUDIT.md).

- Same-release source replacement is detected using source commit identity, not release/date alone.
- Seasonal normalization is route-independent and app/session-scoped; Hamper projection is a separate consumer of the Seasonal Derived Cache.
- Missed invalidation recovery is lifecycle-driven (startup, explicit feature entry, commit event, visibility/pageshow, online and bounded retry); there is no periodic polling.
- A valid projection commit emits a local invalidation; the active workspace rereads the committed Hamper Feature Cache.
- No snapshot catalog rows, temporary basket edits or draft state are sent through Supabase Realtime.
- CI #3625 passed the configured Data Platform IndexedDB/recovery suite, including HAM-10 through HAM-14 and SEASONAL-01.

**P6 result:** source architecture and regression coverage PASS. Exact day-11/day-13 source comparison and authenticated offline/reconnect device acceptance remain open; CI does not substitute for those checks.
