# Hamper Tự Chọn — Unified Implementation Baseline

**Status:** Active implementation baseline  
**Target:** `main`  
**Baseline commit:** `1d659e0d8090d88b55eb66b3ad47940cdc22a0bf`  
**Scope:** One end-to-end Hamper Tự Chọn workflow. This document consolidates implementation sequencing; it does not introduce a parallel workstream or replace domain specifications.

## 1. Non-negotiable product boundaries

- Hamper Tự Chọn is the active workflow. Hamper Kit có sẵn remains deferred and must not be pulled into this implementation.
- Display and Customer are two views over the same Context-owned business object. They must not become separate workflows, caches, persistence models, or commit paths.
- Picked Hamper List is the committed output/read model, not another authoring workflow.
- Local working changes remain device-local until the explicit Save/commit action.
- Realtime is an invalidation/change-notification channel. It must not silently write business data.
- Preserve the existing Basket implementation and geometry. No layout, portal, stacking, sizing, observer, or interaction changes are allowed unless a separately demonstrated correctness defect makes a narrowly scoped change unavoidable and is explicitly documented.
- Preserve the accepted Desktop composition and behavior. Mobile adaptation must not alter Desktop.
- Do not introduce a new backend, schema, or Supabase dependency without a proven domain requirement and explicit approval.

## 2. Mainline facts that must be retained

The mainline already contains Context-owned Gift Sets and a multi-Gift-Set working model. Relevant runtime areas include:

- `displayHamperData.ts`: IndexedDB working-state persistence, validation, migration, source metadata, and writer lease fields.
- `contextWorkingModel.ts`: Context/Gift Set composition operations and Review projection.
- `DisplayHamperWorkspace.tsx`: working context lifecycle, active Gift Set selection, product selection, persistence, and session handling.
- `DisplayHamperPresentation.tsx`: current Display composition.
- `contextStockReviewModel.ts`: stock assessment.
- `displayWorkingState.ts`: product-line reconciliation and composition calculations.

IndexedDB v3 already promotes legacy flat working records to Context-owned envelopes. Do not reimplement this migration or create another persistence abstraction. Extend it only when a concrete contract gap is found, with forward/backward migration and preservation tests.

## 3. Unified domain lifecycle

The implementation must be verified as one lifecycle:

1. Open or resume a working session.
2. Resolve the active Context and its Gift Sets.
3. Select a Gift Set and compose product lines.
4. Reconcile source facts (product identity, price, stock, promotion) without silently overwriting user intent.
5. Review the complete Context and every Gift Set.
6. Resolve warnings/blockers and choose the intended Customer/Context destination under the authoritative business rules.
7. Explicitly Save/commit once; create or update the authoritative committed record with concurrency protection and idempotency.
8. Project the committed record into Picked Hamper List.
9. Reconcile other devices through invalidation events and authoritative reread; never treat an event as a business write.
10. Support reopen/edit, removal, deletion, interrupted-session recovery, and stale-source handling without losing committed or uncommitted data.

No step may bypass the same Context-level validation and commit boundary.

## 4. Required audit and implementation classification

Every existing behavior and contract must be classified before changing it:

- **KEEP** — correct and covered by tests.
- **UPGRADE** — correct domain intent, incomplete implementation or test coverage.
- **REPLACE** — obsolete or contradictory behavior; remove the old path when the new path is proven.
- **REMOVE** — dead/orphaned UI, CSS, state, compatibility code, or duplicated contract with no remaining consumer.
- **ADD** — a genuinely missing business capability or invariant.

Do not preserve two implementations merely to avoid deleting legacy code. Do not remove compatibility fields or migrations until persisted-record compatibility is demonstrated.

## 5. Unified implementation sequence

These are dependency-ordered slices inside this single implementation, not separate workstreams or independent PR tracks.

### Slice A — Domain and contract closure
- Establish the authoritative definitions and ownership for Context, Customer, Gift Set, Product Line, working session, committed Hamper, and Picked Hamper List projection.
- Define invariants for quantity, physical quantity, price, discount/program precedence, stock, source changes, duplicate products, empty Gift Sets, and deletion.
- Define Review severity and blocking rules at Context level.
- Resolve the Customer relationship and destination-routing semantics before changing persistence or UI.
- Align PCR-01 and runtime types to one canonical contract.

### Slice B — Working state and source reconciliation
- Verify session creation/resume/switch/retention/discard and multi-tab writer ownership.
- Verify IndexedDB migration and malformed-record recovery.
- Verify that source refresh updates source facts while preserving deliberate user choices.
- Verify stale/missing product, stock, price, promotion, and snapshot behavior.
- Ensure all Gift Sets participate in Context-level calculations and Review.

### Slice C — Review, Customer routing, and commit
- Complete Review for all Gift Sets and Context totals.
- Implement the agreed Customer/destination flow on the same Context object.
- Enforce a single explicit commit boundary.
- Ensure atomicity, idempotency, revision/concurrency handling, and recoverable errors.
- Prevent an event, background refresh, or view transition from committing business data.

### Slice D — Picked Hamper List and lifecycle
- Verify the committed read model and grouping hierarchy.
- Implement/verify reopen and edit against the authoritative committed revision.
- Define and enforce removal/deletion semantics, including effects on Customer and Context.
- Handle competing saves and cross-device invalidation by rereading authoritative state and presenting conflict resolution where required.
- Preserve local uncommitted work during invalidation and recovery.

### Slice E — Unified ED and responsive runtime
- Align Display and Customer views to the same Context state and lifecycle.
- Complete mobile M0–M3 presentation states, search focus, keyboard-aware viewport allocation, result scrolling, and focus restoration.
- Keep Session Composition reachable and compact during search.
- Keep Product Discovery results directly accessible without scrolling through the composition.
- Preserve Basket and Desktop boundaries above.
- Audit every micro-interaction against state transitions, accessibility, reduced motion, and business outcomes.

### Slice F — Verification and closure
- Unit tests for domain invariants, source reconciliation, Review, and commit rules.
- IndexedDB migration and persistence tests, including legacy and malformed records.
- Browser tests for complete Display/Customer/Review/commit/Picked List lifecycle.
- Mobile geometry tests for 390x844, 390x667, 320x700, and mobile landscape; keyboard open/close.
- Basket geometry invariance and Desktop regression tests.
- Real-device acceptance on iOS Safari and Android Chrome for VisualViewport/keyboard behavior.
- CI must pass; no merge until all required checks and review findings are resolved.

## 6. Mobile root-cause evidence

The existing mobile CSS hides `.display-hamper__composition` by default and only shows it under `.is-mobile-open`. The current Presentation does not provide the corresponding state/class wiring or render the legacy `.display-hamper__mobile-tabs` markup. The mobile body also removes bounded result scrolling. This confirms a runtime/ED mismatch, but the fix belongs in Slice E after the domain and state ownership are reconciled.

## 7. Known gaps requiring source-level verification

The following are audit targets, not assumptions that all functionality is absent:

- Customer identity, ownership, destination routing, and lifecycle semantics.
- Authoritative save endpoint/contract, revision model, idempotency, and conflict policy.
- Picked Hamper List projection and reopen/edit behavior.
- Cross-device invalidation and authoritative reread.
- Delete/remove behavior and referential integrity.
- Complete Context-level Review and validation coverage.
- Mobile M0–M3 runtime state and keyboard-aware scroll ownership.
- Stale source reconciliation and persistence recovery.
- Existing tests versus actual user-visible workflow coverage.

## 8. Completion gate

A slice is complete only when its business rule, data contract, runtime behavior, UI/ED behavior, error/recovery behavior, and automated tests agree. A green build alone is not acceptance. No slice may create a second path for the same business action. No production deployment or merge is implied by this baseline.

## 9. Source-backed runtime audit — 2026-12-30

Audit performed against the branch's unchanged runtime source (branch base is the exact DEV main commit above). The findings below supersede assumptions in older status entries where they conflict.

### 9.1 KEEP — existing foundations

- `displayHamperData.ts` already owns Context/Gift Set working-record validation, IndexedDB v3 migration and retained-session persistence. Preserve this owner and its migration history.
- `contextWorkingModel.ts` already provides Context/Gift Set commands, stable Gift Set selection, add/remove operations, line operations, and a Review adapter. Reuse it; do not create a parallel domain store.
- `contextReviewModel.ts` already calculates per-Gift-Set and Context-level projections. `contextStockReviewModel.ts` already evaluates aggregate demand against snapshot-bound stock evidence.
- `DisplayHamperWorkspace.tsx` owns the local working Context and source reconciliation. Keep this as the controller/state owner.
- Existing Review renders Gift Sets and stock exception acknowledgement. These are local Review capabilities, not evidence of a committed business record.

### 9.2 Confirmed missing end-to-end capabilities

- Review still renders a disabled `Commit chưa khả dụng` action and explicitly states that Review acknowledgement is not saved as Context evidence.
- Current runtime search/source audit found no Customer association or destination-routing fields in the Workspace domain path, and no authoritative committed Context Save/idempotency/revision implementation.
- No runtime-backed committed Picked Hamper List projection, reopen/edit against authoritative revision, cross-device invalidation/reconciliation, or committed lifecycle/delete operations were verified.
- The existing Context/Gift Set model is therefore a real local runtime foundation, but not a completed Context business lifecycle. Do not describe the complete multi-Gift-Set workflow as shipped merely because its model and local Review projection exist.

### 9.3 Confirmed mobile mismatch

- `display-hamper-workspace.css` still defines hidden-by-default mobile composition, `.is-mobile-open` and `.display-hamper__mobile-tabs` rules.
- The current Presentation has no live mobile-tabs markup or corresponding mobile-open state wiring. Mobile results also lack bounded result-scroll ownership in the current composition.
- Implement the M0–M3 behavior in the same unified Presentation/runtime change. Do not change Basket portal, dock sizing, ResizeObserver or Basket geometry to solve the search/keyboard problem.

### 9.4 Technical gates that remain binding

- HMP-SPEC-06 and HMP-SPEC-05 authorize DEV Runtime implementation in dependency-ordered slices; they do not authorize Production changes.
- Authoritative remote writes remain gated by provider, transaction, authorization, privacy and security proof. Do not infer approval to create Supabase tables/RPC/RLS/Realtime or deploy a Worker from the general Runtime authorization.
- Existing architecture notes record a read-only provider audit with no Hamper tables/functions/triggers/Edge Functions and no dedicated Hamper API Worker at that time. Revalidate current provider state before selecting or changing a write boundary.
- Customer PII fields, matching, access and retention must follow the current privacy/data audit. Do not add fields by inference or copy sample quotation fields into Customer.
- Stock remains planned-demand evidence only. No reservation, decrement, POS bundle or collection completion is implied.

### 9.5 Immediate implementation order

1. Close the domain contract against the latest owner decisions and PCR-01 without changing persistence or provider schema.
2. Add/verify domain invariants and tests for Context identity, Customer association, destination eligibility, supplement-as-new-configuration, edit-versus-supplement, quantity/budget calculations, source reconciliation and stock acknowledgement provenance.
3. Complete local Context routing and Review state while preserving the exact composition through Customer/destination changes.
4. Only after the provider/security/transaction gate is satisfied, implement one authoritative aggregate Save contract with expected revision, idempotency, atomicity, read-back and uncertain-outcome recovery.
5. Build the committed Picked List and lifecycle operations over that same aggregate, then add scoped invalidation/reconciliation.
6. Complete M0–M3 mobile behavior in the same branch, preserving Desktop and Basket.
7. Run exact-head CI and full lifecycle/browser regression before PR review.

**Execution constraint:** the current GitHub connector can inspect and commit repository files, but this session has no local checkout/build/test execution environment. No runtime source is changed in this audit commit; do not claim compilation, Playwright or CI evidence until GitHub Actions reports it for the exact head.