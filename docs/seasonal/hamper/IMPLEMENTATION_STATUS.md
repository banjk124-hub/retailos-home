# Hamper Implementation Status

**Baseline reviewed:** DEV `main` `06a81ae51d498cf66e0bae4f4a4d5f82dfb98507`, 2026-12-14. This is the latest repository commit inspected for this documentation pass; no new CI or runtime result is claimed for it.  
**Source:** PR #339 merged at `3344769dea96267d861717e833581e17b1d0e01f`.  
**CI:** PR-head #3495 / `48978982905` passed on `2441bbad9e6dd35dc51dd0f1b707f0a7fb0c1398`; post-merge #3496 / `48979490858` passed.  
**Database:** Hamper migrations through `20261213100000` appear in DEV ledger; live schema inspected read-only. Production untouched. Two-device/physical-device acceptance not claimed.

| Issue | State | Evidence / remaining |
|---|---|---|
| HMP-01 Row Identity | **Review after flow rediscovery** | Snapshot-local row IDs/diff exist. Repeated GOLDCODE and changed BARCODE are observed business data, not automatic errors. Existing resolver behavior is not changed until the complete selection/draft/save flow is re-described. Upstream ETL lineage is out of scope. |
| HMP-02 Input Quality | **Not implemented** | Parser currently rejects the whole parse on malformed row width or missing GOLDCODE/name. No row-level quarantine retaining raw values, provenance and reason. Missing optional values must remain valid unless field semantics prove otherwise. |
| HMP-03 Readiness | **Partial** | LKG/cache identity and processor diagnostics exist. No complete action-scoped readiness contract is wired into the workspace. See [RetailOS Data Readiness](../../retailos-data/READINESS.md); distinguish safe partial catalog use from actions that require blocked data. |
| HMP-04 Cache ownership | **Implemented foundation** | Data Platform → Seasonal Derived Cache → Hamper Feature Cache → Working State are separate owners. |
| HMP-05 Lifecycle | **Partial** | App-runtime processors, cache hydration, identity checks, bounded retry, first-snapshot initialization and recovery tests exist; full reinstall/warm/offline acceptance remains. |
| HMP-06 Processing Orchestration | **Owner direction accepted; design/audit required** | Current source has per-feature processors and `sharedDatasetConsumer` lifecycle mechanics, but no app-wide execution scheduler or Worker pool. Design a shared execution-mechanics layer for priority, bounded concurrency, load-aware dispatch and Worker/Main Thread adapters. Feature business processors, calculations, output schemas and Working State remain Feature-owned. |
| HMP-07 Concurrency | **Partial** | Source/schema/processor identities, row diff and per-tab guards exist. Same-release/date stale commit ordering across tabs not fully guarded; HMP-FINDING-003. |
| HMP-08 Domain model | **Partial** | Current schema models saved Tết Hampers/items. Operational/Consultation purposes and Consultation-to-many-Hampers relationship not implemented. |
| HMP-09 Working State | **Partial** | Employee-keyed local Working State, autosave, account-switch recovery and mutation journal exist. Standalone local-only Temporary Working Basket not modeled. |
| HMP-10 Product Explorer | **Not implemented as an independent entry point** | Current picking/search is inside the Tết Hamper Builder. A standalone Explorer-first workflow and conversion remain target scope. |
| HMP-11 Experience | **Partial** | Library/Builder, detail sheet and mobile/desktop compositions exist. Product Explorer, consultation, tablet and full ED/device acceptance remain. |
| HMP-12 Dock occlusion | **Open** | Needs geometry audit, no-occlusion assertions and iOS/Android evidence. |

## Findings

**HMP-FINDING-001 — resolver requires new business context.** Existing resolver and test intentionally permit a previously pair-identified selection to resolve to the sole current row for the same GOLDCODE. Given observed catalog behavior and the possibility that the current draft model will be replaced, this is not classified as a confirmed defect. Revisit after full flow rediscovery; no code/test change made.

**HMP-FINDING-002 — quarantine absent.** Seasonal parser throws on malformed row shape or missing GOLDCODE/name; no quarantine record preserves raw values/provenance/reason.

**HMP-FINDING-003 — same-release source-commit race needs guard/test.** `commitHamperCatalogCache()` rejects older snapshot dates and older same-day releases when release IDs differ and publication timestamps establish order. It detects source-commit identity changes for recomputation, but write freshness guard does not compare source-commit ordering when release ID/date are unchanged. Separate tabs can process independently; IndexedDB serializes transactions but does not establish source-commit order. Add interleaving test before claiming HMP-07 complete.

## Verified DEV database facts

Both public Hamper tables have RLS enabled. Authenticated SELECT is allowed; direct authenticated INSERT/UPDATE/DELETE are denied. Active operational employee SELECT policies call `private.retailos_can_access_operational_data()`. Anonymous SELECT/public RPC EXECUTE are denied. Public wrappers are SECURITY INVOKER; private mutation implementations SECURITY DEFINER with fixed search path. Migration `20261213100000` removed unique `(hamper_id, goldcode)`; duplicate GOLDCODE item rows are valid. DEV ledger does not establish Production state.

## Revised next sequence (owner direction, 2026-12-14)

1. **Data Input & Validation:** audit every app-side input boundary; classify dataset/schema failures versus row-level defects; design row quarantine, safe partial processing, provenance and atomic last-known-good commit. Do not reject a complete dataset because one isolated row is malformed when safe isolation is possible.
2. **Processing Orchestration:** audit CPU-heavy and concurrent work across the app; design a shared execution-mechanics layer with foreground relevance, priority, bounded concurrency, device-load awareness, Main Thread budget, Worker dispatch, cancellation/backpressure and recovery. Keep feature business processing independent.
3. **Readiness & Diagnostics:** define action-scoped readiness and data-quality impact; wire source/processor states to the affected feature actions without blocking unrelated UI or ED transitions.
4. Reassess HMP-01 resolver/identity only after the owner re-describes the full business flow. Do not treat repeated GOLDCODE or barcode changes as defects by default.
5. Owner re-describes the complete Hamper/Product Workspace flow; evaluate the new model simultaneously through full ED and PCR-01.
6. Reconcile HMP-07 concurrency findings against the selected orchestration boundary; retain the separate source-commit ordering guard regardless of scheduler choice.
7. Complete authenticated two-device, offline/reconnect, tablet and physical mobile acceptance at the appropriate later gates.

No app source, migration, Worker or Production setting changed in this documentation review.


## Owner direction — Data Input & Processing Orchestration (2026-12-14)

- The immediate foundation is app-wide input resilience and execution orchestration, not upstream ETL tracing or incremental repair of the old Hamper draft workflow.
- Row-level defects should be isolated with quarantine and diagnostics where safe; one missing optional value or one malformed row must not automatically invalidate all other usable records. Structural dataset/schema corruption remains a dataset-level rejection and must preserve last-known-good.
- A shared Processing Orchestration layer is now an owner-directed architecture task. It coordinates execution resources and scheduling only; each feature keeps its processor, business rules, transformations, output/cache schema and acceptance.
- The existing `startSharedDatasetConsumer` remains the data invalidation/lifecycle primitive unless audit shows a specific gap. It is not itself a Worker scheduler and should not be replaced by one.
- The current Hamper draft resolver and draft model are not frozen requirements; revisit them after full business-flow rediscovery.
