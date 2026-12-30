> **Binding scope correction — 2026-12-25 (superseded by the unified Customer-first correction in §14):** Current delivery is one internal store and one custom Hamper workflow with optional Customer association resolved at Review. Customer is not a separate workflow/cache. Customer field, matching and privacy requirements remain specification gates; no-Customer composition must remain valid. Employee authentication and operation authorization remain. HMP-SPEC-05 is the current integrated implementation plan.

> **Current roadmap authority — 2026-12-30:** The current integrated delivery order is R4B → R4C → R4D → R4E, with UI/UX, ED, PCR-01 and DEV runtime implemented together in each eligible vertical slice. Older RD-05/RD-06 and VS-01/VS-02 sequences below are historical where they imply separate Display/Customer workflows, docs-only approval before runtime, a mandatory prototype gate, or a provider allocation that conflicts with HMP-R4. HMP-SPEC-05 and HMP-R4-FREE-FIRST-ARCHITECTURE are the current execution authorities.

# Hamper Kit — Rebuild Roadmap

**Authority:** Hamper domain delivery sequence. Whole-app sequencing remains in [RetailOS Roadmap](../../ai-context/ROADMAP.md).  
**Baseline:** DEV main for PR #438 is `1d659e0d8090d88b55eb66b3ad47940cdc22a0bf`; PR #438 is the active integrated DEV workstream. Query its exact head and CI live.  
**Rule:** Specification, ED, PCR-01 and runtime proceed together by dependency-ordered vertical slices. Do not create docs-only staging gates or unrelated PRs. A slice may implement safe local/runtime behavior while remote schema and authoritative writes remain gated.

## 1. Rebuild baseline

| Phase | Status | Evidence / interpretation |
|---|---|---|
| HMP-RD-00 — Clean-slate reset and entry shell | Complete for stated scope | PR #371 retired legacy source/schema in DEV; PR #372 reconciled handoff; PR #375 restored only the static Hamper Kit entry Spotlight and merged. No inner workflow exists. |
| HMP-RD-01 — Business model reframe | Unified single-workflow model confirmed | One optional-Customer Context model, multi-configuration aggregate, Review-time routing, Picked List hierarchy, detach/delete and budget inheritance/override are owner-confirmed. |
| HMP-RD-02 — ED Experience Architecture | ED contract aligned; detailed Runtime slices remain to implement | [Feature Experience Record](../../experience-design/features/hamper-kit/FEATURE-EXPERIENCE.md) defines progressive Picked List hierarchy, separate Gỡ/Xóa actions, save batching, conflict and session-resume behavior. |
| HMP-RD-03 — PCR-01 Data Architecture | Logical contract aligned; physical implementation gates remain | [Data Architecture](./PCR01_DATA_ARCHITECTURE.md) defines local/committed state separation, final-state event sync, no-polling recovery, revision conflict and delete safety. |
| HMP-RD-04 — Integrated architecture gate | **R4A allocation closed; R4B–R4E in progress** | Supabase Postgres is the single committed aggregate owner; R4B security/data, R4C transaction, R4D realtime/recovery and R4E backup/free-tier proof remain. See [R4 architecture](./HMP-R4-FREE-FIRST-ARCHITECTURE.md). |
| HMP-RD-05 — Foundation and vertical-slice delivery | **Active — PR #438** | Continue R4B→R4E in order, with specification, ED, PCR-01 and eligible DEV runtime work delivered together in the same vertical slices. Remote schema/authoritative Save remain gated until R4 exit and R5 approval. |
| HMP-RD-06 — Whole-product ED and integrated acceptance | Not started | Final audit after all required journeys are end-to-end; includes physical-device, offline/recovery and cross-device evidence. |

The old RD-05 VS-01/VS-02 sequence, Draft Library scope and implementation phase numbers are superseded by the clean-slate reset. Historical PRs remain evidence, not current implementation instructions. Do not continue old branches or restore old code/stores/RPCs.

## 2. HMP-RD-04 — Architecture closure gate

The list below records the initial discovery questions that shaped RD-04. Their current disposition is owned by [HMP-RD-04 Architecture Gate](./HMP-RD-04-ARCHITECTURE-GATE.md); do not interpret the historical questions as unresolved when the gate explicitly closes or defers them.

1. Confirm the three capability boundaries and the picked-list inclusion rule.
2. Revalidate inherited Customer planning fields and Gift Set/Product Line quantity semantics.
3. Determine whether multiple transient work contexts may coexist and define interruption/recovery/retention/account-switch policy without creating a Draft business entity.
4. Trace the applied price and promotion source; define currency, precision, rounding and price-drift rules.
5. Confirm the upstream owner/feed/schema/version for ready-made kits. This may remain a blocked future slice while Display/Customer work proceeds if the feed is not available.
6. Decide ambiguous product identity and unknown/insufficient stock behavior.
7. Confirm committed Hamper edit/revision plus Customer detach/delete semantics; Option B edit and Gỡ/Xóa behavior are owner-confirmed.
8. Reconcile branch/site scope, employee authorization and customer PII visibility with the current AUTH contract.
9. Confirm whether ready-made kits can be copied into a Customer or Display Hamper; default is no cross-flow action.
10. Review ED prototype direction, per-element choreography, platform composition and accessibility.

RD-04 may close with a clearly isolated ready-made feed dependency deferred, provided the other two custom-pick workflows have complete and safe data contracts. No unresolved price contract may be bypassed by inventing totals.

## 3. HMP-RD-05 — Delivery order

### HMP-VS-00 — Hamper Kit workspace foundation

- **Canonical specification:** [HMP-VS-00 — Hamper Kit Workspace](./view-specs/VS-00-HAMPER-KIT-WORKSPACE.md).
- Host the landing as a feature-local View inside the existing Seasonal Tết Journey Page; do not add a new Journey destination or RetailModule.
- Present three equal peer capability Spotlights. Desktop: three columns where readable. Mobile: horizontal snap carousel with center-focused elevation and adjacent previews. Tablet remains separately review-required.
- Add Picked Hamper List below the Spotlights; distinguish not-integrated from verified-empty and show committed Display/Customer records only.
- Specify local View navigation, Back/focus restoration, interruption, per-element motion, accessibility and feature-owned visual/technology choices.
- No fabricated kit/product records, fake picked Hamper or placeholder business action.
- **Status: CLOSED for VS-00 scope.** PR #377 delivered the workspace; PR #378 refined Back/focus/tactile states; PR #379 fixed clipping, Desktop centering/clarity and Mobile opening stability. All are merged. Owner visual acceptance is recorded. Post-merge CI #4201 passed on `efc4058eccb909e7d14da81422db65f526c292b7`, including the HMP-VS-00 preflight contract test. Physical-device, screen-reader and full WCAG acceptance remain carry-forward items for RD-06/platform QA, not claims of completed certification.

### HMP-VS-01 — Display Hamper end-to-end

- Seasonal product browsing/search/filter and product detail.
- Product identity, stock and price provenance validation.
- Transient local Working State (not Draft entity).
- Gift Set/Product Line composition and review under confirmed rules.
- Explicit confirmation, idempotent authoritative commit and local committed cache.
- Picked-list row plus post-commit cross-device invalidation/reconciliation.
- Acceptance includes interrupted work, uncertain commit, retry, duplicate event, two devices and no stock reservation.

### HMP-VS-02 — Customer Hamper end-to-end

- Customer planning context with only approved fields.
- Product/Gift Set composition and planned-versus-actual/budget-versus-actual semantics.
- One shared Hamper feature cache and one committed Picked List projection; Customer is an optional relationship within Context.
- Explicit commit and authoritative committed record.
- Picked-list integration and cross-device reconciliation.
- Acceptance includes customer privacy, employee/account isolation, offline recovery, price validity and revision safety.

### HMP-VS-03 — Ready-made kit catalog

- Blocked until the upstream provider/feed contract is available.
- Add the feed through the authorized source path; if Snapshot-based, coordinate publisher, manifest, Worker and client schema support.
- Maintain its own read-only feature cache and reconcile with Seasonal product identity.
- Present supplied kit list/detail truthfully.
- Do not include catalog entries in the picked list or enable copy-to-customer/display until that business action is confirmed.

### HMP-VS-04 — Committed Hamper management (re-scoped)

- Direct edit/revision of an existing Picked Hamper is Owner-confirmed Option B and its logical data contract is specified in PCR-01 §12.
- The employee edits a separate local Edit Working State; Picked List remains the read-only committed projection; only explicit Save creates a new authoritative revision.
- Runtime, business specification, ED and PCR-01 proceed together in dependency-ordered vertical slices; no docs-only prerequisite or mandatory prototype gate. Customer detach/delete is owner-confirmed; server-side permission, atomicity and recovery remain technical gates. Print/export and other adjacent operations remain separately gated.

## 4. Cross-cutting implementation requirements

Every slice must complete the full loop:

Business contract → ED journey/surface/visual/motion architecture → PCR-01 source/cache/Working State/commit/recovery architecture → producer/consumer/schema audit → implementation → domain/integration/browser tests → exact-head CI → DEV runtime/device evidence → debt disposition → documentation/handoff.

No known defect is moved to a vague final polish phase. Fix broken invariants, duplicated authority, dead paths, accessibility/runtime defects and incomplete acceptance inside the affected slice. Deferred work needs an owner, reason, measurable exit criteria and explicit downstream impact.

## 5. HMP-RD-06 — Integrated acceptance and final ED audit

After all required slices are complete:
- Re-audit every Page, View, Overlay, card, row, input, icon, text role, surface, state and transition.
- Verify end-to-end Display and Customer journeys and Ready-made when its source is available.
- Verify local LKG, transient Working State recovery, cache invalidation and atomic commit.
- Verify new-device bootstrap, Realtime replay/cursor-gap recovery, offline/reconnect and two-device behavior.
- Verify account switch, employee isolation, customer PII, concurrent updates and uncertain commit.
- Verify Desktop/Mobile, physical iOS Safari/Android Chrome, keyboard, screen reader and Reduced Motion.
- Review runtime performance, bundle impact, motion frame pacing and resource cleanup.
- Reconcile source, tests, IndexedDB, Supabase, Realtime and documentation.
- Production remains a separate authorization and rollout gate.

## 6. Status vocabulary

- **Documented:** architecture/contract exists; no implementation implied.
- **Implemented:** source exists on the stated commit.
- **CI verified:** exact-head CI passed for its actual checks.
- **DEV verified:** named DEV runtime/database behavior was exercised.
- **Device accepted:** actual physical-device acceptance was performed.
- **Complete:** all applicable business, ED, PCR-01, runtime, device and debt gates passed.

A merged PR or green CI alone never means the feature is complete.


## 7. HMP-RD-04 — current gate disposition (2026-12-17)

Historical gate snapshot from 2026-12-17; superseded by the current owner decisions in §13–14 and HMP-SPEC-05. Do not use its old Display/Customer split, archive/delete deferral, zero-stock Add gate, Customer-out-of-scope rule or branch/site prerequisite as current implementation requirements. Current Runtime work proceeds after this documentation PR merges, exact-head CI is green and merged `main` is re-audited. Remote persistence remains gated by verified server authorization, atomicity, idempotency, recovery and whole-RetailOS provider/capacity decisions.

PR #376 merged into DEV main at `ab843fd9c7a22b5ec5df8394ddda494179669ca6`. Post-merge CI run `49998458861` completed SUCCESS on merge commit `ab843fd9c7a22b5ec5df8394ddda494179669ca6`. A green CI verifies only the checks actually run and does not close owner/security dependencies or imply runtime implementation.

### RD-04 handoff into RD-05

Each vertical slice must add a view-level implementation specification before code. The specification must cover Page/View/Overlay choice, navigation and return context, responsive layout, surface/material, visual hierarchy, exact data/interaction states, per-element motion choreography, technology choices, accessibility and testable acceptance. The ED record is allowed to evolve through prototype evidence; the gate protects business/data truth, not one fixed visual solution.

No implementation branch may silently convert a blocked item into an assumed rule. A deferred item needs its own owner, reason, measurable exit condition and downstream impact.


## 8. HMP-VS-00 specification handoff — 2026-12-17

- Canonical spec: [HMP-VS-00 — Hamper Kit Workspace](./view-specs/VS-00-HAMPER-KIT-WORKSPACE.md).
- The workspace is a feature-local View inside the existing Seasonal Tết Page; global Journey/Shell ownership remains unchanged.
- Owner-directed Tết Hamper Atelier uses RetailOS inherited typography/Seasonal Tết colors with feature-local art layers. The live card expands continuously and remains the workspace background; content reveals above it with independent choreography. Mobile uses compact horizontal peer cards with centered VFX-like elevation. The existing Shell dock contracts in place; no second dock is created.
- Capability cards remain non-interactive until their real destination workflows exist. Ready-made remains source-not-integrated; Display/Customer remain not implemented.
- Picked List current state is not-integrated, not verified-empty. It may show committed Display/Customer projections only; no Working State or ready-made catalog rows.
- VS-00 runtime source is being implemented in PR #377. This does not authorize capability workflows, feature caches, database, RPC, RLS, Realtime, Worker or Production changes. Those remain owned by their own VS/RD gates.


## 7. HMP-VS-00 closure and next delivery step — 2026-12-17

HMP-VS-00 is **closed for its defined landing/workspace scope**. See the closure record in [Implementation Status](./IMPLEMENTATION_STATUS.md) and the canonical [VS-00 specification](./view-specs/VS-00-HAMPER-KIT-WORKSPACE.md).

- Merged implementation sequence: PR #377 (workspace), PR #378 (exit/focus/tactile refinement), PR #379 (clipping, Desktop centering/clarity, Mobile opening stability).
- Final merge commit: `efc4058eccb909e7d14da81422db65f526c292b7`; post-merge CI #4201 / run `50023878977` SUCCESS.
- Owner visual acceptance: confirmed. No new Journey/Shell owner, business workflow, Hamper cache, DB schema/RPC/RLS, Realtime or Production work was part of this slice.
- Physical iOS/Android, Tablet, screen-reader and full WCAG checks remain explicitly unclaimed and carry into RD-06/platform acceptance.

### Historical sequence: unified Hamper Runtime on verified merged main (superseded by integrated PR #438)

1. Audit the current Seasonal normalized product projection, exact row identity, provenance, freshness/LKG and existing Shared Cache consumer lifecycle. Do not add a second product-data source.
2. Reconcile the audit against [RD-04](./HMP-RD-04-ARCHITECTURE-GATE.md) and [PCR-01 Data Architecture](./PCR01_DATA_ARCHITECTURE.md); record any changed source contract as a gate change, not an assumption.
3. Define the Display journey, product discovery/detail, selection/removal and transient local Working State through ED + a new VS-01A specification.
4. Keep this first slice non-monetary: no price totals, price-dependent validation, commit, stock reservation or POS integration until the applied-price/promotion/rounding contract is verified.
5. Run exact-head CI and DEV runtime acceptance before advancing to a commit-capable Display slice.

Customer association is part of the current unified workflow and is entered at Review. Customer persistence/matching and remote writes require source/privacy/authorization/provider audit. Ready-made remains deferred to VS-03 until its upstream feed is available.


## 9. Owner-directed roadmap correction — 2026-12-18

This section supersedes conflicting older sequencing and blockers above. See [Owner Decisions & Next Plan](./OWNER_DECISIONS_AND_NEXT_PLAN.md) for the detailed plan.

1. Documentation reconciliation across business, data, ED and roadmap contracts.
2. VS-01 Display: discover workflow, then design/prototype each View, flow and state independently through ED + PCR-01. No runtime UI until prototype and specifications are accepted.
3. VS-01 technical prerequisites: implement only justified source-derived projection/background capabilities and price-parser fixtures ahead of UI. Seasonal remains the source; Hamper owns interpretation of GIÁ BÁN HIỂN THỊ. Reconcile every relevant field on snapshot updates, incrementally for 7k→30k rows.
4. Customer association is resolved at final Review inside the same Hamper workflow; no separate Customer workflow, cache or commit path.
5. Shared committed lifecycle: one authoritative database contract and one Realtime invalidation mechanism for both capabilities; revision edits, Customer detach/delete, final-state event coalescing, cursor/snapshot recovery and offline reconciliation.
6. Ready-made remains deferred and is not a VS-01/VS-02 dependency.

Old immutable-record, non-monetary-only VS-01, ETL price-audit and unknown-retention statements are no longer current decisions.

## VS-01A discovery status — 2026-12-18

The former shorthand “non-monetary discovery/composition” is superseded. Display discovery now includes applied price, promotion presentation, stock-zero/physical collection resolution, source refresh while composing, explicit commit-as-collection and edit revision behavior. The canonical owner-reviewed requirements are in [VS-01A Display Discovery](./view-specs/VS-01A-DISPLAY-DISCOVERY.md).

| Deliverable | Current state | Next gate |
|---|---|---|
| Business purpose, actor/job and operational outcome | Consolidated | Owner acceptance |
| Entry/continuity, manual search, scanner, detail, add and composition intent | Consolidated | VS-01B alternatives |
| Applied price, total, special promotion and price-change behavior | Business rules consolidated | VS-01E parser fixtures/edge cases |
| Stock-zero and collection confirmation, including edit rule | Owner-confirmed and documented | VS-01B/01C state/UI exploration |
| ED journey, opportunities and problem statements | Documented in VS-01A | Owner acceptance |
| Exact View architecture, motion choreography and interactive prototype | Not started | VS-01B → VS-01D |
| Detailed data/state/test contracts | Partially specified | VS-01E |
| Runtime implementation | Active — integrated PR #438 | Runtime, business specification, ED and PCR-01 proceed together in dependency-ordered vertical slices; remote persistence remains gated by R4 exit and R5 approval |

Historical status; VS-01A was subsequently accepted. Current delivery follows the unified Hamper Runtime sequence in HMP-SPEC-05/06 after exact-head CI, documentation merge and merged-main re-audit.

## VS-01B progress — Product Discovery exploration

- VS-01A was accepted and merged in PR #382.
- Initial VS-01B exploration is documented in [VS-01B-01 Product Discovery & Selection](./view-specs/VS-01B-01-PRODUCT-DISCOVERY-EXPLORATION.md).
- The exploration compares three materially different discovery models and audits the existing scanner engine versus Home-specific presentation.
- Preliminary recommendation: prototype Search-led Catalog first, compare against a Persistent Workbench Desktop variant, and design scanner as a Seasonal-owned presentation over the existing scanner engine.
- Owner direction is pending. The next artifact is a focused interaction prototype for Search Results → Bottom Sheet → Add, followed by scan convergence.
- This was the scope of the historical exploration PR, not the current Runtime authorization. Current Runtime starts only after the documentation merge and merged-main audit.


## VS-01B direction update — Hybrid Experience

Superseded historical exploration direction: the current business model is one Hamper tự chọn workflow inside the Hamper Kit. Do not create Seasonal-origin and Self-selected as separate business entry contexts, workspaces, caches or commit paths. Preserve the existing Seasonal entry continuity and evolve the current workspace using the unified ED/PCR-01 contract. Search-led and Workbench remain responsive design patterns, not separate workflows or fixed Mobile/Desktop assignments.



## VS-01B scope correction — existing Hamper Kit is the baseline

The Hamper Kit workspace UI and Seasonal → Hamper Kit opening transition are already implemented. VS-01B must not redesign or rebuild either.

The remaining experience slice is the path from the existing Hamper Kit UI through the card representing an existing Self-selected Hamper, into that exact Hamper's own art-directed interior workspace, and back to the correct card/context. The card-to-workspace transition, identity/state preservation, distinct Self-selected background/layout and responsive interior composition are the design targets. Do not create a new launcher, duplicate Seasonal entry flow or treat opening as creating/resuming a Hamper. ED and PCR-01 jointly govern the experience and data/state truth. See [VS-01B-01 §15](./view-specs/VS-01B-01-PRODUCT-DISCOVERY-EXPLORATION.md).


## VS-01A closure status correction

The owner subsequently confirmed VS-01A closed after PR #382 merged. The earlier pending-owner-review status is superseded. VS-01A business/experience requirements are accepted; VS-01B continues with Design Exploration from the existing Display capability Spotlight. This is not runtime authorization. See [VS-01B-01 §17](./view-specs/VS-01B-01-PRODUCT-DISCOVERY-EXPLORATION.md).


## 10. VS-01B-02 runtime authorization and current review gates — 2026-12-18

This supersedes earlier VS-01B statements that runtime UI is categorically unauthorized pending prototype acceptance. The owner explicitly directed the existing Display runtime implementation to proceed; PR #390 is the current implementation and comparison baseline.

The remaining review is not a return to the prototype-only stage. It is a focused reconciliation of actual runtime against the latest owner requirements:
1. Complete ED motion/feedback audit across macro transitions, each View/overlay, reveal sequence, micro-interaction, physical response, semantic icon/color state and Reduced Motion.
2. Fix and verify the Mobile Dock ↔ Product Detail opposing-surface behavior and ensure Dock interaction cannot return to product selection while Detail is open.
3. Verify GIÁ BÁN HIỂN THỊ / GIÁ BÁN interpretation against actual Seasonal snapshot examples and retain special-program semantics.
4. Verify Search and Detail stock labels (Còn hàng + quantity / Hết hàng / unknown).
5. Owner review on physical iOS Safari and Android Chrome before visual/interaction acceptance.

Canonical comparison: [VS-01B-02 §17](./view-specs/VS-01B-02-DISPLAY-WORKSPACE.md) and [Implementation Status §24](./IMPLEMENTATION_STATUS.md). CI green is not physical-device or owner acceptance. Merge and Production remain separate authorization gates.


## VS-01B-02 — ED-04 Product Detail acceptance update — 2026-12-19

PR #396 implements the next Detail presentation slice:
- content-sized, bottom-anchored Mobile Detail geometry;
- progressive disclosure with reduced-motion-aware animation and reset on product change;
- contextual Add-control feedback for unavailable/ambiguous/unknown/out-of-stock states;
- obsolete warning-panel styling and stale selector cleanup.

Exact-head CI #4501 passed on `6e5cd84ec59f0fa1c9ea4bf2e60adabdd15501d5`. This is automated Chromium evidence only. Physical iOS Safari/Android Chrome, assistive technology, complete keyboard/focus and owner visual acceptance remain open. Merge to DEV does not mean VS-01B-02 is complete or authorize Production.


## 11. Unified Hamper workflow roadmap — owner decision 2026-12-24

**Binding correction:** The former HMP-VS-01 Display and HMP-VS-02 Customer end-to-end tracks are superseded as separate workflows. They must not be implemented as two capability branches. The merged PR #425 foundation is the current technical baseline; the next work is specification, not runtime implementation.

| Stage | Goal | Status at 2026-12-24 | Exit gate |
|---|---|---|---|
| HMP-SPEC-01 — Unified business workflow | One workflow, optional customer identity, one/many Hampers, calculations, resume and display-to-customer conversion | **In progress — 7 owner decisions confirmed; 2 remain open pending data audits** | Audit existing Customer data and actual operational quantities/amounts; cross-check inherited rules and obtain owner acceptance of §12 contract |
| HMP-SPEC-02 — ED / View architecture | Define Review, optional customer information, Hamper configuration, context summary, confirmation and Picked List presentation | **Not started** | Per-View ED contracts and accepted interactive prototype |
| HMP-SPEC-03 — PCR-01 data/cache architecture | Define Working Context, Customer reference, Hamper/Line, committed cache, revisions, events and offline recovery | **Not started** | Approved logical model, cache/reconciliation/event/conflict contracts |
| HMP-SPEC-04 — Commit/security contract | One atomic, idempotent Save/Commit with authorization, PII and concurrency policy | **Not started — gated** | Approved payload, trusted scope, permissions, RLS/RPC/API, retry and conflict contract |
| HMP-SPEC-05 — Integrated implementation plan | Dependency-ordered slices, tests, CI/device acceptance and rollback | **Not started** | Owner-approved implementation plan |
| Runtime implementation | Implement accepted slices only | **Blocked pending HMP-SPEC-01…05 approval** | Separate explicit implementation authorization |

### Superseded roadmap interpretation

- Do not create a separate Customer workflow/projection/Working State merely because older roadmap sections name HMP-VS-02.
- Do not create a separate Display workflow/model merely because the runtime retains `Display*` internal identifiers.
- Keep Hamper Kit có sẵn deferred until its upstream feed contract is available; it is not part of this unified custom-pick workflow.
- Existing PR #425 implementation remains the local-first foundation; it does not implement business Commit, Picked List persistence or Realtime.


### HMP-SPEC-01 owner decision update — 2026-12-25

Historical decision block from the earlier Display-to-Customer conversion model. It is superseded by the unified optional-Customer Context workflow: there is no Display-to-Customer conversion. Customer is selected at final Review, and Customer deletion follows the current cascade rule in HMP-SPEC-06. Do not implement the older conversion sequence or its separate Customer workflow.

## HMP-SPEC-01 decision update — committed Hamper editing (2026-12-25)

Owner confirmed direct editing (Option B) for a Hamper already in Picked Hamper List, with a strict local-cache boundary: edit locally; update the authoritative committed record only on explicit Save.

The target flow is: open latest committed revision → edit local working copy → receive change notification if another employee commits → fetch latest affected Context → reconcile local intent with latest committed data → employee resolves true conflicts → final expected-revision check → explicit Save. Realtime is notification/invalidation only. Non-conflicting changes may be reconciled automatically; overlapping or structurally incompatible changes require employee review. Totals are recalculated from the reconciled composition.

HMP-SPEC-03/04 define field/line merge scopes, revision enforcement, final-state event coalescing, offline recovery, cache representation, authorization and uncertain-save handling. Runtime, business specification, ED and PCR-01 proceed together in dependency-ordered vertical slices; remote persistence remains gated by R4 contracts and explicit R5 authorization.

## HMP-SPEC-03/04 continuation — committed edit safety contract (2026-12-25)

The owner-confirmed Option B edit path changes the earlier immutable-first-release assumption. The next specification work is split by authority:

### HMP-SPEC-03 — PCR-01 data/cache and reconciliation
- Separate authoritative committed Context, read-only Picked List replica and local Edit Working State.
- Define base/local/remote three-way reconciliation, stable IDs, scalar/line/structural conflict rules and derived-total recomputation.
- Define monotonic Context revision, scoped cache update, durable change position, duplicate/out-of-order handling, cursor-gap repair, startup/foreground/reconnect recovery and tombstone safety.
- Define local offline editing versus online-only authoritative Save, multi-tab stale-editor behavior and account-switch isolation.

### HMP-SPEC-04 — Commit/security
- Define atomic expected-revision enforcement, idempotency bound to frozen payload, parent/child all-or-nothing commit and authoritative read-back.
- Define minimal post-commit event publication after transaction success with durable recovery (outbox or equivalent), trusted site/employee scope and PII authorization.
- Define Customer aggregate deletion, audit/retention/tombstone, stale-editor rejection and uncertain Save outcome recovery.
- Do not pick physical SQL/IndexedDB/RPC/event object names until the existing AUTH and deployed DEV data contracts have been audited.

### HMP-SPEC-05 — integrated plan
After HMP-SPEC-03/04 and owner/business/privacy blockers are closed, produce dependency-ordered implementation slices with files/systems affected, test fixtures, concurrency/failure tests, CI/device gates, rollback and explicit exclusions. Runtime/backend work remains unauthorized until owner approval of the complete specification and plan.


## 12. HMP-SPEC-05 — integrated implementation plan (owner correction 2026-12-25)

**Historical scope note — superseded 2026-12-30:** Customer is now an optional association in the unified Context workflow, not a required input or separate workflow. No-Customer Contexts remain valid. No branch/site partitioning is required.

### 12.1 SPEC status and dependency correction

| Specification | Current target | Exit condition |
|---|---|---|
| SPEC-01 Business | One-store Hamper Context; multiple configurations; per-Hamper count; aggregate stock feasibility; price/quantity math | Business contract and source/edge-case audit accepted |
| SPEC-02 ED/UI | Discovery → composition → Review → quantity validation → explicit confirmation → Picked List; Desktop/Mobile behavior | Each View/state contract and interactive prototype accepted |
| SPEC-03 PCR-01 | Source identity, cache, Working State, committed replica, edit reconciliation, stock snapshot provenance and demand calculation | Logical data/cache contract and failure/recovery matrix accepted |
| SPEC-04 Commit/security | Authenticated employee, single-store authorization, atomic revision/idempotency/save, no branch scope | Trusted employee/role contract and commit security/failure contract accepted |
| SPEC-05 Integrated plan | Dependency-ordered implementation slices, tests, CI/device acceptance, rollback and evidence | Owner approval of complete plan |
| Runtime | Implement approved slices only | Separate explicit implementation authorization |

Customer-data audit, Customer PII, Customer deletion and Customer-specific UI/cache are removed from current dependencies. Branch/site authorization and branch selectors are removed from current scope. Employee authentication/operation authorization remain.

### 12.2 Implementation sequence

1. **S0 — Contract and source audit:** verify current DEV Seasonal product projection, stock field semantics, snapshot freshness/LKG, stable product identity, current employee auth/role source and existing UI entry points. Do not invent stock freshness thresholds or trusted role claims.
2. **S1 — Pure calculation/domain layer:** implement and unit-test per-Hamper totals, extended totals, Context totals, aggregate demand by stable product identity, shortage calculation, unknown/stale stock handling and no-double-multiplication invariants. No UI or persistence change in this slice.
3. **S2 — Review UX:** add per-configuration Hamper count, total demand, availability status and line-level shortage explanation. Desktop/Mobile may differ in layout, not business result. Keep local state/cache behavior; no backend write.
4. **S3 — Confirmation gate:** re-evaluate against the latest available valid snapshot immediately before explicit confirmation. Require explicit acknowledgement for insufficient/unknown stock; block only invalid identity/composition and other hard data-integrity failures. Preserve employee composition. No reserve/decrement.
5. **S4 — Local persistence and recovery:** align Working State and source snapshot provenance; verify refresh, interrupted work, cache failure and stale source handling. Avoid schema changes until current IndexedDB is audited and the design is approved.
6. **S5 — Authoritative committed lifecycle:** only after SPEC-03/04 approval, implement atomic idempotent create/update, expected revision, authoritative read-back, Picked List projection and minimal invalidation event.
7. **S6 — Edit/concurrency:** implement local Edit Working State, three-way reconciliation, stale revision rejection, uncertain Save recovery and multi-employee acceptance.
8. **S7 — Integrated acceptance:** run exact-head CI, Playwright/domain/integration tests, Desktop/Mobile visual review, physical iOS Safari/Android Chrome, offline/reconnect, two-employee concurrency and owner acceptance. Production is a separate authorization gate.

### 12.3 Minimum domain test matrix

- One Hamper A×1/B×2/C×3; count=1 and count=4.
- B stock=3 with B×2 per Hamper and count=4 → required 8, shortage 5; explicit acknowledgement required, confirmation remains possible.
- Exact stock boundary (required equals available) passes; one unit below fails.
- Multiple configurations use same product identity: aggregate before comparing stock.
- Same display name but different stable source identities do not merge.
- Duplicate lines with same stable product identity aggregate once for demand; monetary line semantics remain deterministic.
- Count decrement/increment, line quantity change, remove/replace and stock snapshot refresh recalculate without stale values.
- Null, negative, malformed, stale or missing stock never silently passes as available.
- Source refresh between Review and final confirmation invalidates the previous result.
- Existing committed collected lines are not re-collected on edit; newly added/changed lines follow the collection and stock gate.
- Unresolved price prevents a valid complete monetary total under the existing approved price contract. Stock shortage/unknown/stale requires explicit acknowledgement but does not block confirmation after acknowledgement; invalid identity/composition remains a blocker.
- No stock reservation/decrement/POS side effect occurs.
- Concurrent local edits and stale expected revision preserve local work and reject stale commit.

### 12.4 UI/UX acceptance

- Employee can identify per-Hamper composition, Hamper count, aggregate demand and shortage without mental multiplication.
- Insufficient/unknown stock is persistent, actionable and requires explicit acknowledgement; after acknowledgement the Hamper may be confirmed, with no claim of reservation or replenishment.
- Adjusting count updates demand, extended monetary total and availability in place.
- Mobile shows required/available/shortage together without clipping; primary action remains reachable.
- Desktop presents dense operational detail without duplicating totals or mixing monetary and inventory quantities.
- Keyboard, screen reader, Reduced Motion, focus restoration and touch targets are included in acceptance.
- No test is considered device acceptance unless exercised on the physical target device.

### 12.5 Rollback and release controls

- Each implementation slice is isolated behind its approved feature boundary; no speculative migration or destructive cleanup.
- Pure calculation changes can be reverted independently from UI changes.
- Local schema migration, if later approved, must be versioned, idempotent, preserve recoverable Working State and have a tested rollback/recovery path.
- Remote commit changes require backward-compatible payload/version handling, idempotency and server-side revision enforcement; do not roll back by deleting committed business data.
- Do not deploy or modify Production. Do not merge the specification PR or start runtime work until the complete plan and specification receive explicit owner approval.


> **Owner correction — stock exception policy:** Stock shortage is not a hard confirmation gate. SPEC-05 must persist the acknowledged shortage against the committed revision and expose it in Picked Hamper List across devices. Unknown stock requires an explicit acknowledgement and must never be represented as available. Ambiguous product identity/invalid composition remains a hard blocker. Acknowledgement is not a purchase order or stock reservation.

## 13. Current specification and delivery status — 2026-12-25

**Current scope:** one internal store, one custom Hamper workflow, no Customer capability and no branch/site partition. The existing Display workspace is the runtime foundation. Ready-made remains deferred pending its upstream feed.

| Workstream | Status | Next gate |
|---|---|---|
| SPEC-01 business | Core current-release scope, Context/Hamper quantity and stock acknowledgement rules owner-confirmed | Resolve remaining business details only where genuinely unspecified, including Archive aggregate target |
| SPEC-02 ED/View | Existing workspace and View specifications provide the presentation foundation | Complete integrated Review/confirmation/Picked List states and acceptance |
| SPEC-03 PCR-01 | Single custom Hamper cache, employee Working State, committed Context replica and reconciliation contract documented | Finish source/cache compatibility and implementation-level failure matrix |
| SPEC-04 security/commit | Context-level Save, permissions, idempotency, revision and multi-employee behavior documented | Verify DEV AUTH, server-side permission enforcement, atomic write/read-back and event recovery |
| SPEC-05 plan | Drafted on PR #426 | Owner review/approval after all specification and source audits |
| Runtime/backend | Not started; next step owner-approved after this documentation PR merges and merged-main audit passes | Remote persistence/schema/provider and Production remain separately gated |

**Known current behavior gap:** runtime Add still blocks zero/negative stock, while the approved target allows planned-demand selection and moves acknowledgement to Review. Verify on merged `main`; implement as part of the approved DEV Runtime sequence after the source/migration/test audit.

**Current authorization:** after exact-head CI passes and this documentation PR merges, re-audit merged DEV `main`, source, active migrations and tests, then begin DEV Runtime on that verified `main`. Remote persistence/schema/provider/Worker changes remain gated by source-backed security, atomicity, recovery and whole-RetailOS capacity decisions. Production remains excluded.


## Owner correction — unified Customer-first Hamper Context with optional Customer identity (2026-12-25)

This decision supersedes every conflicting 2026-12-25 statement that Customer is excluded, deferred, future-only, or not part of the current Hamper workflow. It also supersedes any interpretation that Display and Customer are two separate creation workflows.

**Binding business interpretation**

1. There is one Hamper workflow and one Context aggregate. Customer is the primary/generalized business model, but Customer identification is optional at Review; it is not a separate workflow selector or a prerequisite for composing a Hamper.
2. The employee always composes Hamper(s) in the same workspace. At Review, the system derives the presentation and association from the Customer information actually supplied/selected:
   - **No Customer identified:** Customer fields remain empty/null. The Context is a valid no-Customer/display-style Hamper record. The normal case is one Hamper configuration; do not create a fake Customer or require Customer data.
   - **Customer identified:** associate the Context with that Customer. The Customer Context can contain multiple Hamper configurations, because one Customer may pick multiple baskets. Present and manage the result in the Customer context.
3. The two cases are one data model, not two capabilities, caches, workflows, commit paths or Picked List systems. Use one Context → zero-or-one Customer association → one-or-more Hamper configurations → Product Lines. Customer association is nullable; the Context and Hamper identity remain valid without it.
4. The generalized model must support the more expressive Customer case (one Customer Context with multiple Hampers) without making the common no-Customer/display case cumbersome. A no-Customer Context normally contains one Hamper, but this is a UI/business default, not a schema cardinality restriction.
5. Review must not ask the employee to choose “Display” versus “Customer”. It determines the case from the resolved Customer state. If all Customer-identifying fields are empty and no existing Customer is selected, treat it as no Customer. If Customer details are partially entered or ambiguous, do not silently create/match a Customer or misclassify the data; show a clear completion/resolve path and preserve the composition.
6. Do not invent mandatory Customer fields. If prior Customer-associated records exist in the committed Picked List, audit those records and the previously selected phone-primary matching rule before defining normalization/duplicate resolution. Do not assume an external Customer master/feed: new Customer details originate from employee-entered consultation information at final Review. Define privacy, visibility, retention and persistence only for fields actually collected. An empty Customer is not a Customer record.
7. Both cases use the same explicit Context Save, revision, local Working State/Edit Working State, shared Picked Hamper List, concurrency, detach/delete and authoritative read-back contracts. Customer association and its authorized fields are included in the same atomic Context aggregate when present.
8. No Customer-specific second cache is required. Keep one Hamper feature cache boundary and the shared committed Picked List replica. Customer association and Customer presentation are projections/relationships within the unified model, not a separate writable cache or workflow.
9. Ready-made Kit remains separate and deferred. Single internal store remains the current deployment scope. Existing stock acknowledgement, price interpretation and employee/Owner permissions remain unchanged.

**Required specification reconciliation**

- Reopen Customer as an in-scope optional association and Review branch, not a deferred feature.
- Define privacy and security only for Customer PII voluntarily collected/persisted. No Customer field is required for Hamper composition or Save.
- Define how the Picked List presents no-Customer single-Hamper Contexts versus Customer-associated multi-Hamper Contexts without splitting the underlying aggregate.
- Reconcile Customer matching/selection, Context creation/continuation and the existing phone-primary decision against actual DEV data before finalizing field requirements.
- Update ED, PCR-01, RD-04 and SPEC-05 consistently. Do not initialize runtime or change schemas until the complete corrected specification and plan are approved.

This is a binding correction to the business model, not implementation authorization.


## Context lifecycle and runtime alignment — next specification gate

[HMP-SPEC-06](./HMP-SPEC-06-CONTEXT-LIFECYCLE-AND-RUNTIME-ALIGNMENT.md) defines the Local Working Context versus Committed Context boundary, Customer-preserving Review routing, confirmed supplement eligibility, atomic append/revision semantics and final-state synchronization and the source-backed runtime gap assessment. Owner-confirmed business behavior is now recorded in SPEC-06. The documentation PR must be merged after exact-head CI passes, then merged main must be re-audited before DEV Runtime implementation. Remote persistence still requires the technical authorization/provider gates in SPEC-06.


## Roadmap decision closure — supplement semantics confirmed (2026-12-25)

**Decision status: CONFIRMED by the owner.** When an employee explicitly chooses to supplement an eligible existing Context, the incoming composition is appended as one or more new Hamper configurations within that Context.

Binding invariants:
1. Every existing committed Hamper configuration and its Product Lines remain unchanged by the supplement operation.
2. The incoming composition becomes a distinct new configuration (or distinct configurations where the working composition explicitly contains more than one), with its own stable identity, physical Hamper count and Product Lines.
3. Do not merge incoming Product Lines into an existing configuration, overwrite an existing configuration, or reinterpret a supplement as an edit.
4. The operation is an explicit Save against the whole Context aggregate, with authoritative eligibility and Customer checks, expected-revision/CAS, atomic persistence, idempotency and verified read-back.
5. A stale revision, changed lifecycle state, failed eligibility read or unknown Save outcome preserves the exact local composition and requires reconciliation; never redirect or retry as a second logical append.
6. Editing an existing committed configuration remains a separate Option B local Edit Working State + explicit Save flow. Any three-way merge used to reconcile concurrent edits is not supplement semantics and must not be reused to merge a new composition into an existing configuration.

This decision resolves the supplement semantics gate in HMP-SPEC-06. It does not approve implementation, schema, provider, authorization, archive-target or deployment choices. Those remain governed by the full specification and owner approval gate.


## Runtime roadmap correction — owner-confirmed behavior (2026-12-25)

The previous Archive/Restore proposal is superseded by explicit Gỡ/Xóa semantics. The Picked List hierarchy, micro-edit batching, immediate top-level operations, latest-state conflict reconciliation and final-state synchronization are binding requirements.

Next execution sequence:
1. Finish cross-document alignment of Business Model, Review contract, PCR-01, ED, RD-04, SPEC-05, SPEC-06, Owner Decisions, DATA_MAP and status.
2. Run CI on the exact updated PR head; merge only when required checks are green.
3. Re-audit the exact merged main source and active migrations before Runtime work.
4. Implement domain/state and local recovery contracts first, preserving current workspace foundations where valid.
5. Implement authoritative transaction/security and provider allocation only after the whole-RetailOS Cloudflare/Supabase capacity and ownership review.
6. Implement Picked List projection, final-state invalidation, scoped reconciliation, cursor recovery and concurrent edit resolution.
7. Validate with automated failure/concurrency/offline tests and physical iOS/Android acceptance.

Each Runtime slice must be planned and reviewed jointly through business rules, PCR-01 data/cache behavior and ED experience/state behavior. Runtime must not be built as isolated UI followed by data retrofit. Production and paid-tier dependencies remain excluded.


## 2026-12-26 — Post-merge main audit and operational slice pointer

- DEV main after PR #428: `385c0abb7311d5b71f1c0f819bfee444796463bf`; exact post-merge CI #4960 passed.
- The verified KEEP / UPGRADE / REPLACE / ADD / DEFER inventory and cost constraints are recorded in `HMP-RUNTIME-IMPLEMENTATION-PLAN.md` §9.
- R1 connects snapshot-bound stock assessment to the existing local Review, with per-product shortage/identified-unknown acknowledgement and evidence-key invalidation. Acknowledgement remains ephemeral; Commit remains disabled.
- R2 is Context/Gift Set Working State and safe IndexedDB migration; replace flat-only ownership in one loss-safe migration, not by adding a parallel store/editor beside the old Basket.
- Runtime slices proceed directly from owner-confirmed specifications; no prototype approval gate. ED and PCR-01 are updated alongside each source slice.
- Provider and remote commit work remains gated by a single authoritative writer proof, whole-RetailOS Free-tier comparison, authorization, CAS/idempotency, backup/restore and unknown-outcome recovery. Production remains separately gated.


## R4 — Frontend-first / free-first provider contract (2026-12-30)

**Provider allocation:** Supabase Postgres owns committed Customer/Context aggregates; Supabase Auth and private Realtime Broadcast provide identity/invalidation; existing Cloudflare Auth Worker and Data Worker/R2 retain profile and snapshot delivery. The PWA owns all safe local calculations, Working State and conflict UI. See [HMP-R4-FREE-FIRST-ARCHITECTURE.md](./HMP-R4-FREE-FIRST-ARCHITECTURE.md).

R4A allocation is closed. R4B Customer/PII contract, R4C transaction proof, R4D Broadcast/recovery proof and R4E backup/Free-tier portfolio proof remain. R5 begins schema/RPC/authoritative Save only after R4 exit. No paid upgrade or Production deployment is assumed.
