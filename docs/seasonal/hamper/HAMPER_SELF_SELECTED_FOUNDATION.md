# Hamper tự chọn — Unified Workflow & Business Expansion Specification

> **Binding scope correction — 2026-12-25 (superseded by the later Customer-first correction in §21):** One internal store, one Hamper workflow and one Context model. Customer is an optional association resolved at Review; empty Customer information yields a valid anonymous/display-style Context, while an identified Customer may have multiple Hampers in the same Context. Customer fields and PII remain subject to data/privacy audit.
>
> **Document authority:** Sections 1–18 contain inherited business rules that remain applicable unless explicitly superseded by later owner corrections. Sections 19–20 contain current binding contracts for committed editing, single-store scope and stock acknowledgement. The final Owner correction is the current Customer association authority. Do not treat Display and Customer as separate workflows or require a conversion/copy step.


**Status:** Owner-confirmed workflow direction; unified business/data specification in progress.  
**Decision date:** 2026-12-24  
**Scope:** DEV specification and planning. This document does not authorize runtime implementation, Supabase schema/RPC/RLS/Realtime changes, or Production changes.  
**Supersedes:** Any proposal that creates separate Display and Customer Hamper workflows, separate context models, or separate commit/realtime infrastructure.

## 1. Binding owner decisions

### 1.1 One workflow, one Hamper model

Hamper tự chọn is one employee workflow. Do not ask the employee to choose between “Hamper trưng bày” and “Hamper khách đặt” as separate capabilities or workflows.

The employee:
1. Picks products and builds the basket locally.
2. Reviews the composition, source validity, quantities and applicable prices.
3. May optionally enter/select customer information.
4. Configures one or more Hamper sets/configurations, their quantities and totals.
5. Reviews the complete context and explicitly confirms Save/Commit.

Customer information is optional. If the employee skips customer information, the committed context is presented as a display Hamper. If customer information is attached, the same committed data model is presented as a customer Hamper. Presentation is derived from committed data; it is not a second business workflow.

### 1.2 One context containing one or more Hampers

Use one common logical structure:

- **Hamper Context:** one working/committed business context, with a stable context identity and aggregate totals.
- **Hamper:** one distinct hamper configuration inside the context.
- **Hamper Line:** one selected product identity and its quantity per Hamper.
- **Customer identity:** optional reference to a reusable Customer record; absence of this reference means display presentation.

A display context normally contains one Hamper, but the shared model must not require a separate DisplayHamper entity. A customer context may contain multiple Hampers.

Do not create parallel DisplayContext/CustomerContext models, parallel Hamper types, or separate caches/commit pipelines. Do not create a separate Display-vs-Customer capability selector.

### 1.3 Presentation rule

The Picked Hamper List derives presentation from the committed context:

- No customer reference: display-style presentation.
- Customer reference present: customer-style presentation, grouped by customer context and showing its Hampers and aggregate totals.

This is a frontend presentation decision based on authoritative committed fields. It must not be inferred from local navigation state or a transient session label.

### 1.4 Customer continuation

For a customer context:
- The employee may select an existing customer or create a new customer during the optional customer-information step.
- A context can contain multiple independently configured Hampers.
- Resume must restore the exact customer context and active Hamper.
- The employee may continue editing an existing Hamper or add a new Hamper to the same context.
- Returning to Review is a calculation/verification step; it must not ask again for customer identity or workflow type when that information is already part of the retained working context.

A customer may have more than one business context/order over time. Therefore Customer identity and Hamper Context identity must remain separate. Do not equate Customer ID with Context ID.

### 1.5 Optional conversion from display to customer

A committed display context may be used as the starting composition for a customer context. The conversion must preserve provenance and must not silently mutate or reassign the original committed record. The exact UX (copy/derive/link source) remains a design decision for the next specification stage.

## 2. Local-first responsibility boundary

Before explicit Save/Commit, all interaction remains local:
- Seasonal catalog lookup and local projection;
- product search, barcode lookup, detail and selection;
- Hamper composition and quantity changes;
- applied-price interpretation and all per-Hamper/context calculations;
- Working State, Working Session recovery and Review;
- customer selection/entry in local working context;
- validation and immutable submission preparation.

Reuse Seasonal Derived Cache and existing Auth identity/cache. Do not introduce a second authentication system, duplicate ETL/catalog pipeline, or Supabase dependency for each interaction.

IndexedDB is local continuity storage. A retained Working Session is not a committed business record and must never appear in the shared Picked Hamper List.

## 3. Unified calculation contract

For each Hamper:
- product line total = applied unit price × quantity per Hamper;
- Hamper per-set total = sum of its product line totals;
- Hamper extended total = Hamper per-set total × number of identical Hampers represented.

For a context containing multiple Hampers:
- Hamper type/configuration count = number of distinct Hamper configurations;
- total physical Hamper count = sum of each Hamper quantity;
- context bill = sum of each Hamper extended total.

The UI must label per-Hamper total and extended/context total distinctly. Do not multiply the context total twice. Currency precision, rounding and price validity follow the accepted Hamper price contract; unresolved price/source must not be presented as a valid committed total.

## 4. Review and optional customer information

Review is one continuous workflow with staged content, not two separate review implementations:
1. Composition review: selected products, quantities, source identity/status and price certainty.
2. Hamper review: each Hamper configuration, quantity, per-Hamper total and extended total.
3. Optional customer information: choose existing customer, create customer, or skip.
4. Context summary: number of Hamper configurations, total physical count and overall bill.
5. Explicit confirmation: Save/Commit.

The precise ordering and View choreography are owned by ED exploration. The business contract requires that skipping customer information is a valid path and that an existing customer context can resume without re-entry.

Review, customer selection/entry, calculations and Working State changes do not emit Realtime and do not write Hamper business payload to Supabase.

## 5. Working State and session lifecycle

Retain one local Working State model with explicit context metadata. At minimum, the lifecycle must distinguish:

- `PICKING`: products selected; no Hamper configuration created yet.
- `HAMPER_CONFIGURING`: one or more Hamper configurations exist locally but are not committed.
- `CUSTOMER_CONTEXT_CONFIGURING`: optional customer information is attached to the same working context; one or more Hampers may exist.
- `EDITING_COMMITTED`: a committed context is opened into local Working State with a captured `baseRevision`.

These are workflow states, not separate entity types or separate stores. The customer/no-customer distinction is context data, not a separate session engine.

Resume rules:
- Restore the exact Working Context and active Hamper.
- Customer context: resume the same customer and active Hamper, or explicitly add a new Hamper to that customer context.
- Returning to Review must preserve the already-entered customer information and must not restart the workflow.
- Local edits remain isolated from the committed Picked List until commit succeeds.
- Retention, discard, interrupted-write and account-switch behavior must preserve the existing Working Session guarantees; do not silently delete other retained sessions.

## 6. Commit, revision and Picked List

Save/Commit is the only business persistence boundary.

The intended sequence:
1. Frontend validates the complete Working Context locally.
2. Frontend creates an immutable submission snapshot and idempotency key.
3. Supabase validates authenticated employee/site scope, permissions, business invariants and expected revision.
4. Parent context, customer association and child Hampers/Lines are persisted atomically.
5. Client verifies authoritative success/readback.
6. Only then does the committed context enter/update the local Picked Hamper List cache.
7. Only after successful authoritative commit is a lightweight event/invalidation published.

For edits, preserve the previous committed revision in Picked List until the new revision is committed and verified. A failed or uncertain commit is never shown as success.

## 7. Realtime, cache and multi-employee consistency

Use one shared event mechanism and one shared authoritative persistence contract for all Hamper contexts.

Realtime is only an event notification/invalidation hint. It does not:
- carry authoritative business payload;
- calculate prices or totals;
- own UI routing/presentation;
- synchronize transient Working State;
- emit for local product/quantity edits or Review.

The event contract must identify at least event ID, aggregate/context ID, event type, revision, base revision where applicable, changed scope, actor and commit timestamp.

Frontend owns event interpretation and scoped cache reconciliation:
- line/quantity change: reconcile the affected Hamper and recompute only its parent context totals;
- Hamper add/update/delete: reconcile that Hamper and its parent context summary;
- context/customer delete: invalidate the entire context and all child Hampers;
- stale or duplicate events: ignore using event ID/revision;
- revision gap or missed event: fetch the authoritative affected context, not the entire Picked List.

Concurrency uses optimistic revision checks. The first valid commit on the same conflicting scope wins. A stale client must not overwrite a newer revision. Preserve local intent, reconcile authoritative state and ask the employee to compare/retry; never silently overwrite.

Offline recovery requires a durable event cursor or equivalent replay position, deduplication, revision-gap detection and authoritative scoped repair after reconnect. Realtime subscription alone is not a durable event queue. Deletion must propagate as a real business deletion, with a tombstone/event marker sufficient to prevent stale offline caches from resurrecting deleted records.

## 8. AS-IS baseline and implementation status

- PR #425 was merged into DEV main as merge commit `a3923dd13c77cf410b0e0f587d56d984c46cf9ba`.
- Landing has two entries: Hamper Kit có sẵn and Hamper tự chọn.
- The former Display runtime is the technical foundation for the unified workflow; its internal `Display*` identifiers are legacy implementation names, not business taxonomy.
- Local Composition adapter and Review projection are implemented in the merged foundation.
- Working State and retained Working Sessions exist locally.
- Review Commit remains unavailable; no committed Hamper graph/Picked List remote persistence or Hamper Realtime lifecycle is established by PR #425.
- Physical-device acceptance remains separate from CI evidence.

## 9. Goals and exit criteria for the next specification stages

### HMP-SPEC-01 — Unified business workflow
**Goal:** close the end-to-end workflow, entity semantics, customer optionality, multi-Hamper calculation, resume and conversion rules.  
**Exit:** one approved workflow diagram, state machine, field dictionary, calculation examples and edge-case matrix; no Display/Customer workflow split remains in active specifications.

### HMP-SPEC-02 — ED / View architecture
**Goal:** define the exact Review → optional customer info → Hamper configuration → context summary → confirmation journey and Picked List presentation.  
**Exit:** per-View ED contracts, desktop/mobile behavior, transition/focus/motion/accessibility states, error/empty/loading/offline states and implementation acceptance evidence. A separate interactive prototype is optional, not mandatory.

### HMP-SPEC-03 — PCR-01 data/cache architecture
**Goal:** define shared Working Context, Customer identity reference, Hamper/Line data, committed cache, revision and scoped reconciliation without duplicate infrastructure.  
**Exit:** source-of-truth map, logical model, IndexedDB compatibility strategy, cache ownership, invalidation matrix, event replay/cursor-gap recovery and conflict matrix.

### HMP-SPEC-04 — Commit/security contract
**Goal:** define one idempotent authoritative Save/Commit contract and authorization boundary.  
**Exit:** approved payload, atomicity, RLS/RPC/API, trusted site scope, employee permissions, PII access/retention, revision conflict and uncertain-outcome recovery contract. No implementation before approval.

### HMP-SPEC-05 — Integrated implementation plan
**Goal:** convert accepted specifications into small dependency-ordered implementation slices.  
**Exit:** each slice has scope, dependencies, files/systems affected, test strategy, CI/device gates, rollback and explicit exclusions; Owner approves before runtime/backend implementation.

## 10. Current stop gates

Until HMP-SPEC-01 through HMP-SPEC-05 are reviewed and approved:
- do not create runtime implementation branches/PRs;
- do not change React runtime or IndexedDB schema;
- do not create/alter Supabase tables, RPC, RLS, Realtime or Workers;
- do not modify Production;
- do not merge or deploy feature work.

## 11. Non-goals

No separate Display and Customer workflow, no separate Hamper data model, no duplicate cache or Realtime infrastructure, no automatic stock reservation/decrement, no POS/checkout bundle integration, and no speculative delivery/payment fields.

## 12. HMP-SPEC-01 — Unified Business Workflow (working contract)

**Stage status:** Drafted for owner review. The one-workflow direction is owner-confirmed; detailed rules below are a structured specification proposal unless explicitly marked owner-confirmed. This section does not authorize implementation.

### 12.1 Business objective

Provide one employee workflow that turns a locally composed product selection into one or more named Hamper configurations, optionally associates the resulting context with a customer, and commits the complete context as one shared business record. The same Hamper structure and calculation rules apply whether customer information is skipped or supplied.

Success means the employee can:
- pick products and inspect a local basket;
- create/configure one or more Hampers from that composition;
- set the number of identical physical Hampers represented by each configuration;
- optionally select an existing customer or enter a new customer's information;
- review per-Hamper and whole-context totals;
- save/commit once, then see the correct display-style or customer-style presentation in Picked Hamper List;
- resume an uncommitted session without losing its customer association, Hamper configurations or active editing position.

### 12.2 Canonical terms

| Term | Meaning | Identity rule |
|---|---|---|
| Working Session | Local recoverable work, whether still picking or editing an existing committed context | Session identity is local and is not a shared business record |
| Hamper Context | One logical group of Hamper configurations that is reviewed and committed together | Has its own stable identity; never use Customer ID as Context ID |
| Customer | Reusable customer identity/profile, if supplied | Optional reference from a Context; one Customer may be associated with multiple Contexts over time |
| Hamper | One distinct configuration/recipe of a physical gift basket | Belongs to exactly one Context; has its own name, lines and quantity |
| Hamper Line | A product and its per-Hamper quantity and applied price basis | Belongs to one Hamper |
| Picked Hamper List | Frontend projection of successfully committed Contexts | Contains no uncommitted Draft/Working Session |
| Revision | Version of a committed Context used for concurrency checks | Monotonically advances on accepted commits; exact storage contract belongs to HMP-SPEC-03/04 |

The term “Hamper count” must always mean the number of physical Hampers, not the number of distinct configurations. Use “Hamper configuration count” for the latter.

### 12.3 One workflow — normative sequence

1. **Pick:** employee searches/scans/selects products. Product selection and basket edits remain local.
2. **Composition Review:** employee checks product identity/source, quantities, applied price and line totals. This is a review of the composition, not a commit.
3. **Configure Hamper:** employee creates a named Hamper configuration from the selected composition, reviews its products and quantities per Hamper, and sets the number of identical physical Hampers represented by that configuration.
4. **Add another Hamper or continue:** employee may add another distinct configuration to the same Working Context. Each configuration has independent lines, name, quantity and totals. Do not overwrite an existing configuration when adding another.
5. **Optional customer information:** employee may select an existing Customer, stage a new Customer profile, or skip. This is not a workflow-type choice. Skipping is a valid path and must not create a synthetic/placeholder Customer.
6. **Context Review:** show all Hamper configurations, each per-Hamper total, each extended total, configuration count, total physical Hamper count and context bill. If a Customer is attached, show the associated customer information; otherwise show the display identity/name defined by the accepted display naming rule.
7. **Explicit Save/Commit:** employee confirms the complete Context. Only this action crosses the shared persistence boundary.
8. **Post-commit presentation:** Picked Hamper List derives presentation from committed data. No Customer reference means display-style presentation; a Customer reference means customer-style presentation. This is not a separate data model or workflow.

The exact order/placement of optional customer information relative to Hamper configuration is a View/ED decision. The business invariant is that the employee can skip it, and revisiting Review never resets already-entered information or asks for a workflow type again.

### 12.4 Context and Hamper cardinality

- A Context contains one or more Hamper configurations at commit.
- A Hamper contains one or more valid product lines at commit.
- A Hamper has a positive integer hamperQuantity, representing how many identical physical Hampers use that configuration.
- A display-style Context will commonly contain one configuration, but the shared model must not hard-code a separate one-Hamper data type or a separate workflow.
- A customer-style Context may contain multiple configurations for the same Customer.
- A Customer may be associated with multiple Contexts over time. Starting a new Context for an existing Customer must not silently append to or mutate a previously committed Context.
- A new Hamper in an existing uncommitted Context is a new child configuration; editing an existing Hamper retains its identity within that Draft.

### 12.5 Naming and identity rules

- Every Context has a stable Context ID independent of whether it has a Customer.
- Every Hamper has a stable Hamper ID within the Context.
- Each Hamper requires a user-visible name before commit. The system generates a default name; the employee may edit it. The exact generation pattern and duplicate-name policy remain open unless covered by an existing approved naming rule.
- Customer identity is optional. No Customer ID means display-style presentation; do not infer customer identity from a free-text name.
- If a new Customer is entered, it remains staged locally until the Context commit. A failed/abandoned Context must not create a partially committed Customer record as a side effect.
- Phone number is the primary matching key when reconciling a newly entered Customer against existing Customer records. Exact normalization, missing-phone handling, duplicate-candidate resolution and authoritative lookup/cache source remain open for HMP-SPEC-03/04; do not treat a raw, unnormalized phone string as a finalized identity contract.

### 12.6 Calculation contract

For a Hamper configuration H:
- lineTotal = appliedUnitPrice × quantityPerHamper
- perHamperTotal(H) = sum(lineTotal for all lines in H)
- extendedTotal(H) = perHamperTotal(H) × hamperQuantity(H)

For a Context C:
- hamperConfigurationCount(C) = count(distinct Hampers in C)
- totalPhysicalHamperCount(C) = sum(hamperQuantity(H) for H in C)
- contextBill(C) = sum(extendedTotal(H) for H in C)

Illustrative example only:

| Configuration | Quantity per Hamper | Per-Hamper total | Hamper quantity | Extended total |
|---|---:|---:|---:|---:|
| Tết Sum Vầy | 1 set of lines | 500,000đ | 2 | 1,000,000đ |
| An Khang | 1 set of lines | 750,000đ | 1 | 750,000đ |
| **Context total** | **2 configurations** | — | **3 physical Hampers** | **1,750,000đ** |

The UI must not label the per-Hamper total as the Context bill. Context bill is the sum of extended totals, not the sum of per-Hamper totals and not a second multiplication of the already-extended total. Currency precision, rounding, tax/fees (if any), price source precedence and invalid-price rules must reuse the existing approved price contract; any unapproved tax/fee is excluded rather than assumed.

### 12.7 Draft/session state machine

These are business/workflow states, not separate entity types or storage systems:

| State | Entry condition | Allowed next actions | Persistence meaning |
|---|---|---|---|
| PICKING | Product selection started; no Hamper configuration yet | Edit basket, Review composition, create first Hamper, exit/resume | Local Working Session only |
| COMPOSING | At least one Hamper configuration is being built/edited | Edit lines, quantity, name; add another Hamper; Review Context | Local Draft |
| CUSTOMER_STAGED | Optional Customer selected or new details staged | Continue configuration, change/clear Customer, Review Context | Local Draft; no remote Customer write |
| READY_TO_COMMIT | Context has valid Hampers and all required checks pass | Confirm Commit, return to edit | Local Draft snapshot |
| COMMITTING | Employee explicitly confirms and request is submitted | Await result; retry/reconcile uncertain outcome | Commit in progress; must be idempotent |
| COMMITTED | Authoritative commit success verified | Open from Picked List, start a new Context, edit via a new Draft revision | Shared business record |
| EDITING_COMMITTED | Existing committed Context opened for modification | Edit children, Review, Commit new revision, discard local edits | Local Draft based on captured baseRevision; old committed revision remains visible |
| CONFLICTED | Commit rejected because base revision is stale or target was deleted | Reconcile authoritative state, compare, retry explicitly or discard | No overwrite; preserve local intent for employee review |
| DELETED | Authoritative deletion confirmed | Remove from Picked List; stale drafts become invalid | Shared record is deleted; tombstone/revision metadata prevents resurrection |

Opening Review, returning to Basket, changing tabs, app backgrounding, browser reload or saving a Working Session must not itself cause COMMITTED or emit a business Realtime event.

### 12.8 Resume and continuation rules

- Resume restores the same Working Session, Context identity, all Hamper identities, all line contents, Customer selection/staged data, and the last active Hamper/View where safe.
- If the session has no Customer, resume remains a display-style candidate; do not prompt for Customer or workflow type automatically.
- If the session has a Customer, resume that exact Customer association; Review must not ask the employee to select/enter it again.
- “Continue existing Hamper” and “Add new Hamper to this Context” are distinct actions. The former opens the existing Hamper; the latter creates a new child and leaves prior Hampers intact.
- Starting a new Context for the same Customer is distinct from adding a Hamper to the current Context.
- A committed Context is never mutated by local edits. Open it into a separate local Edit Working State with the latest verified baseRevision; the employee edits that working copy while the committed Picked List projection remains unchanged. Only successful explicit Save creates the next authoritative revision. “Draft” in older sections means this transient Working State, not a shared/user-managed Draft business entity.
- Discarding a Draft must not delete a committed Context or other unrelated Working Sessions.

### 12.9 Edit, remove and delete semantics

- Removing a product line from an uncommitted Draft is a local edit.
- Removing a Hamper configuration from a Draft is a local edit; recalculate Context configuration count, physical count and bill.
- Removing all lines makes that Hamper invalid for commit. The employee must either restore lines or remove the empty Hamper.
- Deleting a committed Hamper or entire committed Context is a separate explicit business action, not a side effect of closing a View or discarding a Draft.
- Deleting a committed Context invalidates all active local Drafts based on it after the delete event is reconciled. They must not recreate it by committing stale state.
- Exact delete confirmation, audit retention and physical row/tombstone policy belong to HMP-SPEC-02/04.

### 12.10 Commit eligibility and validation

A Context is eligible for Commit only when:
- it contains at least one Hamper configuration;
- each Hamper has a non-empty valid composition;
- each Hamper has a non-blank accepted name;
- each Hamper quantity is a positive integer within the accepted business limit;
- every product line has a valid product identity and positive quantity;
- every line has an acceptable applied price/source state under the existing price contract;
- all per-Hamper and Context totals are finite, non-negative and within supported numeric precision;
- optional Customer data, if supplied, passes the accepted required-field and identity rules;
- the user explicitly confirms the exact Context snapshot being committed.

Missing/ambiguous/changed/unverified product source or invalid price remains blocking where required by the existing Review contract. Warnings that are explicitly non-blocking may be shown but must not be silently promoted to errors. Empty Drafts may be retained locally but cannot be committed.

### 12.11 Historical display-to-customer conversion proposal — superseded 2026-12-25

The former conversion/copy proposal is superseded. A Hamper is not first created as a separate Display entity and later converted into a Customer entity. The unified workflow resolves the optional Customer association during Review before the first Context commit:
- employee continues in the same Hamper workspace and reaches Review;
- if Customer information is empty and no Customer is selected, commit the Context as an anonymous/display-style Hamper;
- if the employee identifies/selects a Customer, associate that Customer with the same Context and allow multiple Hamper configurations in that Context;
- do not create a second Context, copy the composition or require a conversion action merely because Customer information was supplied.

There is no display-to-customer copy quantity step in the unified creation flow. Hamper configuration quantity and physical Hamper count follow the same Review rules in either Customer state. Any later reassignment of an already committed anonymous Context to a Customer is a separate lifecycle decision and must not be inferred.

### 12.12 Error and exception behavior

| Condition | Required business behavior |
|---|---|
| Product source changes while Draft is open | Preserve sticky changed status; block commit or require explicit resolution under existing Review rules |
| Customer is cleared before commit | Context becomes display-style candidate; no Customer record should be created by the abandoned selection |
| Existing Customer is unavailable/stale | Do not silently attach another Customer; show unresolved state and require refresh/selection |
| New Customer has incomplete/duplicate identity | Keep local Draft; block commit until the identity rule is satisfied |
| Commit response is lost | Treat outcome as unknown, not failed or successful; query by idempotency key/authoritative state before retry |
| Two employees commit from same base revision | First valid commit wins on the conflicting scope; later stale commit reconciles and requires employee decision |
| Event is duplicated or out of order | Deduplicate by event identity and apply only monotonic revisions |
| Device misses events while offline | Replay from durable cursor or fetch the affected authoritative Context when a gap is detected |
| Context deleted by another employee | Invalidate stale Draft and prevent resurrection; notify the active employee |
| Employee exits without Commit | Retain or discard according to explicit Working Session policy; never publish as Picked |

### 12.13 Owner decision register — HMP-SPEC-01 (updated 2026-12-25)

The following decisions are now binding where marked Owner-confirmed. Items explicitly marked Open remain unresolved and must not be converted into implementation assumptions.

| # | Topic | Owner decision | Status / remaining boundary |
|---:|---|---|---|
| 1 | Hamper naming | Generate a default Hamper name automatically; employee may edit it. | **Owner-confirmed.** Exact naming pattern and duplicate-name policy remain open. |
| 2 | Display Context name | Use the Hamper name as the display Context name. | **Owner-confirmed.** If a display Context contains multiple Hampers, the title/display aggregation rule needs ED clarification; do not invent a new separate Context-name field. |
| 3 | Multiple Hampers without Customer | Normally one Hamper, but do not lock the shared model to one. | **Owner-confirmed.** UI may optimize the common single-Hamper case; model/cardinality remains one-or-more. |
| 4 | Existing Customer selection | Let the employee choose an existing Context or create a new Context. | **Owner-confirmed.** Do not silently append to a prior committed Context or automatically resume an uncommitted Context without an explicit selection/resume action. |
| 5 | New Customer required fields | Determine after auditing the existing Customer data. | **Open — data audit required.** No mandatory/optional field list is approved yet. |
| 6 | Customer duplicate matching | Phone number is the primary matching key. | **Owner-confirmed.** Normalization, missing phone, duplicate resolution and source-of-truth lookup remain open technical/data details. |
| 7 | Customer association during Review | The employee may identify/select a Customer before the same Context is committed; no Display-to-Customer copy is created. | **Owner-confirmed by the unified workflow correction.** Customer field requirements and identity resolution remain data-audit gates. |
| 8 | Customer deletion | Deleting a Customer means deleting the Customer profile and all related Contexts. | **Owner-confirmed business intent.** Authorization, confirmation, audit, retention/tombstone, offline propagation and legal/data-retention constraints remain HMP-SPEC-03/04 gates. This is a destructive aggregate operation, not a routine Context delete. |
| 9 | Numeric limits | Audit actual operational data before deciding limits. | **Open — data audit required.** Maximum configurations, physical quantity, per-line quantity and monetary precision/rounding are not approved. |

### 12.13.1 Consequences and guardrails

- Customer selection must expose both explicit paths: select an existing Context, or create a new Context for that Customer.
- A Customer may have many Contexts; the Context identity remains independent of Customer identity.
- The normal display case is one Hamper, not a schema constraint. Multi-Hamper display Contexts remain structurally valid unless a later owner decision changes the rule.
- A Customer deletion request cascades in business scope to all related Contexts. The technical cascade must be designed and authorized in HMP-SPEC-03/04; no client-side best-effort cascade or partial delete is acceptable.
- The phone number is the primary matching key, not a declaration that phone is mandatory for every new Customer. Field requirements remain open pending audit.
- The former display-to-customer conversion/quantity-copy rule is superseded. Customer is resolved in the same Review and Context before first commit; no second Draft/Context copy is created.

### 12.14 HMP-SPEC-01 exit checklist

- [x] One workflow and optional Customer direction owner-confirmed.
- [x] Shared Context → Hamper → Hamper Line conceptual model documented.
- [x] Per-Hamper, extended and Context calculation formulas documented.
- [x] Draft, commit, edit, conflict and delete lifecycle drafted.
- [x] Resume and customer continuation rules drafted.
- [x] Owner decisions 1, 2, 3, 4, 6, 7 and 8 recorded as Owner-confirmed.
- [ ] Decision 5 (new Customer required fields) remains open pending Customer data audit.
- [ ] Decision 9 (numeric limits and monetary precision/rounding) remains open pending operational data audit.
- [ ] Existing business/price rules cross-checked against source documents and no contradiction remains.
- [ ] Owner accepts the final HMP-SPEC-01 contract.

**Current result:** The seven decisions above are recorded as Owner-confirmed; two decisions remain open pending data audits. HMP-SPEC-01 remains **In progress / Owner review required** until the Customer-data and numeric-limit audits are completed, inherited business/price rules are cross-checked, and the Owner accepts the complete contract. Do not treat this update as approval to implement or to advance runtime work.

## 19. Owner-confirmed committed Hamper editing and multi-employee reconciliation — 2026-12-25

**Owner-confirmed decision:** use direct editing of an existing Hamper from Picked Hamper List (Option B), but edit the device's local business cache/Working State only. This is not an immediate write to the authoritative system record. The authoritative committed record changes only after the employee explicitly presses Save and the save is accepted.

### 19.1 Operational behavior

1. Opening a committed Context/Hamper loads its latest verified committed revision into the device's local working cache and captures that revision as the edit base.
2. The employee edits the local working copy. Product, quantity, name or other edits do not write the shared business record and do not emit Realtime.
3. Another employee may commit a change to the same Context while the first employee is still working.
4. The first device receives a lightweight Realtime event indicating that the committed record has changed. The event is a notification/invalidation signal only; it is not the business payload and does not overwrite the employee's working copy.
5. The client fetches the latest authoritative revision for the affected Context, then reconciles it against the employee's local edits.
6. The employee is clearly notified that another employee updated this Hamper. The working screen and local intent are preserved while reconciliation occurs.
7. The employee reviews any actual conflicts. Save is allowed only after conflicts are resolved and the client performs a final expected-revision check. If a newer revision has appeared, reconciliation repeats; a stale save must never overwrite it.

### 19.2 Reconciliation rules

Reconciliation is field/line scoped, not whole-record replacement:

- Fields/lines unchanged locally accept the latest committed value.
- Local changes in a scope untouched by the other employee are preserved.
- If both employees changed the same field, product line, quantity or overlapping structural scope, mark that scope as a conflict and ask the current employee to choose/reconcile; do not silently choose either value.
- If the latest commit removed or structurally changed an item that the local edit depends on, mark the dependent local operation as unresolved and require employee review.
- Recompute affected Hamper totals and then the parent Context aggregates from the reconciled result. Do not reuse stale totals or double-apply quantity multipliers.
- Do not discard local edits, replace the active screen, or silently save a merged result without the employee's explicit confirmation.

### 19.3 Commit and event rules

- Save is an explicit user action and the only business persistence boundary for an edit.
- The save request must carry the revision on which the employee's edit is based (expected/base revision) and an idempotency key.
- The authoritative persistence layer must atomically reject a stale expected revision; client-side checks alone are insufficient.
- After accepted commit and authoritative confirmation, update the committing device's committed Picked List cache and publish the lightweight change event.
- Receiving devices fetch/reconcile the affected Context only. Realtime must not carry the authoritative Hamper payload or perform business calculations.
- If network outcome is uncertain, retain the local working copy and resolve the submission outcome before retrying; do not create duplicate commits or report success prematurely.

### 19.4 Scope and approval boundary

This decision defines the target business behavior and consistency contract. Logical field/line merge scopes, event/cursor recovery and the atomic Save/security contract are now documented in PCR-01 §12 and HMP-RD-04 §14. Physical IndexedDB representation, deployed AUTH/site-permission mapping, actual DEV database reconciliation and final event/cursor mechanism remain implementation gates. This does not authorize runtime, IndexedDB schema, Supabase schema/RPC/RLS/Realtime or Production changes.


## 20. Owner scope correction — single-store, Customer deferred, stock-aware Hamper quantity — 2026-12-25

This section's stock and single-store rules remain binding, but its Customer-exclusion statements are superseded by the later unified Customer-first correction at the end of this document.

### 20.1 Current release scope

- The current Hamper workflow is for **one internal store only**. There is no branch selector, branch hierarchy, cross-branch inventory, branch transfer or branch-scoped business context in this release.
- Employee authentication and role/operation authorization remain necessary where the operation is sensitive. They are not a reason to introduce branch/site partitioning.
- Customer is an optional association in the current unified workflow. Empty Customer fields produce a valid anonymous/display-style Context; identifying a Customer associates the same Context with that Customer, who may have multiple Hamper configurations. Customer fields must not be required for anonymous composition.
- Current workflow is one internal-store Context with a nullable Customer association and one-or-more Hamper configurations. Review derives anonymous/display-style versus Customer-associated presentation from resolved Customer data; it does not ask for a workflow type.
- Retain the Customer data audit as a specification gate for Customer fields, matching, visibility and persistence. It must not block the no-Customer path; do not invent required fields or persist unapproved PII.

### 20.2 Quantity-aware stock feasibility at Review/confirmation

The stock check must validate the **physical product demand for the number of identical Hampers being confirmed**, not merely the quantity inside one Hamper.

For each Hamper configuration (h), product line (p), and requested physical Hamper count (n_h):

`required(p) = Σ_h (lineQty(h,p) × hamperCount(h))`

Aggregate demand by stable source product identity across all configurations in the same Context before comparing with the latest usable stock snapshot.

`shortage(p) = max(0, required(p) - availableSnapshot(p))`

Example: one Hamper contains A×1, B×2, C×3. Employee confirms 4 identical Hampers. Required demand is A=4, B=8, C=12. If B snapshot stock is 3, the Context is short by 5 units of B. The employee must be shown the shortage and explicitly acknowledge it. After acknowledgement, the employee may confirm the requested 4 Hampers unchanged; acknowledgement records awareness and demand, not stock reservation.

Rules:
- Evaluate at Review whenever the employee changes a Hamper count, a line quantity, composition, or relevant stock snapshot; always re-evaluate immediately before the final confirmation action.
- Aggregate same product across multiple Hamper configurations. Do not compare each configuration independently if the configurations draw from the same store stock.
- Compare against the latest valid published snapshot. Unknown, stale, missing or unparseable stock is **not** evidence that stock is sufficient; show an explicit unresolved availability state and require employee acknowledgement before confirmation. It does not by itself block confirmation after acknowledgement. Snapshot freshness must use the actual daily publication identity/date; do not invent a fixed TTL.
- For a shortage, show product identity, per-Hamper quantity, number of Hampers, total required, available snapshot quantity and shortage. Offer only valid employee actions: reduce the number of Hampers, reduce line quantity where business-allowed, replace/remove the product, or refresh stock. Never silently clamp quantities or alter composition.
- Recalculate all affected Hamper totals and Context totals after a quantity adjustment. Inventory demand and monetary totals are separate calculations.
- Existing committed lines whose collection was already confirmed are not re-collected merely because a later snapshot is zero. In edit mode, apply this feasibility gate to newly added/changed demand and any line whose collection status is not already confirmed; preserve the existing collection contract. A change in requested Hamper count changes physical demand and must be checked against the current stock evidence.
- A passing snapshot check is an **availability feasibility check only**. It does not reserve stock, decrement stock, guarantee live stock at the physical shelf, or replace POS/inventory transaction processing.
- Record the snapshot identity/time used for the review result so the employee can understand its freshness. If the source changes before final confirmation, invalidate the previous pass and recalculate.

### 20.3 Employee-facing Review and UI/UX contract

- Place a persistent, readable Hamper-count control beside the relevant Hamper configuration summary; show both count of identical Hampers and the per-Hamper composition.
- Review must distinguish **per-Hamper quantity** from **total store demand**. Do not label the per-Hamper line quantity as total stock demand.
- Provide a context-level availability summary (for example: đủ tồn theo snapshot / thiếu hàng / chưa xác định được tồn) and line-level detail for every affected product.
- Shortage and unknown stock are persistent acknowledgement-required states, not transient toasts. Keep the primary confirmation available after explicit acknowledgement; before acknowledgement, clearly explain the affected products and quantities. Disable confirmation only for hard data-integrity or other genuinely blocking validation failures.
- When the count changes, update demand, shortage and monetary extended totals in place with localized feedback. Do not reset the View, close Review or replay page entrance.
- Desktop and Mobile share the same validation rules but may use different composition: Desktop can expose a compact demand table; Mobile should use stacked product rows/cards with required, available and shortage values kept together. Avoid horizontal overflow and avoid hiding the primary action below the fold.
- Accessibility: expose the validation state in text, associate each shortage with its product and controls, announce material changes through the established live region, and do not rely on color/motion alone.

### 20.4 Calculation separation and invariants

- Per-Hamper merchandise total = sum(applied unit price × line quantity).
- Extended Hamper total = per-Hamper total × number of identical Hampers.
- Context bill total = sum(extended totals across configurations).
- Inventory required quantity = sum(line quantity × Hamper count) by product identity across configurations.
- Never multiply a line quantity by Hamper count twice. Never use a monetary total as a proxy for stock demand.
- Unresolved price prevents a complete monetary total under the existing approved price contract. Stock shortage/unknown/stale requires explicit acknowledgement but does not block final confirmation after acknowledgement. These are separate states and must be presented separately.

This is a binding business/ED/PCR-01 requirement. It does not authorize runtime, IndexedDB, database, Supabase, stock reservation, stock decrement or POS changes.


## Owner correction — unified Customer-first Hamper Context with optional Customer identity (2026-12-25)

This decision supersedes every conflicting 2026-12-25 statement that Customer is excluded, deferred, future-only, or not part of the current Hamper workflow. It also supersedes any interpretation that Display and Customer are two separate creation workflows.

**Binding business interpretation**

1. There is one Hamper workflow and one Context aggregate. Customer is the primary/generalized business model, but Customer identification is optional at Review; it is not a separate workflow selector or a prerequisite for composing a Hamper.
2. The employee always composes Hamper(s) in the same workspace. At Review, the system derives the presentation and association from the Customer information actually supplied/selected:
   - **No Customer identified:** Customer fields remain empty/null. The Context is a valid anonymous/display-style Hamper record. The normal case is one Hamper configuration; do not create a fake Customer or require Customer data.
   - **Customer identified:** associate the Context with that Customer. The Customer Context can contain multiple Hamper configurations, because one Customer may pick multiple baskets. Present and manage the result in the Customer context.
3. The two cases are one data model, not two capabilities, caches, workflows, commit paths or Picked List systems. Use one Context → zero-or-one Customer association → one-or-more Hamper configurations → Product Lines. Customer association is nullable; the Context and Hamper identity remain valid without it.
4. The generalized model must support the more expressive Customer case (one Customer Context with multiple Hampers) without making the common anonymous/display case cumbersome. A no-Customer Context normally contains one Hamper, but this is a UI/business default, not a schema cardinality restriction.
5. Review must not ask the employee to choose “Display” versus “Customer”. It determines the case from the resolved Customer state. If all Customer-identifying fields are empty and no existing Customer is selected, treat it as no Customer. If Customer details are partially entered or ambiguous, do not silently create/match a Customer or misclassify the data; show a clear completion/resolve path and preserve the composition.
6. Do not invent mandatory Customer fields. If prior Customer-associated records exist in the committed Picked List, audit those records and the previously selected phone-primary matching rule before defining normalization/duplicate resolution. Do not assume an external Customer master/feed: new Customer details originate from employee-entered consultation information at final Review. Define privacy, visibility, retention and persistence only for fields actually collected. An empty Customer is not a Customer record.
7. Both cases use the same explicit Context Save, revision, local Working State/Edit Working State, shared Picked Hamper List, concurrency, Customer detach/delete and authoritative read-back contracts. Customer association and its authorized fields are included in the same atomic Context aggregate when present.
8. No Customer-specific second cache is required. Keep one Hamper feature cache boundary and the shared committed Picked List replica. Customer association and Customer presentation are projections/relationships within the unified model, not a separate writable cache or workflow.
9. Ready-made Kit remains separate and deferred. Single internal store remains the current deployment scope. Existing stock acknowledgement, price interpretation and employee/Owner permissions remain unchanged.

**Required specification reconciliation**

- Reopen Customer as an in-scope optional association and Review branch, not a deferred feature.
- Restore Customer data audit and privacy/security decisions as required specification gates only for the fields actually collected/persisted. Do not block anonymous Hamper composition on Customer fields.
- Define how the Picked List presents anonymous single-Hamper Contexts versus Customer-associated multi-Hamper Contexts without splitting the underlying aggregate.
- Reconcile Customer matching/selection, Context creation/continuation and the existing phone-primary decision against actual DEV data before finalizing field requirements.
- Update ED, PCR-01, RD-04 and SPEC-05 consistently. Do not initialize runtime or change schemas until the complete corrected specification and plan are approved.

This is a binding correction to the business model, not implementation authorization.

## Owner-supplied Customer intake and platform direction (2026-12-25)

The employee-led Hamper flow remains one unified workflow. Customer details are resolved at Review within the same Context.

- Customer profile core identity: **name** and **phone**.
- Optional Customer profile metadata: **company name** and **MST**.
- Context/request planning data: **requested Hamper quantity** and **budget**. These are not permanent Customer attributes.
- Budget basis (per Hamper or total Context) remains open; do not inherit “budget per set” from historical documentation without confirmation.
- Anonymous Context remains valid when Customer is not identified. Incomplete or ambiguous Customer identity cannot silently be saved as a Customer or reclassified as anonymous.
- The attached quote workbook is a later local-export reference, not a current calculation or export requirement. Do not infer additional Customer fields from the template.

Cloudflare is the preferred platform direction: Workers for trusted APIs, D1 as the candidate authoritative relational store, Durable Objects only if coordination/realtime needs justify them, R2 for retained files only when required, KV for non-authoritative cache/configuration, and Queues/Workflows/Cron only for concrete background workloads. Supabase remains conditional after auditing existing Auth/Realtime dependencies. Existing PWA hosting is not migrated as part of this decision.

The technical target must be proven against concurrency, idempotency, recovery, backups, quota behavior and actual employee identity/permissions before implementation. Runtime implementation is authorized only after the documentation PR is merged, exact-head CI is green and merged main is re-audited. Production remains excluded.

## Owner correction — Context-driven orchestration and shared cloud portfolio (2026-12-25)

The target infrastructure is a coordinated Cloudflare + Supabase portfolio for all RetailOS modules. Cloudflare is strongly preferred where its edge/runtime/storage capabilities fit; Supabase remains an equally valid candidate for database, Auth, Realtime or other capabilities, including Hamper. Do not force all backend services into one provider. No paid-tier dependency is planned; capacity must be budgeted across the whole application and future modules, with safe behavior when Free quotas are exhausted. Each data domain has one authoritative write owner.

In Hamper, selected Customer and request destination are retained as part of the active Context. If an existing Customer is selected, Review shows both creating a new request and supplementing an existing eligible request for that Customer. Existing targets are visible for deliberate selection. Do not re-ask for the Customer when unchanged and do not silently append based on identity match. If the employee changes Customer or destination, refresh the available choices while preserving the composition.

Budget is normally a per-Hamper reference value attached to the request Context, not the Customer profile and not a hard price cap by default. Empty Customer identity still resolves to a valid anonymous/display Context.


## Current Runtime authority supersedes earlier gates

The owner-confirmed Picked List hierarchy, Review-time optional Customer selection, Gỡ versus Xóa semantics, micro-edit batching, immediate top-level operations, latest-state conflict resolution and final-state synchronization are specified in HMP-SPEC-06, PCR-01 and FEATURE-EXPERIENCE. Any earlier sentence in this foundation that excludes Customer, requires Customer detach/delete, or prohibits Runtime after the documentation merge is historical and superseded.

Execution: finish cross-document alignment, green CI on the exact DEV documentation PR head, merge, re-audit merged main, then implement Runtime on verified main only. Production remains excluded.


## Owner correction — shortage acknowledgement, order follow-up and Pick (2026-12-26)

For zero or positive-but-insufficient stock, the employee must acknowledge the exact Review stock exception. If they intend to Pick an affected product code, they must record the order-follow-up status before or as part of initiating Pick. Pick may proceed immediately without waiting for manager handling, supplier action or replenishment.

The order-follow-up status is a shared coordination signal for employees and managers to handle outside this Hamper workflow. It is not a supplier purchase order, stock reservation, inventory decrement or evidence of receipt. Stock assessment, acknowledgement, order-follow-up and Pick progress remain separate facts and must be visible consistently to the acting employee and observers.

A Pick status is not proof of physical collection or fulfilment. Do not infer a collected quantity or inventory movement from it. Any physical collection evidence must be recorded separately and explicitly. Unknown/invalid stock remains a verification state; do not invent a shortage or order quantity.
