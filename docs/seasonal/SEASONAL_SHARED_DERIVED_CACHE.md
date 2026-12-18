# Seasonal Shared Derived Cache

## Purpose

The Seasonal derived cache provides a normalized, row-preserving local projection of the committed `ton-gia` snapshot. It is a consumer-ready data contract, not a new source of truth and not a business workflow store.

## Ownership boundary

- **Data Platform:** publishes verified source snapshots and commits them to the Shared Local Cache.
- **Seasonal processor:** reads the committed source, validates the expected column contract, normalizes rows and atomically commits the derived result.
- **Downstream consumers:** read the normalized projection and own their own business interpretation, selectors, calculations and working state.

## Data integrity

- Preserve every valid source row as a distinct record.
- Retain all 11 original source cells, in original order and value types, in `sourceColumns`.
- Do not deduplicate or aggregate source rows.
- Single-row GOLDCODE groups use GOLDCODE identity. Multi-row groups require a unique GOLDCODE + BARCODE pair. Repeated or blank pairs remain explicitly ambiguous.
- Persist source release/date, Shared Cache commit identity, source schema version and processor version with the derived output.
- Reconcile added, changed, removed and unchanged rows without rewriting unaffected rows.
- Commit derived rows and their metadata together, then verify the committed result by read-back.

## Runtime continuity

- Reuse the last-known-good derived cache while a newer source is being processed.
- Background processing and retries remain silent to employees.
- A failed or incomplete parse must not replace valid cached output or advance the processed-input identity.
- An unchanged source and processor identity must not trigger redundant row writes.
- Data arrival must not reset an active page or overwrite employee-entered state owned by a consumer.

## Planned Hamper Kit downstream use (not implemented)

The Hamper Kit rebuild is a planned downstream consumer of this normalized projection. Display and Customer use it for loose-product selection and each owns a separate feature cache/processor. Ready-made kits have a distinct upstream supplied-kit feed and may resolve validated references against Seasonal products; their supplied-kit records are not sourced from this projection. Ready-made also owns a separate feature cache. The picked-list replica is a separate fourth cache populated only from authoritative committed Display/Customer records; it does not consume the Seasonal catalog as its authority.

Display and Customer must read this derived cache rather than parse raw ton-gia or create a second loose-product lookup. Ready-made must use its own upstream feed adapter and may resolve explicit Seasonal references here. Do not move business pricing/stock/customer rules into the Seasonal processor. It must preserve rowId, source release/date/commit identity, schema/processor version and identityAmbiguous. The existing displayPriceRaw is not a validated applied-price/promotion contract; pricing-dependent calculations require a separate source/business audit.

The Seasonal-derived-cache event is an invalidation hint. A Hamper consumer must re-read the committed local derived cache after the event and must not assume a raw Shared Cache update means Seasonal processing has already committed. No Hamper consumer is implemented in the current clean-slate baseline.

See [Hamper domain entry](./hamper/README.md) and [Hamper PCR-01 Data Architecture](./hamper/PCR01_DATA_ARCHITECTURE.md).

## Boundaries

This cache does not own pricing rules, inventory actions, customer workflows, remote feature persistence or presentation choreography. It does not introduce a network sync/realtime path for derived product rows. Consumers may use the shared projection where its source contract fits, but must not move business meaning into the Seasonal parser.

Home status indicators read the committed Shared Cache and Seasonal processing diagnostics separately. See [Home Shared Data Status](../home/HOME_SHARED_DATA_STATUS.md).


## Hamper downstream owner decisions — 2026-12-18

See [Hamper Owner Decisions & Next Plan](./hamper/OWNER_DECISIONS_AND_NEXT_PLAN.md). Seasonal remains the normalized source authority and preserves raw GIÁ BÁN HIỂN THỊ; Hamper owns its price/promotion interpretation in a feature-derived projection. Display and Customer reconcile every relevant source-derived field on a new Seasonal snapshot, not price alone. Each capability owns incremental processing and must not overwrite Working State. Use one architecture for approximately 7k to 30k rows. No ETL re-audit or alternate price dataset is a Hamper prerequisite.

## Display consumer contract refinement — 2026-12-18

The Display-specific business interpretation and selected-field projection are documented in [HMP-VS-01A Display Discovery](./hamper/view-specs/VS-01A-DISPLAY-DISCOVERY.md). Seasonal continues to preserve the 11-column source and raw `GIÁ BÁN HIỂN THỊ`; Display owns applied-price, regular-price, promotion-note and discount-presentation interpretation. A stock snapshot is source availability, not a record of physical collection. Display resolves stock-zero changes against its local Working State and must not rewrite committed Hamper content after commit.
