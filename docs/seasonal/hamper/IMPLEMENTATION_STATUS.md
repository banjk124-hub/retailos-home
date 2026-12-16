# Hamper Implementation Status — Historical Pre-RD-04 Audit

**Historical scope:** This file records the source-audit state before HMP-RD-04 and HMP-RD-05. Its issue table and RD-03 findings are retained for audit lineage and must not be treated as current implementation status. RD-01 through RD-04 are closed; current slice implementation and acceptance are tracked in [RD05_FEATURE_IMPLEMENTATION.md](./RD05_FEATURE_IMPLEMENTATION.md), with experience authority in [ED_EXPERIENCE_ARCHITECTURE.md](./ED_EXPERIENCE_ARCHITECTURE.md) and data authority in [PCR01_DATA_ARCHITECTURE.md](./PCR01_DATA_ARCHITECTURE.md).

**Baseline reviewed:** DEV `main` `69ebf12b378c118390e0f0f1d96be2e1c90e01fd`, after HMP-RD-03 merge, 2026-12-15. RD-04 persistence design is based on this exact baseline.  
**Source:** PR #339 merged at `3344769dea96267d861717e833581e17b1d0e01f`.  
**CI:** PR-head #3495 / `48978982905` passed on `2441bbad9e6dd35dc51dd0f1b707f0a7fb0c1398`; post-merge #3496 / `48979490858` passed.  
**Database:** DEV Hamper migrations through `20261215170119` are applied. Nested tables, RLS, grants and RPC security boundaries were queried directly; Production untouched. Two-device/physical-device acceptance not claimed.

| Issue | State | Evidence / remaining |
|---|---|---|
| HMP-01 Row Identity | **Review after flow rediscovery** | Snapshot-local row IDs/diff exist. Repeated GOLDCODE and changed BARCODE are observed business data, not automatic errors. Existing resolver behavior is not changed until the complete selection/draft/save flow is re-described. Upstream ETL lineage is out of scope. |
| HMP-02 Seasonal Input Handling | **Audit confirmed; behavior decision pending** | Seasonal parser rejects the whole parse on malformed row width or missing GOLDCODE/name. This is a Seasonal-specific concern; no generic quarantine framework is approved. |
| HMP-03 Status Integration | **Reassess after flow rediscovery** | Seasonal processor diagnostics exist; the current workspace does not consume them as an explicit source-processing gate. Do not infer requirements from the old draft flow. |
| HMP-04 Cache ownership | **Implemented foundation** | Data Platform → Seasonal Derived Cache → Hamper Feature Cache → Working State are separate owners. |
| HMP-05 Lifecycle | **Partial** | App-runtime processors, cache hydration, identity checks, bounded retry, first-snapshot initialization and recovery tests exist; full reinstall/warm/offline acceptance remains. |
| HMP-06 Processing | **Feature-owned; no platform scheduler planned** | No measured app-wide bottleneck justifies a generic scheduler or Worker pool. Keep current Feature-specific processing and lifecycle mechanisms; revisit only for a concrete measured need. |
| HMP-07 Concurrency | **Partial** | Source/schema/processor identities, row diff and per-tab guards exist. Same-release/date stale commit ordering across tabs not fully guarded; HMP-FINDING-003. |
| HMP-08 Domain model | **Contract defined; persistence pending** | RD-01 defines Display/Customer Pick Collections, Gift Sets, Product Lines and separate quantity dimensions. Current flat Hamper schema does not implement the nested model. |
| HMP-09 Working State | **Current source mismatch confirmed; target specified in RD-03** | Existing IndexedDB store has one record keyed by employee userId and switching clears/replaces it. RD-03 specifies one local aggregate per draft_id; implementation/migration remains open. |
| HMP-10 Catalog-first journey | **Architecture defined; source implementation pending** | RD-02 makes Catalog the landing view and Product Detail read-only until explicit Add. Existing catalog/search behavior is reusable but remains embedded in the legacy builder. |
| HMP-11 Experience | **RD-02 architecture merged; implementation pending** | Full surface, desktop/mobile composition, visual language, motion choreography and overlap audit are documented. Browser/physical-device acceptance remains open. |
| HMP-12 Dock occlusion | **Open** | Needs geometry audit, no-occlusion assertions and iOS/Android evidence. |

## RD-03 PCR-01 source audit (2026-12-15)

- **Baseline:** `4ecdefaa12c5818f5406f0c25858b90f6076b2b1` (HMP-RD-02 merge).
- **Catalog lifecycle:** `src/App.tsx` starts Shared Cache bridge, Seasonal sync and Hamper catalog sync for the authenticated App runtime; Hamper projection is not route-gated. Preserve this.
- **Working State:** `hamperLocalStore.ts` uses `working-state` with keyPath `userId`; `useHamperWorkspace.ts` holds one selected Hamper/name/flat line array and clears it when starting/switching. Multiple independent drafts are not implemented.
- **Committed cache:** App-scoped index/detail and Replay cursor exist. Existing revision guards, full snapshot bootstrap, mutation journal and idempotent RPC are reusable foundations.
- **Realtime mismatch:** subscription is currently owned by `useHamperWorkspace` while the route is active. Target is an authenticated App/session-scoped feature subscriber that updates committed cache while the route is unmounted.
- **Authority mismatch:** current Broadcast handler can apply a complete payload snapshot directly. RD-01 target requires event-as-invalidation and authoritative source reconciliation before cache replacement.
- **Price/stock:** applied-price projection, baseline comparison and source provenance exist. Price-drift acknowledgement and grouped stock validation are not owner-decided.
- **Physical schema:** current flat `tet_hampers` / `tet_hamper_items` cannot represent the new nested aggregate. RD-04 must define the migration.

**RD-03 historical architecture status at the pre-RD-04 audit point:** [PCR01_DATA_ARCHITECTURE.md](./PCR01_DATA_ARCHITECTURE.md) was proposed and documentation-only at that time. RD-04 later implemented the physical persistence/integration layer; see the current RD-05 record for slice status.

## Findings

**HMP-FINDING-001 — resolver requires new business context.** Existing resolver and test intentionally permit a previously pair-identified selection to resolve to the sole current row for the same GOLDCODE. Given observed catalog behavior and the possibility that the current draft model will be replaced, this is not classified as a confirmed defect. Revisit after full flow rediscovery; no code/test change made.

**HMP-FINDING-002 — Seasonal parser is all-or-nothing.** Seasonal parser throws on malformed row shape or missing GOLDCODE/name. This is a feature-specific observation; no generic quarantine framework is approved.

**HMP-FINDING-003 — same-release source-commit race needs guard/test.** `commitHamperCatalogCache()` rejects older snapshot dates and older same-day releases when release IDs differ and publication timestamps establish order. It detects source-commit identity changes for recomputation, but write freshness guard does not compare source-commit ordering when release ID/date are unchanged. Separate tabs can process independently; IndexedDB serializes transactions but does not establish source-commit order. Add interleaving test before claiming HMP-07 complete.

## Verified DEV database facts

Both public Hamper tables have RLS enabled. Authenticated SELECT is allowed; direct authenticated INSERT/UPDATE/DELETE are denied. Active operational employee SELECT policies call `private.retailos_can_access_operational_data()`. Anonymous SELECT/public RPC EXECUTE are denied. Public wrappers are SECURITY INVOKER; private mutation implementations SECURITY DEFINER with fixed search path. Migration `20261213100000` removed unique `(hamper_id, goldcode)`; duplicate GOLDCODE item rows are valid. DEV ledger does not establish Production state.

## Historical sequence (2026-12-14; superseded by RD-01 through RD-03)

The sequence below records the pre-reset status and is retained for audit history. It is not the current implementation direction.

- Preserve current Data Platform, Shared Cache and Feature Cache mechanisms; address only the confirmed Seasonal Tết parser behavior within its own scope.
- Do not add app-wide Processing Orchestration, scheduler, Worker pool or generic readiness/validation frameworks without concrete evidence.
- The owner subsequently supplied the complete Collection/Gift Set business flow. HMP-RD-01 now owns the business contract, HMP-RD-02 owns the experience architecture and HMP-RD-03 maps those journeys to PCR-01 data/cache/lifecycle contracts.
- The current legacy resolver and draft model remain implementation inputs to reassess, not requirements to preserve. Any row continuity change must respect observed repeated GOLDCODE/BARCODE patterns and the RD-01 Product Line identity contract.
- Next dependency is HMP-RD-04 physical persistence and integration, gated by RD-03 exact-head CI and explicit resolution or deferral of its open decisions.

No app source, migration, Worker, Supabase DEV/Production data or Production setting changed in this documentation review.


## Owner direction — scope correction (2026-12-14)

- The only currently confirmed input-handling concern is the Seasonal Tết parser's all-or-nothing behavior. Any change must remain scoped to that Feature unless separate evidence establishes another need.
- No platform-wide validation/quarantine system, Processing Orchestration, scheduler, Worker pool or global readiness evaluator is authorized by current evidence.
- `startSharedDatasetConsumer` remains the existing lifecycle/invalidation primitive; do not replace it or reinterpret it as an execution scheduler.
- Repeated GOLDCODE values, changed BARCODE values and distinct source rows are not automatic defects. Upstream ETL tracing is out of scope.
- The old draft resolver and flow are implementation details to reassess against the owner-confirmed RD-01 contract; they must not constrain the new Collection/Gift Set design.
\n\n## HMP-RD-04 checkpoint — Persistence & Integration (in progress)

- PR #363 (RD-03) merged at `69ebf12b378c118390e0f0f1d96be2e1c90e01fd`.
- PR #364 is the active RD-04 branch: `hamper/rd-04-persistence-integration`. It contains IndexedDB v4 multi-draft migration/API, Supabase nested Collection/Gift Set/Product Line persistence, repository RPC wrappers and an app/session-scoped authoritative invalidation subscriber.
- IndexedDB migration converts legacy Gift Set/Product Line identities to server-compatible UUIDs, retains the original v3 record, and preserves unresolved commit uncertainty. The old Working State save path mirrors to the legacy Draft in one IndexedDB transaction during the compatibility window.
- Local commit intent blocks further edits until the matching request ID, Collection ID and authoritative committed revision are confirmed.
- `hamperCommitCoordinator.ts` now orchestrates payload fingerprinting, intent persistence, idempotent RPC retry, authoritative detail read, Replicated Cache commit, intent resolution and safe Draft deletion. Unknown transport outcomes keep the same request ID; definitive SQLSTATE/PGRST errors release the intent. Superseded remote revisions preserve the Draft.
- DEV PROTOTYPE project `vaqljqzriyhcdudpfupk`: applied migrations `20261215163200` through `20261215164720`. Parent + child schema and deterministic legacy backfill are live in DEV only.
- DEV backfill verified: 1 parent, 1 Gift Set, 3 Product Lines, 3 legacy projection rows; zero missing Gift Sets, orphan lines or unmatched legacy item IDs.
- DEV SQL contract assertions passed. An authenticated transactional RPC test verified create, idempotent replay, payload mismatch rejection, snapshot, revision conflict, archive and authoritative reconciliation; all test writes were rolled back.
- RLS/grants verified: child tables RLS-enabled, authenticated SELECT-only, no anonymous commit execution, public wrappers SECURITY INVOKER, private implementations SECURITY DEFINER with operational-session checks.
- Supabase advisors: no unindexed foreign key after adding the mutation actor index; unused Product Line GOLDCODE index removed. Existing private-ledger RLS-without-policy INFO and leaked-password-protection WARN remain; neither is a new Hamper public-data exposure. Archived RPC reads return a privacy-safe tombstone without customer/Product Line content.
- The legacy flat table remains a temporary read projection. Legacy v1 RPC writes dual-write the nested read model and send nested + legacy invalidation-only events; old flat write/archive RPCs are fenced after a Collection reaches schema version 2.
- PR #364 exact-head CI #3824 / run `49601832379` passed on `99095c50733ae58764be9317cc02eee424b84562`; 46 browser tests passed. PR is ready for review, not merged. Two-device/physical-device acceptance remains RD-06. Production has not been inspected or changed.
