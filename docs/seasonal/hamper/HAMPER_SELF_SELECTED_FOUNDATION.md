# Hamper tự chọn — Unified Workflow & Business Expansion Specification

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
**Exit:** per-View ED contracts, desktop/mobile behavior, transition/focus/motion/accessibility states, error/empty/loading/offline states and an accepted interactive prototype.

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
