# HMP-VS-01B-02 — Display Workspace & Giỏ Hamper

**Status:** CANONICAL EXPERIENCE SPEC; runtime baseline includes PR #390 and PR #391 on restored main. Full ED audit, Desktop/Mobile presentation ownership, Detail/Basket interaction, Session Switcher behavior and owner/device acceptance remain open. PR #391 added retained-session deletion actions that diverge from §6.2's no-manual-delete rule; see the Phase 0–1 reconciliation report. 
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

This is the selected workspace direction. PR #390 is an implementation and comparison baseline, not proof that every ED behavior has been owner-accepted. The latest requirements in §17 supersede narrower motion or Dock assumptions elsewhere in this document.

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
- Stock zero/negative or unknown does not by itself block Add: an employee may select the product as planned demand despite an availability exception. Keep the snapshot state visible in Product Detail/Add feedback and carry it into Review for explicit acknowledgement. Ambiguous identity or a missing/unresolvable source row still blocks selection.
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
9. Inspect a zero-stock product; Add remains available for planned demand and displays the availability exception. Review requires acknowledgement before commit.

The prototype is a behavior/visual exploration artifact, not a data or persistence test. Its sample values are illustrative and must not be used as production price fixtures.

## 13. Acceptance gates for runtime and owner-experience closure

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

## 14. Scope and authorization boundary

The owner explicitly authorized the existing Display runtime implementation in PR #390. This supersedes the historical prototype-only authorization wording. PR #390 is an implementation and review baseline, not blanket acceptance of all motion, responsive behavior or price presentation.

This slice does not authorize Supabase schema/RPC/RLS/Realtime writes, cross-device Working Session sync, stock reservation/decrement, POS behavior, simulated commit success, scanner-engine replacement, Production deployment or merge without separate authorization.

The requirements and remaining gaps in §17 are binding inputs for the next implementation/review pass. CI success is engineering evidence only; it does not close physical-device, ED or owner acceptance gates.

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


## 17. Owner-requested ED, Dock, price and stock reconciliation — 2026-12-18

This section is the current change-control baseline. **Implemented** means source code exists, not that the owner accepted it. **Partial / verify** means the code path exists but behavior is not proven. **Open** means further implementation or owner/device verification is required.

### 17.1 ED: complete motion and feedback system

The Display experience must be audited end-to-end. A few WAAPI calls or CSS transitions do not constitute ED completion.

| Motion layer | Required behavior | PR #390 evidence | Status |
|---|---|---|---|
| Host entry | Preserve existing Seasonal → Hamper Kit transition | Existing host transition reused | Preserve / regression-check |
| Spotlight ↔ Display | Same-origin element morph/FLIP in; reverse on exit; preserve card identity, scroll and focus | Existing portal/shared-element entry and reverse close retained | Implemented; device polish open |
| Page/View lifecycle | Parent surface enters first; child content reveals in hierarchy; reverse exit without flash/reset | Existing reveal attributes and portal lifecycle; local result reveal | Partial; full choreography audit open |
| Product Detail | Result-to-Bottom-Sheet enter/exit, backdrop, content reveal, focus return; no full-page replay | Detail/backdrop WAAPI and focus handling | Implemented; device verification open |
| Dock ↔ Bottom Sheet | Opposing surfaces share vertical space; expanding one makes the other yield; no overlap or hit-test leakage | Desktop reported correct; Mobile defect reported by owner | Open on Mobile |
| Scanner | Overlay enter/exit, scanline, Torch state, focus/press; close respects camera-lease lifecycle | Scanner presentation and Reduced Motion close fallback | Partial; real-device camera verification open |
| Session / Review / Exit | Correct overlay hierarchy, nested modal transitions and focus containment/return | Modal lifecycle and nested Detail → Review focus handling | Partial; full audit open |
| Results/content reveal | New results reveal locally; existing rows do not replay; no layout jump | Per-result reveal and local data-change animation | Partial; sequence/stagger coverage open |
| Basket | Compact/expanded, drag, collapse, remove, quantity and price feedback | WAAPI height/opacity, pointer handle, Escape and local line feedback | Implemented baseline; Dock collision open |
| Data feedback | Price, promotion, stock and collection changes animate only affected values | Local result/detail price, stock and promotion-note WAAPI | Partial; source-change and device review open |

#### Motion choreography

1. **Macro transitions**
   - Entry and exit are a matched pair. The same visual object or continuous surface travels between source and destination; do not replace a morph with an unrelated fade.
   - Parent surface transition precedes or coordinates with child reveal. Heading, search, result list, Dock and secondary controls enter in a deliberate hierarchy, not all at once.
   - Exit reverses the correct layers. Do not expose the underlying page early, flash a full-screen source card, or reset the page before exit completes.
   - Product Detail, Scanner, Session Switcher, Review and Exit Prompt each have their own enter/exit and overlay priority. Nested overlays must not run competing focus traps/backdrops.
   - Returning from an overlay restores View state, query, result position, basket state and focus; it must not replay Display page entrance.

2. **Element reveal and state transitions**
   - Reveal children only after parent geometry is stable. Use short, bounded opacity/translation/scale with intentional sequencing; avoid blanket blur, excessive travel/stagger or decorative motion without meaning.
   - Search-result changes reveal only inserted/changed rows. Source refresh must not replay the page or move the employee's working position.
   - Availability, selected/unselected, expanded/collapsed, added/removed, Torch on/off and issue resolved/unresolved update icon shape/orientation/weight, color and surface treatment coherently.
   - A value change animates at its own location. Price, promotion note, stock, quantity, subtotal and total must not cause unrelated controls or the whole Dock to bounce.

3. **Micro-interaction and physical response**
   - **Focus:** persistent visible focus ring/halo with correct contrast; distinct from hover and preserved through keyboard navigation.
   - **Hover:** restrained elevation/surface/icon response on pointer devices only; never the only feedback.
   - **Press:** immediate bounded compression/sink, then controlled elastic settle on release; no loose or toy-like overshoot.
   - **Hold:** only for actions that genuinely require holding; show progressive visual state and cancel cleanly on pointer exit/cancel.
   - **Drag/swipe:** capture only from designated handle/region; bounded resistance and snap/settle. Detail and Dock gestures never control one another.
   - **Open/close:** icon morph/orientation, elevation and surface state follow real state; reverse motion is interruptible and settles at the latest request.
   - **Toggle/state:** color and icon communicate semantic state using ED tokens, not decoration alone.
   - **Elasticity/physics:** bounded spring-like easing for direct manipulation; calmer deceleration for exits. Keep a consistent physical character across the same surface.
   - **Reduced Motion:** preserve state and information hierarchy while removing spatial travel, elastic movement, scanline and non-essential interpolation. No action depends on animation to complete or be understood.

4. **Feedback without layout-breaking text**
   - Transient feedback is local and visual: icon morph (e.g. plus → check), short controlled scale/settle, semantic color transition, value tick, localized highlight, line exit or disabled state.
   - Do **not** insert toast text, banners, temporary labels, success sentences or inline text that shifts layout or obscures product information.
   - Persistent business information remains visible: promotion conditions, unresolved price, stock, source/identity warnings and collection decisions. These are data, not transient feedback.
   - Accessibility announcements may use an existing live region without visible layout text. Actionable errors remain perceivable and actionable; do not disguise them as success animation.
   - Do not claim haptic feedback where PWA/browser support is unreliable. Visual/tactile-style response must work without device vibration.

5. **Engineering discipline**
   - One writer per animated property at a time; WAAPI and CSS must not fight over transform/height/opacity.
   - Every animation needs cancellation, interruption, reverse/settle and unmount cleanup.
   - Motion follows a real committed UI state change; it must not imply success before the underlying operation succeeds.
   - Reduced Motion comes from the shared preference contract and applies to CSS, WAAPI and JavaScript-timed lifecycle.
   - Use component-owned styles and existing ED tokens/primitives. No broad global overrides or appended patch layers.

### 17.2 Dock and Product Detail — opposing surfaces

Dock and Product Detail Bottom Sheet are two sides of one constrained vertical composition, not independent overlays.

**Required behavior**
- Desktop and Mobile share one interaction contract.
- Expanding Dock makes Bottom Sheet yield/retract to the remaining space; collapsing Dock returns that space. Conversely, when the sheet takes more space, Dock returns to its compact rail. The surfaces push/pull instead of overlapping.
- Gestures are owned by the surface on which they begin. Hit testing must match visible geometry.
- While Detail is open, Dock interaction must not close Detail, navigate to product selection or reset discovery. The user remains in Product Detail context.
- If Dock action is unavailable while Detail owns interaction, Dock must be visibly and semantically inert; it must not look tappable and pass events through to the backdrop.
- On close, restore the previous valid Dock presentation and exact Detail-origin context. Add from Detail closes Detail and settles Dock compact; it does not reopen expanded Dock automatically.

**Current code comparison**
- DisplayHamperWorkspace stores previous expanded state, collapses before opening Detail and restores it on close when valid.
- DisplayHamperBasket renders Dock inside the Detail dialog while Detail is active; detail-context CSS changes its placement.
- The detail-context summary still renders as a button; the panel is made inert based on expanded state while detail-context CSS explicitly displays it. This needs focused interaction/accessibility review and is not proof of a fully inert compact rail.
- Owner reports Desktop behavior is correct but Mobile is not: Dock interaction while Detail is open returns/pushes the interface toward product selection instead of maintaining Detail context and reciprocal Dock/Sheet behavior.
- Mobile Dock ↔ Detail is **not closed** by PR #390. Do not mark complete from Chromium responsive tests alone.

### 17.3 Price presentation — exact source and display contract

Primary interpretation source is Seasonal column **GIÁ BÁN HIỂN THỊ**, exposed as displayPriceRaw. **GIÁ BÁN** is a separate numeric comparison/fallback input (regularPriceRaw), usable only when safe and unambiguous. UI consumes the typed Display projection; it never parses raw text itself.

| Source situation | Required presentation |
|---|---|
| Only one valid price (regular only, standalone CLEAR, or one ordinary program price without safe regular comparator) | Show one price only; do not duplicate it as regular and program |
| Valid ordinary regular + valid ordinary numeric program price, with program lower | Show program price primary; strike regular; show computed discount percentage |
| Regular price + special/non-unit/conditional program (buy X get Y, combo, member/conditional price, bundle/lot, etc.) | Show regular as usable unit price and special program wording as promotion note; no discount percentage or invented unit economics |
| Multiple/ambiguous program amounts or contradictory labels | Do not select arbitrary amount; use safe regular fallback only where parser allows it, retain condition note, otherwise unresolved |
| No safe unit price | Unresolved; never treat null as zero or show complete total |

Implementation comparison:
- displayPriceParser.ts is version 6 and parses displayPriceRaw with a separate regular-price input.
- Parser emits effectiveUnitPrice, regularUnitPrice, discountPercentage, promotionNote and presentation kind: single, discount, special or unresolved.
- Search Result, Product Detail and Basket consume the typed projection. Fixtures cover regular-only, CLEAR, numeric SPOT/THE1, special conditions, ambiguous amounts and unresolved cases.
- Fixtures are engineering evidence, not owner-verified examples from actual Seasonal snapshots. Add real store snapshot examples before accepting price interpretation.
- Confirm the same presentation in Session Switcher and Review; no surface may reconstruct a second price rule.

### 17.4 Stock presentation — replace numeric zero with availability language

- Positive stock in Search Result and Product Detail: **Còn hàng · [snapshot quantity]**.
- Zero or negative stock: **Hết hàng**, never bare 0 as employee-facing availability.
- Null/unknown stock remains a distinct unknown state, never silently available or out of stock.
- Use semantic color plus readable text/icon, not color alone.
- Zero/negative/unknown is an availability exception, not an Add prohibition. Permit selection as planned demand; Review requires explicit acknowledgement before commit. Add does not imply physical collection, stock reservation, decrement or guarantee of live stock.
- Current describeStock()/stockTone() helpers and Search/Detail rendering implement this baseline. Owner visual acceptance and device verification remain open.

### 17.5 Owner review / closure checklist

- [ ] Audit every transition from host entry through Display, Detail, Scanner, Basket, Session Switcher, Review and exit, including reverse transitions.
- [ ] Audit element reveal order after each parent transition and after data/result changes.
- [ ] Audit focus, hover, press, hold where used, drag, elastic settle, open/close, icon morph, semantic color and state feedback on every interactive element.
- [ ] Confirm transient feedback never inserts visible text or shifts layout; persistent business conditions remain visible.
- [ ] Confirm animation interruption, cancellation, reverse/settle, cleanup and Reduced Motion.
- [ ] Fix and verify Mobile Dock ↔ Bottom Sheet reciprocal expansion and hit testing; Dock interaction must not return to product selection while Detail is open.
- [ ] Verify parser fixtures against actual Seasonal GIÁ BÁN HIỂN THỊ and GIÁ BÁN rows, including special and ambiguous programs.
- [ ] Confirm Search and Detail show Còn hàng + quantity / Hết hàng / unknown consistently.
- [ ] Review on physical iOS Safari and Android Chrome; CI/Chromium is not owner/device acceptance.
- [ ] Update this specification and implementation record with observed results; source code alone does not close owner acceptance.

### 18. Owner refinement — Detail/Basket composition, state feedback, linked motion and session access — 2026-12-19

This section extends §17 and is binding for the next Display runtime implementation.

#### 18.1 Detail and Basket are one responsive composition

- In Product Detail, Giỏ Hamper remains visible as a compact rail. The rail must always show the number of product lines/units and the current valid total (or unresolved-total state); it must not disappear merely because Detail owns the foreground.
- The compact rail is an opposing surface to the Detail Bottom Sheet. Expanding the Basket consumes available vertical space and makes the Detail content yield; collapsing it returns that space. Do not create two independently stacked cards with competing shadows or clipped overflow.
- Desktop pointer hover may raise the rail's visual elevation; click expands/collapses it. Mobile uses touch/click and must preserve enough width for count and total simultaneously.
- The Detail dialog must not clip the Basket's visible shadow, focus ring or interactive hit area. Scroll ownership stays explicit: Basket lines scroll inside Basket; product content scrolls inside Detail.
- While Detail is open, Basket interaction cannot dismiss Detail or navigate back to Search. Detail retains focus and gesture ownership except for explicit Basket controls.
- On Detail close, restore the previous valid Basket state. Add from Detail closes Detail and leaves Basket compact.

#### 18.2 Typography and information density

- Remove repeated descriptions and repeated count/total values when one persistent location already communicates the same fact.
- Compact rail owns the always-visible line count, unit count and total/unresolved state. Expanded Basket must not repeat the same summary in a second footer block.
- Product identity appears once per information hierarchy. Do not repeat source identity in both identifier chips and metadata unless the second occurrence adds a distinct fact (e.g. source update timestamp).
- Keep persistent operational information: promotion conditions, unresolved price, stock, source/identity warning and collection decision. Reduce decorative eyebrow/metadata before reducing business facts.

#### 18.3 Availability feedback belongs to the Add component

- Do not append separate paragraphs below Add for ordinary persistent product availability states.
- The Add component owns its semantic states: available, availability exception (zero/negative/unknown snapshot), identity requires resolution, and source row no longer exists. Availability exceptions remain selectable as planned demand; unresolved identity/source rows remain unavailable for selection.
- State is expressed by button availability, icon, semantic surface/color and a concise persistent inline state within the Add component. Availability exception changes the label/feedback but does not disable Add; unresolved identity/source row disables Add. It must not be a transient toast or layout-breaking system notice.
- Stock remains snapshot-only. Zero/negative/null is an availability exception but does not block Add for planned demand; Review requires acknowledgement before commit. Never treat null as zero or as available.

#### 18.4 Linked motion choreography

- Detail content reveals after its parent sheet has established geometry; individual identity, price, stock, promotion and action elements have localized entrance and data-change feedback.
- A successful Add is one connected sequence: Add control confirms the accepted action, Detail exits, a new Basket appears if absent, the new line enters, quantity settles and the summary total updates. If the line already exists, animate the quantity/value change rather than presenting a duplicate row.
- Creating the first Basket is a distinct transition from adding to an existing Basket. No animation may imply Add before the state update is accepted.
- Removing a line reverses the local line presentation and updates the summary; total and count changes animate at their own locations.
- Keep one animation writer per property; cancel/reverse/settle on interruption; cleanup on unmount; honor shared Reduced Motion.

#### 18.5 Working Session access and deletion

- Move Session access to the circular Gift with care seal. A badge shows the count of retained sessions plus any interrupted session; the control opens a contextual dropdown/popover (Mobile may use a bottom-anchored sheet).
- List retained sessions with explicit resume and delete actions. A single-session delete affects only that retained session.
- “Delete all retained sessions” deletes all records in the retained-session store for the current scope in one IndexedDB read-write transaction. It must not delete the active Working State checkpoint or an interrupted working session.
- The active/interrupted session remains governed by the existing keep/discard/stay flow. Do not conflate “delete all retained” with deleting the current active work.
- Confirm destructive actions before deletion and refresh the list from IndexedDB after completion. On failure, retain truthful error feedback and do not optimistically clear the list.

#### 18.6 Implementation evidence and open acceptance

The follow-up branch fix/hamper-detail-basket-ed-sessions begins the source-level reconciliation: Detail dialog overflow is made visible, the sheet height reserves the compact rail, the Basket detail-context rail has responsive height limits, duplicate Basket footer totals are removed, Add availability is represented inside the Add component, and retained-session delete APIs/UI are introduced. The first-line arrival and summary-total feedback are connected to Basket state changes.

This is not owner/device acceptance. Verify Desktop hover/click, Mobile touch, small-screen widths, long product names, large totals, unresolved prices, multiple Basket lines, Detail scroll, keyboard focus, modal return, Reduced Motion and interrupted gestures. Run CI on the final branch head and perform physical iOS Safari/Android Chrome review before closing the requirements.



#### 18.7 Platform presentation and viewport geometry reconciliation — 2026-12-19

- Session Switcher and Review/Exit use independent platform presentation surfaces while the workspace remains the sole owner of session state, business decisions, persistence and focus lifecycle.
- Portal layer order is explicit: feature overlay < Session Switcher < nested Review/Exit decision. A parent overlay must never intercept pointer input intended for a higher-priority modal.
- Mobile Session and Decision surfaces use the fixed inset backdrop as the viewport geometry owner and percentage-bounded dialogs with border-box sizing and safe-area-aware internal padding. Do not cache viewport height in React state or independently round dynamic viewport units for fixed modal geometry.
- Exact-head CI and runtime geometry evidence are required. Physical iOS Safari/Android Chrome, keyboard/screen-reader, Reduced Motion and owner acceptance remain open.


### 18.8 Owner refinement — Basket Dock geometry, header density and linked motion — 2026-12-20

This addendum supersedes earlier Mobile compact-rail inset assumptions and the expanded-footer “Thu gọn” control in §§4.3, 5.3 and 8 where they conflict.

#### Compact Mobile Dock
- While collapsed, the Basket is a flat, full-width navigation rail flush with the layout viewport bottom: no horizontal inset, bottom gap, rounded floating-card corners or drop shadow.
- The OS/browser safe area is handled inside the rail's content padding. The surface itself continues to the viewport edge.
- The Dock appears only after the first accepted line. It must not cover the final Search result: the discovery scroll region reserves the Dock's actual compact footprint plus safe-area allowance, so the final result can scroll fully above it.
- This reservation belongs to the existing continuous Mobile workspace scroll owner (the results list is not given a second nested scroll). The workspace bottom padding reserves the compact rail footprint plus safe-area allowance. Search query, page scroll position and result order remain intact.

#### Expanded Mobile Dock
- Tap/click or upward drag expands the same Dock from its bottom anchor. The expanded state may gain rounded upper corners and elevation/shadow; the collapsed state remains flat.
- Expansion is interruptible and reversible. The Dock's outer geometry, panel height and Detail's available space must settle to the latest state without a jump or stale intermediate height.
- The expanded panel remains viewport-bounded. Basket line content owns its scroll region; review action remains reachable. Safe-area padding is internal to the footer.
- Collapse uses the same summary tap or downward drag. No separate “Thu gọn” button is rendered.

#### Header and footer information hierarchy
- Summary total is a two-line hierarchy: “TỔNG TẠM TÍNH” (or truthful unresolved label) on the first line, larger VND value/state below. The label must not wrap into multiple rows.
- The header remains one balanced horizontal composition: basket identity/count on the left, total on the right, affordance at the edge. At narrow widths, preserve legibility without horizontal overflow.
- Expanded footer contains the “Rà soát giỏ” primary action and any actionable unresolved-line count only. Do not repeat the total already shown in the persistent header.
- Remove the “Thu gọn” button; tap/drag already owns collapse.
- Remove the visible local Working State disclaimer. Its persistence/commit boundary remains a technical/business contract and is documented here, not repeated as low-value UI copy.

#### Desktop parity
- Desktop summary click expands/collapses with the same bounded, interruptible geometry motion and icon-state response as Mobile.
- Desktop retains its right-side anchored composition and existing hover/focus treatment; Mobile full-bleed positioning must not leak into Desktop or Tablet.
- Header hierarchy, one primary review action, no duplicate total and no Working State disclaimer apply to Desktop as well.
- Detail-context Basket remains governed by the Detail/Basket shared composition and must not be converted to the full-screen Mobile dock.

#### Acceptance evidence
- Automated tests must cover Desktop expansion motion, Mobile flush-bottom geometry, full-width summary, no obsolete collapse control/disclaimer, and scroll reservation for the final Search result.
- Verify short and long viewports, 320px-class narrow widths, unresolved total, long count labels, expanded lines, Detail open/close and Reduced Motion.
- Physical iOS Safari and Android Chrome remain required for viewport/safe-area and animation acceptance. Chromium evidence alone does not close device acceptance.

## 19. VS-01B-02 nghiệm thu runtime — baseline 2026-12-22

Phần này bổ sung tiêu chí nghiệm thu runtime cho đặc tả trải nghiệm. Nó không thay thế các quyết định nghiệp vụ ở VS-01A, PCR-01 hoặc các owner refinement tại §§18.5–18.8.

### 19.1 Baseline triển khai đã xác minh

- Runtime Display hiện có trên DEV; PR #390/#391 là baseline đã merge. PR #408 tiếp tục xử lý riêng tương tác Mobile giữa Giỏ Hamper và Product Detail.
- PR #408: [Fix Mobile Hamper interaction and Detail expansion motion](https://github.com/banjk124-hub/retailos-home/pull/408), branch `fix/hamper-mobile-interaction-motion`.
- Exact tested head: `0a654417975ea8363d37c376b2ed9b0415bc82f2`.
- Thay đổi được ghi nhận trên head này:
  1. Tính chiều cao đích của Basket panel từ giới hạn chiều cao khả dụng của rail, không lấy chiều cao collapsed summary làm giới hạn khiến target bằng 0.
  2. Chuyển tiếp `flex-grow` của Mobile Detail theo cả hai chiều mở/đóng, giữ trạng thái content-sized khi đóng và allocation khi mở.
  3. Cho phép Mobile Detail wrapper shrink khi Basket mở rộng để tổng hai vùng không đẩy Basket rail ra ngoài viewport; vùng scroll nội dung Detail vẫn là scroll owner.
- Không thay đổi Basket business logic, Working State, Search Dock, Desktop layout hoặc ngưỡng geometry trong thay đổi sửa lỗi này.

### 19.2 Ma trận nghiệm thu trình bày

Các viewport sau là bộ kiểm thử browser đã có trong pipeline; chúng không phải tuyên bố rằng mọi thiết bị vật lý đã được nghiệm thu.

| Platform profile | Viewport | Trạng thái phải kiểm tra |
|---|---:|---|
| Desktop wide | 1440×900 | Basket collapsed/expanded; Detail open/close; hover/click |
| Desktop standard | 1280×720 | Basket collapsed/expanded; Detail open/close; scroll ownership |
| Desktop compact | 1024×768 | Không chồng lấn; không crop; footer/action còn truy cập |
| Desktop narrow | 900×700 | Không tràn ngang; hierarchy và controls không bị cắt |
| Mobile portrait | 390×844 | Basket collapsed/expanded; Detail + disclosure; return |
| Mobile portrait | 360×800 | Như trên; kiểm tra vùng thao tác và scroll |
| Mobile minimum | 320×568 | Basket expanded không đẩy Summary ra ngoài viewport; Detail vẫn có vùng nội dung và scroll |
| Mobile landscape | 844×390 | Bounded layout; Summary/Detail không crop; action vẫn truy cập |

### 19.3 Acceptance checklist — tương tác Basket / Detail

| ID | Điều kiện nghiệm thu | Bằng chứng cần có |
|---|---|---|
| VS01B-GEO-01 | Basket collapsed bám đúng đáy viewport; safe-area nằm trong padding nội bộ; không có horizontal overflow | Geometry + screenshot theo viewport |
| VS01B-GEO-02 | Basket expanded nằm trong giới hạn viewport; Summary vẫn nhìn thấy và có hit-area hợp lệ | Geometry + hit-test + screenshot |
| VS01B-GEO-03 | Khi Detail mở, compact Basket rail hiển thị ngoài scrim, không che Detail và trở thành inert | Screenshot + focus/pointer assertions |
| VS01B-GEO-04 | Khi Basket mở rộng trong Detail context, Detail wrapper nhường không gian; Basket Summary không bị đẩy khỏi viewport | Geometry assertion tại 320×568 và 390×844 |
| VS01B-MOT-01 | Basket mở có target height khác 0 ngay trong frame đầu; không đợi animation kết thúc mới hiện | Runtime animation sampling |
| VS01B-MOT-02 | Detail disclosure mở/đóng có chuyển động allocation đối xứng, không nhảy layout | Computed style + frame sampling |
| VS01B-MOT-03 | Motion có thể interrupt/reverse/settle; cleanup khi unmount; Reduced Motion không tạo chuyển động bắt buộc | Playwright + Reduced Motion emulation |
| VS01B-INT-01 | Tap/click/drag Basket chỉ điều khiển Basket; gesture bắt đầu trong Detail chỉ điều khiển Detail | Pointer/touch interaction tests |
| VS01B-INT-02 | Detail giữ focus, scroll lock và Escape/back priority; Basket không cướp focus/gesture khi Detail mở | Keyboard/focus/Escape tests |
| VS01B-INT-03 | Đóng Detail trả về đúng Basket state hợp lệ; Add từ Detail đóng Detail và để Basket ở compact | Journey assertions |
| VS01B-SCR-01 | Basket lines và Detail content có scroll owner riêng; action/footer không bị cuốn khỏi vùng truy cập | Scroll geometry + pinned-action screenshot |

### 19.4 Acceptance checklist — nghiệp vụ và dữ liệu

Các mục này vẫn là điều kiện nghiệm thu toàn VS-01B, không được coi là đã đóng chỉ vì PR #408 CI xanh.

- [ ] Entry từ Display Spotlight mở đúng Display workspace; không tạo Hamper record, không commit và không tự resume Working Session.
- [ ] Return về đúng Hamper Kit context, card focus và scroll position.
- [ ] Search giữ query, result order/scroll và nhận diện chính xác barcode/Goldcode; fuzzy matching không áp dụng lên identifier-like query.
- [ ] Scanner dùng shared scanner engine; kết quả scan hội tụ về cùng Product Detail; Escape đóng lớp trên cùng trước, không làm mất trạng thái Basket bên dưới.
- [ ] Product Detail hiển thị đúng source identity, stock, typed price interpretation, promotion note và Add availability; stock exception không chặn chọn planned demand.
- [ ] Add thành công cập nhật một Working State; sản phẩm trùng tăng quantity, không tạo duplicate line; Add không tự mở Basket.
- [ ] Basket compact/expanded dùng cùng một nguồn dữ liệu; line count khác unit count; total chỉ hiển thị khi mọi line có applied unit price hợp lệ.
- [ ] Stock 0/âm/null hiển thị đúng ngoại lệ nhưng không chặn Add để lập nhu cầu; identity mơ hồ/source row mất vẫn chặn chọn.
- [ ] Source refresh/reconciliation không ghi đè employee intent; removed/changed source row được giữ lại dưới trạng thái cần xử lý.
- [ ] Session Switcher chỉ hiển thị retained non-empty sessions; resume phải do nhân viên chọn rõ ràng; save/migration phải read-back verify.
- [ ] Xóa một/all retained sessions tuân thủ §18.5: transaction đúng store/scope, xác nhận hủy không thay đổi dữ liệu, không xóa active/interrupted checkpoint; lỗi không được optimistic-clear UI.
- [ ] Review/exit tuân thủ keep/discard/stay; persistence failure phải giữ nhân viên trong phiên hiện tại.
- [ ] Keyboard navigation, focus restoration, semantic dialog, screen-reader labels và Reduced Motion được kiểm tra độc lập.

### 19.5 Phân loại kết quả nghiệm thu

- **CI/browser pass:** chứng minh các assertions tự động chạy trên đúng commit và browser fixture đã pass.
- **Runtime/ED acceptance:** cần owner review trên ứng dụng tích hợp, kiểm tra hành vi, hierarchy, motion và luồng nghiệp vụ thực tế.
- **Physical-device acceptance:** bắt buộc kiểm tra iOS Safari và Android Chrome trên thiết bị thật, gồm safe area, viewport resize, touch/drag, keyboard, background/foreground và camera permission.
- **Tablet:** vẫn là REVIEW REQUIRED; không suy diễn từ CSS medium-width hoặc Desktop/Mobile browser profile.
- **Business/commit acceptance:** chưa nằm trong phạm vi PR #408; không tuyên bố authoritative commit, stock reservation/decrement, POS hay Supabase business write.

### 19.6 Evidence cập nhật 2026-12-22

- [RetailOS CI run #4672](https://github.com/banjk124-hub/retailos-home/actions/runs/50949247490) — **SUCCESS** trên exact head `0a654417975ea8363d37c376b2ed9b0415bc82f2`.
- Các bước preflight, Cloudflare Auth Worker tests, Cloudflare Data Worker tests, responsive/runtime evidence tests và Data Platform IndexedDB/recovery tests đều hoàn tất thành công.
- Artifact `hamper-phase2b-geometry` được upload từ cùng run. Ở viewport 320×568, expanded Basket có bounds `y=272.40625` đến `568`, Summary nằm trong viewport; document có `scrollWidth=320` và `clientWidth=320` (không tràn ngang). Browser artifact cũng chứa ảnh Detail/Basket tại 320×568, 390×844 và 844×390.
- Kết quả này đóng regression CI cho lỗi wrapper không shrink ở tested head. Nó **không** đóng owner acceptance, physical-device acceptance, Tablet review hoặc toàn bộ checklist §19.4.

**Disposition:** VS-01B-02 vẫn ở trạng thái IMPLEMENTED / ACCEPTANCE IN PROGRESS. Không đánh dấu CLOSED và không merge PR #408 chỉ dựa trên CI success.

## 20. Product price and stock tags — corrected presentation direction

### Search
- Preserve the existing result-row composition; do not wrap the commercial area in one large card.
- Price, source-derived program labels and stock facts are independent compact tags/text.
- Program tags are derived only from explicit source labels (`SPOT`, `THE1` / `THE 1`, `CTKM`, `KHUYẾN MÃI`, `CLEAR`); never infer a program from price.
- Desktop result rows are content-driven. Long product names wrap in the copy column; metadata has a bounded responsive width; tags wrap without overflowing the row. Row height grows naturally.

### Product Detail
- Preserve the pre-PR-409 spacing, hierarchy and two-column commercial layout. Do not convert price/stock into large peer cards.
- Place price on a small bordered tag within the existing price block. Program tags sit beside/below the price.
- Positive stock: “Còn hàng” is plain text; only quantity is a compact tag. No dot or stock card.
- Zero stock: “Hết hàng” is a compact status tag. No dot.
- Unknown stock remains neutral “Tồn chưa rõ”; never coerce null to zero.
- Keep discount/reference price and promotion condition text in their existing secondary positions.

### Responsive and motion constraints
- Search rows are fluid at 320×568, 360×800, 390×844, 844×390 and Desktop 1024×768 / 1280×720 / 1440×900.
- Desktop grid tracks use bounded metadata width and min-width:0 on flexible children; product names and tags wrap without horizontal overflow.
- Detail retains existing sheet geometry, content spacing and platform motion. Tags must not alter Detail height allocation.
- Reduced Motion continues to disable nonessential animation.
- [ ] Search: independent price/program/stock tags; no large commercial card.
- [ ] Desktop: long product names and multiple tags wrap within the result row.
- [ ] Detail: legacy spacing retained; price and program tags are compact.
- [ ] Positive stock: plain “Còn hàng” + quantity tag only.
- [ ] Zero stock: “Hết hàng” tag only; no dot.
- [ ] Unknown stock remains neutral.
## 21. Owner visual correction — commercial surface and spacing

The screenshots reviewed on 2026-12-22 showed that the independent tags were present but visually under-scaled and poorly balanced. The prior styling is not accepted as the final visual treatment.

### Visual hierarchy
- Search result remains one primary row surface. Commercial facts form a compact, right-aligned cluster with consistent baselines and controlled wrapping; they must not read as a second card embedded in the row.
- Price is the primary commercial value. Program tags are secondary identifiers. Discount/reference price is tertiary. Stock text is semantic; stock quantity is a compact data tag.
- Detail retains its existing sheet and two-column price/stock structure. It must not gain a large commercial sub-card.
- Detail price and stock values must be legible at normal device scale; labels, values and tags must have visibly distinct typographic hierarchy.
- The quantity tag aligns to the stock text group, not stretched across the entire column.
- Use fewer nested borders and surfaces. Border, background and radius should establish one hierarchy rather than multiple competing boxes.

### Spacing and responsive behavior
- Use consistent internal rhythm between label, value, discount and program tag. Avoid isolated tags stranded on a separate line without a semantic grouping.
- Search commercial cluster must remain balanced against the product identity column at 320px, 360px, 390px and Desktop widths.
- Long product names, long promotion notes and multiple program tags wrap inside the row; row height grows naturally.
- Detail commercial region keeps even column alignment and enough vertical breathing room without expanding the overall sheet unnecessarily.
- Desktop and Mobile may use different sizing, but must preserve the same information hierarchy and not share accidental fixed dimensions.

### Motion
- Keep one entrance sequence for the commercial region; price, program and stock elements may have restrained local feedback.
- Motion must not create layout shifts, animate pseudo-elements that are no longer part of the design, or change the geometry of the Sheet.
- Reduced Motion remains respected.

### Acceptance
- [ ] Review Search at 320×568, 360×800, 390×844, 724px Desktop and 1280×720.
- [ ] Review Detail at 724px Desktop and Mobile portrait/landscape.
- [ ] Price, program, discount, stock text and quantity are aligned and readable.
- [ ] No nested-card appearance, inconsistent radius, clipping or horizontal overflow.
- [ ] Detail spacing is balanced; no stranded SPOT tag or stretched quantity strip.
- [ ] Motion does not cause geometry jumps; Reduced Motion passes.


## 18. Review-to-confirmation stock feasibility — ED binding addition (2026-12-25)

This section supersedes older §17 stock/Add rules and earlier test steps wherever they say zero/negative stock disables Add. Selection is demand planning; physical collection is a separate employee-reported state.

The workspace must distinguish product discovery availability from the quantity feasibility of the complete Hamper order. Search/Detail stock labels remain snapshot information; Review owns the final multi-Hamper demand explanation.

### 18.1 Review presentation

- Present a count control for the number of identical physical Hampers in each configuration.
- For each product, expose per-Hamper quantity and aggregate required quantity after multiplying by the configuration count. Aggregate across configurations by stable product identity.
- Provide a clear Context-level state (available, shortage or unknown) and actionable product-level detail.
- Example: B×2 per Hamper × 4 Hampers = 8 required; stock snapshot=3; shortage=5. Require explicit employee acknowledgement of the shortage; confirmation remains available without changing the count/composition. The committed Hamper must retain the acknowledged shortage evidence.
- Keep monetary totals distinct: per-Hamper total, extended total and Context total must not be confused with stock demand.

### 18.2 Interaction and responsive behavior

- Changing Hamper count updates demand, shortage and extended monetary totals in place. Do not reset Search, Basket, Review, focus or scroll.
- Shortage and unknown are persistent acknowledgement-required exceptions, not toast-only feedback. Keep the final confirmation action available after explicit acknowledgement and disclose exact affected products/quantities.
- Desktop may use a compact table or split summary; Mobile uses stacked rows with required/available/shortage grouped together and the primary action reachable without horizontal scrolling.
- Keep one validation result model across platforms; only presentation geometry and motion may differ.
- Announce material state changes accessibly and ensure color/motion are supplemental.
- Revalidate against the latest valid stock snapshot immediately before confirmation. If the snapshot identity changes, recompute and refresh the acknowledgement summary before allowing the action. Insufficient/unknown stock requires acknowledgement, not automatic blocking.

This is a specification contract only. It does not claim the current runtime implements this behavior.


## Owner refinement — resume the unfinished work checkpoint

Normal entry into Hamper tự chọn starts a new Working Session. Retained unfinished sessions remain available in the existing session area and are resumed only by explicit employee choice. Upgrade the checkpoint/recovery implementation to restore the exact recoverable work state (composition, quantities, source identity/provenance, unresolved source states and relevant workflow step). Navigation details such as focus, scroll, search/filter or an open detail panel are part of the restore contract only if they are deliberately persisted and covered by tests.

On resume, reconcile against the latest Seasonal source projection without silently replacing or discarding employee selections. A missing, changed or ambiguous source must return as a visible resolution state. A Working Session remains local unfinished work and must never appear as a committed Picked Hamper.

## 22. R1 — Snapshot-bound stock assessment in Review (2026-12-26)

This section refines §18 into the implementation-facing ED contract. It does not replace the existing Search/Detail availability presentation; it defines the aggregate feasibility experience in Review.

### 22.1 Review states

- **Đủ theo snapshot:** required quantity is within a valid non-negative stock quantity. No acknowledgement control is shown.
- **Thiếu hàng:** show required quantity, snapshot quantity and exact shortage. The employee must explicitly acknowledge this exception before a future confirmation can proceed.
- **Tồn chưa xác định:** null, malformed, negative, missing source row or fingerprint mismatch. Explain that the snapshot cannot establish a reliable quantity. Acknowledge only when the exact snapshot identity itself is valid.
- **Không thể đối chiếu:** ambiguous/conflicting identity, invalid demand or unsafe arithmetic. Show a blocking resolution; do not offer an acknowledgement that bypasses it.
- **Chưa có snapshot hợp lệ:** show an unverified state and do not offer acknowledgement.

Do not display negative stock as a valid numeric available quantity. Do not turn it into zero.

### 22.2 Required information hierarchy

Each affected product row groups:
1. Product identity/name.
2. Quantity per Hamper and physical Hamper count where relevant.
3. Aggregate required quantity across all Gift Sets.
4. Snapshot stock state and observed quantity only when valid.
5. Shortage quantity when applicable.
6. Acknowledgement control and persistent acknowledged/not-yet-acknowledged state.

Show the evaluated snapshot date in understandable copy. Detailed source identity can be available in supporting diagnostics, but raw hashes/commit identifiers must not dominate the employee-facing interface.

Keep monetary totals visually and semantically separate from inventory demand. Never reuse a monetary warning style or label for stock feasibility.

### 22.3 Interaction behavior

- Acknowledgement is a deliberate employee action, not an automatic checkbox or preselected state.
- The action acknowledges only the exact displayed assessment. The control must be reset if required quantity, source row/fingerprint, stock value or snapshot identity changes.
- After invalidation, visibly explain that the stock information changed and acknowledgement is required again.
- Do not use a transient toast as the only record of acknowledgement.
- Preserve Review scroll, keyboard focus and the rest of the composition when assessment values update.
- A stock acknowledgement does not clear unrelated price, identity or composition issues.
- R1 remains local Review only. Keep Commit disabled and do not show “Đã lưu”, “Đã xác nhận” or shared success.

### 22.4 Desktop and Mobile composition

- Desktop may use a compact comparison table or a split summary, provided product identity, required quantity, snapshot quantity and shortage remain scannable in one row.
- Mobile uses stacked product rows. Required, observed and shortage values stay grouped; acknowledgement is reachable without horizontal scrolling.
- Both platforms consume the same assessment model and acknowledgement state. Only layout, density and motion differ.
- Keep the primary return-to-composition action reachable. Avoid a new route or a separate stock page.
- Use semantic text/icon and accessible announcements; color and motion are supplemental. Respect keyboard, visible focus, screen-reader labels and Reduced Motion.

### 22.5 Open copy decision

Current §17.4 describes zero or negative stock as “Hết hàng”; the domain model classifies negative stock as unknown/unusable. The proposed employee-facing distinction is zero = “Hết hàng”, negative/malformed = “Tồn không hợp lệ / Chưa xác định”. This wording is pending Owner confirmation and must not be silently shipped as a business-semantic change.

### 22.6 R1 acceptance checklist

- [ ] Sufficient state does not request acknowledgement.
- [ ] Shortage shows exact required/observed/shortage values and requires explicit acknowledgement.
- [ ] Unknown stock is never presented as available or as numeric zero.
- [ ] Missing/invalid snapshot cannot be acknowledged.
- [ ] Unattributable identity/composition remains blocking.
- [ ] Changed source/demand/snapshot invalidates the acknowledgement.
- [ ] Desktop and Mobile remain consistent in meaning and accessible in operation.
- [ ] Review retains composition, scroll and focus during recalculation.
- [ ] Commit remains unavailable; no persistence or shared-success claim is introduced.


## ED correction — shortage acknowledgement, order follow-up and Pick are independent (2026-12-26)

The Review/Picked experience must not imply that order processing, supplier action or replenishment must finish before Pick can proceed. For an affected code, recording the order-follow-up status is required when the employee chooses to Pick; no waiting period is imposed.

- For zero and positive-but-insufficient stock, show the affected product code, required quantity, available snapshot quantity and shortage where known. Require the employee to acknowledge the warning, then allow Pick immediately.
- If the employee still intends to Pick an affected code, require them to record its order-follow-up status. It is a coordination status for the team and manager, handled outside this workflow; it is not a supplier-order action.
- Show Pick status separately from stock assessment, acknowledgement and order-follow-up status. An employee and an observer must read the same state and meaning.
- Pick status must not be presented as proof of physical collection, fulfilment or inventory movement. If physical collection is tracked, it is a separate explicit fact.
- For negative, malformed, missing or stale/unverified data, communicate uncertainty and the need to verify the source. Never render an invented shortage/order quantity.
- Desktop and Mobile must preserve the same business semantics while using platform-appropriate layouts, hierarchy and motion. Status changes must have clear feedback and accessible announcements; do not imply inventory was reserved or replenished.

The exact interaction, status labels and visual hierarchy remain ED implementation details. Retain the acknowledgement and order-follow-up status requirements, but do not introduce an order-completion/replenishment gate or an external ordering journey.
