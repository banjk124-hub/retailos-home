# Hamper Data Pipeline & Product Row Identity

## Verified source boundary

The repository contains `scripts/STEP_7_SNAPSHOT_PUBLISHER.gs`, which publishes the `TỒN GIÁ` sheet as dataset `ton-gia`. The publisher reads a separate spreadsheet documented in [RetailOS Data Map](../../retailos-data/DATA_MAP.md).

The upstream RAW/workbook collection and complete Apps Script ETL chain are not fully represented in this repository. Full RAW → ETL → TỒN GIÁ lineage is not verified. Do not infer an upstream stable row ID from publisher output.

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

`parseSeasonalCatalogRows()` requires exact header count/order. Blank rows are skipped. A non-array row, wrong row width, missing GOLDCODE or missing product name throws and fails the whole parse. Invalid stock becomes `null`; invalid image becomes `null`. Price belongs to Hamper.

Snapshot-local row IDs: one row per GOLDCODE → `gold:<GOLDCODE>`; multiple rows with unique pair → `gold-bar:<GOLDCODE>:<BARCODE>`; repeated/blank BARCODE in a multi-row group → `ambiguous:<GOLDCODE>:<sourceRowNumber>`.

Source row number is diagnostic/order metadata, not a permanent product ID. No aggregation/deduplication occurs. Row fingerprint includes source row number, source cells, row ID and normalized fields; it detects content/order changes but does not prove permanent upstream identity.

## Hamper projection and rules

Hamper processor version is `5`. It projects Seasonal rows, parses `GIÁ BÁN HIỂN THỊ`, prepares search text and records source/processor identity. Diff classifies price, stock, product information, identity, source metadata, row-order-only, added/removed and unknown rows. Duplicate groups match only on exact unique GOLDCODE + BARCODE; ambiguous unmatched rows are unknown, not guessed.

Hamper reads only `GIÁ BÁN HIỂN THỊ` (column 11), never falls back to `GIÁ BÁN` (column 6). A single valid price line is applied; with promotion plus `THƯỜNG`, promotion is applied and ordinary price retained as reference. Unknown formats are invalid, not guessed. Money is integer VND. Unknown stock is unavailable; zero stock is view-only; quantity cannot exceed stock. Hamper does not reserve/decrement stock.

## Findings

**HMP-FINDING-001 — draft resolver can remap without checking stored barcode.** `resolveHamperDraftProduct()` returns the sole current row for a GOLDCODE before checking stored barcode/identity mode. `scripts/test-tet-hamper-pricing.mjs` explicitly expects a previously pair-identified draft to resolve to the sole current row even if its barcode differs. This conflicts with the no-guessing requirement when continuity cannot be proven. Decide the safe transition rule, then change resolver/tests together. No code/test changed in this review.

**HMP-FINDING-002 — row quarantine absent.** Parser throws on malformed row width or missing GOLDCODE/name. It has no quarantine output preserving raw row, provenance and validation reason. HMP-02 remains open.

HMP-01 requires full upstream lineage, observed duplicates, stable/unstable discriminator analysis, safe resolver behavior and migration impact. HMP-02 requires validation matrix, valid/quarantined/rejected classification, atomicity, provenance and tests. Do not change the 11-column publisher contract before tracing ETL and consumers.
