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

## Boundaries

This cache does not own pricing rules, inventory actions, customer workflows, remote feature persistence or presentation choreography. It does not introduce a network sync/realtime path for derived product rows. Consumers may use the shared projection where its source contract fits, but must not move business meaning into the Seasonal parser.

Home status indicators read the committed Shared Cache and Seasonal processing diagnostics separately. See [Home Shared Data Status](../home/HOME_SHARED_DATA_STATUS.md).
