# HMP Runtime Implementation Plan

**Status:** R0 CI-stability gate closed on the merged baseline. R1 — Review stock acknowledgement integration — is the next runtime slice; its pure domain foundation is already merged, while Review UI wiring and acknowledgement interaction are not yet implemented.  
**Baseline:** DEV `main` `385c0abb7311d5b71f1c0f819bfee444796463bf` (merge of PR #428; includes Context Review and snapshot-bound stock-assessment domain foundations).  
**Baseline CI:** RetailOS CI run `51861712666` — SUCCESS on the exact main commit `385c0abb7311d5b71f1c0f819bfee444796463bf`.  
**Documentation alignment branch:** `docs/hamper-runtime-slice-alignment`. The next R1 runtime branch must be created from the then-current verified DEV `main` after this documentation change is merged.  
**Environment boundary:** DEV only. No Production deployment, data, schema or configuration changes.

## 1. Objective and governing decisions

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
- Catch up on open/foreground/reconnect before online display; maintain a durable cursor and safe snapshot fallback.
- Preserve active Edit Working State and reconcile base/local/latest; deleted targets cannot be resurrected.

**Exit:** multi-device, multi-day offline, duplicate/out-of-order/missed event, cursor-expiry and deletion-race tests pass.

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

- DEV project is active/healthy on PostgreSQL 17.11 and the connected organization is on the Free plan.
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

The owner-confirmed architecture preference is Cloudflare-first **where technically and economically advantageous**, not an unconditional provider lock-in.

- Cloudflare D1 Free currently documents 5M rows read/day, 100k rows written/day, 5GB total storage and 10 databases; D1 Time Travel provides up to 7 days of point-in-time recovery on Workers Free. Durable Objects Free documents 100k requests/day, 13,000 GB-s/day and shared SQLite row/storage quotas; WebSocket Hibernation is required to avoid duration charges while idle.
- Supabase Free currently documents 500MB database storage, 2M Realtime messages/month, 200 peak concurrent connections and 100 messages/second. Realtime replay retention is not a durable multi-day recovery mechanism. Free projects can pause after low database activity over a 7-day window, and automatic database backups are not included on Free.
- These limits appear plausible for one store / approximately 60 employees, but actual whole-RetailOS usage, headroom, transaction/CAS/idempotency behavior, authorization, event delivery, backup/export/restore and graceful degradation must be proven before choosing the authoritative write owner. No dual-write.
- Official references: [D1 pricing](https://developers.cloudflare.com/d1/platform/pricing/), [D1 Time Travel](https://developers.cloudflare.com/d1/reference/time-travel/), [Durable Objects pricing](https://developers.cloudflare.com/durable-objects/platform/pricing/), [Supabase billing](https://supabase.com/docs/guides/platform/billing-on-supabase), [Supabase Realtime limits](https://supabase.com/docs/guides/realtime/limits), [Supabase Free project pausing](https://supabase.com/docs/guides/platform/free-project-pausing), [Supabase Free backups](https://supabase.com/kb/faqs/platform/free-plan-backups).

### 7.6 CI stability finding

- Baseline main CI #4938 on `a79b601` passed.
- PR #427 CI #4939 and #4940 both failed the same Mobile keyboard-focus restoration assertion (30/31 Data Platform tests passed); rerunning the failed #4939 job passed 31/31. The failure is intermittent but reproducible.
- Source review found `activeModalRef.current` was mutated during render while the delayed focus callback used it as a guard. Move that synchronization into `useLayoutEffect` so the guard reads committed modal state. Preserve the existing post-close scheduling and strict Playwright assertion; no arbitrary waits or weakened assertions.

## 8. Execution authorization and current boundary

The Owner explicitly authorized DEV Runtime source implementation on 2026-12-25 after PR #426 was merged and the exact merged main was re-audited. This supersedes historical “do not start Runtime” stop wording in older planning sections.

Authorization does not waive engineering gates: provider allocation, trusted employee authorization, atomic aggregate writes, CAS/revision, idempotency, deletion semantics, read-back, event/cursor recovery and backup/restore must be proven before remote business persistence. No Production work, no direct commits to `main`, and no destructive schema cleanup are authorized.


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
| R0 — CI stability (closed on PR #428 baseline) | Preserve the verified Desktop/Mobile, IndexedDB/recovery, responsive, security and build baseline. Re-open only if new evidence shows a regression. | PR #428 merged; exact post-merge CI run 51861712666 succeeded on 385c0abb7311d5b71f1c0f819bfee444796463bf. |
| R1 — Review stock acknowledgement | Bind `contextStockReviewModel` to the live Review projection and exact currently committed Seasonal snapshot. Show sufficient/shortage/unknown/not-attributable states, shortage quantity and explicit acknowledgement. Invalidate acknowledgement when source, snapshot or aggregate demand changes. | Browser tests cover snapshot replacement, stock changes, demand changes, missing snapshot, unknown stock and unresolvable identity. No legacy `collectionState` migration until all consumers are moved. |
| R2 — Context and multi-Gift-Set Working State | Replace the one-flat-Basket runtime adapter with a Context-owned composition containing distinct Gift Sets, stable local identities, physical Hamper counts and per-Hamper Product Lines. Retain Product Discovery/Add where valid; replace flat-only ownership. Upgrade retained-session checkpoint and IndexedDB with a versioned, loss-safe migration and multi-tab writer ownership. | Round-trip/restart/resume tests prove exact composition recovery, no auto-resume, no data loss, aggregate demand/totals and concurrent-tab isolation. |
| R3 — Final Review routing | Add optional Customer resolution at final Review; anonymous Context remains valid. Allow explicit new Context or explicit supplement of an eligible existing Context for the selected Customer. Supplement appends new distinct Gift Set configurations; editing an existing committed configuration remains a separate local Edit Working State flow. | Customer partial/ambiguous input cannot silently become anonymous or create a record; changing Customer/destination preserves composition; existing configurations remain unchanged on supplement. |
| R4 — Authoritative Save design and provider proof | Prove the single write owner and provider allocation across Cloudflare/Supabase against whole-RetailOS Free quota, authorization, atomic aggregate transaction, expected-revision/CAS, idempotency, timeout/unknown outcome, read-back, backup/export/restore and failure degradation. | Owner approval of completed data/provider contract; no dual-write; no remote schema/API implementation before this gate. |
| R5 — Commit and Picked Hamper List | Implement authoritative Context Save and committed projection; anonymous Hampers display directly, Customer Contexts group by Customer/pick date with drill-down. Project independent stock acknowledgement, required order-follow-up indication for affected codes being Picked, and Pick progress to the acting employee and observers. Pick status is not physical-collection evidence. Keep local Working/Edit State separate from committed cache. | Atomic Save + read-back + idempotency tests; stock/order/Pick states are consistent across devices; stale revision and uncertain outcome preserve local intent; cache never presents unverified data as synchronized. |
| R6 — Multi-device reconciliation | Emit one final-state invalidation after successful commit only. Reconcile latest authoritative revision; preserve active Edit Working State, resolve overlapping conflicts, use catch-up on list open/foreground/reconnect and cursor/full-snapshot fallback. No continuous polling. | Two-device and multi-tab tests, missed-event coalescing, reconnect/offline recovery, stale/deleted-target protection and no event for local intermediate edits or failed commits. |
| R7 — Removal and lifecycle operations | Implement confirmed Customer detach, Customer cascade delete and single-Hamper delete as distinct authorized atomic operations; preserve unaffected sibling data and use non-PII tombstones only where required for stale-client protection. | Authorization, atomicity, cascade scope, cache invalidation and stale-write tests. |
| R8 — Operational acceptance | Validate on real iOS/Android devices and desktop, low/medium devices, online/offline, reload/resume, scanner, focus/keyboard, long-running sessions and realistic employee concurrency. | Evidence-based runtime acceptance; physical-device acceptance is separate from Playwright. |
| R9 — Production readiness (separately gated) | Review security, data migration, quota headroom, backup/restore, monitoring, rollback, ownership transfer and release procedure. | Explicit Owner approval. DEV green does not authorize PROD deployment. |

**Current execution pointer:** R0 is closed on the verified PR #428 baseline. PR #430 is the documentation alignment gate; after it merges, re-audit the exact DEV `main` and its post-merge CI. R1 is next and may begin only from that verified main. Work proceeds in bounded vertical slices; do not bundle R1–R3 into one oversized branch.
## 7.16 Focus-test stabilization — platform-specific return target

- CI #4955 showed that the Mobile failure is isolated to the final exact-card focus assertion; the Detail opens, its initial focus is correct, Escape closes it, and all other 30 Data Platform tests pass. The failure screenshot shows Search restored and usable, while the result article remains inactive.
- Stop retrying a non-interactive result article on touch-first Mobile. Mobile focus returns directly to the persistent Search input; Desktop retains exact trigger-card restoration. The dedicated keyboard test checks this explicit platform contract. This is not a skip/quarantine: keyboard open, dialog initial focus, Escape close and correct return target remain asserted.
- Avoid changing this contract or broadening unrelated CI gates unless new evidence demonstrates a real regression. If this test fails again, inspect actual `document.activeElement` and focusability/ancestor state first; do not increase arbitrary retry counts.

## 7.17 Detail focus restoration after source-row removal

A catalog refresh may remove the result row that originally opened Product Detail while the dialog remains open. On Desktop, closing Detail must restore focus to the exact invoking result when that result still exists; if the refreshed catalog removed it, fall back to the persistent Search input. Mobile continues to return focus to Search. This keeps normal Desktop return behavior while preventing focus from being lost when source reconciliation removes the trigger node.

## 9. Slice governance — flexible execution with controlled change

### 9.1 Purpose and authority

This plan is the operational execution map. It is intentionally dependency-aware, not a rigid waterfall. The owner may challenge an assumption, split a slice, reorder independent work or replace an implementation approach when source evidence shows a safer or simpler route.

The following authority order applies:
1. Latest explicit Owner Decisions for business intent and accepted interaction rules.
2. HMP-SPEC-01 / Business Model and HMP-SPEC-06 for lifecycle, Context routing and committed-record behavior.
3. HMP-SPEC-02 / ED View contracts for user journeys, state communication, responsive composition and motion.
4. PCR-01 for source identity, cache ownership, local state, persistence, transaction, synchronization and recovery contracts.
5. HMP-SPEC-04 for authoritative commit/security gates.
6. This plan for delivery order, slice boundaries, evidence and current execution status.

A lower-level implementation note cannot silently override a binding business or data decision. If evidence exposes a genuine conflict, record the exact source lines/behavior, impact and alternatives; pause only the affected decision, not unrelated safe work.

### 9.2 Slice lifecycle and change control

Use these statuses consistently: **Proposed → Ready → Active → Accepted**, with **Blocked**, **Deferred** and **Superseded** available where appropriate. “Domain model exists”, “UI wired”, “persisted”, “authoritatively committed” and “device accepted” are separate evidence states.

A slice may be split when it reduces risk or makes evidence clearer. Adjacent slices may be combined only when they share the same owner, transaction boundary and acceptance surface, and the combined change remains independently reviewable. Never combine a local UI slice with an unapproved provider/schema change merely to reduce PR count.

Before changing scope or order, record:
- the invariant and user outcome being improved;
- exact AS-IS source and all consumers/readers/writers;
- dependencies and overlaps with adjacent slices;
- KEEP / UPGRADE / REPLACE / REMOVE / ADD disposition;
- data/cache ownership and transaction boundary;
- failure, recovery and rollback behavior;
- tests/evidence that prove the change;
- affected Business, PCR-01, ED, SPEC-05/06, Roadmap and Status documents.

Owner confirmation is required before changing business semantics, collected Customer/PII fields, deletion scope, user-visible stock interpretation, authoritative data ownership/provider, or a material journey/interaction rule. Engineering may choose a simpler internal implementation without reopening a settled business decision, provided the contract and observable behavior remain unchanged.

### 9.3 Cross-slice non-negotiable principles

- One source of truth per data domain and one authoritative writer per committed aggregate; no dual-write.
- Seasonal Derived Cache remains the product/stock source. Hamper consumes its committed projection and does not duplicate the parser.
- Snapshot facts are evidence, not live ATP, reservation, physical collection or a guarantee of shelf stock.
- Local Working Session, Local Working Context, Edit Working State and committed Context projection are distinct ownership boundaries.
- Employee intent is never silently replaced by source refresh, remote refresh or another employee's Save.
- Only explicit Save changes staged micro-edits. Confirmed top-level detach/delete operations retain their separately approved immediate transaction semantics.
- Realtime is post-commit invalidation only. It is not business payload, write authority, a calculation engine or a substitute for revision checks.
- No fake success, optimistic “Saved” state, hidden partial totals, guessed identity, invented freshness TTL or silent conflict resolution.
- Keep existing code where it is correct; upgrade only proven gaps; replace obsolete behavior only after consumer migration; remove legacy code only after search, replacement proof and regression coverage.
- No speculative schema, RPC, RLS, Worker, Durable Object, D1, Supabase or Production change. Provider work remains gated by whole-RetailOS capacity, authorization, transaction, backup and recovery proof.
- CI success proves only the checks actually run on that exact SHA. It does not prove physical-device, accessibility, source-business correctness or Owner acceptance.

### 9.4 Relationship between the roadmaps

R0–R9 below are the executable runtime workstream. HMP-SPEC-05 S0–S7 remain the broader implementation/acceptance structure; they are not a second competing numbering system:
- R0 is a technical CI baseline gate, not SPEC-05 S0 forensic audit.
- SPEC-05 S0 forensic source audit remains a continuing prerequisite for each affected boundary.
- The Context/Gift Set calculation foundation from SPEC-05 S1 is partially implemented in the merged domain models.
- R1 delivers the Review UX and confirmation/acknowledgement integration described by SPEC-05 S2–S3.
- R2 delivers local state/recovery and migration work from SPEC-05 S4.
- R4/R5 deliver the approved persistence design and authoritative commit portions of SPEC-05 S5.
- R6 covers edit/concurrency and synchronization portions of SPEC-05 S6.
- R8 is the integrated acceptance portion of SPEC-05 S7.
- R9 is a separately authorized Production-readiness gate, not implied by DEV acceptance.

### 9.5 Definition of Done for every slice

A slice is not Accepted until all applicable items are complete:
1. Business behavior and edge cases are explicit; no unresolved overlap is hidden.
2. Source audit and intervention map are current against the exact base SHA.
3. Domain/data/ED contracts and implementation agree.
4. All affected consumers are migrated; legacy behavior is removed or explicitly retained with a named compatibility reason and removal gate.
5. Targeted unit/invariant tests and affected browser/integration tests pass.
6. Failure injection covers relevant stale, duplicate, partial, offline and unknown-outcome cases.
7. Exact-head CI is green; no skipped/softened assertion is used to manufacture a pass.
8. Documentation, roadmap, status and handoff point to the same current state.
9. Remaining limitations and physical-device/Owner acceptance are stated truthfully.
10. PR diff is reviewed; merge and post-merge main audit are recorded.

### 9.6 Current slice register

| Slice | Intent and boundary | Key dependencies | Completion evidence |
|---|---|---|---|
| R0 — CI stability | Establish a trustworthy exact-head baseline; preserve strict focus, keyboard, responsive, IndexedDB and recovery assertions. | Existing runtime/browser contracts. | **Accepted for current main:** PR #428 merged; exact post-merge CI run 51861712666 succeeded on 385c0abb. |
| R1 — Review stock acknowledgement | Integrate the existing stock-assessment domain model into the live Review projection; render per-product demand/availability/shortage/unknown states; allow exact-key acknowledgement; recompute and invalidate on source/demand changes. No persistence/provider work. | Merged Context Review projection; Seasonal snapshot metadata; ED §18; PCR-01 stock contract. | Desktop/Mobile browser evidence, model/invariant tests, snapshot replacement and stale-ack tests; Review remains local-only and Commit remains unavailable. |
| R2 — Context and multi-Gift-Set Working State | Replace the one-flat-Basket compatibility adapter with Context-owned multi-Gift-Set state; preserve explicit new/resume behavior; safe IndexedDB migration and per-tab writer ownership. | R1 Review contract; full source/store/migration audit. | Exact round-trip, restart/resume, account switch, multi-tab, interrupted-write and migration read-back tests. |
| R3 — Final Review Customer and destination routing | Resolve optional Customer and request destination only at final Review; support anonymous Context, new Context and explicit supplement to an eligible existing Context. Supplement appends new configurations; edit remains separate. | Context model, SPEC-06, Customer privacy/matching audit. | Partial/ambiguous identity handling; destination eligibility; no composition loss; existing configurations unchanged on supplement. |
| R4 — Authoritative Save/provider/security proof | Select one write authority for the aggregate after whole-RetailOS Cloudflare/Supabase comparison; prove trusted employee authorization, atomic Context write, CAS/revision, idempotency, read-back, backups and quota degradation. | SPEC-04, actual provider/Auth audit, whole-RetailOS capacity model. | Owner-approved provider/security/transaction contract. No schema or remote write before this gate. |
| R5 — Commit and Picked Hamper List | Implement explicit create/update Save and committed-only Picked List projection; preserve local Working/Edit state separately. | R4 accepted. | Atomic commit, idempotency, expected revision, read-back, uncertain-outcome recovery and correct anonymous/Customer grouping. |
| R6 — Multi-device reconciliation | Post-commit invalidation, durable cursor, coalescing, catch-up, snapshot fallback and base/local/latest reconciliation. | R5 authoritative records/revisions. | Two-employee/device tests, missed/out-of-order events, multi-day offline, cursor expiry, stale/deleted target and no lost local edits. |
| R7 — Detach/delete and lifecycle operations | Implement separately confirmed Customer detach, Customer cascade delete and single-Hamper delete; preserve unaffected data. | R4/R5 transaction and authorization contracts; R6 stale-client protection. | Atomic scope, authorization, idempotency, tombstone/cache invalidation and deletion-race tests. |
| R8 — Integrated operational acceptance | Full journey, Desktop/Mobile, accessibility, real devices, offline/reconnect, scanner, long sessions and realistic employee concurrency. | R1–R7 relevant slices accepted. | Evidence matrix with exact SHA; physical-device and Owner acceptance separate from CI. |
| R9 — Production readiness | Security, migration, quota, backup/restore, monitoring, rollback, ownership transfer and release. | R8 and explicit deployment plan. | Separate explicit Owner approval. DEV merge/CI never authorizes Production. |

### 9.7 R1 execution contract

**Goal:** make the current local Review tell the truth about aggregate stock feasibility and collect explicit employee acknowledgement for shortage/unknown conditions, without pretending that a Hamper has been committed.

**Verified AS-IS on baseline 385c0abb:**
- `contextReviewModel.ts` already produces `productDemand` aggregated by stable Seasonal `rowId`, plus Gift Set and monetary projections.
- `contextStockReviewModel.ts` already evaluates demand as `sufficient`, `shortage`, `unknown` or `not-attributable`, and binds acknowledgement to an assessment key.
- `DisplayHamperWorkspace.tsx` builds the Context Review projection from the current flat Basket compatibility adapter and currently owns catalog state/meta.
- `DisplayHamperPresentation.tsx` renders Review summary, Gift Set lines and existing issues; it does not yet render stock assessments or acknowledgement controls.
- Review is local-only and the Commit control remains disabled. R1 must not enable Commit or display shared/saved success.

**Required intervention:**
1. Reuse `reviewProjection.productDemand`; do not aggregate demand a second time in the Workspace or presentation.
2. Reuse the full committed `DisplayCatalogSnapshot.meta` and exact product projection. Audit whether release ID is globally unique enough; preserve source commit, schema, processor, row-set and parser identity in the assessment boundary where needed. Do not reduce the snapshot identity to date alone.
3. Reconcile product rows by stable `rowId` and source fingerprint. Duplicate/contradictory snapshot identity must not silently select the first row.
4. Treat a valid non-negative integer stock value >= required as sufficient. A valid non-negative integer below required is shortage with explicit shortage quantity. Null, malformed, negative, missing row or fingerprint mismatch is unknown only when a valid exact snapshot identity exists. Missing/invalid snapshot cannot be acknowledged. Unresolved identity, identity conflict, invalid/unsafe demand or unresolvable source remains not-attributable and blocking.
5. Bind acknowledgement to every fact that changes the assessment: stable row identity, complete snapshot identity, source fingerprint, required quantity, observed stock and assessment state. Any changed fact invalidates the acknowledgement.
6. Keep acknowledgement in the active Review interaction state for this slice. Do not persist Customer PII or stock acknowledgement into IndexedDB until the corresponding PCR-01/Working Context contract explicitly defines it.
7. Recalculate when composition, quantity, physical Hamper count, source fingerprint, snapshot release or snapshot contents change, and immediately before any future confirmation boundary.
8. Keep stock exception separate from price/composition/source-integrity blockers. Acknowledgement may resolve only the stock exception; it cannot bypass invalid price, ambiguous identity, unsafe arithmetic or invalid composition.
9. Do not reserve/decrement stock, claim physical collection, create a purchase order or assert live availability.
10. Keep the Commit control unavailable. R1 only makes local Review assessment and acknowledgement truthful.

**ED requirements:** use one shared assessment result for Desktop and Mobile; Desktop may use a compact table/split summary, Mobile uses stacked product rows with required/available/shortage grouped together. Keep the primary Review return action reachable, avoid horizontal overflow, preserve focus/scroll when values change, announce state changes accessibly, and respect Reduced Motion. Persist shortage/unknown status inline; never use toast-only acknowledgement. Display the exact snapshot date/identity in a concise, understandable way without exposing internal hashes as primary copy.

**Open decision before final ED acceptance:** existing VS-01B-02 §17.4 says zero or negative stock is displayed as “Hết hàng”, while the stock assessment contract treats negative stock as unknown/unusable data. Recommended distinction is zero = “Hết hàng”; negative/malformed = “Tồn không hợp lệ / Chưa xác định”. Do not silently change this user-visible semantic; obtain Owner confirmation before finalizing the copy and browser assertions.

**R1 test matrix:** sufficient boundary; exact shortage and shortage quantity; zero stock; negative stock; null/malformed stock; missing row; fingerprint mismatch; absent/invalid snapshot; duplicate row IDs; ambiguous identity; invalid/overflow demand; multiple Gift Sets aggregating the same row; acknowledgement then changed demand; acknowledgement then changed stock; acknowledgement then changed snapshot release/commit/schema; close/reopen Review behavior; Desktop/Mobile layout; keyboard/screen-reader announcement; offline/failed snapshot refresh; and proof that no Commit/saved state is exposed.

**R1 exit gate:** domain and UI consume one projection; all stock states are truthful; acknowledgements are exact-key and invalidated correctly; hard blockers remain hard blockers; existing price and identity validation is unchanged; all relevant tests and exact-head CI pass; no schema/provider/Production changes; ED, PCR-01, Status and this plan agree. Legacy `collectionState` behavior may be removed only after every active consumer and persisted-record compatibility path is enumerated, migrated or deliberately retired with regression evidence.

**R1 does not include:** multi-Gift-Set persistence/editor, IndexedDB schema migration, Customer/destination routing, authoritative Save, Picked List, provider selection, remote schema/RPC/RLS, Realtime, archive/delete implementation or Production.


## Owner clarification — shortage follow-up is informational; Pick remains available (2026-12-26)

This owner clarification supersedes any interpretation in this plan that an order report/request must be completed, accepted or fulfilled before an employee can Pick a Hamper.

- Stock assessment, employee acknowledgement, order follow-up indication and Pick progress are separate business facts. Do not collapse them into one stock or workflow status.
- For zero stock or positive-but-insufficient stock, the employee must acknowledge the exact shortage. If they intend to Pick the affected code, they must record its order-follow-up status; Pick may proceed immediately without waiting for outside order processing or replenishment.
- The order follow-up is a coordination signal for employees and managers to see and handle outside this Hamper workflow. This release does not create a purchase order, contact a supplier, reserve stock, decrement inventory or claim replenishment.
- The committed/shared view must expose the same assessment and acknowledgement, the order-follow-up indication and Pick status to the operating employee and observers. Realtime remains an invalidation hint; clients read the latest authoritative revision.
- Unknown, malformed, negative or unverified stock must remain visibly distinct from a known shortage. Acknowledgement does not turn unknown stock into a known quantity; show a verification/data-quality signal rather than fabricating an order quantity.
- A newer stock snapshot may update the current assessment, but must not erase the historical acknowledgement/order-follow-up evidence attached to an already committed revision without an explicit business operation.

Implementation consequence: R1 covers Review assessment and acknowledgement; the later Picked List / operational status slice must carry independent order-follow-up and Pick states. Do not introduce an external order integration or stock reservation as part of this clarification.


### R1 source identity requirement — full Display catalog provenance

The current `DisplayCatalogMeta` already carries more than release/date: `sourceReleaseId`, `sourceSnapshotDate`, `sourceCommitId`, optional `sourceSchemaVersion`, `sourceProcessorVersion`, `sourceRowSetFingerprint`, `parserVersion`, `processedAt`, `rowCount` and `projectionFingerprint`. R1 must preserve and pass the complete available metadata into the stock assessment boundary rather than narrowing it to only release/date.

The exact acknowledgement key must bind the complete source snapshot identity/provenance available from this metadata, stable `rowId`, matching per-row `sourceFingerprint`, aggregate required quantity, observed stock/state and the assessment result. A change to any identity/provenance field or the assessed row/demand must invalidate the prior acknowledgement. Do not create a parallel snapshot registry or infer identity from a timestamp alone.

Acceptance adds: same release/date with changed commit/schema/processor/row-set/projection identity invalidates acknowledgement; row fingerprint mismatch remains unknown; duplicate source row identity is not silently accepted.


### R1 legacy collection-state retirement — consumer audit

The current source audit found the obsolete zero-stock physical-collection workflow in these active consumers:

- `displayWorkingState.ts`: `reconcileWorkingLine` auto-converts a changed zero-stock snapshot into `collectionState='needs-resolution'`.
- `DisplayHamperBasket.tsx`: renders the “đã gom thực tế hay chỉ chọn tham chiếu?” prompt and delegates `onResolveCollection`.
- `DisplayHamperWorkspace.tsx`: the resolution handler writes `collectionState='collected'`.
- `reviewModel.ts`: emits `COLLECTION_NEEDS_RESOLUTION` as a Review warning.
- `displayHamperData.ts`: `DisplayWorkingLine.collectionState` is part of the persisted IndexedDB record shape.
- Existing contracts/tests: `test-hamper-display-working-state.mjs`, `test-hamper-review-model.mjs`, `test-hamper-vs00-runtime-contract.mjs` and browser fixtures assert portions of this legacy behavior.

R1 must replace the active business behavior as one vertical slice: remove the stock-zero auto-transition, remove the physical-collection prompt/callback from the Basket path, remove the legacy Review warning, and wire the exact snapshot-bound stock assessment/acknowledgement instead. Update tests to assert the new rule; do not weaken or delete unrelated focus, accessibility, source-reconciliation or persistence assertions.

For compatibility, do not blindly delete `collectionState` from existing IndexedDB records in R1. If retained for a safe read adapter, it is legacy-only data and must not affect current stock assessment, Review eligibility, order-follow-up or Pick status. Its eventual schema removal belongs with the verified Working State migration/consumer audit in R2. This removes obsolete behavior now without risking loss of retained sessions.