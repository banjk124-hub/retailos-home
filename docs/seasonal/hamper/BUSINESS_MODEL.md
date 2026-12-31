> **Binding owner scope — 2026-12-25 (superseded by the unified Customer-first correction at the end of this document):** Current release is one employee-led Hamper workflow for one internal store. Customer is an optional association resolved at Review, not a separate workflow. No Customer information yields a valid Context with a null Customer association; an identified Customer may have multiple Hamper configurations in the same Context. Customer details originate from employee-entered consultation information at final Review; no external Customer master/feed is assumed. Fields actually collected/persisted remain subject to privacy/access/retention specification. No branch/site partitioning is required.

> **Current owner direction (2026-12-24):** The current Landing model is defined by [Hamper tự chọn — Foundation & Business Expansion Specification](./HAMPER_SELF_SELECTED_FOUNDATION.md). Landing has two entries only: **Hamper Kit có sẵn** and **Hamper tự chọn**. The former **Hamper trưng bày** runtime is the foundation for Hamper tự chọn. **Hamper khách đặt** is not a peer Landing capability; customer-order intent is a downstream decision to be specified after local composition review. The three-capability table and workflow sections below are retained as historical/inherited business context and are **superseded wherever they conflict** with the current specification. Do not implement their old Landing topology or infer that their customer fields/type branches remain approved.

# Hamper Kit — Business Model & Workflow Contract

**Status:** Owner-confirmed capability boundaries with inherited business rules marked for revalidation.  
**Authority:** Current owner direction in the 2026-12-17 rebuild discussion; historical owner-directed charter PR #369 is supporting evidence, not current implementation authority.

## 1. Capability model

The current Landing has two entries, but only one custom Hamper workflow is in the current delivery scope:

| Landing entry | Current status | Business/data role | Shared Picked List |
|---|---|---|---|
| Hamper Kit có sẵn | Deferred | Future read-only supplied-kit catalog; blocked on an identified and approved upstream feed | No current inclusion |
| Hamper tự chọn | Current release | One employee-led workflow for one internal store; uses the existing Display workspace as its runtime foundation and one shared Context → Hamper → Hamper Line model | Yes, after authoritative Save succeeds |

There is no separate Display-vs-Customer workflow or Customer-specific cache. Customer is an optional association in the unified Context model; a no-Customer Context is not an anonymous Customer or separate Display record. Picked List presentation is Customer-aware without creating a second workflow. The Picked Hamper List is shared across the store and contains only verified committed Context aggregates. The ready-made catalog is a separate future capability and is not part of the current custom Hamper list.

## 2. Business lifecycle and vocabulary

### 2.1 Before confirmation

Employee input is **Transient Working State / Uncommitted Working Cache** local to the device and authenticated employee context. It is not a separately created Draft business object.

Do not recreate:
- a Draft Library or user-managed Draft CRUD;
- a Draft ID presented as a business identity;
- create/rename/inspect/archive/delete Draft workflows;
- a cloud-synchronized pre-commit object;
- a conversion model in which a Draft is transformed into a committed Hamper.

The exact number of concurrent transient work contexts, recovery affordance, retention and cleanup policy remain open decisions. The architecture must not assume a user-managed Draft entity to solve them.

### 2.2 After confirmation

A successful explicit commit creates or updates an authoritative **Committed Hamper**. The committing device stores its verified committed projection locally. A post-commit Realtime invalidation signal allows other devices to retrieve and reconcile the authoritative record/revision.

An IndexedDB write alone is not a business commit. A Realtime event alone is not authoritative content. No Realtime event is emitted for browsing, product inspection or intermediate local edits.

### 2.3 Shared picked list

**Danh sách Hamper đã pick** is a shared read surface over verified authoritative committed Context aggregates from the single custom Hamper workflow. It is not partitioned by creator, employee, device or department. It excludes transient local Working State and the deferred ready-made catalog. The list must not show a Context as shared until the entire aggregate has been saved successfully and authoritative read-back has verified its revision.

The historical staff-facing label **Picked Gift Baskets** may be retained as an alias in technical history. User-facing Vietnamese wording is Hamper; internal database naming is not prescribed by this document.

## 3. Capability workflows

### 3.1 Hamper Kit có sẵn

1. Enter the ready-made Spotlight.
2. Read the upstream-supplied kit catalog.
3. Present available kits and their supplied composition/details truthfully.
4. Enrich product references from the Seasonal derived product cache when the source identity matches.
5. Show a truthful unavailable/empty state when the upstream feed is not connected or contains no supplied kits.

The source feed, stable kit identity, versioning, ownership, refresh policy and exact detail fields are not yet available. Do not invent a dataset ID, supplier API, kit schema or sample kits. The first implementation is blocked on the upstream data contract. This capability is read/presentation-only until its business actions are separately confirmed.

### 3.2 Hamper trưng bày

1. Enter the display workflow.
2. Browse/search/filter the Seasonal product projection.
3. Inspect product identity, image, stock context and validated price information.
4. Add products explicitly to a working composition.
5. Configure Gift Set compositions and quantities where the confirmed Gift Set model applies.
6. Review the complete Hamper, resolve validation issues and explicitly confirm.
7. Commit the authoritative Display Hamper.
8. Reconcile the committed record into the device's picked-list cache; publish an invalidation for other devices.

No customer identity is required. Product inspection or browsing does not create a business record. No stock reservation, stock issue or decrement occurs.

### 3.3 Hamper khách đặt

1. At final Review, optionally enter/select Customer and choose a new Context or supplement destination.
2. Establish the customer planning context.
3. Browse/select Seasonal products and compose the customer's hamper/basket(s).
4. Keep customer-entered planning values distinct from calculated composition totals.
5. Review planned versus actual set counts and budget versus actual values where the price contract is valid.
6. Explicitly confirm and commit the Customer Hamper.
7. Reconcile it into the picked-list cache and publish a post-commit invalidation.

Historical PR #369 records the following Customer Collection planning fields as owner-confirmed: customer name, customer phone, planned set count (positive integer) and budget per set (non-negative amount in app currency). Preserve these as inherited rules pending final revalidation during HMP-RD-04. Do not add address, email, delivery date, deposit, payment status or other personal/customer fields without a separately confirmed requirement.

## 4. Gift Set and Product Line semantics

The following composition rules were recorded in the owner-directed PR #369 charter and remain the working business baseline unless reassessed and confirmed otherwise:

- A **Gift Set** is one distinct gift-set configuration within a committed Hamper.
- Different compositions are separate Gift Sets.
- Repeated identical physical sets use one Gift Set with a set quantity greater than one.
- A **Product Line** is a selected source catalog row within one Gift Set.
- Quantity per set is the quantity of a product in one Gift Set.
- Set quantity is the number of identical physical Gift Sets represented by that configuration.
- Customer planned set count is the expected count for the whole Customer Hamper; it is not the same as actual set quantity.
- Per-set subtotal is based on applied product price × quantity per set.
- Group total is per-set net × set quantity.
- Hamper total is the sum of Gift Set group totals.
- Planned and actual set counts remain distinct; a difference is an operational signal, not automatically a validation failure.

Whether Gift Set names, reorder, duplicate, delete, adjustments or discount types are supported must be settled in HMP-RD-04. Do not add controls merely because the old UI had them.

## 5. Pricing and stock rules

Historical confirmed boundaries to preserve pending source/business revalidation:

- Separate applied product selling price and promotion provenance from any Gift Set adjustment and from the customer's budget per set.
- Do not double-apply a promotion already reflected in applied product price.
- Preserve source release/effective-date provenance needed to explain committed values.
- Do not silently rewrite employee selections or planning intent when Seasonal data refreshes.
- Product stock is informational unless a specific stock validation rule is owner-confirmed.
- Hamper does not reserve, issue or decrement stock.
- Hamper is not a sales order, POS transaction or checkout bundle resolver.
- POS bundle-code generation and checkout integration remain deferred.
- Barcode scanning, if retained, is for product lookup/selection, not bundle-code expansion.

The current Seasonal normalized cache exposes raw display price and raw source columns, not a fully validated applied-price/promotion contract. Therefore monetary calculations and commit-time price validation must not be implemented by guessing. See [PCR-01 Data Architecture](./PCR01_DATA_ARCHITECTURE.md).

## 6. Commit, revision and lifecycle invariants

- Explicit confirmation is the only point that creates/updates authoritative shared Hamper state.
- Parent and child composition must commit atomically.
- Commit requests must be idempotent; an ambiguous network outcome must not create a duplicate Hamper.
- Expected revision/concurrency validation is required for any update to an existing committed record.
- Post-commit invalidation is emitted only after authoritative success.
- Receiving devices reconcile by record identity and revision from the authoritative source.
- Stale/duplicate revisions cannot overwrite newer committed state.
- Delete cascade, server authorization and any non-PII synchronization marker must be defined before destructive operations are implemented; no user-facing Archive/Restore lifecycle applies.
- Transient Working State cleanup must not remove a committed record or unrelated work.

The policy for editing, concurrent reconciliation, Customer detach/delete, Hamper deletion and uncertain-commit recovery is governed by the current owner-confirmed contracts in HMP-SPEC-06 and PCR-01.

## 7. Full capability inventory — discovery checklist

This inventory prevents the three Spotlight entry points from being mistaken for the entire product scope. Items are not automatically approved just because they appear here; the status column distinguishes required discovery from confirmed behavior.

| Capability area | Items to assess | Current status |
|---|---|---|
| Product discovery | Catalog readiness, search/query, filtering, sorting, category/department grouping where source supports it, row identity, duplicate/ambiguous rows, product images, product detail, price/promotion/stock context | Required for Display and Customer slices |
| Product selection | Barcode lookup/scanning if operationally required, quantity intent, explicit add/remove, return to exact search/filter/scroll/focus context | Barcode scanner remains a candidate to revalidate; selection is required |
| Composition | Multiple Product Lines, Gift Set configurations, quantity per set, set quantity, add/edit/remove lines, preserve work across catalog/detail/composition | Required; exact edit/reorder/duplicate controls need ED/business review |
| Customer planning | Name, phone, planned set count, budget per set, validation/privacy, planned-versus-actual and budget-versus-actual | Historical owner-confirmed fields; revalidate before schema/UI |
| Pricing and review | Applied price/promotion provenance, line/set/group/overall totals, Gift Set adjustment, rounding, price drift, unknown price, stock change, exact pre-commit review | Price source and adjustment policy are open; no invented totals |
| Commit and shared lifecycle | New committed record, idempotent retry, unknown outcome, atomic parent/child graph, authoritative readback, local committed cache, Realtime invalidation, revision conflict | Required for Display and Customer |
| Committed Hamper management | List/detail, reopen and owner-confirmed edit/revision; detach and destructive delete semantics, deletion synchronization metadata and audit/provenance remain separate lifecycle concerns | Edit/revision is Owner-confirmed Option B with local Edit Working State and explicit Save; Customer detach/delete behavior is owner-confirmed; server-side permissions and transaction enforcement remain technical gates |
| Local continuity | Transient Working State, interrupted work, recovery/abandon, retention/expiry, account switch, browser crash, storage eviction/quota, app update, multi-tab | Required architecture; detailed policy remains HMP-RD-04 |
| Cross-device | New-device bootstrap, committed cache, event replay/cursor gap, reconnect, concurrent update, stale revision rejection, employee isolation | Required for shared picked list |
| Adjacent operations | Print/export/share, picking/handover checklist, customer approval, delivery/collection, discount authorization, reporting | Candidate only; not included without business confirmation |

A candidate must be classified as Confirmed, Rejected, Deferred or Needs owner decision, with actor, trigger, source of truth, privacy impact and acceptance criteria. The known no-stock-reservation/no-POS boundaries remain in force unless explicitly changed by the owner.

## 8. Explicit non-goals and deferred capabilities

Not approved by the current capability brief:
- stock reservation, stock issue or inventory decrement;
- POS transaction, checkout bundle resolver or bundle-code generation;
- delivery scheduling, deposit/payment tracking or customer address collection;
- supplier API/dataset shape for ready-made kits;
- committed Hamper editing and deletion permission/transaction policy;
- printing/export/share, handover checklist, approvals, reporting or employee handoff.

These are not silently included in implementation. Each candidate requires a real business actor, trigger, source of truth, privacy impact and acceptance criteria.


## 8. Integrated architecture gate

See [HMP-RD-04 Architecture Gate](./HMP-RD-04-ARCHITECTURE-GATE.md) for the source-verified decisions and implementation consequences covering product identity, price/promotion, stock, Working State, customer privacy, authorization, commit/reconciliation and deferred capabilities.

Do not treat historical PR #369 fields as silently reapproved. Customer field necessity, local persistence and visibility require explicit revalidation. The price contract and trusted site/feature authorization are hard prerequisites for monetary commit and Supabase writes. Ready-made feed integration and committed-record management remain separately gated.


## 9. Owner decision reconciliation — 2026-12-18

The latest binding lifecycle, pricing and scope decisions are recorded in [Owner Decisions & Next Plan](./OWNER_DECISIONS_AND_NEXT_PLAN.md). They supersede conflicting older statements: Ready-made is deferred; committed Display/Customer Hampers are editable through capability-owned local Working State and explicit revision commit; Picked List retains the previous revision until the new revision commits and reads back successfully; Archive/Restore is not the user-facing lifecycle; explicit detach and destructive delete operations govern removal; Working State is saved on exit only after confirmation and resumed only by explicit employee choice; Seasonal Derived Cache remains the product source and Hamper owns interpretation of GIÁ BÁN HIỂN THỊ. No stock reservation/decrement or POS bundle behavior is introduced.

## 8. Display capability — detailed owner decisions (2026-12-18)

The previous high-level Display workflow in this document is refined by [HMP-VS-01A Display Discovery](./view-specs/VS-01A-DISPLAY-DISCOVERY.md), which is the canonical source for the Display-specific journey and detailed business rules. In case of conflict, the later owner-confirmed VS-01A record and [Owner Decisions & Next Plan](./OWNER_DECISIONS_AND_NEXT_PLAN.md) supersede older inherited workflow wording.

Key clarifications: Display is a physical in-store display/sale hamper; product discovery is multi-field approximate search or direct barcode scan-to-detail; product detail is a Bottom Sheet; packaging/accessories are ordinary loose products; total = Σ(applied unit price × quantity); normal/program ordinary numeric prices use program price with regular strike-through and discount percentage; special/non-unit offers use regular price plus note; stock-zero changes for already-selected Working State lines require physical collection resolution; commit confirms collection; edits reconfirm only new/changed products as applicable. No stock reservation/decrement or POS bundle behavior is introduced.


## 10. Unified custom Hamper workflow — current owner scope 2026-12-25

The current release is one employee-led Hamper workflow for one internal store. This section supersedes the historical Customer-related decisions and Display-vs-Customer split retained elsewhere in this document.

- One shared Context → Hamper configuration → Product Line model. A Context may contain one or more Hamper configurations.
- Customer is an optional association in this release's unified workflow. Review resolves a no-Customer anonymous/display-style Context when Customer information is empty, or a Customer-associated Context when a Customer is identified. Customer field/privacy requirements remain gated by data audit.
- Picked Hamper List is shared across the store. All active employees may view, create, edit, detach and delete shared Picked Hamper records. Destructive operations require explicit confirmation and server-side authorization; the retired Owner-only Archive/Restore rule does not apply.
- Context is the transaction and revision unit. One explicit Save writes the complete Context aggregate, including every Hamper configuration and Product Line, atomically.
- The existing Display workspace is the runtime foundation for Hamper tự chọn, not a separate business capability.
- Hamper quantity means the count of identical physical Hampers. Review aggregates product demand across configurations by stable product identity.
- Stock shortage/unknown/stale is an acknowledgement-required exception, not a hard confirmation block after acknowledgement. Invalid product identity, missing source row, invalid composition and unsafe calculations remain blockers.
- Save/edit concurrency, explicit detach/delete and cross-device reconciliation follow HMP-RD-04, PCR-01 and HMP-SPEC-06. Archive target is not applicable to the current user-facing lifecycle; do not reintroduce Archive/Restore as a substitute for deletion.

Historical Customer planning and conversion material below/above this section is reference only and must not be treated as current-release requirements.

## 8. Owner-confirmed editing of a committed Context — 2026-12-25

Editing an existing Context from Picked Hamper List follows **direct-edit behavior (Option B) with local-cache isolation**. The Context may contain multiple Hamper configurations; the Context is the transaction/revision unit:

- The employee opens the latest committed Context into a local Edit Working State and edits that copy. The shared/authoritative Context is not changed while the employee is working.
- Only an explicit Save may update the committed Context. Save writes all Hamper configurations and Product Lines atomically and validates the expected Context revision so an older working copy cannot overwrite a newer commit.
- Realtime is a lightweight change notification/invalidation signal only. It does not transmit or write the business payload and does not replace the employee's local working copy.
- If another employee commits while this employee is editing, notify the employee, fetch the latest affected Context and reconcile it with the local edits.
- Preserve local edits and automatically accept only non-conflicting changes. Same-field/line or dependent structural changes are shown as conflicts for employee review.
- Recalculate affected Hamper and Context totals after reconciliation. Require a final Context revision check at Save; if a newer commit has arrived, reconcile again before saving.
- Never silently discard local work, silently choose a conflicting value, or allow a stale save to overwrite a newer committed revision.

This is a target contract for HMP-SPEC-03/04, not evidence that editing, remote persistence or Realtime is implemented. It does not authorize runtime or Supabase changes.

### Edit-cache boundary and conflict handling — PCR-01 binding detail

For clarity, the employee opens the existing Picked Context and edits it directly in the workflow, but the Picked List's committed row is not the editing buffer. The application creates a separate local Edit Working State from the latest verified Context revision. The Picked List remains the last confirmed committed view until the complete Context Save succeeds and authoritative read-back completes.

If another employee saves first, the current employee is notified and the local work is reconciled against the new committed revision. Disjoint changes can be retained/merged; same-scope divergent or structurally dependent changes require employee resolution. The authoritative revision check at Save prevents stale overwrite. The detailed binding data contract is PCR-01 §12; do not invent a second policy here.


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

## Owner clarification — Customer request fields and Cloudflare-first platform (2026-12-25)

The current unified workflow uses Customer as the generalized model with optional identification at Review.

**Customer profile**
- Name and phone are the core identity fields when a Customer is identified.
- Company/business name and MST are optional.
- Phone remains the primary matching candidate, subject to canonicalization and duplicate-resolution audit.

**Context/request**
- Requested Hamper quantity and budget belong to the request Context, not the permanent Customer profile.
- Budget basis (per Hamper or total Context) is not yet confirmed.
- Requested quantity must not be silently conflated with the actual sum of configured Hamper quantities.
- Anonymous Context remains valid. Incomplete or ambiguous Customer identity must be resolved before Customer association is committed.

The uploaded quote workbook is a later local quote-export reference only. It does not approve additional Customer fields, quote calculations, VAT/discount rules or export behavior in this release.

Cloudflare is the preferred infrastructure direction (Workers API, D1 candidate authority, optional Durable Objects for coordination, R2 only for retained files, KV only for non-authoritative values). Supabase remains conditional on an audited need. Existing PWA hosting remains unchanged. See the corresponding Cloudflare-first gates in PCR-01, HMP-RD-04 and SPEC-05. This direction does not authorize implementation or schema changes.

## Owner correction — request destination and shared provider allocation (2026-12-25)

An identified Customer and a request destination are separate concepts. Selecting an existing Customer does not decide whether the current composition is a new request or an addition to a previous request.

The active Context retains the selected Customer while the employee composes. At Review, show the employee the available choices: create a new request/Context for that Customer, or add this composition to an existing eligible request/Context for that Customer. Show the existing targets and their summaries. Do not ask again for the Customer unless the employee changes it. Do not auto-append or merge based only on matching Customer identity. Preserve the composition while changing destination. With no Customer selected and no identity fields entered, the Context remains anonymous/display-style.

Budget is normally a per-Hamper reference and belongs to the request Context. It is not a permanent Customer profile attribute or a hard price cap by default.

For infrastructure, Cloudflare and Supabase are coordinated providers for the entire RetailOS platform. Cloudflare is preferred where it is technically and economically advantageous, but Supabase remains eligible for Hamper and shared services. Allocate capabilities against whole-product Free-tier budgets, with no planned paid-tier dependency and one authoritative write owner per data domain. Earlier language that made Supabase only conditional or excluded it from Hamper is superseded.


## Owner-confirmed Context supplement behavior — 2026-12-25

**Decision status: CONFIRMED by the owner.** When an employee explicitly chooses to supplement an eligible existing Context, the incoming composition is appended as one or more new Hamper configurations within that Context.

Binding invariants:
1. Every existing committed Hamper configuration and its Product Lines remain unchanged by the supplement operation.
2. The incoming composition becomes a distinct new configuration (or distinct configurations where the working composition explicitly contains more than one), with its own stable identity, physical Hamper count and Product Lines.
3. Do not merge incoming Product Lines into an existing configuration, overwrite an existing configuration, or reinterpret a supplement as an edit.
4. The operation is an explicit Save against the whole Context aggregate, with authoritative eligibility and Customer checks, expected-revision/CAS, atomic persistence, idempotency and verified read-back.
5. A stale revision, changed lifecycle state, failed eligibility read or unknown Save outcome preserves the exact local composition and requires reconciliation; never redirect or retry as a second logical append.
6. Editing an existing committed configuration remains a separate Option B local Edit Working State + explicit Save flow. Any three-way merge used to reconcile concurrent edits is not supplement semantics and must not be reused to merge a new composition into an existing configuration.

This decision resolves the supplement semantics gate in HMP-SPEC-06. It does not approve implementation, schema, provider, authorization, archive-target or deployment choices. Those remain governed by the full specification and owner approval gate.


## Owner-confirmed Picked List, deletion and commit behavior — 2026-12-25

This section supersedes earlier Archive/Restore proposals and any conflicting description of Customer selection timing, Picked List presentation or update batching.

### Picked Hamper List presentation
- A Hamper without a Customer association is displayed directly as an individual Hamper entry.
- A Customer-associated Context is displayed as a compact Customer/pick group showing Customer name, phone number, Pick date and number of Hampers.
- Opening that group reveals its Hampers. Opening one Hamper reveals its Product Lines and detailed controls.
- The interaction hierarchy is overview → Customer/pick group → Hamper → Product Line. Technical aggregate complexity must remain behind a clear employee-facing experience.
- If one Customer has multiple independent Contexts/requests, keep them distinguishable; do not merge them solely because Customer identity matches.

### Customer removal versus deletion
- **Gỡ Customer:** remove the Customer association from the selected Context/group and preserve every Hamper, Product Line and quantity. Those Hampers become anonymous direct entries.
- **Xóa Customer:** delete the Customer and all Hamper data belonging to that Customer. Require an explicit confirmation that states the cascading scope. Do not reinterpret this as detachment.
- **Delete Hamper:** delete only the selected Hamper and its Product Lines; unrelated Hampers and Customer data remain.
- **Delete Product Line:** a micro-edit staged locally and included in the next explicit Save.
- UI may expose separate buttons, menus and confirmation surfaces. Gỡ and Xóa must be distinct actions with distinct consequences.

### Commit batching and synchronization
- Product-level and within-Hamper edits are local until one explicit Save commits the final intended aggregate once.
- Confirmed top-level operations (Customer detach, Customer cascade delete, Hamper delete) execute immediately after their own confirmation.
- Emit one minimal final-state invalidation only after the authoritative operation succeeds. Do not emit per-interaction events.
- Receiving devices reconcile against authoritative latest state, coalesce missed events into one final-state catch-up and update only the affected scope when that can be proven safe.
- Do not continuously poll. Reconcile once before showing Picked List on open/foreground/reconnect; online data must be current before display. Offline cache is explicitly unverified.
- A device editing the affected Context must reconcile its local changes against the latest state: preserve non-conflicting edits, recalculate dependent values and require employee resolution for conflicts. If the target was deleted, block stale Commit and never recreate it.

### Customer and budget timing
- Customer is selected or entered at final Review, not before product composition. Skipping Customer is valid.
- Customer records are created/matched from employee-entered consultation information within the Hamper workflow; no external Customer master is assumed.
- The common reference budget belongs to the Context/request. A Hamper configuration may override it; configurations without an override inherit the Context value. This remains a reference, not an automatic hard cap.


## 2026-12-26 — Runtime alignment note

The owner-confirmed model is one Hamper tự chọn workflow and one Context aggregate with an optional Customer association. Landing contains Ready-made (deferred) and Hamper tự chọn (current); Picked List is committed output. The active runtime is not yet the complete model: it still persists one flat Basket/Working Session. The multi-Gift-Set review projection and snapshot-bound stock assessment exist as domain models; R1 connects stock assessment to local Review with ephemeral acknowledgement. Multi-Gift-Set editing/persistence, Customer routing, authoritative Save and Picked List remain later slices.


## R4 technical boundary — local computation, shared committed aggregate (2026-12-30)

The business workflow remains unchanged: employee composition is local, Customer is resolved at Review, and only explicit Save creates or changes committed shared data. The technical allocation is defined in [HMP-R4-FREE-FIRST-ARCHITECTURE.md](./HMP-R4-FREE-FIRST-ARCHITECTURE.md).

- Customer association is optional on Context; anonymous Context remains valid.
- Customer matching uses the owner-confirmed phone-primary rule, but normalization, shared-number/duplicate handling and mandatory fields remain explicit R5 schema gates.
- Budget belongs to Context and may be overridden per Gift Set; it is not a permanent Customer field.
- Server storage is limited to Customer identity, committed Context aggregate and the minimal revision/idempotency/audit metadata required for cross-device correctness.
- No extra Customer fields or paid service dependency may be inferred.

## R4B binding correction — Customer association, retention and Picked List projection (2026-12-30)

This section supersedes earlier uses of “anonymous Customer”, “anonymous/display-style Context” and any wording that treats no-Customer picks as an anonymized Customer case.

- Customer is an optional association on the single Context aggregate. A no-Customer pick is a normal Hamper Context with a null Customer association; it is not a Customer profile, an anonymized profile or a separate workflow. Never create a synthetic/default Customer.
- Customer data is retained until an employee explicitly invokes the authorized Customer delete operation. No automatic TTL, expiry or anonymization is permitted. Customer deletion requires explicit cascade-scope confirmation and removes the Customer plus all dependent Hamper business data atomically, with server authorization and audit.
- Both cases use one business model, lifecycle, authoritative Save and Picked List source. Picked List renders no-Customer Hampers directly. Customer-associated Contexts are grouped by Customer/pick context and expose only approved Customer fields, Pick date and Hamper count; expansion reveals Hampers and Product Lines. This is a presentation projection, not two workflows or data models.
- Phone remains the primary matching key when Customer identity is supplied, but is not thereby mandatory or unique. Phone normalization, shared-number handling and duplicate/collision resolution remain open until supported by actual intake/source evidence. No speculative auto-merge or automatic selection is allowed.
- Customer name/phone are candidate core identity fields. Their exact requiredness, optional company/MST fields, PII visibility matrix and numeric/monetary limits must be finalized before schema. Planned set count and common budget belong to Context/request scope, not permanent Customer attributes; Gift Set budget override remains per existing model.
- Backups are encrypted, restricted recovery copies. R4E must define finite backup retention and ensure restore replays/validates post-backup Customer deletions so deleted Customers cannot silently reappear. Do not claim immediate erasure from every historical backup until the backup lifecycle proves it.
