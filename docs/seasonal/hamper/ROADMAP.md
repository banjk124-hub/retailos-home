# Hamper Kit — Rebuild Roadmap

**Authority:** Hamper domain delivery sequence. Whole-app sequencing remains in [RetailOS Roadmap](../../ai-context/ROADMAP.md).  
**Baseline:** DEV main `ab843fd9c7a22b5ec5df8394ddda494179669ca6` (PR #376 merge); post-merge CI run `49998458861` completed SUCCESS.  
**Rule:** No slice begins until its own RD-04 business, source and security prerequisites are closed. A blocked capability does not block an independent safe slice. Every vertical slice starts with ED + PCR-01 and source/consumer audit.

## 1. Rebuild baseline

| Phase | Status | Evidence / interpretation |
|---|---|---|
| HMP-RD-00 — Clean-slate reset and entry shell | Complete for stated scope | PR #371 retired legacy source/schema in DEV; PR #372 reconciled handoff; PR #375 restored only the static Hamper Kit entry Spotlight and merged. No inner workflow exists. |
| HMP-RD-01 — Business model reframe | Capability model closed; selected inherited details remain open | Three peer capabilities and picked-list output are owner-confirmed. Customer fields, Gift Set controls and other inherited details remain explicitly subject to owner validation in RD-04. |
| HMP-RD-02 — ED Experience Architecture | Documented proposal | [Feature Experience Record](../../experience-design/features/hamper-kit/FEATURE-EXPERIENCE.md). Business structure is confirmed; visual direction, exact composition and runtime choreography require prototype/acceptance. |
| HMP-RD-03 — PCR-01 Data Architecture | Documented proposal | [Data Architecture](./PCR01_DATA_ARCHITECTURE.md). No Hamper cache, schema, RPC or sync implementation is claimed. |
| HMP-RD-04 — Integrated architecture gate | Architecture closed with explicit slice-specific blockers | See [gate decision record](./HMP-RD-04-ARCHITECTURE-GATE.md). VS-00 and safe non-monetary Display discovery may proceed; price-dependent commit, Customer PII persistence and Supabase writes remain blocked. |
| HMP-RD-05 — Foundation and vertical-slice delivery | Active — VS-00 runtime implementation underway | [HMP-VS-00](./view-specs/VS-00-HAMPER-KIT-WORKSPACE.md) records the continuous same-card workspace background, independent reveals, compact existing Shell dock and spacious Mobile center-focused carousel. Source is on PR #377; exact-head CI and integrated runtime acceptance remain. Price-dependent commit, Customer PII persistence and Supabase writes remain blocked by RD-04 dependencies. |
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
7. Confirm committed Hamper edit/revision/archive policy; defer those actions if not needed for first release.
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
- **Current status:** owner-directed decisions are reflected in React source on PR #377. The same live entry card becomes the workspace background, the actual Shell dock contracts in place, and capability/reveal composition is implemented. Exact-head CI and integrated runtime verification remain pending.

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
- Separate Customer feature cache and transient Working State.
- Explicit commit and authoritative committed record.
- Picked-list integration and cross-device reconciliation.
- Acceptance includes customer privacy, employee/account isolation, offline recovery, price validity and revision safety.

### HMP-VS-03 — Ready-made kit catalog

- Blocked until the upstream provider/feed contract is available.
- Add the feed through the authorized source path; if Snapshot-based, coordinate publisher, manifest, Worker and client schema support.
- Maintain its own read-only feature cache and reconcile with Seasonal product identity.
- Present supplied kit list/detail truthfully.
- Do not include catalog entries in the picked list or enable copy-to-customer/display until that business action is confirmed.

### HMP-VS-04 — Committed Hamper management (conditional)

- Detail, edit/revision, archive/restore, print/export or other adjacent operations only when confirmed by business discovery.
- Each action receives its own ED/PCR-01, authorization, revision, lifecycle and acceptance contract.
- Do not create a generic management surface that assumes every candidate capability is required.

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

The detailed decision authority is [HMP-RD-04 Architecture Gate](./HMP-RD-04-ARCHITECTURE-GATE.md). It supersedes the earlier generic checklist in §2 where a decision is now explicitly closed, deferred or blocked.

**Gate outcome: architecture shape closed; implementation authorization is slice-specific.**

- **Closed:** peer capability boundaries, picked-list inclusion, Seasonal source contract, four cache boundaries, row identity/ambiguity, informational-only stock, transient Working State as a non-business entity, idempotent atomic commit contract, first-release immutable committed records, no ready-made cross-use, and per-View technology selection.
- **Deferred:** ready-made upstream feed to VS-03; edit/archive/restore and correction lifecycle to a separately approved management scope.
- **Blocked:** price-dependent totals/commit pending a validated applied-price/promotion/rounding contract; Customer PII persistence and Customer schema pending field/privacy/retention approval; all Supabase writes pending trusted site scope and server-side feature authorization.
- **Can proceed:** VS-00 landing/navigation and truthful picked-list shell; Display catalog discovery and non-monetary composition exploration using exact Seasonal row identity. This does not authorize a priced or committed Hamper.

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
