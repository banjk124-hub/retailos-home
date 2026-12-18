# HMP-VS-01B-02 — Display Workspace & Giỏ Hamper

**Status:** DESIGN SPECIFICATION + INTERACTIVE PROTOTYPE — refined for preliminary owner inspection; not accepted for runtime implementation.  
**Parent:** HMP-VS-01A (owner accepted); HMP-VS-01B-01 (discovery exploration).  
**Capability:** Hamper trưng bày (Display).  
**Scope:** Existing Display Spotlight → Display workspace → product discovery/detail/add → Giỏ Hamper compact/expanded → explicit session recovery → return to Hamper Kit.  
**Prototype:** [Open the interactive prototype](./VS-01B-02-prototype.html).  
**Prototype boundary:** local mock data and client-only interactions. It does not read Seasonal Derived Cache, persist IndexedDB Working State, invoke the camera/scanner engine, commit a Hamper or write to Supabase.

## 1. Purpose and decision

This specification resolves the Display workspace composition and the operational basket interaction left open by VS-01B-01.

The employee must be able to search, inspect and add products continuously without moving between a Catalog tab and a separate Composition tab. The selected composition remains available as a **single Giỏ Hamper View with two presentation states**:

1. **Compact:** a small, persistent summary that appears after the first product is added and exposes item count, unit count and applied total.
2. **Expanded:** the same view opens to reveal the existing composition content—product lines, applied unit prices, quantities, line totals, stock/collection conditions and total/review action.

Compact and expanded are not separate data stores, tabs, routes or business objects. They are two presentations of one basket state. The product detail Bottom Sheet remains a separate surface and takes interaction priority.

This is the selected direction for the prototype, not owner acceptance of the final visual or runtime implementation.

## 2. Fixed scope and source-of-truth boundaries

### 2.1 Preserve the existing entry

- Preserve the implemented Seasonal → Hamper Kit transition, the existing Hamper Kit landing/workspace and its visual language.
- Start from the existing **Hamper trưng bày / Display capability Spotlight** inside Hamper Kit.
- Demonstrate Spotlight activation into the Display workspace and a return to the same Hamper Kit context, restoring the originating card/focus/scroll position.
- Do not create another launcher, a new Hamper entity, a second Hamper Kit landing or a global Journey destination.
- Keep the Display interior task-authored while maintaining visual continuity with the existing Hamper Kit experience.

### 2.2 Business/data truth

VS-01A remains authoritative for product discovery, source fields, applied-price interpretation, stock and collection rules, Working State, explicit commit intent and the no-auto-resume rule.

- Product source: Seasonal Derived Cache consuming `ton-gia`; Display owns its derived projection.
- Search accepts relevant source-derived recognition fields and preserves query/result context when detail opens and closes.
- Barcode scan uses the existing shared scanner engine and resolves to the same Product Detail surface. This prototype does not emulate camera access.
- Product Detail remains a Bottom Sheet with useful product context, stock, price interpretation, quantity and explicit Add action.
- Basket total is `Σ(applied unit price × quantity)`; no fee is added.
- Ordinary numeric program price: show **Giá chương trình**, strike through valid regular price and show discount only when both values are valid comparable unit prices.
- Special/non-unit offer: apply only the safe regular unit price and show the source condition as a note. Do not invent unit economics, discount percentage or gift value.
- Stock zero blocks a new add. Product detail may still explain the stock/offer state; the Add action is unavailable.
- Committed Hamper state is outside this prototype. Nothing is committed by opening, adding, resuming or reviewing.

### 2.3 Display-owned price projection

The Display feature consumes a typed interpretation produced by its own price parser. The UI must not re-parse the source display-price text or infer a price type from raw text.

The logical projection must retain, at minimum:
- Exact raw display-price text for traceability and parser reprocessing.
- Price interpretation/type: ordinary numeric program price, regular numeric fallback, standalone numeric CLEAR, special/non-unit or conditional offer, or unresolved.
- Safe applied unit price, nullable when no valid unit price can be established.
- Regular/reference unit price when valid and comparable.
- Special promotion/condition note, when present.
- Discount percentage/strike-through eligibility, only when both values are valid ordinary numeric unit prices and the program price is lower.
- Seasonal row identity, source snapshot/input identity and parser version.

Apply the owner-approved price rules in `OWNER_DECISIONS_AND_NEXT_PLAN.md` §2.2 and VS-01A §6. A special offer uses a safe regular unit price where one exists and retains the offer as a note; it must never be converted into invented unit economics or a discount. A standalone CLEAR price is usable only when its unit-price meaning is unambiguous. Otherwise the line remains unresolved.

Search Result, Product Detail, Giỏ Hamper and Session Switcher must consume the same typed projection. If any selected line has no safe applied unit price, do not display a partial sum as the complete Hamper total. Show an explicit unresolved-total state and the affected line; the employee may retain the line as unresolved, but review/commit cannot imply a valid total or successful completion.

## 3. Information architecture

| Layer | Surface | Responsibility | Lifecycle |
|---|---|---|---|
| Existing host | Hamper Kit | Capability context and entry/return origin | Existing implementation; preserve |
| Page/View | Display workspace | Product discovery and ongoing work | Fresh workspace on normal entry |
| Inline region | Search + result list | Find and identify candidate products | Retain query, result scroll and focus |
| Overlay | Product Detail Bottom Sheet | Inspect one product and choose quantity/Add | Exclusive high-priority detail surface |
| Persistent View | Giỏ Hamper compact | Show basket awareness without taking over discovery | Appears only after first line exists |
| Persistent View | Giỏ Hamper expanded | Inspect and edit the same basket | Expands from compact; no tab switch |
| Overlay | Session Switcher | Explicitly choose a saved local Working Session | Open only on employee action |
| Overlay | Review / exit decisions | Explicitly review or leave meaningful work | Existing business/commit gates remain |

The **Giỏ Hamper** label replaces all user-facing uses of “Composition” in this capability. “Composition” may remain in internal source names only where renaming is not part of this design slice.

## 4. Workspace composition by platform

### 4.1 Desktop (wide)

- Keep product discovery as the primary, broad working column.
- Use the remaining right-side area for a compact Giỏ Hamper dock when a basket exists. It should read as a secondary operational surface, not a competing page.
- The dock begins in compact state. Expanding it reveals the line list and review footer in the same anchored region; it must not replace the discovery column or introduce a new route/tab.
- Maintain a stable visible total while compact. Expanded line list owns its own scroll region; total and primary review action remain visible.
- Product Detail is a centered/lower anchored sheet or modal-sheet composition sized to its content and viewport. It owns focus while open.

### 4.2 Tablet / medium width

- Preserve the discovery-first layout; do not force a narrow two-column split.
- Giỏ Hamper uses a compact bottom/edge dock sized to the available viewport. It expands as a bounded overlay/anchored panel, not a full-page mode.
- Ensure expanded basket and detail sheet never compete for the same interaction layer.

### 4.3 Mobile

- Product discovery remains the main continuous page. There are no Catalog/Composition tabs and no bottom navigation toggle between them.
- After the first successful Add, show a compact **Giỏ Hamper** rail above the safe-area/home-indicator region. It contains: basket icon, item count, unit count, applied total and an expand affordance.
- The compact rail is intentionally short and must not cover the search field, result actions, keyboard input or system safe area. The result list reserves appropriate bottom space.
- Tap the rail or swipe upward on its grab affordance to expand. The expanded view grows from the same rail and reveals basket lines. It is bounded by viewport height; only the line list scrolls. The total/review footer remains visible.
- Tap “Thu gọn” or swipe downward to return to compact. The compact rail remains available while the basket is non-empty.
- Do not use a full-screen tab switch, route transition or second composition page.

### 4.4 Detail-sheet collision policy

There is one active expanded operational surface at a time.

- If Giỏ Hamper is expanded and an employee opens a product result, collapse the basket before presenting Product Detail.
- Product Detail sits above the compact basket layer and owns focus, scroll lock and Escape/back dismissal.
- While Product Detail is open, the compact basket may remain visually underneath where geometry permits, but it is inert and must not compete for gestures or focus.
- The compact Giỏ Hamper remains visibly present while Product Detail is open. It is re-anchored to the upper boundary of the Bottom Sheet (outside the sheet's content area and outside the dimmed backdrop), rather than being left underneath the scrim. This is a compact context rail, not a second modal.
- While Product Detail is open, that compact rail is inert: no click, swipe, keyboard focus or accessibility action may expand/edit the basket. Product Detail owns the active focus, scroll lock and gesture layer. The rail may provide visual context (line count, units, applied total or unresolved-price status) but cannot cover Product Detail content or controls.
- On detail dismissal, return the compact rail to its normal anchor. Restore the previous expanded presentation only if the basket still exists and the return geometry is valid; otherwise remain compact.
- If a product is added from detail, close detail, reconcile the basket once, update the compact rail and provide localized add feedback. Do not replay the Page entrance. Adding from Detail settles in compact state; it does not reopen the basket automatically.
- A drag beginning inside the detail sheet belongs to the detail sheet; a drag beginning on the basket grab handle belongs to Giỏ Hamper. Never let one gesture control both.
- On Desktop and Tablet, use the same principle: keep the compact summary at the visible edge immediately outside the active detail surface; never let the scrim obscure it or let it overlap the sheet's interactive content.

## 5. Giỏ Hamper interaction contract

### 5.1 Compact state

Required content:
- Label: **Giỏ Hamper**.
- Distinct count: number of product lines and total units (do not conflate them).
- Applied total, formatted in VND.
- Clear affordance and accessible name to expand.
- A concise issue indicator only when an actual line needs employee action (e.g. unresolved price or collection decision). Do not show background refresh status.
- During Product Detail, preserve the same compact content in a context rail just above the sheet boundary; it becomes inert and cannot receive gestures or focus.
- Show the applied total only when all selected lines have valid applied unit prices. Otherwise replace the numeric total with a truthful unresolved state such as **Chưa đủ dữ liệu giá**, and show an issue indicator. Never show a partial sum as if it were the complete total.

Compact state must not show a miniature, unreadable list of all products. The total and counts are the purpose of this state.

### 5.2 Expanded state

- Reuse the same selected lines and derived values as compact state.
- Each line presents product name, applied unit price (or an explicit unresolved label), quantity controls and line subtotal (or unresolved status).
- Present regular/program comparison and promotion condition only where the parser's typed projection says it is valid.
- Present unresolved price, missing source, ambiguity or collection resolution as a specific line-level business condition.
- If one or more lines have unresolved applied price, withhold the complete numeric total and show the number of affected lines; do not silently treat null as zero.
- Keep the total/total-state and primary “Rà soát giỏ” action visible; line list scrolls independently.
- Quantity changes update only the affected line subtotal and total with local, causal feedback.
- Removing a line uses an exit transition on that line, then recalculates count and total. Do not animate the whole dock.
- Empty state is not a persisted basket/session. If all lines are removed, the Giỏ Hamper view retracts and the workspace returns to its empty state.

### 5.3 State ownership

Compact and expanded are view state over the same Display-owned Working State. There must be one source of truth for lines, quantities, price and totals. Do not create a second Composition model, duplicate persistence or derive totals separately in the two presentations.

## 6. Session lifecycle and Session Switcher

Session Switcher is a dedicated explicit recovery control in the Display header. It is not part of Giỏ Hamper and does not create a Draft Library or new business entity.

### 6.1 Lifecycle

1. Normal entry creates an **empty workspace**, not a saved session. Do not allocate/persist a durable session identity merely because the View mounted.
2. The first successful product add creates the local Working Session identity and makes it eligible for local persistence.
3. A session with zero lines is not listed in Session Switcher.
4. Multiple non-empty local Working Sessions may coexist for the same authorized employee/device scope. Only one is active in the workspace at a time.
5. Starting a fresh workspace must not clear or overwrite any older saved session.
6. Returning to a saved session requires an explicit employee selection. No automatic resume on Display entry.
7. A non-empty active session is not silently retained as recoverable work when the employee is about to leave Display, return to Hamper Kit, start a fresh workspace or switch to another saved session. Present an explicit decision: **Giữ phiên để tiếp tục**, **Bỏ phiên đang làm**, or **Ở lại**. This applies VS-01A §§3 and 8 to the multi-session model.
8. **Giữ phiên để tiếp tục** persists the current non-empty session and makes it eligible for Session Switcher. Verify the saved record before completing navigation/switch. If persistence or read-back fails, keep the employee in the current session and explain the local-work limitation.
9. **Bỏ phiên đang làm** discards only the current active work after the employee's explicit choice. It must not delete or overwrite any other saved session. If the active session was opened from a saved session, preserve that saved version unless the employee has explicitly saved the current edits.
10. **Ở lại** cancels the exit/switch and returns to the current workspace unchanged.
11. Selecting an older session restores that exact session and reconciles its lines against the current Display source projection without silently changing employee intent.
12. Removing the last line returns the workspace to empty and removes that session from the recoverable Working Session list according to the persistence contract; it must not leave an empty “old session”.

### 6.2 Session list presentation

Only sessions explicitly retained by the employee are listed. Each row may show only verified metadata:
- Session label or system-generated short identifier (no rename requirement).
- Last-updated time.
- Product-line count and total units.
- Applied total, only when every line has a valid applied unit price; otherwise show a truthful unresolved-price state.
- Derived operational status, such as **Đang làm** or **Cần xác nhận gom hàng**. Do not invent a status that is not supported by actual Working State.
- Source-change or unresolved-price indicator only when a concrete line needs action.

Do not add rename, duplicate, share, archive or manual delete actions in this slice. Do not describe local Working State as a committed Hamper.

### 6.3 Migration requirement

The current implementation stores a single Working State keyed by `userId`, and its fresh-session path clears that state. The target contract must support multiple session identities without data loss.

- Introduce a versioned IndexedDB schema/key strategy that can address a Working Session independently (e.g. scoped owner + session ID).
- Migrate the existing non-empty user-scoped record into one recoverable session without discarding its lines, timestamps, source identity or collection state.
- Make migration idempotent and recoverable; retain the old record until the new record has been read back and verified.
- Empty legacy records must not become saved sessions.
- Treat a successfully migrated non-empty legacy record as one saved/recoverable session, but never auto-resume it on normal Display entry.
- This section defines lifecycle and safety requirements only. It does not prescribe a specific IndexedDB database/store/key name or authorize the migration implementation.
- Do not claim cross-device synchronization; this is local Working State only.
- No Supabase schema/RPC/RLS/Realtime write is implied.

## 7. Product Detail and basket choreography

| Trigger | Immediate response | Follow-through | Return behavior |
|---|---|---|---|
| Select result | Result receives pressed feedback; detail surface enters | Focus moves into detail; body scroll locks | Restore query, scroll and result focus |
| Add product | Add control acknowledges once | Detail exits; basket count/total updates; compact rail appears or morphs | Discovery remains at same query/scroll |
| Add duplicate product | Existing line increments | Affected quantity/subtotal and total update | No duplicate line |
| Expand basket | Compact rail grows from its own anchor | Header, lines and footer reveal in semantic order | Discovery remains mounted and stable |
| Collapse basket | Line region retracts toward compact summary | Counts and total remain visible | Same basket state |
| Change quantity | Only affected quantity/subtotal responds | Total transitions to the new valid value | No full-panel replay |
| Remove line | Line exits locally | Remaining lines reflow; total updates | If last line removed, dock retracts |
| Open detail while expanded | Basket collapses first; compact summary re-anchors above the sheet | Detail sheet owns focus and gestures; compact summary is visible but inert | No scrim occlusion or gesture/focus collision |
| Open Session Switcher with active work | Retention decision appears first | Employee chooses keep, discard or stay | No silent persistence/discard |
| Open Session Switcher with empty workspace | Dedicated overlay enters | Only explicitly retained non-empty sessions are listed | Close returns to same workspace state |
| Select saved session | Current work is safely persisted first | Selected session loads and reconciles | No implicit commit |

## 8. Interaction and motion decision matrix

Motion is part of the interaction contract, not decoration. Each element/property has one clear writer and a defined cancellation/settle path.

| Element/state | Motion decision | Trigger and intent | Reduced-motion behavior |
|---|---|---|---|
| Existing Spotlight → Display | Preserve current WAAPI FLIP ownership | Existing card becomes the workspace origin | Existing reduced-motion focus handoff |
| Display content reveal | Feature-local reveal choreography; restrained, grouped | Begins after accepted workspace entry, independent of data refresh | Direct settled presentation |
| Search results | Local crossfade/position settle on query-result replacement; preserve scroll | Query changes, no whole-page replay | Immediate replacement |
| Product Detail | Sheet entrance/exit with backdrop; one owner for transform/opacity | Product selected / detail dismissed | Immediate visibility and focus handoff |
| Add feedback | Product/detail acknowledgement plus localized basket count/total morph | Successful add only | Immediate count/total update |
| Compact → Expanded | Container geometry morph from compact anchor; inner content reveals in short semantic groups | Tap or upward gesture | Instant expanded state |
| Expanded → Compact | Reverse geometry morph; content retracts before container settles | Tap/downward gesture | Instant compact state |
| Quantity/total | Number transition or brief emphasis on affected values only | Valid quantity change | Immediate text update |
| Remove line | Local line collapse/fade, then list reflow | Employee removes a line | Immediate removal |
| Session Switcher | Modal/sheet enter/exit; status rows appear with restrained stagger | Explicit open/close | Immediate presentation |
| Price/source reconciliation | Animate only affected price, line subtotal and total after valid Feature reconciliation | Valid changed projection; not raw background event | Immediate values; no animation |
| Collection resolution | Local state morph and line feedback | Employee confirms collected/reference-only | Immediate truthful state |

**Engine ownership**
- Preserve the existing Hamper Kit Spotlight FLIP choreography and existing navigation owner.
- Use the existing scanner engine; scanner presentation remains feature-local.
- Use CSS for stable surface styling and simple transitions; use WAAPI or the existing motion primitive for geometry morphs requiring explicit interruption/reverse control. The prototype's CSS animation is illustrative, not a production engine mandate.
- Do not let CSS and WAAPI both write `transform` or `opacity` on the same live element at the same time.
- Basket expansion/collapse owns the basket container geometry; inner content owns only its reveal/opacity/clip treatment. Detail sheet owns its own transform and focus lifecycle.
- All timelines must be interruptible, cancel cleanly on unmount/navigation, settle to authoritative state and respect Reduced Motion.

## 9. Visual and content direction

- Continue the Hamper Kit's seasonal premium material language: warm paper/ivory, deep wine red, muted brass/gold, restrained grain/depth and precise edge treatment.
- Display's operational workspace is lighter and more legible than the Hamper Kit landing. Do not copy the full-screen dark landing treatment into every internal surface.
- Use the RetailOS semantic typography roles and Be Vietnam Pro UI family for operational text. Serif may remain a limited seasonal ornament, not a substitute for page/section/body roles.
- Maintain a compact hierarchy: page title, section title, product name, applied price, supporting metadata. Do not enlarge all headings indiscriminately.
- Touch controls should meet the existing accessibility/touch-target contract; dense metadata may be compact but must remain readable at 360–390px.
- Avoid gradients and glass effects as default decoration. Use surface contrast, spacing, type and meaningful depth to establish hierarchy.
- Vietnamese labels are authoritative in the user-facing UI: **Giỏ Hamper**, **Giá chương trình**, **Giá thường**, **Giá áp dụng**, **Rà soát giỏ**, **Phiên làm việc**.

## 10. PCR-01 data-to-experience contract

ED owns the complete interaction, navigation, composition, feedback and motion model. PCR-01 constrains source truth, freshness, Working State continuity and when data-backed content may update.

- Read the current valid Display Feature Cache/projection immediately; preserve last-known-good content.
- Background Snapshot and Feature Cache processing remains silent. Do not create a sync badge, loading banner, progress bar or toast for cache refresh.
- Source changes are reconciled by the Display feature against its own projection and current Working State.
- Keep employee-entered quantities and session identity separate from source-derived product fields.
- Update only affected lines/price/stock/availability/validation regions after valid reconciliation. Never reset the workspace or replay page entrance.
- A price/stock change that materially affects a current operation receives localized, actionable feedback. Do not surface internal pipeline errors.
- Opening Display, opening detail, expanding Giỏ Hamper or selecting a session is navigation/interaction; none waits for background data refresh.
- Compact and expanded basket values must be projections of the same valid Feature state. Do not compute a second independent total in presentation.
- No fake scanner, catalog freshness, collection confirmation, commit or remote persistence is permitted in the production implementation.

## 11. Accessibility, input and platform behavior

- All buttons have semantic names; compact basket announces item count and total to assistive technology.
- Basket expand/collapse exposes `aria-expanded` and controls a labelled region.
- Drag/swipe is optional enhancement only; tap/click and keyboard activation must provide the same operation.
- Keyboard: Enter/Space activates; Escape closes the topmost overlay or collapses the expanded basket when no higher overlay is open; focus returns to the invoking control.
- Product Detail and Session Switcher trap focus only while modal; close restores focus to the originating product/session control.
- While Product Detail is modal, the compact context rail is excluded from keyboard interaction and cannot steal focus; its visual presence must not be represented as an active control.
- Preserve visible focus, logical reading order, 44px-class touch targets, contrast and reduced-motion behavior.
- Do not rely on color, motion or gesture alone to communicate session/price/stock status.
- Validate iOS Safari and Android Chrome safe areas, dynamic viewport, overscroll, keyboard, camera overlay and touch gesture arbitration on real devices. Desktop Chromium simulation is not physical-device evidence.

## 12. Prototype review guide

Open [VS-01B-02-prototype.html](./VS-01B-02-prototype.html) directly in a modern browser. It starts at a reduced, source-faithful review frame of the existing Hamper Kit capability cards; this is an entry/return test surface, not a proposed redesign of the Hamper Kit landing. Activate the existing Display Spotlight to enter the workspace, then use Back to return to the same card. The prototype uses representative sample data and demonstrates:
1. Existing Hamper Kit → Display Spotlight → Display workspace → return to the same card.
2. Search and open Product Detail.
3. Add one or more products; observe the Giỏ Hamper compact view appear only after the first add.
4. Tap the compact view or swipe its handle upward to expand; change quantity and inspect the total.
5. Open another product while the basket is expanded; the basket collapses and the compact summary remains visible at the upper edge of Product Detail, outside the dimmed backdrop.
6. Close Product Detail; the compact summary returns to its normal anchor and the previous basket presentation is restored only when valid.
7. Open Session Switcher with active work; explicitly keep, discard or stay before proceeding. Then choose a prior non-empty saved session or start a fresh empty workspace.
8. Inspect numeric program pricing, regular fallback, standalone CLEAR, special-condition and unresolved-price examples. Unresolved price must not be silently priced or included as a complete total.
9. Inspect a zero-stock product; it cannot be newly added.

The prototype is a behavior/visual exploration artifact, not a data or persistence test. Its sample values are illustrative and must not be used as production price fixtures.

## 13. Acceptance gates before runtime implementation

### Experience / workflow
- [ ] Existing Hamper Kit entry and landing remain unchanged.
- [ ] Display Spotlight opens the Display workspace and Back restores the same Hamper Kit context.
- [ ] No Catalog/Composition tabs or separate basket page remain.
- [ ] Giỏ Hamper compact appears only after the first successful add.
- [ ] Compact view clearly shows line count, unit count and applied total.
- [ ] Tap and swipe expand the same basket; keyboard operation is equivalent.
- [ ] Expanded view edits the same Working State and keeps total/review action visible.
- [ ] Detail sheet and expanded basket never compete for gestures/focus.
- [ ] Compact Giỏ Hamper remains visibly re-anchored above Product Detail, outside the scrim and sheet content; it is inert while detail is modal.
- [ ] Adding from Product Detail settles into compact state without re-expanding the basket.
- [ ] Search query, result scroll and focus survive detail/add/return.
- [ ] Leaving/switching from non-empty active work requires explicit keep/discard/stay; save/read-back failure blocks navigation.
- [ ] Session Switcher lists only explicitly retained non-empty sessions and requires explicit selection.
- [ ] Starting fresh never deletes another session; empty workspace is not persisted.
- [ ] Price, promotion and stock states follow VS-01A and parser output.
- [ ] Search, Detail, basket lines, totals and session rows use one typed Display price projection; raw text is never reparsed by presentation.
- [ ] Any unresolved applied-price line prevents presentation of a complete numeric total and is surfaced at line level.

### Engineering / PCR-01
- [ ] IndexedDB migration preserves a non-empty legacy Working State and is idempotent.
- [ ] Multiple session records coexist under the correct user/device scope.
- [ ] Session switching persists current state before changing active session; failed save blocks the switch.
- [ ] Source reconciliation preserves Working State and updates only affected projections.
- [ ] No background refresh progress UI or false completion feedback.
- [ ] Motion has one writer per animated property, cancellation/reverse/settle and Reduced Motion path.
- [ ] Semantic tests cover session lifecycle, add/quantity/remove, sheet collision and focus return.
- [ ] Playwright checks representative 360/390/430px mobile, tablet and wide desktop layouts.
- [ ] Real iOS Safari and Android Chrome checks cover safe-area, touch gestures, keyboard, scanner lifecycle and motion.
- [ ] CI passes on the exact proposed implementation head.

## 14. Explicit non-scope and authorization boundary

This artifact authorizes **design review and prototype evaluation only**. It does not authorize:
- Runtime UI refactor or migration.
- Supabase schema/RPC/RLS/Realtime changes.
- Remote persistence, cross-device sessions or shared Draft entities.
- Stock reservation/decrement or POS behavior.
- Scanner engine replacement or camera behavior changes.
- Production changes, deployment or merge.

Owner acceptance of this specification/prototype is the gate before the next implementation slice. Any separate prior runtime authorization must be reconciled with this explicit design gate; the runtime should not be treated as visually/interaction-approved merely because it exists or its CI passed.

## 15. Evidence and provenance

- Repository baseline audited: DEV `main` at `1dc0d3b7fd54f1333bb3ae26672bf4740f9ca167`.
- Existing entry/motion source: `HamperKitWorkspace.tsx`, `HamperKitWorkspace.css`.
- Existing Display runtime inspected: `DisplayHamperWorkspace.tsx`, `display-hamper-workspace.css`, `displayHamperData.ts`, `displayPriceParser.ts`.
- Existing ED authority: `docs/experience-design/README.md`, `WORKFLOW.md`, `EXPERIENCE-ENGINE.md`, `ED-ENGINEERING-TREE.md`, `QUALITY-GATES.md`.
- Existing data/experience authority: `DS_01_TYPOGRAPHY_BRAND.md`, `PS_02_PRESENTATION_GRAMMAR_GEOMETRY.md`, `PS_05_TYPOGRAPHY_ICON_COMPOSITION.md`, `PCR_01_PROGRESSIVE_CONTENT_REVEAL.md`, `VS-01A-DISPLAY-DISCOVERY.md`, `OWNER_DECISIONS_AND_NEXT_PLAN.md`, `PCR01_DATA_ARCHITECTURE.md`, `HMP-RD-04-ARCHITECTURE-GATE.md`.
- No external design source was copied. This is a repository-grounded, feature-local prototype direction.

## 16. Decision log

| Decision | State | Basis |
|---|---|---|
| Existing Hamper Kit entry/landing preserved | Fixed | Owner decision and source audit |
| One discovery workspace; no Catalog/Composition tabs | Fixed | Owner direction |
| Giỏ Hamper is one View with compact/expanded states | Proposed in this spec; owner direction confirmed | Owner clarification 2026-12-18 |
| Compact basket appears only after first add | Fixed | Empty workspace is not a session |
| Product Detail has priority over expanded basket; compact remains visible at the sheet boundary | Refined interaction contract for preliminary review | Avoids bottom-sheet collision without hiding basket awareness |
| Multiple local Working Sessions with explicit selection and keep/discard/stay retention gate | Fixed lifecycle requirement; storage migration remains to implement | VS-01A §§3/8 and Owner Decisions §18 |
| Typed price projection and unresolved-total behavior | Required presentation contract; implementation schema remains open | VS-01A §6 and Owner Decisions §2.2 |
| Desktop/tablet/mobile compositions | Proposed | ED source audit and prototype |
| Motion engine implementation | Open to engineering selection | ED Engineering Tree |
| Runtime implementation | Not authorized by this artifact | Prototype/ED/PCR-01 acceptance gate |
