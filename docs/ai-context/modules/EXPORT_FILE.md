# Xuất file — module status and handoff

**Display name:** Xuất file  
**Stable module ID:** `stocktake-import`  
**Library:** Kiểm kê  
**Implementation directory:** `src/features/stocktake-import/`  
**Dedicated IndexedDB:** `retailos-stocktake-import`  
**Current repository baseline (verified 2026-12-02):** `main` at `aec4e5556c194c1fd0080ef699ef7aabeaa3de49`.  
**Latest module changes:** PR #259 (Fresh Food workbook compatibility), #260 (flexible quantity resolution) and #261 (excluded-row recovery, editing and feedback) are merged. PR #261 is not an open Draft.  
**Canonical functional/technical contract:** [STOCKTAKE_FILE_IMPORT.md](../STOCKTAKE_FILE_IMPORT.md).  
**Global status authority:** [IMPLEMENTATION_STATUS.md](../IMPLEMENTATION_STATUS.md). This module record does not define the whole-app roadmap.

## 1. Current capability

The module processes local `.xlsx` workbooks in the browser, detects tables/zones, normalizes source rows, supports multi-file sessions and per-zone correction, persists session history in its dedicated IndexedDB, then exports Stocktake-compatible TXT files or a ZIP archive.

Current merged capability includes:

- Legacy workbook compatibility and additive header/quantity recognition.
- Code precedence: BARCODE → CODE → GOLDCODE → TILLCODE → legacy MÃ VẠCH fallback; unresolved identifiers remain available for correction.
- Fresh Food structure: `STT / CODE / BARCODE / DESCRIPTION / ĐƠN VỊ / KHO / QUẦY / TỔNG`.
- Quantity policy: populated TỔNG is authoritative; if blank, fall back to populated KHO + QUẦY detail values (or a single populated detail column), then legacy standalone quantity aliases. Without TỔNG, preserve legacy quantity aliases, otherwise use KHO + QUẦY or the single available location column. Addition uses decimal-string arithmetic.
- SHA-256 source identity, duplicate-file review, same-name/different-content confirmation and duplicate-zone merge/skip.
- Source provenance by file, sheet and row.
- Rows with a recognized item code but missing actual quantity are retained as recoverable excluded rows and do not enter TXT/ZIP output.
- Excluded rows can be restored individually or in bulk. Restoration enters edit mode so missing quantity can be corrected before save/export.
- Edit mode supports adding, duplicating and deleting rows. Cancel restores both active and excluded row collections; save persists the edited session.
- Existing IndexedDB history records without the optional excluded-row field remain readable. Legacy blank-quantity rows are handled through the recovery path described in the canonical contract.
- TXT payload retains the downstream NHAN VIEN / ADRESSE / ARTICLE contract and employee/date/time metadata. Date/time remains in content; filenames remain zone-oriented.
- Individual TXT and multi-zone ZIP export are guarded by validation and dirty/persistence state. Empty zones are omitted from ZIP with operator feedback.
- Processing, parsing, persistence and export remain local/offline; this module does not require a remote database or snapshot sync.

## 2. Ownership and boundaries

### Module registry lifecycle semantics

The registry exposes two independent dimensions:

- `availability` (`integrating` | `ready`) describes whether the employee can open/use the workflow in the current product experience.
- `workStatus` (`planned` | `in-progress` | `paused` | `operational` | `maintenance`) is an informational engineering/work lifecycle marker used for planning and safe handoff.

`workStatus` must never gate routing, module visibility, permissions, data loading, scanner behavior or any runtime capability. It does not override `availability`. The current `stocktake-import` entry is `availability: 'ready'` while `workStatus: 'in-progress'`; this is intentional, not contradictory.

**Coordinator:** `StocktakeImportModule.tsx` owns parser invocation, file fingerprints, conflict review, session merge/skip, edit state, IndexedDB persistence/history, TXT/ZIP generation, downloads, exit guard and PWA update blocker.

**Presentation:** `StocktakeImportPresentation.tsx` owns import/history workspace rendering, review dialogs, zone navigation, editable table, excluded-row view and TXT preview. It receives typed model data and callbacks; it does not own parser/store/download/clipboard/PWA runtime services.

**Private resources:**
- Stable workflow/module ID: `stocktake-import`.
- IndexedDB database: `retailos-stocktake-import`.
- Module-owned session/history records and local file-processing pipeline.

**Protected external boundaries:**
- Stocktake core module, its IndexedDB/store, scan/manual-entry/save/export flows.
- Shared Scanner Engine, camera acquisition/leases/lifecycle and decoder contracts.
- Shared snapshot/cache service, `ModuleDataId`, Apps Script manifest and remote sync.
- Authentication/session semantics, global Shell/Journey behavior, Service Worker, Vite Pages base path and deployment configuration.

Do not rename the stable module ID, database name, persisted record contract or downstream TXT format as a cosmetic change. Any required migration must be separately designed, backward-compatible and tested.

## 3. Current acceptance state

**Verified from repository / CI**
- PR #259, #260 and #261 are merged into main.
- Current-main checks `build`, `deploy` and `TypeScript and production builds` succeeded on commit `aec4e555...`.
- Automated regression coverage was extended for quantity resolution, excluded-row partitioning, merge retention and UI ownership assertions.

**Not established by those checks**
- Real supplied Fresh Food workbook end-to-end acceptance across all five sheets.
- Full TXT payload parity against the downstream Stocktake consumer for representative legacy and new workbooks.
- IndexedDB history compatibility using actual pre-change records and restoration of excluded rows.
- TXT/ZIP parity after row restore, manual edits, add/duplicate/delete, save and history re-download.
- Physical desktop Chrome/Edge, iOS Safari/PWA and Android Chrome/PWA acceptance, including low/mid-tier performance and download behavior.

These are remaining validation gates, not assertions that the implementation is defective. Record each result with exact workbook, environment, commit and observed output.

## 4. Safe continuation protocol

1. Read this status and the canonical `STOCKTAKE_FILE_IMPORT.md` contract.
2. Verify live main, open PRs, current branch/head and exact CI before resuming.
3. Inspect the actual parser, coordinator, presentation, session/store and tests; do not rely solely on this document.
4. Preserve all previously supported workbook formats and behavior when adding formats or quantity rules. Never narrow compatibility.
5. Trace the entire path: source workbook → parsed rows → active/excluded partition → session merge/edit → IndexedDB save/restore → TXT → ZIP/history re-export.
6. Compare the generated TXT byte/content contract with the downstream consumer. Keep product names informational unless the consumer contract explicitly changes.
7. Keep changes isolated to this module and its owned tests/docs unless a shared contract change is justified and explicitly reviewed.
8. Run the relevant import regression suite, full preflight, TypeScript, production/Pages builds and affected browser tests. Distinguish automated evidence from physical-device acceptance.
9. Do not change Stocktake core, Scanner, shared snapshot/cache, auth, Service Worker or deployment configuration as incidental cleanup.
10. Merge, deploy and departmental Production promotion remain separate approval gates.

## 5. Historical milestones

| PR | Outcome |
|---|---|
| #70–#74 | Initial parser/workspace and UX evolution; historical acceptance records remain in the detailed contract |
| #190 | UI-04E presentation ownership refactor merged |
| #259 | Fresh Food workbook structure compatibility merged |
| #260 | Flexible quantity resolution and legacy compatibility merged |
| #261 | Excluded-row recovery, row operations and bounded feedback merged |

Historical branch names, CI run IDs and old pending checklists are retained in the canonical contract as evidence. They are not current open-work status.
