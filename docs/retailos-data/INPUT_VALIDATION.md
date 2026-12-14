# RetailOS Data Input & Validation — Audit and Design

**Status:** Source-grounded design proposal; owner direction accepted 2026-12-14. No runtime implementation is claimed.
**Baseline inspected:** DEV main 06a81ae51d498cf66e0bae4f4a4d5f82dfb98507.
**Scope:** App-side data intake and validation after a source payload has been delivered to the device. This document does not redefine upstream ETL, publisher contracts or each Feature's business rules.

## 1. Design objective

A single missing value or isolated malformed row must not automatically make an otherwise usable dataset fail. Preserve all safe information, isolate defects, expose precise diagnostics and let each consuming action decide whether the available information is sufficient.

The system must distinguish:

- **Dataset-level rejection:** the payload cannot be safely interpreted as the declared dataset (e.g. invalid manifest/hash/encoding, incompatible header/schema, corrupted envelope or loss of row boundaries). Do not replace the active Shared Cache or last-known-good derived output.
- **Row-level quarantine:** a specific row is identifiable but violates a consumer's validation contract. Preserve the raw row and provenance; exclude it only from operations that require the missing/invalid information. Continue with independent valid rows when safe.
- **Field-level degradation:** an optional or non-critical field is missing/invalid. Preserve the row and mark that field unavailable; do not quarantine the whole row unless a particular operation requires it.
- **Accepted row:** valid for the declared consumer contract and available to eligible actions.

A repeated GOLDCODE, changed BARCODE, duplicate row or missing optional field is not automatically an error. Identity and duplicate semantics are owned by the relevant business workflow.

## 2. Current source audit

| Boundary | Current source evidence | Current behavior / gap |
|---|---|---|
| Snapshot transfer and Shared Cache | src/features/data/snapshotReleaseRuntime.ts, moduleDataService.ts; RetailOS Data SYSTEM §5–7 | Data Platform validates release/dataset integrity and atomically commits Shared Cache. Shared Cache treats payloads as source records; it does not define Feature row semantics. |
| Shared Cache consumer lifecycle | src/features/data/sharedDatasetConsumer.ts | Per-consumer startup, invalidation, authoritative reread, serialized/coalesced reconciliation, foreground/online/pageshow recovery and capped retry. It does not provide a reusable row validator or quarantine store. |
| Seasonal catalog parser | src/features/seasonal/data/seasonalCatalogCache.ts | Requires exact header count/order. Blank rows are skipped. Non-array/wrong-width rows and missing GOLDCODE/name throw and fail the whole parse. Invalid stock/image are converted to null. No row quarantine or retained validation diagnostics. |
| Hamper projection | src/features/seasonal/hamper/hamperCatalogSync.ts, hamperSnapshotDiff.ts | Consumes Seasonal normalized rows and performs a feature-owned projection/diff. Do not move price parsing or business projection into Data Platform. |
| Stocktake Import | src/features/stocktake-import/services/stocktakeImportParser.ts and its feature-owned components | Local XLSX parser and conflict/merge workflow. It has separate file-format and row-recovery semantics; do not force it into a catalog-specific validator. |

### Confirmed gap

Seasonal currently has an all-or-nothing parser boundary for row-shape and required-value errors. It cannot report accepted rows plus quarantined rows. A malformed isolated row can therefore prevent the entire derived catalog from being refreshed, even when the remaining rows are usable.

### Scope guard

The Shared Cache's transport/integrity checks remain dataset-level. Row validation is applied by the consumer that understands the relevant schema and business meaning. A generic platform contract may carry validation results and diagnostics, but must not guess whether a field is required for every Feature.

## 3. Proposed validation contract

Introduce a reusable **validation result shape**, not a universal business schema:

- acceptedRows: normalized rows safe for the declared consumer contract.
- quarantinedRows: raw row payload, source dataset identity, source row/index when available, reason codes, field paths, severity and processor/schema version.
- fieldDiagnostics: optional missing/invalid field observations that do not require row quarantine.
- summary: total, accepted, quarantined, field-degraded and skipped-blank counts.
- datasetDecision: accepted, accepted-with-quarantine, or rejected, with explicit reason.

Feature/domain validators own:
- Required versus optional fields.
- Normalization and coercion policy.
- Whether a row with a missing value can still serve some read-only or lookup actions.
- Whether a particular error makes row boundaries or business interpretation unsafe.
- Stable reason codes and recovery rules.

Shared infrastructure may own:
- Common result/diagnostic types.
- Safe retention and bounded size/count policy for quarantine evidence.
- Atomic persistence helpers where storage ownership allows.
- Metrics/observability and common test fixtures.

It must not infer business meaning, silently fill values, merge/deduplicate rows or decide feature readiness.

## 4. Validation decision rules

1. Validate dataset envelope/schema before row processing. Incompatible header/schema or corrupted dataset structure rejects the candidate dataset and preserves last-known-good.
2. Validate rows independently when row boundaries remain trustworthy.
3. Keep valid rows even when another row is quarantined, provided no cross-row invariant makes partial use unsafe.
4. Missing optional fields remain accepted with a field diagnostic or null/unavailable representation defined by the consumer.
5. A missing field that prevents one action does not automatically make the entire row unavailable to every action. Preserve what is known; readiness is action-scoped.
6. Never silently drop a nonblank row. It must be accepted, quarantined or cause explicit dataset rejection.
7. Never invent replacement values or arbitrary rejection thresholds. Any threshold must be justified by a concrete integrity invariant and owner-approved contract.
8. Commit accepted output, quarantine diagnostics and source/processor identity coherently. A failed commit must retain last-known-good output and prior processed identity.
9. Bound quarantine retention and raw payload size; diagnostics must not become an unbounded second copy of the dataset.
10. A later valid source may clear/resolve quarantine only through an explicit reconciliation rule; do not erase evidence before the replacement commit succeeds.

## 5. Readiness integration

Validation outcome is an input to PCR-01 readiness, not a global on/off switch.

Examples:
- Missing display name may block a name-dependent product presentation but need not block a barcode-only lookup if the business contract permits it.
- Missing stock may allow reference/lookup but must not permit a quantity operation that depends on known stock.
- Invalid price must block price-dependent save/calculation, not unrelated navigation or data browsing.
- A quarantined row is excluded only from actions that require its invalid data; unaffected rows remain usable.

The feature defines its action matrix. PCR-01 governs continuity and when valid output may replace displayed content. ED owns the experience response and navigation/interaction timeline; it does not wait for background validation.

## 6. Acceptance criteria

- One malformed row does not discard independent valid rows.
- Dataset/schema corruption rejects the candidate and preserves last-known-good.
- Optional missing fields do not become fatal by default.
- Raw quarantined values, provenance and stable reason codes are retained.
- No nonblank row disappears silently.
- Partial output and diagnostics commit atomically or have a documented recovery protocol.
- Readiness is action-scoped and does not globally block the Feature.
- Duplicate GOLDCODE/BARCODE patterns are preserved unless the owning business flow explicitly defines a conflict.
- Large-dataset tests cover memory bounds, processing duration, quarantine bounds and last-known-good recovery.

## 7. Implementation sequence

1. Inventory every app-side input/parse boundary and classify envelope, row and field validation ownership.
2. Define common validation result/diagnostic types without centralizing feature schemas.
3. Implement the first vertical slice in Seasonal catalog because the all-or-nothing row parser is source-confirmed.
4. Add fixtures for missing optional fields, missing action-critical fields, wrong row width, blank rows, duplicate codes/barcodes and mixed valid/invalid datasets.
5. Add atomic cache/quarantine commit and recovery tests.
6. Extend the contract to other Features only where their input semantics justify it.

No upstream ETL changes, publisher schema changes, database migrations or Production settings are part of this proposal.
