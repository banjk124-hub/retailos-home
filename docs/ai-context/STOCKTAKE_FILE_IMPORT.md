# Xuất file — implementation contract

> **Documentation ownership:** This is the canonical Stocktake Import behavior and technical contract. `modules/EXPORT_FILE.md` owns the module's operational status, PR/branch checkpoints and resume procedure; it does not replace the business/technical contract here. Baselines and historical PR states in this file are evidence checkpoints, not live repository status. Verify current source and GitHub before implementation.

**Display name:** Xuất file.
**Stable module ID:** `stocktake-import` (do not rename without a data migration plan).
**Current main baseline:** `38192b2ce1c426edd6285594a57a2c2970bc14ee`.
**Current implementation:** UI-04E presentation refactor merged in PR #190 at `38192b2ce1c426edd6285594a57a2c2970bc14ee`. Final PR-head CI #1902 passed on `62a33ef4c06d5bf45a56d86f17ec34c73dc98198`; main CI and Build and deploy PWA workflows succeeded. Physical iOS/Android acceptance remains pending.
**Historical implementation:** PR #70–#73 and workspace v2 PR #74 were merged; PR #74 merge commit is `6ac1eefad1c47d87d2c83f9002050c8a7d7802fe`. Prior CI/device checkpoints below are historical evidence, not current branch state.
**Dedicated module record:** `docs/ai-context/modules/EXPORT_FILE.md`.

## 1. Goal

Provide an independent local workflow inside the existing **Kiểm kê** library. It accepts an Excel workbook from the device, extracts product barcodes and quantities, resolves one zone per data sheet, previews Stocktake-compatible output, and exports one TXT file per zone.

The feature must work without a network connection after the PWA has loaded. Follow-up source fingerprinting uses Web Crypto SHA-256 locally; workbook contents remain on-device.

## 2. Ownership and isolation

- `RetailModuleId` identifies business workflows; `ModuleDataId` identifies server snapshot datasets. These are deliberately separate.
- `stocktake-import` is a local-only workflow and must never be added to `MODULE_DATA_IDS`, the Apps Script manifest, or snapshot synchronization.
- The existing `StocktakeModule` remains an independent workflow.
- The workflow coordinator is `StocktakeImportModule.tsx`: it owns parser invocation, source fingerprint/duplicate detection, conflict and merge decisions, session state, dirty-edit state, IndexedDB operations, TXT/ZIP export, and PWA update blockers.
- `StocktakeImportPresentation.tsx` owns import/history workspace markup, conflict/new-session/clear confirmation UI, zone navigation, edit table and TXT preview. It receives a typed presentation model and action callbacks; it does not call parser, session merge, IndexedDB, clipboard, download or PWA update services.
- `stocktake-import.css` remains one feature-owned stylesheet and is imported by the presentation owner. UI-04E moves stylesheet import ownership only; it does not rewrite/split the stylesheet or select a new visual direction.
- UI-04E must not change parser precision, code-source precedence, SHA-256 fingerprinting, conflict review/merge/skip behavior, dirty-edit gating, persistence/history, TXT/ZIP contents or filenames.
- Import history uses a separate IndexedDB database: `retailos-stocktake-import`.
- Do not clear or migrate `retailos-stocktake` when clearing import history.
- Scanner Engine, camera lease/lifecycle, scanner contracts, stocktake entry schema, and current manual/scanner workflows are protected.

## 3. Input contract

Current reader accepts OOXML `.xlsx` workbooks. It reads:
- `xl/workbook.xml` and workbook relationships to enumerate sheets.
- Shared strings, inline strings and worksheet cell values.
- Cell style IDs to identify percentage-formatted numeric values.
- Scan worksheet rows for header-like table blocks without a fixed row cutoff; resolve each block independently.

Column detection:
- Resolve each row using the first non-empty value in this order: `BARCODE` → `CODE` → `GOLDCODE` → `TILLCODE`.
- Retain legacy `MÃ VẠCH` as a final compatibility fallback only when all four preferred source fields are absent/empty in the row.
- Store the resolved code and its actual source field in `barcodeSource`; manual corrections are marked `manual`.
- Recognize common Vietnamese/English aliases and detect each table block's columns independently.
- Quantity candidates include operational Vietnamese/English aliases for counted, actual-result and quantity fields.
- Header detection recognizes the four explicit code columns independently; it does not relabel or overwrite their original source fields.
- A row with no usable code is retained with a validation issue for manual correction; it is never silently dropped.

Data rules:
- Preserve barcode strings and leading zeroes when present in the workbook cell value; for numeric barcode cells, honor simple Excel zero-padding formats (e.g. `0000000000000`) when present.
- Preserve every source row, including duplicate barcodes. No deduplication or aggregation.
- Preserve raw numeric XML quantity tokens and apply Excel number-format precision using decimal-string arithmetic; do not round-trip through JavaScript floating-point numbers.
- For General format, follow Excel's 15-significant-digit behavior. Convert unambiguous decimal-comma edits to decimal-point output on save; ambiguous or incomplete input is rejected.
- For percentage-formatted numeric cells, convert Excel's stored fraction to its displayed percentage value and append `%` (e.g. `0.125` → `12.5%`).
- Missing barcode and malformed non-empty quantity values remain visible as validation errors. Rows with a recognized item code but no actual quantity are automatically moved to a recoverable excluded-row collection; they are omitted from TXT/ZIP but retained in the workspace and IndexedDB history.

## 4. Zone resolution

- Prefer a consistent explicit `VÙNG` / `ZONE` column when present; if a recognizable sheet name also exists, it must match the column value.
- Otherwise use a recognizable sheet name such as `BT01` or `540`.
- As a final fallback, inspect non-header metadata near the top of the sheet for a recognizable zone token.
- Each detected table block must resolve to exactly one zone. If one block contains multiple distinct zone values, report a blocking diagnostic; represent those zones as separate blocks.
- Multiple recognized blocks in the same sheet are supported. Blocks resolving to the same zone across sheets are aggregated into one zone output while preserving source order and duplicates.
- Generic names such as `Sheet1` are not treated as zone codes.
- Alphabetic-plus-numeric codes split into prefix and number (e.g. `BT01` → `BT`, `01`).
- Numeric-only codes are currently serialized as `ADRESSE,,540`. This is a compatibility assumption requiring business confirmation.

## 5. Output contract

Output mirrors the existing Stocktake text format:
- `NHAN VIEN,<employeeCode>,YYYY/MM/DD,HH:mm:ss`
- `ADRESSE,<prefix>,<number>`
- One `ARTICLE,<barcode>,<quantity>` line for every included row with a usable item code and actual quantity. Rows missing actual quantity are stored separately and are not written to TXT/ZIP.

Each zone becomes its own UTF-8 TXT file. Multi-zone export downloads a ZIP archive containing those independent TXT files; each zone can also be downloaded individually.

## 6. Preview, history and cache

- The workspace separates export-ready rows from excluded rows. The excluded-row view retains source workbook/sheet/row, item code, product name and exclusion reason, with per-row and bulk recovery.
- Import history stores the generated output, row-level source data, correction state and workbook diagnostics; the source workbook itself is not retained.
- History can restore and re-download previous output.
- Clear-history affects only `retailos-stocktake-import`.
- If IndexedDB history persistence fails, the parsed preview must remain available for immediate export.

## 7. Current limitations and acceptance questions

- Legacy binary `.xls` is not supported by the current reader.
- Numeric-only zone output `ADRESSE,,540` needs confirmation against the downstream import system.
- Percentage output includes a literal `%`; confirm that downstream parser accepts this representation.
- A single detected table block must resolve to one zone. Multiple zone values inside one block are not auto-split.
- No interactive column-mapping wizard exists yet; unsupported blocks provide sheet/row/column guidance so the operator can rename source headers and re-import.
- Unsupported populated blocks block the entire workbook export to prevent silent partial output.
- Real-device QA is required for iOS Safari/PWA and Android Chrome/PWA: local file picker, workbook memory use, IndexedDB, Blob downloads and ZIP downloads.
- Validate both supplied workbook examples and a multi-sheet workbook with multiple zones before release.

## 8. Verification

The feature adds `scripts/test-stocktake-import.mjs` to `npm run preflight`. The test covers pure header/zone/quantity/output rules and static offline/isolation guards. Full CI must also pass TypeScript, production build, GitHub Pages build and all existing scanner regression tests.

CI is not a substitute for physical-device file-picker/download QA or downstream acceptance of the TXT output.


## Follow-up hardening — desktop, decimal fidelity and editable review (2026-11-10)

**Implementation branch:** `feat/stocktake-import-desktop-editor`; PR pending.

- Output filenames now identify the zone only: `BT01.txt`, `540.txt`; ZIP name is `KIEM_KE_IMPORT.zip`. The `NHAN VIEN` date/time record inside TXT is retained for compatibility with the existing Stocktake file contract; confirm separately if that record should also change.
- Excel numeric cells are formatted from their exact OOXML decimal token using the cell's number format. The formatter rounds to the displayed decimal precision without converting the quantity through JavaScript `Number`; General format follows Excel's 15-significant-digit behavior.
- `BARCODE` is preferred; if blank, the same row's `GOLDCODE` is used. If neither is present, the row is retained with an actionable validation issue so an operator can correct it.
- Header detection recognizes more operational aliases, scans all worksheet rows, supports different layouts across sheets and multiple table blocks within one sheet, and aggregates tables for the same zone into one TXT. Unsupported header blocks are reported with sheet, row and suggested column names; partial workbook export is blocked to prevent silent omissions.
- A per-zone edit/save workflow persists active rows and excluded source rows in isolated IndexedDB history. Add, duplicate and delete are available in edit mode; cancel restores both row collections. Export is blocked for unsaved or invalid active rows, but excluded rows do not block export.
- Workflow IDs are now defined independently of snapshot IDs. Import history remains in `retailos-stocktake-import`, isolated from the shared snapshot database and Stocktake's own local data.
- Desktop uses a wide two-column zone/workspace layout; mobile retains a stacked layout. Lightweight transitions and `prefers-reduced-motion` support are included. The table is paginated at 100 rows per page.

**Acceptance still required:** verify decimal examples against the original Excel display, material GOLDCODE rows, mixed-layout/multi-table workbook, same-zone aggregation, edit/save/restore, and desktop browser download behavior. Also confirm whether date/time should remain inside the `NHAN VIEN` line.


## Operational review additions

- A zone can contain several recognized table blocks in one sheet, and the same zone can be assembled from different sheets. The parser preserves source sheet and row references in the review table.
- Each detected table block is resolved independently. If a workbook contains a header-like block that cannot be mapped, the parser reports its sheet and row and blocks export of the workbook to prevent partial output.
- Manual correction is scoped to one zone at a time. Unsaved edits prevent changing zones, replacing the workbook, opening history or closing the module. Save writes corrected row values into the import-only history record.
- Decimal-comma values typed during correction are normalized to decimal-point output on save. An incomplete decimal such as `19,` is rejected.
- Zone-only naming applies to current exports and history re-downloads. The date/time in the `NHAN VIEN` content line is intentionally retained until the downstream consumer is confirmed not to require it.
- Desktop layout uses a two-column zone navigator and editor workspace. Mobile uses a stacked layout; row review is paginated to keep large workbooks responsive.


**Contract reconciliation (2026-11-10):** The original PR #69 parser limitations above have been superseded where noted by PR #70. In particular, header scanning is no longer limited to the first 40 rows; table blocks are detected independently; same-zone blocks across sheets are aggregated; BARCODE falls back to same-row GOLDCODE; and history stores editable row-level data. The remaining one-zone-per-block limitation and lack of an interactive mapping wizard are intentional and documented.


## 9. Follow-up — unified workspace, interaction states and additive multi-file sessions

**Business/session implementation:** PR #71 merged into main at `1c1afb5d2a9c89b955340735cf3f5e77a7f138b9`.
**Current UX branch:** `feat/stocktake-import-native-workspace`.
**Current UX PR:** https://github.com/banjk124-hub/retailos-home/pull/72 (draft).
**Current CI:** RetailOS CI run #534 passed on `2dc003ad4b1a17556fd18188b30206ae3bf06670`. This includes the full preflight, TypeScript, production build, GitHub Pages build and existing scanner regression suite. Physical-device QA is not implied by CI.

### Unified workspace contract

- Keep the existing module shell, import area, zone navigator, selected-zone identity and business data. The UX redesign must not alter parser or session semantics.
- Use one continuous zone workspace. The review/edit table is the primary surface; there is no separate Output/Editor mode and no mutually exclusive `zoneLayer` state.
- Read-only review and edit mode share the same table. Entering edit mode changes the row controls in place; cancel restores the edit baseline; save persists the corrected zone.
- Generated TXT is a secondary, expandable inspector (`details`) below the table. It is not a second workspace. It uses the same `activeZone.content` payload as Copy, per-zone Download and ZIP generation.
- Keep TXT Preview as a read-only inspector. Operator Copy and per-zone Download controls are in the active zone heading beside Edit, so no scroll to the preview is required.
- TXT preview/copy/download are unavailable while the active zone has invalid active rows, is editing or dirty/unsaved, has no exportable rows, or the workbook has blocking issues. Excluded rows do not block export; an all-excluded zone is omitted from ZIP and must be recovered before that zone can produce a TXT.
- Keep the zone navigator stable while editing. A dirty zone cannot be abandoned, replaced by another import, or exported until the operator saves or cancels.
- Keep the table paginated at 100 rows. Preserve source filename, fingerprint prefix, sheet and source-row provenance.

### Workflow and state contract

- Preserve the business sequence: Import → Review → Edit (optional) → Confirm/save → Export. A preview is an inspection surface, not a separate workflow state.
- Separate in-memory data changes from IndexedDB persistence. A failed history write must never be presented as saved; the active in-memory session may remain available but is explicitly marked as not persisted.
- Keep action-level loading feedback for workbook import, zone save, ZIP generation, history clear and history re-export. Do not report success until the operation completes.
- Feedback is rendered inline in the workspace, not as a floating overlay. Only one current notice is shown; success/information notices auto-dismiss after approximately 2.6 seconds, while warnings remain until replaced. Errors remain in one persistent alert surface until explicitly cleared. Diagnostics are collapsed and bounded to the first 8 blocking issues and 8 warnings; the underlying session data is retained without rendering an unbounded log feed.
- With an active session, Add file and New session are aligned in one compact action row. Without a session, the file-picker action occupies the available width.
- The all-zone ZIP action is placed beside the zone-list heading and is rendered only when the active session contains more than one zone.
- The application frame is fixed to the viewport. The main content, zone list and data table use independent bounded scrolling; the wide desktop workspace is prioritized while mobile keeps a compact stacked zone navigator and touch-friendly controls.
- Inline feedback has semantic success, warning and information treatments. Persistent errors remain separate alert states. Loading, disabled, invalid, dirty, saved and completed states must not be represented by the same visual treatment.
- Keep `outputReady`, row validation, dirty-zone checks and workbook blocking diagnostics as the source of truth for export guards.
- Track each zone's latest action state independently: ready, saved, copied, TXT downloaded, ZIP exported, dirty or invalid. A data edit invalidates the prior output state; a restored history session is marked saved.

### Visual and motion contract

- Use the shared RetailOS motion tokens where available. Prefer transform/opacity transitions; avoid layout-thrashing animation, continuous decorative motion and unnecessary remounts.
- Use restrained 260–360 ms spatial transitions for workspace reveal and disclosure content, with clear pressed/active feedback on buttons and icon-bearing controls.
- Respect `prefers-reduced-motion` and `data-power-mode="conserve"`. On narrow/mobile layouts, avoid expensive sticky-header backdrop blur.
- Maintain visual hierarchy by purpose: red for primary workflow actions, blue for technical/TXT inspection, green for persisted/valid states, amber for pending/unsaved states and red error treatment for invalid data.
- Compact text containers to their content. Avoid wide empty cards around short labels; use unused space only when it provides useful status, metadata or an actionable control.
- Desktop uses a zone navigator beside the workspace. Mobile stacks the navigator and workspace, keeps zone navigation horizontally accessible, and preserves table horizontal scrolling.

### Code-source precedence

`BARCODE` → `CODE` → `GOLDCODE` → `TILLCODE` → legacy `MÃ VẠCH` final fallback → manual correction if no value exists. The source tag must reflect the field actually selected.

### Multi-file and session contract

- One file picker selection can contain multiple `.xlsx` files. Parse them sequentially to limit peak memory on mobile devices.
- A user may add more files to the active import session without replacing previously accepted sources.
- A session preserves its original `importedAt` so the `NHAN VIEN` line does not silently change when files are appended.
- Every file is parsed independently using the existing workbook parser. Multiple sheets/blocks within one workbook continue to aggregate by zone as before.
- Each source file receives a local SHA-256 fingerprint. Exact duplicate content is staged and shown to the operator; it is not imported again.
- Same filename with different content is a separate warning and requires explicit confirmation.
- If a new source file contains a zone already present in the session, or another file in the same batch contains that zone, stage the incoming batch and ask the operator to confirm. Never silently merge or replace.
- Conflict review supports explicit merge of all listed duplicate-zone rows or skipping the duplicate-zone additions while retaining non-conflicting zones. Existing rows are never replaced.
- Rows retain `sourceFileName`, `sourceFileId` (16-character SHA-256 prefix), `sourceSheet` and `sourceRow` provenance. The history record stores optional `sourceFiles` metadata with the full fingerprint, size and lastModified. Old history records without this field remain readable.
- The session is updated only after the operator confirms the staged batch. Parse failure or cancellation leaves the active session unchanged.
- If an active zone has unsaved edits, adding files is blocked until save or cancel.
- A new session is an explicit action. It clears only the active workspace; saved history remains available.

### Follow-up verification gates

- [x] Unified editor/preview workspace static regression assertions.
- [x] Semantic notice states, IndexedDB-persisted status and action-specific loading feedback covered by source assertions.
- [x] Unified workspace and state implementation passed CI #534.
- [x] Operator-action placement and transient feedback passed CI #540; PR #73 merged/deployed by user.
- [ ] Workspace v2 PR #74: verify unique product counts, optional product-name headers, dedicated preview view, compact multi-zone ZIP action and fixed-frame responsive layout in CI and on devices.
- [x] Existing scanner regression suite passed in the same preflight; no scanner source files were changed.
- [ ] Desktop Chrome/Edge visual and functional QA.
- [ ] iOS Safari/PWA QA: viewport behavior, disclosure interaction, file picker, Clipboard fallback, downloads and history restore.
- [ ] Android Chrome/PWA QA: low/mid-tier performance, file picker, Clipboard, download and history restore.
- [ ] Full IndexedDB session save/history restore and duplicate-file/duplicate-zone end-to-end QA.
- [ ] Confirm TXT preview/copy/download/ZIP payload parity with real workbooks.
- [ ] Audit final diff and obtain explicit approval before merge/deploy.


## 10. Workspace v2 — unique product metrics, action states and dedicated preview (2026-11-10)

**Branch:** `feat/stocktake-import-workspace-v2`  
**PR:** https://github.com/banjk124-hub/retailos-home/pull/74 (draft)  
**Base main:** `629c31c28e808cd5c3181c42b7d29e611a8ad890`

### Data and counting contract

- A row's product identity is its resolved `barcode` field, regardless of whether the source was BARCODE, CODE, GOLDCODE, TILLCODE, legacy MÃ VẠCH or manual correction.
- Unique product count normalizes Unicode (NFKC), trims surrounding whitespace and compares case-insensitively. It does not remove punctuation or leading zeroes. Blank codes are excluded.
- Session-wide count is computed across every zone, so the same code appearing in multiple zones contributes exactly one to the global count. Each zone also displays its own unique count.
- Keep total row count separate from unique product count. Duplicated source rows are preserved and remain part of row count and TXT output.
- Optional product-name headers include `TÊN SẢN PHẨM`, `SẢN PHẨM`, exact `TÊN`, `TÊN HÀNG`, `PRODUCT NAME`, `ITEM NAME` and `DESCRIPTION`. The parser carries `productName` through merge and IndexedDB history. The review table renders the column between code and actual quantity only when at least one row in that zone has a product name.
- Product name is informational and is not inserted into the downstream Stocktake TXT `ARTICLE` record.

### Interaction and workspace contract

- Zone-list status is action-specific: Ready, Saved, Copied, TXT downloaded, ZIP exported, Dirty or Invalid. Editing invalidates prior action confirmation; cancel returns the unchanged baseline to Ready; restore history returns zones to Saved.
- ZIP is a compact action beside the zone-list heading and appears only when the current session contains more than one zone. Existing validation/dirty guards and one-file-per-zone ZIP payload remain unchanged.
- TXT Preview is a dedicated view in the selected-zone workspace, with a clear return-to-table action. The zone navigator remains available and selection context is preserved.
- The modal frame fits the viewport. The content region, zone list and table have independent bounded scroll behavior. Desktop receives a wider two-column workspace; mobile uses a compact stacked navigator and preserves horizontal table access.
- No IndexedDB version bump is required: `productName` is an optional additive row field, so older records without it remain readable.

### Verification gates

- [x] Header detection and unique-code helper regression tests added.
- [x] CI #544 full preflight, TypeScript, production and Pages builds passed on prior head `f3ca833b91eda77b9c4be298ae0be634a2394c97`.
- [ ] Rerun CI on latest code head `c61746272f2b31cd8be222cc4012e38de1ce3ddc`.
- [ ] Real workbook tests with product-name headers and workbooks without product names.
- [ ] Validate global unique count across zones, including repeated BARCODE/CODE/GOLDCODE/TILLCODE values and leading-zero identifiers.
- [ ] Desktop Chrome/Edge viewport and nested-scroll QA; iOS Safari/PWA and Android Chrome/PWA compact layout, touch and download QA.
- [ ] Confirm TXT payload remains byte-compatible and product names are not emitted in `ARTICLE` rows.


## 10. Follow-up — Fresh Food workbook compatibility (2026-12-01)

**Reference workbook:** `DANH SACH KIEM KE FRESH FOOD T111.2026.xlsx`.

The reader additionally supports this eight-column table layout:

`STT | CODE | BARCODE | DESCRIPTION | ĐƠN VỊ | KHO | QUẦY | TỔNG`

- Numeric worksheet names such as `520`, `510`, `530`, `540`, and `550` continue to resolve as zone codes.
- `DESCRIPTION` is recognized as the optional product-name field.
- `BARCODE` remains the preferred row code; `CODE` remains the same-row fallback under the existing code-source precedence.
- Quantity resolution is additive and semantic: when a row has a populated `TỔNG`, use it directly because it already represents `KHO + QUẦY`; never add either detail column to a populated total. If `TỔNG` is blank, fall back to populated detail columns.
- If `TỔNG` is absent, use a recognized standalone quantity header such as `SỐ LƯỢNG` or `KẾT QUẢ THỰC TẾ` to preserve legacy layouts. If no standalone quantity header exists but both `KHO` and `QUẦY` exist, sum those two values using decimal-string arithmetic (no JavaScript floating-point conversion); a blank detail cell contributes zero, while two blank detail cells remain a missing quantity.
- If only `KHO` or only `QUẦY` exists, use that single column. Existing legacy quantity aliases and column-resolution behavior remain supported.
- Header detection uses combined structural evidence instead of treating any isolated cell matching a quantity alias as a header. This prevents data values such as `SỐ LƯỢNG` in the `ĐƠN VỊ` column from being reported as a malformed header.
- Missing quantities continue through the existing row-validation path. No source row is silently removed, and duplicate rows remain preserved.
- The downstream `NHAN VIEN` / `ADRESSE` / `ARTICLE` TXT contract, employee/date/time metadata, per-zone TXT naming, ZIP behavior, history, manual correction and offline-only processing remain unchanged.

Regression coverage verifies header recognition, BARCODE-over-CODE precedence, optional DESCRIPTION, populated `TỔNG` priority, fallback from blank `TỔNG` to available location quantities, and exact `KHO + QUẦY` addition when no populated total is available.


## 11. Follow-up — additive quantity resolution and header tolerance (2026-12-01)

**Implementation branch:** `fix/stocktake-import-flexible-quantity-resolution`.

- Preserve all previously supported legacy `.xlsx` layouts and aliases; this change adds support and does not narrow accepted formats.
- A populated `TỔNG` is authoritative because it already represents `KHO + QUẦY`. If its row value is blank, fall back to populated `KHO + QUẦY` details (or the single populated detail column), then a populated legacy standalone quantity field. If all are blank, classify the row as excluded/recoverable rather than silently deleting it.
- If `TỔNG` is absent, preserve standalone quantity headers (`SỐ LƯỢNG`, `KẾT QUẢ THỰC TẾ` and existing aliases). If no standalone quantity header exists and both `KHO` and `QUẦY` exist, sum them using exact decimal-string arithmetic. A blank member of this pair contributes zero; both blank means missing quantity.
- If only one of `KHO` or `QUẦY` exists, use that column.
- A row containing a data value such as `SỐ LƯỢNG` under `ĐƠN VỊ` must not be misclassified as an unsupported header. Unsupported-block diagnostics require structural header evidence.
- Preserve barcode precedence, leading zeroes, decimal formatting, duplicate source rows, row provenance, zone resolution, manual correction, history, TXT/ZIP byte contract, offline processing and all existing import/export guards.
- Regression tests cover legacy standalone quantity headers, TỔNG authority, KHO+QUẦY addition, single-column location quantity, blank handling, exact decimal precision, and the Fresh Food row-2 false-positive case.


## 12. Follow-up — excluded rows, workspace editing and bounded feedback (2026-12-01)

**Branch:** `fix/stocktake-import-flexible-quantity-resolution`  
**PR:** [#261](https://github.com/banjk124-hub/retailos-home/pull/261) (draft; validation in progress).

### Excluded-row lifecycle
- A source row with a recognized item code but a blank actual-quantity/result field is moved into `zone.excludedRows`. It is not part of `zone.rows`, so it cannot leak into TXT/ZIP output.
- The excluded record retains source file, sheet, source row, item code, product name, source code type and validation reason.
- The dedicated **Dòng bị loại** view supports restoring one row or all rows. Restoring returns rows to the active workspace and enters edit mode so the missing quantity can be supplied.
- Excluded rows are included in session merge, IndexedDB history save/restore and zone conflict counts. Existing history records without this field remain compatible; on restore, legacy rows with a blank quantity are migrated into the recoverable excluded collection and the TXT payload is rebuilt from active rows only.
- Other errors are not automatically excluded: missing item codes and malformed non-empty quantities remain active validation errors.

### Workspace row operations
- Edit mode supports add row, duplicate row and delete row. A duplicate keeps item identity/product name/quantity as a starting point, receives a new manual source-row identity and can be adjusted independently.
- Delete removes a row from the active working set. Cancel restores the pre-edit active and excluded collections; save persists the new state.
- Manual rows carry a manual source marker and require a valid item code and actual quantity before save/export.
- An all-excluded zone cannot produce a TXT. ZIP includes only zones with at least one exportable row and reports how many empty zones were skipped.

### Feedback and diagnostics
- No append-only activity log, global event bus or notification queue is introduced.
- One inline current-notice surface replaces the floating toast. Success/info auto-dismiss; warnings remain until replaced; errors remain in one persistent alert surface.
- Workbook diagnostics are collapsed and bounded in the rendered view; the complete warning/blocking arrays remain in the session data. This prevents long workbooks from creating unbounded visible log stacks.

### Regression coverage
- Parser tests verify missing-quantity rows are partitioned into recoverable excluded rows and never enter the export row set.
- Session tests verify excluded rows survive multi-file merges.
- UI contract tests verify the excluded-row view, restore actions, add/duplicate/delete controls and inline feedback surface.
- Full preflight, TypeScript, production/Pages build, responsive browser tests and manual workbook verification remain required before merge.


## 13. Current merged implementation reconciliation — 2026-12-02

This section records the current mainline outcome; earlier PR/phase sections retain their original historical baselines.

- Current verified main baseline: `aec4e5556c194c1fd0080ef699ef7aabeaa3de49`.
- PR #259 Fresh Food workbook compatibility, PR #260 flexible quantity resolution and PR #261 excluded-row/workspace editing changes are merged.
- The supported workbook set is additive: Fresh Food and location-quantity layouts extend the existing parser; they do not replace or narrow legacy aliases, headers or supported workbook structures.
- Quantity resolution: populated TỔNG is authoritative; when blank, use populated KHO/QUẦY details (or the single populated detail field), then the legacy standalone quantity fallback. Without TỔNG, retain standalone legacy quantity aliases, otherwise sum KHO + QUẦY or use the single available location column. Exact decimal-string arithmetic is required.
- A recognized-code row with no actual quantity is held in the optional per-zone `excludedRows` collection, not the exportable `rows` collection. It retains provenance and can be restored for correction. Missing identifiers and malformed non-empty quantities remain active validation errors rather than being silently excluded.
- Excluded rows participate in merge/conflict accounting and history persistence. The optional field preserves readability of older history entries; the restoration path must be tested against real pre-change records before claiming full historical acceptance.
- Row add/duplicate/delete operations are edit-session operations. Cancel restores both active and excluded collections; save persists the corrected state.
- TXT output contains active exportable rows only. A zone without active rows cannot produce individual TXT; ZIP omits empty zones and reports the omission.
- Automated tests and current-main CI are evidence of implemented checks, not a substitute for supplied workbook, downstream TXT consumer, IndexedDB migration/history, ZIP parity or physical-device acceptance.

### Current validation gates

- [x] PR #259, #260 and #261 merged to main.
- [x] Current main checks `build`, `deploy` and `TypeScript and production builds` succeeded on the verified baseline.
- [ ] Verify the supplied Fresh Food workbook across sheets 520, 510, 530, 540 and 550.
- [ ] Compare TXT output against the downstream consumer contract for legacy and Fresh Food examples, including decimal precision, leading zeroes, duplicate rows and metadata.
- [ ] Test IndexedDB save/restore using both old history records and records containing excluded rows.
- [ ] Test restore-one/restore-all → edit → save → TXT → ZIP → history re-download for parity and duplicate/loss prevention.
- [ ] Test multi-file duplicate detection, same-name/different-content review and zone merge/skip with active and excluded rows.
- [ ] Validate desktop, iOS Safari/PWA and Android Chrome/PWA file picker, clipboard, downloads, nested scrolling and low/mid-tier responsiveness.
- [ ] Record exact workbook, environment, commit and evidence for each completed gate.

The module's status is subordinate to the whole-app roadmap and handoff. This is a domain contract, not the app-wide project status.
