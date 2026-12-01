# Xuất file — module status and handoff

**Display name:** Xuất file  
**Stable module ID:** `stocktake-import`  
**Library:** Kiểm kê  
**Implementation directory:** `src/features/stocktake-import/`  
**Dedicated IndexedDB:** `retailos-stocktake-import`  
**Last verified status snapshot (2026-11-30):** UI-04E presentation ownership refactor is merged in [PR #190](https://github.com/banjk124-hub/retailos-home/pull/190), merge commit `38192b2ce1c426edd6285594a57a2c2970bc14ee`; it is not an active PR. Current repository main is `7e4e0d11fc3abdb5995fdde050eb407e95031197`. This file owns module status and resume instructions; the canonical behavior/technical contract is [STOCKTAKE_FILE_IMPORT.md](../STOCKTAKE_FILE_IMPORT.md). Verify live GitHub state before resuming any future module work. Physical iOS/Android acceptance remains separate.  
**Historical workspace v2:** PR #74 merged at `6ac1eefad1c47d87d2c83f9002050c8a7d7802fe`. Earlier PR #70–#73 implementation and CI milestones remain recorded below as history.  
**Canonical functional contract:** `docs/ai-context/STOCKTAKE_FILE_IMPORT.md`

## 1. Purpose and current capability

The module reads local `.xlsx` workbooks, detects tables and zones, normalizes rows, allows per-zone manual correction and save, then exports one Stocktake-compatible TXT per zone or a ZIP containing all zones.

Current PR #70 includes:
- Excel display-precision-aware decimal handling without a JavaScript floating-point round trip.
- Code resolution priority: BARCODE → CODE → GOLDCODE → TILLCODE, with legacy MÃ VẠCH retained only as the final compatibility fallback; unresolved rows remain visible for correction.
- Variable header aliases, different table layouts across sheets, multiple blocks per sheet, same-zone aggregation and blocking diagnostics for unsupported blocks.
- Per-zone edit/save, isolated import history, invalid/unsaved export guards and history restore.
- Zone-only TXT filenames and fixed ZIP filename. Confirmed by user: remove date/time only from filenames; retain the existing date/time fields in the `NHAN VIEN` content line unchanged.
- Desktop two-column workspace, mobile stacked layout, lightweight motion and reduced-motion support.
- Follow-up UX: one continuous zone workspace with the review/edit table as the primary surface. TXT Preview opens as a dedicated view inside the selected-zone workspace; it is no longer an inline disclosure below the table. Readonly TXT textarea scopes Ctrl+A to output content.
- Follow-up: multi-file `.xlsx` selection and additive import sessions. SHA-256 source fingerprints detect identical files; duplicate zones across separate source files are staged for explicit merge/skip confirmation. Source file provenance is retained per row and in session history.
- Follow-up UX: action-specific loading feedback, success/warning/info notices, and explicit distinction between in-memory changes and IndexedDB-persisted history. Motion uses transform/opacity, reduced-motion and power-conserve guards; mobile sticky header avoids backdrop blur.
- Operator QA refinement (PR #73): remove the persistent notice banner in favor of centered transient confirmation; move Copy and per-zone TXT Download beside Edit; align Add file and New session; place ZIP near the zone list heading only for multi-zone sessions.
- Workspace v2 (PR #74 draft): unique product-code metrics (session-wide and per zone), optional product-name column, per-zone action status, dedicated TXT preview view, compact contextual ZIP action, fixed-height desktop workspace with independent scrolling and compact mobile layout.

## 2. Lifecycle metadata

The registry's `availability` answers whether an employee can open the workflow. The optional `workStatus` answers where engineering work stands. These are separate dimensions:
- `planned`: not implemented.
- `in-progress`: implementation or acceptance is still active.
- `paused`: intentionally suspended; preserve all state and data.
- `operational`: accepted and released; no active feature work.
- `maintenance`: released, with bounded maintenance/fixes ongoing.

`workStatus` is informational only. It must not change routing, module visibility, permission checks, data loading, scanner behavior or runtime execution. The current value is `in-progress`.

## 2A. Presentation ownership — UI-04E

- `StocktakeImportModule.tsx` remains the workflow coordinator and owns parser invocation, fingerprint/duplicate detection, conflict/merge decisions, dirty-edit state, IndexedDB persistence/history, export operations and PWA update blockers.
- `StocktakeImportPresentation.tsx` owns the import/history workspace, conflict and confirmation dialogs, zone navigation, editable table and TXT preview.
- Presentation receives a typed model and action callbacks. It must not import or call parser/session/store runtime services, clipboard, file download or PWA update-safety services.
- The existing `stocktake-import.css` remains unchanged and is imported by the presentation owner. Do not split or redesign it as part of UI-04E.
- Preserve decimal precision, BARCODE/CODE/GOLDCODE/TILLCODE precedence, SHA-256 source identity, conflict review/merge/skip, dirty-edit protection, IndexedDB history, TXT/ZIP output and local-only/offline behavior.
- PR #190 implemented and merged this boundary. Its exact-head CI is historical evidence; any new change requires a fresh branch/diff/CI audit.

## 3. Isolation contract — do not cross

**Owned by this module**
- `src/features/stocktake-import/**`
- `scripts/test-stocktake-import.mjs`
- `docs/ai-context/STOCKTAKE_FILE_IMPORT.md`
- This status record: `docs/ai-context/modules/EXPORT_FILE.md`
- Its registry entry in `src/features/home/moduleRegistry.ts` (shared file; edit only this entry and its type metadata).

**Private resources**
- Stable workflow ID: `stocktake-import`.
- IndexedDB database: `retailos-stocktake-import`.
- Import history and editable row snapshots are module-owned.
- File parsing and TXT/ZIP generation run locally in the browser.

**Protected external boundaries**
- Existing `StocktakeModule`, its IndexedDB/store, scan/manual-entry/save/export flows.
- Shared Scanner Engine, camera acquisition/leases/lifecycle, decoder contracts and scanner presentation.
- Shared snapshot service/cache, `ModuleDataId`, Apps Script manifest and remote sync.
- Authentication/session semantics, global navigation behavior, service worker, Vite base path and deployment configuration.

Do not rename the stable module ID, database name, IndexedDB schema, or output record contract as a cosmetic change. Any required migration must be separately designed, backward-compatible, tested and explicitly reviewed.

## 4. Parallel-work rules

1. Every independently developed module or engine uses its own feature branch and PR.
2. Do not share mutable module-local state, caches, IDs, IndexedDB stores or service instances across modules.
3. Shared registry edits must be additive and narrowly scoped. Do not reorganize the registry while implementing this module.
4. A change to a shared contract requires identification of every consumer, an explicit compatibility plan and regression tests for unaffected consumers.
5. Do not cherry-pick or merge another feature branch into this one without checking the base/head graph and auditing the combined diff.
6. A paused or incomplete module must remain buildable and isolated. Do not introduce half-wired imports, global flags, startup side effects or dependencies that make other modules wait for it.
7. Never infer that device QA passed from CI. Record desktop, iOS and Android evidence separately.

## 5. Current release gates

- [x] PR #70 TypeScript, production build, Pages build and full preflight passed on code commit `55c49995875ba4e8d9a605e60ba1a58c8cff3080` (run #461); later recorded head change was documentation-only.
- [x] PR #70 merged into main at `b9cc4ce9a848acd51027dff64f5620f65e660a4b`; RetailOS CI run #466 and Pages deploy run #85 succeeded. User confirmed deployment and operational testing.
- [x] User confirmed: remove date/time only from filenames; preserve date/time in the `NHAN VIEN` content line.
- [ ] Compare Excel displayed quantity values with exported TXT, including `19,236` and fixed-decimal/General formats.
- [x] PR #70 acceptance and operational testing confirmed by the user.
- [x] PR #71 TypeScript, production/Pages builds and full preflight passed on code commit `37b5f69d8dedcd36ed8a9273131eb60b78bd0f13` (GitHub Actions run #509).
- [x] PR #72 unified-workspace and state implementation passed CI #534.
- [x] PR #73 operator-action layout and transient feedback passed CI #540 on `1f41319fa7c14d4b7d6a4577e576e6fc70cb3eb2`; user confirms merge and deployment.
- [x] PR #74 full preflight, TypeScript, production and Pages build passed in CI #545 on code head `c61746272f2b31cd8be222cc4012e38de1ce3ddc`.
- [ ] Manual desktop Chrome/Edge, iOS Safari/PWA and Android Chrome/PWA acceptance.
- [ ] Verify variable header positions, multiple blocks and same-zone aggregation; confirm unsupported blocks block export.
- [ ] Verify per-zone correction, save, history restore, individual TXT and ZIP.
- [ ] Manual QA on desktop Chrome/Edge, iOS Safari/PWA and Android Chrome/PWA.
- [ ] Audit final diff and obtain explicit approval before merge/deploy.

## 6. Resume protocol — mandatory when returning to this module

When the user says “tiếp tục Xuất file” or asks to resume this module:

1. Read this document first, then `STOCKTAKE_FILE_IMPORT.md`, ADR-029-SI / ADR-030-MW / ADR-033 (see the full decision titles in `ARCHITECTURE.md`) and the current top of `AI_HANDOFF.md`.
2. PR #190 is merged and its branch is historical. Verify the live `main` baseline and any newly active PR/branch before resuming; treat all recorded SHAs below as historical checkpoints, not assumed current state.
3. Audit current `main` and PR diff. Confirm no unexpected changes to scanner, Stocktake core, snapshot/cache, auth or deployment.
4. Inspect the actual parser, store, module component, registry entry and regression tests. Do not rely solely on this summary.
5. Reconcile user-reported changes or newly merged PRs before editing. Do not overwrite newer work with this document.
6. Run `npm run preflight` and record exact run/commit evidence. Repeat physical-device QA for affected surfaces.
7. Update this file, detailed contract, roadmap and handoff with exact changed files, current status, evidence, unresolved decisions and next step.
8. Do not merge or deploy without explicit user approval.

## 7. Current follow-up implementation

**PR #74 branch:** `feat/stocktake-import-workspace-v2`  
**PR:** https://github.com/banjk124-hub/retailos-home/pull/74 (draft)  
**Base main:** `629c31c28e808cd5c3181c42b7d29e611a8ad890`  
**Current code head:** `1ef449e4663ee00837aebebada6e9fa8ae0f9b3e` (documentation/test synchronization may advance it)

- Replace the previous output-first/editor-second mutually exclusive layers with one continuous zone workspace.
- Keep the data table as the primary work surface. Read-only review and inline edit share the same table; cancel restores the edit baseline and save persists the corrected zone.
- Keep TXT Preview as a dedicated selected-zone view with an explicit return-to-table action. Operator Copy and per-zone Download remain beside Edit in the zone heading.
- Keep the generated zone content as the single payload for preview, Clipboard copy, individual TXT download and ZIP.
- Distinguish in-memory session changes from IndexedDB persistence. A failed history write must remain visibly unsaved and must not be presented as persisted.
- Provide action-specific loading feedback for import, zone save, ZIP generation, history clear and history re-export. Use one inline current-notice surface (success/info auto-dismiss; warnings remain until replaced) and one persistent error alert. Do not append unbounded log rows or use a floating toast for routine feedback. Save/copy confirmation appears only after successful completion.
- Refine visual hierarchy, compact text containers, semantic color, responsive zone navigation and restrained motion. ZIP is a compact action beside the zone-list heading and is hidden for single-zone sessions. Respect reduced-motion and power-conserve modes; avoid expensive sticky-header blur on mobile.
- Count unique mapped product codes by normalized barcode value, not row count. Duplicates across zones count once globally; blank codes do not count. Each zone displays its own unique-code count.
- Parse optional product names from `TÊN SẢN PHẨM`, `SẢN PHẨM`, `TÊN` and supported English headers. Display the column between code and actual quantity only when present; do not add product names to the downstream TXT format.
- Keep the application frame fixed to the viewport; the content area, zone list and table own bounded scroll regions. Desktop is the primary wide workspace; mobile remains compact and touch-operable.
- Preserve parser precision, code source precedence, duplicate rows, source fingerprints, additive session merge/skip, provenance, history compatibility, NHAN VIEN timestamp and output filenames.
- No intended changes to the existing Stocktake scanner, Scanner Engine, camera lifecycle, snapshot/cache, auth, service worker or deployment configuration.

### Verification and remaining acceptance

- [x] Stocktake import regression suite, including unified-workspace and state assertions.
- [x] Full preflight, TypeScript, production build and GitHub Pages build (CI #534).
- [x] Existing scanner regression suite in CI #524.
- [ ] Manual desktop Chrome/Edge visual and functional QA.
- [ ] Manual iOS Safari/PWA and Android Chrome/PWA QA.
- [ ] Real workbook end-to-end validation for multi-file merge/skip, IndexedDB restore, TXT/ZIP parity and Clipboard fallback.
- [ ] Final PR review and explicit user approval before merge/deploy.

Do not merge/deploy until the user explicitly approves.


## 8. Follow-up — Fresh Food workbook compatibility (2026-12-01)

**Branch:** `fix/stocktake-import-fresh-food-workbook`; **PR #259:** merged into main at `8f452015d9ac821dc9dca7b76a2842cece62466a`.

- Extend only the local workbook parser to recognize `STT / CODE / BARCODE / DESCRIPTION / ĐƠN VỊ / KHO / QUẦY / TỔNG`.
- Resolve a populated `TỔNG` directly; if blank, fall back to populated `KHO + QUẦY` detail columns (or the single populated detail column), then to a populated legacy standalone quantity field. When no actual quantity exists, retain the source row as recoverable excluded data.
- Preserve existing barcode precedence, numeric precision, row/duplicate retention, zone mapping, manual correction, history, TXT/ZIP payloads and offline behavior.
- Add regression cases for the supplied Fresh Food structure.
- Required release gates: run `npm run preflight`, TypeScript/build/Pages build through CI; verify the actual workbook end-to-end and inspect the PR diff. Do not merge or deploy without explicit user approval.


## 9. Follow-up — flexible quantity resolution (2026-12-01)

**Branch:** `fix/stocktake-import-flexible-quantity-resolution`  
**PR:** [#260](https://github.com/banjk124-hub/retailos-home/pull/260) (open; validation in progress).  
**Base:** `8f452015d9ac821dc9dca7b76a2842cece62466a` (Fresh Food compatibility PR #259 merged).

Scope:
- Preserve all legacy workbook formats and aliases; add the Fresh Food and location-quantity behaviors without replacing existing parser paths.
- Use a populated `TỔNG` directly; if its row value is blank, fall back to `KHO + QUẦY` (or the single populated detail column), then to a populated legacy standalone quantity field. Without `TỔNG`, preserve standalone legacy quantity aliases, then sum `KHO + QUẦY` when both exist, or use the single available location column.
- Use exact decimal-string arithmetic for KHO/QUẦY addition.
- Prevent data cells such as `ĐƠN VỊ = SỐ LƯỢNG` from being treated as unsupported header rows.
- Keep TXT/ZIP output, history, edit, duplicate handling, row order, source provenance and offline behavior unchanged.

Acceptance:
- [ ] Existing Stocktake Import regression suite passes unchanged except for explicitly updated Fresh Food expectations.
- [ ] Fresh Food sample workbook imports all five sheets (520, 510, 530, 540, 550) without false unsupported-header diagnostics.
- [ ] Quantity policy cases pass: TỔNG only/with detail values, KHO+QUẦY, one-column location, standalone legacy quantity aliases, blank values and decimal precision.
- [ ] TypeScript, production build, Pages build and full preflight pass on this exact head.
- [ ] Inspect diff and confirm no changes outside the Xuất file module and its owned documentation/tests.
- [ ] Do not merge or deploy without explicit user approval.


## 10. Follow-up — excluded rows, workspace editing and feedback (2026-12-01)

**Branch:** `fix/stocktake-import-flexible-quantity-resolution`  
**PR:** [#261](https://github.com/banjk124-hub/retailos-home/pull/261) (draft; validation in progress).

- Missing actual-result rows with a recognized item code are removed from the export row collection and retained in a separate per-zone excluded collection. The dedicated excluded-row view supports per-row and bulk recovery.
- Excluded rows preserve source provenance and persist through session merges and IndexedDB history save/restore. Existing history entries remain readable because the new field is optional.
- Edit mode adds direct row creation, row duplication and row deletion. Cancel restores both active and excluded collections to the edit baseline; save persists the edited session.
- TXT output contains active rows only. A zone with no active rows cannot produce an individual TXT; ZIP omits empty zones and reports the omission.
- Feedback is a single inline current message plus a persistent error surface. Success/info auto-dismiss; warning remains until replaced. Workbook diagnostics are collapsed and bounded in the rendered view, with no unbounded append-only log or floating toast.
- Automated regression checks cover partitioning, session merge retention and UI ownership contracts. CI and supplied-workbook end-to-end verification are still pending.
