# HMP-SPEC-05 — Integrated Implementation Plan

**Status:** Drafted for owner review; not implementation authorization.  
**Scope:** One internal store, one Hamper workflow, no Customer capability in the current release.  
**Authority:** HMP-SPEC-01 business contract, HMP-SPEC-02 ED/View contracts, HMP-SPEC-03 PCR-01 data/cache contract and HMP-SPEC-04 commit/security contract.  
**Change boundary:** Documentation only. No runtime, IndexedDB, database, Supabase, Realtime, Worker or Production changes.

## 1. Delivery objective

Deliver a reliable single-store Hamper workflow in which employees can discover products, compose one or more Hamper configurations, set the count of identical physical Hampers per configuration, review prices and aggregate inventory demand, and explicitly confirm only when all required business validations pass.

The implementation must preserve local-first composition, explicit Save/Commit, Picked List committed-state integrity, concurrent-edit safety, offline recovery and distinct Desktop/Mobile interaction design.

## 2. Explicit scope

### Included
- One internal store and authenticated employee operations.
- Seasonal Derived Cache as the sole product/stock source.
- Local Working State and recovery.
- Hamper configurations, product lines, per-Hamper quantities and physical Hamper counts.
- Price interpretation and monetary calculations under the approved price contract.
- Aggregate stock-demand feasibility at Review and immediately before confirmation.
- Picked Hamper List committed projection.
- Explicit create/update Save, idempotency, expected revision and read-back.
- Local edit Working State and multi-employee reconciliation.
- Accessible responsive UI, tests, CI, device acceptance and rollback.

### Excluded from this release
- Customer profile, phone matching, PII, Customer Context, customer-specific cache/UI/deletion.
- Branch/site selection, branch partitioning, cross-branch inventory or transfers.
- Stock reservation, stock decrement, POS bundle behavior or inventory posting.
- Ready-made catalog until its upstream feed is approved.
- Production deployment and any implementation not separately authorized.

## 3. Core domain calculations

For configuration (h):
- Per-Hamper merchandise total = (sum_p appliedUnitPrice_{h,p} 	imes lineQty_{h,p}).
- Extended total = per-Hamper total × configured Hamper count.

For the whole Context:
- Context monetary total = sum of all configuration extended totals.
- Required inventory quantity for product (p) = (sum_h(lineQty_{h,p} × hamperCount_h)), aggregated by stable source product identity.
- Shortage = max(0, required − available valid snapshot quantity).

Example: A×1, B×2, C×3 per Hamper; count=4 → A=4, B=8, C=12 required. If B stock=3, shortage=5; final confirmation is blocked. This is a snapshot feasibility check, not a reservation/decrement.

Unknown, malformed, negative or stale-beyond-approved-policy stock is unresolved and blocks final confirmation. The freshness threshold must be derived from the actual Seasonal snapshot contract.

## 4. Dependency-ordered slices

| Slice | Deliverable | Required evidence | Gate |
|---|---|---|---|
| S0 — Audit | Verify Seasonal source identity/stock freshness, current auth/roles, existing UI/data consumers and current runtime baseline | Source audit and gap register | No assumptions carried forward |
| S1 — Domain calculations | Pure functions for per-Hamper totals, extended totals, Context totals, aggregate demand and shortage | Unit tests and property/invariant tests | Exact arithmetic and no double multiplication |
| S2 — Review UX | Hamper count, per-Hamper vs aggregate demand, available/shortage/unknown state | ED spec, interactive prototype, Desktop/Mobile review | Employee can understand and resolve shortage |
| S3 — Confirmation gate | Last-moment revalidation; block insufficient/unresolved stock; preserve local work | Domain/integration tests, source-refresh race tests | No false confirmation |
| S4 — Local state/recovery | Working State persistence, source snapshot provenance, refresh/reconnect recovery | IndexedDB audit, migration/recovery tests if needed | No lost local intent |
| S5 — Authoritative commit | Atomic idempotent Save, expected revision, read-back and Picked List update | SPEC-04 approval, integration/security tests | Server authority verified |
| S6 — Edit/concurrency | Separate local Edit Working State, three-way reconciliation, stale rejection, uncertain outcome recovery | Two-employee and failure-injection tests | No lost update or duplicate commit |
| S7 — Integrated acceptance | Full journey and regression review | Exact-head CI, physical devices, offline/reconnect and owner acceptance | Explicit acceptance before release |

Each slice must be independently reviewable. Do not combine unrelated refactors or introduce speculative schema migrations.

## 5. Data and consistency invariants

1. Seasonal Derived Cache is the sole source for product and stock facts.
2. Product demand aggregation uses stable source product identity, never names or array indexes.
3. Picked List is a read-only projection of verified committed records.
4. Editing an existing record creates a separate local working copy with base revision.
5. Only explicit Save changes authoritative committed data.
6. Remote events invalidate; they do not transport or overwrite business payload.
7. Expected revision is enforced atomically at the authoritative persistence boundary.
8. Idempotency key is bound to a frozen request payload; uncertain outcomes are resolved before retry.
9. Reconciliation preserves local intent and flags overlapping conflicts.
10. Derived totals and stock demand are recomputed after composition/count reconciliation.
11. No stock reservation/decrement/POS side effect.
12. Customer and branch/site data are not introduced in the current release.

## 6. Minimum test matrix

### Domain
- A×1/B×2/C×3 at count 1 and count 4.
- B×2 × 4 with stock 3 → required 8, shortage 5, blocked.
- Exact stock boundary passes; one below fails.
- Multiple configurations aggregate same product ID.
- Similar labels with different product IDs remain separate.
- Duplicate lines with same product ID aggregate demand deterministically.
- Increase/decrease count, line quantity, remove/replace and snapshot refresh.
- Unknown, malformed, negative and stale stock block.
- Snapshot change between Review and confirmation forces recalculation.
- Price unresolved and stock unresolved remain separate blockers.
- No double multiplication and no hidden quantity clamping.

### UI/UX
- Desktop dense review remains scannable and totals are not duplicated.
- Mobile demand rows keep required/available/shortage together; no horizontal overflow.
- Primary confirmation remains visible/reachable and disabled during blocking states.
- Count changes update demand and extended totals without View reset.
- Focus, scroll, keyboard, screen-reader announcements and Reduced Motion.
- No success motion or Saved state before authoritative success.

### Persistence/concurrency
- Explicit Save only; offline edits remain local and are not reported as shared success.
- Two employees edit disjoint and overlapping scopes.
- Stale revision rejection preserves local edits.
- Duplicate/out-of-order/missed events and cursor-gap recovery.
- Uncertain Save outcome and idempotent retry.
- Local cache failure after remote commit and read-back recovery.
- Account/session isolation and deleted/tombstoned record handling as applicable.

## 7. CI and device acceptance

- Run unit/domain tests for every calculation and invariant.
- Run integration tests for source refresh, Review gate, commit and cache projection.
- Run Playwright on exact final head for core journeys, responsive geometry, keyboard and regression.
- Record exact commit SHA and workflow run; never infer pass from an earlier commit.
- Test physical iOS Safari and Android Chrome for touch, safe areas, sheets, focus, scrolling and motion.
- Test offline → reconnect, source refresh during composition, two employees and uncertain network outcomes.
- CI/Chromium evidence is not physical-device acceptance.

## 8. Rollback and recovery

- Keep domain calculation, Review presentation and persistence changes in separable slices.
- Any approved local schema migration must be versioned, idempotent and preserve recoverable Working State; test upgrade and recovery before rollout.
- Remote commit changes must remain backward-compatible across the approved client transition and preserve idempotency/revision enforcement.
- Never roll back by deleting committed Hamper data.
- Production rollout requires a separate explicit approval and recovery plan.

## 9. Open audit items before implementation

- Confirm stock field semantics, snapshot freshness/LKG and update cadence from actual Seasonal source code/contracts.
- Confirm trusted employee identity and operation roles from current DEV AUTH; no branch/site claim is needed.
- Confirm applied-price parser fixtures, numeric representation and rounding policy from actual source data.
- Confirm current IndexedDB/runtime contracts and migration hazards.
- Confirm exact Review and confirmation surfaces/prototype acceptance.
- Close SPEC-04 atomic commit/security contract without Customer or branch dependencies.

## 10. Approval gate

This plan is drafted, not approved. Before implementation, review the complete SPEC-01…05 package and explicitly approve the bounded slices. Until then, no runtime code, IndexedDB schema, Supabase/database/RPC/RLS/Realtime, Worker, Production or deployment changes are authorized.
