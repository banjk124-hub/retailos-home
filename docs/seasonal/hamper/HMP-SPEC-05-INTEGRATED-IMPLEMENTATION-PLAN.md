# HMP-SPEC-05 — Integrated Implementation Plan

**Status (2026-12-26):** Integrated target plan; DEV Runtime is owner-authorized after documentation merge and exact-main re-audit. Current executable slice state is maintained in HMP-RUNTIME-IMPLEMENTATION-PLAN.md; this document remains the higher-level business/data/acceptance plan.  
**Scope:** One internal store, one Hamper workflow, optional Customer association resolved at Review; no separate Customer workflow or cache.  
**Authority:** HMP-SPEC-01 business contract, HMP-SPEC-02 ED/View contracts, HMP-SPEC-03 PCR-01 data/cache contract and HMP-SPEC-04 commit/security contract.  
**Execution boundary:** The documentation baseline has been merged and DEV Runtime work is proceeding in isolated slices from verified main. Production remains excluded. Provider/schema/write work remains separately gated.

## 1. Delivery objective

Deliver a reliable single-store Hamper workflow in which employees can discover products, compose one or more Hamper configurations, set the count of identical physical Hampers per configuration, review prices and aggregate inventory demand, and explicitly confirm when required business validations pass and any stock-shortage or stock-unknown exception has been explicitly acknowledged.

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

Example: A×1, B×2, C×3 per Hamper; count=4 → A=4, B=8, C=12 required. If B stock=3, shortage=5; show the shortage and require explicit employee acknowledgement, but allow Hamper confirmation. Confirmation records the shortage against the committed revision; it does not reserve/decrement stock or create a purchase order.

Unknown, malformed, negative or stale-beyond-approved-policy stock is an unresolved availability exception. It must be disclosed and explicitly acknowledged before confirmation; it is never treated as available. The freshness threshold must be derived from the actual Seasonal snapshot contract. Ambiguous product identity or invalid composition remains a data-integrity blocker.

## 4. Dependency-ordered slices

| Slice | Deliverable | Required evidence | Gate |
|---|---|---|---|
| S0 — Audit | Verify Seasonal source identity/stock freshness, current auth/roles, existing UI/data consumers and current runtime baseline | Source audit and gap register | No assumptions carried forward |
| S1 — Domain calculations | Pure functions for per-Hamper totals, extended totals, Context totals, aggregate demand and shortage | Unit tests and property/invariant tests | Exact arithmetic and no double multiplication |
| S2 — Review UX | Hamper count, per-Hamper vs aggregate demand, available/shortage/unknown state | ED spec plus direct Desktop/Mobile implementation and browser/device review; interactive prototype is optional only for a concrete unresolved risk | Employee can understand and resolve shortage |
| S3 — Confirmation gate | Last-moment revalidation; require explicit acknowledgement for insufficient/unknown stock; block invalid identity/composition; preserve local work | Domain/integration tests, source-refresh race tests | No silent shortage acceptance; no false availability claim |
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
- B×2 × 4 with stock 3 → required 8, shortage 5, acknowledgement required; confirmation remains possible.
- Exact stock boundary has no shortage exception; one unit below requires acknowledgement and remains confirmable after acknowledgement.
- Multiple configurations aggregate same product ID.
- Similar labels with different product IDs remain separate.
- Duplicate lines with same product ID aggregate demand deterministically.
- Increase/decrease count, line quantity, remove/replace and snapshot refresh.
- Unknown, malformed, negative and stale stock require acknowledgement when the source/identity is otherwise usable; they do not hard-block Add or final confirmation by themselves. Invalid product identity, missing source row, invalid composition and unsafe arithmetic remain blockers.
- Snapshot change between Review and confirmation forces recalculation.
- Unresolved price prevents a valid complete monetary total and blocks any commit that requires a valid applied price under the existing approved price contract. Stock shortage/unknown/stale is a separate acknowledgement-required exception, not a confirmation blocker after explicit acknowledgement. Invalid product identity, missing source row, invalid composition and unsafe calculations remain blockers.
- No double multiplication and no hidden quantity clamping.

### UI/UX
- Desktop dense review remains scannable and totals are not duplicated.
- Mobile demand rows keep required/available/shortage together; no horizontal overflow.
- Primary confirmation remains visible/reachable; it is disabled for hard data-integrity blockers and remains gated by explicit acknowledgement for stock exceptions.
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

- Confirm stock field semantics and source identity from Seasonal code. Owner confirms the stock snapshot is updated daily. Implementation must use the actual snapshot date/publish identity and expose missing, failed or older cached snapshots honestly; do not reopen the daily cadence or invent a fixed TTL. The source processor's `ready` state alone does not prove that the snapshot is today's publication.
- Confirm trusted employee identity and server-side Owner/employee operation checks from current DEV AUTH. Current business permission decision: all active employees may view/create/edit and perform Gỡ/Xóa operations. Destructive actions require explicit confirmation; server-side authorization, atomicity and recovery must be verified before implementation. No branch/site claim is needed.
- Verify the Hamper-owned parser against the already approved rules in `OWNER_DECISIONS_AND_NEXT_PLAN.md` §2.2 using real source fixtures. Do not reopen or reinterpret the price policy. If a source example cannot be classified by that contract, record the exact example and raise only that uncovered case for Owner decision; do not invent a price. Keep implementation precision/rounding consistent with the already accepted contract and identify any genuinely unspecified technical representation separately.
- Confirm current IndexedDB/runtime contracts and migration hazards.
- Confirm exact Review and confirmation ED contracts and acceptance evidence; no mandatory prototype gate.
- Close SPEC-04 atomic commit/security contract without Customer or branch dependencies. It must support shared Picked Hamper List, revision checks at the authoritative write boundary, preserving a second employee's unsaved work, overlap conflict resolution, recalculation after remote changes, Customer detach, cascading Customer delete and one-Hamper delete, each with explicit UI scope, server authorization, atomicity and offline reconciliation.

## 10. Approval gate

This plan is the implementation sequence to execute after the documentation PR is merged and the exact merged main has been re-audited. Runtime implementation is DEV-only and must start from verified main. Production remains excluded. Remote persistence remains gated by the source-backed authorization and whole-RetailOS provider/capacity decision.


## 11. DEV source audit — current implementation baseline

Audit performed against DEV default-branch source during this SPEC-05 pass. This records source evidence, not runtime/device verification.

### 11.1 Existing data path

- `displayHamperData.ts` projects the existing Seasonal Derived Cache into `DisplayProduct`; product projection includes stable `rowId`, `stockRaw`, parsed `stock: number | null`, source fingerprint and typed price.
- `DisplayCatalogMeta` already tracks `sourceReleaseId`, `sourceSnapshotDate`, `sourceCommitId`, source schema/processor identity and row-set fingerprint.
- `DisplayWorkingLine` stores `stockAtSelection` and collection state. `DisplayWorkingState` currently stores source release ID and snapshot date, but not the full source commit/schema identity available in the catalog metadata. SPEC-03 must decide how the Review decision records exact source provenance without bloating each line or duplicating authority.
- `DisplayHamperWorkspace.tsx` currently revalidates the selected product row against Seasonal before Add and blocks a selected row when its current stock is non-positive. This was the legacy runtime gate at the time of the audit. The binding correction in §11.4 removes stock from Add eligibility while retaining availability feedback and deferring shortage/unknown acknowledgement to Review. Add does not mean physical collection. Ambiguous identity or missing/unresolvable source rows remain selection blockers.
- Current Working State is local IndexedDB; the current source uses Supabase Auth session to obtain the user ID for local scope. That fact alone does not establish an employee role/permission contract and does not imply Hamper business writes.

### 11.2 Existing Review and UI gap

- `reviewModel.ts` currently validates composition emptiness, source missing/ambiguous/changed/unverified, unresolved price, invalid line quantity, collection resolution and total overflow.
- It does not currently accept a Hamper-count/configuration model, aggregate demand by product identity, compare required demand with available stock, or produce shortage/unknown-stock issues. The current Add gate also needs to be changed so a stock exception does not prevent the employee from composing the demand that Review must evaluate.
- `DisplayHamperPresentation.tsx` currently shows line count, unit count, monetary total, blocking/warning counts and line totals. Its Commit control is explicitly disabled as “Commit chưa khả dụng”.
- Therefore quantity-aware Review is a **new domain/UI capability**, not an already-implemented behavior to be assumed. The current UI must not be described as supporting multi-Hamper count confirmation or stock sufficiency.

### 11.3 Required data/UI reconciliation

- Keep `DisplayProduct.stock` as source-derived availability evidence; do not use `stockAtSelection` alone as current available quantity after source refresh.
- Review must consume the current reconciled catalog stock and stable row identity, while retaining the source snapshot identity used for the result.
- The Working State must preserve employee composition/count intent across source refresh. A refreshed stock value invalidates only the affected feasibility result; it must not overwrite the employee's quantities.
- The exact source commit identity should be available to Review/confirmation so the UI can say which snapshot was evaluated. Define a minimal representation in PCR-01 before implementing it.
- Do not treat an Auth user ID as trusted employee role. Verify the actual AUTH/role contract before any authoritative Save implementation.


## 12. Stock snapshot semantics and quantity confirmation — binding implementation detail

### 12.1 Source facts and terminology

- The current Seasonal ton-gia projection exposes stockRaw and parsed integer stock or null; the Hamper projection carries the source snapshot identity (release, snapshot date, source commit, schema/processor identity).
- Treat this value as the **stock quantity reported by the selected Seasonal snapshot**, not as a live counter, reservation-aware available-to-promise quantity or guaranteed shelf quantity. No reservation/decrement behavior exists in this specification.
- stockAtSelection is historical line provenance only. It must not be used as the current comparison value after a source refresh.
- Keep product identity ambiguity and source-row identity explicit. Do not merge products by display name, barcode alone, array position or a lossy normalized label. If the source cannot establish an unambiguous stable identity, block the affected demand calculation.

### 12.2 Aggregate demand invariant

For every configuration and stable product identity:

required(p) = Σ(configuration Hamper count × per-Hamper line quantity)

shortage(p) = max(0, required(p) − snapshotStock(p))

The sum is across all configurations in the current Context. Reject invalid counts/quantities, unsafe integer multiplication/addition and duplicate/ambiguous identity conditions rather than silently rounding, clamping or omitting demand.

### 12.3 Confirmation protocol

- Recompute when Hamper count, line quantity, composition, source identity or source snapshot changes.
- Re-read the latest valid local Seasonal Derived Cache and revalidate immediately before the final confirmation action. If the source changed, recalculate against the new snapshot before proceeding.
- If stock is null, malformed, negative or stale under the approved source policy, mark the product **unknown/unresolved** and require explicit acknowledgement before confirmation. Never coerce null to zero or treat it as available. If product identity is unresolved/ambiguous, block confirmation because demand cannot be safely attributed.
- If required exceeds snapshot stock, show required, snapshot stock and shortage; require an explicit employee acknowledgement. The employee may still confirm the selected composition and Hamper count, including the intent to arrange replenishment later. Do not silently reduce quantities or imply that stock has been reserved.
- Never silently reduce Hamper count or line quantity. Preserve the employee's Working State, Review position, focus and scroll while they resolve the issue.
- The source's actual freshness/LKG policy must be audited and referenced. Do not introduce a guessed fixed TTL or claim snapshot feasibility guarantees live physical availability.
- Current source implementation has no age-based freshness threshold: Seasonal sync marks the projection ready when it reconciles the currently committed Shared Cache dataset, while missing source or processing failure may mark the retained last-known-good projection stale/degraded. Therefore `ready` means processor reconciliation succeeded for that committed source identity; it does not prove that the business snapshot itself is recent enough. No fixed maximum age may be assumed until the publisher cadence and acceptable stock-age policy are explicitly specified.

### 12.4 Test invariants

- Count 1 and count N; exact-stock boundary; one-unit shortage; stock zero; null/malformed/negative/stale.
- Multiple configurations containing the same product identity aggregate before comparison.
- Same display name with different identities never merges; ambiguous identity blocks.
- Large values that exceed safe integer multiplication or addition block.
- Quantity and snapshot changes invalidate the prior Review result; final confirmation revalidates and captures any acknowledgement against the exact evaluated snapshot.
- No double multiplication, hidden quantity clamping, stock reservation, decrement or POS side effect.

## 13. Owner-confirmed shared access, concurrent editing and retention

### 13.1 Shared list and permissions

- Picked Hamper List is shared across the one internal store. It is not partitioned by creator, employee, device or department.
- Every active authenticated employee may view the shared list, create/edit Hamper data, and perform Gỡ/Xóa operations. Destructive actions require explicit confirmation and server-side authorization.
- Customer detach, Customer cascade delete and one-Hamper delete are separate operations. Their authorization must be enforced server-side; no Owner-only Archive/Restore rule applies.
- Creator/editor identity and timestamps are audit information, not ownership restrictions.
- Server-side authorization must enforce these rules. Hiding a button in the PWA is not sufficient.

### 13.2 Save and simultaneous work

- Only an explicit employee Save changes the shared committed record.
- A successful Save creates one new authoritative Context revision. The client reports shared success only after the committed revision has been read back and verified.
- When another employee saves, the system signals other devices. A receiver that is currently editing must preserve its unsaved Working State and inform the employee; it must not close, overwrite or silently save that work.
- The receiver fetches the newest committed Context and compares the version it originally opened, its current local edits and the remote version.
- Non-overlapping edits may be combined while retaining the receiver's edits as unsaved work. Overlapping or structurally dependent edits require explicit employee resolution.
- Any affected derived values (quantities, totals, aggregate stock demand and stock acknowledgement summary) are recalculated after reconciliation. Previous Review/acknowledgement results are invalid if their input composition, count or snapshot identity changed.
- The receiver must explicitly Save again against the new base revision.
- The authoritative write must reject stale revisions atomically, even if the Realtime notification has not arrived. Realtime latency is not a data-integrity control.
- On focus, reconnect and before Save, the client must repair missed notifications by checking the latest revision. Offline work remains local and is never reported as shared success.

### 13.3 Customer detach, Customer delete and Hamper delete

- Gỡ Customer removes only the association from the selected Context/group; all Hamper configurations, Product Lines and quantities remain and are reprojected as anonymous entries.
- Xóa Customer deletes the Customer and all Hamper data belonging to that Customer. The employee must explicitly confirm the complete cascade scope.
- Xóa one Hamper deletes only that Hamper and its Product Lines; sibling Hampers and Customer data remain.
- Product Line deletion/edit is a local micro-edit and is included in the next explicit Save.
- Customer detach, Customer cascade delete and one-Hamper delete execute immediately after confirmation as separate atomic, idempotent and permission-checked transactions.
- No user-facing Archive/Restore state or 3-day Restore window applies. Any temporary non-PII deletion marker is synchronization metadata only and must have a defined retention/expiry policy.
- Provider storage reclamation is separate from logical deletion; do not promise immediate physical quota reduction.


### 13.4 Required two-employee acceptance scenarios

1. A saves while B is editing a disjoint field: B is notified, keeps local edits, receives A's change, sees recalculated values and can explicitly save against the new revision.
2. A and B change the same field: B receives a visible conflict and chooses the final value; neither edit disappears silently.
3. A saves while B is offline or Realtime is delayed: B's local work remains; on reconnect/focus/pre-save, B fetches the latest revision and reconciles before saving.
4. Both submit Save from the same base revision: only the first accepted revision commits; the other receives a stale-revision result and retains its Working State.
5. A Save succeeds but the response is lost: retry resolves the same request and does not create a second revision.
6. Customer or Hamper is deleted while another employee is editing: the stale target is invalidated and Commit is blocked; no old cache can recreate it.
7. Customer detach preserves all Hamper data and reprojects it as anonymous.
8. Customer deletion atomically removes all dependent Hamper data; an offline device converges to the latest final state.



## Owner correction — unified Customer-first Hamper Context with optional Customer identity (2026-12-25)

This decision supersedes every conflicting 2026-12-25 statement that Customer is excluded, deferred, future-only, or not part of the current Hamper workflow. It also supersedes any interpretation that Display and Customer are two separate creation workflows.

**Binding business interpretation**

1. There is one Hamper workflow and one Context aggregate. Customer is the primary/generalized business model, but Customer identification is optional at Review; it is not a separate workflow selector or a prerequisite for composing a Hamper.
2. The employee composes Hamper(s) in the same workspace without Customer lookup or selection being required during composition. At final Review, the employee may enter Customer details or select an existing Customer grouping; the system derives presentation and association only from the employee's explicit decision:
   - **No Customer identified:** Customer fields remain empty/null. The Context is a valid anonymous/display-style Hamper record. The normal case is one Hamper configuration; do not create a fake Customer or require Customer data.
   - **Customer identified:** associate the Context with that Customer. The Customer Context can contain multiple Hamper configurations, because one Customer may pick multiple baskets. Present and manage the result in the Customer context.
3. The two cases are one data model, not two capabilities, caches, workflows, commit paths or Picked List systems. Use one Context → zero-or-one Customer association → one-or-more Hamper configurations → Product Lines. Customer association is nullable; the Context and Hamper identity remain valid without it.
4. The generalized model must support the more expressive Customer case (one Customer Context with multiple Hampers) without making the common anonymous/display case cumbersome. A no-Customer Context normally contains one Hamper, but this is a UI/business default, not a schema cardinality restriction.
5. Review must not ask the employee to choose “Display” versus “Customer”. It determines the case from the resolved Customer state. If all Customer-identifying fields are empty and no existing Customer is selected, treat it as no Customer. If Customer details are partially entered or ambiguous, do not silently create/match a Customer or misclassify the data; show a clear completion/resolve path and preserve the composition.
6. Do not invent mandatory Customer fields. If prior Customer-associated records exist in the committed Picked List, audit those records and the previously selected phone-primary matching rule before defining normalization/duplicate resolution. Do not assume an external Customer master/feed: new Customer details originate from employee-entered consultation information at final Review. Define privacy, visibility, retention and persistence only for fields actually collected. An empty Customer is not a Customer record.
7. Both cases use the same explicit Context Save, revision, local Working State/Edit Working State, shared Picked Hamper List, concurrency, explicit detach/delete and authoritative read-back contracts. Customer association and its authorized fields are included in the same atomic Context aggregate when present.
8. No Customer-specific second cache is required. Keep one Hamper feature cache boundary and the shared committed Picked List replica. Customer association and Customer presentation are projections/relationships within the unified model, not a separate writable cache or workflow.
9. Ready-made Kit remains separate and deferred. Single internal store remains the current deployment scope. Existing stock acknowledgement, price interpretation and employee/Owner permissions remain unchanged.

**Required specification reconciliation**

- Reopen Customer as an in-scope optional association and Review branch, not a deferred feature.
- Restore Customer data audit and privacy/security decisions as required specification gates only for the fields actually collected/persisted. Do not block anonymous Hamper composition on Customer fields.
- Define how the Picked List presents anonymous single-Hamper Contexts versus Customer-associated multi-Hamper Contexts without splitting the underlying aggregate.
- Reconcile Customer matching/selection, Context creation/continuation and the existing phone-primary decision against actual DEV data before finalizing field requirements.
- Update ED, PCR-01, RD-04 and SPEC-05 consistently. Do not initialize runtime or change schemas until the complete corrected specification and plan are approved.

This is a binding correction to the business model, not implementation authorization.

## Planning correction — Customer intake and Cloudflare-first platform (2026-12-25)

This planning correction adds owner-supplied Customer fields and a Cloudflare-first platform preference. It does not authorize execution of implementation stages.

### Specification work sequence

1. **Customer intake contract:** name + phone as core identity; company name + MST optional; requested Hamper quantity + budget stored against the Context/request, not the permanent Customer profile.
2. **Resolve semantics:** budget basis (per Hamper vs total Context), requested-vs-actual quantity, phone normalization/duplicates, Customer create/select timing, PII access/retention/deletion and MST validation.
3. **Review ED:** preserve the same composition and Review; resolve anonymous vs Customer-associated presentation from actual Customer state. Partial identity remains unresolved without losing work.
4. **Quote/export boundary:** record the supplied workbook as a later local quote-output reference. Define pricing, VAT, discounts, quote numbering, validity, file mapping and local generation in a separate future specification. Do not calculate or export now.
5. **Platform architecture:** validate Workers + D1 as preferred API/data plane; evaluate Durable Objects only for required realtime coordination; use R2 only for retained objects, and KV only for non-authoritative data. Audit existing Supabase Auth/Realtime usage before retaining any Supabase capability.
6. **Operational proof:** concurrency/CAS, atomic Context aggregate save, idempotency, recovery, backups, quota monitoring and a paid-tier escape hatch must be demonstrated before implementation approval.

### Cost and capacity principle

The design target remains one internal store and approximately 60 employees. Cloudflare Free is preferred as the starting tier, not treated as unlimited capacity. D1's daily read/write quotas and storage cap, Workers' request/CPU limits and any Durable Objects/Queues limits must be instrumented. Optimize for indexed reads, batched writes and snapshot/local-cache reads. Supabase is used only where a concrete audited need remains and must not become a second source of truth.

### Implementation order after owner approval

Owner has directed this sequence: exact-head CI green → merge this documentation PR → re-audit merged DEV `main`, source, active migrations and tests → begin DEV Runtime implementation on that verified `main`. Remote persistence/schema/provider work remains gated by source-backed server authorization, atomicity, idempotency, recovery and whole-RetailOS provider/capacity validation. Do not provision Cloudflare resources or alter Supabase before those gates close.

## Owner correction — whole-RetailOS Free-tier strategy and context routing (2026-12-25)

### Platform strategy correction

Do not plan a Cloudflare-only backend or assume Supabase is excluded from Hamper. Treat Cloudflare and Supabase as a shared RetailOS platform portfolio. Allocate each capability (API/compute, relational database, Auth, Realtime, object storage, cache and background jobs) to the provider with the best fit while keeping total current and future RetailOS usage inside the combined Free-tier budgets. There is no planned paid-tier dependency.

Before selecting the Hamper database, compare D1 and Supabase Postgres using actual aggregate transaction, concurrent revision/CAS, query, backup/restore, auth integration and realtime requirements. One authoritative write owner per data domain; no dual-write. Track quota headroom across all modules and define safe degradation/recovery. Do not mistake a free quota for unlimited capacity.

### Context-driven orchestration in Review

- Keep selected Customer and request intent in the active composition Context.
- For an existing Customer, Review presents two explicit destinations: create a new request/Context, or supplement an existing eligible request/Context belonging to that Customer.
- Show the existing eligible requests and enough summary to distinguish them. Do not ask for Customer identity again if the selected Customer has not changed.
- Never append automatically based only on Customer match. The employee chooses the destination; if they change Customer/destination, update choices without losing composition.
- If no Customer was identified, the normal anonymous/display Context remains available.
- Budget is normally a per-Hamper reference, stored with the current request Context, and is not a permanent Customer property or a hard price ceiling by default.

### Approval sequence

Before remote persistence/schema/provider work, platform proof must evaluate both providers and the whole-RetailOS Free-tier allocation before selecting data authority. This does not block the owner-approved DEV Runtime audit and implementation sequence after documentation merge; no Production deployment is authorized.


## Successor specification — Context lifecycle and runtime alignment

[HMP-SPEC-06](./HMP-SPEC-06-CONTEXT-LIFECYCLE-AND-RUNTIME-ALIGNMENT.md) continues this integrated plan by defining Context lifecycle, Customer-preserving request routing, supplement eligibility, aggregate revision/conflict behavior and the verified current runtime gaps. SPEC-05 and SPEC-06 form the integrated specification baseline for the approved next step: merge after exact-head CI, re-audit merged DEV `main`, then begin DEV Runtime. Remote infrastructure/schema/provider work remains separately gated.


## Implementation plan invariant — supplement append (owner-confirmed 2026-12-25)

**Decision status: CONFIRMED by the owner.** When an employee explicitly chooses to supplement an eligible existing Context, the incoming composition is appended as one or more new Hamper configurations within that Context.

Binding invariants:
1. Every existing committed Hamper configuration and its Product Lines remain unchanged by the supplement operation.
2. The incoming composition becomes a distinct new configuration (or distinct configurations where the working composition explicitly contains more than one), with its own stable identity, physical Hamper count and Product Lines.
3. Do not merge incoming Product Lines into an existing configuration, overwrite an existing configuration, or reinterpret a supplement as an edit.
4. The operation is an explicit Save against the whole Context aggregate, with authoritative eligibility and Customer checks, expected-revision/CAS, atomic persistence, idempotency and verified read-back.
5. A stale revision, changed lifecycle state, failed eligibility read or unknown Save outcome preserves the exact local composition and requires reconciliation; never redirect or retry as a second logical append.
6. Editing an existing committed configuration remains a separate Option B local Edit Working State + explicit Save flow. Any three-way merge used to reconcile concurrent edits is not supplement semantics and must not be reused to merge a new composition into an existing configuration.

This decision resolves the supplement semantics gate in HMP-SPEC-06. It does not approve implementation, schema, provider, authorization, delete permission, provider or deployment choices. Those remain governed by the full specification and owner approval gate.


## Integrated Runtime execution correction — 2026-12-25

The current plan must be executed only after the documentation PR is merged and the exact merged main has been re-audited. Do not branch Runtime from the documentation branch or from an earlier source snapshot. Runtime work is DEV-only; Production is excluded.

The implementation must be coordinated across business rules, data contracts, PCR-01 and ED in each slice. Do not complete UI first and retrofit data behavior later.

### Required work order
1. Re-audit merged main: source files, IndexedDB stores/versioning, migrations, current tests, permissions/Auth, provider bindings and actual active remote objects. Separate verified AS-IS from historical migrations and proposed TO-BE.
2. Establish the domain contract: Customer-optional Context, multiple Hamper configurations, Product Lines, anonymous/customer Picked List projections, detach/delete semantics, and request-level budget with per-configuration override.
3. Establish local state ownership: Composition, resumable Working Session, Edit Working State and committed Picked List projection remain separate. Preserve the current workspace foundations unless source evidence requires change.
4. Establish transaction contract: micro-edits batch to one explicit Save; top-level detach/delete execute immediately after confirmation; all writes are atomic, idempotent and revision-checked.
5. Establish concurrency contract: three-way comparison of base/local/latest state; retain non-conflicting changes; recalculate dependent values; require employee resolution for conflicts; block stale commits to deleted targets.
6. Establish synchronization contract: one post-commit final-state event, no polling, event coalescing, scoped incremental reconciliation, durable cursor, open/foreground/reconnect catch-up before online list display, and authoritative snapshot fallback after cursor expiry.
7. Build ED and PCR-01 together for every user journey and state, including empty/loading/offline/unverified/conflict/deleted/unknown-outcome states.
8. Add automated tests at domain, persistence, transaction, event, recovery and browser layers. Then validate on physical iOS Safari and Android Chrome; visual acceptance alone is insufficient.

### Engineering responsibility and evidence
The implementation owner must report, for each slice:
- what existing source was kept, upgraded, replaced or removed and why;
- the authoritative data owner and transaction boundary;
- state/cache ownership and migration compatibility;
- concurrency and failure behavior;
- event/cursor and recovery behavior;
- tests added/run and what they prove;
- unverified assumptions and remaining blockers.

No speculative schema or provider choice. Cloudflare and Supabase must be compared against the full RetailOS workload and free-tier headroom before remote persistence is selected. No dual-write for one business record.

## 14. Runtime execution alignment — 2026-12-26

HMP-SPEC-05 remains the integrated business/data/acceptance plan. The executable runtime order and per-slice status are owned by [HMP-RUNTIME-IMPLEMENTATION-PLAN.md](./HMP-RUNTIME-IMPLEMENTATION-PLAN.md); do not maintain a second competing implementation sequence here.

Current verified baseline: DEV `main` `385c0abb7311d5b71f1c0f819bfee444796463bf`, exact post-merge RetailOS CI run `51861712666` SUCCESS. PR #428 merged Context Review and the pure snapshot-bound stock assessment foundation.

- The Context Review model already calculates Gift Set projections and aggregate demand; R1 must reuse it.
- The stock assessment model already classifies sufficient/shortage/unknown/not-attributable; R1 must wire it to the live Review UI and explicit acknowledgement.
- R1 does not include multi-Gift-Set IndexedDB persistence, Customer routing, authoritative Save, Picked List, provider schema or Realtime.
- Customer is an optional final-Review association, not excluded from the current workflow. Name/phone are core identity inputs; company name/MST are optional. Request quantity and budget belong to the current Context. Privacy, matching, retention and server authorization remain gates.
- The earlier §2 excluded-scope wording is superseded where it conflicts with the binding Customer-first owner corrections and HMP-SPEC-06.
- The older S0–S7 stages remain the broader implementation structure. R0–R9 in the runtime plan are the finer-grained executable sequence; their relationship is defined in that plan.

Do not treat the existence of a pure model as UI/runtime acceptance. Do not enable Commit until the authoritative transaction/security contract is approved and implemented.


## Owner clarification — Pick may proceed with stock exceptions (2026-12-26)

This correction supersedes any implication that order follow-up must be completed before Pick, while retaining the existing rule that known shortage/unknown stock requires explicit acknowledgement before Hamper confirmation.

1. A zero-stock or positive-but-insufficient product remains a visible stock exception. The employee acknowledges the assessment and must mark the affected product code for order follow-up when they still intend to Pick.
2. Pick may proceed immediately. Order follow-up is a shared operational signal for employees/managers to coordinate and handle outside the Hamper workflow; recording this status is required when choosing to Pick an affected code, but Pick does not wait for outside order processing or replenishment.
3. Stock assessment, acknowledgement, order-follow-up indication and Pick progress are distinct statuses. The same committed state must be visible to the acting employee and observers.
4. Unknown/negative/malformed/unverified stock remains unknown or requires source verification. Do not infer a reliable order quantity from it.
5. No stock reservation/decrement, supplier purchase order, replenishment integration or guarantee of physical availability is implied. The snapshot remains an observation, not a lock on inventory.
6. Confirmation/Save, Pick and order follow-up are distinct actions. The acknowledgement gate must not be misrepresented as a Pick gate.

R1 remains Review assessment/acknowledgement integration. The independent shared Pick/order-follow-up status belongs to the later operational/Picked List slice and must be reflected in PCR-01 and ED before that slice is implemented.
