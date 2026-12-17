# HMP-RD-02 — Hamper ED Experience Architecture

**Status:** Owner-approved HMP-RD-02 architecture; merged and authoritative for Hamper experience design. Implementation and runtime acceptance are tracked per VS in RD-05.  
**Depends on:** HMP-RD-01, merged at `5d9cb4abb53b11fb2b7c78f26c505edd03e2b839`.  
**Authority:** [BUSINESS_DOMAIN_CONTRACT.md](./BUSINESS_DOMAIN_CONTRACT.md) defines business truth. [EXPERIENCE-ENGINE.md](../../experience-design/EXPERIENCE-ENGINE.md), ED Workflow, Design System, Presentation System, Journey and PCR-01 define cross-app constraints.  
**Scope:** Information architecture, surfaces, desktop/mobile compositions, visual language, interaction contracts, motion physics, journey choreography, overlap audit and acceptance criteria.  
**Non-scope:** Application source implementation, SQL/schema/RPC/RLS, physical persistence design, pricing-policy decisions, POS bundle-code/checkout, production rollout. Those belong to RD-03 onward or a separately approved business decision.

> **Current lifecycle correction — 2026-12-17:** This HMP-RD-02 document remains a historical design reference for valid Catalog, Product Detail, Gift Set composition, Collection Review, committed Collection and motion principles. Its former Draft Library, user-managed Working Draft CRUD and Draft-navigation surfaces are superseded by the [Hamper Product Completion Charter](./HAMPER_PRODUCT_COMPLETION_CHARTER.md) and [RA-03 Working Session architecture](./RA03_TRANSIENT_WORKING_STATE_ARCHITECTURE.md). The active local continuation surface is `HamperWorkingSessionRecoveryView`; do not implement a Draft Library. Final journeys and surface boundaries must be reconciled in RA-05 before later VS implementation.

---

## 1. Design intent

Hamper is a **retail workbench for composing gift collections**, not a generic product catalogue with a basket attached.

The experience must let staff move fluidly between three different mental tasks:

1. **Discover** — inspect products, prices and stock without creating or mutating a draft.
2. **Compose** — create or resume a local Working Draft, then organize distinct Gift Sets and their Product Lines.
3. **Commit and retrieve** — review a complete Pick Collection, explicitly commit it, then find it later in Picked Gift Baskets.

The UI must make the current task and destination obvious without relying on paragraphs of instructions. Product identity, price, quantity, collection planning and committed status need strong visual hierarchy. A staff member should understand the next action from spatial arrangement, control placement and state—not from reading explanatory copy.

This is a complete experience redesign. The current builder/library composition is a source of reusable behavior, not a layout template to preserve.

## 2. Source-grounded baseline and redesign implications

The following are confirmed from the current `main` source reviewed for RD-02:

| Existing source | Confirmed responsibility / behavior | RD-02 implication |
|---|---|---|
| `TetSeasonalPage.tsx` | Tết overview currently presents Catalog and Hamper Kit as unavailable; self-pick Hamper is the active entry. | Hamper Catalog becomes the actual first working surface. Tết overview integration is not redesigned here beyond the entry contract. |
| `HamperBuilder.tsx` | Composition layer currently switches between Library and Builder; combines catalog search/results, selected-products panel, mobile selected-items bar/sheet, scanner and Product Detail. | Split the experience into task-specific surfaces. Do not keep one overloaded builder and merely restyle it. |
| `useHamperWorkspace.ts` | Owns catalog, one selected Hamper, one name, one draft item array, view state, detail state, save/conflict and sync lifecycle. | UI architecture must address multiple independent drafts and nested Collection/Gift Set editing. RD-03 maps the required state ownership; RD-02 does not implement it. |
| `HamperProductDetailSheet.tsx` | Contextual product detail surface exists. | Retain product lookup and price/stock presentation where valid; redesign its composition and add/quantity interaction. |
| `HamperSelectedProductsPanel.tsx` | Quantity changes, total, issues and save currently share one selected-products surface. | Replace the flat basket mental model with Gift Set composition and Collection review. |
| `HamperLibraryView.tsx` | Saved Hamper list and local draft continuation currently share a library surface. | Separate local Draft Library from shared Picked Gift Baskets to make state and consequences unmistakable. |
| `hamperPricing.ts` | Parses applied/regular product prices, promotion labels, row identity and price baseline. | Show source-backed product price and promotion context; do not invent set-level discount behavior. |

The existing code already contains useful product-row identity, catalog cache, price baseline, scanner entry, local persistence and committed-list behavior. RD-02 preserves their business intent while replacing the experience structure. It does not claim that the new nested Collection/Gift Set flow already exists.

No rendered browser screenshots, physical-device observations or interaction recordings were captured in this documentation pass. The architecture below is a source-grounded design specification, not a claim of visual runtime acceptance.

---

## 3. Experience information architecture

### 3.1 One Hamper workspace, several purpose-built views

Hamper remains one feature workspace within Seasonal. Its internal task destinations should not become separate global app Pages merely because they have different layouts.

| Destination | Navigation level | Primary job | State consequence |
|---|---|---|---|
| **Catalog** | Initial feature View | Discover and inspect TỒN GIÁ products | Read-only; no draft creation |
| **Product Detail** | Contextual surface | Inspect one product and set intended quantity | Read-only until Add is pressed |
| **Add Destination** | Contextual decision surface | Choose an existing draft / Gift Set or create a new draft | First Add establishes a local draft target |
| **Draft Library** | Full feature View | Resume, inspect, rename or delete local drafts | Local-only actions |
| **Gift Set Editor** | Full feature View / nested editing context | Compose one distinct set and edit Product Lines | Local draft changes |
| **Collection Review** | Full feature View | Review customer planning, all Gift Sets and totals | Explicit pre-commit review |
| **Picked Gift Baskets** | Full feature View | Find committed Display and Customer Collections | Reads committed projection |
| **Collection Detail** | Full feature View | Inspect one committed Collection and its revision/status | Read-only until explicit Edit |
| **Commit Confirmation** | Blocking decision surface | Confirm the exact Collection being committed | Successful confirmation requests one commit |

Use tabs only for peer contexts that remain within the same task and can be switched without losing spatial orientation. Use a full View when the user's job, data density or action ownership changes materially. Use a sheet for contextual inspection or a short decision, not as a substitute for every page.

### 3.2 Primary navigation model

The workspace exposes three stable destinations:

- **Catalog** — the default landing destination.
- **Drafts** — unfinished local work.
- **Picked** — committed shared Collections.

Within a draft, the local path is:

`Draft Library → Collection Workspace → Gift Set Editor ↔ Collection Review`

Catalog remains accessible from the Collection Workspace without destroying the draft context. The user may return to the exact catalog query/scroll position and then return to the same draft. Draft switching is explicit and never silently replaces another draft.

The primary navigation must not use ambiguous labels such as “Basket” for both a local draft and a committed Collection. Use:
- “Bản nháp” / “Drafts” for device-local unfinished work.
- “Bộ quà đã chọn” / “Picked Gift Baskets” for committed shared Collections.
- “Bộ quà” for a Gift Set inside a Collection.
- “Danh sách sản phẩm” only for Product Lines where that meaning is exact.

### 3.3 State distinctions visible in the experience

The interface must make these states visually and semantically distinct:

- **Catalog inspection:** no draft exists or is being modified.
- **Local Working Draft:** unfinished and device-local.
- **Committed Collection:** saved shared business record.
- **Archived Collection:** no longer active in the committed list, but distinct from local draft deletion.
- **Unavailable / unresolved product line:** a real source/identity issue that requires a specific action; never disguise it as an ordinary zero value.

Do not expose internal terms such as cache, revision cursor, Replay, snapshot, IndexedDB or RPC in staff-facing copy.

---

## 4. Surface specifications

### 4.1 Catalog — default landing workspace

**Purpose:** fast product discovery before staff decides whether to compose a Collection.

**Desktop composition**
- A compact workspace header establishes Tết/Hamper context and the three destinations.
- A dominant search/scan command area sits above the result field; filters remain secondary and collapsible.
- Product results use a high-information horizontal row/list composition, not a grid of identical tiles. Each row prioritizes product name, image when available, applied price, promotion context and stock signal.
- A contextual Product Detail inspector may occupy the right side without replacing the result list. It must not compete with a permanently visible basket panel.
- The catalog result region owns the primary width; detail is a contextual secondary column.

**Mobile composition**
- Search is the first operational control and remains reachable while results scroll.
- Results are a vertically scannable list with compact image, name, price and stock signal.
- Filters open as a focused filter surface; they do not permanently consume vertical space.
- Product Detail is a bottom sheet with a deliberate landing state (see §8), not a full-screen page by default.
- No persistent basket bar is shown merely because the user is browsing. If a draft already exists, a quiet, clearly labeled “Đang làm: …” return affordance may be present; it must not imply that browsing itself created a draft.

**Catalog interaction contract**
- Search, filter, scan-to-find and detail inspection never create a Working Draft.
- The product row is selectable for inspection; the Add action is a distinct, deliberate action.
- A product's applied selling price is the primary monetary value. Regular price and promotion label are secondary and only shown when source data supports them.
- Stock is a factual operational signal, not a decorative badge. Do not infer reservation or stock allocation.
- Duplicate GOLDCODE rows remain distinct catalog rows. Do not collapse rows because the code matches.

### 4.2 Product Detail — contextual inspection and Add

**Purpose:** answer “Is this the correct product, at what price, and how many do I need?”

Content hierarchy:
1. Product image / identity and full product name.
2. Applied selling price, promotion context and regular price when available.
3. Stock signal and source freshness only where useful to the staff decision.
4. Barcode / GOLDCODE as secondary, copyable identifiers.
5. Quantity control and primary Add action.

Quantity is editable here. The control must have one semantic meaning: quantity of this Product Line **per one Gift Set**. It must not be confused with the number of identical physical sets in the Gift Set.

**No active draft / no target Gift Set**
- Quantity can be adjusted as a pending Add intent in Product Detail.
- Pressing Add opens Add Destination. The user chooses an existing local draft and Gift Set, or creates a new draft/Collection and its first Gift Set.
- The first Add commits the selection into that local draft. Merely opening Product Detail, changing the pending quantity or closing the sheet does not create a draft.

**Active draft and Gift Set target**
- Add applies the Product Line to the explicit current Gift Set.
- If a different destination is required, the user can change it through a deliberate destination control; never silently route the line to the last-opened draft.
- If the same source row already exists in that Gift Set, quantity/merge behavior follows the RD-01 line-identity command contract. Distinct catalog rows remain distinct.

**Feedback:** the product visually travels toward the destination context (draft/Gift Set indicator), the Add control acknowledges completion, and the target Product Line/price summary updates. The local draft mutation must be durable before or independently of the motion finishing.

### 4.3 Add Destination — resolve the first Add unambiguously

This is a short, high-clarity decision surface, not a multi-purpose form.

It appears only when Add has no unambiguous target. It offers:
- **Create a new Display Collection**, or
- **Create a new Customer Collection**, or
- **Add to an existing local Working Draft**, then choose one Gift Set within it.

For a new Customer Collection, collect the four required planning fields from RD-01: customer name, phone, planned set count and budget per set. Keep the initial capture focused and allow the employee to proceed with the minimum required information; do not add address, delivery, deposit or payment fields.

If a draft exists but contains no Gift Set yet, establish the first Gift Set before applying the Product Line. Never add a Product Line at Collection root.

The destination choice must name the actual draft and Gift Set. Avoid a generic “Continue” action with a hidden destination.

### 4.4 Draft Library — local unfinished work

**Purpose:** recover interrupted work and manage multiple independent drafts.

This is a full View, not a subsection buried inside Picked Gift Baskets.

Composition:
- A clear “Bản nháp trên thiết bị này” heading and a compact explanation that drafts are not shared.
- A primary “Tạo bộ quà mới” action.
- Drafts displayed as a work queue with name/type, last local edit, Gift Set count and Product Line/set summary where valid.
- Each draft exposes Resume and a contextual overflow for Rename and Delete.
- Delete is destructive only to that local draft and requires a focused confirmation that names the draft.
- If no drafts exist, use an intentional empty-state composition with a direct route to Catalog—not a generic empty card.

Multiple drafts are first-class. No “current draft” single slot may hide or overwrite other work. Switching drafts returns to the selected draft's last meaningful workspace context.

### 4.5 Collection Workspace — draft-level navigation

The workspace header identifies the Collection name and type, local draft state, and current Gift Set. It provides clear routes to:
- Catalog,
- Gift Set list/selector,
- Collection Review,
- Draft Library.

The Collection workspace is a working environment, not a single large form. Its composition must change with the selected task:
- Gift Set Editor is composition-focused.
- Collection Review is summary/decision-focused.
- Catalog is discovery-focused.

A compact persistent context rail may show Collection identity and Gift Set navigation on desktop. On mobile, use a compact contextual header and a dedicated Gift Set switcher; do not shrink the desktop rail into a cramped strip.

### 4.6 Gift Set Editor — composition-focused workspace

**Purpose:** edit one distinct Gift Set without losing the broader Collection context.

Hierarchy:
1. Gift Set identity/name and its `set_quantity` (number of identical physical sets).
2. Per-set composition: Product Lines and their `quantity_per_set`.
3. Per-set applied product subtotal and any explicitly supported set-level adjustment.
4. Group total, calculated as per-set net × `set_quantity`.

The visual structure must teach the two quantity dimensions through placement and labels:
- “Số lượng trong 1 bộ” controls Product Line `quantity_per_set`.
- “Số bộ giống nhau” controls Gift Set `set_quantity`.

Never place both controls adjacent without semantic labels or rely on placeholder text to distinguish them.

Product Lines should be compact, aligned and scannable. Product name and applied price lead; quantity, line amount, stock signal and issue state are secondary. A dense table/list is preferable to repeated large cards when many lines are present. For a small number of lines, a more open composition may be used; density should respond to the task, not force a universal template.

Set-level adjustment controls must appear only after the supported policy is defined. Until then, RD-02 reserves a clear price-summary position but does not invent discount type, stacking or rounding rules.

### 4.7 Collection Review — whole-collection decision surface

**Purpose:** answer “What have we prepared, for whom, how many, and at what total?”

For Display Collection:
- Collection name.
- Actual Gift Set count.
- Each Gift Set with its composition summary, `set_quantity`, per-set amount and group total.
- Collection total.

For Customer Collection:
- Customer name and phone.
- Planned set count and expected budget per set.
- Actual set count, shown independently from planned count.
- Difference/remaining count as an informational signal, not an error by itself.
- Every Gift Set separately, with `set_quantity`, per-set amount and group total.
- Collection total and a per-set budget comparison only where the calculation is well-defined.

Do not flatten all Gift Sets into one product list. Review is the final place to catch missing composition, unresolved product identity, price changes and customer-planning mismatch before explicit commit.

Primary action: “Lưu bộ quà đã chọn” / “Commit Collection”. Secondary action: return to editing. The commit action must not be mixed with local draft autosave.

### 4.8 Picked Gift Baskets — committed shared library

**Purpose:** retrieve committed Collections that are shared across devices.

This is separate from Draft Library, both visually and in its copy.

Composition:
- A strong page title “Bộ quà đã chọn”.
- Peer filters for Display and Customer Collections, plus search and relevant sort.
- Each list entry shows Collection name, type, last committed update, Gift Set count, actual set count and an appropriate customer summary for Customer Collection.
- Status/archived state must be explicit.
- Do not display local drafts in this list.
- On offline devices, show the cached committed list with truthful freshness/availability messaging; do not make the list look live if it is only last-known-good.

The list is optimized for retrieval and comparison, not editing. Opening an item navigates to Collection Detail.

### 4.9 Collection Detail — committed record inspection

A committed Collection opens as a dedicated detail View.

- Read-only by default.
- Shows customer/display context, all Gift Sets, Product Lines and saved price context.
- Shows the committed revision/freshness only in staff-meaningful language; internal revision numbers remain diagnostics unless operationally needed.
- Explicit actions: Edit, Archive, Back to Picked.
- Edit creates/enters an explicit local working copy based on the committed revision. The UI must identify that it is editing a copy and protect against conflict.
- Archive is not Draft Delete. Confirmation names the Collection and explains that it will leave the active Picked list.

### 4.10 Commit Confirmation — exact consequence

Before committing, show a compact confirmation summary:
- Collection name and type.
- Customer name when applicable.
- Number of Gift Sets and actual physical sets.
- Collection total.
- For Customer Collection, planned versus actual set count and budget-per-set context.

The confirmation must not repeat the entire review screen. It exists to confirm the shared-state consequence. If the commit fails, retain the local draft and return to an actionable state; do not imply that the Collection was shared.

---

## 5. Visual language — Seasonal Gift Workbench

### 5.1 Creative direction

Use a **contemporary retail atelier / gift-workbench** direction: precise, tactile and editorial enough to feel seasonal, but operationally fast. It should feel like a well-organized preparation bench rather than an e-commerce storefront or a generic SaaS dashboard.

The visual identity is built from:
- **Warm neutral work surface** for the main workspace and quiet reading zones.
- **Deep ink** for high-contrast structure, key text and selected dense surfaces.
- **Retail red** for primary actions and important active states—not every icon, border or heading.
- **Cool semantic accents** for information, selection and operational status according to existing DS roles.
- A restrained **seasonal material accent** (paper grain, muted warm metallic/amber detail or campaign motif) only where it strengthens orientation. It must not become a new hardcoded semantic color system.

Use existing RetailOS semantic color and surface tokens as the initial implementation foundation. If a missing semantic/material role is proven, propose a bounded DS addition through its own governance path; do not create an untracked Hamper palette.

### 5.2 Surface hierarchy and material

- Main Catalog and editing surfaces should be stable, high-legibility work surfaces.
- Use elevation and translucency selectively for transient contextual layers (Product Detail, destination chooser, confirmations), not as a blanket “glass card” treatment.
- Distinguish persistent work areas through layout, alignment and background planes—not a stack of identical rounded cards.
- Use borders, shadows, blur and gradients only when they communicate separation/depth. Avoid expensive full-screen blur and multiple overlapping translucent layers on mid-range phones.
- Product photography is functional recognition content. If an image is absent, use a deliberate neutral product placeholder or category glyph; never show broken-image chrome or invent a product image.

### 5.3 Typography and iconography

- Use the existing DS-01 role-based typography foundation and Be Vietnam Pro as the primary UI/brand anchor.
- Give page title, section title, product name, price, numeric quantity, helper and technical identifier distinct optical roles. Do not style all content as the same title/body pair.
- Prices, quantities and totals use tabular numerals where alignment matters.
- Barcode/GOLDCODE use a technical identifier treatment and remain secondary/copyable.
- Keep Vietnamese product names and long customer names as first-class layout test cases.
- Use Lucide icons or purposeful feature-local SVG where meaning benefits from a bespoke glyph. Icons are not decoration: pair ambiguous actions with text, provide accessible names for icon-only controls, and avoid repeated icon-in-a-circle tiles as the default composition.
- No emoji as the primary interface icon system.

### 5.4 Density and composition grammar

Use at least four distinct composition grammars across the feature:
1. **Discovery list** — product rows and filters.
2. **Inspector** — product detail and focused decisions.
3. **Editor** — Gift Set/Product Line composition with aligned quantity and money columns.
4. **Review / retrieval** — Collection summary and committed list.

A component may be reused when its semantics and interaction are genuinely the same. Do not repeat the same card shell, icon container, header pattern or content order merely to reduce implementation work. Reuse tokens and low-level behavior; allow feature-local components and composition when the task differs.

---

## 6. Desktop, Mobile and Tablet composition

### 6.1 Desktop

Desktop is a wide operational workspace:
- Persistent top-level Hamper navigation.
- Catalog uses a broad result canvas with contextual inspector.
- Draft Library and Picked list use information-dense list/table compositions with useful metadata columns.
- Collection Workspace may use a stable context rail for Gift Set navigation and a central editor/review canvas.
- Collection Review can show multiple Gift Sets in a structured comparison layout without flattening their identity.
- Keyboard search, focus order, row actions and keyboard shortcuts (only if discoverable and conflict-free) are first-class.

Do not make every desktop surface a three-column dashboard. Use columns only where parallel context improves the task.

### 6.2 Mobile

Mobile is a focused, sequential work surface:
- Catalog search and results occupy the viewport; no permanently competing side panel.
- Product Detail and short destination decisions use bottom sheets with explicit landing/expand/dismiss behavior.
- Gift Set Editor uses a vertically composed set header, quantity controls and Product Line list; Collection Review uses collapsible Gift Set sections while preserving visible group totals.
- Draft Library and Picked list use compact, distinct list compositions with clear type/state labels.
- Primary actions remain reachable without covering the last content row or keyboard.
- Use safe-area insets and account for the on-screen keyboard, scanner camera and browser chrome.
- A bottom action rail may be used inside a specific task when it has one clear primary action; it must not become a universal fixed dock.

Mobile must be designed as its own composition, not a breakpoint-shrunk desktop layout.

### 6.3 Tablet

Tablet requires a deliberate intermediate evaluation:
- Use a split view only when both panes remain independently usable.
- Otherwise prefer one primary surface with a contextual inspector/sheet.
- Do not assume a desktop side panel fits merely because the CSS viewport crosses a breakpoint.

---

## 7. Interaction grammar and focus ownership

### 7.1 Action semantics

| Action | Expected result | Feedback |
|---|---|---|
| Open Catalog | Catalog becomes the landing view | Workspace arrival; search receives focus only when it does not steal expected scroll/touch context |
| Open Product Detail | Contextual inspector appears | Origin-linked surface transition; focus enters detail |
| Adjust pending quantity | Quantity intent changes | Immediate control feedback; no draft creation |
| Add with no target | Add Destination appears | Product intent remains visible while destination is chosen |
| Confirm Add | Product Line is added to exact draft/Gift Set | Product-to-target travel cue; line and totals update |
| Switch draft | Selected draft becomes active | Preserve each draft's own last view and scroll context |
| Change Gift Set | Editor context changes | Local set transition; Collection identity remains stable |
| Open Collection Review | Review becomes the active View | Editor-to-review spatial continuity |
| Commit | One explicit shared mutation is requested | Press acknowledgement, pending state only for the commit, then committed confirmation on success |
| Archive Collection | Committed item leaves active list | Named confirmation and reversible archive semantics |
| Delete local draft | Only that local draft is removed | Named destructive confirmation; no shared-state language |

### 7.2 Focus and dismissal

- Every sheet/dialog has an explicit owner, modality, focus entry, focus return target and dismissal policy.
- Product Detail returns focus to the exact product row that opened it.
- Add Destination returns focus to the Add action if cancelled; after success, focus moves to the new/updated Product Line or the originating context according to the active platform.
- Escape closes a non-destructive contextual surface on desktop. It must not silently discard an edited draft or confirm a destructive action.
- Back navigation distinguishes closing a contextual surface from leaving the current feature View.
- When a keyboard is open, dismiss/commit controls must remain reachable and must not be hidden under the keyboard.
- Overlay stacking is intentionally shallow: one active decision surface over one parent context. Avoid nested sheets for a single task.

### 7.3 Interruption and return

- Returning from Catalog to a draft restores the same draft, Gift Set, scroll position and relevant local context.
- Switching to another draft preserves the previous draft independently.
- Closing Product Detail without Add discards only the transient pending quantity intent; it does not create or mutate a draft.
- Navigating away while a local draft mutation is pending must follow the PCR-01 durability/recovery contract defined in RD-03. ED must not invent a new save model.

---

## 8. Motion physics and journey choreography

Motion is a feature-owned expression of physical continuity. It must not be a decorative cascade applied uniformly to every screen.

### 8.1 Motion principles

1. **Cause and effect:** movement begins at the user's action and points toward the affected object or destination.
2. **Spatial continuity:** a surface appears to come from its origin; dismissal returns toward that origin.
3. **Interruptibility:** a gesture can take control of a transition; the system must not fight the user's finger.
4. **Elasticity with restraint:** overshoot is small, damped and proportional to gesture velocity. No springy bounce on dense data rows or destructive confirmations.
5. **Locality:** only the changed surface, row, value or region animates. Do not replay the entire workspace for one line update.
6. **Truthfulness:** numeric transitions animate between valid values only; animation never fabricates data readiness or completion.
7. **Input priority:** touch, scroll, keyboard and camera interactions remain responsive while motion runs.

### 8.2 Product Detail bottom-sheet choreography (mobile reference sequence)

This is the primary example of the requested staged arrival:

- **T0 — Trigger:** user taps a product row. The row acknowledges the press immediately.
- **T1 — Lift:** backdrop fades in while the sheet rises from the bottom with a damped spring. It first lands at a deliberate preview height (approximately 58–66% of the usable viewport), not full screen.
- **T2 — Landing:** the product identity, applied price and primary Add/expand controls become visible. The user can act immediately; the sheet does not block the catalog longer than needed.
- **T3 — Progressive reveal:** supporting price context, stock, identifiers and quantity controls reveal in short, ordered groups. The reveal is tied to the current Product Detail content, not a generic page-wide stagger.
- **T4 — Settle:** the sheet reaches its resting position with no repeated bounce. A small amount of overshoot may occur only when the gesture has meaningful velocity.
- **Expand:** dragging the sheet upward expands it to a full-height inspector; dragging downward dismisses it when the gesture crosses the feature's dismissal threshold.
- **Return:** dismissing the sheet reverses the path and restores the exact originating row/scroll context.

The preview height is a design target to validate on real iPhone/Android viewports, not a fixed CSS height. Content, safe areas and keyboard state determine the actual geometry.

### 8.3 Add-to-Gift-Set choreography

- The selected product row/detail image compresses slightly on press to acknowledge selection.
- After Add is confirmed, a short trajectory or shared-element cue connects the product to the target Gift Set context.
- The destination Gift Set indicator responds once; the new Product Line enters at its insertion position.
- Per-set subtotal, group total and Collection summary update only from the valid local calculation. Values may count/roll to the new amount, then settle.
- If the Add Destination surface was required, the motion connects the chosen destination back to the product intent; do not animate the product as added before the target is confirmed.

### 8.4 Gift Set and Collection choreography

- Switching Gift Sets changes the editor content with a local directional transition; the Collection shell and set navigation remain stable.
- Adding/removing a Product Line animates only the affected row and impacted monetary values.
- Changing `set_quantity` animates the group total, not the per-set subtotal.
- Changing `quantity_per_set` animates the relevant line amount and per-set subtotal; group total follows the correct multiplication.
- Opening Collection Review transitions from composition to summary. Gift Set groups retain their identity and ordering; do not flatten or reorder them for animation convenience.
- Commit confirmation is a deliberate surface arrival, not a celebratory full-screen effect. On success, the committed state is acknowledged once and the user is routed to Collection Detail or Picked list according to the action context.

### 8.5 Motion timing and physics envelope

Use these as starting ranges for prototype evaluation, not immutable global tokens:

| Motion | Initial target | Character |
|---|---:|---|
| Press acknowledgement | 70–120 ms | Immediate, no scale overshoot |
| Product Detail sheet lift | 320–460 ms | Damped spring, slight controlled overshoot only on gesture-led arrival |
| Backdrop appearance | 180–260 ms | Opacity-only, synchronized with sheet lift |
| Staged detail reveal | 45–90 ms between groups | Short, content-led, never delays interaction |
| Product-to-Gift-Set cue | 180–300 ms | Directional, one-shot |
| Product Line insertion/removal | 160–240 ms | Local height/opacity/position; preserve list stability |
| Gift Set view switch | 180–280 ms | Short directional transition |
| Review surface transition | 220–340 ms | Clear change of task, retain Collection context |
| Monetary value settle | 220–420 ms | Data-backed interpolation, tabular numerals |

A spring implementation may expose stiffness/damping/mass or equivalent parameters. Tune it against real devices and interruption tests; do not encode the above timing table as a mandatory app-wide motion engine. Evaluate existing Motion/WAAPI/CSS capabilities first. If they cannot provide gesture takeover, velocity continuity or cancellation for this surface, a feature-local mechanism may be proposed with explicit ownership and cleanup.

### 8.6 Cancellation, lifecycle and reduced motion

- Enter/exit transitions are symmetric in spatial direction but may have different duration/easing when the user's trigger differs.
- A second action during motion must either retarget the current transition or cancel it safely; never leave a stale overlay, focus trap or invisible hit target.
- Unmount, Page deactivation, account switch and browser backgrounding must cancel transient animation work and release listeners/frames.
- `prefers-reduced-motion` removes spatial travel, stagger and numeric rolling where needed; state changes remain immediate and understandable.
- No essential control is delayed until an animation completes.
- Avoid animating large blur/filter regions, expensive shadows or layout-heavy properties on low/mid-range phones. Prefer transform/opacity for travel and reserve layout animation for small local insertions.

---

## 9. ED ↔ PCR-01 contract at every surface

ED owns the experience/interaction clock. PCR-01 owns the data/business clock. The two timelines run concurrently and must not impersonate one another.

| Experience situation | ED responsibility | PCR-01 / data responsibility |
|---|---|---|
| Catalog opens | Enter Catalog and reveal its structure from the navigation trigger | Show cached valid catalog immediately; if no valid catalog exists, show truthful bootstrap/unavailable state |
| Catalog refreshes in background | Preserve layout and current user focus | Keep last-known-good rows until a valid replacement commits |
| Product Detail opens | Start sheet transition immediately; reveal available content in its staged order | Supply only valid product/price/stock values; no draft is created by inspection |
| Product Add | Animate user intent toward the chosen destination | Persist local Working Draft mutation independently of motion completion |
| Draft Library opens | Show local work queue and empty/error states clearly | Enumerate only recoverable local drafts; do not include committed records |
| Gift Set Editor opens | Establish editor structure and selected-set context | Preserve valid Product Lines and their source/price provenance |
| Price/source changes | Animate only affected values/rows after a valid replacement is available | Retain last-known-good and surface only real affected-line consequences |
| Collection Review opens | Transition to review without waiting for background processing | Provide valid calculated totals; distinguish planned and actual counts |
| Commit begins/succeeds/fails | Show pending/success/failure feedback tied to the explicit user action | Only successful atomic commit creates committed state and post-commit event; failure preserves draft |
| Picked list receives event | Do not show a generic animation solely because background data changed | Reconcile against current authoritative committed source/revision before updating cache-backed content |

Rules:
- A View/sheet transition never waits for a catalog refresh, cache read or background computation if its structure can be shown honestly.
- Valid cached data is not held back to synchronize with a reveal timeline.
- Do not animate an unresolved or stale value as if it were final.
- A background commit/reconciliation is not itself a staff-facing celebration or success toast.
- Data arriving mid-transition may join only if identity and layout stability are preserved; otherwise update the affected region after the current transition.

---

## 10. Cross-surface overlap and action-ownership audit

The redesign must remove the current ambiguous ownership where the same selected-products panel is rendered in the desktop aside and mobile sheet, while one builder owns catalog, selected lines, library, save and detail state.

| Potential overlap | Correct owner | Separation rule |
|---|---|---|
| Product browsing vs draft creation | Catalog owns browsing; Add Destination owns first-add routing | Opening/inspecting never creates a draft |
| Pending quantity vs saved Product Line quantity | Product Detail owns pending Add intent; Gift Set Editor owns persisted `quantity_per_set` | One quantity command is applied to one explicit target; no duplicate competing state |
| `quantity_per_set` vs `set_quantity` | Product Line vs Gift Set | Separate labels, controls and calculations |
| Customer planned count vs actual count | Customer Collection planning vs Gift Set quantities | Display both; do not auto-correct one from the other |
| Draft Library vs Picked Gift Baskets | Local draft lifecycle vs committed shared lifecycle | Separate navigation, copy, status and destructive actions |
| Gift Set Editor vs Collection Review | Composition vs whole-collection decision | Review is read-only summary until user explicitly returns to edit |
| Save/commit vs local autosave | Commit Confirmation/Collection Review vs local draft persistence | Autosave never means shared/committed |
| Delete draft vs archive Collection | Draft Library vs Picked/Collection Detail | Different confirmation, consequence and API lifecycle |
| Product Detail vs scanner | Product Detail is the destination; scanner is an input modality | Scan resolves product identity; it does not imply POS bundle expansion |
| Background cache update vs user feedback | PCR-01 owns data validity; ED owns interaction response | No generic “updated” toast for silent background work |
| Collection Detail Edit vs new draft | Collection Detail owns explicit edit entry | Edit copy records base committed revision; no silent mutation |

**No-occlusion acceptance:** every primary action, quantity control, group total, focus target and bottom action must remain visible/reachable at supported viewport sizes and with the virtual keyboard open. No sheet may cover the only route back or hide the final Product Line action. The same business operation must not be independently editable in two surfaces at once unless both are explicit projections of the same command/state.

---

## 11. Accessibility, performance and responsive acceptance

### Accessibility
- Full keyboard path for desktop Catalog, Draft Library, Editor, Review and Picked list.
- Visible focus indication and logical focus transfer on every surface open/close.
- Accessible names and state announcements for icon-only controls, quantity steppers, filters and destructive actions.
- Do not use color alone for stock, price-change, conflict, offline or archive state.
- Maintain text zoom/reflow, Vietnamese diacritic legibility, long product names and large monetary values.
- Respect reduced motion; preserve the same task outcome and control order.
- Touch targets and sheet drag handles must be usable without requiring precise gestures; provide visible close/expand controls.

### Performance
- Motion must not block typing, scrolling, scanner preview or quantity interaction.
- No full-screen blur or continuous animation while idle.
- Large lists should preserve scroll position and avoid re-rendering the whole workspace for one Product Line change.
- Product image failure must not shift the row geometry or remove the Add control.
- Verify cold/warm cache behavior separately from visual transition tests.

### Required runtime matrix for implementation/acceptance PRs

| Dimension | Minimum coverage |
|---|---|
| Desktop | Wide viewport, keyboard navigation, mouse focus, dense Gift Set and Collection Review |
| Mobile iOS | Safari/WebKit, safe areas, keyboard, sheet drag/expand/dismiss, interrupted transition |
| Mobile Android | Chromium, gesture/scroll arbitration, mid-range performance |
| Tablet | Split-view threshold and single-pane fallback |
| Accessibility | Reduced motion, text zoom, screen reader labels/status, keyboard focus |
| Data states | Empty catalog, valid LKG, stale LKG with refresh, unresolved line, offline, commit pending/success/failure |
| Draft states | No draft, one draft, multiple drafts, switch/resume/delete, interrupted local save |
| Collection states | Display, Customer, planned ≠ actual, multiple Gift Sets, archived, concurrent committed revision |

This PR defines the acceptance contract; it does not claim those runtime checks have been performed.

---

## 12. Implementation boundaries and handoff

### RD-02 decisions locked for downstream work
- Catalog is the landing View.
- Catalog and Product Detail are read-only until explicit Add.
- Add without a target must resolve a destination before mutating local draft state.
- Draft Library and Picked Gift Baskets are separate destinations.
- Collection Workspace contains distinct Gift Set Editor and Collection Review tasks.
- Desktop and Mobile have different compositions.
- Product Detail mobile sheet uses a preview landing state and progressive reveal.
- Product Line quantity and Gift Set quantity have distinct labels, placements and motion consequences.
- The visual language is contemporary retail atelier / gift-workbench using shared semantic foundations with feature-local expression.
- Motion is causal, spatial, interruptible and data-truthful; no universal animation template is mandated.
- Cross-surface action ownership and no-occlusion rules are explicit.

### Deferred to RD-03 — PCR-01 Data Architecture
- Exact mapping from each surface/action to data selectors, local draft records, catalog/price validity, LKG and background lifecycle.
- Multiple draft IDs and recovery behavior.
- Pending Add intent versus persisted Product Line command.
- Collection/Gift Set/Product Line data projection and calculation validity.
- Commit result, revision and reconciliation signals at the UI boundary.
- Error/partial/unavailable states backed by actual source semantics.

### Deferred to RD-04 — Persistence & Integration
- Physical schema/migration, RPC, RLS, transaction and idempotency implementation.
- Committed nested Collection persistence and replicated-cache payload.
- Backward compatibility and rollout strategy.

### Deferred to RD-05 — Feature Implementation
- Source components/CSS replacement, feature-local motion implementation, browser tests and bounded migration slices.
- No parallel legacy and new UI paths should remain after a surface is fully migrated; retirement is part of the implementation slice.

### RD-02 exit criteria
- [x] HMP-RD-01 business entities and state boundaries used without reinterpretation.
- [x] All primary surfaces and their task ownership specified.
- [x] Desktop and Mobile compositions differentiated; Tablet evaluated.
- [x] Visual language, typography, iconography, surface material and density grammar specified.
- [x] Motion physics, staged reveal, gesture behavior, interruption and reduced-motion behavior specified.
- [x] ED ↔ PCR-01 ownership boundary specified per journey.
- [x] Cross-surface overlap and no-occlusion audit included.
- [x] Source facts separated from proposed experience and unperformed runtime checks.
- [x] RD-03 confirms data feasibility and maps the exact data states to these journeys (closed in HMP-RD-03; PCR-01 architecture is authoritative).
- [x] RD-05 VS-01 and VS-02 browser implementation acceptance completed (VS-02 CI #3955 / run `49730590617`; 6 responsive/runtime + 48 Data Platform tests, including the full Draft Library lifecycle). Physical-device acceptance is explicitly separate and remains RD-06.

RD-02 remains the design architecture contract. VS-01 and VS-02 browser implementation/acceptance gates are complete as recorded above. The Draft Library now has a distinct full View and mobile-safe entry from the Active Draft Inspector; this does not claim physical-device visual/runtime verification, which remains RD-06.

---

## 13. ED remediation scope lock — VS-01 / VS-02 (2026-12-16)

The architecture in §§1–12 remains the long-range HMP-RD-02 product architecture. The active remediation scope is deliberately narrower: **perfect the already-implemented VS-01 and VS-02 experience before starting any later business slice.** This section controls the current PR/workstream so that long-range destinations in §§3–4 are not mistaken for permission to implement them now.

### 13.1 Existing surfaces only

The current source-backed surface inventory is:

| Existing implementation | Current task | Remediation boundary |
|---|---|---|
| VS-01 Catalog | Search, browse, clear search, barcode lookup, inspect product | Recompose discovery field and result row; preserve search, scroll and source data |
| VS-01 Product Detail | Inspect identity, price/promotion, stock, identifiers, pending quantity | Rebuild detail hierarchy and element choreography; preserve explicit Add boundary |
| VS-01 Add Destination | Choose an existing Draft or create a new Display/Customer Draft | Improve decision clarity, field composition, validation and result feedback; no new destination type |
| VS-01 Active Draft Inspector | Inspect current local Draft/Gift Set/Product Lines and totals | Improve workspace composition, density, quantity feedback and Dock clearance; do not add Gift Set Editor workflows |
| VS-02 Draft Library | Find/select/inspect/rename/delete/resume existing local Drafts | Redesign retrieval and actions; keep one canonical library and existing local persistence |
| VS-02 Recovery area | Inspect and recover preserved local records | Make provenance, consequence and recovery result clear; preserve source data until successful recovery |
| VS-01/02 modal surfaces | Product Detail, Add Destination, rename, delete and destructive confirmation | One active decision surface over its parent; correct focus, scroll, Shell, backdrop and return ownership |
| VS-01 Scanner | Barcode input from the existing scanner runtime | Preserve camera/session owner; coordinate close, focus and Shell restoration through existing lifecycle |

The exact JSX/source inventory remains authoritative. If a source view is not listed because it is a substate of one of these surfaces, it may be refined as a presentation state; it must not become a new business workflow.

**Explicitly not active in this remediation:** Gift Set Editor, Collection Review/Commit, Picked Gift Baskets, Collection Detail, Commit Confirmation, archive lifecycle or any VS-03+ destination. These remain long-range HMP architecture and are not to be built, mocked as if implemented, or added to the current acceptance checklist.

### 13.2 Required ED reconstruction per existing surface

For each listed surface, the implementation record must capture:

1. **Composition:** hierarchy, information density, alignment, spacing rhythm, content grouping, focal point and responsive reflow.
2. **Visual language:** feature art direction, semantic color roles, typography, icon family/optical sizing, surface material, depth, edge, shadow, blur, clipping and contrast.
3. **Component craft:** every actual result row, field, tab, stepper, button, icon action, status, menu, inspector, dialog and empty/recovery item.
4. **Interaction:** pointer hover where supported, press/release/cancel, touch, keyboard, focus, gesture ownership, hit target, disabled reason and pending/result behavior.
5. **Element choreography:** deliberate enter/exit/morph/count-up/gesture/static decision for each meaningful text, icon, image, price, stock value, status and action. Do not substitute a generic parent cascade for the element map.
6. **Platform composition:** separate Desktop, iOS Safari and Android Chrome layouts/input contracts. Tablet is evaluated as its own width/orientation case where the current surface supports it.
7. **Lifecycle:** interruption, reversal, cancellation, unmount, page visibility, reduced motion, focus restoration, scroll restoration and resource cleanup.
8. **PCR-01 truth:** source validity, pending local intent, durable result, LKG, failure/unknown and recovery must each map to a truthful visible state.

A meaningful element may deliberately remain static. It may not remain undesigned by omission.

### 13.3 Visual and interaction quality target

The target is a premium, tactile, calm retail workbench—not a generic dashboard. This does not prescribe one material for every surface.

- Catalog should optimize scanability and price/stock recognition, not maximize card count or decoration.
- Product Detail should establish identity and applied price first, then reveal supporting facts and quantity/action in a deliberate order.
- Add Destination should read as a clear choice with a visible consequence, not a dense generic form.
- Active Draft context should be visually distinct from the Draft Library and should not compete with Catalog for the same visual priority.
- Draft Library should optimize retrieval and safe action. Mobile must not simply stack the desktop list and inspector into a long page if that breaks selection continuity.
- Recovery must look different from an ordinary editable Draft because it carries preservation semantics.
- Feedback must not be injected into normal document flow when it can shift the employee's current task. Use an anchored/stable owner region or an owning-control morph; keep persistent corrective text adjacent to the field/item that needs correction.
- No decorative layer may obscure product price, stock, active work, keyboard input, focus target or the persistent Shell Dock.

### 13.4 Motion and state choreography target

- Contact response is immediate and soft, with controlled elasticity and a settled resting state. Do not apply the same bounce to every control.
- Product Detail reveal is element-led: product identity/art, applied price, promotion/stock, identifiers, quantity and Add action each receive an intentional order and treatment.
- Monetary count-up/rolling is tied to an actual valid source/calculation change, ends on the exact value and does not replay on harmless rerenders.
- Product Add feedback may connect the product to its selected Draft/line, but only after the explicit operation succeeds. No “added” motion/state before durable IndexedDB confirmation.
- Draft selection, rename, delete and recovery update only the owning item/region; do not animate the whole library for one mutation.
- Shell/Page transition and feature-local overlay motion are separate owners. The persistent Dock must not participate in Page pan or remain an invisible hit target.
- Animation playback state is not domain state. An interrupted or cancelled animation must settle to the current authoritative UI state.

### 13.5 ED ↔ PCR-01 interaction contract

| Current action/state | Data truth | Experience consequence |
|---|---|---|
| Search / inspect | Read-only Catalog row from Feature Cache/LKG | No Working Draft is created; no mutation feedback |
| Change Product Detail quantity | Pending Add intent only | Immediate local stepper feedback; discard on close unless Add is explicitly continued |
| Open Add Destination | No durable change yet | Show the chosen target and pending product/quantity |
| Confirm first Add | Atomic Collection + Gift Set + Product Line transaction | Show pending only during the transaction; confirm/morph only after success |
| Inspect Draft Library item | Owner-scoped local read | Read-only inspection; Resume remains explicit |
| Rename/delete Draft | Local durable mutation | Update only after successful local operation; failure retains original item |
| Recover quarantined record | Original raw record remains protected | Recovery success only after the recovery transaction; never hide source data prematurely |
| Refresh Catalog in background | LKG remains until a valid new Feature Cache commit | No generic loading/progress/toast; update only affected valid rows |
| Open/close scanner | Existing scanner session and camera lease own teardown | Parent waits for close milestones before unmount, restores focus and Shell after disposal |

This matrix supplements, and does not replace, the canonical PCR-01 and domain contracts.

### 13.6 Current remediation sequence and closure

The current PR's ED-RECON-02C is one integration gate, not the completion of ED for VS-01/02:

1. **02C:** authenticated Home → Tết → Hamper integration; Shell/modal ownership; reference-counted body lock; focus containment/restoration; scanner close coordination; Dock no-occlusion; behavior-based Playwright assertions.
2. **02D:** scanner one-shot/manual close, camera lease/disposal, Escape, focus return and Shell restoration.
3. **02E:** Draft Library focused mobile retrieval, back-to-list and selection/scroll retention.
4. **02F:** test observability and outcome-based assertions for all affected existing surfaces.
5. **ED-VISUAL / ED-INTERACTION / ED-MOTION / ED-PLATFORM / ED-PCR:** coordinated reconstruction of the existing VS-01/02 views, components, states and platform variants.
6. **Integrated acceptance:** exact-head CI and diff review; rendered visual/browser inspection; accessibility and reduced-motion; physical iOS/Android, camera and performance evidence recorded separately.

A phase may overlap in audit/research, but it is not closed until its own source, tests, documentation and evidence are complete. Do not start a later business VS as a substitute for closing this work.

### 13.7 No-debt implementation rule

- Prefer replacing the current component/state/style owner over layering a parallel implementation.
- Reuse the existing Shell overlay registry, reference-counted body-scroll service, Journey/Page host and scanner close coordinator where their contracts fit.
- Do not add a second global overlay manager, focus manager, router, animation runtime, cache, Draft Library or background processor.
- Do not add a motion/rendering dependency until the exact required capability, installed package state, support, payload and lifecycle have been checked.
- Before deleting CSS/selectors/components/hooks, trace all source/test consumers and cascade effects; migrate consumers first, then remove the obsolete active path.
- Temporary compatibility code needs a named removal condition and must not become permanent by default.
- A green test suite is necessary but not sufficient: tests must assert the intended task and visible outcome, not merely a CSS class or implementation fingerprint.

**Current disposition:** VS-01 and VS-02 remain implemented with Partial ED realization. ED-RECON-02C is in progress on PR #367. This addendum locks the current scope and target; it does not claim visual reconstruction, scanner device acceptance or ED closure.
