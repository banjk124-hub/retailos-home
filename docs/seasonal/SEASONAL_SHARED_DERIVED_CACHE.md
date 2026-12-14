# Seasonal Shared Derived Cache

**Status:** P3 source implementation merged in PR #339 and present on DEV main. Exact-head CI #3495 and post-merge CI #3496 passed; authenticated multi-device acceptance remains separate. Source data remains in Data Platform Shared Local Cache. No Cloudflare or Supabase schema, API or Realtime change is part of this derived-cache layer.

**Hamper consumer:** see [Hamper technical tree](./hamper/README.md). Seasonal owns normalized source rows; Hamper owns its price/search projection.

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

- [x] Source implementation is merged on DEV main; PR #339 exact-head CI #3495 and post-merge CI #3496 passed.
- [x] Duplicate GOLDCODE rows remain distinct in Seasonal cache and Hamper projection fixtures.
- [x] Same release/date with a different Shared Cache commit triggers reprocessing.
- [x] Same processed identity skips redundant recomputation/writes.
- [x] Changed input is reconciled at row level; added/removed rows are tracked.
- [x] Older source and failed/malformed processing retain last-known-good derived cache.
- [x] First Snapshot commit initializes the derived cache in automated browser coverage.
- [x] Two tabs receive local Shared Cache invalidation without polling in automated coverage.
- [x] Hamper Working State is preserved by catalog refresh in automated coverage.
- [ ] Authenticated physical-device cold/warm reinstall and account acceptance remain separate gates.
- [ ] Row quarantine is not part of the current parser; see HMP-02.
