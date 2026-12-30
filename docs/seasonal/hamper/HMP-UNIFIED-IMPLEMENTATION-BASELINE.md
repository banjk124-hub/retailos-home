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

## 10. Unified DEV runtime implementation — Slice 1 (2026-12-30)

This section supersedes §9's statement that the mobile M0–M3 runtime wiring is absent. It does not supersede the business/security gates for Customer routing, authoritative Save or the committed Picked List.

### 10.1 KEEP — single ownership and data model

- DisplayHamperWorkspace remains the owner of the local working Context and source reconciliation.
- contextWorkingModel.ts remains the single persistence-free domain command model. displayHamperData.ts remains the owner of the existing IndexedDB v3 session record and migration path.
- contextReviewModel.ts and contextStockReviewModel.ts remain the only sources for the aggregate Review and snapshot-bound stock evidence.
- No Customer PII, customer name or phone has been added to the local composition model or retained Working Session.
- The Basket implementation, its portal outlet/host, dock sizing and ResizeObserver were not changed. Desktop markup and Desktop-specific CSS were not changed.

### 10.2 ADD/UPGRADE — domain regression proof

The existing scripts/test-hamper-context-working-model.mjs was upgraded and registered in scripts/preflight.mjs. It exercises:
- Context and Gift Set identity, active selection and positive physical quantity.
- Duplicate Gift Set and Product Line rejection.
- Product Line add/update/replace/remove and Gift Set removal guard.
- Independent Gift Set composition and mutation isolation.
- Supplement semantics at the local aggregate boundary: append a new Gift Set/configuration; do not merge, overwrite or mutate existing Gift Sets.
- Context Review projection and cross-Gift-Set aggregate product demand.
- Legacy flat-line adapter and explicit absence of Customer/phone fields from the local composition draft.

This is a domain-model test, not proof of persistence or a committed supplement.

### 10.3 ADD — mobile M0–M3 state wiring

The single Presentation now owns mobile-only discovery state:
- **M0 Browse:** normal Session Composition remains visible; no compact search bar is rendered.
- **M1 Search focused:** Session Composition collapses to a compact identity bar showing the active Gift Set and its line/Hamper count. The query and result state remain untouched.
- **M2 Keyboard open:** the controller observes window.visualViewport resize/scroll and compares visible height to the height captured on Search focus. When the viewport contracts by more than 110 CSS pixels, the mobile root is bounded to the visible viewport; Header/Intro and non-essential section heading are hidden; Product Discovery becomes a flex column and the result list owns vertical scrolling.
- **M3 Composition expanded:** the active Gift Set composition can be expanded while Search remains engaged. The query and result collection are not reset; with the keyboard visible, the composition has a bounded internal region and results retain the remaining scroll area.
- Leaving Search resets the transient mobile discovery state. This state is presentation-only and does not dirty or persist the business Context.

The mobile rules are scoped to data-platform="mobile" plus the mobile state attributes. Desktop presentation rules are not targeted. The fixed Basket/dock remains outside the mobile discovery state machine.

### 10.4 Verification added; acceptance pending

- tests/browser/hamper-display-phase2b.spec.ts now checks M0 composition visibility, M1 compact identity state, M2 reduced-viewport geometry and independent result scrolling, and M3 expansion while retaining query/results.
- The reduced viewport in CI is an emulation of keyboard occlusion. It is not a substitute for iOS Safari/Android Chrome physical-device checks of software-keyboard animation, safe-area and browser-chrome behavior.
- **Exact-head CI passed:** RetailOS CI run #5061 (https://github.com/banjk124-hub/retailos-home/actions/runs/52674234534) on commit e417a33387493b621a4793f96365124dbbe8222b completed with `success` on 2026-12-30.
- Passed steps: locked dependency installation, `npm run preflight` (including Context Working Model and Review/domain tests), Cloudflare Auth Worker security tests, Cloudflare Data Worker contract tests, Playwright Chromium installation, responsive/runtime evidence tests, and `npm run test:data-platform` (IndexedDB/recovery and Hamper browser journey).
- The Hamper Phase 2B geometry/Detail exit evidence artifact was uploaded by the same successful run. The run's responsive/runtime evidence upload was skipped because its failure-only condition was not met.
- This proves the CI suite at this commit. It does not prove physical-device keyboard behavior or close the separate Customer/authoritative-provider gates.

### 10.5 Provider audit and remaining business boundary

A fresh read-only inspection of the connected DEV Supabase project on 2026-12-30 found only these application tables in the public schema: employee_accounts, account_directory_revision and account_audit_log. No Customer or Hamper tables, aggregate Save RPC, Hamper triggers or Customer data set was found. The existing public RLS policies are employee-self read and client-deny for the account audit log; the public triggers/routines are account-directory/session related, not a Hamper write boundary.

Consequences:
- Customer matching/lookup, historical phone-primary matching and Customer PII retention cannot be finalized from current DEV persisted records because no Customer record set exists there.
- No authoritative Context Save, revision/CAS, idempotency, atomic parent/child persistence, committed Picked List projection, delete cascade or cross-device invalidation is available to wire against.
- Do not create a client-side fake Save, local-only Picked List presented as authoritative, speculative Customer fields, or a new Supabase schema/Worker in this slice.
- Keep the Customer/destination Review flow and remote aggregate Save gated until actual field requirements, PII access/retention, server-side permissions, transaction boundary, idempotency and read-back contract are specified and approved.
- Anonymous composition and local Review remain valid and must not require a Customer record. Stock remains planned-demand evidence only.

### 10.6 Next dependency order

1. Finish exact-head domain/preflight and browser CI; repair only evidence-backed defects.
2. Reconcile Customer fields and historical matching rule against an actual approved Customer record source; define Review-only input lifetime and no-PII Working State boundary.
3. Implement one local Review routing model for anonymous, new Customer Context and eligible existing-Context supplement; changing/clearing Customer invalidates only destination and preserves exact composition.
4. Audit/approve DEV server write architecture, authorization, PII, idempotency, revision/CAS, atomicity and uncertain-outcome read-back before any provider write.
5. Implement authoritative aggregate Save, committed Picked List, edit/supplement distinction, delete semantics, concurrency reconciliation and event-after-commit invalidation.
6. Complete physical-device mobile acceptance and Desktop/Basket regression; Production remains separately gated.



## 11. R2 runtime checkpoint — Context / Gift Set persistence

R2 is active on PR #438. The existing Context aggregate, Workspace ownership and IndexedDB v3 migration are retained; this checkpoint does not create a parallel state or persistence path.

- Active and retained Working State records carry the full Context/Gift Set envelope. Legacy flat v2 records migrate to a one-Context/one-Gift-Set envelope in the existing v3 upgrade transaction, preserving their Product Lines and verifying read-back before commit.
- The active user-scoped checkpoint is protected by a single-writer lease. Resume acquires the lease before restored work becomes editable. Foreign takeover requires a parseable expiry timestamp at or before the current time; missing/malformed expiry fails closed. A tab that loses ownership stops automatic retries, and discard never clears another tab's checkpoint.
- New browser tests cover v2 active/retained migration, multi-Gift-Set persistence round-trip, explicit full-Context resume, live-lease resume rejection and real two-tab concurrent lease takeover with exactly one winner.
- Existing UI coverage continues to verify active Gift Set selection, Basket scoping, physical Hamper count and Gift Set removal isolation.
- R2 is **not accepted yet**: the exact-head CI for the new tests must pass and the diff must be reviewed. No Customer/PII, remote Save, provider/schema, Picked List, Production or deployment work is included.


## 12. R2 acceptance and R3A routing implementation — 2026-12-30

- R2 passed exact-head RetailOS CI #5076 at `cf454b28463ff00e8bfc302c51416d35aecfb354`. This closes automated DEV CI acceptance for Context/Gift Set Working State, IndexedDB v3 migration and writer lease continuity; physical-device acceptance remains open.
- R3A adds a PII-free Review routing model and the valid anonymous/new-Context route. Customer identity and destination remain separate decisions; changing Customer invalidates the previous destination; supplement requires a same-Customer eligible Context and expected revision.
- The Review routing model is transient and does not enter the local Working State, IndexedDB session records or Realtime events. The anonymous Review state does not create a blank Customer profile and does not enable Commit.
- Existing Customer lookup/new-Customer resolution/supplement UI is not yet implemented. The current DEV Supabase project has no public Customer or Hamper tables after its clean-slate migration; Cloudflare DEV currently has no D1 database and its existing Workers do not bind D1. No authoritative Customer/Context read API is available.
- Continue with the R4 provider/read-contract proof. No D1 creation, Supabase schema change, Worker deployment, remote Save, Picked List or Production mutation is authorized by this checkpoint.

## R2 duplicate-tab ownership invariant — 2026-12-30

The browser may clone `sessionStorage` when a tab is duplicated. Runtime must therefore not treat a stored writer ID as unique by itself. The active document claims an origin-wide Web Lock for that ID; a duplicate receives a fresh ID before persistence/resume. IndexedDB lease checks remain the final write guard. Same-tab reload should reacquire the stored ID after unload releases the lock. Browsers without Web Locks use a fresh per-document ID and may require explicit checkpoint recovery. R2 remains open until a real cloned-sessionStorage browser test passes on exact-head CI.


## 15. R4 architecture baseline — frontend-first / free-first (2026-12-30)

The R4 provider allocation is now defined in [HMP-R4-FREE-FIRST-ARCHITECTURE.md](./HMP-R4-FREE-FIRST-ARCHITECTURE.md). Supabase Postgres is the single authoritative committed Hamper aggregate store; the PWA remains the local execution and unsaved Working State plane; existing Cloudflare Workers/R2 continue identity-profile and snapshot responsibilities. No second Hamper write owner is introduced.

R4 remains an architecture/security proof slice, not a claim that Customer schema or Save is already live. Customer PII and phone matching, atomic transaction/CAS/idempotency, Realtime private authorization/recovery, backup/restore and whole-RetailOS Free quota evidence must pass before R5 schema and remote Save implementation.
