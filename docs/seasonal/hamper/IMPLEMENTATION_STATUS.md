# Hamper Implementation Status

**Baseline:** DEV main `47275416ae09158afda281ee58511e1ea640e7d3`, 2026-12-14.  
**Source:** PR #339 merged at `3344769dea96267d861717e833581e17b1d0e01f`.  
**CI:** PR-head #3495 / `48978982905` passed on `2441bbad9e6dd35dc51dd0f1b707f0a7fb0c1398`; post-merge #3496 / `48979490858` passed.  
**Database:** Hamper migrations through `20261213100000` appear in DEV ledger; live schema inspected read-only. Production untouched. Two-device/physical-device acceptance not claimed.

| Issue | State | Evidence / remaining |
|---|---|---|
| HMP-01 Row Identity | **Partial** | Row IDs/diff exist. Full RAW/ETL lineage absent from repo. Resolver ignores stored barcode when only one current GOLDCODE row remains; HMP-FINDING-001. |
| HMP-02 Quarantine | **Not implemented** | Parser rejects whole parse on malformed row width or missing GOLDCODE/name. No raw-row quarantine/reason. |
| HMP-03 Readiness | **Partial** | LKG/cache identity exist. Save gate checks catalog metadata, connectivity, unresolved price/stock and conflict, but not explicit source-processing/freshness readiness. |
| HMP-04 Cache ownership | **Implemented foundation** | Data Platform → Seasonal Derived Cache → Hamper Feature Cache → Working State are separate owners. |
| HMP-05 Lifecycle | **Partial** | App-runtime processors, cache hydration, identity checks, bounded retry, first-snapshot initialization and recovery tests exist; full reinstall/warm/offline acceptance remains. |
| HMP-06 Processing model | **Decision open; no coordinator** | Current design uses domain-owned processors. Compare independent, feature-local and shared options from measured workload; do not assume central scheduler. |
| HMP-07 Concurrency | **Partial** | Source/schema/processor identities, row diff and per-tab guards exist. Same-release/date stale commit ordering across tabs not fully guarded; HMP-FINDING-003. |
| HMP-08 Domain model | **Partial** | Current schema models saved Tết Hampers/items. Operational/Consultation purposes and Consultation-to-many-Hampers relationship not implemented. |
| HMP-09 Working State | **Partial** | Employee-keyed local Working State, autosave, account-switch recovery and mutation journal exist. Standalone local-only Temporary Working Basket not modeled. |
| HMP-10 Product Explorer | **Not implemented as an independent entry point** | Current picking/search is inside the Tết Hamper Builder. A standalone Explorer-first workflow and conversion remain target scope. |
| HMP-11 Experience | **Partial** | Library/Builder, detail sheet and mobile/desktop compositions exist. Product Explorer, consultation, tablet and full ED/device acceptance remain. |
| HMP-12 Dock occlusion | **Open** | Needs geometry audit, no-occlusion assertions and iOS/Android evidence. |

## Findings

**HMP-FINDING-001 — unsafe draft resolver transition.** `resolveHamperDraftProduct()` returns the sole current row for a GOLDCODE before checking stored barcode/identity mode. `scripts/test-tet-hamper-pricing.mjs` expects a pair-identified draft to resolve to the sole current row even if barcode differs. This may silently remap a selection and conflicts with no-guessing. No code/test change made.

**HMP-FINDING-002 — quarantine absent.** Seasonal parser throws on malformed row shape or missing GOLDCODE/name; no quarantine record preserves raw values/provenance/reason.

**HMP-FINDING-003 — same-release source-commit race needs guard/test.** `commitHamperCatalogCache()` rejects older snapshot dates and older same-day releases when release IDs differ and publication timestamps establish order. It detects source-commit identity changes for recomputation, but write freshness guard does not compare source-commit ordering when release ID/date are unchanged. Separate tabs can process independently; IndexedDB serializes transactions but does not establish source-commit order. Add interleaving test before claiming HMP-07 complete.

## Verified DEV database facts

Both public Hamper tables have RLS enabled. Authenticated SELECT is allowed; direct authenticated INSERT/UPDATE/DELETE are denied. Active operational employee SELECT policies call `private.retailos_can_access_operational_data()`. Anonymous SELECT/public RPC EXECUTE are denied. Public wrappers are SECURITY INVOKER; private mutation implementations SECURITY DEFINER with fixed search path. Migration `20261213100000` removed unique `(hamper_id, goldcode)`; duplicate GOLDCODE item rows are valid. DEV ledger does not establish Production state.

## Next sequence

1. Close HMP-01 lineage/resolver and multiplicity transitions.
2. Design HMP-02 quarantine/rejection from verified source.
3. Define HMP-03 action/readiness matrix before code.
4. Close HMP-07 same-release commit ordering and race test.
5. Model HMP-08/09 without conflating saved Hamper, Working State and Temporary Working Basket.
6. Design Product Explorer/ED after data/domain contracts stabilize.
7. Complete authenticated two-device, offline/reconnect, tablet and physical mobile acceptance.

No app source, migration, Worker or Production setting changed in this documentation review.
