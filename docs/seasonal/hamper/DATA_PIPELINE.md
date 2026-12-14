# Hamper Data Pipeline & Product Row Identity

## Verified source boundary

The repository contains `scripts/STEP_7_SNAPSHOT_PUBLISHER.gs`, which publishes the `TỒN GIÁ` sheet as dataset `ton-gia`. The publisher reads a separate spreadsheet documented in [RetailOS Data Map](../../retailos-data/DATA_MAP.md).

Upstream RAW/ETL lineage tracing is out of scope. The current parser audit is limited to the Seasonal Tết input behavior. Do not infer a permanent product identity from the publisher's snapshot-local row metadata.

## Pipeline

Publisher emits `ton-gia` → Data Platform verifies and commits to Shared Local Cache → Seasonal normalizes to `retailos-seasonal-derived-cache` → Hamper projects to `retailos-hamper-feature` → workspace reads Feature Cache. Supabase is not used for per-product lookup.

## Current 11-column contract

| Index | Header | Use |
|---:|---|---|
| 0 | `NGUỒN` | Source |
| 1 | `GOLDCODE` | String business code; not globally unique |
| 2 | `TÊN SẢN PHẨM` | Name/search |
| 3 | `BARCODE` | String barcode/search/scanner |
| 4 | `TỒN` | Raw stock and parsed integer |
| 5 | `GIÁ BÁN` | Preserved; not Hamper price fallback |
| 6 | `NGÀY CẬP NHẬT` | Preserved |
| 7 | `THÔNG TIN` | Preserved |
| 8 | `ẢNH BARCODE` | Validated HTTP(S) URL |
| 9 | `BANNER` | Preserved |
| 10 | `GIÁ BÁN HIỂN THỊ` | Sole Hamper price input |

All original cells remain in `sourceColumns`; GOLDCODE/BARCODE remain strings and leading zeros must survive.

## Seasonal validation and identity

`parseSeasonalCatalogRows()` currently requires exact header count/order. Blank rows are skipped. A non-array row, wrong row width, missing GOLDCODE or missing product name throws and fails the whole parse. Invalid stock becomes `null`; invalid image becomes `null`. Price belongs to Hamper.

**Owner clarification (2026-12-14):** repeated GOLDCODE values are part of the observed catalog behavior and must not be treated as invalid by themselves. In the common case, repeated codes have the same selling price and barcode differences can reflect code changes; where rows represent genuinely distinct variants (e.g. apparel size/type), they are already represented as separate rows and may also have different names. AppSheet's long-running use has not shown a material business failure from this pattern. Do not aggregate, quarantine, reject or force re-selection solely because GOLDCODE repeats or BARCODE changes. Preserve distinct source rows and evaluate continuity against the actual re-described workflow. A changed name/barcode alone is not proof of a new product or a corrupt row.

Snapshot-local row IDs: one row per GOLDCODE → `gold:<GOLDCODE>`; multiple rows with unique pair → `gold-bar:<GOLDCODE>:<BARCODE>`; repeated/blank BARCODE in a multi-row group → `ambiguous:<GOLDCODE>:<sourceRowNumber>`.

Source row number is diagnostic/order metadata, not a permanent product ID. No aggregation/deduplication occurs. Row fingerprint includes source row number, source cells, row ID and normalized fields; it detects content/order changes but does not prove permanent upstream identity.

## Hamper projection and rules

Hamper processor version is `5`. It projects Seasonal rows, parses `GIÁ BÁN HIỂN THỊ`, prepares search text and records source/processor identity. Diff classifies price, stock, product information, identity, source metadata, row-order-only, added/removed and unknown rows. Duplicate groups match only on exact unique GOLDCODE + BARCODE; ambiguous unmatched rows are unknown, not guessed.

Hamper reads only `GIÁ BÁN HIỂN THỊ` (column 11), never falls back to `GIÁ BÁN` (column 6). A single valid price line is applied; with promotion plus `THƯỜNG`, promotion is applied and ordinary price retained as reference. Unknown formats are invalid, not guessed. Money is integer VND. Unknown stock is unavailable; zero stock is view-only; quantity cannot exceed stock. Hamper does not reserve/decrement stock.

## Findings

**HMP-FINDING-001 — resolver behavior requires business-flow rediscovery, not an assumed defect.** The current resolver returns the sole current row for a GOLDCODE before checking stored barcode/identity mode, and an existing test expects this behavior when a formerly pair-identified draft encounters one remaining row. Owner clarification confirms that GOLDCODE/BARCODE changes commonly occur without a meaningful business-product change and that the draft model itself may be replaced by the redesigned workflow. Do not change this resolver or its tests in isolation. Reassess identity continuity only after the owner re-describes the complete Product Explorer / selection / save flow.

**HMP-FINDING-002 — Seasonal parser is all-or-nothing.** Parser throws on malformed row width or missing GOLDCODE/name and does not return row-level diagnostics. This is a source observation, not a mandate to add quarantine; decide only after confirming the actual Seasonal Tết behavior needed.

HMP-01 is deferred to business-flow rediscovery; upstream ETL tracing is explicitly out of scope. The only confirmed parser issue is the Seasonal Tết parser's all-or-nothing handling of malformed row shapes and required values. Reassess a focused handling change against actual Seasonal business requirements. Do not introduce app-wide quarantine or validation infrastructure. Keep the 11-column publisher contract unchanged.
