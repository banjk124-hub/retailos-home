# VS-01B-04 — Adaptive Search & Quick Add: ED Source Audit and Exploration

**Status:** IMPLEMENTED ON DEV — PR #419 OPEN / DRAFT; runtime CI and Chromium artifact review passed. Physical-device and owner acceptance remain open.  
**Baseline:** DEV `main` at merge commit `9850df054efc778e8686f0e92276af0f1d533aa6` (PR #418 merged; exact-head CI #4724 SUCCESS).  
**Owner request:** replace long, overflow-prone Search result rows with content-driven product surfaces on Desktop and Mobile; remove the inappropriate whole-card red focus treatment; add quantity adjustment directly from Search without opening Product Detail.  
**Scope:** Hamper Display Product Discovery Search, its result interactions, Search scroll/focus/motion and the existing Basket/Working State add path.  
**Protected scope:** Product source/projection, search ranking, parser/pricing/promotion classification, stock semantics, Product Detail lifecycle, Basket state/persistence/session lifecycle, scanner engine and Seasonal → Hamper Kit entry/exit.

## 1. Business task and success condition

The employee searches a flat Seasonal product catalog to identify the intended item, verify price/program/stock context and add or adjust its quantity while continuing discovery.

The redesigned Search must:
- make product identity and commercial facts legible without a fixed commercial column or a fixed card height;
- use the available Desktop canvas efficiently rather than rendering a monotonous full-width row for every result;
- use a deliberately different Mobile information hierarchy, not a compressed Desktop grid;
- preserve product identity, applied price, program/discount/conditional promotion and truthful stock state;
- support adding a valid product and adjusting an existing Working quantity in place;
- preserve query, result order/position, focus and Basket identity through interaction;
- avoid any implication of authoritative commit, stock reservation or POS decrement.

Success is not “all content fits after shrinking text”. Success is a fast recognition-and-composition surface with no clipping, horizontal overflow, hidden conditions or ambiguous state.

## 2. Source and contract audit

### 2.1 Repository baseline and existing authorities

Inspected at `9850df054efc778e8686f0e92276af0f1d533aa6`:
- `src/features/seasonal/hamper/DisplayHamperSearchPresentation.tsx`
- `src/features/seasonal/hamper/DisplayHamperPresentation.tsx`
- `src/features/seasonal/hamper/DisplayHamperWorkspace.tsx`
- `src/features/seasonal/hamper/DisplayHamperBasket.tsx`
- `src/features/seasonal/hamper/displayWorkingState.ts`
- `src/features/seasonal/hamper/display-hamper-workspace.css`
- `src/features/seasonal/hamper/display-search-desktop.css`
- `src/features/seasonal/hamper/display-search-mobile.css`
- `docs/seasonal/hamper/view-specs/VS-01B-03-SURFACE-COMPOSITION-ARCHITECTURE.md`
- `docs/seasonal/hamper/view-specs/VS-01B-02-DISPLAY-WORKSPACE.md`
- `docs/seasonal/hamper/IMPLEMENTATION_STATUS.md`
- `docs/experience-design/WORKFLOW.md`
- `docs/experience-design/knowledge/RESEARCH_PROTOCOL.md`
- `docs/experience-design/QUALITY-GATES.md`
- `docs/experience-design/features/hamper-kit/FEATURE-EXPERIENCE.md`
- `docs/ai-context/PCR_01_PROGRESSIVE_CONTENT_REVEAL.md` (canonical applicability required; detailed runtime conformance remains a separate gate).

### 2.2 Existing Search rendering

**Observed**
- Desktop and Mobile result functions exist in one module: `DisplaySearchDesktopResult` and `DisplaySearchMobileResult`.
- Both are whole-card `<button>` elements. The entire result opens Product Detail.
- Both use the same semantic content helpers: Identity, Commercial, PriceContext, ProgramMarkers and Availability.
- Desktop currently renders a horizontal editorial row with identity and commercial tracks.
- Mobile currently renders identity above a commercial footer.
- The Desktop CSS has accumulated several later rule blocks that repeatedly redefine the same grid columns, commercial widths, price comparison wrapping and card spacing. This is a maintenance and cascade risk, not a sound basis for another override.
- The Mobile CSS is separately scoped, but still shares the base result surface and shared result semantics.
- The global workspace stylesheet still contains legacy generic result grid, hover/active transforms and focus-visible rules. Some declarations are overridden by the newer Search files; this means the effective result depends on cascade order and selector specificity.
- The base workspace stylesheet contains a legacy `max-height: calc(100dvh - 335px)` result rule, but the effective platform cascade overrides it:
  - Desktop workspace root is bounded and `overflow:hidden`; the catalog is a flex column and the result collection owns `overflow-y:auto` with `max-height:none`.
  - Mobile workspace root owns continuous `overflow-y:auto`; the result collection has `max-height:none` and `overflow:visible`.
- Therefore the current effective design does **not** have two simultaneous Search scroll owners on either platform. The reported crop must be investigated within the correct owner: Desktop result viewport/flex allocation, Mobile workspace content extent and bottom Dock reservation. Do not introduce another scroll container or remove the existing owner without runtime evidence.

**Implication**
The Desktop result-row assumption is the wrong primary composition for the requested information density. The new direction should change the Search collection layout and result component anatomy, not keep the row and keep shrinking its commercial track.

### 2.3 Focus, hover and selected state

**Observed**
- The generic workspace stylesheet defines `.display-hamper__result:focus-visible` together with a broad `.display-hamper button:focus-visible` selector, using a 3px outline.
- The same generic result selector applies a reddish border change on hover and a transform on active.
- PR #418 adds a Mobile-specific hover transform override to prevent pointer hover from moving the hit target.
- The supplied screenshot shows a red perimeter around one result card. Static screenshot evidence does not establish whether this is hover, keyboard focus, pointer focus or another browser state. Do not claim the cause until runtime state and computed styles are inspected.

**Required state model**
- `focus-visible`: keyboard/assistive navigation indicator, not a red selected card.
- `hover`: Desktop pointer-only surface response; must not change layout geometry.
- `pressed`: immediate bounded response, reversible and short.
- `in-basket`: persistent semantic state shown by the quantity control, not by a focus outline.
- `disabled/unavailable`: explicit truthful state for ambiguous identity or zero stock.
- Touch must not inherit a simulated hover state; focus indication must remain accessible and visible without using a large red border around the whole card.

### 2.4 Existing add and quantity business path

**Observed**
- `DisplayHamperWorkspace.addToHamper` is currently coupled to an open `detail` object and `detailQuantity`.
- It resolves the latest product through `productById`, rejects missing/ambiguous identity and stock zero, creates the local session identity on the first accepted Add, and adds/increments a `DisplayWorkingLine`.
- New lines capture the typed price/promotion/source fingerprint and stock-at-selection fields; this is important for later reconciliation.
- `changeQuantity(rowId, delta)` is already a Workspace-owned Basket operation and clamps the quantity to a minimum of one.
- `removeLine(rowId)` is a separate explicit operation.
- `DisplayHamperBasket` receives the shared lines and quantity/remove callbacks; it does not own a second copy of Working State.
- The add operation triggers local acceptance feedback, collapses the Basket and closes Detail. Those are Detail-specific presentation consequences, not all valid for Search Quick Add.

**Implication**
Quick Add must not duplicate this logic or keep a second quantity state in the card. Extract a Workspace-owned product-add command that accepts a current product identity and quantity, then let Detail Add and Search Quick Add call the same command. The command must preserve current validation, first-line session creation, line snapshot fields, idempotent row identity and persistence signaling. Detail-specific close/animation behavior remains with Detail. Search-specific feedback remains local to the result card.

**Open source questions before implementation**
- Exact persistence effect after `setLines` and the active-session checkpoint must be traced through the relevant effects before extracting the command.
- Determine how source refresh/reconciliation interacts with a card whose quantity control is open.
- Define whether a result with ambiguous identity can expose a Detail route but must not offer Quick Add; current Add rejects ambiguous identity.
- Quantity ceiling semantics are not inferred from stock: current Basket quantity logic has a lower bound but does not reserve/decrement stock. Do not invent a stock cap.



### 2.6 Effective scroll ownership — cascade verified

The final effective CSS rules in `display-hamper-workspace.css` were inspected after the base declarations:

- Mobile root: `height/max-height:100dvh`, `overflow-x:hidden`, `overflow-y:auto`; result collection: `overflow:visible`, `max-height:none`. The Mobile dock footprint is reserved through the measured `--display-hamper-mobile-dock-height` custom property.
- Desktop root: `height/max-height:100dvh`, `overflow:hidden`; body and catalog are bounded flex/grid participants; result collection: `flex:1`, `min-height:0`, `overflow-y:auto`, `max-height:none`.

The screenshot's visible right-edge scrollbar and final-row crop therefore cannot be attributed to a generic nested-scroll bug. The next runtime probe must record the effective element bounds, client/scroll heights, last-card bounds, scrollbar owner and Dock reservation at each viewport. Preserve the current platform-specific scroll contract unless that evidence identifies a defect.

### 2.5 Data and business invariants

- Product source remains the existing Seasonal Derived Cache / Display projection. No alternate catalog, second parser or invented category hierarchy.
- Search results use the existing typed `DisplayProduct` fields and relevance-ranked results.
- Effective price is primary; regular/reference price and discount percentage appear only when the typed projection identifies a genuine discount.
- Special conditional promotion notes remain original source-derived text; do not render them as an ordinary discount or invent marketing copy.
- Positive stock shows “Còn hàng” plus source quantity; zero shows “Hết hàng”; unknown remains “Tồn chưa rõ” with no fabricated quantity.
- Zero stock blocks new Add. Ambiguous identity blocks Add. A product already in Working State still needs a truthful state if source stock later becomes zero.
- Background refresh remains silent under PCR-01. Last-known-good content remains usable; changed source facts reconcile locally and must not overwrite Working State or replay the whole Search entrance.

## 3. Keep / Tune / Extend / Replace / Retire disposition

| Item | Disposition | Evidence / rationale |
|---|---|---|
| Seasonal Derived Cache and Display typed projection | **Keep** | Existing source and price/stock identity contracts remain authoritative. |
| Search matching/ranking and flat catalog | **Keep** | This request concerns result presentation and in-place composition, not taxonomy or matching semantics. |
| Shared semantic formatting for price/program/stock | **Keep / Tune** | Preserve typed truth; tune visual grouping and content hierarchy only. |
| Desktop full-width horizontal result row | **Replace** | Does not scale well when program/discount/promotion details grow; wastes horizontal canvas and creates a long monotonous list. |
| Mobile identity-first information order | **Keep / Tune** | Correct base hierarchy; recompose as touch-first adaptive cards with clear commercial and action zones. |
| Fixed Desktop commercial track and repeated CSS overrides | **Retire after migration** | Competing declarations make width/overflow behavior fragile. Replace with one component-owned layout definition. |
| Shared generic result base layout/hover/focus cascade | **Replace selectively** | Remove result-specific legacy layout/feedback after parity and consumer audit; do not delete unrelated shared button focus behavior. |
| Whole-card click target | **Tune** | Keep a clear Detail entry affordance, but nested interactive quantity controls cannot live inside a button. Change card semantics to a non-interactive article/container with distinct Detail and Quick Add controls. |
| Workspace `addToHamper` detail-coupled implementation | **Refactor** | Extract a shared Workspace command while preserving its business contract. |
| Basket `changeQuantity` and `removeLine` | **Keep / reuse** | Existing single Working State owner and semantics should be reused by Search controls. |
| Current nested Search scroll cap | **Investigate, then Replace if confirmed** | Two scrollable ancestors and a viewport-derived fixed max-height may cause crop/scroll ambiguity. Establish one intentional scroll owner per platform. |
| Existing Detail, Basket portal, session and scanner lifecycle | **Keep** | Not part of the requested redesign; protect identity, focus, portal and gesture contracts. |

Retirement rule: delete obsolete declarations only after proving all remaining consumers and computed-style parity. Do not remove global focus rules that still serve other controls.

## 4. Experience hypotheses to prototype

### Direction A — Adaptive Product Grid (recommended baseline)

**Desktop**
- Use a content-driven CSS Grid with `repeat(auto-fit, minmax(min(100%, var(--search-card-min)), 1fr))` or an equivalent measured track strategy.
- Card width follows available catalog canvas and minimum readable content width; the number of columns changes naturally as the Basket rail appears/disappears or viewport changes.
- Each card is a complete product decision unit: identity, commercial facts, stock and local Quick Add.
- Card height is content-driven; grid rows may align within a row but must not clip, truncate required conditions or force a fixed height.
- Use deliberate internal zones: identity at top, price/program/discount/condition in a coherent commercial group, availability and action at the bottom.
- Avoid equal-height stretching across unrelated rows if it creates large dead space. A measured masonry layout is not assumed; source order and keyboard order must remain predictable.

**Mobile**
- Use a single-column stack by default for narrow phones.
- Consider two columns only when measured minimum card width, type scale, program/condition density and touch target size remain acceptable; do not select two columns from viewport width alone.
- Identity remains first; price and program context form the next reading group; stock and quantity action remain distinct and easy to reach.
- At 320px, a card must remain understandable without reducing essential type or hiding conditions.
- On-screen keyboard, safe areas, short landscape and scroll position are first-class states.

**Why**
It directly answers the owner request while preserving source order, predictable reading and a clear independent product surface.

### Direction B — Adaptive split workbench

Desktop keeps Search results in a primary grid while the current Basket summary remains visible in its existing rail. Mobile remains a single surface with its existing compact Basket affordance. This is not a new Catalog/Composition tab or a second Basket. It is a composition refinement of the existing workspace.

**Risk:** the existing Basket already consumes width; the grid must recalculate based on actual remaining catalog width. Do not force a fixed column count.

### Direction C — Dense operational table/list

A compact row/list could be efficient for narrow data-only lookup, but it does not satisfy the owner's stated desire to replace long rows with complete adaptive product cells. Keep only as a possible low-density fallback if evidence later shows the grid performs worse for a particular platform/task. Do not implement as a parallel view mode without a demonstrated need.

## 5. Proposed card anatomy and Quick Add contract

A card should contain:
1. **Identity:** product name, Goldcode/barcode and source/ambiguity cue where useful.
2. **Commercial group:** effective price, attached program markers, valid regular-price/discount comparison, and full conditional promotion note when present.
3. **Availability:** positive, zero or unknown state with truthful quantity semantics.
4. **Quick Add region:** one explicit Add action before selection; after accepted Add, an in-card quantity control reflects the current Working Line quantity.
5. **Detail affordance:** a separate, keyboard-accessible way to open the existing Product Detail. The card itself must not be a button containing nested buttons.

**Quick Add state transitions**
- Not in Basket + eligible: show `Thêm` / plus action. Activation adds exactly one unit through the shared Workspace command.
- In Basket: show decrement, current quantity and increment, bound to the same `lines` state as Basket.
- Decrement at one follows the existing contract: quantity remains at least one; explicit remove remains a separate action unless a future owner decision changes this.
- Zero stock or ambiguous identity: no actionable Add. Existing Working Line remains visible and reconciled under current business rules; do not silently delete it.
- Duplicate activation while an add is pending must not create duplicate lines or race persistence. The command must be safe under repeated activation and React state batching.
- Search remains mounted; query, scroll position and focus are preserved. Add feedback is local to the card and must not close Detail, move the card or replay Search entrance.
- Working State persistence remains Workspace-owned. A new local session is created only on the first successful Add, not when a card is merely focused or opened.

**Interaction semantics**
- The product card is an `article`/group, not a parent button.
- Detail action has its own explicit control or a semantically clear card region.
- Quick Add controls have explicit labels such as “Thêm [tên sản phẩm] vào giỏ”, “Giảm số lượng [tên sản phẩm]”, “Tăng số lượng [tên sản phẩm]”.
- The quantity value is exposed to assistive technology and does not rely on color or animation.
- Focus remains on the activated control after Add/quantity change. Result reordering or data refresh must not steal focus.

## 6. Motion and visual exploration constraints

Motion is designed as a task response, not decoration:
- Card hover on Desktop may use surface/elevation/edge response but must not shift hit-target geometry.
- Press is a brief bounded sink/scale on the activated control only; it must not move the entire result card or adjacent grid.
- Quick Add: plus icon/value can morph locally; quantity value may use a short directional change/number emphasis. Avoid animating the whole grid or reflowing every card.
- A new Working Line can use a localized card-state transition (Add affordance → quantity control) with opacity/clip/size choreography that preserves the card's outer geometry where possible.
- Price/stock/promotion source changes use localized fact replacement under PCR-01; do not replay card entrance or animate stale/uncommitted data.
- Card entry/retraction may use restrained opacity and small translation, with stable grid anchoring and no stagger that causes unstable hit targets.
- One writer per element/property. Every animation must define interruption, cancellation, reverse/settle, cleanup and Reduced Motion behavior.
- No animation may delay the business action or imply persistence before the Workspace accepts the update.
- CSS/WAAPI/React Motion/GSAP/SVG/Canvas/WebGL are options, not requirements. Prefer DOM/CSS/WAAPI for semantic operational controls unless a measured visual requirement justifies another renderer. Do not introduce a graphics engine for a product card without a concrete need.

## 7. Initial responsive and state acceptance matrix

This is a proposed matrix to refine during the interaction specification and prototype stage:

| Context | Required evidence |
|---|---|
| Desktop 1440×900 | Adaptive multi-column grid; content-sized cards; no commercial overflow |
| Desktop 1280×720 | Grid and Basket rail coexist without collapsing card anatomy |
| Desktop 1024×768 | Column count responds to actual catalog width |
| Desktop 724px capability/viewport case | No forced narrow commercial track; explicit platform behavior preserved |
| Mobile 390×844 | Single-column baseline; clear identity/commercial/action hierarchy |
| Mobile 360×800 | No tag collisions or clipped promotion text |
| Mobile 320×568 | No horizontal overflow; touch controls remain operable; keyboard/short-height state checked |
| Mobile 844×390 landscape | Scroll owner, compact basket and result controls remain reachable |
| Reduced Motion | All actions remain immediate and state changes remain understandable |
| Long data | Long names, barcode, multiple program tags, discount pair, multi-line special conditions and large stock quantity |
| Business states | In stock, zero stock, unknown stock, ambiguous identity, unresolved price, existing Working Line |
| Interaction | Add once, repeated activation, increment/decrement, explicit remove, open/close Detail, focus restoration |
| Data continuity | Snapshot refresh during active Search and dirty Working State; price/stock/promotion update without losing quantity or focus |

Tablet remains review-required; no Tablet approval is implied by intermediate viewport tests.

## 8. Risks and unresolved decisions

1. **Grid density:** card minimum width and column count must be derived from actual typography/content measurements, not a hard-coded 3/4-column target.
2. **Long conditional promotion:** complete purchase conditions must remain visible. The card may grow; if that makes the grid too tall, the prototype must test progressive disclosure without hiding a condition needed for the selection decision.
3. **Quick Add vs Detail:** avoid making every card a nested interactive surface. Define a clear primary Detail entry and separate quantity controls.
4. **Quantity decrease at one:** current Basket behavior clamps to one and exposes separate remove. Preserve this unless owner changes the contract.
5. **Stock and quantity:** stock is not a reservation. Do not cap an existing Working quantity at the displayed source stock without a domain rule.
6. **Focus outline diagnosis:** screenshot alone cannot prove the red border source. Runtime computed style and active input modality must be recorded.
7. **Scroll clipping:** current nested result scroll and workspace scroll need measured ownership before changing.
8. **Shared renderer:** current source still contains a shared `DisplayHamperExperienceView` with platform-conditional Search result selection. The migration must not claim independent full roots unless the actual source is changed and verified. Search may receive independently composed platform-specific components without rewriting unrelated Detail/Basket/session surfaces.
9. **Static tests:** locate all selectors/contracts tied to legacy result markup before retiring them; replace with behavior/semantic tests rather than preserving obsolete class names solely to satisfy a static assertion.
10. **Physical devices:** Chromium geometry cannot prove iOS Safari touch/keyboard/safe-area behavior or Android Chrome interaction quality.

## 9. Next ED sequence

1. **Complete source audit:** trace add persistence effects, focus/scroll ownership, Search CSS cascade, current selectors and all consumers; inspect current Playwright/contract tests and capture runtime computed styles for the red perimeter and bottom crop.
2. **Targeted design research:** inspect representative operational product-grid, inline quantity and focus/selection patterns; extract principles, not branded components. Record provenance, limitations and platform costs.
3. **VS-01B-04 Interaction Specification:** finalize card anatomy, Detail entry semantics, Quick Add state machine, quantity/remove rules, focus/keyboard/touch behavior, scroll ownership and source-refresh behavior.
4. **Prototype:** build isolated Desktop and Mobile prototypes with realistic Seasonal-derived fixtures (long product names, multiple program tags, ordinary discount, special condition, positive/zero/unknown stock, ambiguous identity). Prototype must be inspectable at representative widths and include Quick Add transitions. No production runtime dependency or fake business persistence.
5. **Architecture/PCR-01 validation:** map the approved interaction to the Workspace command, Working State persistence, Basket state, source reconciliation, feature cache lifecycle and motion ownership. Confirm migration/rollback and tests.
6. **Owner review and approval:** compare the prototype against the supplied screenshot/problem statement. Record approval scope before runtime implementation.
7. **Implementation slices:** one bounded commit at a time, each preceded by exact-parent/source audit and followed by diff review, targeted tests, build/preflight, exact-head CI and browser evidence. Suggested order: Search semantic/interaction contract → Desktop grid → Mobile composition → Quick Add command integration → focus/motion cleanup → legacy CSS retirement. Reorder only when dependency evidence requires it.
8. **Runtime/device acceptance:** exact CI, browser screenshots/geometry, keyboard/screen reader, Reduced Motion, physical iOS Safari and Android Chrome; Tablet review remains separate.

## 10. Evidence and status integrity

- **Source-inspected:** current Search presentation, Workspace add/quantity paths, Basket consumer, relevant CSS and canonical ED/VS documents listed in §2.
- **Observed from owner evidence:** Desktop commercial overflow, long-row visual fatigue, apparent bottom crop and a red perimeter on one result. Cause of red perimeter and exact crop/scroll owner remain unverified.
- **Proposed:** Adaptive Product Grid with platform-owned Desktop/Mobile composition and shared Workspace Quick Add command.
- The original exploration status below is retained as the historical state at the time this audit was written; it is superseded by the implementation record in §12.

The source audit does not close VS-01B-03 or VS-01B-02. It adds a new Search redesign slice and must be reconciled into the canonical VS-01B-03 architecture and Hamper Feature Experience record only after the interaction direction is validated.


## 11. Targeted design and accessibility research

Research was conducted after the RetailOS source audit so references answer observed problems rather than dictate a component choice.

### 11.1 Focus is not selection or hover

- Apple Human Interface Guidelines, **Focus and selection**: focus is an input-navigation signal; selection/activation is a distinct state. For list/collection content, a highlighted appearance may be more legible than a persistent ring around every large cell. Focus must not move without user input.  
  Source: https://developer.apple.com/design/human-interface-guidelines/focus-and-selection/
- W3C WCAG 2.2, **Focus Order (2.4.3)**: sequential focus order must preserve meaning and operability. A visual grid must not produce a confusing tab sequence or nested focus targets.  
  Source: https://www.w3.org/WAI/WCAG22/Understanding/focus-order.html
- W3C WCAG 2.2, **Focus Appearance (2.4.13)**: a visible authored focus indicator must have sufficient area and contrast. Removing the red perimeter must not mean removing keyboard focus visibility.  
  Source: https://www.w3.org/TR/WCAG22/#focus-appearance

**RetailOS adaptation:** keep a deliberate `:focus-visible` treatment for keyboard navigation; use a subtle surface highlight only when an actual collection-selection state exists; do not present hover as selected; do not use a red full-card outline as a generic active state. The Search result is not currently a selectable persistent collection item, so no selected state should be invented.

### 11.2 Touch target sizing

Apple's accessibility guidance lists a 44×44 pt default control size for iOS/iPadOS and recommends spacing between controls to reduce accidental activation.  
Source: https://developer.apple.com/design/human-interface-guidelines/accessibility/

**RetailOS adaptation:** Mobile Quick Add controls should target approximately 44×44 CSS-independent points where feasible; if the card is dense, use a single compact but comfortable action surface and keep adjacent minus/plus controls sufficiently separated. Desktop may use smaller controls appropriate to pointer/keyboard use. Do not scale the entire card to meet target size.

### 11.3 Original principles extracted

1. **One product, one bounded decision surface:** identity, price truth, availability and the next safe action should be scannable without turning every fact into a separate badge/card.
2. **Adaptive density, not responsive shrink:** Desktop gains columns as real catalog width allows; Mobile protects a single readable column until a second column is proven with real content and touch targets.
3. **Card height follows semantic content:** long conditional terms are allowed to increase card height; the layout must not truncate business conditions to preserve a decorative grid rhythm.
4. **Input state is modality-aware:** hover is pointer feedback; focus is keyboard navigation; pressed is transient activation feedback; in-Basket quantity is persistent business state.
5. **Quick Add is a command into the existing Working State:** the result card presents the control, but Workspace remains the only business/state owner.
6. **Spatial continuity beats decorative movement:** a local quantity change should not shift the entire grid, move neighboring hit targets or steal focus.
7. **Visual grid and focus order must agree:** DOM order follows the visual row-major reading order unless an explicitly tested keyboard model provides a better equivalent.

### 11.4 Research limitations

- These sources establish accessibility and interaction principles; they do not determine the final RetailOS card art direction or exact grid breakpoints.
- No third-party component or dependency is adopted.
- No external asset is copied.
- No physical iOS/Android test is claimed.
- A rendered prototype with realistic source-derived content is still required before the direction is considered validated.


## 12. Runtime implementation and validation disposition — 2026-12-23

- **Implementation:** delivered on DEV PR [#419](https://github.com/banjk124-hub/retailos-home/pull/419), branch `feat/hamper-adaptive-search-exploration`; current implementation is not merged.
- **Search presentation:** Desktop adaptive multi-column results and Mobile single-column results; product identity, effective price, program/discount context, special promotion conditions and stock are presented within content-driven result surfaces.
- **Quick Add:** Search Add and quantity controls call the Workspace-owned command and shared Working State quantity path. No Search-local Basket or parallel business state is introduced.
- **Eligibility at action time:** Workspace resolves the latest product by `rowId`, rejects missing or ambiguous identity and known zero/negative stock, and prevents duplicate pending Add for the same row. Unknown stock (`null`) is not rejected by this guard; this is an explicit runtime behavior to preserve and test, not evidence of confirmed stock availability.
- **Focus recovery:** when source refresh removes the row that opened Detail, closing Detail falls back to the persistent Search input if the original trigger is no longer a valid focus target.
- **Exact-head CI:** [run #4754](https://github.com/banjk124-hub/retailos-home/actions/runs/51313560213) completed SUCCESS on PR HEAD `25c0eabb232962fe8b0699172d19a5ac1ef4fe42`.
- **Browser evidence:** CI artifact `hamper-phase2b-geometry-4754` was reviewed across Desktop 900×700, 1024×768, 1280×720 and 1440×900; Mobile 320×568, 360×800, 390×844 and 844×390. Captured Chromium geometry reports zero horizontal document overflow at reviewed viewports. This is automated Chromium evidence, not physical-device acceptance.
- **Remaining gates:** direct Desktop + Mobile source-removal focus recovery regression is being added; negative Quick Add eligibility cases require explicit runtime tests; physical iOS Safari, Android Chrome, screen-reader/keyboard accessibility and Tablet review remain open. Owner visual acceptance remains separate.
- **Non-claims:** no authoritative Hamper commit, stock reservation/decrement, POS integration, cross-device Working State sync, backend write or Production deployment is included.

The historical exploration and proposed-prototype sections above explain the original design rationale. They must not be read as the current implementation status; §12 is the current disposition.


## Superseding eligibility rule — stock is not an Add gate (2026-12-25)

The earlier statements in this exploration that zero stock blocks Add, or that known zero/negative stock is ineligible at action time, are superseded by the binding PCR-01 and Runtime contract. Positive, zero, negative and unknown stock remain selectable as planned demand when the exact source row exists and identity is unambiguous. Stock remains a truthful availability signal; shortage/unknown requires explicit final-Review acknowledgement. This does not mean the item is available, collected, reserved or decremented.
