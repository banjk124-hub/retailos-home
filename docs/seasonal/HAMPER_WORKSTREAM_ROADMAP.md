# Hamper & Product Workspace — Integrated Technical Workstream

**Status:** Active owner-directed workstream; source audit and technical documentation are underway. Existing Hamper source from PR #339 is already merged; HMP issues are assessed individually.
**Current documentation baseline reviewed:** DEV `main` at `06a81ae51d498cf66e0bae4f4a4d5f82dfb98507` (2026-12-14).
**Technical authority:** [Hamper documentation tree](./hamper/README.md).
**Scope:** Hamper domain, product discovery/picking, product-row identity, data quality/readiness, local cache and processing lifecycle, Working State, UI/UX and mobile Dock. Cross-cutting proposals must reconcile with the existing RetailOS Data, PCR-01, ED, Journey, PS, Supabase and ADR-045 owners.
**Authority:** This document owns this workstream's scope, sequencing, dependencies, phase acceptance and continuation checkpoint. It does not replace the owning cross-app/domain contracts or assert that proposed architecture is already implemented.

---

## 1. Purpose and operating intent

Deliver one coherent Product Explorer → Working Basket → Saved Hamper experience, backed by correct snapshot identity and a bounded, recoverable processing architecture. Preserve the existing RetailOS platform and business contracts. Replace obsolete paths when a successor is accepted and migrated; do not leave parallel implementations, duplicate sources of truth or unbounded cache layers.

The work is deliberately ordered by dependency. UI changes must not precede the data and domain contracts they depend on. Conversely, cross-cutting architecture must not become a reason to block all product work indefinitely: each milestone is bounded, reviewable and independently closable.

### Owner-confirmed business model

There are three distinct states/purposes:

1. **Operational / Display Hamper** — a saved hamper used by staff to prepare products for display/hand-over. It currently has no checkout barcode. Barcode/code generation for checkout is a later business decision after the operational process is settled.
2. **Customer Consultation Hamper** — a saved proposal used by staff to advise a customer. Customer details are optional. One consultation/customer may contain multiple hamper sets; do not model one customer as exactly one hamper.
3. **Temporary Working Basket** — a local-only temporary selection for product reference. It is not a saved Hamper, is not persisted to Cloud and is not synchronized across devices.

Saved Hampers synchronize through the existing controlled persistence/RPC/realtime path, subject to verified current contracts. Temporary Working Basket remains local to the device.

### Owner-confirmed product workflow direction

Product discovery must not require creating a Hamper first. The target direction is:

`Product Explorer → optional Temporary Working Basket → convert/save as Operational Hamper or Customer Consultation Hamper`

The Explorer supports product search, filters, product detail and barcode lookup. Draft-to-saved conversion preserves selected rows, quantities and entered information. The exact navigation and interaction design remains subject to ED/PS source audit and owner review.

---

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

#### HMP-02 — Data Quality, Row Quarantine and Dataset Rejection

Define field-semantic validation from the app's actual input contract. Empty optional fields are not automatically invalid. Isolate row-level defects where safe rather than rejecting an otherwise usable dataset.

Required data classes:
- **Valid row:** eligible for the pickable catalog.
- **Quarantined row:** raw values and identity/provenance retained, with explicit validation reason; excluded from picking until resolved.
- **Rejected dataset:** dataset-level structural/schema/integrity failure; do not replace Last Known Good.

A single isolated bad row must not automatically discard all otherwise safe rows when it can be quarantined. Preserve raw values, source location/row metadata and reason codes. Do not silently drop rows, invent values or invent arbitrary error thresholds. Define safe partial-commit semantics and whether accepted rows plus quarantine diagnostics are committed atomically.

**Exit evidence:** validation matrix by field/condition, quarantine representation, dataset rejection rules, atomicity/recovery policy and tests.

#### HMP-03 — Snapshot Readiness and Freshness Gate

Define when catalog data is safe for each action, integrating PCR-01 and the owning Data contracts.

Requirements:
- Distinguish current source, stale Last Known Good, active processing, failed/unsafe processing and valid committed Feature output.
- Do not apply a global ready/not-ready switch to the entire Feature. Determine which data and fields each action actually requires.
- A partial but valid catalog may support browsing or lookup while individual rows/actions that depend on missing or invalid fields remain unavailable.
- One quarantined row or missing optional value must not block unrelated valid rows, navigation or other actions.
- Last Known Good may remain available under policy; its freshness and action eligibility must be explicit rather than assumed.
- A save/mutation is blocked only when its required business inputs are missing, stale beyond policy or unsafe; do not block it merely because unrelated rows are quarantined.
- ED transitions proceed on their own trigger timeline. PCR-01 controls when data-backed values/actions are valid; neither clock waits for the other.
- ED transitions may proceed in parallel with processing; animation must neither delay nor fake readiness.

**Exit evidence:** action-to-input dependency matrix, partial/quarantined/LKG/processing/failed tests, PCR-01 integration and user-visible state rules.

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

#### HMP-06 — App-wide Processing Orchestration

Owner direction (2026-12-14): design a shared execution-mechanics layer for all current and future Features. Current source uses separate Seasonal and Hamper processors plus a shared per-consumer lifecycle helper. These do not provide cross-feature task scheduling or global resource allocation. The design must preserve feature-owned processors while coordinating when/how their work consumes device resources.

Candidate responsibilities to audit/design:
- Task priority and foreground relevance, including promotion of work needed by the currently opened feature.
- Bounded concurrency, fairness, device-load/resource budgets and protection against memory/CPU saturation.
- Main Thread execution budgets and cooperative yielding for work that stays on the UI thread.
- Worker pool/adapter for serializable compute tasks where transfer overhead and browser support justify it.
- Cancellation, backpressure, superseded-task coalescing, failure isolation and bounded recovery.
- Stale-result protection and observability of queue wait/execution/resource behavior.

The orchestrator owns execution mechanics only. It does not choose data, define feature dependencies/business meaning, perform calculations, own output/cache schemas or Working State, or make readiness/business decisions. Each Feature retains its own processor and commit validation. `sharedDatasetConsumer` remains the lifecycle/invalidation adapter and is not replaced by the orchestrator. Worker use is task-specific, not mandatory.

**Exit evidence:** app-wide task inventory and CPU/memory/latency profile; Main Thread blocking baseline; task class and serialization matrix; scheduler/Worker API proposal; priority/fairness model; concurrency/resource budget; cancellation/backpressure/recovery semantics; failure isolation; benchmark and regression plan.

#### HMP-07 — Processing Identity, Output Identity and Concurrency Safety

Design independently of whether HMP-06 selects local, grouped or shared execution. A coordinator is not a prerequisite for correct identity and stale-result protection.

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
- Bound work per processor and across tabs; decide whether a cross-feature resource budget is needed from measured concurrent workloads. Per-consumer `running` guards are not a cross-tab lock.
- Keep cache cardinality bounded; do not retain unlimited historical outputs without an explicit business requirement.
- Make idempotency, monotonic commit ordering and stale-result rejection testable.

**Exit evidence:** identity contract, monotonic write rule, race/interleaving tests, duplicate-work tests, multi-tab behavior and bounded-retention tests.

### Stage C — Hamper domain and local Working State

#### HMP-08 — Hamper Domain Model

Model the three business states explicitly. Assess whether Customer Consultation should be represented as an optional Consultation/Proposal entity related to multiple saved Hampers. Customer details remain optional. Operational and consultation purposes may share product catalog, picker components and suitable lower-level structures, but must retain distinct business purpose and lifecycle.

Do not finalize schema before tracing current Supabase tables, RPCs, RLS, migrations, client persistence and actual lifecycle. Preserve controlled server-side mutation and authorization. Checkout barcode generation remains deferred until the operational/display process is settled.

**Exit evidence:** domain model, entity relationships, lifecycle/state transitions, schema/RPC/RLS migration plan and backward-compatibility plan.

#### HMP-09 — Working State and Draft Lifecycle

Temporary Working Basket is device-local only:
- No Cloud persistence and no cross-device draft sync.
- Add explicit user-facing Discard/Clear behavior.
- Preserve products, quantities and entered information when converting to a saved Hamper.
- Define handling for account switch/logout, storage pressure, schema/processor upgrade and corrupted local state.
- Reconcile selections against HMP-01 identity after snapshot changes; ambiguous products require user re-selection.
- Do not lose dirty Working State during background source/cache updates.

**Exit evidence:** lifecycle/state diagram, local persistence contract, conversion/discard tests, account/storage/schema handling and snapshot-reconciliation tests.

### Stage D — Product discovery and experience

#### HMP-10 — Product Explorer and Product Picking Flow

Implement the approved workflow direction: explore products first, optionally build a local basket, then choose a saved business purpose. Product browsing must remain useful without creating a Hamper. Product detail, search, filtering and barcode lookup use the canonical ready catalog. Draft conversion must preserve all valid selections and entered fields.

**Exit evidence:** approved flow, source-backed component/state ownership, accessibility and responsive behavior, full product-to-save regression tests.

#### HMP-11 — UI/UX, Navigation, Interaction and Motion

Redesign the relevant experience in coordination with the existing Experience Design (ED), Presentation System (PS), Journey/Shell and PCR-01 contracts.

Scope includes:
- Page / Tab / View / Overlay hierarchy.
- Product Explorer, Product Detail, Working Basket, saved operational Hamper and customer consultation surfaces.
- Sheet/modal/overlay lifecycle, focus, scroll lock and back/exit behavior.
- Interaction feedback without layout shift.
- Motion choreography and responsive Desktop/Mobile composition.
- Readiness and data replacement presentation driven by PCR-01; ED transitions may run independently and must not fake data readiness.
- Preserve business semantics and contracts, but do not impose one visual grammar, component family or motion engine. Shared mechanisms are options, not constraints or a reuse quota; Seasonal may extend, combine or create feature-local mechanisms when justified.

Creative direction and detailed layouts require source/runtime discovery and owner review. This roadmap is not blanket authorization to impose one visual treatment.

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
| M1 — Data input resilience | HMP-02 + input foundation | Row/field quarantine, safe partial processing and dataset rejection | Mixed valid/invalid fixtures; LKG preserved |
| M2 — Cache lifecycle | HMP-04..05 | Canonical ownership and cold/warm lifecycle | No duplicate source of truth; bounded cache policy |
| M3 — Processing Orchestration | HMP-06 + app-wide foundation | Shared execution scheduling, priority, bounded resources and Worker/Main Thread adapters | Measured responsiveness, fairness, cancellation and stale-result protection |
| M4 — Domain state | HMP-08..09 | Explicit saved purposes and local Working State | Schema/lifecycle and conversion/discard behavior verified |
| M5 — Product workflow | HMP-10 | Product Explorer-first flow | End-to-end flow and product identity verified |
| M6 — Experience | HMP-11..12 | UI/UX and mobile Dock correction | Responsive, accessibility and no-occlusion acceptance |
| M7 — Integrated acceptance | Cross-cutting | Full regression and documentation closeout | Required CI and relevant runtime/device gates complete |

Dependency flow:

`Input audit/validation → Processing Orchestration design → action-scoped readiness → full owner-described business flow + ED/PCR-01 → revised domain/experience implementation`. HMP-07 source-commit ordering correctness remains independently required; it is not solved automatically by adding a scheduler.

HMP-06 and HMP-07 share an integration boundary but may be investigated independently; HMP-07 correctness is required regardless of whether a coordinator is selected. HMP-11 and HMP-12 may share implementation, but HMP-12 retains a distinct acceptance item. Discovery/research may overlap when it does not depend on an unresolved contract; implementation must respect the dependency gates.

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

Do not introduce a second release manager, shared-cache implementation, feature scheduler, router, overlay manager, motion engine, realtime channel or global business store. Any proposed shared capability must first identify its current owner, consumers, gaps and replacement/deprecation path.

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
5. **No silent data remapping or loss.** Ambiguous identity requires re-selection; invalid rows are quarantined; failed dataset replacement preserves Last Known Good.
6. **Bounded resource use.** Define concurrency, memory, retry, cache cardinality and retention. No unbounded background processing or cache history.
7. **No infrastructure by habit.** Preserve ADR-045; add Cloud, realtime, Worker or external service only for a demonstrated requirement and measured cost/benefit.
8. **No scope laundering.** A proposed architecture is not accepted merely because it appears in a roadmap. Record design decisions and obtain owner approval at the relevant gates.
9. **Historical evidence stays historical.** Reconcile stale records and point to the new authority; do not rewrite historical phase reports as though they had always described the new design.

---

## 7. Current continuation checkpoint

**Program state:** PR #339 source is already merged. The owner has redirected immediate work to app-wide Data Input & Validation and Processing Orchestration before re-describing the complete Hamper business flow.

**Current main reviewed:** `06a81ae51d498cf66e0bae4f4a4d5f82dfb98507` (2026-12-14). 
**PR #356:** merged at `8c1a1101b04e3e40815865c04d85744a60fcdaf7`; exact-head CI #3689 / run `49279870909` passed on `fe02e9f635dbb811c91abb50281e55c835a1484b`. The branch had been reconciled with main before merge.

**Verified implementation:** Seasonal normalized cache; Hamper Feature Cache and row diff; employee Working State; App-scoped saved-Hamper cache; explicit save/archive RPCs with revision/idempotency; private Broadcast/Replay; DEV migrations through `20261213100000`.

**Review focus:** HMP-01 lineage/resolver, HMP-02 quarantine, HMP-03 readiness/freshness, HMP-07 stale source-commit concurrency and gap between current saved Tết Hamper workflow and three-purpose Product Workspace. See [IMPLEMENTATION_STATUS](./hamper/IMPLEMENTATION_STATUS.md).

**Owner constraints:** Temporary Working Basket is local-only. ED may select shared, feature-local or combined mechanisms; PCR-01 governs data validity/continuity, not a universal UI/animation engine. No code, database or Production changes are authorized by this documentation update.

**Next:** complete the source-wide input-boundary inventory and representative task performance baseline; refine the two app-wide design contracts before any runtime implementation.


## 5. Owner-directed re-sequencing — 2026-12-14

The immediate execution order is no longer to close product identity or rebuild the old draft flow first. Prioritize the shared foundations:

1. **Data Input & Validation:** audit source-consuming app boundaries; distinguish dataset/schema failures from row-level errors; design quarantine, safe partial processing, provenance and last-known-good commit semantics.
2. **Processing Orchestration:** audit all app work that can compete for Main Thread/CPU/memory; design shared task scheduling, priority, bounded concurrency, load-aware dispatch and Worker adapters without moving feature business logic into the platform.
3. **Readiness & Diagnostics:** define action-scoped readiness based on valid available outputs and the impact of missing/quarantined fields/rows. A partial catalog may support some actions while other actions remain blocked.
4. **Full business-flow rediscovery:** owner will re-describe the complete Hamper/Product Workspace flow. Apply full ED and PCR-01 concurrently from that description; do not preserve the current draft model as a mandatory target.

HMP-01 resolver details are deferred until step 4. HMP-02/03 and HMP-06 are promoted as the immediate platform foundation. This is a sequencing update, not a claim of implementation or Production authorization.


## Owner-directed re-sequencing — 2026-12-14

The detailed app-wide designs now live in the RetailOS Data tree: [INPUT_VALIDATION.md](../retailos-data/INPUT_VALIDATION.md) and [PROCESSING_ORCHESTRATION.md](../retailos-data/PROCESSING_ORCHESTRATION.md). HMP-02/HMP-06 are the immediate platform foundation. HMP-03 is action-scoped, not a global gate. HMP-01 resolver and the current draft model are deferred until the owner re-describes the complete business flow. ED and PCR-01 must be applied together to that new description, not treated as a later UI pass.
