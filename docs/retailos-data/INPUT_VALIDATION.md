# Seasonal Tết — Input Handling Audit

**Status:** Feature-scoped audit and design notes; no implementation is claimed.
**Baseline inspected:** DEV `main` `06a81ae51d498cf66e0bae4f4a4d5f82dfb98507` (2026-12-14).
**Scope:** The current Seasonal catalog parser used by the Tết workflow. This is not a RetailOS-wide validation framework or a universal quarantine contract.

## 1. Confirmed source behavior

Source: `src/features/seasonal/data/seasonalCatalogCache.ts`.

- Header count and order are strict.
- Blank rows are skipped.
- Non-array rows, rows with an unexpected width, and rows missing GOLDCODE or product name throw and fail the complete parse.
- Invalid stock and image values are normalized to `null`.
- The current parser does not return row-level diagnostics or retain malformed rows as quarantine records.

**Confirmed issue:** an isolated malformed row can fail the entire Seasonal derived-catalog parse. This is the concrete case to evaluate; it does not establish that other Features need the same behavior.

## 2. Feature-specific handling questions

Before changing the parser, define the Seasonal Tết behavior for each observed input condition:

- Structural payload/header mismatch: determine whether the complete input is incompatible and must be rejected.
- Malformed individual row: determine whether it can be safely isolated while the remaining rows are still meaningful.
- Missing or invalid field: decide based on that field's actual use in Seasonal Tết; do not assume every missing value invalidates the row.
- Blank row: retain the existing skip behavior unless evidence shows otherwise.

Do not treat repeated GOLDCODE values, changed BARCODE values, renamed products or distinct source rows as defects by themselves. Preserve source multiplicity and the observed retail semantics. Do not deduplicate, aggregate, quarantine or force re-selection based only on those patterns.

## 3. Design constraints

- Keep validation close to the Seasonal parser that understands this input shape and its consumers.
- If row isolation is safe, preserve enough source-row context and a clear reason for diagnostics; do not silently discard nonblank malformed input.
- If partial parsing would make the resulting catalog misleading or unsafe, reject the Seasonal derived output explicitly.
- Preserve the last-known-good derived catalog when a replacement cannot be safely produced and committed.
- Do not add a platform-wide quarantine store, shared validation engine, universal error taxonomy or generic ingestion API as part of this work.
- Do not change the publisher's 11-column contract or trace upstream ETL for this task.
- Keep Hamper projection and business semantics outside the Seasonal parser.

## 4. Relationship to existing platform contracts

The Data Platform remains responsible for snapshot integrity and atomic Shared Cache publication. `sharedDatasetConsumer` remains the existing lifecycle/invalidation and reconciliation primitive; it is not a task scheduler and does not need replacement for this parser issue.

Seasonal owns its derived parsing decision and diagnostics. Any data-backed content transition remains subject to PCR-01, while ED owns the complete experience and interaction response. Neither requires a universal validation implementation.

## 5. Next step and acceptance

Do not implement a generic framework. First confirm representative malformed Seasonal input examples and the intended Tết behavior. A focused change is acceptable only when it demonstrates:

1. Valid rows remain correctly represented.
2. Invalid rows are either safely isolated with actionable diagnostics or cause an explicit parse rejection.
3. Repeated GOLDCODE/BARCODE patterns and distinct source rows remain intact.
4. Failed replacement does not destroy the last-known-good derived catalog.
5. Tests cover the actual Seasonal input cases and recovery behavior.

Other Features retain their own input and recovery semantics. Revisit them only when a concrete source audit demonstrates a problem.
