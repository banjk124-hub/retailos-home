# Phase 2C — Hamper Display View Maps & ED/UI Reconciliation

**Status:** View-map baseline authored from the canonical VS-01B-02 contract and current PR #393 source. No visual/runtime behavior is changed in this phase.  
**Repository:** DEV banjk124-hub/retailos-home  
**Branch / PR:** recovery/phase0-1-ed-pcr01-reconciliation / PR #393  
**Baseline:** restored runtime b589434efea7dbcbd5f7303347c3936d5187a82e; Phase 2B head fb91c5c131acc880b3c30be10152cde0bd298e27.

---

## 1. Purpose and guardrails

Phase 2C converts the existing Display experience contract into explicit surface maps before independent Desktop/Mobile compositions are implemented. It is not a redesign approval and does not authorize arbitrary CSS changes.

The governing separation is:

- **Shared feature/domain owner:** Seasonal-derived catalog projection, exact row identity, typed price/stock interpretation, search semantics, Working Lines, Working State, Working Session persistence/recovery, reconciliation, validation and commit eligibility.
- **Platform presentation owner:** composition, information density, layout geometry, scroll containers, surface placement, pointer/touch/keyboard affordances, focus scope, motion choreography and overlay presentation.
- **PCR-01:** source validity, freshness/LKG, background reconciliation and employee-state continuity. PCR-01 does not own navigation or visual choreography.
- **ED:** complete experience architecture, hierarchy, navigation, interaction, feedback, motion, accessibility and platform-specific expression.

The stateful controller remains mounted above platform presentation branches. A platform switch must not recreate the controller, clear query, reset scroll/focus, replace Working Session identity, duplicate persistence subscriptions or alter Working State.

Tablet remains **review-required**. Widths around 701–1024px are diagnostic evidence only; they do not imply Tablet approval.

## 2. Platform composition map

Platform identity is resolved from the platform context, not inferred from CSS width. Width may tune geometry inside the selected platform composition.

| Surface | Desktop composition | Mobile portrait | Mobile landscape | Shared contract |
|---|---|---|---|---|
| Display workspace | Task workspace with persistent top identity, discovery as primary column and a right-side Basket dock when non-empty | Single discovery column; compact Basket rail anchored above safe area; no Catalog/Composition tabs | Discovery remains primary; controls compress/reflow; Basket remains a bounded surface, never a second page | Same query/results, source projection, Working State and action semantics |
| Product Detail | Centered/lower anchored sheet sized to content and viewport; compact Basket context rail remains visible outside sheet content | Bottom-sheet-first composition; Detail owns foreground focus/scroll; Basket rail participates in the same vertical space | Sheet uses available height without forcing controls below an inaccessible fold | Same product identity, typed price/stock, quantity and explicit Add |
| Giỏ Hamper compact | Anchored right dock, secondary to discovery; line count, units, valid total/unresolved state | Persistent bottom rail above safe-area inset; readable counts and total; no result/search obstruction | Compact rail bounded by short viewport; avoid covering primary actions | One projection of the same Working Lines; no separate basket store |
| Giỏ Hamper expanded | Bounded dock; line list scrolls internally; footer/action remains visible | Expands from compact rail; bounded height; only line region scrolls; discovery remains mounted | Must yield space to Detail and preserve accessible footer; no clipping | Same quantities, line conditions, total calculation and review eligibility |
| Session access | Gift-with-care seal opens contextual anchored panel/popover; list scrolls within panel | Seal opens bottom-anchored sheet; safe-area-aware footer and reachable delete controls | Sheet/panel uses available height; actions remain reachable | Explicit resume; retained vs interrupted states remain distinct; delete confirmation and transaction contract |
| Review | Focus-contained review surface; no second business state | Bottom sheet or bounded modal appropriate to height; primary decision remains visible | Bounded scroll with fixed action footer | Review is read-only validation of current Working State; no implicit commit |
| Exit / keep-discard-stay | Focus-contained decision surface | Bottom-anchored decision sheet with all choices visible | Bounded decision surface | Explicit employee decision; persistence read-back before leaving |
| Scanner | Capability-gated scanner overlay; camera lifecycle owned by shared scanner engine | Full-screen camera surface respecting safe areas and dynamic viewport | Full-height camera surface; controls remain reachable | Same decoder and camera lease; decoded barcode opens Detail and never auto-adds |

### 2.1 Desktop workspace regions

1. **Top identity region:** Back to Hamper Kit, Display identity, Working/Empty status. It is persistent context, not a second navigation bar.
2. **Task introduction:** concise title and discovery instruction. Decorative seasonal seal remains secondary.
3. **Search/scan toolbar:** search is the dominant control. Scanner is an alternate high-intent entry to the same Product Detail path.
4. **Discovery region:** results retain query, result scroll and invoking-result focus when Detail opens/closes.
5. **Basket dock:** appears only after the first accepted Add. Compact state is awareness; expanded state exposes editable lines and review action. It must not displace or replace discovery.
6. **Modal/sheet layer:** Detail, Session Switcher, Review and exit decision have explicit priority and focus ownership. Scanner is the topmost camera modal.

At narrow Desktop widths, the composition may reflow to a single primary column with a bounded dock. Do not force a narrow two-column layout merely because the platform context says Desktop.

### 2.2 Mobile portrait workspace regions

1. **Compact header:** Back and Display identity remain reachable without consuming excessive vertical space.
2. **Task identity and Session seal:** reduce ornamental footprint before reducing search/result legibility.
3. **Search/scan toolbar:** remains above the result list and outside the Basket hit area.
4. **Discovery list:** owns vertical page flow; result list can scroll without moving the persistent Basket rail.
5. **Compact Basket rail:** appears only after first accepted Add; above home-indicator/safe-area region; counts and total remain visible together.
6. **Expanded Basket:** grows from the same rail, not a new page/tab. It is bounded by dynamic viewport; line list scrolls; total and primary action remain visible.
7. **Detail:** takes the foreground. Basket and Detail are opposing surfaces that share available height; neither may cover the other's interactive controls.

The rail must not cover the search field, keyboard input, result actions or system safe area. Result content must retain enough bottom clearance to remain reachable behind the rail.

### 2.3 Mobile landscape workspace regions

Landscape is a short-height mode, not a scaled portrait. Preserve the same hierarchy but change allocation:

- Avoid a tall title/ornament block; prioritize search and product identity.
- Use the available width for compact discovery and a bounded Basket surface only when the measured geometry supports it.
- Detail and Review must use bounded internal scroll and keep primary actions visible.
- Do not assume a fixed 70dvh Basket height or stack full-height overlays.
- Respect dynamic viewport changes when browser chrome and keyboard appear/disappear.

## 3. Surface maps and interaction ownership

### 3.1 Product Discovery

**Entry:** Display Spotlight → Display workspace.  
**Primary task:** identify a Seasonal product by source-backed recognition fields.  
**Persistent state:** query, result projection, result scroll, focused result, catalog release metadata.  
**Actions:** search, open result, open Scanner.  
**Return:** Detail dismissal returns to the same query/result scroll and invoking result focus; Add does not replay workspace entrance.

**ED requirements**
- Search field is the strongest operational affordance; scanner remains secondary.
- Result identity, applied price and stock status are distinct information roles.
- Result rows use localized reveal/update feedback; existing rows must not replay on every query/data refresh.
- No decorative result metadata may displace identity, price, stock or promotion conditions.
- Empty query, no result, loading, unavailable, stale/LKG and error are distinct states; background refresh itself is silent.

**PCR-01 requirements**
- Read valid Display projection/LKG without waiting for background transfer.
- Reconcile only affected product projections and selected lines.
- A missing source row must not silently erase employee-entered quantity or session identity.

### 3.2 Product Detail

**Entry:** result selection or successful barcode resolution.  
**Priority:** modal foreground surface; owns focus, Escape/back and product-content scroll.  
**Persistent state:** selected row identity, typed price/stock projection, quantity draft, return focus target, previous Basket expansion state.  
**Actions:** change quantity, Add, close.  
**Return:** exact discovery context. Successful Add closes Detail and leaves Basket compact.

**ED requirements**
- Parent sheet establishes geometry before child content reveal.
- Identity, price, stock, promotion condition and Add action have localized hierarchy/feedback.
- Add availability is expressed inside the Add component: available, out of stock, identity unresolved, source row missing.
- No separate transient paragraph/toast may shift the sheet.
- Detail scroll is independent from Basket line scroll.
- Detail must not clip the Basket rail's visible surface, focus indication or hit area.

**PCR-01 requirements**
- If source changes while Detail is open, reconcile the same row identity and update only affected fields.
- If the source row disappears, retain truthful unavailable state; do not present a stale Add action as valid.
- Price must come from the typed Display projection; presentation never reparses raw source text.

### 3.3 Giỏ Hamper

**Identity:** one View over Working Lines, with compact and expanded presentation states.  
**Entry:** appears after first successful Add; compact/expanded transitions do not create a new state store.  
**Compact state:** line count, unit count, valid complete total or unresolved-total state, actionable issue indicator only.  
**Expanded state:** editable lines, quantities, line-level price/stock/collection issues, total state and Review action.

**ED requirements**
- Compact rail owns persistent counts and total. Expanded view must not repeat the same summary in a second footer block.
- Line list is the only independently scrolling Basket region.
- Quantity feedback targets the affected quantity/subtotal and summary values.
- Remove animation is local to the line; removing the last line retracts the Basket.
- Drag is an enhancement; click/tap and keyboard must provide equivalent expand/collapse.
- Detail and Basket are coupled surfaces. Expansion consumes available space; it must not overlap or steal Detail focus/navigation.
- Scanner is topmost; its Escape closes Scanner only and preserves Basket state.

**PCR-01 requirements**
- One calculation and one typed line projection serve compact, expanded, Detail context and Review.
- If any line has unresolved applied price, do not show a partial sum as a complete total.
- Source reconciliation preserves employee quantity and collection intent.

### 3.4 Session Switcher

**Entry:** circular Gift-with-care seal; badge count = retained non-empty sessions plus an interrupted non-empty active checkpoint.  
**Desktop:** anchored contextual panel. **Mobile:** bottom-anchored sheet.  
**Rows:** verified session metadata, resume action, per-session delete action.  
**Bulk action:** delete all retained sessions only.  
**Separation:** retained sessions and interrupted active checkpoint are different groups and different lifecycle objects.

**Authoritative deletion rule:** VS-01B-02 §18.5 (owner refinement dated 2026-12-19) supersedes the earlier no-manual-delete sentence in §6.2. Deletion is permitted only for retained sessions, requires confirmation, and must refresh from IndexedDB after successful transaction. Bulk deletion must use one read-write transaction for the current scope and must not delete the active checkpoint/interrupted session.

**Acceptance**
- Cancel confirmation leaves list and records unchanged.
- Single delete removes only the selected retained session.
- Delete-all removes only retained-session records in the current scope.
- Active/interrupted checkpoint remains readable after delete-all.
- On transaction failure, UI does not optimistically clear records; it refreshes/read-backs and shows actionable error.
- Resume is explicit and loads the exact selected session; no auto-resume on normal Display entry.
- Starting a fresh workspace never overwrites another retained session.

### 3.5 Review and exit decisions

Review is a validation surface over the active Working State, not a committed Hamper record. It must use the same line and price projections as Basket. If a line is unresolved, Review states the blocking issue and does not imply a complete total or successful commit.

Exit/switch decisions are explicit:
- **Giữ phiên để tiếp tục:** persist and read back the current non-empty Working Session before navigation/switch.
- **Bỏ phiên đang làm:** discard only the current active work after explicit choice; never delete another retained session.
- **Ở lại:** close the decision surface and preserve current context unchanged.

A persistence/read-back failure blocks navigation and keeps the employee in the current session.

### 3.6 Scanner

Scanner uses the existing shared scanner engine and camera lease. It is a topmost modal with its own focus scope and lifecycle. Escape/close releases the camera lease and completes teardown before returning. A decoded barcode opens Product Detail only; it never adds a line automatically.

## 4. Scroll, focus and overlay ownership map

| Context | Page/root scroll | Nested scroll owner | Focus owner | Escape / Back owner |
|---|---|---|---|---|
| Workspace, no overlay | Display root | Discovery results when bounded | Search or current focused control | Display exit guard / workspace |
| Basket expanded | Display root | Basket line list | Invoking Basket control / active line action | Basket collapses only when no higher overlay exists |
| Product Detail | Background Display locked | Detail content; Basket lines only if Basket explicitly expanded | Detail dialog | Detail closes; Basket state restored only if valid |
| Session Switcher | Background Display locked | Session list/panel | Session dialog | Session Switcher closes |
| Review | Background Display locked | Review content | Review dialog | Review closes |
| Exit decision | Background Display locked | Decision content if needed | Exit dialog | Decision closes or explicit resolution |
| Scanner | Background Display locked | Scanner content only when required | Scanner dialog | Scanner closes and releases camera; underlying Basket state is unchanged |

**Implementation constraint:** do not use document-wide selectors as an implicit modal registry. Each overlay must use an explicit root/ref and stable return-focus target. Modal nesting must define which surface becomes inert; aria-modal must match actual interaction isolation. A visually present Basket rail during Detail must be semantically inert except for explicitly approved Basket controls; the implementation must not expose a button that looks disabled but still receives focus/click.

## 5. Current source map versus intended ownership

| Concern | Current evidence on PR #393 | Disposition |
|---|---|---|
| Shared controller | DisplayHamperWorkspace owns catalog, lines, sessions, overlays, camera lease and persistence | Preserve above platform branches |
| Presentation extraction | DisplayHamperPresentation owns the prior JSX; Desktop/Mobile entry points currently delegate to shared compatibility renderer | Boundary exists; independent composition not yet implemented |
| Basket | Separate DisplayHamperBasket; CSS changes fixed/inline geometry by width and detail context | Next surface for platform map-driven migration |
| Detail | Rendered in Display presentation; Basket is inserted into Detail dialog context | High-priority interaction/focus/geometry acceptance |
| Sessions | Gift seal opens an overlay; Desktop top-right and Mobile bottom sheet CSS | Verify full contextual behavior, deletion isolation and focus |
| Scanner | Existing shared scanner engine; feature-local overlay | Escape collision corrected; physical camera lifecycle remains device gate |
| Review/exit | Modal overlays in shared renderer | Verify nested focus, scroll lock, focus return and truthful validation |
| CSS | Legacy selectors remain alongside current component styles | Do not remove by grep/count; remove only after DOM ownership and visual parity proof |

## 6. Parallel workstreams and order

These workstreams can proceed in parallel only where they do not edit the same runtime ownership surface:

1. **ED/UI-UX audit:** complete surface inventory, hierarchy, content density, feedback and motion audit against §§17–18 of VS-01B-02.
2. **PCR-01 continuity:** test catalog snapshot replacement while query, Detail and dirty Working State are active; test removed source row and source-price/stock change.
3. **Accessibility/overlay:** test focus entry/return, nested Review/Detail, inert background, keyboard traversal and Reduced Motion.
4. **Session lifecycle:** test single delete, delete-all transaction scope, failure behavior and active checkpoint isolation against §18.5.
5. **Platform composition:** migrate Basket/Detail first, then Sessions/Review, then Scanner, keeping controller/state owner unchanged.
6. **Device acceptance:** physical iOS Safari and Android Chrome after the relevant interaction contracts stabilize.

No two parallel changes should edit the same component/CSS ownership without an explicit integration sequence. Tests and documentation may proceed alongside isolated source work.

## 7. Next implementation gates

### Gate 2C — view maps
- [x] Map Desktop, Mobile portrait and Mobile landscape surface composition.
- [x] Map Detail/Basket coupling, scroll ownership and overlay/focus priority.
- [x] Reconcile session deletion authority with the latest owner refinement.
- [x] Add browser acceptance for retained-session cancellation/single-delete/delete-all isolation, snapshot refresh under active Detail/edited Working State and source-row removal, and Mobile Detail/Basket geometry in portrait/short portrait/landscape. Exact-head CI: [run 50451224882](https://github.com/banjk124-hub/retailos-home/actions/runs/50451224882), 15/15 Data Platform browser tests passed. Geometry artifact: [hamper-phase2b-geometry](https://github.com/banjk124-hub/retailos-home/actions/runs/50451224882/artifacts/17295240939).

### Gate 2D — continuity, session and accessibility regressions
- [x] Snapshot refresh while search is active preserves query and result context (synthetic Seasonal release fixture).
- [x] Snapshot refresh while Detail is active reconciles the selected row without closing/reopening the sheet (synthetic Seasonal release fixture).
- [x] Dirty Working State retains session ID and edited quantity after source update (collection-decision continuity remains to be tested).
- [x] Removed source row becomes explicit unavailable state; employee quantity is not silently discarded.
- [x] Single retained-session deletion and bulk deletion are scoped correctly; active/interrupted checkpoint survives.
- [x] Detail/Basket click interaction and bounded geometry verified on Mobile 390×844, 320×568 and 844×390; no accidental Detail dismissal. Keyboard/focus acceptance remains open.
- [ ] Session/Review nested focus and return; background surfaces are inert.
- [ ] Reduced Motion has no spatial/elastic transition dependency.

### Gate 2E — independent platform presentation migration
- [ ] Migrate one surface at a time using the approved map.
- [ ] Preserve controller identity and Working State across platform switch.
- [ ] Capture before/after screenshots, geometry, computed styles and matched rules.
- [ ] Keep existing behavior until platform-specific composition passes parity and interaction acceptance.
- [ ] Tablet remains review-required.

### Gate 2F — device and whole-experience acceptance
- [ ] Physical iOS Safari and Android Chrome, including keyboard/safe-area/dynamic viewport/camera.
- [ ] Complete ED motion, accessibility and long-content audit.
- [ ] Complete end-to-end Display journey and PCR-01 continuity evidence.
- [ ] Reconcile source, tests, docs and exact-head CI before declaring VS-01B-02 complete.

## 8. Explicit non-goals

This phase does not authorize:
- New Hamper business entities, server commit, stock reservation/decrement or POS integration.
- Supabase business writes, schema/RPC/RLS/Realtime changes or cross-device Working Session sync.
- A new global Journey destination, new Hamper Kit landing or second Dock.
- Tablet product support.
- Production deployment or merge of PR #393.
- Blanket CSS cleanup or a visual redesign unrelated to the mapped acceptance gaps.
\n\n### Phase 2D verified evidence — 2026-12-19\n\n- Exact head: 246f5d2edf1e0bd8b88e56a081dac3e4882b48b4.\n- CI: [50451224882](https://github.com/banjk124-hub/retailos-home/actions/runs/50451224882) — SUCCESS.\n- Data Platform Playwright: 15/15 passed, including the two Desktop/Mobile journey tests, retained-session deletion isolation, snapshot refresh with active Detail and dirty Working State, and Detail/Basket mobile composition.\n- The first Detail geometry attempt sampled the 260ms entrance translateY before it settled; the fixture now waits for the entrance animation to finish before measuring. No CSS/UI change was required for that timing artifact.\n- These are Chromium synthetic fixtures. They do not close actual Seasonal snapshot validation, focus/keyboard, Reduced Motion, physical iOS/Android or independent platform composition.\n

## 9. Phase 2E.1 — Basket platform composition

- `DisplayHamperBasket` now receives the resolved `RetailPlatform` from the workspace controller.
- Desktop keeps the anchored dock composition. Mobile uses an explicit dock + sheet composition with its own bounded container, safe-area positioning and short-height allocation. The Tablet path remains explicitly diagnostic and is not labeled Desktop.
- Working Lines, quantity/price/stock/collection projections, total calculation, review callback, session ownership and persistence remain in the shared controller/domain path. No duplicate Basket state or second calculation was introduced.
- Shared interaction behavior remains centralized: expand/collapse, inert panel state, Escape ownership, quantity changes, remove feedback, collection resolution and Review handoff.
- Browser acceptance now asserts the platform-specific DOM structure as well as the existing Desktop/Mobile journey and geometry checks.
- Exact-head CI [50453416500](https://github.com/banjk124-hub/retailos-home/actions/runs/50453416500) passed on `848ba2e536c9da4b435dc90e84615cd870393f5e`: TypeScript/build, preflight, Cloudflare worker tests, responsive/runtime evidence and Data Platform browser suite. Data Platform Playwright: 15/15 passed.
- Geometry evidence: [hamper-phase2b-geometry artifact](https://github.com/banjk124-hub/retailos-home/actions/runs/50453416500/artifacts/17295379810).
- Scope limitation: this is the first platform-owned Basket shell migration, not the completion of all Basket visual refinement or the entire Phase 2E. Actual iOS/Android, keyboard/focus, Reduced Motion and long-list stress acceptance remain open.


## 10. Phase 2E.2 — Product Detail geometry and ED-04 reconciliation — 2026-12-19

Implementation: [PR #396](https://github.com/banjk124-hub/retailos-home/pull/396).

- **ED-04A — Dynamic Detail geometry:** Mobile Detail Sheet hugs its content while short, stays bottom-anchored and safe-area bounded, and uses the existing Detail scroll owner when content exceeds available height. Tests cover disclosure collapsed/expanded across portrait, narrow portrait and landscape.
- **ED-04B — Disclosure motion/context:** secondary metadata is progressively disclosed; intrinsic-height, opacity and translation motion is used where supported. Reduced Motion disables animation/spatial movement. Switching the selected product row resets the disclosure to closed.
- **ED-04C — Availability feedback:** the Add control itself communicates unavailable snapshot, ambiguous identity, unknown stock and zero stock through contextual icon/label/disabled/accessibility state. The persistent warning panel and obsolete panel CSS were removed. Add business guards are unchanged.
- Desktop Detail remains a distinct platform composition; shared product facts, stock/identity semantics and Add eligibility remain common. Basket composition and Working State ownership are unchanged.
- Exact-head CI [#4501](https://github.com/banjk124-hub/retailos-home/actions/runs/50513626633) passed on `6e5cd84ec59f0fa1c9ea4bf2e60adabdd15501d5`, including preflight, TypeScript/production build, Cloudflare Auth/Data Worker tests, responsive/runtime evidence, IndexedDB/recovery tests and Hamper geometry evidence.
- This closes the automated ED-04A/B/C implementation checks only. Physical iOS Safari/Android Chrome, VoiceOver/TalkBack, complete keyboard/focus and owner visual acceptance remain open. Tablet remains review-required.
- No production deployment, database/data-contract change, Working State schema change or business-rule change is included.


## ED binding correction — availability status versus Add eligibility (2026-12-25)

The earlier ED-04C statement that unknown/zero stock disables Add is superseded. Availability is communicated by the stock status itself; Add remains enabled for positive, zero, negative and unknown stock when source identity is unambiguous. The action is disabled only for missing/unresolvable source or ambiguous identity. Review must later require explicit snapshot-bound acknowledgement for shortage/unknown stock. This correction does not imply physical collection or reservation.
