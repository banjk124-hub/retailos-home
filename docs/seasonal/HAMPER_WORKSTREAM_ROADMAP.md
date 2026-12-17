# Hamper & Product Workspace — Integrated Technical Workstream


> **Current reassessment authority — 2026-12-17:** [HAMPER_PRODUCT_COMPLETION_CHARTER.md](./hamper/HAMPER_PRODUCT_COMPLETION_CHARTER.md) supersedes the older HMP-RD-01..06 delivery sequence as the active execution order. The HMP-01..12 issue register remains useful historical source findings and capability evidence; do not treat the old Working Draft / Draft Library lifecycle or VS sequence as current.
>
> **Current checkpoint:** PR [#370](https://github.com/banjk124-hub/retailos-home/pull/370), branch `docs/hamper-ra01-ra02-audit`. RA-01/02/02B and RA-04 audit evidence is recorded. RA-03A–E implementation is present; RA-03F has retired the unreferenced Draft Library UI only. CI #4087 / run `49974715864` passed on implementation HEAD `de6d2f0bf568069421872c18b6b2dbe209ff58f3`: preflight, TypeScript/production build, both Workers, responsive/runtime and IndexedDB/recovery. Later documentation reconciliation commits are subject to the latest live PR checks.
>
> **Current state model:** transient local Working State → device-local Working Session recovery envelope → explicit Commit Intent/Receipt → authoritative committed Collection → invalidation + authoritative reconciliation. No user-managed Draft entity/library. Legacy IndexedDB stores and flat RPCs remain until persisted-data and deployed-client proof.
>
> **Next sequence:** finish RA-03F compatibility proof and runtime gates; then RA-05 architecture reconciliation, RA-06 missing vertical slices, and RA-07 whole-product/device acceptance as defined by the Charter. Production remains untouched.
>
> ---

**Status:** Historical HMP-01..12 workstream record. The current owner-directed execution sequence is RA-01–RA-07 in the Hamper Product Completion Charter. Existing source and audit findings below remain evidence, not the current phase tracker.
**Current documentation baseline reviewed:** DEV `main` after HMP-RD-03 merge `69ebf12b378c118390e0f0f1d96be2e1c90e01fd` (2026-12-15).
**Technical authority:** [Hamper documentation tree](./hamper/README.md).
**Scope:** Hamper domain, product discovery/picking, product-row identity, data quality/readiness, local cache and processing lifecycle, Working State, UI/UX and mobile Dock. Cross-cutting proposals must reconcile with the existing RetailOS Data, PCR-01, ED, Journey, PS, Supabase and ADR-045 owners.
**Authority:** This document owns this workstream's scope, sequencing, dependencies, phase acceptance and continuation checkpoint. It does not replace the owning cross-app/domain contracts or assert that proposed architecture is already implemented.

---

## 1. Purpose and operating intent

The current owner-confirmed business flow is defined in [Hamper BUSINESS_DOMAIN_CONTRACT](./hamper/BUSINESS_DOMAIN_CONTRACT.md). That contract supersedes the earlier provisional Operational / Customer Consultation / Temporary Working Basket model and the Product Explorer → Temporary Working Basket → convert flow.

The implementation target is:
- Catalog-first product discovery; browsing/detail inspection alone does not create Working State or a Working Session.
- Two Collection types only: Display and Customer.
- Customer planning fields: name, phone, planned set count and budget per set.
- A Collection contains multiple Gift Sets; each Gift Set represents one composition and may have a quantity of identical physical sets.
- Product Lines belong to a Gift Set and carry quantity per set.
- Planned set count and actual set count remain independent.
- Multiple independent local Working Drafts are supported.
- A successful explicit commit creates/updates the authoritative shared Collection. Only then may a realtime change event be emitted.
- Receiving devices reconcile committed cache against the authoritative source; drafts are never replicated through this channel.
- POS bundle barcode/checkout integration is deferred. Hamper does not reserve stock, issue stock or create sales orders.

### Delivery sequence

1. **HMP-RD-01 — Domain & Business Contract:** canonical vocabulary, invariants, lifecycle, pricing layers and acceptance requirements.
2. **HMP-RD-02 — ED Experience Architecture:** full surface/layout/visual grammar and interaction choreography; desktop and mobile are distinct compositions.
3. **HMP-RD-03 — PCR-01 Data Architecture:** [PCR01_DATA_ARCHITECTURE.md](./hamper/PCR01_DATA_ARCHITECTURE.md) maps valid data, cache, local drafts, commit and reconciliation to the same journeys. Exact-head CI is the current delivery gate.
4. **HMP-RD-04 — Persistence & Integration:** schema/migration, transaction, RPC, RLS, revision, idempotency and replicated-cache contract.
5. **HMP-RD-05 — Feature Implementation:** bounded vertical slices with focused tests.
6. **HMP-RD-06 — End-to-end Acceptance:** multi-draft, multi-set, pricing, offline/recovery, commit, archive, realtime and device acceptance.

RD-02 and RD-03 must both use the RD-01 domain contract. They may proceed as separate PRs in sequence, but neither may redefine the business entities or weaken the state boundaries. RD-04 must wait until the domain and data-to-experience mapping are stable.

Each PR is an independently verifiable unit. The next dependent PR is not opened until the current PR has exact-head CI and its scope-specific acceptance evidence. Browser, database or physical-device checks that cannot be executed in the current environment must remain explicit gates rather than being reported as passed.

The ED and PCR-01 clocks are related but not interchangeable. ED owns the full experience, including visual hierarchy, navigation, gesture, feedback, motion physics, progressive reveal and surface transitions. PCR-01 owns data validity, last-known-good continuity, Working Draft preservation, background processing and the timing of valid data-backed updates. Neither is reduced to a checklist for the other.

## 2. The 12 issues, in dependency order

The numbering is stable across chat sessions, branches, PRs and reports. Do not renumber issues when implementation order is adjusted; record any approved dependency change here.

### Stage A — Data correctness and readiness

#### HMP-01 — Product Row Identity

Reassess row continuity only in the context of the complete owner-described Product Explorer and selection workflow. Upstream RAW/ETL lineage tracing is not required for this workstream.

Requirements:
- Preserve distinct source rows; do not aggregate or deduplicate repeated GOLDCODE values.
- Repeated GOLDCODE values and BARCODE changes are observed business data, not automatic data-quality failures. Commonly the selling price remains the same; distinct variants may already be separate rows with different names (e.g. apparel size/type).
- A changed GOLDCODE/name/BARCODE combination is not sufficient evidence by itself to classify a product as new, invalid or unrelated.
- Keep the existing snapshot row/fingerprint mechanisms as implementation details, not permanent business identity requirements.
- Do not modify the current resolver/draft model in isolation. The owner may replace the current draft flow when the complete business journey is re-described.

**Exit evidence:** complete owner-described selection/continuity flow, observed data examples, behavior comparison and regression fixtures. No upstream ETL tracing is required; no resolver change is authorized before flow rediscovery.

#### HMP-02 — Seasonal Tết Input Handling (scoped)

This item is limited to the confirmed all-or-nothing parser behavior in `src/features/seasonal/data/seasonalCatalogCache.ts`. It is not an app-wide validation/quarantine mandate. First confirm the intended Seasonal Tết behavior for malformed rows; do not generalize its rules to other Features.

Required data classes:
- **Valid row:** eligible for the pickable catalog.
- **Potential row isolation:** consider only if actual Seasonal Tết cases show it is safe and useful; do not create a general quarantine contract or infer picking rules from the old workflow.
- **Rejected dataset:** dataset-level structural/schema/integrity failure; do not replace Last Known Good.

The current parser's all-or-nothing behavior is confirmed. Whether a malformed row can be isolated safely is still a business/technical decision for Seasonal Tết; do not assume partial commit is always correct. Preserve last-known-good output if parsing/replacement fails. Do not invent field requirements or error thresholds.

**Exit evidence:** representative Seasonal input fixtures and a focused decision on safe row isolation versus explicit parse rejection, with last-known-good recovery tests. No generic quarantine infrastructure is implied.

#### HMP-03 — Seasonal Tết Status Integration (reassess after flow rediscovery)

The current source has Seasonal processor diagnostics, but the existing Hamper workspace does not consume them as an explicit source-processing gate. Reassess whether the redesigned workflow needs this integration. Do not define a generic readiness evaluator or assume the old draft/save actions remain.

Requirements:
- Distinguish current source, stale Last Known Good, active processing, failed/unsafe processing and valid committed Feature output.
- Do not apply a global ready/not-ready switch to the entire Feature. Determine which data and fields each action actually requires.
- A partial but valid catalog may support browsing or lookup while individual rows/actions that depend on missing or invalid fields remain unavailable.
Do not infer a universal quarantine/readiness rule from the current parser issue. Any partial-data behavior must be justified by the actual Seasonal action and data semantics.
- Last Known Good may remain available under policy; its freshness and action eligibility must be explicit rather than assumed.
Do not preserve old save/mutation gates as requirements before the complete business flow is re-described.
- ED transitions proceed on their own trigger timeline. PCR-01 controls when data-backed values/actions are valid; neither clock waits for the other.
- ED transitions may proceed in parallel with processing; animation must neither delay nor fake readiness.

**Exit evidence:** only after the complete flow is described: identify the actual affected action, its data requirements and the ED/PCR-01 response. No app-wide readiness contract.

### Stage B — Cache ownership and processing architecture

#### HMP-04 — Shared Cache and Feature Cache Ownership

Establish one canonical owner for each data class:
- Shared Local Cache remains the canonical snapshot source.
- Seasonal Shared Derived Cache owns shared Seasonal-derived data where its existing contract applies.
- Hamper Feature Cache stores only Hamper-specific projections/state.
- Hamper must not maintain an independent duplicate copy of Tồn Giá as another source of truth.
- Preserve feature-owned business calculations and persistence.

**Exit evidence:** data ownership map, read/write paths, invalidation/notification flow and removal plan for duplicate catalog caches.

#### HMP-05 — Cold Start, Warm Start and Cache Lifecycle

Audit and specify two distinct device paths.

**Cold start / new or reinstalled device**
1. Initialize app and authenticated context.
2. Discover the latest release using the existing release contract.
3. Download, verify and atomically commit the Shared Local Cache.
4. Publish source readiness.
5. Produce only required Feature outputs.
6. Open the feature when its required valid output is available.

A cold device must not require a pre-existing Feature Cache.

**Warm start / returning device**
1. Reuse valid local Shared Cache immediately; do not redownload all datasets without cause.
2. Reconcile latest release/source identity using the current release-discovery contract.
3. Reuse compatible Feature output when source and processor identities match.
4. If source changed, invalidate only dependent outputs.
5. If output is missing or processor/schema version changed, regenerate only that output.
6. Preserve Working State and reconcile it when the user returns.

Distinguish Shared Cache existence, Feature Cache existence and Feature Cache compatibility. Define bounded retention for current output, Last Known Good, Working State, staging, diagnostics and retry state.

**Exit evidence:** cold/warm sequence diagrams, compatibility matrix, invalidation rules, retention limits and tests for first install, return, offline, missing output and processor upgrade.

#### HMP-06 — Processing execution review (no platform scheduler decision)

Current source contains Feature-owned processors and `sharedDatasetConsumer` lifecycle mechanics. No current benchmark or observed app-wide bottleneck justifies a generic task scheduler, Worker pool, priority system or cross-feature resource coordinator. Keep execution choices Feature-owned. A Worker or shared helper may be introduced for a specific measured need, but this is not a platform workstream or prerequisite for business-flow redesign.

**Exit evidence:** none at platform level. Reopen only when a concrete workload demonstrates a repeatable performance or reliability problem and a focused design is justified.

#### HMP-07 — Processing Identity, Output Identity and Concurrency Safety

Source/output identity and stale-result correctness remain Feature-specific correctness concerns. No scheduler/orchestrator is assumed.

Distinguish:
- `commitId`: identity of a particular local commit/event transaction.
- `sourceContentIdentity`: semantic identity of the relevant dataset/release/schema/content.
- `processorIdentity`: processor implementation/version plus output schema/version.
- `outputIdentity`: source content identity combined with processor identity.

Requirements:
- Do not use commitId alone as semantic input identity.
- Same valid input content + same processor/output schema reuses valid output instead of recalculating indefinitely.
- Coalesce work when a newer source supersedes in-flight work.
- Prevent an older result from overwriting a newer committed result.
- Bound work per processor and across tabs. Use the existing feature-specific concurrency and stale-commit protections appropriate to the affected workflow; do not assume a global resource scheduler.
- Keep cache cardinality bounded; do not retain unlimited historical outputs without an explicit business requirement.
- Make idempotency, monotonic commit ordering and stale-result rejection testable.

**Exit evidence:** identity contract, monotonic write rule, race/interleaving tests, duplicate-work tests, multi-tab behavior and bounded-retention tests.

### Stage C — Hamper domain and local Working State

#### HMP-08 — Collection / Gift Set / Product Line Domain

Implement the owner-confirmed domain contract in [BUSINESS_DOMAIN_CONTRACT.md](./hamper/BUSINESS_DOMAIN_CONTRACT.md). Two Collection types only: Display and Customer. A Collection contains multiple Gift Sets; each Gift Set contains Product Lines. Customer planning fields, planned-versus-actual counts and pricing layers must remain distinct.

The logical domain contract precedes physical schema/RPC choices. Preserve row identity semantics and do not deduplicate repeated GOLDCODE values or changed BARCODE values without a business rule.

**Exit evidence:** domain contract mapped to source types/selectors and a reviewed schema/RPC/RLS migration plan; all quantity and pricing invariants have automated tests.

#### HMP-09 — Multiple Local Working Drafts and Lifecycle

Implement independent device-local Working Drafts:
- Multiple drafts per employee, each with a stable identity.
- Local autosave and recovery; no cloud persistence or realtime event for draft changes.
- Resume, inspect, rename and delete individual drafts.
- Switching drafts never discards another draft.
- Account switch/logout, storage pressure, schema upgrade and corrupted local state have explicit recovery behavior.
- Snapshot/price changes preserve employee selection, quantity, grouping and customer planning intent.
- Editing a committed Collection uses an explicit base revision and conflict policy.

**Exit evidence:** IndexedDB migration preserves the existing draft; multi-draft CRUD/recovery tests; offline, account-switch and snapshot-change tests.

### Stage D — Product discovery and experience

#### HMP-10 — Catalog-first Product Selection

Catalog is the Hamper landing view. Product browsing/search/filter/barcode lookup and Product Detail inspection do not create a draft. The first Add action creates or targets a specific Working Draft and Gift Set. Quantity adjustment in Product Detail and Gift Set Editor dispatches the same Product Line command.

**Exit evidence:** source-backed action ownership, catalog/add destination tests, row-identity regression fixtures and end-to-end catalog-to-draft tests.

#### HMP-11 — Full ED Experience, Surface and Motion Architecture

ED must design the complete Hamper experience, not merely reskin existing cards or arrange screens. Scope includes:
- Page / Tab / View / Overlay hierarchy.
- Catalog-first discovery, Product Detail, Draft Library, Gift Set Editor, Collection Review, Picked Gift Baskets and Collection Detail.
- Full surface hierarchy: app background, feature surface, panels, cards, sheets and dialogs; depth and transitions between layers.
- Layout composition, spacing rhythm, density, typography, iconography and component grammar. Reduce repeated cards, redundant labels, noisy text and generic icon/component reuse.
- Arrival/landing states, focus transfer, gesture response, interruption, reverse/exit and return-to-origin continuity.
- Motion with purposeful physical response: easing, inertia, elasticity, settling, progressive content reveal, staged component entry and numeric value transitions where they communicate real state.
- Desktop and Mobile are distinct compositions, not scaled variants; tablet behavior is evaluated where relevant.
- Reduced Motion, accessibility, input responsiveness and performance under real browser/device conditions.
- PCR-01 governs when data-backed values are valid; ED owns how their appearance and transition are choreographed. Motion must not fake readiness or delay valid data.
- Shared mechanisms are options, not constraints or a reuse quota. Feature-specific or new mechanisms are valid when their ownership and lifecycle are explicit.

**RD-02 design record:** [ED_EXPERIENCE_ARCHITECTURE.md](./hamper/ED_EXPERIENCE_ARCHITECTURE.md) now specifies the complete surface map, Desktop/Mobile compositions, visual language, motion choreography, ED ↔ PCR-01 boundary and cross-surface overlap audit. It is a proposed architecture based on source inspection; browser/device visual acceptance remains open. RD-03 must map data validity and lifecycle to these journeys and may raise explicit feasibility corrections. This roadmap is not blanket authorization to impose one visual treatment.

**Exit evidence:** approved experience architecture, responsive interaction/state matrices, ED/PCR-01/PS/Journey reconciliation, browser tests and appropriate device/accessibility acceptance.

#### HMP-12 — Mobile Dock Occlusion and Usable Workspace

Explicit defect: on phone layouts, the Dock currently covers the active basket/work area so staff cannot reliably see or read the contents.

Audit and resolve as part of the responsive experience, not as an isolated CSS patch:
- Determine whether the Dock occupies layout space or overlays content.
- Verify viewport sizing, safe-area insets and visual viewport behavior.
- Account for bottom sheets, keyboard, expanded basket and scroll end space.
- Define when Dock hides, collapses, moves or changes mode while the basket is active.
- Ensure no actionable content is obscured and scroll/focus behavior remains usable.
- Validate on real iOS Safari and Android Chrome where available.

**Exit evidence:** documented Dock/workspace contract, no-occlusion assertions, mobile browser tests and physical-device evidence where available. HMP-12 may be implemented as part of HMP-11, but its defect and acceptance must remain separately traceable.

---

## 3. Milestones and dependency graph

| Milestone | Issues | Primary outcome | Gate |
|---|---|---|---|
| M1 — Seasonal input audit | HMP-02 | Confirm Seasonal parser behavior and safe failure/recovery for real malformed-input cases | Seasonal fixtures; LKG preserved |
| M2 — Cache lifecycle | HMP-04..05 | Canonical ownership and cold/warm lifecycle | No duplicate source of truth; bounded cache policy |
| M3 — Feature processing review | HMP-06 | Revisit only a concrete, measured Feature-specific performance/reliability issue | Evidence and scoped regression tests |
| M4 — Domain state | HMP-08..09 | Collection/Gift Set/Product Line and multiple local drafts | Domain invariants, migration and recovery behavior verified |
| M5 — Product workflow | HMP-10 | Catalog-first selection and explicit Add destination | End-to-end flow and product-row continuity verified |
| M6 — Experience | HMP-11..12 | Full ED surface, layout, motion and responsive workspace | Responsive, accessibility, motion lifecycle and no-occlusion acceptance |
| M7 — Integrated acceptance | Cross-cutting | Full regression and documentation closeout | Required CI and relevant runtime/device gates complete |

Dependency flow:

`HMP-RD-01 domain contract → HMP-RD-02 ED experience architecture + HMP-RD-03 PCR-01 mapping → HMP-RD-04 persistence/integration → HMP-RD-05 implementation → HMP-RD-06 end-to-end acceptance`. Seasonal parser work remains a separate feature-scoped concern and must not block unrelated domain design unless the new flow depends on it.

HMP-06 and HMP-07 are separate concerns; Feature-level stale-result correctness remains necessary regardless of execution mechanism. HMP-11 and HMP-12 may share implementation, but HMP-12 retains a distinct acceptance item. Discovery/research may overlap when it does not depend on an unresolved contract; implementation must respect the dependency gates.

---

## 4. Integration with existing RetailOS architecture

This workstream must reuse and reconcile the current owners rather than create parallel systems.

| Existing owner / contract | Required integration |
|---|---|
| STEP7 Publisher / Tồn Giá | Preserve the current 11-column output contract; upstream RAW/ETL tracing is out of scope for this workstream |
| ADR-045 | Frontend-first, Snapshot-driven, local-first, cost-aware; classify each data flow before adding Cloud/Realtime |
| RetailOS Data / Shared Local Cache | Canonical snapshot source, release/transfer/atomic commit and cache lifecycle |
| Seasonal Shared Derived Cache | Shared Seasonal-derived data owner; verify current implementation and consumers |
| PCR-01 | Data readiness, valid output commits, Last Known Good and Working State continuity |
| ED / Experience Engine | Navigation, interaction feedback, element choreography, motion and experience timelines |
| PS / Shell / Journey | Platform layout, Dock, persistent actions, Page navigation, exit and overlay integration |
| Hamper Supabase schema/RPC/RLS | Saved records only; server-authoritative controlled mutation and verified authorization |
| Existing Hamper IndexedDB/cache/realtime | Audit, migrate and remove obsolete active paths after successor acceptance |
| Existing tests/CI | Extend regression coverage; do not replace existing checks with narrow tests |

### Architecture boundary

The Feature Processing Runtime proposal is cross-feature execution infrastructure. It does **not** own business logic, feature schemas, feature calculations or Cloud synchronization policy. RetailOS Data remains owner of Snapshot distribution and Shared Cache commit. Features own their derived business outputs and domain persistence. PCR-01 owns the data-to-experience readiness contract; ED owns experience timing and interaction.

Do not introduce a second release manager, shared-cache implementation, duplicate consumer-lifecycle manager, router, overlay manager, motion engine, realtime channel or global business store. No shared execution scheduler is currently planned. Any proposed shared capability must first identify its current owner, consumers, a concrete evidenced gap and a replacement/deprecation path.

### Existing work to preserve and revalidate

Prior work includes Hamper rebuild PR #339, ED/PCR-01 contract PR #355, RetailOS Data DP foundations and Seasonal Shared Derived Cache work. These are historical anchors, not proof of current conformance. Before implementation, verify current main, source, migrations, tests and exact merged commits. Reconcile stale documents (including Hamper architecture/feature records) rather than copying their old status forward.

---

## 5. Required execution protocol for every issue and milestone

A milestone is **not complete** when code is merely written or a PR is opened. Every bounded work unit must be finished to an explicit stopping state.

### 5.1 Work-unit lifecycle

1. **Resume from repository truth:** read this roadmap, current `IMPLEMENTATION_STATUS.md`, `AI_HANDOFF.md`, relevant domain contracts and live GitHub branch/PR/CI state. Do not rely on chat memory as implementation evidence.
2. **Audit:** inspect relevant source, consumers, data/schema/migrations, docs and tests. Record confirmed facts, unknowns, risks and protected invariants.
3. **Design:** state the contract, ownership, compatibility impact, migration/removal plan, rollback and acceptance criteria before editing.
4. **Implement one bounded vertical slice:** preserve existing working behavior and include focused regression coverage. Do not leave old and new mechanisms active in parallel after migration.
5. **Run focused validation:** unit/contract/browser/worker/build checks relevant to the changed surface.
6. **Run and wait for the complete required RetailOS CI workflow on the exact PR head.** Do not treat a partial job, pending job or local-only test as CI completion. If a required check fails, diagnose and fix within the same work unit where feasible, then rerun the complete workflow. If blocked by external infrastructure, permissions or an unavailable environment, keep the milestone open and record the exact blocker; never mark it complete.
7. **Review the integrated result:** inspect the complete diff, regressions, changed contracts, test coverage, bundle/performance effects and all affected consumers. Review CI artifacts/results, not only the green summary.
8. **Merge only through the agreed repository workflow and after required checks pass.** Verify the merge commit and then wait for the post-merge MAIN CI. Where runtime/deployment is in scope, verify it separately. Production promotion is a separate approval gate.
9. **Reconcile technical documentation:** update this roadmap, owning domain contract(s), `IMPLEMENTATION_STATUS.md`, `AI_HANDOFF.md`, `INDEX.md` when routing changes, and `CHANGELOG_AI.md` / session evidence as appropriate. Remove stale claims or mark them historical/superseded. Do not duplicate entire policies into multiple authorities.
10. **Return a closeout report:** exact issue/milestone, branch, commit, PR, CI workflow/run and result, merge/post-merge status, files/docs changed, tests/evidence, known limitations and the single next continuation point.

### 5.2 CI completion definition

For a source-changing milestone, required evidence normally includes:
- Focused local/preflight checks.
- All required jobs in the repository's complete CI workflow passing on the exact PR HEAD (including browser/Playwright and Worker/data contract suites when configured for the changed scope).
- Diff and artifact review.
- Post-merge MAIN CI passing after merge.
- Relevant DEV runtime/deployment verification when the change affects runtime integration.
- Physical-device checks reported separately; do not claim them from Chromium CI.

For a documentation-only milestone, run the repository's full required CI workflow as well. A docs-only change does not waive CI unless repository policy explicitly says otherwise. Do not invent check names or claim checks not observed.

### 5.3 Session and chat continuity protocol

The repository is the durable source of continuation, not the chat transcript.

- Keep one authoritative current continuation in `AI_HANDOFF.md`; keep verified state in `IMPLEMENTATION_STATUS.md`; keep sequencing and issue definitions here.
- At the beginning of each work session, state the current milestone, issue, verified baseline, branch/PR/CI state, completed work, remaining gates and immediate next action.
- Provide concise progress checkpoints at meaningful boundaries (audit complete, design/decision locked, implementation complete, CI/merge closeout). Do not stream every tool call or flood the chat with repeated status.
- A work unit must reach one of these explicit states before pausing: **Closed**, **Blocked with evidence and recovery path**, or **Safe checkpoint with no partial/uncommitted mutation**.
- If session/token/time limits approach, stop at a safe checkpoint. Commit or push only a coherent, tested checkpoint when appropriate; never leave an untracked partial implementation or claim completion. Update `AI_HANDOFF.md`, `IMPLEMENTATION_STATUS.md` and the workstream record with exact branch/commit, files changed, checks completed/pending, unresolved risks and the next deterministic action.
- The next session must resume from those repository records and verify live GitHub state before continuing. Do not ask the owner to restate the roadmap, decisions or known constraints.
- Do not start the next milestone while the previous one is half-finished. A blocker must be explicit and must not be disguised as a completed phase.

### 5.4 Definition of Done

An issue/milestone is closed only when:
- Its acceptance criteria are met with evidence.
- All affected consumers and compatibility paths are reviewed.
- New behavior replaces the old path, or a time-bounded migration/compatibility layer is documented with a removal trigger.
- No duplicate source of truth, unbounded cache or unnecessary parallel mechanism remains.
- Required tests and full CI pass.
- Relevant docs are reconciled and navigation/status/handoff are current.
- Known residual risks and physical-device limitations are explicit.
- A closeout report is returned and the next continuation point is recorded.

---

## 6. No-technical-debt and migration policy

1. **One owner per responsibility.** Shared infrastructure has one canonical owner; Features own domain rules and outputs.
2. **Replace, do not layer.** Prefer modifying/migrating the existing owner over adding another manager, cache, registry or UI path.
3. **Consumer-first retirement.** Trace all consumers before removing old code/schema/docs. Migrate consumers, add regression coverage, then delete the obsolete active path.
4. **Compatibility is explicit and temporary.** If old local records need migration, specify schema version, conversion, fallback, expiry/removal condition and test. Do not keep permanent dual-read/dual-write by default.
5. **No silent data remapping or loss.** Identity behavior must follow the owner-confirmed business flow; do not infer defects from GOLDCODE/BARCODE patterns. Failed dataset replacement preserves Last Known Good.
6. **Bounded resource use.** Define concurrency, memory, retry, cache cardinality and retention. No unbounded background processing or cache history.
7. **No infrastructure by habit.** Preserve ADR-045; add Cloud, realtime, Worker or external service only for a demonstrated requirement and measured cost/benefit.
8. **No scope laundering.** A proposed architecture is not accepted merely because it appears in a roadmap. Record design decisions and obtain owner approval at the relevant gates.
9. **Historical evidence stays historical.** Reconcile stale records and point to the new authority; do not rewrite historical phase reports as though they had always described the new design.

---

## 7. Current continuation checkpoint — 2026-12-16

**Verified current main:** 91875f2cbdab50adb51941d5464221710a215b66 (post-PR #366 squash merge).  
**Program state:** HMP-RD-01 through HMP-RD-04 are closed and merged. HMP-RD-05 VS-01 (PR #365) and VS-02 (PR #366) are implemented and merged. ED realization for both slices is Partial; ED remediation is the active continuation and must close before VS-03. The prior RD-04-active / legacy-route-not-yet-switched status below is historical and superseded.

**Verified implementation baseline:** Seasonal normalized cache; Hamper Feature Cache and row diff; IndexedDB v5 multi-draft stores and owner-scoped quarantine/recovery; nested Collection/Gift Set/Product Line persistence and app-scoped authoritative reconciliation. VS-01 owns Catalog → Product Detail → Add Destination → first local Working Draft. VS-02 owns Draft Library, per-Draft context and local recovery. PCR-01 boundaries remain protected. Production rollout is not claimed.

**Active continuation:** [ED-AUDIT-01 — Forensic Experience Audit](./hamper/ED_AUDIT_01_FORENSIC_EXPERIENCE_AUDIT.md), expanded through §12. ED-RECON-02C source remediation and an authenticated Shell/Journey fixture are now committed on PR #367: Hamper modal owners coordinate Shell suppression and the shared body-scroll lock; Draft Library dialogs report their modal lifecycle; modal focus scope is hardened; scanner remains mounted through its close/camera-disposal milestones; VS-02 mobile library reserves space for the Shell Dock. A new Playwright suite covers the authenticated Tết → Hamper path, Product Detail, Add Destination, Draft Library destructive dialog, scanner suppression and mobile Dock clearance. CI #4005 / run `49835001434` on head `7d2bb7d` failed Data Platform 48/50 (ambiguous Draft Library locator; synthetic Journey fixture trigger/forced click did not reach Tết). The test now enters through the real Home Tết launcher with normal hit-testing and exact accessible locators; the synthetic trigger was removed. CI #4006 / run `49844688786` ran on the earlier source-correction head `25e0274`; the latest documentation/source head requires a separate full CI run and artifact review before 02C can close. Follow-up review removed duplicate 82px inner Dock padding because the Shell Page already reserves that space; the test now checks clearance at the real document scroll end, and iPhone UA simulation occurs before Hamper mounts. See ED_AUDIT-01 §12.5. Scope remains VS-01/02 only. Continue 02C until full CI and diff review pass; do not start 02D or VS-03 prematurely.

**Future VS goals:** VS-03 Gift Set Editor; VS-04 Collection Review and explicit Commit; VS-05 Picked Gift Baskets and Collection Detail; VS-06 legacy retirement and cross-surface integration. These remain planned and not started. RD-06 remains the integrated two-device/offline/physical-device acceptance phase. Keep Seasonal Tết parser work scoped separately. Production migration or rollout requires separate approval.

## 8. Owner-directed re-sequencing — 2026-12-14

The data notes in the RetailOS Data tree are now limited to the Seasonal Tết parser audit and its existing processor-status integration. They do not define app-wide validation, orchestration or readiness contracts. The current Hamper resolver and draft model are deferred until the owner re-describes the complete business flow. ED and PCR-01 must be applied together to that description, not treated as a later UI pass.

## 9.1 Current Shell geometry and mobile Draft Library correction — 2026-12-16

The authenticated Shell fixture currently renders the mobile Dock as top navigation, unlike the earlier supplied recording summarized in the historical forensic observations. The Shell Page owns the top content inset; do not add a second Hamper-specific bottom reserve. VS-02 mobile stacks the Draft list and Inspector; because MotionCascade creates stacking contexts, the list column is explicitly above the Inspector so its action menu remains hit-testable. The authenticated test checks content top against Dock bottom and verifies the real Draft action menu, delete confirmation, Escape and focus restoration. See ED-AUDIT-01 §§12.7–12.8. The earlier active-continuation paragraph above is historical; this §9.1 plus RD05 current status governs the present 02C checkpoint.


## 9.2 ED-RECON-02C closure and next checkpoint — 2026-12-16

ED-RECON-02C is closed on PR #367 exact head `86b25f26660ebf9ad02cb3109932c1034e9e1735`; CI #4022 / run `49850802004` passed all required jobs: preflight, TypeScript/production build, Auth Worker, Data Worker, responsive/runtime and IndexedDB/recovery. The source diff was reviewed for the Shell overlay/body-lock contract, modal focus lifecycle, scanner close coordination, VS-02 mobile menu stacking and real authenticated journey coverage. This does not complete ED visual/motion reconstruction or physical device acceptance. Next: 02D Scanner lifecycle acceptance/remediation. VS-03 remains not started.
