# VS-01B-05 — Mobile Adaptive Workspace, Search States & Micro-interactions

**Status:** ED remediation specification — documented on DEV; runtime implementation and physical-device acceptance pending.  
**Baseline:** DEV `main` after PR #436, merge commit `c85cb83e49715d5c50569a4f0c1721d93ba0983a`; post-merge CI #5058 SUCCESS.  
**Parent authorities:** [Hamper Kit Feature Experience](../../../experience-design/features/hamper-kit/FEATURE-EXPERIENCE.md), [VS-01B-04 Interaction Specification](./VS-01B-04-INTERACTION-SPEC.md), [VS-01B-03 Surface Composition Architecture](./VS-01B-03-SURFACE-COMPOSITION-ARCHITECTURE.md), [Hamper business model](../BUSINESS_MODEL.md), [PCR-01](../../../ai-context/PCR_01_PROGRESSIVE_CONTENT_REVEAL.md).  
**Scope:** Mobile portrait and short-height Mobile states of Hamper tự chọn / Display workspace; Session Composition, Search toolbar, Product Discovery, keyboard-open layout, product-card micro-interactions and their coordination.  
**Protected:** Basket's existing fixed bottom region and its geometry/interaction contract; business model, Working Context/Gift Set ownership, product projection, pricing/stock semantics, Search ranking, Quick Add command, persistence, Save, Supabase/Realtime, scanner engine and Desktop composition.

## 1. Problem statement and evidence

The current Mobile screen allocates vertical space to the page header/intro, Search toolbar, Session Composition and Product Discovery in one continuous composition. When the Search input receives focus, the virtual keyboard reduces the usable viewport. The employee then has to scroll past or around the Session Composition region to reach the product results. In the supplied 2026-12-30 portrait screenshot, Session Composition is reduced to a narrow clipped strip while the first product results begin much lower in the page. This makes the recently introduced Gift Set workspace difficult to reach and makes repeated search/add work unnecessarily expensive.

This is an experience-layout defect, not a Basket defect. Basket is intentionally fixed at the bottom and must remain fixed. Do not solve the problem by moving, hiding, shrinking, overlaying or changing Basket behavior.

The target outcome is that an employee can focus Search, type and inspect/add a result without a preliminary page scroll, while retaining awareness of the active Gift Set and a direct path back to Session Composition.

## 2. Experience ownership — ED versus PCR-01

### 2.1 ED owns

- Page/View/Region/Overlay hierarchy and platform-specific composition.
- The normal, search-engaged, keyboard-open and composition-expanded presentation states.
- Layout allocation, scroll ownership, sticky positioning, z-order and occlusion rules.
- Interaction triggers, immediate component feedback, motion choreography, interruption and reverse transitions.
- Focus entry/return, keyboard and touch behavior, accessibility semantics and reduced-motion behavior.
- Basket's fixed placement as a protected invariant, not a region to redesign in this slice.

### 2.2 PCR-01 owns

- Whether the displayed catalog snapshot is valid, stale, unavailable or failed.
- Which product results may be rendered and when a changed snapshot may replace them.
- Preservation of the employee's Working Context, active Gift Set, Working Lines and query intent while source data changes.
- Truthful partial/empty/error states and local reconciliation of affected product content.

### 2.3 Boundary rule

ED transitions start from interaction/navigation triggers and do not wait for catalog refresh or data preparation. PCR-01 may update result content only from valid source state; it must not restart the workspace transition, reset the query, collapse/expand Session Composition, steal focus or move the Basket. Data arrival is not a user-facing success event.

## 3. Mobile surface map

| Layer | Surface | Responsibility | Ownership |
|---|---|---|---|
| View | Hamper tự chọn / Display workspace | Compose products into the active Gift Set | Hamper Display |
| Region | Workspace header | Back, identity and open-session status | Hamper Display |
| Region | Intro/context | Current task identity and gift count | Hamper Display |
| Region | Session Composition | Show session Gift Sets, active selection and set-level controls | Context/Gift Set presentation |
| Region | Search toolbar | Query input, clear action and scanner entry | Search presentation |
| Region | Product Discovery | Result count/state and adaptive product cards | Search presentation |
| Region | Basket | Canonical Working Lines summary/actions in the existing fixed bottom region | Basket; protected |
| Overlay | Product Detail | Full product inspection and add | Detail presentation |
| Overlay | Session Switcher / Review / Exit / Scanner | Existing lifecycle decisions | Existing owners |

Session Composition is a first-class workspace region. It must never be clipped by an ancestor, reduced to an inaccessible sliver or removed from the accessibility tree as a side effect of Search focus.

## 4. Mobile responsive state model

The mobile layout is state-driven. It is not a second page and does not create a new business mode.

### M0 — Workspace / composition

**Entry:** Display workspace opens, or employee exits the engaged Search state by clearing the query and leaving Search focus.

- Header and intro retain their normal hierarchy.
- Session Composition is fully available in the normal document flow.
- Search toolbar is visible and reachable.
- Product Discovery follows Search in normal flow.
- Basket remains fixed at the bottom.

### M1 — Search engaged (keyboard closed or not yet presented)

**Trigger:** Search input receives focus, or the employee has an active non-empty query.

- Session Composition transitions to a compact, persistent summary showing the active Gift Set identity and enough context to avoid adding to the wrong set.
- The compact summary remains interactive and can expand Session Composition without clearing query/results.
- Search toolbar remains immediately reachable and visually anchored to the Product Discovery region.
- Product Discovery receives the remaining vertical space; the result list owns vertical scrolling in this state.
- Do not require a page-level swipe to pass the full Session Composition block before reaching results.
- Basket remains fixed and unchanged.

### M2 — Search engaged / virtual keyboard open

**Trigger:** The platform reports the virtual keyboard reducing the visible viewport while Search is focused.

- Keep the active Gift Set compact summary visible, but do not allow it to consume the result viewport.
- Keep Search input and clear action reachable above the keyboard.
- Product Discovery occupies the remaining visible area between Search and the protected Basket/keyboard boundary.
- Product results scroll inside their owned result viewport; the entire workspace must not become a second competing scroll owner.
- The first result must be reachable without scrolling the page past Session Composition.
- Never place a result action beneath the keyboard or Basket.
- Do not force focus to another control or blur Search when the viewport changes.
- If the usable height is too short to show a complete card, show a deliberate partial card with clear continuation; never clip an interactive control or make it unreachable.

### M3 — Session Composition expanded while Search is engaged

**Trigger:** Employee activates the compact active-Gift-Set summary.

- Expand Session Composition in place as an intentional temporary inspection/edit surface.
- Search query, result identity/order and current result scroll anchor remain intact.
- Search results may temporarily receive less height, but their scroll position must be retained.
- Selecting a Gift Set updates the active target according to existing business rules; it must not create a new session or duplicate lines.
- After a Gift Set is selected, return to the compact summary and restore Search/result focus context without forcing the keyboard closed unless platform behavior requires it.
- Basket remains fixed.

### Exit and restoration

- Clearing the query alone does not discard Working State.
- Leaving Search focus with an empty query returns to M0 using a reversible layout transition.
- Returning from Product Detail restores query, result scroll anchor and the prior M1/M2 presentation state where the platform permits.
- Opening/closing Session Switcher, Review, Exit or Scanner follows each existing overlay lifecycle; this spec does not redefine those journeys.

## 5. Layout and scroll ownership contract

1. **Basket:** Existing fixed bottom region is immutable in this slice. Do not change its height, position, stacking order, expand/collapse semantics, or action behavior to compensate for Search.
2. **Workspace shell:** Mobile may use a bounded visible-viewport layout during M1/M2. It must not retain an unbounded page scroll while the result list also scrolls.
3. **Session Composition:** Owns its own content when expanded; compact state has a stable, measurable height and no clipped controls.
4. **Search toolbar:** Remains visible at the top of the active discovery region; its focus ring and controls cannot be covered by the keyboard.
5. **Product Discovery:** Owns the remaining scrollable area in M1/M2. Use `min-height: 0` and explicit flex/grid constraints so content can shrink into the available viewport without forcing the document to grow.
6. **Safe areas:** Respect top and bottom safe-area insets. The keyboard/visual viewport and fixed Basket must not overlap actionable content.
7. **No guessed fixed keyboard height:** Do not hard-code an assumed keyboard height. Use browser viewport behavior and measured runtime geometry. If iOS Safari does not resize the layout viewport consistently, use a narrowly owned visual-viewport adapter with lifecycle cleanup and feature detection; do not introduce a global viewport manager for this one surface.
8. **No nested scroll ambiguity:** At any state, identify one primary vertical scroll owner for the result collection. Expanded Session Composition may scroll internally only when its own content genuinely exceeds its bounded surface.

## 6. Micro-interaction specification

All feedback is local to the control/surface that owns the action. Feedback must not shift the result grid, change hit-target geometry or imply an authoritative Save.

| ID | Trigger | Immediate response | Settled state / continuity |
|---|---|---|---|
| MI-01 Search focus | Tap/click/focus Search | Search surface gains restrained focus treatment; M0 → M1 starts immediately | Query and result identity retained; no fake loading delay |
| MI-02 Keyboard viewport | Virtual keyboard opens/closes | M1 ↔ M2 reallocates available height without page jump or focus loss | Basket fixed; result scroll anchor retained |
| MI-03 Query input | Text input changes | Input echoes immediately; result set updates through existing search/deferred-query behavior | No full-page reveal restart; no query loss |
| MI-04 Clear query | Activate clear control | Query clears; result state returns to unfiltered/empty-query contract; focus remains in Search unless explicitly dismissed | Does not reset active Gift Set or Working Lines |
| MI-05 Composition compact/expand | Activate active Gift Set summary | Summary expands/collapses with a short, reversible height/opacity transition | Query and result scroll position preserved |
| MI-06 Gift Set select | Select a different Gift Set | Selected item receives immediate selected feedback; active summary label updates | Basket and Search reflect the newly active Gift Set; no cross-set line migration |
| MI-07 Create Gift Set | Activate create | New Gift Set appears with a restrained insertion transition and becomes active per existing business contract | No unrelated result list reset; no implicit Save |
| MI-08 Product result press | Press a result action | Local pressed response, no card movement that changes hit testing | Card geometry remains stable |
| MI-09 Quick Add | Activate Add | Button changes locally to pending/accepted feedback; prevent duplicate activation | Shared Workspace command remains the only mutation path; result query/scroll/focus retained |
| MI-10 Quantity stepper | Plus/minus | Number and control update in place with a brief value emphasis | Reads canonical Working Lines; no local duplicate quantity state |
| MI-11 Product Detail entry/return | Open or close Detail | Existing sheet transition; background Search remains contextually stable | Restore result anchor and focus to originating control when available |
| MI-12 Search result update | Valid catalog/search result changes | Only affected result content updates; no whole-page flash | Keep Working State and active Gift Set untouched |
| MI-13 Empty/no-match/error | Search resolves to no matches or catalog state changes | Show truthful local state within Product Discovery | Do not replace the workspace or hide Session Composition |
| MI-14 Reduced motion | System requests reduced motion | Remove non-essential travel/scale/stagger; preserve state and focus feedback | No interaction depends on animation completion |

### Micro-interaction timing and motion

- Immediate acknowledgement begins in the same interaction frame where practical; do not wait for a network/cache operation to start a pressed/focus response.
- Use short, restrained transitions for compact/expand and selection feedback. Initial tuning target: 160–220 ms for local layout/opacity transitions, with a standard ease-out/ease-in-out curve. These are tuning targets, not permission to delay interaction.
- Press feedback is brief and reversible; do not scale a parent card if that changes the location of nested controls during the press.
- No decorative stagger on every search result after each keystroke.
- Motion is interruptible: repeated focus/blur, rapid Gift Set selection and keyboard resize must settle to the latest state without queued obsolete transitions.
- Reduced-motion removes non-essential movement and scale; it must not remove feedback, state labels or focus visibility.

## 7. Accessibility and input behavior

- Search has a persistent accessible label; placeholder text is not its only label.
- Clear query is a separate named button with a minimum 44×44 CSS px touch target.
- Compact Gift Set summary is a real button with expanded/collapsed state exposed via `aria-expanded` and a relationship to the controlled region.
- Gift Set options expose the selected state with `aria-pressed` or an equivalent correct pattern; do not use color alone.
- Search result cards use semantic grouping; Detail, Add and quantity controls remain separate controls.
- Focus order follows visual/task order. Compacting Session Composition must not strand focus in content that has become visually hidden.
- Keyboard opening/closing must not steal focus. Focus restoration after Detail and composition expansion uses stable control identity.
- Touch hover must not simulate persistent selection. Pointer hover is non-geometric.
- Respect text zoom and content wrapping; no fixed-height product card or clipped promotion/price/stock facts.

## 8. Protected business and data contracts

- One Local Working Context owns one or more Gift Sets; active Gift Set determines the Search Quick Add target.
- Product discovery remains a view over the existing Seasonal catalog projection.
- Search Quick Add and Detail Add use the same Workspace-owned command.
- Basket remains the canonical projection of the active Gift Set's Working Lines and remains fixed at the bottom.
- Session Composition summarizes the full Context/Gift Set structure; compacting it changes presentation only, not ownership or data.
- No stock reservation, POS decrement, committed Context or authoritative Save is implied by Add.
- Snapshot refresh cannot overwrite employee intent or reset query/focus.
- No new persistence store, cache schema, API, RPC, Supabase channel or migration is introduced by this ED slice.

## 9. Acceptance matrix

| Scenario | Required evidence |
|---|---|
| Mobile portrait 390×844, keyboard closed | M0 shows complete Session Composition and Search; Basket remains fixed |
| Mobile portrait 390×844, Search focused, keyboard open | M2 shows Search, compact active Gift Set summary and usable results; no page scroll required to reach first result |
| Short-height portrait 390×667, keyboard open | Result viewport remains usable; no action is occluded by keyboard/Basket |
| Narrow portrait 320×700 | One-column cards; no horizontal overflow; control targets remain reachable |
| Landscape Mobile with keyboard | One/two-column decision follows actual card width and target-size constraints, not breakpoint alone |
| Repeated focus/blur and keyboard resize | No layout oscillation, focus loss, stale animation or scroll jump |
| Expand/select Gift Set during search | Query, results and scroll anchor remain stable; active target changes correctly |
| Quick Add and quantity stepper | Canonical Working Lines update; no duplicate add; Basket behavior unchanged |
| Open/return from Detail | Search context and focus restore |
| Snapshot update during search | Valid changed results update locally; Working Context and query remain |
| Reduced motion and text zoom | Full task remains operable without essential motion or clipping |
| Desktop regression | Desktop composition and interaction remain unchanged |

## 10. Runtime implementation and evidence requirements

- Inspect current DOM and computed CSS before changing layout ownership. In particular, reconcile `display-hamper-workspace.css`, `display-search-mobile.css`, `display-hamper-sessions.css` and the mobile render path in `DisplayHamperPresentation.tsx`.
- Prefer one explicit mobile layout state and one result scroll owner over accumulating selector overrides.
- Keep Desktop presentation untouched unless a shared semantic component requires a behavior-neutral change.
- Add browser tests for M0/M1/M2/M3, keyboard/viewport resize, focus continuity, result visibility, scroll ownership and Basket fixed-edge invariants.
- Measure element rectangles and viewport/visualViewport bounds; do not validate only by screenshot appearance or CSS declarations.
- Test actual iOS Safari and Android Chrome where available. Chromium emulation is necessary but not sufficient for virtual keyboard behavior.
- Run existing responsive, Hamper, IndexedDB and recovery tests. Do not weaken assertions or repurpose unrelated tests.
- Any implementation deviation must be recorded with measured evidence and updated in this spec before merge.

## 11. Explicit non-goals

- Redesign or reposition Basket.
- Hide Session Composition during Search.
- Add a Catalog/Composition tab or a new route.
- Introduce a new search engine, ranking model, data source or product cache.
- Change product stock eligibility, price/promotion classification or Quick Add business semantics.
- Change Desktop visual composition.
- Add global keyboard, viewport, motion or overlay infrastructure without demonstrated cross-feature need.
- Treat automated CI as physical-device or owner visual acceptance.
