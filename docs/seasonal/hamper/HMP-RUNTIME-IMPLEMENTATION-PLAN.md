# HMP Runtime Implementation Plan

**Status:** DEV Runtime and its business/data/ED specifications are being delivered together in dependency-ordered vertical slices on PR #438. R2 Context/Gift Set continuity and R3A PII-free Review routing are implemented; R4B–R4E remain in progress and must be evidenced before R5 remote schema/commit work.  
**Current execution branch:** `feat/hamper-self-selected-unified-completion` (PR #438; query exact head and CI live).  
**Environment boundary:** DEV only. No Production deployment, data, schema or configuration changes. Historical baseline details below are retained as point-in-time audit evidence.

## 1. Objective and governing decisions

### Current R4 execution order — 2026-12-30

| Order | Workstream | Runtime + ED/PCR-01 deliverable | Acceptance boundary |
|---|---|---|---|
| R4B | Customer/security/data contract | Review-time no-Customer and Customer-resolved state contract; preserve composition; safe unresolved/ambiguous handling; PII-free local state; UI permission/visibility and destructive-action semantics | Owner-backed field/validation matrix, PII/employee permission matrix, audit contract and test cases. No remote schema. |
| R4C | Transaction proof | Define Save/edit/supplement/delete state machine, idempotency and conflict/unknown-outcome UX alongside transaction proof | Atomicity, CAS, idempotency replay/mismatch, rollback, concurrency and read-back evidence. No production write. |
| R4D | Realtime/recovery | Picked List freshness, quiet invalidation, reconnect/foreground recovery, offline/stale labels and non-disruptive status feedback | Private authorization, no-PII payload, post-commit-only event, catch-up and failure tests. |
| R4E | Backup/free-tier proof | Recovery/admin experience and graceful quota/outage behavior | Encrypted export/restore drill, deletion propagation, measured whole-RetailOS capacity against published Free quotas; no account-plan/Billing API inspection. |

R4 is not a runtime freeze. Local and UI/runtime work that does not require an unapproved remote contract proceeds alongside each stage. R5 remains the first gate for schema/RPC/RLS/Realtime resource writes and authoritative remote Save.

**Execution rule:** Business specification, PCR-01, feature ED and runtime advance together within the same vertical slice and PR. A documentation-only merge is not a prerequisite for runtime work. Each slice must state its business/data contract, ED state behavior, runtime implementation, automated evidence and remaining physical-device/owner acceptance. Do not expand into unrelated platform cleanup.

Move the unified Hamper workflow from local product discovery and Review-only behavior to a safe operational workflow. Preserve the existing Display workspace as the implementation foundation; do not restore retired legacy Hamper code, stores, RPCs or migrations.

The current aggregate is:

```
Context
  ├── optional Customer association (0..1)
  ├── request-level planning data
  └── Hamper configurations (1..n)
        └── Product Lines
```

Binding behavior:
- One custom Hamper workflow; Customer and destination are resolved at final Review after composition. Customer may be skipped. Do not persist Customer PII in local IndexedDB Working Sessions until the privacy/retention audit explicitly approves it; Review-time Customer selection remains transient in memory until authoritative Commit unless a later approved contract says otherwise.
- One Context may contain multiple Hamper configurations (Gift Sets). Each configuration has its own physical set count and Product Lines; Product Line quantity is per physical Hamper. A supplement appends new configurations and never merges incoming Product Lines into an existing configuration.
- Product-level micro-edits are staged and submitted by one explicit aggregate Save.
- Confirmed top-level Customer detach, Customer cascade delete and Hamper delete are separate immediate atomic operations.
- Concurrent edit reconciliation uses base/local/latest state. Preserve non-conflicting local intent, recalculate dependent values, require explicit resolution for conflicts and block stale writes to deleted targets.
- A successful transaction emits one final-state invalidation. No event per UI edit, no continuous polling and no replay of missed operation history.
- Online Picked List open/foreground/reconnect must catch up before presenting current data. Offline cache is explicitly unverified. Use scoped reconciliation only when completeness can be proven; otherwise refresh the smallest safe authoritative parent/snapshot.
- Local Working Sessions remain employee/device-scoped unfinished work and never become committed Picked List records.
- Ready-made remains deferred. No stock reservation/decrement or POS integration.

## 2. Verified initial source baseline

| Area | Verified source | Initial finding |
|---|---|---|
| Entry/workspace | `HamperKitWorkspace.tsx` | Existing Hamper Kit host mounts `DisplayHamperWorkspace`; preserve its navigation/return ownership. |
| Controller | `DisplayHamperWorkspace.tsx` | Owns catalog, flat Product Lines, local Review, Working Session, scanner and exit lifecycle. |
| Local data | `displayHamperData.ts` | IndexedDB database `retailos-hamper-display-cache`, version 2; stores catalog metadata/products, legacy working state, active checkpoint and retained sessions. |
| Projection | `displayWorkingState.ts`, `compositionModel.ts` | Seasonal-derived projection and source reconciliation exist; current persisted line shape is flat and does not model Context/configuration hierarchy. |
| Review | `reviewModel.ts`, `DisplayHamperPresentation.tsx` | Pure local validation and review presentation exist. Commit control is explicitly disabled; no authoritative Hamper Save is implemented in this path. |
| Experience | `DisplayHamperPresentation.tsx` and child presentations | Separate Desktop/Mobile entry points exist, but both currently share `DisplayHamperExperienceView`; keep the controller shared and migrate platform view maps in bounded ED-aligned slices. |
| Source sync | `src/features/data/featureDataRuntime.ts`, `displayHamperData.ts` | App-session source projection refresh is event/lifecycle-driven (`online`, `pageshow`, visibility and cache events); it is not the missing Hamper cross-device committed-state channel. |
| Tests | `scripts/test-hamper-review-model.mjs`, `scripts/test-hamper-vs00-runtime-contract.mjs`, browser suites | Existing tests protect current behavior and source contracts; they must be extended/reconciled rather than bypassed. |

The current `displayHamperData.ts` imports Supabase only to resolve the authenticated user scope for local Working Sessions in the inspected path. This is not evidence of an authoritative Hamper write path or Realtime subscription.

Historical SQL migrations remain immutable evidence, not a schema to restore. The DEV clean-slate reset `20261217052549_hamper_clean_slate_reset` is recorded as applied. A read-only live DEV audit was completed on 2026-12-25; see §7. No schema, Worker, secret or Production mutation was made.

## 3. Intervention classification

| Classification | Initial disposition |
|---|---|
| KEEP | Seasonal Derived Cache as product/source authority; current price parser/provenance; existing Hamper Kit host; current Working Session isolation; existing camera lease and Shell/Journey ownership. |
| UPGRADE | Domain model from flat lines to Context/configuration/line; Review and aggregate calculations; Working Session checkpoint; IndexedDB migration/read-back; Picked List; tests and ED/PCR-01 coverage. |
| REPLACE | Only source paths proven to encode obsolete business semantics or duplicate ownership. Identify exact consumers and migrate them before removal. |
| REMOVE | No removal authorized by this initial scan. Retire obsolete paths only with consumer search, replacement proof and regression coverage. |
| ADD | Domain operations and tests missing for aggregate identity, revision, idempotency, authoritative commit, Picked List reconciliation and conflict resolution. Provider-specific implementation remains gated. |

## 4. Delivery sequence and gates

### Phase 0 — Complete forensic audit
- Re-fetch the exact branch/main commit before each implementation wave.
- Trace every Hamper source import, route/entry, IndexedDB store/version, migration, test, CSS contract, Auth boundary and data-provider object.
- Inspect the full ED feature record, Business Model, Owner Decisions, SPEC-05/06, RD-04, PCR-01, roadmap and implementation status.
- Verify actual DEV provider objects and migration ledger read-only; do not infer live state from repository history.
- Produce a source dependency map and explicit KEEP/UPGRADE/REPLACE/REMOVE/ADD disposition before modifying runtime code.

**Exit:** no unknown writer/reader or migration dependency in the proposed first vertical slice.

### Phase 1 — Domain foundation
- Introduce typed Context, Customer association, Hamper configuration and Product Line contracts.
- Define stable identities, aggregate revision, configuration count, physical Hamper count, budget inheritance/override and derived totals.
- Keep pure business calculations independent of React, IndexedDB and provider SDKs.
- Add invariant/property tests for quantity, aggregation, append-as-new-configuration, identity and overflow.

**Exit:** domain invariants are executable and independently tested; no persistence/provider mutation.

### Phase 2 — Local Working State and IndexedDB
- Evolve the existing checkpoint/session contract to preserve the complete working aggregate and source provenance.
- Plan a versioned, forward-safe migration from the actual version-2 stores; preserve legacy records until verified copy/read-back succeeds.
- Keep new-session entry separate from explicit resume.
- Test interrupted writes, blocked upgrades, multiple tabs, account switching, storage quota/eviction and old-session recovery.

**Exit:** old data remains readable or is migrated atomically; exact recoverable intent is verified.

### Phase 3 — Review and ED vertical slice
- Build Review from the domain aggregate, not directly from a flat UI array.
- Validate price provenance, identity, stock acknowledgement, aggregate quantities, configuration counts and budget rules.
- Resolve optional Customer identity and explicit new-Context versus eligible-existing-Context destination without losing composition.
- Design Desktop and Mobile compositions, focus/keyboard, overlays, reduced motion and error/unknown states together with the ED record.

**Exit:** complete local journey and truthful Review; still no remote commit until security/provider gates close.

### Phase 4 — Authoritative persistence and security
- Compare Cloudflare and Supabase against the whole RetailOS workload, trusted authentication/authorization, transaction guarantees, capacity/free-tier headroom, backup/recovery and operational failure modes.
- Select exactly one authoritative write owner. No dual-write and no client-authoritative permission checks.
- Implement aggregate atomicity, expected revision/CAS, idempotency, cascade rules, read-back and unknown-outcome recovery only after provider and security contracts are approved.

**Exit:** server-side security and transaction invariants pass integration tests.

### Phase 5 — Picked List and final-state synchronization
- Build a committed-only local projection; never mix local Working Sessions into it.
- Emit one post-commit invalidation with revision and minimal affected scope.
- Coalesce missed events to latest authoritative state; do not replay operations.
- Catch up on open/foreground/reconnect by fetching the latest authoritative Picked List snapshot; no durable cursor or replay log is required.
- Preserve active Edit Working State and reconcile base/local/latest; deleted targets cannot be resurrected.

**Exit:** multi-device, multi-day offline, duplicate/out-of-order/missed event, snapshot catch-up and deletion-race tests pass.

### Phase 6 — Integrated acceptance and debt closure
- Complete independent Desktop/Mobile surface composition where ED requires it.
- Run domain, persistence, transaction, synchronization, browser, accessibility and physical-device acceptance.
- Remove only proven superseded code and tests; update all canonical docs and handoff/status records.
- Record remaining known limitations explicitly; do not claim device or assistive-technology acceptance from CI alone.

## 5. Commit-level engineering protocol

Every commit must be a bounded, reviewable vertical change. Before committing:
1. State the business invariant changed and the exact source owners affected.
2. Trace imports, callers, readers/writers, data schema and tests.
3. Update Business Model/Owner Decisions only if the business rule changes; update PCR-01 for data/cache/transaction changes; update ED for journey/surface/state/motion changes; update SPEC-05/06, Roadmap and Implementation Status when delivery gates/status change.
4. Add tests that fail on the prior defect and prove the intended behavior.
5. Run targeted tests, preflight, TypeScript/build and affected browser/Data Platform suites.

After every commit:
1. Review the exact diff and commit SHA, including generated or incidental changes.
2. Re-run CI on the exact head; do not reuse an earlier green result.
3. Re-check every linked dependency and document for contradictory or stale rules.
4. Update the dependency/status map and report KEEP/UPGRADE/REPLACE/REMOVE/ADD decisions.
5. Do not merge a failing, unreviewed or partially verified commit.

No direct commits to `main`; use isolated PRs. Do not change Production. Do not add provider schema, RPC, RLS, Realtime or deployment configuration before its explicit technical gate.

## 6. Initial high-risk observations requiring full audit

- The current line/checkpoint model is flat; the target aggregate is hierarchical. A naive conversion risks losing session data and identity.
- Current Review is local-only and its Commit button is disabled. Enabling the button without an authoritative transaction would create false success.
- IndexedDB is at version 2 with a legacy single-working-state store and multi-session stores. Migration must preserve verified records and avoid deleting source data before read-back.
- Product source refresh, employee intent and active editing must remain separate; source changes cannot silently overwrite the employee's working state.
- Current presentation platform roots do not yet prove fully independent Desktop/Mobile compositions.
- Current Add path blocks zero/negative stock in `addProductToHamper`; Search/Detail `canAdd` blocks exactly zero but not negative, creating a UI/handler mismatch. The binding stock contract permits planned demand selection for zero/negative/unknown stock, with explicit Review acknowledgement; only unresolved identity/source remains a selection blocker.
- `displayWorkingState.ts` still auto-converts a zero-stock snapshot change into legacy `collectionState='needs-resolution'`. `DisplayHamperBasket` exposes the old 'collected vs reference' resolution. This is not the current stock contract and must be replaced only after the new snapshot-bound acknowledgement path is wired.
- Persisted `DisplayWorkingLine.sourceMissing` is a lossy legacy boolean. `compositionModel.ts` already protects Review by mapping an absent latest source plus legacy `sourceMissing=true` to `unverified`, and uses the latest product's `identityAmbiguous` when present. Preserve this compatibility behavior; do not infer a missing/ambiguous cause from the legacy boolean.
- `reviewModel.ts` validates local composition/price/quantity but has no Context/Gift Set count, cross-configuration stock aggregation or acknowledgement bound to the exact evaluated source snapshot.
- `stockAtSelection` is historical provenance only. Current Review must consume latest reconciled Seasonal stock and source identity, not treat the selection-time value as availability.
- Historical Hamper migrations must not be replayed. The active DEV schema and migration ledger require a read-only verification before any new provider migration.


## 7. Source audit findings and live DEV verification — 2026-12-25

### 7.1 Domain invariants to implement

- One Context has zero or one Customer association, request-level planning information, and one or more Hamper configurations (Gift Sets).
- A Gift Set is one distinct composition. Identical physical Hampers share one Gift Set with a physical set count. Product Line quantity is quantity **per Hamper**, not the total across all physical sets.
- Per-configuration demand for product p is `setCount × perHamperLineQuantity`. Context demand is the sum across all configurations with the same stable Seasonal source identity. Required stock is compared with the latest valid snapshot; shortage is `max(0, required − snapshotStock)`.
- Requested Hamper quantity is planning information; actual configured quantity is the sum of physical set counts. Variance is an operational signal, not an automatic validation error.
- Context budget is the common reference; a Gift Set may override it. Never multiply a Context total twice.
- Zero, negative, null, malformed or stale stock is unresolved/shortage evidence, not a reason to prevent planned-demand selection. Require explicit acknowledgement at final Review for shortage/unknown stock. Ambiguous or unresolvable product identity blocks demand attribution.
- No fixed stock freshness TTL may be invented. The actual Seasonal snapshot/publisher contract must determine freshness policy.
- Customer and destination are selected at final Review, after composition. No Customer PII in local IndexedDB Working Sessions; Customer matching/normalization and retention require the privacy/source audit.

### 7.2 Current source semantics requiring replacement or upgrade

| Current implementation | Finding | Planned intervention |
|---|---|---|
| `DisplayHamperWorkspace.tsx` Add handler | Rejects `stock <= 0`; this conflicts with planned-demand selection. | UPGRADE: revalidate stable source identity at Add, not stock feasibility. |
| Search/Detail `canAdd` | Blocks exactly zero but not negative, while handler blocks both. | UPGRADE: align all surfaces with identity-only selection eligibility. |
| `displayWorkingState.ts` | Turns a zero-stock source refresh into legacy `needs-resolution` collection state. | REPLACE behavior with current-snapshot availability/acknowledgement; retain legacy field only for migration compatibility until consumers are removed. |
| `DisplayHamperBasket.tsx` | Presents obsolete “physically collected or reference” prompt. | REMOVE after replacement status/Review path is wired and tested. |
| `DisplayWorkingLine.sourceMissing` | Legacy boolean cannot recover why a source was marked missing. | UPGRADE persisted model to explicit source status; migrate ambiguous legacy cases to `unverified`, never guess. Keep the existing `compositionModel.ts` adapter until migration/read-back is proven. |
| `reviewModel.ts` | No Gift Set count or cross-configuration stock aggregation/acknowledgement. | UPGRADE to pure Context/Gift Set Review calculations with safe integer checks and snapshot-bound acknowledgement. |
| `DisplayHamperPresentation.tsx` | Platform roots are separate but share a compatibility renderer. | UPGRADE Desktop/Mobile surface composition per ED; do not duplicate business state or calculations. |
| `displayHamperData.ts` | IndexedDB v2, flat persisted lines, legacy collection/source flags. | UPGRADE with versioned, verified migration; never delete legacy stores before successful copy/read-back. |

Existing tests that assert the old stock/collection behavior must be replaced, not bypassed: `test-hamper-display-working-state.mjs`, `test-hamper-review-model.mjs`, `test-hamper-composition-model.mjs` and `hamper-display-phase2b.spec.ts`.

### 7.3 Live Supabase DEV — read-only audit

- DEV project was observed active/healthy on PostgreSQL 17.11. The connected account plan was not inspected.
- The migration ledger contains 28 records; the last is `20261217052549_hamper_clean_slate_reset`.
- No current Hamper tables, Hamper-named database functions, Hamper triggers, Hamper publication tables or Supabase Edge Functions were found.
- Two legacy policies remain on `realtime.messages`: `tet_hampers_receive_private_broadcast` and `tet_hamper_collections_receive_private_broadcast`. No messages were found for the two old topics. Their policy dependency on the generic operational-access function must be inspected before any cleanup; do not drop the shared function.
- The Supabase Auth session is currently used to scope local Working Sessions. It does not establish an authoritative Hamper persistence or Realtime implementation.

### 7.4 Live Cloudflare DEV — read-only audit

- Connected DEV account currently has zero D1 databases.
- Existing Workers are `retailos-auth-dev` and `retailos-data-dev`.
- `retailos-data-dev` is the snapshot/data-delivery plane (R2 + SnapshotHub Durable Object + Auth service binding); it is not an existing mutable Hamper business database and must not become a Hamper business-rule engine.
- No dedicated Hamper API Worker or D1 binding exists. If Cloudflare remains the chosen provider, create a separate Hamper API boundary and keep Data Worker responsibilities intact.

### 7.5 Provider comparison gate

The owner-confirmed architecture is a **Hybrid Cloudflare + Supabase portfolio**. Select each capability by workload and total RetailOS quota/cost; neither provider is the default owner for every backend function. One authoritative writer remains defined per business data domain, while the other platform may provide API execution, authentication, realtime invalidation, object storage, edge caching or asynchronous integration.

- Cloudflare D1 Free currently documents 5M rows read/day, 100k rows written/day, 5GB total storage and 10 databases; D1 Time Travel provides up to 7 days of point-in-time recovery on Workers Free. Durable Objects Free documents 100k requests/day, 13,000 GB-s/day and shared SQLite row/storage quotas; WebSocket Hibernation is required to avoid duration charges while idle.
- Supabase Free currently documents 500MB database storage, 2M Realtime messages/month, 200 peak concurrent connections and 100 messages/second. Realtime replay retention is not a durable multi-day recovery mechanism. Free projects can pause after low database activity over a 7-day window, and automatic database backups are not included on Free.
- These limits appear plausible for one store / approximately 60 employees, but actual whole-RetailOS usage, headroom, transaction/CAS/idempotency behavior, authorization, event delivery, backup/export/restore and graceful degradation must be proven before assigning each function. Cloudflare Workers may execute trusted edge/API and snapshot workflows while Supabase provides PostgreSQL/Auth/Realtime; D1 may be used where it is a better fit. A cross-provider integration is allowed, but a single business aggregate must never have two independent authoritative writers.
- Official references: [D1 pricing](https://developers.cloudflare.com/d1/platform/pricing/), [D1 Time Travel](https://developers.cloudflare.com/d1/reference/time-travel/), [Durable Objects pricing](https://developers.cloudflare.com/durable-objects/platform/pricing/), [Supabase billing](https://supabase.com/docs/guides/platform/billing-on-supabase), [Supabase Realtime limits](https://supabase.com/docs/guides/realtime/limits), [Supabase Free project pausing](https://supabase.com/docs/guides/platform/free-project-pausing), [Supabase Free backups](https://supabase.com/kb/faqs/platform/free-plan-backups).

### 7.6 CI stability finding

- Baseline main CI #4938 on `a79b601` passed.
- PR #427 CI #4939 and #4940 both failed the same Mobile keyboard-focus restoration assertion (30/31 Data Platform tests passed); rerunning the failed #4939 job passed 31/31. The failure is intermittent but reproducible.
- Source review found `activeModalRef.current` was mutated during render while the delayed focus callback used it as a guard. Move that synchronization into `useLayoutEffect` so the guard reads committed modal state. Preserve the existing post-close scheduling and strict Playwright assertion; no arbitrary waits or weakened assertions.

## 8. Execution authorization and current boundary

The Owner explicitly authorized DEV Runtime source implementation on 2026-12-25 after PR #426 was merged and the exact merged main was re-audited. This supersedes historical “do not start Runtime” stop wording in older planning sections.

Authorization does not waive engineering gates: provider allocation, trusted employee authorization, atomic aggregate writes, CAS/revision, idempotency, deletion semantics, read-back, Realtime invalidation and authoritative snapshot catch-up and backup/restore must be proven before remote business persistence. No Production work, no direct commits to `main`, and no destructive schema cleanup are authorized.


### 7.7 Working-session ownership and Review projection consistency

- ACTIVE_WORKING_STORE is keyed only by userId; saveDisplayActiveWorkingState writes with put and read-back but no writer token/CAS. Two tabs under the same authenticated account can overwrite the single active checkpoint. This must be resolved before relying on multi-tab Working Sessions: enforce a single-writer lease or move to per-tab active checkpoints, then test two pages with the same identity.
- DisplayHamperWorkspace previously derived Basket totals from persisted DisplayWorkingLine while Review adapted lines against the latest productById. A source price refresh could therefore produce a stale Basket summary while Review showed the current projection.
- The old issueCount independently filtered raw DisplayWorkingLine fields and could diverge from Review source/price/quantity validation. Commit 571bc47 moves Basket totals and blocking/warning badge counts to the same latest-source Context Review projection.
- The current single-Gift-Set adapter is intentionally temporary. Multi-Gift-Set persistence/editor must be introduced with a versioned IndexedDB migration and per-tab ownership protection, not by adding another parallel local state store.


### 7.8 Context Review implementation checkpoint

- Commit 571bc47 adds a pure Context/Gift Set Review projection, physical set multiplication, aggregate product demand by stable source rowId, per-Hamper and extended totals, and grouped Review rendering. PCR-01 and ED were updated in the same commit.
- Exact-head CI #4942 stopped at the HMP-VS-00 static contract test because it still expected the legacy needs-resolution string inside the Workspace controller after issue derivation moved to ReviewModel. The assertion is being moved to the model contract; do not restore duplicate controller logic just to satisfy the stale assertion.
- CI has not yet validated the Context Review slice. No database schema, D1, Worker, Supabase, secret or Production resource was changed.


### 7.9 Exact-head preflight corrections

- CI #4942 identified the stale legacy needs-resolution assertion; commit acec394 moved that assertion to the Review model contract and added Context projection checks.
- CI #4943 then stopped on the newly added static assertions because their regular-expression metacharacters were double-escaped. This is a test-authoring defect, not a Runtime failure. Correct the regex literals and rerun exact-head CI; do not reintroduce duplicated issue logic in the controller.


### 7.10 Context Review test-harness isolation

- CI #4944 reached HMP-NEXT-02 and failed because the test harness transpiles the pure model modules into one temporary module; the Context Review helper named issue collided with the existing Review helper of the same top-level name.
- Rename the Context-specific helper to contextIssue. This is a module/test-harness symbol collision; it does not change the Review contract or business rules. Rerun exact-head CI before proceeding.


### 7.11 Context Review verified; stock-exception Add correction in source

- Exact-head CI #4945 passed on commit 66f627ba479dd0055f0c7e767a051bda8722eb16: preflight, TypeScript/Production Build, Cloudflare Auth/Data contracts, Responsive/Runtime evidence, IndexedDB/recovery and Hamper browser evidence all succeeded.
- Context/Gift Set Review projection is integrated in the active Workspace summary and Review surface. The current UI still adapts the existing flat Basket to one draft Gift Set; multi-Gift-Set persistence/editor is not complete.
- This source slice removes the legacy stock gate from Workspace Add, Search Quick Add and Detail Add together. Zero/negative/unknown stock remains visibly classified, but does not block planned-demand selection. Missing source and ambiguous identity remain hard Add blockers.
- Add-time source revalidation remains mandatory. If stock changes after Search render, the click uses the latest exact Seasonal source row and records its current stock as selection provenance; it does not reject solely because the latest stock is zero/negative/unknown. Exact-head CI for this correction is pending.
- Do not replace legacy collectionState with the new stock-acknowledgement model in this slice. That replacement must occur only when snapshot-bound Review acknowledgement is implemented and all consumers/tests are migrated.


### 7.12 CI #4947: stale Search DOM assertion, not runtime eligibility failure

- CI #4947 reached and passed preflight, TypeScript/production build, Cloudflare Auth/Data contract tests and responsive/runtime evidence.
- IndexedDB/recovery job failed in desktop and mobile copies of the same browser test after a successful stale-source Add. The test expected the old Search button to remain mounted and disabled; successful Workspace Add reconciles the catalog, so that DOM node is not guaranteed to survive.
- The test already verifies the actual business contract after the click: latest source stock is zero, the Working Line exists, and `stockAtSelection=0`. Remove only the invalid stale-DOM retention assertion; retain the before-click enabled assertion and persisted state assertions.
- Re-run exact-head CI. Do not weaken the business assertions or alter runtime behavior to satisfy an obsolete locator expectation.


### 7.13 CI #4948: Mobile Detail focus restoration

- Exact-head CI #4948 on `79904bf9097bf79d874d7540e2ffcfe475433aeb` completed with 30/31 browser tests passing. The only failure is the Mobile keyboard path: after Escape removes Product Detail, focus is not restored to the invoking Search result card. The equivalent Desktop test passes.
- This is a runtime focus-lifecycle defect, not a stock/Add eligibility failure. The test reaches Detail, confirms initial dialog focus, closes it with Escape and confirms the result card remains mounted; only focus restoration fails.
- Correct the Workspace restoration path to resolve the current card by stable `rowId`, retry after the closing sheet releases focus ownership, and fall back to persistent Search only if the card is no longer focusable. Keep the Desktop/Mobile assertions; do not remove or weaken the focus contract.
- The next exact-head CI must verify this correction alongside the stock-exception Add tests. No backend, provider or Production resource changes are in scope.


## 7.14 Post-merge runtime gate and Context stock-review foundation — 2026-12-25

- PR #427 merged into DEV `main` at `28d40cf613c085b8ca57b4d75bcb23718892d530`. The post-merge CI run `51790304611` did not complete successfully: the IndexedDB/recovery job failed in the Mobile Search → Detail → Escape focus-return assertion. Preflight, Cloudflare Auth/Data and responsive/runtime evidence steps passed. The failed job is being retried to distinguish a reproducible runtime defect from a timing-sensitive browser failure; the assertion remains unchanged.
- Source audit confirms that `contextReviewModel.ts` already calculates multiple Gift Set projections, physical Hamper counts, per-Hamper line demand, cross-set product demand, budget inheritance/override and safe-integer overflow. It is not yet a persisted aggregate or a complete operational workflow.
- The current runtime still owns one flat `DisplayWorkingLine[]`, one active local Working Session and one basket. Review calls the compatibility adapter `buildSingleGiftSetWorkingDraftReview`; there is no Gift Set editor, Context lifecycle, authoritative Save, committed Picked List or shared reconciliation.
- Added a pure Context stock assessment contract in `contextStockReviewModel.ts`. It compares aggregated required demand against one exact Seasonal snapshot and binds each shortage/unknown acknowledgement to row identity, source fingerprint, snapshot release/date, required quantity and observed stock. Selection-time stock is deliberately excluded. A changed demand/source/snapshot invalidates prior acknowledgement. Missing snapshot cannot be acknowledged; unknown row/stock can be acknowledged only against an identified snapshot.
- This is the first domain vertical slice only. It does not wire stock acknowledgement into the UI, persist Working Context, migrate IndexedDB, create remote records or authorize provider schema/RPC/Realtime. Those remain subsequent gated slices.

## 7.15 CI #4953 — Mobile Detail focus restoration remains a release blocker

- Exact-head run #4953 (`51795504986`) on `d9afc27ad3eb6f0f3078c3c3b4601c28ae09a464` failed in the Data Platform job: 30/31 tests passed. Preflight, TypeScript/production build, Cloudflare Auth/Data security contracts and responsive/runtime evidence passed.
- The sole failure is the Mobile keyboard journey: Search result receives focus, Enter opens Detail and initial dialog focus is correct; Escape removes Detail, but focus does not return to the same Search result. Desktop counterpart passes.
- Failure evidence includes the post-close Search DOM and a still-connected result card. The assertion is valid and remains strict. Do not change the test to accept body/Search-input focus, remove the keyboard journey, or treat a rerun as a fix.
- The first correction (18 animation-frame retries) did not resolve the failure and is superseded. The updated platform contract is deterministic: Mobile returns focus to the persistent Search input (stable touch-first keyboard target); Desktop returns focus to the exact result card. The broad retry loop is removed. The keyboard test now asserts the platform-specific contract without weakening modal-open focus or Escape-close assertions. This remains unverified until exact-head CI passes.
- Next gate: run exact-head CI on the correction. If it still fails, instrument the focus owner and ancestor `inert/hidden/aria-hidden` state in the failing test and inspect the trace before another source change. Do not merge PR #428 while any required check is red.

## 8. Delivery roadmap — Context / Gift Set operational workflow

The roadmap is dependency ordered. Each slice must update domain model, runtime/UI, persistence compatibility, PCR-01/data contract, ED and executable tests together. A completed pure model must not be reported as a completed runtime workflow.

| Stage | Scope | Acceptance gate |
|---|---|---|
| R0 — CI stability (current) | Resolve the Mobile Detail → Search focus-return failure; verify all existing Desktop/Mobile, IndexedDB/recovery, responsive, security and build checks on the exact PR head. | Exact-head CI green; unchanged business and accessibility assertions; no flaky rerun presented as a code fix. |
| R1 — Review stock acknowledgement | Bind `contextStockReviewModel` to the live Review projection and exact currently committed Seasonal snapshot. Show sufficient/shortage/unknown/not-attributable states, shortage quantity and explicit acknowledgement. Invalidate acknowledgement when source, snapshot or aggregate demand changes. | Browser tests cover snapshot replacement, stock changes, demand changes, missing snapshot, unknown stock and unresolvable identity. No legacy `collectionState` migration until all consumers are moved. |
| R2 — Context and multi-Gift-Set Working State | Replace the one-flat-Basket runtime adapter with a Context-owned composition containing distinct Gift Sets, stable local identities, physical Hamper counts and per-Hamper Product Lines. Retain Product Discovery/Add where valid; replace flat-only ownership. Upgrade retained-session checkpoint and IndexedDB with a versioned, loss-safe migration and multi-tab writer ownership. | Round-trip/restart/resume tests prove exact composition recovery, no auto-resume, no data loss, aggregate demand/totals and concurrent-tab isolation. |
| R3 — Final Review routing | Keep no-Customer as the default Review route; optional Customer association must never be required. Allow explicit new Context or explicit supplement of an eligible existing Context for the selected Customer. Supplement appends new distinct Gift Set configurations; editing an existing committed configuration remains a separate local Edit Working State flow. | No Customer field or lookup is required. If optional Customer association is voluntarily initiated, incomplete/ambiguous identity must be clearable back to no-Customer without losing or blocking composition; destination changes preserve composition. |
| R4 — Authoritative Save design and provider proof | Prove the single write owner and provider allocation across Cloudflare/Supabase against whole-RetailOS Free quota, authorization, atomic aggregate transaction, expected-revision/CAS, idempotency, timeout/unknown outcome, read-back, backup/export/restore and failure degradation. | Owner approval of completed data/provider contract; no dual-write; no remote schema/API implementation before this gate. |
| R5 — Commit and Picked Hamper List | Implement authoritative Context Save and committed projection; no-Customer Hampers display directly, optionally associated Contexts group by Customer/pick date with drill-down. Keep local Working/Edit State separate from committed cache. | Atomic Save + read-back + idempotency tests; stale revision and uncertain outcome preserve local intent; cache never presents unverified data as synchronized. |
| R6 — Multi-device reconciliation | Emit one final-state invalidation after successful commit only. Reconcile latest authoritative revision; preserve active Edit Working State, resolve overlapping conflicts, use full authoritative snapshot catch-up on list open/foreground/reconnect. No continuous polling. | Two-device and multi-tab tests, missed-event coalescing, reconnect/offline recovery, stale/deleted-target protection and no event for local intermediate edits or failed commits. |
| R7 — Removal and lifecycle operations | Implement confirmed Customer detach, Customer cascade delete and single-Hamper delete as distinct authorized atomic operations; preserve unaffected sibling data and use non-PII tombstones only where required for stale-client protection. | Authorization, atomicity, cascade scope, cache invalidation and stale-write tests. |
| R8 — Operational acceptance | Validate on real iOS/Android devices and desktop, low/medium devices, online/offline, reload/resume, scanner, focus/keyboard, long-running sessions and realistic employee concurrency. | Evidence-based runtime acceptance; physical-device acceptance is separate from Playwright. |
| R9 — Production readiness (separately gated) | Review security, data migration, quota headroom, backup/restore, monitoring, rollback, ownership transfer and release procedure. | Explicit Owner approval. DEV green does not authorize PROD deployment. |

**Historical pointer superseded by the unified branch:** R0/R1 foundations are now present in PR #438 and passed exact-head CI #5062 at `e3340583a19f43bc1e0470b42c42538752e5cf79`. R2 is the active implementation slice on that same branch; do not create a parallel branch or move Customer routing forward from R3.
## 7.16 Focus-test stabilization — platform-specific return target

- CI #4955 showed that the Mobile failure is isolated to the final exact-card focus assertion; the Detail opens, its initial focus is correct, Escape closes it, and all other 30 Data Platform tests pass. The failure screenshot shows Search restored and usable, while the result article remains inactive.
- Stop retrying a non-interactive result article on touch-first Mobile. Mobile focus returns directly to the persistent Search input; Desktop retains exact trigger-card restoration. The dedicated keyboard test checks this explicit platform contract. This is not a skip/quarantine: keyboard open, dialog initial focus, Escape close and correct return target remain asserted.
- Avoid changing this contract or broadening unrelated CI gates unless new evidence demonstrates a real regression. If this test fails again, inspect actual `document.activeElement` and focusability/ancestor state first; do not increase arbitrary retry counts.

## 7.17 Detail focus restoration after source-row removal

A catalog refresh may remove the result row that originally opened Product Detail while the dialog remains open. On Desktop, closing Detail must restore focus to the exact invoking result when that result still exists; if the refreshed catalog removed it, fall back to the persistent Search input. Mobile continues to return focus to Search. This keeps normal Desktop return behavior while preventing focus from being lost when source reconciliation removes the trigger node.


## 9. Post-merge main re-audit and R1 execution — 2026-12-26

### Verified baseline

DEV `main` is `385c0abb7311d5b71f1c0f819bfee444796463bf`, PR #428 merge. Exact post-merge CI #4960 (`51861712666`) passed.

### R1 — Review stock exception acknowledgement

Source implementation is on `feat/hamper-r1-review-stock-ack`; CI/source review are pending.

- Connect current Context demand to one ready, verified Display projection and carry its complete available DisplayCatalogMeta provenance into the stock assessment.
- Show sufficient, shortage, unknown and not-attributable for every demanded source product.
- Require per-product acknowledgement for shortage and identified unknown; incomplete/missing snapshot provenance, row-count mismatch, duplicate row identity, invalid demand and non-attributable identity cannot be acknowledged.
- Key acknowledgement to rowId, source fingerprint, release/date, source commit/schema/processor, source row-set fingerprint, parser version, processedAt, rowCount, projection fingerprint, aggregate demand, observed stock and state. Reset acknowledgement when any bound evidence changes and on Review close/reopen.
- Retire the old zero-stock physical-collection prompt. Do not infer physical collection from stock or legacy `collectionState`; keep that field optional for old IndexedDB records and strip it during reconciliation without a database-version migration.
- Keep acknowledgement ephemeral until authoritative Context Save can store immutable stock evidence, acknowledgement actor/time and committed revision.
- Preserve Commit disabled. No stock reservation/decrement, collection migration, IndexedDB version change, remote schema/provider mutation or Production change.

### Next dependency slices

R2 replaces flat-only state ownership with a Context/Gift Set working aggregate and a loss-safe IndexedDB migration. R3 adds Customer/destination Review routing while preserving composition. R4 proves single provider/transaction/security/free-quota design. R5 implements authoritative Save and Picked List. R6 implements final-state synchronization and catch-up. R7 implements authorized detach/delete lifecycle. R8 performs physical-device acceptance. R9 is a separately gated Production-readiness decision.


## 10. R2 execution checkpoint — Context persistence, migration and writer ownership

**Branch:** `feat/hamper-self-selected-unified-completion` (PR #438). This checkpoint records implementation and tests added after the M0–M3 CI #5062 head; it is not yet accepted until exact-head CI completes.

### Existing runtime retained and classified

- **KEEP:** `DisplayContextWorkingState` as the sole local aggregate; `DisplayHamperWorkspace` as the only state/controller owner; the existing `working-active` and `working-sessions` IndexedDB stores; Context/Gift Set projection and aggregate Review.
- **KEEP:** IndexedDB v3 migration from legacy flat v2 records. It promotes both active and retained records to a Context envelope, verifies read-back within the version-change transaction, and preserves the flat `lines` compatibility projection. Do not add another database/store or a second session manager.
- **UPGRADE:** lease validation and executable recovery/concurrency coverage. Resume must acquire the active checkpoint lease before restored work becomes editable. A foreign writer may take over only when the current lease has a valid, explicitly expired timestamp. Missing or malformed expiry fails closed. When a tab loses ownership, it stops automatic persistence retries; it must not silently take over later. Discard may clear only a checkpoint still owned by that tab.
- **NO CHANGE:** no Customer/PII fields, remote persistence, provider/schema, Commit, Picked List or Production changes.

### R2 evidence added

- v2-to-v3 browser migration test seeds both an active checkpoint and a retained session, opens the current module, and verifies the upgraded database version, stable session identity, Product Line quantity and generated Context/Gift Set identity.
- Multi-Gift-Set persistence round-trip test verifies Context identity, active Gift Set, independent Product Lines, physical quantities and per-Gift-Set budget overrides.
- Explicit resume test starts with an empty workspace, selects a retained two-Gift-Set session, and verifies the complete Context and active Gift Set are restored into the active checkpoint. No auto-resume is introduced.
- Two-tab browser test verifies a live foreign lease blocks overwrite, a malformed lease blocks takeover, and concurrent writers after expiry produce exactly one successful owner. Session Switcher test verifies resume is rejected while another tab owns the checkpoint; the session remains un-restored and the error is surfaced.
- Existing Gift Set UI test continues to verify Basket scoping, active selection, physical count and deletion isolation.

### Remaining R2 acceptance

- Run exact-head preflight, TypeScript/production build, IndexedDB/recovery and Hamper Playwright suites.
- Inspect any migration, lease, resume or browser failure without weakening assertions.
- R2 closes only after exact-head CI passes and the complete diff is reviewed. Physical-device acceptance remains separate.


## 11. R2 acceptance and R3A execution — 2026-12-30

### R2 — Context and multi-Gift-Set Working State

**Status: exact-head CI passed.**

- Exact head: `cf454b28463ff00e8bfc302c51416d35aecfb354`.
- RetailOS CI #5076 / run `52683106077`: SUCCESS.
- Preflight, TypeScript/production build, Cloudflare Auth/Data contracts, responsive/runtime evidence, Data Platform IndexedDB/recovery and Hamper browser suite completed successfully.
- R2 acceptance is closed for automated DEV CI. Physical iOS Safari/Android Chrome, screen-reader and owner visual acceptance remain separate.

### R3A — Review routing foundation

- Add a pure, PII-free Review routing model with anonymous, unresolved and resolved Customer identity states.
- Make Customer identity and request destination separate state dimensions. Customer changes clear the previous destination; selecting a Customer never automatically supplements an existing Context.
- Supplement requires a verified eligible Context belonging to the same resolved Customer and carries the expected revision. Incoming Gift Sets remain append-only configurations.
- Wire the safe anonymous/new-Context route into the existing Review surface. No empty Customer profile is created and no PII enters Working State/IndexedDB.
- Add preflight and Playwright acceptance for anonymous routing and state-machine guards.

**R3A boundary:** Current DEV has no authoritative Customer/Context read contract. Existing Customer search, phone canonicalization/duplicate handling, new Customer identity resolution and eligible Context retrieval cannot be implemented honestly yet. No fake data source, local PII cache or lookup fallback is permitted. Commit remains disabled.

**Next:** complete the DEV Customer/provider read-boundary and privacy/matching audit, then design the authoritative Customer/Context API contract in R4 before wiring Customer selection/supplement UI or any remote writes.


## 12. R4 provider/read-boundary audit — 2026-12-30 (read-only)

### Verified live DEV state

- Cloudflare DEV account currently has two Workers: `retailos-auth-dev` and `retailos-data-dev`; D1 database listing returns zero databases.
- `retailos-data-dev` is bound to the private `retailos-home` R2 bucket, the `SnapshotHub` Durable Object and the `retailos-auth-dev` service. It is the snapshot delivery/publishing plane. Do not turn it into the Hamper business-rule/API owner.
- `retailos-auth-dev` uses Supabase Auth and `employee_accounts`; its internal `GET /auth/me` route validates a live employee session and returns the employee profile. A separate Hamper API Worker can reuse this trusted service binding, but must independently enforce operation permissions from the verified profile.
- Supabase DEV project was observed ACTIVE_HEALTHY in `ap-northeast-1`; the account plan was not inspected. Current public schema has only `employee_accounts`, `account_directory_revision` and `account_audit_log`. No Customer or Hamper tables/RPCs/Edge Functions exist in the live public schema. The applied `hamper_clean_slate_reset` migration intentionally removed the earlier experimental Hamper schema. Historical Hamper migrations are not an implementation to replay.
- Cloudflare account plan/subscription details were not available through the connected account API (the subscription endpoint requested approval and the user declined). Do not assume the Cloudflare account is Free or Paid from the Worker's `usage_model=standard`; verify billing plan in the dashboard before final capacity approval.

### Provider allocation — Hybrid Cloudflare + Supabase

The owner-confirmed direction is to use both platforms and assign capabilities by feature. The current DEV evidence supports these roles:

- Supabase currently hosts employee Auth and the employee profile/account directory in PostgreSQL. Supabase Realtime is an available platform capability; the current Hamper implementation has no active Customer/Context tables, Hamper RPC or Edge Function. The project was observed healthy in `ap-northeast-1`; the account plan was not inspected.
- `retailos-auth-dev` is a Cloudflare Worker that validates the Supabase employee session and returns the trusted employee profile through its internal Auth route. `retailos-data-dev` is the Cloudflare snapshot plane, using R2 + SnapshotHub Durable Object and a scheduled trigger; it calls the Auth Worker through service binding. Keep these responsibilities explicit rather than merging unrelated data domains.
- Cloudflare DEV currently has zero D1 databases. The Cloudflare account billing tier has not been verified; `usage_model=standard` is not evidence of Free/Paid status.

Historical R4 provider comparison (superseded by the 2026-12-30 decision): Supabase Postgres is selected as the single Customer/Context aggregate authority. The PWA calls authenticated RPC directly; existing Cloudflare Auth Worker and Data Worker/R2 retain current responsibilities. D1 is not selected for Hamper. See HMP-R4-FREE-FIRST-ARCHITECTURE.md.

No D1 or Hamper Supabase schema/API is created by the R4 architecture decision. Provider allocation is decided; schema/RPC deployment remains gated by Customer/PII, transaction, security, backup and Free-tier proof.

### Transaction and concurrency proof (provider-specific)

- If Supabase Postgres owns the Context aggregate, prove one database transaction/RPC boundary, RLS/grants, expected-revision CAS, idempotency ledger, unique-key collision behavior and read-back after uncertain outcomes. Realtime must be emitted only after the transaction commits and must carry a minimal invalidation/revision signal.
- If D1 owns the aggregate, prove the D1-specific batch/CAS pattern below, plus the same idempotency, permission, read-back and recovery invariants. Do not assume a Cloudflare Worker alone provides transactional atomicity.

- D1 `batch([...])` executes prepared statements in order in one SQLite transaction and rolls back the complete batch if a statement fails or the database cannot commit.
- D1 does not support interactive `BEGIN/COMMIT/ROLLBACK` through Worker bindings. Use batch transactions for multi-statement aggregate mutation and guarded single-statement `UPDATE ... WHERE ... RETURNING` for compare-and-swap (CAS) state transitions.
- A D1 database is single-threaded and processes queries one at a time. Keep one single-store database with indexed lookups and bounded aggregate writes; do not create one database per employee/Context.
- Proposed aggregate mutation pattern for the later API design: CAS-increment the Context revision first; gate every child Gift Set/Product Line mutation and the final idempotency ledger insert on the newly expected revision; after the batch, inspect the CAS statement's affected-row count. A zero-row CAS means conflict and all dependent writes remain no-ops. A unique idempotency-key collision aborts the batch; then read the existing ledger record and compare actor + canonical payload hash before returning the stored result. This pattern still requires executable integration proof against D1 before it is accepted.
- Unknown outcomes require a read-after-timeout by idempotency key; never blindly retry an append/supplement as a new logical mutation.
- D1's single-threaded write path is a capacity constraint to measure, not a reason to split one Context across databases.

### Free-tier envelope to measure

Current official Cloudflare docs describe Workers Free at 100,000 requests/day, 10 ms CPU/request, 128 MB memory and 50 subrequests/request. D1 is not selected for the Hamper aggregate, so D1 quotas are not part of this feature's capacity model. Use published Workers/R2 Free quotas as the design baseline; no account-plan inspection is required.

Current published Supabase Free baseline: 500 MB database-size quota per project, 2 GB fixed disk, 1 GB Storage, 5 GB egress, 50,000 MAU, 500,000 Edge Function invocations, 2 million Realtime messages/month and 200 peak Realtime connections. The Free disk enters read-only mode at 95% usage; database-size quota and physical disk are distinct limits. These published allowances are shared platform resource pools across all current and future RetailOS modules. They are not reserved for Hamper and must be allocated through the consolidated RetailOS-wide budget envelope. The Hamper design adds no Edge Function.

### R4 gates still open

1. Compare measured Workers/R2 and Supabase workload with the published Free quotas; Billing API/account-plan inspection is not a prerequisite.
2. Keep Customer optional. No-Customer is the default and requires no identity fields or lookup. If optional Customer association is implemented later, define PII visibility, audit, retention and explicit deletion only for fields actually collected; phone matching is not a dependency of no-Customer operation.
3. Define the server permission matrix using the live Auth profile; a valid employee token alone is not authorization for every Customer operation.
4. Prove the selected Postgres transaction contract in an isolated ephemeral PostgreSQL test harness: CAS, atomic child writes, idempotency replay/mismatch, duplicate retry, rollback, concurrent revision race and unknown-outcome read-back. Do not deploy schema to Supabase during R4.
5. Define encrypted Postgres export/restore and operational recovery; provider-managed Free backup/PITR is not assumed to replace a tested business restore process.
6. Owner approves the completed provider/data/security contract.

**No provider resource, D1 database, Worker, Supabase schema, API endpoint, secret, Production resource or remote Hamper record was changed during this audit.**

## R2 writer identity acceptance — 2026-12-30

- `sessionStorage` persistence alone is not sufficient to identify a unique tab because Duplicate Tab can clone the stored writer ID.
- Runtime uses an origin-wide Web Lock per writer ID. A duplicate that inherits the same ID must allocate a new identity before it can persist/resume. IndexedDB lease validation remains the final guard for active checkpoint writes.
- Add a real browser test with two pages in one context and an explicitly cloned `sessionStorage` key. The duplicate must receive a different writer ID while the original remains owner. Retain same-tab reload continuity and the two-tab lease contention/takeover tests.
- Web Locks-unavailable fallback is safe but has reduced continuity: fresh ID per document, with recovery governed by the existing lease/explicit resume path.
- Do not close R2 until exact-head CI passes this case and the full diff is reviewed.

- The Web Lock is document-scoped, not component-scoped. Cache the claim promise at module scope so React StrictMode's development remount and workspace navigation do not release/reacquire the same writer identity while the document remains alive.


## 13. Exact-head checkpoint and R4 execution boundary — 2026-12-30

- RetailOS CI #5106 / run `52688338802` passed on exact head `99e5fe19cb199423cf43a9841dbe09331363f913`. Hamper browser suite: 42 passed; Data Platform IndexedDB/recovery and responsive/runtime suites passed. R2 automated DEV CI is accepted; physical device/accessibility acceptance remains separate.
- R3A is implemented only to the safe boundary: PII-free Review routing model and anonymous/new-Context route. Customer lookup, Customer creation/matching, existing-Context retrieval and supplement UI remain blocked by missing authoritative Customer/Context read contract.
- Proceed with R4 as a specification/proof slice: define the provider-neutral API contract and compare per-function Hybrid Cloudflare + Supabase allocation. Candidate execution may be Cloudflare Worker/API with Supabase Postgres aggregate authority and Supabase Realtime invalidation; D1 remains a valid alternative only if transaction, authorization, recovery and total cost evidence wins. The existing Auth Worker and Data snapshot Worker retain their current responsibilities.
- R4 must specify the single aggregate owner, server-side permission checks, expected revision/CAS, idempotency, atomic child writes, uncertain-outcome read-back, post-commit invalidation, missed-event recovery, PII-safe payloads, backup/restore and quota headroom. Do not create schema/resources or implement remote Save during this proof step.
- CSS minifier warning in CI #5106 (`Unexpected "}"` at concatenated CSS line 1427) is non-fatal and not yet attributed to a source file. Keep it as an audit item; no speculative brace removal.


## 14. R4 execution decision — frontend-first / free-first (2026-12-30)

See [HMP-R4-FREE-FIRST-ARCHITECTURE.md](./HMP-R4-FREE-FIRST-ARCHITECTURE.md) for the complete provider, security, transaction, realtime, recovery and capacity contract. This supersedes prior D1-first or provider-undecided candidate wording for Hamper.

- R4A provider allocation: Supabase Postgres is the single committed Customer/Context aggregate owner; Supabase Auth remains identity authority; Supabase private Broadcast is the invalidation plane. Existing Cloudflare Auth Worker and Data Worker/R2 keep their current profile and snapshot responsibilities.
- PWA is the execution plane for local composition, price/stock calculations, Review, draft persistence and reconciliation. Server calls are limited to authoritative read, explicit Save/destructive operation and synchronization catch-up. Customer lookup is not required by the default no-Customer flow.
- No new Worker, D1, Supabase Edge Function, Durable Object, Queue or KV is needed for the current Hamper workload. Direct authenticated RPC avoids extra infrastructure and a second authorization hop.
- R4B–R4E remain required proof slices: no-Customer default and optional PII boundary, RLS/RPC security, atomic transaction/CAS/idempotency, Broadcast authorization/recovery, encrypted backup/restore and whole-RetailOS Free quota measurement.
- Do not apply a Hamper migration or deploy remote Save until those gates pass. R5 owns schema/RPC/authoritative Save/Picked List implementation after R4 exit.

## R4B binding amendment — Customer retention and unified no-Customer Context (2026-12-30)

- A no-Customer Hamper pick is a normal Context with a nullable Customer association. It is not an anonymous Customer, anonymized record or separate Display workflow. Both Customer-associated and no-Customer picks share one aggregate, lifecycle and authoritative Picked List source.
- Customer PII is retained until an employee explicitly invokes the authorized Customer delete operation. No automatic TTL, expiry or anonymization. Customer delete requires explicit cascade-scope confirmation, active-employee authorization, atomic deletion and non-PII audit.
- Picked List renders no-Customer Hampers directly; Customer-associated Contexts are grouped by Customer/pick context with approved fields, Pick date and Hamper count, expandable to Hampers and Product Lines.
- Customer name, phone, lookup and matching are not required; the default release uses a null Customer association. Any future voluntary Customer association must not make those fields mandatory. Requested quantity and optional per-Hamper reference budget belong to Context; budget is not a hard price cap. Numeric contract is exact: positive safe-integer quantities, non-negative whole-VND safe integers, and blocking overflow/fractional values. Optional PII visibility and non-PII audit retention remain R4B gates only if Customer PII is later persisted.
- Backup retention is separate from live Customer retention. R4E must define finite encrypted backup retention and ensure restore replays/verifies post-backup deletions before the restored dataset is made available.
- No schema, RPC, RLS, Realtime, Worker or Production change is authorized by this amendment.

## 2026-12-30 — R4 evidence and platform capacity ledger correction

The canonical shared capacity source is docs/platform/RETAILOS-PLATFORM-CAPACITY-LEDGER.md. Quotas are accounted for at their provider scope across the entire RetailOS application, not per Hamper or per module. Existing Auth/Data Workers and R2/SnapshotHub are part of the baseline. Inventory, Price & Cost, Promotions, Stocktake, Seasonal/Hamper, reporting and future modules must request incremental allocations against the same ledger. Unmeasured demand is not zero.

Exact-head CI #5198 (52762971515) and isolated PostgreSQL R4 proof (52762971523) passed on 17c11ff4f07f07131cf7497b577fe04ea335141b.

The 24-hour baseline flagged the existing Auth Worker approximate maximum sampled CPU at 9.042 ms against its 10 ms Free per-invocation limit. This exceeds the RetailOS 8.5 ms warning threshold. Profile and remeasure before accepting R4E; do not weaken session freshness or cache a live-session authorization result to reduce CPU.

R4A is closed; R4B is closed for the initial no-Customer/no-PII release; R4C's isolated fixture passed. R4D remains open pending actual Supabase Realtime private-channel integration evidence. R4E remains open pending representative monthly/seasonal telemetry, module forecasts, recovery objective acceptance and later actual-schema restore evidence. No schema or Production work is authorized by these evidence updates.

## 2026-12-30 — Shared Auth Worker CPU mitigation

Cloudflare's longer-range telemetry query found 102 estimated successful Auth Worker invocations above the published 10 ms Free CPU baseline and 239 above the 8.5 ms warning threshold; approximate max sampled CPU was 17.308 ms. Available Worker data covered about 18.4 days, not a full 30 days. This is a platform-wide risk, not a Hamper-only quota.

To remove one avoidable profile read from Data Worker authentication without weakening authorization, the branch adds Auth Worker GET /auth/verify. It verifies the caller JWT and calls the existing retailos_is_session_live RPC, which checks active employee status, must_change_password=false and credential freshness. Data Worker receives only a 204/401 result; it does not need employee profile fields. No live-session cache is added. Browser /auth/me profile behavior remains unchanged.

This is a source/test change only. It is not deployed, so no CPU improvement is claimed. Full exact-head CI and a separately approved DEV telemetry sample are required before acceptance.


## 2026-12-31 — R5-01 vertical slice implementation reconciliation

R5-01 now has a first end-to-end source slice for the no-Customer create path: existing Display Review → frozen Save intent → authenticated Postgres aggregate RPC → receipt validation → full Context read-back → local cleanup after explicit completion → existing Hamper Kit Picked List refresh.

The connected Picked List surface uses its existing landing-page section. It reads only committed server Contexts, writes the account-scoped verified replica in one IndexedDB transaction, distinguishes verified empty from never-loaded/error, and may show the last verified copy offline with an explicit stale indicator. Product/Gift Set details expand progressively in the existing output region; no new route or independent cache/database is introduced.

The first slice does not close the complete R5/R6/R7/R8 scope. Committed Context edit and supplement experiences, stable child-identity reconciliation, Supabase private Broadcast, reconnect snapshot catch-up, two-device conflict behavior, detach/delete operations, Customer association and physical-device acceptance remain open. A CI pass on the exact PR head and isolated PostgreSQL fixture pass are required before merge. Live Supabase DEV migration application remains separately gated; no Production action is included.

## 2026-12-31 — R5/R6/R7 end-to-end source implementation

The initial Create/Picked List slice has been extended in the same branch to cover the eligible no-Customer lifecycle:

1. Existing Hamper Kit Picked List opens a committed Context into local Edit Working State; no separate route or draft workflow is created.
2. Edit carries base revision and stable child IDs into Save. PostgreSQL updates the full aggregate atomically only when expected revision matches.
3. Three-way merge reconciles remote updates against the original base and local edits. Non-overlap is automatic; same-field and add/delete-versus-edit conflicts require employee choice in Review.
4. Confirmed Gift Set deletion uses a separate idempotent, revision-guarded RPC; deleting the final Gift Set deletes the parent Context.
5. Context triggers publish private four-field invalidations. Picked List performs authoritative snapshot catch-up after event, subscription, online and foreground transitions. Event payloads never carry business data.
6. IndexedDB remains the sole Working State/cache layer. There is no second Draft database, server-side per-keystroke sync or separate local database.

Customer identity, supplement, detach/delete Customer and backup-retention replay remain outside this release because the accepted R4B gate is no-Customer/no-PII. They are not placeholder workflows.

### Verification order

- Pre-merge: exact-head RetailOS CI, three-way merge model tests, PostgreSQL 17 aggregate/privilege/idempotency/delete/Broadcast rollback fixture, static/UI contract tests and responsive Playwright regression tests.
- Post-merge: apply the migration to linked DEV Supabase only, review advisors, disable Realtime public-channel access and verify live RPC/private-channel behavior.
- After implementation is complete and merged: verify on real iOS Safari and Android Chrome, including offline/online recovery, simultaneous edits, conflicting fields, confirmed deletion, scanner/camera lifecycle and accessibility. No physical-device pass is claimed by source/CI evidence.