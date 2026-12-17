# HAMPER — Product Completion Charter & Business Reassessment

**Status:** Owner-directed governing charter; reassessment baseline, not a claim that all requirements or implementation are complete.  
**Created:** 2026-12-17  
**Repository baseline:** PR #368 merged to DEV `main` at merge commit `f1bef8b054c58cbec80a30f19f9641bc68c7a95b`.  
**Scope:** Complete Hamper business capability, Experience Design (ED), PCR-01 data/processing architecture, UI implementation, local persistence, Supabase integration, testing, runtime/device acceptance and legacy retirement.  
**Production boundary:** This charter does not authorize Production migrations, data changes, deployment or rollout.  
**Authority:** This document supersedes prior Hamper roadmap sequencing and every prior interpretation that treats Working Draft as a separately created, user-managed business object. Existing domain rules not contradicted here remain in force until explicitly reassessed and owner-confirmed.

---

## 0. Why this charter exists

Hamper work has reached a point where individual slices and architecture phases have been implemented, but the product is not end-to-end complete. VS-01 and VS-02 are not the full product scope. Several documents and source paths also encode an incorrect Draft model. Continuing from those assumptions would expand the wrong domain model, preserve unnecessary UI and storage complexity, and potentially retain unnecessary IndexedDB/Supabase structures.

This charter provides a durable continuation contract. Any future chat, contributor or agent must read it before changing Hamper. Do not rely on chat history, old task numbering or a prior assistant summary when this document and current source can be checked.

The work is not “finish VS-01/02, then polish UI”. It is:
1. Re-establish the actual business lifecycle.
2. Reassess all required business capabilities, including those not yet represented by a VS.
3. Audit current source, data stores, migrations, RPCs, Realtime and all consumers against that lifecycle.
4. Complete the full end-to-end business journeys, with ED and PCR-01 participating from the beginning of each slice.
5. Continuously remove or replace incorrect/obsolete implementation and close technical debt inside each slice.
6. After all business journeys are end-to-end, perform a final whole-product ED and architecture audit across every view, component, surface and transition.

## 1. Canonical business correction — what “nháp” means

### 1.1 The incorrect model to retire

The previous model treated a Working Draft as a separately created Pick Collection representation with its own `draft_id`, Draft Library, create/resume/inspect/rename/delete lifecycle, multiple independent Draft aggregates and a later conversion/commit into a shared Collection.

That model is not the owner's intended business lifecycle. It must not be treated as an approved requirement merely because it appears in earlier contracts, source, tests, IndexedDB stores or migrations.

In particular, these are not automatically valid product requirements:
- A user explicitly creates a Draft object.
- Opening the feature or browsing the Catalog creates a Draft.
- Product inspection creates a Draft.
- A user-facing Draft Library manages multiple Draft entities.
- Draft has its own business identity, naming, rename, archive or independent lifecycle.
- A committed Hamper is a Draft converted into another entity.
- Draft autosave is a business operation or a cloud-synchronized object.

### 1.2 Owner-confirmed meaning

**Nháp is the temporary, uncommitted working data/cache generated while an employee is carrying out the process of preparing a Hamper, but exits without confirming the Hamper and publishing it through Realtime.**

It is not a separately created business object. It is a recoverable or disposable local working state/cache, depending on the approved retention and recovery policy.

The lifecycle is:

```text
Employee enters Hamper / begins a new Hamper task
  -> browses and searches the Catalog
  -> inspects product(s)
  -> selects product(s), quantities and set composition
  -> local transient working data/cache accumulates as the employee works
       -> employee exits without confirming the Hamper
            -> uncommitted working cache remains subject to local retention,
               recovery and explicit cleanup policy
       OR
       -> employee explicitly confirms / commits the Hamper
            -> authoritative committed Hamper is created or updated
            -> local device stores the committed Hamper projection/cache
            -> post-commit Realtime invalidation/change signal is emitted
            -> other devices reconcile and store the same committed Hamper
               as a real committed Hamper, not as a Draft
```

The key distinction is the business confirmation boundary:
- Before confirmation: local transient work, not a committed Hamper.
- After successful commit: a real Hamper, locally cached and shared to other devices through the committed-data synchronization flow.
- Realtime is not emitted for transient work, browsing, inspection or intermediate edits.
- A successful IndexedDB write alone does not mean the Hamper has been committed.
- A Realtime event alone is not authoritative data; receiving devices reconcile the committed record/revision from the authoritative source.

### 1.3 Important wording rule

Do not create a new technical object called “Draft” merely to preserve the old vocabulary. Use precise terms in implementation and UI:
- **Transient Working State / Uncommitted Working Cache**: local working data before confirmation.
- **Committed Hamper**: the actual business record after successful confirmation.
- **Replicated/Committed Cache**: per-device local projection of a committed Hamper.

The Vietnamese word “nháp” may remain as staff-facing explanatory copy only if it accurately describes an abandoned/uncommitted working session. It must not imply a user-created business entity or a Draft Library.

### 1.4 What remains to be decided by evidence, not assumption

The owner has confirmed that abandoned transient cache must have a place and be deletable. The following policy details still require business/runtime assessment before implementation:
- Whether an employee can explicitly resume an interrupted uncommitted session, or whether it is only an automatic recovery affordance.
- Whether multiple uncommitted sessions can coexist, and what user action would distinguish them without creating a Draft business entity.
- Retention/expiry and cleanup trigger (manual, on successful commit, age-based, logout/owner change, storage pressure, or a combination).
- Whether transient state is scoped to employee, device, browser profile, or a combination.
- What happens on account switch, shared-device handover, browser crash, tab close, app update, offline period and storage eviction.
- Whether a committed Hamper can be reopened for editing, and whether that operation edits the authoritative record directly or creates a local revision-bound edit session. This is not permission to call that edit session a Draft.
- How an uncertain commit outcome is reconciled before allowing retry, exit or cleanup.

Do not silently choose a policy. Discover current behavior and ask the owner only where a real business decision is still missing.

## 2. Existing domain vocabulary and business rules to preserve pending reassessment

The following previously owner-confirmed rules are not invalidated by the Draft correction. Preserve them unless a new business finding proves otherwise and the owner confirms the change.

### 2.1 Hamper / Pick Collection

The current domain contract defines the top-level committed business record as a Pick Collection, with the staff-facing shared list called **Picked Gift Baskets**. Reassess whether “Hamper” or “Pick Collection” is the clearest staff/business vocabulary, but do not casually rename database objects or user-facing terms without a migration and usability reason.

Existing Collection types:
- **Display Collection**: staff prepares products for display or hand-over; no customer identity is required.
- **Customer Collection**: tied to a customer engagement/order-planning context.

Existing confirmed exclusions:
- Not a stock reservation or stock issue.
- Not a sales order or POS transaction.
- Not a checkout bundle resolver.
- POS bundle-code generation and checkout integration are deferred.
- Product barcode scanning is for product lookup/selection, not bundle-code expansion.

### 2.2 Customer planning fields

The current contract requires Customer Collection fields:
- customer name;
- customer phone;
- planned set count (positive integer);
- budget per set (non-negative monetary amount in app currency).

Do not add address, email, delivery date, deposit, payment status or other customer fields without a separately confirmed business requirement.

Customer-entered planning values are not derived from actual Gift Set contents and must not be overwritten by calculated values.

### 2.3 Gift Set and Product Line

- A Gift Set is one distinct gift-set configuration within a Collection.
- Different compositions are separate Gift Sets.
- Repeated identical physical sets use one Gift Set with `set_quantity` greater than one.
- A Product Line is a selected catalog row within one Gift Set.
- `quantity_per_set` is the quantity of a product in one Gift Set.
- `set_quantity` is the number of identical physical Gift Sets represented by that configuration.
- `planned_set_count` is the customer's expected count for the whole Customer Collection.
- These quantities must never be conflated.

Existing calculation semantics:
- Per-set subtotal = sum(applied product price × quantity_per_set).
- Per-set net = apply only an owner-confirmed Gift Set adjustment policy.
- Group total = per-set net × set_quantity.
- Collection total = sum of Gift Set group totals.
- Actual set count = sum of set_quantity across Gift Sets.
- Planned and actual counts remain distinct; a difference is an operational signal, not automatically a validation failure.

### 2.4 Catalog and product identity

- Hamper consumes the existing RetailOS product/stock/price projection path (Data Platform → Seasonal Derived Cache → Hamper Feature Cache).
- Do not build a second parser or Supabase product lookup for Hamper.
- Catalog browse/search/filter/barcode lookup/Product Detail are read-only until an explicit product-add action.
- Preserve source catalog row identity. Do not merge separate source rows solely because GOLDCODE repeats or BARCODE changes.
- Product Detail pending quantity is intent, not a persisted Product Line.
- Product stock display is informational unless an owner-approved stock validation rule says otherwise. Hamper does not reserve or decrement stock.

### 2.5 Pricing

Maintain separate layers:
- applied product selling price and product-promotion provenance;
- Gift Set-level adjustment/discount, if the owner confirms the policy;
- Customer budget per set as planning expectation, not a price override.

Do not double-apply a product promotion already reflected in applied product price. Preserve source/release/effective-date provenance needed to explain committed totals. Refreshing catalog data must not silently erase employee selections or planning intent.

Still-open pricing decisions must remain explicitly open:
- supported Gift Set adjustment types;
- per-set versus whole-group application;
- stacking/exclusion;
- rounding/currency precision;
- price drift handling during an uncommitted session;
- policy when editing an already committed Hamper after catalog prices change;
- whether commit requires acknowledgement of material price changes.

### 2.6 Commit and shared state

A successful explicit confirmation/commit is the only point that creates or updates authoritative shared Hamper state.

Preserve as technical safeguards where applicable:
- atomic parent/child persistence;
- expected revision / concurrency checks;
- idempotency for retries;
- durable commit intent for uncertain outcomes;
- no partial parent/child graph;
- post-commit event/invalidation only after successful authoritative commit;
- receiver reconciliation by identity/revision against authoritative committed state;
- stale/duplicate revision rejection;
- archive/tombstone handling;
- no overwrite of unrelated local transient work.

The exact commit flow must be re-audited against the corrected lifecycle. Reuse valid infrastructure; do not preserve a Draft conversion architecture simply because it already exists.

## 3. Full product business inventory — not limited to VS-01/VS-02

This is the discovery and delivery inventory. It intentionally distinguishes **confirmed scope**, **known implementation**, **candidate capability requiring business confirmation**, and **not in scope/deferred**. A feature is not considered a requirement merely because a developer can imagine it.

### 3.1 Product discovery and selection

Assess and complete:
- Catalog landing and data readiness.
- Product search, query behavior, filtering, sorting and category/department grouping where supported by source data.
- Product identity and duplicate source-row handling.
- Product images/artwork and missing-image behavior, if required.
- Product detail, price/promotion explanation and stock context.
- Barcode scanning and camera lifecycle.
- Quantity intent before adding.
- Add product into the intended Hamper/Gift Set context.
- Return to exact Catalog query, scroll, filter, selection and focus context.
- Loading, empty, stale, unavailable and offline Catalog behavior.

### 3.2 Hamper creation and composition

Assess and complete:
- Start a new Hamper task without creating a separate Draft business entity.
- Select Display versus Customer purpose/type.
- Name/title rules and validation.
- Add multiple products.
- Add the same source row more than once only where business identity/line semantics require it.
- Edit/remove Product Lines.
- Quantity per set.
- Create multiple Gift Set configurations.
- Rename, reorder, duplicate or remove Gift Sets only where confirmed as needed.
- Set quantity for repeated identical Gift Sets.
- Preserve work across Catalog ↔ Product Detail ↔ Gift Set editing.
- Clear/abandon uncommitted working cache safely.
- Recover interrupted work without misrepresenting it as a committed Hamper.

### 3.3 Customer planning and operational context

Assess and complete:
- Customer name and phone.
- Planned set count.
- Budget per set.
- Validation, formatting and privacy behavior for customer data.
- Planned-versus-actual set count.
- Budget-versus-actual price variance.
- Any additional customer workflow only after business discovery and owner confirmation.

### 3.4 Pricing and review

Assess and complete:
- Applied product price, regular price and promotion provenance.
- Product-line extended price.
- Gift Set per-set subtotal and group total.
- Collection total.
- Gift Set adjustment policy (currently open).
- Price changes between start and commit.
- Unavailable/invalid price behavior.
- Stock changes and insufficient/unknown stock semantics.
- Review all Gift Sets and Product Lines before commit.
- Surface unresolved/changed values without silently mutating intent.
- Exact confirmation of the Hamper being committed.
- Final values and operation result shown only after the actual authoritative result.

### 3.5 Commit, committed Hamper management and lifecycle

Assess and complete:
- Create a new committed Hamper.
- Update an existing committed Hamper with revision safety.
- Handle unknown commit outcome and safe retry.
- Read committed Hamper list and detail.
- Open/review a committed Hamper.
- Archive committed Hamper (soft archive/tombstone) and restore only if a business requirement exists.
- Distinguish archive from local transient-cache cleanup.
- Reopen/edit a committed Hamper under an explicit revision-bound edit policy.
- Avoid stale overwrite and duplicate commit.
- Preserve provenance/audit data needed for operations.

### 3.6 Cross-device and local operation

Assess and complete:
- Per-device cache of committed Hampers.
- Realtime invalidation/notification and authoritative reconciliation.
- New device bootstrap and cursor-gap recovery.
- Offline read of committed cache.
- Offline preparation of transient work.
- Reconnect and commit retry behavior.
- Account/employee switch and shared-device isolation.
- Multi-tab behavior and concurrent editing policy.
- Cache eviction, quota, corrupted data and migration recovery.
- App restart, PWA update, browser background/foreground and device orientation/lifecycle.
- No unnecessary persistent realtime connection or full-data polling.
- No progress UI for silent background cache processing; show only actionable business status when an operation truly needs the employee.

### 3.7 Output and adjacent workflows — discovery required

Do not assume these exist or are approved. Investigate the real store process and determine whether Hamper requires:
- print/export/share of a customer proposal or picking list;
- handover/preparation checklist;
- order conversion or POS integration;
- stock availability check/reservation;
- customer approval or quotation status;
- delivery/collection scheduling;
- pricing approval or discount authorization;
- employee handover and audit trail;
- reporting or operational summaries.

Each candidate must be tagged **Confirmed**, **Rejected**, **Deferred**, or **Needs owner decision**, with the business actor, trigger, source of truth and acceptance criteria. The known POS/stock-reservation exclusions above remain in force unless explicitly changed.

## 4. ED governing principles — full discipline, continuously applied

ED is a complete experience-design and experience-engineering tree, not a styling phase and not a CSS-only checklist. The canonical tree remains `docs/experience-design/ED-ENGINEERING-TREE.md`; the full tree must be read and applied. Its branches include, but are not limited to:

1. Product/human context: employee role, skill, task frequency, time pressure, operating environment, interruptions, error cost, cognitive load and accessibility.
2. Experience/information architecture: task graph, journeys, decision points, Page/Tab/View/Mode/Overlay hierarchy, navigation, back/return, state retention, empty/loading/stale/offline/error/recovery.
3. Visual/art direction: brand expression, color roles, typography, icons, imagery, surface materials, depth, light, shadow, geometry, density, hierarchy, composition and responsive visual grammar.
4. Interaction/input: affordance, control semantics, pointer, hover, press, touch, gesture, keyboard, focus, selection, drag, haptics/sound where justified, validation, confirmation, undo and recovery.
5. Motion/time/spatial choreography: page/view/sheet/dialog transitions, element entrance/exit, stagger, shared-element continuity, spring/inertia/resistance, morph, progress, count-up, reorder, scroll-linked/gesture-driven timeline, interruption, reverse and reduced motion.
6. Rendering/engineering: DOM/CSS, TypeScript/JavaScript, state machines, WAAPI, View Transitions, Motion for React, GSAP, SVG, Lottie, Canvas, WebGL/Three.js, shaders and native browser/device APIs where justified.
7. Data/state/business truth: domain state, command lifecycle, PCR-01, LKG/cache/commit/reconcile, optimistic versus confirmed presentation and state-to-visual mapping.
8. Platform/accessibility: desktop/tablet/iOS/Android, viewport, safe area, keyboard, orientation, lifecycle, screen readers, contrast, scaling, target size, localization and reduced motion.
9. Runtime quality: frame pacing, main thread, CPU/GPU/memory/bundle, lifecycle cleanup, compatibility, graceful degradation, visual regression, interaction/accessibility/device QA and evidence.

### 4.1 Design from the task, not from a generic component template

- Do not wrap every area in the same card, sheet, panel or button.
- Choose the right composition for each task: continuous list, workspace, inspector, focused detail, decision surface, full-height form, contextual rail, table, sheet, dialog or another suitable form.
- Desktop and mobile may have genuinely different navigation, views, tabs, composition and controls while sharing domain behavior.
- iOS and Android may require different presentation/input decisions; do not force them into one implementation when platform behavior materially differs.
- Surface, layout, typography, color, spacing, iconography, component craft and motion must work as one visual language.
- Status/notice feedback must not unexpectedly push content or obscure operational controls. Place it in a stable, semantically owned region or morph the owning element. Critical validation remains understandable and accessible.
- Focus does not automatically mean red. Example: selecting an input surface may gently raise the surface and add a soft shadow; a slight semantic tint may appear only when it improves clarity and fits the brand.
- Prefer hierarchy, whitespace, alignment, material, light and subtle depth before adding decorative color or nested containers.
- Do not repeat one generic visual pattern across every Hamper surface. Reuse tokens and primitives when useful, but allow new local patterns where the task benefits.

### 4.2 Motion is part of the experience, not decoration

For each meaningful element, make an explicit decision: animate, morph, remain still or provide an accessible alternative. Accidental omission is a defect; deliberate stillness is valid.

Motion may communicate:
- spatial continuity and navigation;
- hierarchy and progressive disclosure;
- contact, selection and direct manipulation;
- cause/effect and action acknowledgement;
- actual progress, result and state change;
- numeric change and data relationships;
- atmosphere and feature identity.

Motion must never:
- fake business success or data readiness;
- delay an actual data mutation until animation completes;
- block input unnecessarily;
- display an invented intermediate price/count;
- obscure critical information;
- leave stale transforms or focus after interruption.

A complex sheet transition may combine geometry measurement, nested timelines, masks, blur, spring response, SVG/canvas effects or multiple engines when the experience materially benefits. Do not default to CSS if another technique provides a clear quality/reliability improvement. Equally, do not add a heavy engine if a simple surface elevation solves the task.

### 4.3 Technology selection

ED may choose/combine CSS, WAAPI, Motion for React, GSAP, SVG, Lottie, Canvas, WebGL/Three.js, shaders, audio/haptic and platform APIs. Before adding a dependency, evaluate current version, licensing, bundle impact, browser/device support, rendering model, React integration, lifecycle, performance, accessibility, fallback and maintenance.

For every effect/engine, define:
- owner, target and trigger;
- property ownership (one active writer per animated property at a time);
- start, completion, cancellation, reverse/interruption and cleanup;
- visibility pause/resume and reduced-motion behavior;
- fallback for unsupported devices;
- input hit-testing and accessibility behavior.

Do not use complexity to avoid thinking. Do not use simplicity as an excuse for an inferior experience. Choose the simplest approach that achieves the required quality; choose a more capable technique when it creates a material, demonstrable benefit.

## 5. PCR-01 governing principles — full data/processing discipline

PCR-01 is the data and background-processing architecture that preserves the truth and continuity of the experience. It is not limited to persistence or a collection of cache utilities.

At every VS, map the journey and each command through:
1. authoritative source and source provenance;
2. valid input and readiness;
3. feature-owned projection and LKG;
4. transient local working state;
5. local persistence and transaction boundary;
6. commit intent and authoritative mutation;
7. revision, idempotency and concurrency;
8. post-commit invalidation/Realtime;
9. authoritative reconciliation and replicated cache;
10. recovery, cleanup and lifecycle;
11. errors, retry, stale data, offline and account isolation;
12. producer/consumer/call-site ownership.

### 5.1 Correct state classes

- **Transient Working State:** uncommitted local work generated during the employee's active task. It is not a user-created Draft business entity and is not cloud-shared.
- **Committed Hamper:** authoritative business record created/updated only after successful explicit commit.
- **Committed/Replicated Cache:** local per-device projection of authoritative committed Hampers.
- **Commit Intent:** durable technical record needed to resolve an uncertain commit outcome; not a Draft and not user-facing business content.
- **LKG:** last known good valid data/projection; not a Draft, not a separate business Hamper.

### 5.2 Data integrity and lifecycle

- Local write durability and business commit are different guarantees.
- A transient cache may be deleted only when doing so cannot discard a committed Hamper, an unresolved commit intent or the only recoverable copy of work that policy requires preserving.
- Commit must be atomic, revision-aware and idempotent.
- An unknown network result must be reconciled before retrying a non-idempotent operation or clearing its intent.
- Realtime is a signal/invalidation channel, not a second authority or a full data transport.
- Receiving devices reconcile by stable identity and revision; stale/duplicate events are harmless.
- Background processors are owned at the correct app/session lifecycle, not duplicated per screen.
- Catalog refresh and committed-Hamper sync must not overwrite unrelated transient work.
- Account switching must not leak local work or committed private data across employees.
- IndexedDB migrations must preserve recoverable data and have explicit rollback/compatibility evidence.
- Avoid generic schedulers, worker pools, orchestration frameworks or app-wide lock managers unless a measured cross-feature need exists. Feature-local ownership is preferred when sufficient.
- Do not show progress UI for silent background cache work. Expose only business-relevant readiness, failure or action-required states.

### 5.3 Supabase review rules

Audit every table, view, trigger, RPC, policy, index, migration and Realtime publication against the corrected lifecycle.

For each object identify:
- business purpose and owner;
- authoritative versus derived/cache status;
- producer and all consumers/call sites;
- whether it represents transient work or committed Hamper data;
- RLS/authentication and employee isolation;
- atomicity, revision and idempotency requirements;
- event/invalidation behavior;
- legacy client compatibility and migration path;
- retention/deletion semantics.

Do not assume the Draft correction means deleting all local persistence or all Supabase structures. The committed Hamper still requires authoritative persistence and cross-device propagation. Conversely, do not preserve Draft-specific remote schema/RPCs merely because they exist. Remove only after proving no valid consumer or deployed-client compatibility dependency remains.

## 6. Vertical-slice delivery model — full end-to-end scope

VS-01 and VS-02 are historical slice identifiers, not the product boundary. The final number and boundaries of future VSs must be derived from the complete business journey audit. The candidate map below is a starting hypothesis, not a locked exhaustive list.

Every slice must run the same integrated loop:

```text
Business discovery and invariant definition
  -> ED task/journey/surface/visual/motion architecture
  -> PCR-01 source/state/processing/persistence/recovery architecture
  -> source + consumer + schema + migration audit
  -> implementation of experience and data together
  -> tests at command, journey, persistence, integration and platform levels
  -> exact-head CI and runtime evidence
  -> technical-debt disposition and documentation update
  -> next dependent slice
```

ED and PCR-01 participate at initialization, design, implementation, review and acceptance. Do not defer either discipline until after the feature works.

### 6.1 Candidate capability slices to validate

Potential slices include, but are not limited to:

- **Catalog & Product Discovery:** catalog readiness, search/filter, product identity, detail, price/stock, barcode lookup, context preservation.
- **Hamper Work Session Initialization:** enter task, select Display/Customer context, create no business Draft, establish transient working cache only when justified by actual action.
- **Product Selection & Gift Set Composition:** add/edit/remove Product Lines, quantity per set, multiple Gift Sets, set quantity, line identity.
- **Customer Planning:** customer fields, planned count, budget and validation.
- **Pricing & Operational Validation:** product price provenance, promotion, set adjustment policy, price drift, stock signals, totals and unresolved values.
- **Collection Review & Explicit Commit:** complete review, confirmation, atomic/idempotent commit and truthful success.
- **Committed Hamper Library & Detail:** list, inspect, open, revision, archive and any approved restore behavior.
- **Committed Hamper Edit/Revision:** explicit editing of an existing committed Hamper, conflict resolution and revision-safe commit.
- **Cross-device Replication:** bootstrap, Realtime invalidation, authoritative reconciliation, offline/reconnect and cache recovery.
- **Transient Working Cache Recovery & Cleanup:** interruption, resume policy, abandon, deletion, expiry, account switch and storage pressure.
- **Output / Handover / Adjacent Operations:** only capabilities confirmed through business discovery.
- **Legacy Retirement & Migration:** remove obsolete flat builder, Draft entity/library semantics, duplicate stores and RPCs only after proof.
- **Integrated Acceptance:** end-to-end employee journeys, multi-device, offline, PWA lifecycle and physical devices.

A VS may be split or combined if dependency and acceptance boundaries justify it. Do not preserve the old VS-03/04/05/06 labels merely for continuity if the corrected business lifecycle changes their scope.

### 6.2 Every VS completion gate

A VS is complete only when all applicable dimensions pass:
- Business contract and operational acceptance.
- ED task journey, all states, surface composition, interaction, visual language and motion decisions.
- PCR-01 source, readiness, LKG, transient state, commit, invalidation, reconciliation and recovery.
- Producer/consumer/call-site and persistence audit.
- IndexedDB and Supabase changes/migrations when required; no unnecessary schema work.
- Desktop/tablet/mobile and relevant iOS/Android behavior.
- Accessibility and reduced motion.
- Unit/domain, integration, browser journey and regression tests.
- Exact-head CI and relevant runtime/device evidence.
- Technical debt closed or explicitly retained with rationale and measurable exit criteria.
- Documentation reflects the actual source and tested commit.
- No hidden follow-up work is labeled “done”.

CI green is necessary but not sufficient. Browser simulation is not physical iPhone/Android acceptance. Do not claim device behavior without actual device evidence.

## 7. Technical-debt policy — no debt by convenience

At intake, during implementation and before slice closure, audit the affected code and its dependencies.

For every finding classify:
- **Fix now:** incorrect behavior, broken invariant, duplicated authority, dead state, accessibility/runtime defect or incomplete acceptance within the slice.
- **Replace:** architecture/implementation is wrong; define migration, consumer transition, rollback and deletion.
- **Extend:** existing design is valid but lacks required capability.
- **Retire:** no valid consumer remains and compatibility/migration gates are proven.
- **Retain with rationale:** still needed, correct and owned.
- **Defer with exit criteria:** only when dependency, risk or external evidence genuinely blocks it; include owner, reason and measurable closure condition.

Never:
- leave dead UI or old state paths merely because removal is inconvenient;
- preserve a wrong abstraction to avoid migration work;
- add a second source of truth to make a screen easier;
- add a generic abstraction without a demonstrated need;
- silence a failing test by weakening the business expectation;
- hide unfinished work behind a green CI result;
- defer a known defect to a vague final polish phase.

A replacement is not complete until producer, consumer, persistence, schema/RPC, tests, docs and legacy references are reconciled.

## 8. Full-product final ED audit — after all journeys are end-to-end

The final ED audit is a separate whole-product quality pass, but ED work is continuous during every VS. When all journeys exist, audit every actual:
- route, Page, Tab, View and mode;
- surface, panel, sheet, dialog, overlay and backdrop;
- component, control, icon, card, input and status;
- typography role, font, numeric treatment, text hierarchy and copy;
- color role, semantic state, surface material, depth, shadow and focus;
- spacing, alignment, density, geometry and responsive breakpoint;
- transition, element choreography, gesture, feedback and interruption;
- loading, empty, stale, offline, error, recovery, pending, success and disabled state;
- keyboard, pointer, touch, screen-reader, safe-area and viewport behavior.

For each item, record:
- current source and actual runtime appearance;
- intended business/task role;
- ED owner and design decision;
- implementation technique/engine and why;
- PCR-01 dependency and truth boundary;
- platform behavior;
- test/evidence;
- defect or deliberate static/omitted behavior;
- Keep / Tune / Extend / Replace / Retire decision.

Do not treat a design-system token pass as a complete ED audit. Inspect actual rendered composition and interaction at representative states. Avoid blanket redesign without evidence; fix the real composition and ownership problems.

## 9. Current repository baseline — evidence-based, provisional

The following is what the repository audit has established so far. It is not a claim that the corrected model has already been implemented.

### 9.1 Merged implementation

- PR #365: VS-01 implementation merged.
- PR #366: VS-02 implementation merged.
- PR #367: ED-RECON-02C Shell/modal/scroll-lock/focus/scanner lifecycle integration merged.
- PR #368: ED-RECON-02D Hamper scanner portal/viewport isolation merged at `f1bef8b054c58cbec80a30f19f9641bc68c7a95b`.
- PR #368 changed only Hamper scanner presentation mounting, its browser regression test and documentation. It did not modify the shared scanner engine, camera lease, decoder, Stocktake or Home scanner integrations.
- Physical iPhone Safari portrait/landscape camera viewport verification remains a device acceptance item; browser geometry assertions do not prove physical-device behavior.

### 9.2 Confirmed mismatch requiring correction

At the inspected source/document baseline:
- `BUSINESS_DOMAIN_CONTRACT.md` still defines a separately identified Working Draft with `draft_id`, multiple Drafts and Draft Library lifecycle.
- `HamperCatalogExperience.tsx` still presents destination choices including existing Draft selection and creation of a new collection draft.
- `HamperLibraryView.tsx` still mixes a local dirty working-state affordance with shared committed Hamper listing.
- `HamperDraftLibraryView.tsx` and related VS-02 state/UI paths exist in the implementation lineage and require a complete consumer audit.
- `hamperLocalStore.ts` currently declares IndexedDB database version 5 with `catalog`, `working-state`, `working-drafts`, `active-working-drafts` and `working-draft-migrations` stores. These are confirmed source declarations, not proof that every store is still required.
- `hamperDraftStore.ts` / owner-scoped multi-draft persistence and migration paths were introduced to support the previous model; all APIs, active pointers, migration code, recovery/quarantine and test fixtures require producer/consumer proof before retirement.
- `hamperCommitCoordinator.ts`, nested Collection/Gift Set/Product Line persistence and revision/idempotency mechanisms exist as foundations to reassess, not automatically discard.
- `hamperCollectionSync.ts`, app/session invalidation, authoritative reconciliation and committed cache are valid architectural concerns for real committed Hampers.
- Supabase migration lineage includes legacy `tet_hampers` / `tet_hamper_items`, nested `tet_hamper_gift_sets` / `tet_hamper_product_lines`, mutation-ledger/idempotency, archive and legacy projection/compatibility migrations. Search results also show a nested RPC path that maintains a legacy flat projection. Exact current schema, active RPC definitions, consumers, RLS, triggers, Realtime publication and DEV applied migration state must be re-verified before any migration decision.
- Existing docs contain conflicting/stale descriptions of Draft, VS sequencing and completion status. This charter does not claim those documents have already been reconciled.

### 9.3 Known VS status before corrected reassessment

| Area | Historical status | Corrected interpretation |
|---|---|---|
| VS-01 Catalog → Product Detail → Add | Implemented and merged; automated CI evidence recorded | Must audit whether its local state represents transient working cache correctly; not proof the full Hamper creation journey is complete |
| VS-02 Draft Library / multiple Draft lifecycle | Implemented and merged; automated CI evidence recorded | Business model is now disputed and must be reassessed; do not expand Draft Library semantics |
| VS-03 Gift Set Editor | Previously planned, not started | Re-scope around actual Hamper working session and Gift Set composition |
| VS-04 Review/Commit | Previously planned, not started | Likely core missing journey; define explicit commit boundary and authoritative result |
| VS-05 Picked Gift Baskets / Detail | Previously planned, not started | Must define committed Hamper list/detail and editing/archive semantics |
| VS-06 Legacy retirement | Previously planned, not started | Must include removal of wrong Draft model and all obsolete consumers only after migration proof |
| RD-06 integrated acceptance | Previously future/not started | Expand to corrected lifecycle, real device, offline/reconnect and cross-device acceptance |

Do not use this historical list as the final product backlog. The complete capability inventory in §3 and future business discovery determine the actual slices.

## 10. Immediate reassessment work order

No feature expansion or destructive schema cleanup should proceed before this audit establishes the correct target.

### RA-01 — Business lifecycle and capability discovery
- Reconcile §1–§3 with the current owner-confirmed business meaning.
- Inspect all previous Hamper business discussions and existing domain documents.
- Map actors, triggers, decisions, business objects, lifecycle, exceptions and outputs.
- Separate Confirmed / Candidate / Deferred / Rejected / Owner decision.
- Produce a complete business journey map and capability matrix; identify missing VSs.

### RA-02 — Source/UI/ED inventory
- Enumerate every route, Page, Tab, View, component, overlay, control and CSS owner.
- Trace the active route and distinguish live code from legacy/test-only code.
- Map each surface to business purpose, state, actions, feedback and navigation.
- Identify all UI that exposes Draft as a user-managed entity.
- Record current ED gaps and opportunities without restricting the future solution to current CSS or shared components.

### RA-03 — PCR-01 and local persistence audit
- Trace transient state producers/consumers and all IndexedDB stores/indexes/versions.
- Trace active pointers, owner keys, migration, quarantine, autosave, cleanup and recovery.
- Trace committed cache, LKG, mutation journal, durable commit intent and reconciliation.
- Determine which mechanisms are required for transient work versus committed Hamper data.
- Design a safe migration that preserves recoverable employee work and does not confuse transient cache with committed records.

### RA-04 — Supabase/database audit
- Inspect current DEV schema and migration history, all Hamper tables/columns/indexes/constraints.
- Inspect every Hamper RPC, private implementation, trigger, publication, RLS policy and grants.
- Trace every client call site and every producer/consumer.
- Separate committed Hamper persistence from any Draft-specific or obsolete flat compatibility structure.
- Verify which migrations are actually applied in DEV; do not infer from local migration files.
- Define compatibility window and removal criteria.
- No Production changes.

### RA-05 — Architecture reconciliation
- Publish corrected Business Contract and corrected PCR-01 model.
- Reconcile ED journey and surface map with the actual complete business journeys.
- Decide the final VS boundaries and dependencies.
- Create migration/retirement plan for wrong Draft abstractions.
- Identify decisions that require owner confirmation rather than guessing.

### RA-06 — Continuous VS delivery
- Start with the highest-dependency missing end-to-end journey.
- Every VS begins with business + ED + PCR-01 and source audit.
- Implement, test and close technical debt in that VS.
- Re-evaluate the remaining capability map after each slice; add a VS if a missing business capability is discovered.

### RA-07 — Whole-product ED and integrated acceptance
- Complete the final cross-view/component/typography/surface/motion audit after all journeys exist.
- Run end-to-end acceptance on supported desktop/mobile browsers and physical devices.
- Validate offline/reconnect, interrupted commit, multiple devices, employee isolation and lifecycle.
- Verify CI, DEV runtime and device evidence separately.

## 11. Required continuation protocol for every future chat

Before any Hamper work:
1. Read this charter.
2. Read the current `BUSINESS_DOMAIN_CONTRACT.md`, `PCR01_DATA_ARCHITECTURE.md`, `ED_EXPERIENCE_ARCHITECTURE.md`, `RD05_FEATURE_IMPLEMENTATION.md`, `HAMPER_WORKSTREAM_ROADMAP.md`, `ED_AUDIT_01_FORENSIC_EXPERIENCE_AUDIT.md` and current implementation status.
3. Verify the latest `main` SHA, open PRs, exact-head CI and actual source before relying on a previous chat's status.
4. Identify which statements in older documents are superseded by this charter and which remain valid.
5. State the active reassessment/VS, its scope, entry conditions, exit gates and known unresolved decisions.
6. Do not ask the owner to specify technical implementation details that ED/PCR-01 should discover and decide.
7. Ask only for a genuinely missing business decision that cannot be inferred safely from confirmed rules.
8. Update this charter and linked status documents when a business rule, scope, architecture, VS boundary or acceptance status changes.

### Handoff block

At the end of each substantial work session, record:
- latest main SHA and working branch/PR;
- files/code/schema/migrations changed;
- exact CI run and result for the exact head;
- runtime/device evidence and what remains unverified;
- business/ED/PCR-01 decisions made;
- technical debt fixed, retained or deferred with exit criteria;
- next concrete task and its prerequisites;
- no claims of merge/deploy/device verification without evidence.

---

## 12. Non-negotiable completion definition

Hamper is complete only when:
- The real business lifecycle is correctly represented without a fictitious Draft business entity.
- Every required business capability and exception has an end-to-end journey.
- Every VS has ED and PCR-01 integrated from initialization through acceptance.
- Local transient cache and committed Hamper data have distinct, correct lifecycles.
- A successful commit creates the real Hamper locally and propagates it to other devices as the same committed business record.
- UI, code, IndexedDB, Supabase, Realtime, tests and documentation agree on that lifecycle.
- Obsolete Draft UI/state/storage/RPC/compatibility paths are removed when safe, with migration and consumer proof.
- ED quality is deliberately realized across all surfaces, components, typography, interactions, transitions and supported platforms.
- No known technical debt is left without a concrete rationale and exit criterion.
- CI, DEV runtime, offline/recovery, cross-device and physical-device acceptance are evidenced separately.
- Production remains untouched until separately authorized.

**Core principle:** The employee is preparing and confirming a Hamper. The employee is not creating and managing a Draft object. Before confirmation there is only transient working data/cache; after successful confirmation there is a real committed Hamper.


## 13. Reassessment records

- [RA-01 + RA-02 — Business & Experience Source Audit](./RA01_RA02_BUSINESS_AND_EXPERIENCE_AUDIT.md): first-pass lifecycle reconstruction, capability register, unresolved business decisions, active/legacy component inventory, missing journeys, ED findings and evidence boundaries.
- Audit baseline: DEV main `f1bef8b054c58cbec80a30f19f9641bc68c7a95b`. The report does not claim live DEV database, staff-observation or physical-device verification.
- RA-02B — [Complete Consumer, Rendering, CSS & Shell Trace](./RA01_RA02_BUSINESS_AND_EXPERIENCE_AUDIT.md#10-ra-02b--complete-consumer-rendering-css-and-shell-trace): source-level route/consumer/test/fixture/CSS/Shell/Dock/overlay ownership completed for the named Hamper components. Global CSS cascade, physical-device/accessibility and staff observation remain explicitly open.
- RA-03 — [Transient Working State & PCR-01 Architecture Reassessment](./RA03_TRANSIENT_WORKING_STATE_ARCHITECTURE.md): completed architecture correction. Existing persistence mechanisms are retained; Draft is removed as a business/UI abstraction. The document supersedes conflicting Draft-as-entity wording in RD-03/RD-04.
- Next: RA-04 live DEV Supabase forensic audit, then implementation planning against the verified schema. No destructive Draft retirement before those gates.
