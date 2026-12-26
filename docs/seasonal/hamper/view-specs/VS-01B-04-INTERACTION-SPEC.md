# VS-01B-04 — Adaptive Search & Quick Add Interaction Specification

**Status:** IMPLEMENTED ON DEV — PR #419 OPEN / DRAFT. Automated Chromium validation passed; owner/device acceptance remains open.  
**Parent exploration:** [VS-01B-04 Adaptive Search Exploration](./VS-01B-04-ADAPTIVE-SEARCH-EXPLORATION.md).  
**Baseline:** `9850df054efc778e8686f0e92276af0f1d533aa6`.  
**Implementation boundary:** the design direction in this specification has been implemented on DEV by PR #419. The original prototype/architecture gates below are retained as historical design controls; they are superseded for implementation authorization by the merged review decision represented by PR #419. They do not imply owner/device acceptance.

## 1. Product decision

Adopt **Adaptive Product Grid** as the Search direction.

- Desktop: multi-column content-driven product grid, recalculated from the actual catalog canvas width.
- Mobile: touch-first product cards; one column in portrait, with a second column only in a wide landscape state where measured card width and control targets remain sufficient.
- Product cards are not whole-card buttons. Detail and Quick Add are separate controls.
- Search Quick Add calls the same Workspace-owned product-add command as Detail Add. It does not create a parallel cart, local card quantity state or alternate persistence path.
- Basket remains the canonical display of Working Lines; the Search card mirrors that same state.

This is a proposal for owner review. No new Search mode, Catalog/Composition tab, category tree, separate basket or committed Hamper entity is introduced.

## 2. Page / View / Overlay map

| Level | Surface | Responsibility |
|---|---|---|
| Page | Existing Seasonal Tết Page | Remains unchanged |
| View | Existing Hamper Kit | Remains unchanged |
| View | Existing Display workspace | Search, scanner entry and Basket composition |
| Region | Search toolbar | Query input and scanner action |
| Region | Search result grid | Product recognition and Quick Add |
| Overlay | Existing Product Detail Bottom Sheet | Full inspection, quantity selection and Add |
| Region / portal | Existing Basket | Canonical Working State summary and quantity/removal |
| Overlay | Existing Sessions / Review / Exit / Scanner | Existing owners and lifecycle unchanged |

The Search redesign does not change the Seasonal → Hamper Kit → Display entry or reverse exit. Detail remains an overlay over the existing Search context.

## 3. Product card anatomy

### 3.1 Shared information semantics

The same source-derived facts are available on both platforms, but their visual order and grouping may differ.

1. **Identity header**
   - Product name, wrapping naturally.
   - Goldcode and barcode as low-emphasis identifiers.
   - Source/identity ambiguity only when it helps resolve a candidate.
2. **Commercial group**
   - Effective price is the anchor and strongest value.
   - Program marker stays attached to the effective price.
   - Ordinary discount: reference price and percentage remain one comparison group.
   - Special conditional promotion: complete original condition text, clearly secondary; never transformed into a fabricated discount.
3. **Availability group**
   - Positive: “Còn hàng” and actual quantity.
   - Zero: “Hết hàng”.
   - Unknown: “Tồn chưa rõ”; no invented quantity.
4. **Action region**
   - Separate Detail affordance.
   - Quick Add or the current in-Basket quantity control.

The card may grow vertically when any content wraps. No required information is ellipsized or clipped. A long condition is allowed to make its card taller.

### 3.2 Desktop card

- Product name leads at the top; identifiers follow.
- Price/program/discount/condition occupy a content-sized commercial block.
- Availability is visually distinct from the price comparison.
- Action region is aligned consistently within the card, but card height remains content-driven.
- Desktop grid items use `align-self:start` so a long conditional promotion does not force unrelated cards to stretch vertically.
- Cards use a restrained parent surface; no nested card for each commercial fact.
- No hover transform that changes the card's hit-target geometry.

### 3.3 Mobile card

**Portrait (320–430 CSS px):**
- Single-column cards.
- Identity first; price/program second; availability and action last.
- Price and program stay visually connected but may wrap to a second line.
- Quick Add controls remain comfortable to tap and spaced from Detail.
- Card is not reduced to a tiny desktop dashboard.

**Wide landscape (candidate at >=720 CSS px):**
- A two-column grid may be used only if actual content width leaves each card at least 300 CSS px and Quick Add/Detail targets remain comfortable.
- Otherwise remain one column.
- This threshold is a prototype hypothesis, not an unconditional breakpoint. The keyboard-open and short-height states must be tested before adopting it.

### 3.4 Desktop grid sizing hypothesis

Use a measured minimum card width rather than a fixed number of columns. Initial prototype range:
- minimum card width: 300–340 CSS px;
- grid gap: 12–16 CSS px;
- Desktop: `repeat(auto-fit, minmax(min(100%, 320px), 1fr))` or equivalent;
- if Basket is present, grid uses only the remaining catalog width and automatically reduces its column count.

Final values must be tuned from screenshots/measurements at 1440×900, 1280×720, 1024×768 and 724px. Do not encode the example formula as an unmeasured production contract.

## 4. Detail entry and semantic interaction

A card is a non-interactive `article` or group. It must not be a `button` containing nested interactive controls.

- Product title or a clearly visible “Chi tiết” control opens the existing Product Detail.
- Quick Add and quantity controls are independent buttons.
- Pointer hover is only visual feedback and never changes layout geometry.
- Keyboard focus moves through actual controls in DOM reading order.
- No persistent selected state is shown unless a real business selection state exists. “In Basket” is represented by the quantity control and a restrained card state, not a focus border.
- Returning from Detail restores the exact query and result scroll anchor, then restores focus to the current result card by stable rowId. If the source refresh removed that row, focus returns to the persistent Search field.

## 5. Quick Add state machine

### 5.1 State definitions

| State | Condition | Search card action |
|---|---|---|
| `eligible-empty` | Exact Seasonal source row resolves; identity is unambiguous; product is not in Working Lines | Show “Thêm”, regardless of stock quantity |
| `adding` | Shared Workspace command is in progress | Prevent duplicate activation; show local pending feedback without layout shift |
| `in-basket` | Matching rowId exists in Working Lines | Show minus / quantity / plus |
| `out-of-stock-planned-demand` | Exact source row resolves; stock is zero or negative | Show “Hết hàng” and keep Add available |
| `unknown-stock-planned-demand` | Exact source row resolves; stock is null/unusable | Show “Tồn chưa rõ” and keep Add available |
| `ambiguous` | Identity is ambiguous | Detail may be opened for verification; no Quick Add |
| `source-unknown` | Source row is missing or cannot be resolved | No Add; preserve truthful state |
| `existing-line-needs-resolution` | Existing Working Line was affected by source stock/identity change | Show the existing Basket resolution state; do not silently remove or rewrite quantity |

### 5.2 Transitions

**Add one unit**
1. Employee activates “Thêm”.
2. Search calls the Workspace-owned add command with the current `rowId` and quantity `1`.
3. Workspace resolves the latest `DisplayProduct` from `productById` at action time, not from a stale card closure.
4. Workspace applies the existing guards: the exact source row resolves and identity is not ambiguous. Stock is captured as provenance, not used as an Add gate.
5. Workspace creates the local Working Session identity only if this is the first successful Add.
6. Workspace inserts or increments the canonical `DisplayWorkingLine` and preserves the existing source-derived fields.
7. Existing persistence/checkpoint path handles the changed Working State.
8. Search card transitions locally from “Thêm” to the current quantity control. Search query, scroll and focus remain stable.

**Increase/decrease**
- Search reads the quantity from `lines`; it does not own a local quantity state.
- Plus and minus call the same Workspace `changeQuantity(rowId, delta)` operation used by Basket.
- Existing semantics remain: quantity is clamped to a minimum of one; explicit remove remains separate.
- Search does not introduce a new stock ceiling or stock reservation rule.
- Existing source reconciliation behavior remains authoritative.

**Open Detail**
- Detail remains available from the product identity/detail affordance regardless of whether the line is already in Basket, subject to current source/identity handling.
- Opening Detail does not reset Search or the current Basket.
- Detail Add continues to use the same Workspace add command, with its selected quantity.
- Detail's own close choreography remains unchanged.

### 5.3 Concurrency and failure

- The add command must be safe against repeated clicks, React state batching and asynchronous persistence.
- Prevent double-add from a single repeated pointer/keyboard activation while the same command is pending; do not block independent quantity changes after acceptance.
- The card must not show “added” until the Workspace accepts the state transition.
- Persistence failure must use the existing Working State error/recovery path; do not invent a second toast or card-owned error state that diverges from the canonical session.
- If the command rejects because the exact source row is missing/unresolvable or identity is ambiguous, keep the card truthful and do not increment the line. A stock change to zero, negative or unknown is not a rejection reason.
- A visual animation must never delay or be the authority for the business state update.

## 6. Focus, hover, press and selected state

| State | Desktop | Mobile |
|---|---|---|
| Rest | Quiet parent surface; no halo | Quiet parent surface |
| Hover | Subtle background/edge/elevation; no translate/scale | Not used as a state |
| Focus-visible | Clear 2px-equivalent accent ring around the focused control, not an arbitrary red outline around the full card | Visible when external keyboard/assistive navigation is used |
| Pressed | Immediate small sink on the activated control only | Immediate bounded tactile visual response on the activated control |
| In Basket | Soft surface tint + quantity stepper | Same semantic state, touch-sized stepper |
| Disabled | Legible unavailable state; no hover/press | Same; no misleading active affordance |

- Keep a visible keyboard focus indicator; do not remove focus styling globally.
- Scope the Search redesign to its own Detail/Quick Add controls.
- Do not use a 3px red perimeter as generic hover, selected or active treatment.
- When Quick Add replaces its focused Add button with the quantity stepper, transfer focus to the increment control as the direct continuation of the same action; do not move focus merely because the grid reflows or unrelated results update.
- If a focused card/control disappears because the query or source changes, move focus to a meaningful surviving control and announce the changed result state once.
- DOM order must preserve row-major visual reading order in the grid.

## 7. Scroll and viewport ownership

### Desktop
- Search result region owns its intended result scrolling within the catalog canvas.
- The overall Display workspace must not create a competing nested scroll region for the same catalog content.
- Grid cards grow to fit their content; only the result region scrolls.
- The Basket rail retains its existing independent scroll and anchored summary.

### Mobile
- Existing continuous workspace scroll remains the default Search scroll owner.
- Do not add a nested result scroller or a viewport-height spacer to compensate for the Dock.
- The current Mobile Dock reservation remains owned by its existing measurement contract.
- Keyboard-open, short-height and landscape states must keep the search field, first useful result and Quick Add reachable.
- Detail retains its existing Bottom Sheet and Basket geometry/scroll contracts.

The current `max-height: calc(100dvh - 335px)` on the result list is not automatically preserved. It must be replaced or retained only after runtime measurements establish one unambiguous scroll owner for each platform.

## 8. Motion choreography

### Search grid
- Initial result appearance: bounded opacity + small y-settle at the result-region level or a restrained per-card reveal; avoid staggered movement that makes hit targets unstable.
- Query update: retain stable cards by `rowId`; only changed/entering/exiting items animate.
- Reordering: preserve the visual anchor and avoid large FLIP movement across multiple columns if it creates motion noise.
- Hover: no geometry-changing transform.
- Press: only the activated control receives a short sink/return response.

### Quick Add
- Add acknowledgement: plus icon morphs to a check/quantity affordance or the quantity stepper reveals locally.
- Quantity change: animate the numeral or control state, not the entire card or grid.
- Basket update: existing Basket line/total feedback remains the shared downstream acknowledgement.
- Search result geometry should remain stable enough that adjacent cards do not jump when quantity changes.

### Source data change (PCR-01)
- Price/stock/promotion text updates only after valid source/Feature output commit.
- Animate only affected facts with a subtle crossfade/value transition.
- Do not replay card entry, reorder unaffected cards or show technical refresh progress.
- Preserve Working quantity and employee intent; changed source stock follows existing collection-resolution rules.

### Lifecycle
- One writer per animated element/property.
- All effects are interruptible, cancellable and settle to the current semantic state.
- Reduced Motion disables translation, scale, stagger and number travel; use immediate state replacement or subtle opacity only.
- No animation blocks Add, quantity adjustment, Detail open or Search input.

## 9. Accessibility and localization

- Product cards use semantic grouping; no nested buttons or duplicated focus stops.
- Action labels include the product name and action.
- Quantity control exposes current value and minimum semantics.
- Keyboard Tab order follows the visible row-major grid order.
- Search result count/state is announced without reading every card after each keystroke.
- Focus remains visible and is not obscured by Basket, Detail or scroll clipping.
- Mobile controls target approximately 44×44 pt where feasible; Desktop controls may be smaller but remain comfortably operable.
- Vietnamese product names, identifiers, price strings and promotion conditions wrap naturally.
- Numerals use tabular formatting where helpful; currency and quantity units remain explicit.

## 10. Required source-derived and adversarial runtime fixtures

Runtime acceptance must cover realistic and adversarial records. Existing fixture/prototype coverage alone does not prove all runtime eligibility rules:

1. Short product name, one identifier, single price, positive stock.
2. Long Vietnamese name with wrapping.
3. Multiple program markers attached to price.
4. Ordinary discount with regular price and percentage.
5. Special conditional promotion with a multi-line condition.
6. Large stock quantity.
7. Zero stock.
8. Unknown stock.
9. Ambiguous identity.
10. Unresolved price.
11. Existing Working Line with quantity > 1.
12. Existing Working Line whose source stock changes to zero.
13. Product removed from current source while a retained Working Line remains.

Any simulated fixture operation is not proof of IndexedDB or PCR-01 runtime integration. Runtime browser tests must verify persisted Working State read-back.

## 11. Responsive and interaction acceptance matrix

| ID | Platform / viewport | Required evidence |
|---|---|---|
| SG-01 | Desktop 1440×900 | Adaptive columns, readable card hierarchy, no empty stretched card height |
| SG-02 | Desktop 1280×720 | Grid with and without Basket rail |
| SG-03 | Desktop 1024×768 | Column count changes from actual catalog width |
| SG-04 | Desktop 724px | Single-column fallback where needed; no compressed commercial facts |
| SG-05 | Mobile 390×844 | Single-column card and touch-sized controls |
| SG-06 | Mobile 360×800 | Long price/program group wraps cleanly |
| SG-07 | Mobile 320×568 | No horizontal scroll; all essential content/actions reachable |
| SG-08 | Mobile 844×390 | Wide-landscape column hypothesis and scroll ownership |
| SG-09 | Mobile keyboard open | Search input and first result remain useful; no hidden Quick Add |
| SG-10 | All | Long special condition fully readable |
| SG-11 | All | In-stock / zero / unknown / ambiguous / unresolved price states |
| SG-12 | All | Add once → quantity stepper; +/- updates shared visible state |
| SG-13 | All | Focus order, focus-visible, pointer hover and touch press are distinct |
| SG-14 | All | Reduced Motion equivalent |
| SG-15 | All | Detail open/close preserves query, scroll and focus |
| SG-16 | All | Search and Basket state remain coherent after repeated Quick Add |
| SG-17 | All | Source refresh simulation preserves Working quantity and local intent |

## 12. Architecture and migration decisions (implemented)

The implementation on PR #419 follows these decisions:
- Extract one Workspace-owned add command accepting `rowId` and quantity, used by both Detail and Search.
- Keep product resolution and eligibility guards inside Workspace at action time.
- Keep session creation, persistence signaling and Working Line creation in the current Workspace owner.
- Reuse `changeQuantity` and `removeLine`; do not introduce card-local quantity state.
- Change result card semantics from whole-card button to article/group with separate Detail and Quick Add controls.
- Retire legacy result layout/focus selectors only after tracing all consumers and replacing static class-based tests with semantic/runtime assertions.
- Reconcile Search scroll ownership independently for Desktop and Mobile.
- Preserve the persistent Basket portal host and Detail close coordinator.
- Preserve scanner and session lifecycles; they are not migrated by this slice.
- Add tests for shared add command, duplicate activation, persistence failure, source refresh and Working State preservation.
- Keep rollback bounded: the new Search presentation can be reverted without reverting Workspace state/persistence, Detail, Basket or scanner.

## 13. Acceptance status and remaining gates

- **Implemented direction:** Adaptive Product Grid on PR #419 (DEV, open/draft; not merged).
- **Quick Add contract:** Workspace-owned product resolution and add command; shared Working Line/Working State; Search has no parallel Basket state.
- **Automated validation:** exact-head CI #4754 succeeded on `25c0eabb232962fe8b0699172d19a5ac1ef4fe42`; Chromium geometry evidence reviewed for the documented viewport matrix.
- **Still required:** direct Desktop and Mobile source-removal focus-recovery test; explicit runtime tests for known zero stock, ambiguous identity, unknown stock semantics and stale-source action-time revalidation.
- **Owner review:** pending integrated PR review and post-merge visual inspection.
- **Tablet:** review-required; not accepted.
- **Physical iOS Safari / Android Chrome:** not tested; required before claiming device acceptance.
- **Accessibility:** keyboard/focus behavior is partially automated; screen-reader semantics and full assistive-technology acceptance remain open.
- **Business boundary:** no authoritative Hamper commit, stock reservation/decrement or POS operation is included.


### 13.1 Runtime contract notes — 2026-12-23

Historical note (superseded 2026-12-25): the earlier implementation rejected known zero/negative stock while allowing unknown stock. That stock gate is no longer the business contract. Current Add guards are exact source-row resolution, unambiguous identity, positive integer quantity and duplicate-pending protection. Stock quantity is recorded as provenance and remains a truthful availability signal; it does not determine Add eligibility.


## Runtime binding correction — stock exceptions remain selectable (2026-12-25)

**Supersedes §§4.2 and 5.1 stock-based Add eligibility, and the older runtime note in §13.1.** Those statements described the previous implementation and are no longer the business contract.

- Add eligibility is exact source-row presence plus unambiguous product identity; stock quantity is not an eligibility condition.
- Positive stock displays “Còn hàng”; zero or negative displays “Hết hàng”; null displays “Tồn chưa rõ”. All three availability states remain selectable as planned demand.
- Search Quick Add and Detail Add must expose the same rule. The Workspace revalidates the selected source row at action time and records the latest stock/source fingerprint as provenance.
- Only missing/unresolvable source or ambiguous identity blocks Add. Stock shortage/unknown is surfaced for explicit final-Review acknowledgement, not silently converted into a disabled Add action.
- Add is not a collection confirmation, reservation, inventory decrement or POS operation.


## Owner correction — Review acknowledgement and Pick follow-up (2026-12-26)

For zero stock and positive-but-insufficient stock, Review must require explicit acknowledgement of the exact stock exception. If the employee intends to Pick an affected product code, the interaction must require recording its order-follow-up status before or as part of initiating Pick. Pick may proceed immediately after those status actions; there is no wait for manager handling, supplier action or replenishment.

Show stock assessment, acknowledgement, order-follow-up and Pick progress as separate states. The same committed state must be visible to the acting employee and observers. Pick status must not be presented as proof of physical collection, inventory movement or fulfilment. Unknown/invalid stock remains a verification state; never invent a shortage/order quantity.

This correction does not authorize an external order journey, stock reservation/decrement or a provider/schema change.
