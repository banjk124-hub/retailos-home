# HMP-VS-01A — Display Hamper Business & Experience Discovery

**Status:** CLOSED — owner accepted after PR #382 merge. The business and experience requirements below remain canonical for VS-01 implementation.  
**Capability:** Hamper tự chọn (current unified workflow; existing Display workspace is the runtime foundation).  
**Authority:** This document records owner-confirmed VS-01A requirements and separates them from design decisions still open for exploration. For cross-capability and platform boundaries, [Owner Decisions & Next Plan](../OWNER_DECISIONS_AND_NEXT_PLAN.md) remains authoritative.  
**Scope:** Business journey, employee tasks, product discovery, composition, price/stock interpretation, working continuity, commit intent and ED/PCR-01 implications.  
**Non-scope:** separate Customer workflow, unapproved Customer PII fields/persistence, Ready-made kits, runtime UI implementation, Supabase schema/RPC/RLS/Realtime implementation, stock reservation/decrement, POS bundle behavior. Optional Customer identification within the unified Review journey is in scope.

## 1. Purpose and business outcome

Display Hamper is a physical hamper assembled from individual loose products for in-store display and sale. It is not a demo/mock composition.

The employee's job is to discover suitable products using the information available to them, inspect enough detail to make a safe selection, compose the hamper efficiently, understand its applied total price, resolve stock/collection conditions, and explicitly commit the finished hamper.

The workflow must support ordinary merchandise and packaging/accessory items in one flat product list. Packaging and accessories are ordinary products present in the same `ton-gia` source; employees find and add them manually. There is no separate product hierarchy/category or labor/packaging charge in the current business model.

## 2. Actor, job and outcome

**Primary actor:** Store employee preparing a physical display hamper.

**Core job:** “When preparing a display hamper, help me find the right products from whatever information I have, understand the actual item/price/stock conditions, assemble and review the composition quickly, and commit only when I explicitly confirm that the hamper is ready.”

**Successful outcome:**
- The composition contains the intended products and quantities.
- Every selected line has a valid applied unit price or is visibly unresolved and cannot be silently priced.
- The employee understands the current stock/collection state of selected products.
- The total is calculated from applied unit prices and quantities.
- The employee explicitly confirms completion.
- A successful authoritative commit creates/updates the committed Display Hamper and marks the selected products as collected under the business rule in §8.

## 3. Entry and continuity

1. Employee enters Seasonal Hamper Kit.
2. Employee chooses **Hamper tự chọn / Hamper trưng bày (Display)**.
3. The transition must preserve the ED continuity established by the Seasonal Hamper Kit workspace on Desktop and Mobile.
4. Continuity means coherent visual language, spatial/contextual connection and a comprehensible transition—not identical internal motion recipes. Display has different content and interaction physics; each View/element receives motion appropriate to its role.
5. If the employee explicitly resumes a saved work session or opens a committed Hamper for editing, return to that specific Hamper and its correct capability context. This does not mean automatically resuming unfinished work on every normal entry. Normal entry starts a new session unless the employee explicitly chooses a saved session.
6. Exit with meaningful unfinished changes requires a confirmation decision before retaining/saving the local Working State. Never silently discard meaningful work or silently resume it on every entry.

## 4. Product discovery and selection

### 4.1 Manual search

- Search is not restricted to one field. The employee may search using any available product information they know (for example product name, barcode, Goldcode or other source-derived recognition details).
- Results should rank the most relevant approximate matches, not merely exact matches against one field.
- Search-result content is contextual: fields should help identify and distinguish candidates for the current query. Do not expose every source field indiscriminately.
- Results enter smoothly; query changes update the result region without flashing/jumping. Clearing the query smoothly retracts results.
- Search interaction must preserve useful query, scroll and focus continuity when the employee opens a product detail and returns, unless the employee intentionally resets them.

### 4.2 Scanner

- The normal scan path is barcode-first and should resolve directly to the matching product detail, not insert an unnecessary intermediate result list.
- Use the existing scanner engine. Do not build a second scanning/decoding engine.
- The scanner's geometry, framing, visual language and interaction art direction belong to Seasonal and must be designed for the Seasonal experience; reuse the engine, not a generic scanner presentation by default.
- Camera permission denial, camera unavailable, no decode, unknown barcode, duplicate/ambiguous mapping and offline/source-unavailable conditions require truthful, recoverable states. Exact presentation is a VS-01B/01C design task.

### 4.3 Product detail

- Product detail opens in a Bottom Sheet.
- It contains the full product information needed for an employee to decide, quantity selection and an explicit **Add to Hamper** action.
- “Full product information” means the useful source-derived information, not a raw dump of all 11 columns or all multiline `THÔNG TIN` content without hierarchy. The exact field grouping and progressive disclosure are to be specified during View design.
- `ẢNH BARCODE` is not guaranteed to be a product packshot. `BANNER` may be blank. Do not design as if every product has a reliable product image.
- Adding a product provides localized visual/motion feedback showing that the product entered the composition. It must not replay the entire page entrance or reset discovery context.

### 4.4 Selection efficiency

The employee should be able to add products and adjust quantities with minimal repeated navigation. Streamlined/synchronized interactions are welcome where they demonstrably reduce work, but no specific bulk-add gesture or workflow has been approved yet. Do not invent a multi-select/bulk-add requirement.

## 5. Composition and operational review

- The composition must provide a compact, operationally efficient mechanism that works on Desktop and Mobile.
- The selected-product list is flat; no department/category hierarchy is available or required.
- In the composition, the essential line information is **product name, applied unit price and quantity**.
- Quantity changes update the affected line subtotal and total promptly, with localized feedback; do not replay the full View.
- The basket total is a critical operational value and must remain easy to perceive while the employee composes/reviews.
- Employee completion is explicit: the Hamper is complete only when the employee confirms and commits that specific Hamper.
- The exact composition layout, compact controls, sticky/floating summary behavior, review surface and confirmation interaction remain design-exploration decisions.

## 6. Price and total calculation

### 6.1 Business calculation

Owner selected calculation model **A**:

`Hamper total = Σ (applied unit price × selected quantity)`

- No packaging labor fee or other implicit service fee.
- Packaging/accessory items are selected as ordinary products and contribute through the same formula.
- Employees do not manually edit source prices.
- No price may be fabricated when a safe applied price cannot be derived.

### 6.2 Source and interpretation

- Sole source: Seasonal Derived Cache, consuming `ton-gia`.
- Hamper owns interpretation of Seasonal `GIÁ BÁN HIỂN THỊ`; do not introduce `thay-doi-gia`, `thung-lo` or a new ETL audit as an alternate Hamper price source.
- Preserve raw source text separately from derived price and presentation state.
- If both normal/regular and program prices are ordinary, clear numeric price types (not special offers), use the program price as the applied price, strike through the regular price and show the percentage discount.
- If the program text describes a special condition or non-unit offer (e.g. buy-one-get-one, gift, combo, bundle/lô, buy-N, conditional offer), use the regular numeric price as the applied price and show the special condition as a note. Do not calculate gift value, divide combo totals into a presumed unit price or claim a discount from a non-unit offer.
- A standalone clear numeric CLEAR price may be used where its meaning is unambiguous.
- If there is no safe numeric fallback, keep the price unresolved; never substitute an unrelated numeric source field simply because it exists.
- Example fixture families include ordinary SPOT/THE1 program prices, CLEAR prices, BOGO, gift-with-purchase, combo and bundle/lô text. Preserve the exact source text for reprocessing.

### 6.3 Presentation data versus calculation

Keep distinct:
- raw source price text;
- applied/effective unit price used for calculation;
- regular/reference price, when valid;
- promotion/special-condition note;
- discount percentage and strike-through presentation, only when the normal/program comparison is valid and both values are ordinary numeric unit prices.

A new Seasonal snapshot may change any Hamper-relevant source-derived product field, not only price. If a selected product's applied price changes while the Hamper is still Working State, notify the employee clearly and animate the price region and affected subtotal/total to the new valid value. Avoid inserting text that shifts the layout. After authoritative commit, later source snapshots must not mutate that committed Hamper.

## 7. Stock and physical collection

### 7.1 Selection gate

- Source stock (`TỒN`) equal to zero means the snapshot reports out of stock. It does not prohibit adding the product to the planned Hamper composition. Selection records demand; it does not claim the item has been physically collected. Physical collection confirmation remains a separate employee decision.
- No stock reservation or stock decrement is performed by Hamper.

### 7.2 Snapshot changes while composing

A selected product may have been physically picked after selection. Therefore a later Seasonal snapshot reporting stock zero cannot automatically be interpreted as “remove it”.

When a relevant new snapshot reports stock zero for a product already in an uncommitted Working Hamper, or an employee adds a product whose current snapshot stock is zero/unknown:
1. Surface a clear request for the employee to resolve the physical collection condition (“gom hàng”).
2. If the employee confirms it was only a reference pick and has not been collected, remove it from the basket and communicate the removal through localized animation/feedback.
3. If the employee confirms it has physically been collected, preserve that explicit collection decision in the composition despite source stock now being zero. This confirmation is employee-reported physical handling, not a stock reservation.
4. If it has not been collected, retain it as planned demand/not-collected; show the stock exception for Review acknowledgement. Do not silently remove, silently mark it collected, reserve or decrement stock.

The precise wording and state presentation for this decision must be explored in VS-01B/01C. The business distinction is confirmed; the final state labels and control design are not yet locked.

### 7.3 Commit boundary and editing

- Successful commit is the employee's confirmation that the hamper has been prepared/collected. It therefore confirms the collection state for products in that committed Hamper.
- After commit and Realtime publication, subsequent Seasonal stock snapshots must not modify the committed Hamper.
- When editing a committed Hamper, do not ask again for every unchanged product: the prior commit already confirmed those products were collected.
- Only newly added or changed products in the current edit need a new collection confirmation if a relevant stock condition requires it.
- Unchanged committed lines retain their prior confirmed collection state.
- A new successful edit commit creates a new revision and confirms the changed composition; the previous committed revision remains visible in Picked List until the new revision is authoritatively committed.

## 8. Working State, editing and completion

- Working State is local transient employee intent, not a Draft business entity.
- Normal entry starts a new session. Resumption is explicit and targets the exact saved Hamper/session.
- When leaving meaningful unfinished work, ask before retaining it. An explicit saved session can later be resumed.
- Editing a committed Hamper routes to Display, loads the authoritative latest revision and creates local Working State with its base revision.
- Uncommitted edits never modify the Picked List's committed projection.
- A successful commit is authoritative; only then update the local committed projection, clean up the matching Working State and emit the minimal shared invalidation according to the shared contract.
- Concurrent revision mismatch must preserve local intent and surface conflict; no automatic merge or silent overwrite.

## 9. Feedback, motion and interaction principles

- Every interaction should have an appropriate physical response: focus, press, type, scan, add, quantity change, remove, drag/swipe/hold where those gestures are actually selected, navigation, entry and exit.
- Motion must be causally connected to the action/state, not decorative noise.
- Each View and each element may have its own motion choreography: reveal a name, update a price, show stock, morph a control or move a product into the basket according to the meaning of that element.
- Use the established Seasonal/Hamper experience language for continuity, but do not copy VS-00's internal motion recipe mechanically.
- Avoid text feedback that changes layout. Prefer a state transition, overlay or motion of the existing component/icon/text region.
- All motion must be interruptible and respect Reduced Motion. No essential information or operation may depend on animation.
- Motion must not block scanning, camera use, typing, scrolling or navigation.
- Desktop and Mobile share the same business outcome but may use different layout, control density, gesture ownership and motion.
- Tablet and physical-device behavior must be evaluated separately; Chromium simulation is not physical-device evidence.

## 10. Source fields and information hierarchy

Seasonal source dataset: `ton-gia`, 11 columns:

`NGUỒN, GOLDCODE, TÊN SẢN PHẨM, BARCODE, TỒN, GIÁ BÁN, NGÀY CẬP NHẬT, THÔNG TIN, ẢNH BARCODE, BANNER, GIÁ BÁN HIỂN THỊ`

Presentation rules:
- Search results: show the recognition fields most relevant to the current query and distinguish similar products.
- Bottom Sheet: disclose the complete useful product context needed for a selection decision, with hierarchy rather than an unstructured raw dump.
- Composition: show product name, applied price and quantity; show special price/stock state where it materially affects the employee's decision.
- Do not assume `ẢNH BARCODE` is a packshot or `BANNER` is populated.
- The exact interpretation and presentation of multiline `THÔNG TIN` must be specified from source examples during View design; do not invent field semantics.

## 11. ED journey — current discovery model

| Step | Employee intent | Required system behavior | Key risk to solve |
|---|---|---|---|
| Enter Display | Start preparing a physical display hamper | Preserve Seasonal workspace context and transition into Display | Context break or duplicated navigation |
| Discover product | Find a product from partial/varied information | Multi-field approximate relevance search with smooth result updates | Missing relevant candidates; noisy results |
| Scan barcode | Identify a physical product quickly | Resolve directly to product detail using existing scanner engine | Unnecessary intermediate list; camera/error dead ends |
| Inspect product | Decide whether this is the right item | Hierarchical full detail in Bottom Sheet, quantity and Add action | Incomplete/overwhelming information |
| Add product | Include item in hamper | Localized “product enters basket” feedback; preserve discovery context | Unclear whether add succeeded |
| Compose | Review products and quantities | Compact responsive composition and always-understandable total | Excessive navigation; hidden total |
| Reconcile source | Understand changed price/stock | Update changed source-derived projection without overwriting Working State; surface meaningful changes | Silent price drift or incorrect stock removal |
| Resolve collection | Confirm physical pick versus reference-only pick | Ask only when required by stock change; remove reference-only line with feedback or preserve collected line | False collection assumption |
| Review and commit | Confirm the actual prepared hamper | Explicit confirmation; authoritative commit; commit marks products collected | False success, duplicate commit, accidental completion |
| Resume/edit | Continue a specific saved or committed Hamper | Return to exact context; edit by capability and base revision | Wrong session, duplicate confirmation, stale revision |

## 12. Experience opportunities

1. **Search-anything discovery:** one search surface that accepts the information the employee actually has, ranks approximate matches and exposes contextual recognition details.
2. **Direct scan-to-detail:** barcode scanning resolves straight to a useful product detail surface.
3. **Progressive product disclosure:** search result → decision-ready Bottom Sheet → compact composition line; each layer shows the right information density.
4. **Spatial add feedback:** make the product's transition into the basket legible without a disruptive toast or page reset.
5. **Persistent operational total:** keep the applied total easy to see while preserving room for product selection and quantity work.
6. **Price-change continuity:** animate only affected price/subtotal/total regions and visually associate the change with the product.
7. **Physical collection resolution:** distinguish reference selection from actual collection without treating stock snapshot as a reservation ledger.
8. **Revision-safe return:** resume the exact selected work context while keeping committed Picked List data stable until a new authoritative commit.

## 13. Problem statements

- Employees may know only one fragment of a product's identity; a single-field exact search forces repeated attempts and slows discovery.
- A scan is a high-intent identification action; routing through an unnecessary result list adds friction.
- Product information is distributed across source fields and multiline text; an unstructured dump makes decision-making slower, while oversimplification risks selecting the wrong product.
- Adding and composing many items can create repeated navigation and hide the total; the workflow needs a compact, responsive operational composition model.
- Promotion text may describe a non-unit offer; naïve numeric parsing can produce false applied prices or false discounts.
- Stock snapshots describe source availability, not whether a staff member physically collected a previously selected item; the workflow must ask only at the relevant decision point.
- Source updates can change selected product details while a Working Hamper is open; silent updates or layout-shifting alerts undermine confidence.
- Reopening committed work must not invalidate prior collection confirmations or replace the committed Picked List before a new revision commits.

## 14. PCR-01 data and state contract implications

### 14.1 Source and projection

`Shared Cache → Seasonal consumer → Seasonal Derived Cache → Display-owned derived projection`

- Seasonal remains the source normalization owner.
- Display consumes the existing Seasonal Derived Cache; no direct raw ETL access and no alternate price dataset.
- Display owns applied-price interpretation, selected field projection and its feature cache/processor.
- On a new Seasonal snapshot, reconcile every Display-relevant source-derived field, not only price.
- Incrementally process changed rows using stable source identity and provenance; avoid redundant writes and full-catalog live rendering.
- Target one architecture for current ~7,000 rows and future ~30,000 rows.
- Preserve last-known-good projection on processing failure. A failed/partial source update must not replace valid data or overwrite Working State.

### 14.2 Working State and source updates

- Feature projection refresh and employee Working State are separate ownership domains.
- A source refresh must not silently rewrite employee-entered quantity, selected composition, collection confirmation or edit intent.
- Reconcile source-derived fields into the feature projection, then identify affected selected lines and surface only business-relevant differences.
- Price changes in Working State update effective price and total with explicit feedback.
- Stock-zero changes invoke the collection-resolution rule in §7 and refresh Review availability; they do not prohibit selecting the product as planned demand.
- After commit, source refreshes do not mutate committed composition/prices/collection confirmations.

### 14.3 Commit and shared lifecycle

The cross-capability shared contract remains governed by Owner Decisions & Next Plan:
- one authoritative committed Hamper store for the single employee-led Hamper workflow;
- one shared Realtime invalidation mechanism;
- minimal event metadata, no record payload/PII;
- authoritative reread/reconciliation by ID, capability, revision and lifecycle;
- expected base revision, no auto-merge;
- explicit Customer detach, Customer cascade delete and one-Hamper delete; no user-facing Customer detach/delete lifecycle;
- trusted employee identity and server-enforced operation authorization before authoritative writes; no branch/site partition or Customer PII dependency in this release.

This VS-01A record does not authorize schema/RPC/RLS/Realtime implementation.

## 15. Decisions still open for VS-01B/VS-01C

These are design/contract details not yet owner-approved; they must not be silently guessed:

1. **Search result anatomy and ranking:** exact fields, scoring/tie-break behavior, result count, grouping and keyboard/touch navigation.
2. **Search lifecycle:** debounce/threshold, no-result, ambiguous/near-duplicate results, query preservation and focus restoration details.
3. **Scanner detail states:** exact treatment for unknown barcode, duplicate mappings, camera denial, offline and repeated scans.
4. **Bottom Sheet anatomy:** which `THÔNG TIN` content is prioritized, how multiline details are grouped, whether/how image fallbacks appear.
5. **Quantity semantics:** default quantity, increment/decrement behavior, minimum/maximum, fractional versus integer quantity if source/business supports it, duplicate add behavior and remove semantics.
6. **Composition architecture:** compact layout, Desktop/Mobile control placement, total visibility, scroll/sticky/floating summary and review/confirmation surface.
7. **Stock resolution state vocabulary and UI:** business rule is confirmed, but exact state labels, prompts, persistence representation and interaction choreography need a proposal.
8. **Snapshot race behavior:** how to present multiple rapid source changes, source row disappearance/identity change, unavailable/stale projection and changes while Bottom Sheet is open.
9. **Price display edge cases:** missing regular price, malformed program line, multiple ordinary price lines, rounding/display format and discount rounding. The parser must be fixture-driven and may not infer unsupported semantics.
10. **Working State retention details:** exact save prompt, retention/expiry, multiple saved sessions, account/device boundary and explicit resume affordance, consistent with the owner-confirmed no-auto-resume rule.
11. **Commit review details:** final review content, pending/unknown outcome feedback, retry/idempotency affordance and post-commit transition; server contract remains separately gated.
12. **Motion/accessibility specification:** per-element choreography, focus order, keyboard, touch/gesture ownership, Reduced Motion and physical device evidence.
13. **Tablet composition:** responsive behavior beyond Desktop and Mobile.
14. **Performance acceptance thresholds:** measurable search latency, projection refresh budget, interaction frame stability and 7k/30k test fixture criteria.

## 16. VS-01A completion checklist

| Deliverable | State |
|---|---|
| Display business purpose and physical operational outcome | Owner-confirmed |
| Primary actor and core job | Consolidated from owner requirements |
| Entry/continuity and explicit resume boundary | Owner-confirmed |
| Manual search and scanner intent | Owner-confirmed |
| Product detail and add interaction | Owner-confirmed |
| Composition essentials and total formula | Owner-confirmed |
| Applied price/promotion interpretation | Owner-confirmed; detailed parser fixtures/edge cases remain for VS-01E |
| Stock-zero and physical collection distinction | Owner-confirmed |
| Commit-as-collection confirmation | Owner-confirmed |
| Edit confirmation only for new/changed products | Owner-confirmed |
| Snapshot price/stock behavior before versus after commit | Owner-confirmed |
| ED journey, opportunities and problem statements | Consolidated in this document |
| Detailed per-View architecture and motion choreography | Not VS-01A; VS-01B/01C |
| Interactive prototype | Not started; VS-01D |
| Detailed PCR-01 field/state/test contracts | Partially specified; complete in VS-01E |
| Owner acceptance of consolidated VS-01A record | Accepted; VS-01A closed |

## 17. Exit gate and next step

This was the pre-closure gate and is superseded by §18. VS-01A is closed following owner acceptance after PR #382 merge.

After acceptance, proceed to **VS-01B — Design Exploration**:
- explore genuinely different product-discovery, scan-to-detail, composition and review directions;
- challenge the layout and interaction assumptions without changing confirmed business rules;
- compare trade-offs for Desktop and Mobile;
- do not code runtime or lock a visual direction during exploration;
- then proceed to VS-01C only after a direction is selected.

VS-01B should begin with the first concrete journey slice—product discovery and selection—not by designing every screen or generic component at once.


## 18. Owner closure confirmation — VS-01A

**Disposition: CLOSED for the Display business and experience discovery scope.** The owner subsequently confirmed closure after PR #382 was merged. This owner confirmation supersedes the earlier PR #382 body and the pending-acceptance wording in §§16–17, which described the pre-closure review state.

Closure means:
- The Display business purpose, employee journey, product discovery/scan/detail/add/composition requirements, price and promotion interpretation, stock/physical collection rules, commit-as-collection, edit revision boundary and ED/PCR-01 principles are accepted as the governing requirements.
- Remaining detailed View architecture, interaction choreography, responsive composition, prototype, parser fixtures, state/test contracts and implementation are downstream VS-01B/01C/01D/01E work—not reasons to keep VS-01A open.
- No runtime implementation or database/Supabase write authorization is implied.

**Next:** VS-01B Design Exploration, using the implementation-audited entry seam in §17: the existing Display capability Spotlight inside the already-implemented Hamper Kit opens the Display workflow workspace. Preserve the existing Seasonal → Hamper Kit transition and Hamper Kit landing UI.


## 19. Downstream implementation authorization and status

The owner subsequently authorized the existing Display Spotlight → Display workspace runtime slice on 2026-12-18. This authorization is recorded in [Owner Decisions & Next Plan §16](../OWNER_DECISIONS_AND_NEXT_PLAN.md) and is implemented through PR #385.

This does not reopen VS-01A or change its accepted business rules. VS-01A remains the requirements authority; VS-01B owns the experience exploration and entry/interior design decisions; implementation and technical validation are tracked as downstream VS-01 work. The original non-scope statement about runtime implementation describes the discovery phase and does not prohibit the later, explicitly authorized runtime slice.

Commit, authoritative Hamper persistence, server-side permission/RLS, idempotency, revision handling and Production remain gated and are not authorized by PR #385.


## 13. Owner correction — current one-store scope and quantity-aware confirmation (2026-12-25)

The current Hamper workflow is for one internal store. Customer is an optional association resolved at Review, not a separate workflow. Empty Customer information yields the ordinary anonymous/display-style Hamper presentation; an identified Customer may have multiple Hampers in the same Context. Customer field requirements and PII persistence require the data/privacy audit. No branch/site selector or branch-scoped inventory is introduced.

### 13.1 Product selection versus final Hamper-count validation

The prior zero-stock Add gate is superseded: zero/negative/unknown snapshot stock does not prohibit adding a product as planned demand. Add/selection is not physical collection. Review requires explicit acknowledgement of stock exceptions before commit; collection confirmation remains a separate employee-reported state.

At Review, after the employee chooses the number of identical Hampers, calculate the aggregate product demand across the Context. For each product, `required = per-Hamper line quantity × Hamper count`, summed across configurations sharing the same stable source product identity.

Example: B is 2 units per Hamper; employee chooses 4 Hampers; B demand is 8. If snapshot stock is 3, show shortage 5 and require explicit employee acknowledgement; the employee may still confirm the count of 4 unchanged. The committed record must retain the shortage evidence for cross-device visibility.

### 13.2 Employee resolution and state behavior

- Recalculate on Hamper count, line quantity, composition and relevant stock snapshot changes.
- Show per-Hamper quantity, Hamper count, total required, available snapshot quantity and shortage together.
- Let the employee reduce Hamper count, adjust permitted line quantities, replace/remove the product or refresh the source; alternatively, explicitly acknowledge the shortage and continue with the selected demand for later replenishment handling. Never silently change the count/composition.
- Unknown, malformed or stale stock is an availability exception requiring explicit acknowledgement; it must never be treated as available. Ambiguous product identity and invalid composition remain blockers.
- Keep the Review view, scroll/focus and Working State intact while values update; use localized motion/feedback rather than a full-page transition.
- A stock pass is snapshot feasibility only. It does not reserve/decrement inventory or guarantee live stock.
- Existing committed lines with confirmed collection are not re-collected merely due to a later zero-stock snapshot; edit-mode checks follow the unchanged-versus-new/changed line contract. Collection confirmation is distinct from adding planned demand.

The detailed calculation and cross-configuration aggregation contract is in PCR-01 §13 and the employee-facing Review contract in HAMPER_COMPOSITION_REVIEW_CONTRACT.md §13.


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


## Owner supersession — stock exception, Pick and physical collection (2026-12-26)

This later owner decision supersedes the older physical-collection flow in §§7–8 and the table in §11 wherever they treat stock shortage as a reason to remove planned demand or treat Pick/Commit as proof that every product was physically collected.

- Zero or positive-but-insufficient stock remains planned demand and is surfaced as a Review exception. The employee must acknowledge the exact assessment.
- If the employee intends to Pick an affected product code, they must record the order-follow-up status before or as part of initiating Pick. Pick may proceed immediately without waiting for outside manager handling, supplier action or replenishment.
- Pick status and a committed Picked Hamper record are operational workflow facts, not proof of physical collection, fulfilment, inventory movement or reservation.
- Any actual physical collection evidence must be recorded separately and explicitly. Do not infer it from stock snapshots, acknowledgement, order-follow-up or Pick status.
- Unknown/invalid stock remains a verification state; do not invent a shortage/order quantity.

The older sections remain historical design evidence only where they do not conflict with this binding correction.
