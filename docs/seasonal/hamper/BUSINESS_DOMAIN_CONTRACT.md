# Hamper — Domain & Business Contract

**Status:** Owner-confirmed domain authority for Collection, Gift Set, Product Line, customer planning, quantity and pricing invariants. The local Working State / Working Session lifecycle and Commit boundary are governed by RA-03 and the Hamper Product Completion Charter.
**Baseline:** \`main\` at \`61268dd672297e7662f4d6ec54f33f971ffd3cd7\`.
**Scope:** Domain vocabulary, business invariants, Working/Committed/Replicated state boundaries, pricing semantics, commands and acceptance requirements.
**Supersedes:** The provisional three-purpose model (Operational / Customer Consultation / Temporary Working Basket) and the Product Explorer → Temporary Working Basket → convert flow recorded in earlier Hamper documents. Those are not current requirements.

This document remains authoritative for business entities and invariants. RA-03 owns the transient local Working State / device-local Working Session lifecycle, Commit Intent/Receipt and recovery protocol. This contract does not prescribe physical SQL table names, UI layout, animation engine or final Supabase payload.

> **Lifecycle authority correction — 2026-12-17:** The Collection/Gift Set/Product Line vocabulary, quantity rules, customer planning and pricing invariants in this contract remain valid. Its earlier **Working Draft / Draft Library** business-entity model is superseded by [RA-03 Transient Working State & PCR-01 Architecture](./RA03_TRANSIENT_WORKING_STATE_ARCHITECTURE.md). Before confirmation, the employee is preparing transient local Working State; a Working Session is only a device-local recovery envelope. Do not expose Draft Library CRUD, rename or TTL semantics. Physical `draft_id` keys/store names are compatibility details, not business identity.

---

## 1. Product intent and operating boundary

Hamper is a staff workspace for discovering products and preparing one or more gift-set collections. A collection may be a display/preparation list or a customer-specific collection.

Hamper is not currently:
- a stock reservation or stock issue;
- a sales order or POS transaction;
- a checkout bundle resolver;
- a mechanism that assumes a POS scanner can expand one bundle code into multiple SKUs.

**POS bundle-code generation and checkout integration are explicitly deferred.** Product barcode scanning remains in scope for product lookup/selection only.

## 2. Canonical domain vocabulary

Use these terms consistently in code, data contracts, UI copy and tests.

### 2.1 Pick Collection

A **Pick Collection** is the top-level business record grouping one or more gift-set configurations.

Required properties:
- stable collection identity;
- collection type: \`display\` or \`customer\`;
- name/title;
- lifecycle status;
- created/updated metadata;
- committed revision when shared;
- one or more Gift Sets when committed.

The former user-facing concept of “saved gift baskets” is now the **Picked Gift Baskets** list. The domain record is called a Pick Collection; the UI list label should use the staff-facing term “Picked Gift Baskets”. Avoid retaining “Temporary Working Basket” as a third business purpose.

### 2.2 Collection type

**Display Collection**
- Used by staff to pre-pick and prepare products for display or hand-over.
- Does not require customer information.
- Does not reserve stock, issue stock, or create a sale.
- No checkout barcode/code behavior is implemented in this workstream.

**Customer Collection**
- Belongs to one customer engagement/order-planning context.
- Stores the minimum customer planning information below.
- May contain multiple Gift Sets with different compositions and actual quantities.

### 2.3 Customer planning fields

Customer Collection requires:

| Field | Meaning | Constraint |
|---|---|---|
| \`customer_name\` | Customer name | Required, non-empty after normalization |
| \`customer_phone\` | Phone number | Required; preserve entered number in a normalized/display-safe form |
| \`planned_set_count\` | Number of gift sets the customer expects | Required positive integer |
| \`budget_per_set\` | Expected budget for each gift set | Required non-negative monetary amount in the app's currency |

Do not add address, email, delivery date, deposit, payment status or other customer fields without a separately confirmed business requirement.

The planning fields are not calculated from actual Gift Set data and must not be overwritten by it.

### 2.4 Gift Set

A **Gift Set** is one distinct gift-set configuration within a Pick Collection.

It owns:
- stable set identity;
- a display name/label within the collection;
- \`set_quantity\`: number of identical physical gift sets represented by this configuration;
- Product Lines;
- set-level price adjustments/discounts, if supported by the agreed pricing policy;
- computed per-set and group totals.

Different compositions are separate Gift Sets. Repeated identical sets use one Gift Set with \`set_quantity\` greater than one.

### 2.5 Product Line

A **Product Line** is a selected catalog row within one Gift Set.

It owns:
- stable line identity;
- source product-row identity/reference;
- \`quantity_per_set\`: quantity of this product in one Gift Set;
- price/provenance snapshot needed to explain the calculated amount;
- applicable product promotion information from the catalog price projection.

Do not collapse Product Line quantity and Gift Set quantity into one field.

---

## 3. Quantity and planning invariants

Three quantities have different meanings and must remain separate:

1. \`quantity_per_set\`: units of a product in one Gift Set.
2. \`set_quantity\`: number of identical physical Gift Sets represented by one Gift Set configuration.
3. \`planned_set_count\`: customer's expected number of sets for the whole Customer Collection.

For a collection:
- **Actual set count** = sum of \`set_quantity\` across its Gift Sets.
- **Planned set count** = customer-entered planning value; only present for Customer Collection.
- Difference between planned and actual is a useful operational signal, not an automatic validation failure.
- A collection may be in progress with fewer actual sets than planned.
- Do not force actual count to equal planned count before staff can save/commit unless a later explicit business rule requires it.

Example: planned 5 sets; Set A quantity 2 and Set B quantity 1; actual count is 3, remaining planned count is 2. The system must retain both values.

For one Gift Set:
- Product extended quantity for pricing = \`quantity_per_set\` × \`set_quantity\`.
- Per-set price uses only \`quantity_per_set\`.
- Group total multiplies the final per-set amount by \`set_quantity\`.

All quantities must be finite positive integers. Zero quantity is represented by removing the line or setting its quantity to a valid positive value; do not persist ambiguous zero-quantity lines unless an explicit audit/history requirement later demands them.

---

## 4. Collection lifecycle and state ownership

The domain has three distinct state classes. They are not interchangeable.

### 4.1 Transient Working State — device-local and unfinished

Before explicit confirmation, the employee is preparing a Collection in transient local Working State. This is not a business Draft entity.

A Working Session is a technical, device-local recovery envelope around that state. It is not a user-managed business object and is not exposed as a Draft Library.

Requirements:
- Catalog browse, search, filter, barcode lookup and Product Detail inspection do not create Working State.
- The first meaningful Add/task mutation creates or opens a local Working Session.
- Checkpoints remain local, owner-isolated and revision-guarded; they survive route changes, ordinary app restarts and recoverable offline sessions.
- A session can be resumed/recovered or explicitly abandoned. Do not expose rename, Draft CRUD, user-managed library, silent TTL deletion or delete-on-logout behavior.
- Multiple local sessions may exist as a technical recovery capability, but must not be presented as a Draft Library or business collection.
- Local checkpoint/autosave never calls the committed Collection RPC and never emits Hamper Realtime events.
- Editing an existing committed Collection uses a revision-bound local copy and preserves its base committed revision.
- Legacy `draft_id` fields and physical IndexedDB store names are compatibility details; feature/domain contracts use Working Session semantics.

### 4.2 Committed Collection — authoritative shared business record

A committed Collection is the final saved version that can be shared across authenticated devices.

Requirements:
- It has a stable \`collection_id\` and monotonically controlled revision.
- Collection metadata, customer planning fields, Gift Sets, Product Lines and pricing snapshots are persisted atomically.
- A failed commit must not leave a partially updated parent or child graph.
- Commit uses expected-revision/concurrency protection and an idempotency key.
- A successful commit is the only event that publishes a new shared business state.
- Updating an existing Collection creates a new committed revision; it must not silently mutate the previous committed state in a way that bypasses revision checks.
- Archive semantics for committed Collections remain separate from explicitly abandoning a device-local Working Session. The initial implementation preserves the existing committed archive model; no permanent-delete requirement is implied.

### 4.3 Replicated Cache — per-device committed projection

A Replicated Cache is a local copy of committed Collections on another device.

Requirements:
- It is a cache/projection, not the authority.
- Realtime event is an invalidation/change notification, not a complete trusted record and not a transport for uncommitted Working State.
- On event, receiving device reconciles against the current committed source using collection identity and revision.
- Ignore stale or duplicate revisions.
- Handle an archived/deleted/missing Collection by removing or marking the corresponding committed cache entry according to the committed source state.
- Never let a replicated update overwrite or mutate local Working State.
- Do not continuously query realtime or poll the cloud to refresh full Collection content.
- Reuse existing Broadcast/Replay, revision and snapshot reconciliation mechanisms where their contracts fit; extend only where the nested Collection model requires it.

### 4.4 State transition summary

```text
Catalog browse / Product Detail
  └─ no Working State or Working Session is created

First meaningful Add / task mutation
  └─ transient local Working State in a device-local Working Session
       ├─ local durable checkpoints
       ├─ compose Collection / Gift Sets / Product Lines
       ├─ leave and recover/resume
       └─ explicitly abandon unconfirmed work

Explicit successful Commit
  └─ authoritative committed Collection revision
       └─ emit post-commit invalidation event
            └─ other devices reconcile committed cache
```

There is no business Draft entity and no implicit transition from local Working State to committed state. No Realtime event is emitted for local checkpointing, session switching, Product Detail browsing or intermediate edits.

## 5. Catalog and product selection contract

- Hamper opens at Catalog as its initial view.
- Catalog uses the existing TỒN GIÁ-derived product information and Hamper Feature Cache; it must not create a second independent source of truth for stock or selling price.
- Product browsing, search, filter, barcode lookup and Product Detail inspection are read-only with respect to Working State creation.
- First Add action creates or targets transient Working State and a specific Gift Set within the active Working Session.
- The Add destination must be unambiguous. If no draft or Gift Set is active, the UI must ask for/establish the intended destination before applying the selection.
- Quantity can be changed in Product Detail and in the relevant Gift Set editing surface. Both controls must update the same authoritative Product Line state; they must not maintain competing quantity copies.
- Adding an already represented catalog row follows explicit line identity and merge semantics. Do not deduplicate distinct source rows solely because GOLDCODE repeats or BARCODE changes.
- Product addition feedback and visual transitions belong to ED; the resulting data change must be checkpointed to local Working State immediately and must not wait for motion completion.

---

## 6. Pricing contract

Pricing is layered. Do not conflate product selling price with Gift Set pricing.

### 6.1 Product price layer

Use the applicable selling price from the existing TỒN GIÁ → Seasonal Derived Cache → Hamper Feature Cache path.

Preserve sufficient provenance to explain:
- source price and regular price when available;
- applied selling price;
- product promotion label/type/source when available;
- source snapshot/release identity and relevant effective date;
- the values used when the Product Line was last evaluated.

The existing price projection and baseline mechanisms should be reused where valid. Do not re-read RAW/ETL or create a second catalog pipeline for Hamper.

### 6.2 Gift Set price layer

A Gift Set may have a separate set-level discount/adjustment, distinct from product-level promotions.

Do not assume a specific discount type or stacking policy until the pricing policy is defined. Before implementation, explicitly decide:
- supported adjustment types (fixed amount, percentage, or another business-defined rule);
- whether adjustment applies per set or to the whole group;
- stacking/exclusion behavior;
- rounding and currency precision;
- behavior when source product prices/promotions change after a draft is started or after a Collection is committed.

### 6.3 Calculation semantics

\`\`\`text
per_set_subtotal =
  sum(applied_product_price × quantity_per_set)

per_set_net =
  apply_confirmed_set_adjustment(per_set_subtotal)

group_total =
  per_set_net × set_quantity

collection_total =
  sum(group_total across Gift Sets)
\`\`\`

The function \`apply_confirmed_set_adjustment\` is intentionally policy-driven; do not hard-code an assumed percentage/fixed discount before the policy is accepted.

The UI may show product subtotal, product promotion effect, set adjustment and final set price when meaningful. It must not double-apply product promotion already reflected in applied product price.

### 6.4 Price changes and Working State intent

- Refreshing catalog price data must not overwrite the employee's selected products, quantities, set grouping or customer-entered planning values.
- Re-evaluate affected price calculations using the agreed Working State price policy.
- Make material price changes visible at the affected Product Line/Gift Set/Collection scope.
- Do not silently rewrite an employee-entered set adjustment or customer budget.
- A committed Collection retains enough pricing snapshot/provenance to explain the committed total. Whether a later explicit edit refreshes all or selected prices must be defined by the edit/commit policy.

---

## 7. Customer planning versus actual pricing

For Customer Collection:
- \`budget_per_set\` is an expectation supplied by the customer/staff; it is not a price override.
- Actual Gift Set prices are calculated from Product Lines and approved set-level adjustments.
- The system may compare actual per-set price against \`budget_per_set\`, but must not silently cap or modify the set composition to meet budget.
- Budget variance is informational until a business rule defines a required response.
- Planned set count is independent from actual set count.

Display Collection does not require customer budget or customer identity.

---

## 8. Commands and ownership boundaries

Each business action has one authoritative owner. UI surfaces may expose the same action contextually, but they must dispatch the same domain command rather than implementing separate business mutations.

| Command | State affected | Side effect |
|---|---|---|
| Browse/search/inspect product | Catalog view only | No Working Session creation |
| Begin preparation / first Add | Transient Working State + local Working Session | Create/open local recovery envelope |
| Add product | Active Working State and Gift Set | Create/update Product Line checkpoint |
| Change line quantity | One Product Line | Recalculate affected prices |
| Create/rename/remove Gift Set | Working State | Local mutation |
| Change set quantity | One Gift Set | Recalculate group/collection totals |
| Edit customer planning fields | Customer Working State | Local mutation |
| Save checkpoint | Working Session | Local durable checkpoint; no cloud write/event |
| Resume/recover | Working Session | Restore local state; no business entity transition |
| Abandon work | Working Session | Explicit local discard; no committed record change |
| Commit collection | Committed Collection | Atomic cloud write + post-commit event |
| Archive committed collection | Committed Collection | Revisioned lifecycle mutation + event |
| Receive remote event | Replicated Cache | Reconcile authoritative committed state |

A UI surface must not independently calculate and persist its own copy of totals. Derived values belong to the domain/pricing selectors.

---

## 9. ED and PCR-01 are mandatory at feature initialization

Every new capability, materially changed workflow, or implementation PR must pass through both disciplines at intake.

### ED owns the complete experience

ED must define, as applicable:
- surface hierarchy, background, depth and visual continuity;
- spacing, density, typography, icon and component grammar;
- Page/Tab/View/Panel/Sheet/Dialog choice and navigation ownership;
- entry/landing state and exit/return behavior;
- gesture, focus, feedback and action affordances;
- motion intent, physical response, easing, elasticity, interruption and reverse behavior;
- progressive reveal, stagger, numeric count-up and settlement behavior;
- desktop and mobile composition as distinct layouts;
- reduced-motion, accessibility and performance behavior.

A component library or shared pattern is not a mandate to repeat the same composition. Feature-specific or newly created patterns are valid when the experience needs them and their ownership is clear.

### PCR-01 owns data-to-experience continuity

PCR-01 must identify:
- source and valid data dependencies for each action;
- cache/last-known-good behavior;
- transient Working State preservation;
- local persistence and recovery;
- background processing and its lifecycle;
- commit/revision boundary;
- event and authoritative reconciliation behavior;
- which data-backed values may update and when;
- how changed data affects an active interaction without silently changing employee intent.

The ED motion timeline and PCR-01 data-validity timeline may overlap but must not be conflated. Motion must not fake readiness, delay valid data, block input or hold stale values after the authoritative state has changed.

For a slice with no data-bearing behavior, record PCR-01 data continuity as not applicable for that slice; do not invent data machinery.

---

## 10. Domain acceptance criteria

A domain implementation is not complete until the following are covered by automated tests and relevant runtime acceptance:

| ID | Acceptance |
|---|---|
| DOM-01 | Display and Customer are the only current Collection types |
| DOM-02 | Customer Collection requires name, phone, planned set count and budget per set |
| DOM-03 | Planned set count remains independent from actual set count |
| DOM-04 | One Collection supports multiple distinct Gift Sets |
| DOM-05 | One Gift Set supports multiple Product Lines |
| DOM-06 | Identical sets use set quantity; different compositions remain separate |
| DOM-07 | Product quantity per set is distinct from Gift Set quantity |
| DOM-08 | Product price and set-level adjustment are separate layers |
| DOM-09 | Catalog browsing does not create Working State or a Working Session |
| DOM-10 | First Add action creates/targets local Working State and the intended Gift Set within a Working Session |
| DOM-11 | Multiple device-local Working Sessions can be recovered/resumed, switched and explicitly abandoned; they are not user-managed business entities |
| DOM-12 | Working Session checkpoint never calls committed persistence or emits realtime |
| DOM-13 | Commit atomically persists Collection, Gift Sets, Product Lines and pricing snapshot |
| DOM-14 | Commit is revision-guarded and idempotent |
| DOM-15 | Realtime event is emitted only after successful commit |
| DOM-16 | Receiving devices reconcile by collection identity/revision against authoritative committed state |
| DOM-17 | Remote updates never overwrite local Working State |
| DOM-18 | Archive committed Collection is distinct from deleting local draft |
| DOM-19 | Catalog price refresh preserves employee selections and planning intent |
| DOM-20 | No POS bundle barcode or stock reservation behavior is introduced |

## 11. Decisions intentionally not frozen by HMP-RD-01

These items require downstream evidence or a specific policy decision; this contract does not invent them:

1. Physical Supabase table names and whether the existing parent table is adapted or replaced.
2. Exact RPC signatures and broadcast payload shape.
3. Gift Set discount types, stacking and rounding policy.
4. Exact price-refresh policy for a draft and for editing a committed Collection.
5. Whether archive is reversible and the retention policy for archived Collections.
6. Detailed visual composition, motion engine and gesture implementation; ED owns these in HMP-RD-02.
7. Browser/device support limits for advanced motion; must be validated in runtime.
8. Any future POS bundle-code contract.

## 12. Implementation sequence and change control

1. HMP-RD-01 — this domain and business contract.
2. HMP-RD-02 — full ED experience architecture and visual/motion system for Hamper, with desktop/mobile composition.
3. HMP-RD-03 — PCR-01 data architecture mapped to the same domain and ED journeys.
4. HMP-RD-04 — persistence, migration, RPC, RLS, revision and replicated-cache design.
5. HMP-RD-05 — workspace and feature implementation in bounded vertical slices.
6. HMP-RD-06 — end-to-end acceptance, including multi-draft, multi-set, offline/recovery, realtime and physical-device checks.

Every PR must:
- identify the domain entities and state owners it changes;
- state ED and PCR-01 applicability and decisions;
- include focused automated tests;
- run required CI on the exact PR head;
- report unverified runtime/environment gates honestly;
- avoid combining unrelated workstreams.

Do not proceed to a dependent implementation PR when the preceding contract or its required checks are unresolved.
