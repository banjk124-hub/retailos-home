# HMP-VS-00 — Hamper Kit Workspace / Landing View Specification

**Specification ID:** HMP-VS-00  
**Status:** Owner-directed art direction, Mobile carousel, shared-card transition and collapsible local dock specified; revised standalone prototype prepared and Chromium-smoke-tested. Not implemented in RetailOS runtime.  
**Authority:** Hamper feature ED for this View; HMP-RD-04 remains authority for business, source, cache, security and commit boundaries.  
**Baseline:** DEV `main` at `ab843fd9c7a22b5ec5df8394ddda494179669ca6` (PR #376 merge).  
**Scope:** Entry from Seasonal Tết, workspace composition, three peer capability Spotlights, committed Picked Hamper List presentation, local navigation and first-entry/readiness states.  
**Out of scope:** Display/Customer composition, product catalog, customer fields, ready-made feed, pricing, stock reservation, commit, Supabase schema/RPC/RLS, Realtime, cross-device writes and committed-record management.

---

## 0. Decision summary

VS-00 establishes Hamper Kit as a **feature-local View hosted by the existing Seasonal Tết Journey Page**. It is not a new global Journey Page or Retail Module.

The landing View contains:
1. A compact workspace identity and orientation header.
2. Three equal-priority capability Spotlights: Hamper Kit có sẵn, Hamper trưng bày, Hamper khách đặt.
3. A separate **Danh sách Hamper đã pick** region, which may read only successfully committed Display and Customer records when the future committed-record projection exists.

The first VS-00 delivery is an honest workspace shell. Capability cards whose destination workflows do not yet exist are visibly not ready and are not wired to fake actions. Picked List must distinguish “integration not present” from a verified empty list.

**Owner-directed composition:** an expressive **Tết Hamper Atelier** that inherits RetailOS typography and semantic color foundations while giving Hamper a distinct seasonal craft identity. Art direction must be more expressive than the previous restrained/minimal draft: layered Tết motifs, gift/hamper geometry, crafted material and controlled depth, while operational hierarchy and content legibility remain dominant. This is a feature-local visual language, not a new global RetailOS theme.

### 0.1 Fixed by HMP-RD-04

- Three capability Spotlights are peers. Do not demote one through size, order, color intensity or placement.
- Picked List is an output/read region, not a fourth Spotlight or creation workflow.
- Ready-made data belongs to its upstream supplied-kit feed. That feed is not integrated; do not show sample kits or infer zero kits.
- Display and Customer loose-product selection later consume the existing Seasonal normalized projection.
- Picked List later consumes committed Display/Customer records only. Local Working State is never a shared list item.
- No price, budget, monetary total, reservation, decrement, POS result or commit success may be implied in VS-00.
- No Customer PII is shown in Picked List summaries.
- No feature cache, Working State or business record is created merely by opening this View.
- The feature may create local presentation, motion and visual assets. No single component library, global CSS file or motion engine is mandated.

### 0.2 Proposed VS-00 decisions

| Decision | Recommendation | Rationale |
|---|---|---|
| Host | Local View inside `TetSeasonalPage` | No independent Page lifecycle or destination identity is needed yet. |
| Global navigation | Keep existing Tết Shell registration | Avoid duplicate Journey/Shell destinations and preserve parent context. |
| Local navigation | Feature-owned View state + explicit Back | This is movement within the same Seasonal Page. |
| Desktop Spotlights | Three equal columns when readable | Immediate comparison and peer equality. |
| Mobile Spotlights | Horizontal snap carousel; active card is centered, elevated and visually dominant while adjacent peers remain partially visible | Explicit owner decision; center state follows swipe/scroll, not a fixed first card. |
| Picked List | Full-width structured region below Spotlights | Reviewing committed output is a different task from creating a Hamper. |
| Visual direction | Expressive Tết Hamper Atelier, grounded in RetailOS type/color foundations | Owner direction; feature-local art layers retain Tết/Hamper identity. |
| Motion | Small interruptible local timeline; WAAPI is initial candidate | No extra animation dependency is justified yet. |

The former vertical-stack recommendation is superseded. Mobile uses a horizontal, touch-first snap carousel. The card nearest the viewport center receives the active/elevated treatment; users swipe horizontally to bring another peer into focus. All three remain discoverable through partial adjacent-card previews and a deliberate center/scale state.

---

## 1. Source audit and current-state boundary

### 1.1 Verified current implementation

- `src/features/seasonal/TetSeasonalPage.tsx` is the existing Seasonal Tết Journey Page.
- It registers Shell navigation under `seasonal-tet`, with active destination `tet`.
- It currently renders the Seasonal Tết hero, a Tết workspace section, a product-catalog Spotlight and a static Hamper Kit Spotlight.
- The Hamper Kit Spotlight is a non-interactive `article`; it has no route, feature cache, workflow or business action.
- `src/platform/journey/journeyPageRegistry.tsx` resolves Seasonal Tết as a Journey Page. There is no separate Hamper Page resolver.
- `src/features/seasonal/tetSeasonalWorkspaces.css` currently defines a two-card grid and narrow-screen single-column treatment. This is implementation evidence, not a required layout for the new workspace.
- Current styles are split between `seasonalPageBase.css`, `tetSeasonalPage.css` and `tetSeasonalWorkspaces.css`; VS-00 does not require merging them.

### 1.2 Runtime truth

Only the static Hamper Kit entry Spotlight exists. The Hamper Kit landing View, three capability workflows, Picked List UI/cache and all Hamper feature runtime are absent. The DEV clean-slate database has no replacement Hamper schema/RPC. Production is untouched.

### 1.3 Canonical references

- [HMP-RD-04 Architecture Gate](../HMP-RD-04-ARCHITECTURE-GATE.md)
- [Hamper Business Model](../BUSINESS_MODEL.md)
- [Hamper PCR-01 Data Architecture](../PCR01_DATA_ARCHITECTURE.md)
- [Feature Experience Record](../../../experience-design/features/hamper-kit/FEATURE-EXPERIENCE.md)
- [RetailOS ED Workflow](../../../experience-design/WORKFLOW.md)
- [ED Experience Engine](../../../experience-design/EXPERIENCE-ENGINE.md)
- [ED Engineering Tree](../../../experience-design/ED-ENGINEERING-TREE.md)
- [ED Quality Gates](../../../experience-design/QUALITY-GATES.md)
- [PCR-01 v1.2](../../../ai-context/PCR_01_PROGRESSIVE_CONTENT_REVEAL.md)
- [RetailOS Experience System](../../../ai-context/EXPERIENCE_SYSTEM_SPEC.md)
- [Platform Capability Matrix](../../../ai-context/PLATFORM_CAPABILITY_MATRIX.md)
- [JRN-06 System Journey contract](../../../ai-context/JRN_06_SYSTEM_JOURNEY_ROADMAP.md)

---

## 2. User job, operating context and success

### 2.1 Primary job

A store employee enters the Tết workspace, chooses the correct Hamper capability without confusing the three business purposes, and can later inspect committed output from the two custom-pick workflows.

### 2.2 Operating context

- Short, repeated visits during store operations.
- Touch-first Mobile; pointer and keyboard on Desktop.
- Work can be interrupted. The landing View itself must not create or discard Working State.
- Shared devices and account changes require strict data isolation in later slices.
- Connectivity may be absent or unstable. VS-00 must not require network access to render the landing composition.
- The employee should not need to understand cache, feed, Supabase or synchronization architecture.

### 2.3 Success criteria

1. Employees identify the three capability purposes at a glance.
2. All three Spotlights have equal visual and interaction priority.
3. “Not integrated”, “not implemented”, “verified empty” and “has committed records” are unambiguous.
4. Picked List cannot show uncommitted local intent or ready-made catalog entries.
5. Entering/leaving preserves the parent Seasonal context.
6. Touch, pointer, keyboard and assistive technology are supported.
7. Motion does not delay navigation or imply data readiness.
8. Desktop and Mobile are considered independently; Tablet is not automatically approved.

### 2.4 Non-goals

- No analytics dashboard, KPI tiles, charts or generic admin controls.
- No global Hamper search/filter until the committed-list task proves a need.
- No edit, archive, restore, delete, print or export actions.
- No cross-capability copy action.
- No fabricated feed, sample kit, sample committed record or fake count.
- No background-sync indicator, global spinner, progress toast or “Realtime connected” badge.
- No business workflow hidden behind a decorative card.

---

## 3. Navigation and surface architecture

### 3.1 Page / View relationship

```text
RetailOS Journey
└── Seasonal Tết Page (existing destination: seasonal/tet)
    ├── Seasonal Tết overview
    │   └── Hamper Kit Spotlight (entry trigger)
    └── Hamper Kit workspace View (new feature-local View)
        ├── Workspace header + Back to Tết
        ├── Three capability Spotlights
        └── Picked Hamper List
```

The existing `TetSeasonalPage` remains the Journey Page. Hamper Kit is a local View within it.

**Do not add in VS-00:**
- A new `ExperienceDestination` kind or destination ID.
- A new entry in `journeyPageRegistry.tsx`.
- A new RetailModule or Module Registry record.
- A second Shell navigation registration.
- A parallel router, global overlay manager or Journey controller.
- A duplicate global back/exit mechanism.

### 3.2 Entry transaction

Trigger: employee activates the Hamper Kit Spotlight on the Seasonal Tết overview.

1. Accept activation immediately.
2. Retain the existing Seasonal Page instance and Shell navigation ownership.
3. Switch feature-local View from Tết overview to Hamper Kit workspace.
4. Begin local transition immediately; do not wait for cache readiness or network work.
5. Move focus to the Hamper Kit heading after the View becomes active, unless the user has moved focus during transition.
6. Preserve parent Seasonal scroll/return context.

The entry Spotlight must become a semantic interactive control (normally a button) with a full-card hit area. Do not leave it as an `article` with a click handler.

### 3.3 Exit and Back

- A visible “Về không gian Tết” control is always available in the workspace header.
- Back returns to the exact Seasonal overview context: previous scroll position and Hamper Kit entry location remain stable.
- Restore focus to the invoking Spotlight if it still exists and is available.
- Escape may return from the local View only when no child overlay or higher-priority dismissal target is active.
- Do not install a second browser-history router or intercept platform Back without verifying the current Journey/browser-history contract.
- Selecting existing Shell Home navigation remains a global Journey action; it is not replaced by a feature-local Home button.
- VS-00 has no dirty business state, so leaving is an ALLOW path. VS-01/02 must define local View protection for active Working State; do not assume the Page-level Exit Guard automatically covers local View changes.

### 3.4 Focus and context lifecycle

| Event | Required behavior |
|---|---|
| Enter from Seasonal Spotlight | Focus Hamper Kit heading after transition |
| Tab through workspace | Back → any real page actions → three capability cards → Picked List |
| Back to Seasonal | Restore focus to invoking Spotlight |
| Shell navigation to Home | Existing Journey owns transaction; VS-00 has no local dirty state |
| Repeated activation | Ignore duplicate transition requests while one transition is active |
| View unmount / Page exit | Cancel local animation handles/listeners; no background work or persistent state owned by VS-00 |

### 3.5 Feature-local utility dock

The workspace has a feature-local utility dock, distinct from the global Shell dock. It is collapsed by default into a small handle at the lower-right edge of the Mobile workspace. It must not reserve a permanent full-width bottom bar or obscure workflow content.

- Open by a deliberate horizontal swipe from the handle toward the content, or by tapping the handle; close by reverse swipe, tapping the handle, Escape, or selecting a destination.
- Expanded state is a narrow vertical rail that overlays only when explicitly requested. It must not be open by default, steal focus on entry, or remain expanded after leaving the Hamper View.
- The initial VS-00 dock may navigate only to real local anchors already present: workspace start and Picked List. Future capability destinations appear only when implemented; do not show fake active destinations.
- Global Home/Tết navigation remains owned by the existing Shell. The local dock does not duplicate Home or replace the explicit “Quay lại Tết” control.
- Reserve a non-overlap gutter around the collapsed handle so it never covers text, inputs, scanner/camera controls, bottom actions, or scroll affordances in future workflow Views.
- Respect safe areas, keyboard/visual viewport and touch gesture ownership. Swipe gestures must not block vertical page scrolling or horizontal product/catalog gestures inside child workflows; scope the edge gesture to the handle, not the entire screen.
- Keyboard and assistive technology users must have an equivalent named button, `aria-expanded` state, focusable rail actions, Escape dismissal and focus restoration.


---

## 4. Information architecture and content model

### 4.1 Workspace hierarchy

1. **Context / Back:** “Không gian Tết” parent context and explicit return action.
2. **Workspace identity:** “Hamper Kit” title and one-sentence explanation.
3. **Capability chooser:** three equal peers, each explaining its distinct job.
4. **Picked Hamper List:** separate committed-output region, semantically distinct from the creation choices.

Do not add dashboard regions above the Spotlights. The first screen should answer “Which Hamper job am I doing?” before secondary operational detail.

### 4.2 Capability Spotlight content

| Capability | Title | Short description | Readiness truth in VS-00 |
|---|---|---|---|
| Ready-made | Hamper Kit có sẵn | Xem các bộ Hamper được nhà cung cấp chuyển đến cửa hàng. | Upstream feed chưa được cung cấp/tích hợp. |
| Display | Hamper trưng bày | Tự chọn sản phẩm rời để chuẩn bị Hamper trưng bày. | Workflow chưa được triển khai. |
| Customer | Hamper khách đặt | Chuẩn bị Hamper theo yêu cầu đặt của khách hàng. | Workflow chưa được triển khai; Customer PII persistence and commit remain gated. |

Copy is proposed Vietnamese UI content. Do not say “không có kit” for Ready-made: the source is absent, not a verified empty catalog. Avoid wording that confuses “workflow not implemented” with “no business records”.

### 4.3 Capability card anatomy

Each card contains:
- A semantic icon/illustration representing the task, not an emoji.
- A short category/kicker only if it improves scan order.
- Exact capability title.
- One short task description.
- A readiness label with plain-language reason.
- A launch affordance only when the corresponding destination is implemented.

All three cards share comparable footprint, content order, contrast, hit-area geometry and visual weight. Distinct accents are permitted but must not imply priority ranking.

**Not-ready behavior in VS-00:** render a non-interactive status surface or a genuinely disabled native button with adjacent explanation. Do not make the card appear active and then show a dead click, toast or “coming soon” modal. When a later slice delivers a destination, that card becomes interactive as part of that slice.

### 4.4 Picked Hamper List content

Section heading: **Danh sách Hamper đã pick**  
Supporting line: **Các Hamper trưng bày và Hamper khách đặt đã được xác nhận.**

A future row may contain only the RD-04-approved minimum:
- Stable committed Hamper identity.
- Capability type: Display or Customer.
- Human-readable name/summary where the committed contract supplies it.
- Item/set count where the committed record contract supplies it.
- Committed timestamp and revision context where available.

Do not display customer phone or other PII in the landing list. Do not infer an identifier, label, count or timestamp that the record contract does not provide. Detail and management actions are outside VS-00.

### 4.5 Suggested content order and copy

- Parent label: “KHÔNG GIAN TẾT”
- Heading: “Hamper Kit”
- Description: “Chọn cách chuẩn bị Hamper hoặc xem lại các bộ đã được xác nhận.”
- Capability group heading: “Chọn nghiệp vụ”
- Picked List heading: “Danh sách Hamper đã pick”
- Picked List description: “Chỉ hiển thị Hamper trưng bày và Hamper khách đặt đã được xác nhận.”

“Đã được xác nhận” refers to authoritative committed records only, never local Working State.

---

## 5. Data truth and state model

VS-00 is mostly a navigation/presentation surface. It must not create a new data-processing pipeline.

### 5.1 Data ownership

| Region | Future source | VS-00 rule |
|---|---|---|
| Capability metadata | Feature-owned static product definition | Render without network/cache readiness |
| Ready-made status | Ready-made feed contract (not available) | Show source-not-integrated; do not infer empty |
| Display/Customer readiness | Slice implementation/readiness metadata | Show not implemented until destination exists |
| Picked List | Committed-record cache/projection (not implemented) | Render only authoritative committed Display/Customer records after valid local projection |
| Seasonal product catalog | Existing Seasonal normalized projection | Not read by VS-00 landing |
| Employee identity/site permission | AUTH and trusted server-side scope contracts | No role/site authorization invented in this View |

### 5.2 Required list states

| State | Entry condition | Presentation |
|---|---|---|
| Not integrated (current baseline) | No committed-record cache/consumer exists | Explicit “Danh sách chưa được kết nối với dữ liệu Hamper đã xác nhận.” Not empty. |
| Initial local read pending | Future cache exists but first local read has not completed | Stable skeleton/reserved region only if it prevents layout shift; no full-page spinner. |
| Verified empty | Cache read and validation succeeded; committed projection contains zero rows | “Chưa có Hamper nào được xác nhận.” |
| Populated | Valid committed rows exist | Render rows in defined order; do not invent sorting semantics. |
| Stale but usable (LKG) | Last-known-good committed projection remains valid while refresh/source is unavailable | Keep rows visible; show freshness only if operationally meaningful and source-backed. |
| Unavailable, no LKG | No valid local projection and authoritative refresh cannot provide one | Explain list cannot currently be displayed; do not show zero as empty. |
| Invalid projection | Cache validation/reconciliation failed | Preserve valid LKG; otherwise show unavailable state and keep technical details in diagnostics. |

The current VS-00 implementation may ship only **Not integrated**. It must not ship fabricated Verified empty or Populated states.

### 5.3 PCR-01 behavior

- Local View transition begins from employee activation; it does not wait for data.
- Static capability definitions render immediately.
- Future Picked List data renders from a valid local committed projection with LKG continuity.
- Background refresh remains silent. No technical sync progress, global toast, spinning badge or “Realtime” indicator.
- A committed-list invalidation is only a hint to reread authoritative data; the event itself is not a list row.
- Opening VS-00 does not trigger unconditional feature recomputation or create a feature-wide scheduler.
- No Working State is created by opening, viewing or leaving VS-00.

### 5.4 Prohibited visual claims

Do not show:
- Ready-made count “0” while its feed is absent.
- Picked count “0” before a valid empty projection exists.
- Stock availability, reservation or fulfillment state.
- Price, total, budget or savings.
- Cloud/Realtime green dot or “synced” badge without an approved state contract.
- Success animation implying a Hamper was committed.

---

## 6. Composition and responsive behavior

### 6.1 Desktop

- Use available workspace width; do not constrain Hamper to a narrow dashboard column.
- Header is compact and editorial, not a second large hero competing with capability choices.
- Three Spotlights share one row and equal column width when readable.
- Picked List spans the content width below the Spotlights.
- Align list heading/rows to the workspace grid.
- Avoid large blank hero imagery or decoration that pushes choices below the fold.
- At narrower Desktop widths, reflow to two columns with the third card on the next row at equal width; never shrink text to preserve three columns.

### 6.2 Mobile

**Owner decision:** a horizontal, centered Spotlight carousel, not a vertical stack.

- The track uses native horizontal scrolling with CSS Scroll Snap; each card has a stable width and centered snap target.
- The active card is the one nearest the carousel viewport center. It rises optically through scale, vertical offset, elevation/shadow and full opacity. Adjacent cards remain partially visible at lower scale/elevation to communicate that more peers exist.
- Active state is derived from measured visibility/center distance, not a hardcoded first-card selection.
- A deliberate swipe changes the centered card. The page itself remains vertically scrollable; horizontal gesture ownership is limited to the carousel track.
- All three capability Spotlights remain equal in business priority. Elevation communicates current focus, not capability priority or readiness.
- Picked List remains in the same vertical page flow below the carousel; no second independent vertical scroller.
- Respect safe areas and Shell dock. Keep a right-edge clearance for the collapsed feature-local dock handle so it never covers carousel copy or Picked List content.
- At widths where a centered card plus useful adjacent peeks cannot be maintained, tune card width/peek geometry rather than silently switching to a vertical stack. Tablet remains separately review-required.

### 6.3 Tablet

Tablet remains `review-required` under the Platform Capability Matrix. Do not infer approval from viewport width or touch support. VS-00 must not create a Tablet-only feature policy. Before Tablet acceptance, inspect resolved platform context and obtain the relevant product-policy decision.

### 6.4 Scroll ownership

- Page/workspace content owns the primary vertical scroll.
- Capability chooser has no nested scroll container.
- Picked List has no second independent vertical scroller at this stage.
- No sticky/fixed header is required. If prototype evidence supports one, it must not collide with Shell, safe area or visual viewport.
- Back to Tết restores parent scroll position.

---

## 7. Visual direction and art direction

### 7.1 Viable concept directions

| Direction | Character | Strength | Risk |
|---|---|---|---|
| **A. Hamper Atelier** (recommended) | Contemporary craft/workshop: calm editorial structure, tactile but restrained surfaces, capability-specific accent details | Distinct identity with operational purpose and list readability | Must not become decorative or slow to scan |
| **B. Retail Operations Board** | Compact, utilitarian, information-dense, neutral surfaces and strong type hierarchy | Fast scanning and familiar operational density | Can collapse into generic admin dashboard |
| **C. Seasonal Campaign Gallery** | Rich seasonal imagery, expressive color and layered transitions | Strong campaign identity and emotional engagement | Risks making operational tasks look promotional; large visuals reduce above-the-fold utility |

Prototype A first. Keep B as fallback if staff testing shows speed/density dominates. Use C only if genuine campaign imagery exists and the task is more browsing/presentation than daily operational entry.

### 7.2 Hamper Atelier principles

- Art direction is expressive and crafted, not minimal/monotone: use layered Tết/Hamper motifs, gift geometry, woven/ribbon/foil-inspired line work, ornamental seals and controlled material depth. Avoid generic dashboard cards and generic glass panels.
- Keep the RetailOS global font stack and DS semantic foundations. Do not load a separate display font or override app typography globally.
- Reuse the current Seasonal Tết palette family: deep red `#7C252B`, brand red `#A83B3D`, warm coral `#C97958`, warm ivory `#FFF7EA`, and existing Seasonal surface/text/border/focus semantic tokens.
- Layer feature-local material around the Tết base: warm paper, lacquer-like red, subtle metallic/ochre details and restrained jade accents where semantically justified. Three cards remain peers; accents identify capability but never imply ranking.
- Give each capability its own signature: Ready-made = assembled gift/box and seal; Display = curated arrangement/atelier craft; Customer = commissioned gift/order ribbon. Use bespoke SVG/vector geometry, not emoji or unlicensed stock images.
- Art frames and enriches information, not replaces it. Motifs stay behind content and outside hit targets; never lower text contrast or compete with status.
- Texture/grain, foil, light and layered depth are allowed when performance and contrast are measured. Avoid expensive full-surface blur, uncontrolled glow or decorative animation that competes with task execution.
- Do not invent real product/kit photography. No approved Hamper image source is available in VS-00.

### 7.3 Palette and typography alignment

The workspace inherits the RetailOS global font stack and DS semantic text/surface/border/focus tokens. Feature-local art direction reuses the verified Seasonal Tết palette; these values are already present in `tetSeasonalPage.css`, not a newly invented global palette.

| Role | Candidate | Value | Usage |
|---|---|---|---|
| Deep Tết red | Seasonal deep | `#7C252B` | Hero, lacquer/ribbon depth |
| Brand red | Seasonal primary | `#A83B3D` | Primary brand accent |
| Warm coral | Seasonal warm | `#C97958` | Highlights and warm transitions |
| Warm ivory | Seasonal hero foreground | `#FFF7EA` | Tết art and selected contrast surfaces |
| Main canvas/panel/text/border | RetailOS DS semantic tokens | Runtime token values | Inherit from app theme; do not hardcode a parallel global theme |
| Ready-made accent | Ochre | `#B47B3E` | Supplied-kit identity |
| Display accent | Brick | `#A94F43` | Display composition identity |
| Customer accent | Deep jade | `#426B61` | Customer planning identity |
| Focus | Verified DS semantic focus token | Source token | Keyboard focus, not capability meaning |

Verify text/background pairs against WCAG 2.2 AA in rendered colors. Accent color is not automatically suitable for body text. If DS focus token fails on a feature surface, create a local high-contrast focus treatment rather than weakening focus.

### 7.4 Typography proposal

Use the exact inherited RetailOS global font stack. The inspected Seasonal Page styles use inherited typography and DS variables; do not add Inter/Be Vietnam Pro or another font import just for Hamper. No new font dependency for VS-00.

| Role | Size / line-height | Weight | Notes |
|---|---:|---:|---|
| Workspace eyebrow | 11 / 16 px | 650–700 | Optional, short |
| Workspace title | 28–32 / 34–38 px Desktop; 24–28 / 30–34 px Mobile | 700–750 | One H1 |
| Section heading | 18–20 / 26 px | 650–700 | Capability and Picked List |
| Capability title | 16–18 / 23 px | 650–700 | Never truncate title |
| Description | 13–14 / 20–22 px | 400–500 | 2–3 lines where possible |
| Status label | 11–12 / 16 px | 600–650 | Text + semantic shape/icon |
| List primary | 14–15 / 21 px | 600 | Committed record label |
| List metadata | 12–13 / 18 px | 400–500 | Type/time/count if present |

Use tabular numerals for counts/timestamps. Do not use tiny uppercase text for essential business state.

### 7.5 Icon and illustration system

- Ready-made: package/assembled-kit motif.
- Display: open hamper/display composition motif.
- Customer: customer-order/gift-selection motif.
- Picked List: confirmed-record/list motif.

Lucide is an acceptable low-cost baseline for semantic controls. Prototype feature-local SVG marks for Spotlight identity if standard icons do not communicate distinct tasks. SVG is preferred over raster for crisp scaling and controlled geometry. Do not build a global icon abstraction for this View.

---

## 8. Component anatomy and ownership

These are conceptual boundaries, not a mandate to create one component per row or a shared Hamper component library.

| Surface | Conceptual owner | Responsibility |
|---|---|---|
| `HamperWorkspaceView` | Hamper feature | Local View state, entry/exit transition and content |
| `HamperWorkspaceHeader` | Hamper feature | Parent context, H1 and Back |
| `CapabilitySpotlight` | Hamper feature | Capability identity, description, readiness and optional launch |
| `CapabilitySpotlightGroup` | Hamper feature | Equal peer layout and reading order |
| `PickedHamperListSection` | Picked-list read model / feature presentation | Committed output only; no Working State |
| `PickedHamperRow` | Picked-list presentation | Minimum committed summary, if valid rows exist |
| Local status/empty-state composition | Owning region | Not integrated, verified empty, stale and unavailable |

Do not create a generic Card component merely because three Spotlights share a broad rectangular shape. Promote a subcomponent only if implementation proves identical semantics and lifecycle.

### 8.1 Semantic structure

- One `main` landmark for active Page; do not nest a second `main` inside `TetSeasonalPage`.
- Hamper workspace uses a labelled section/container within the existing main landmark.
- Exactly one H1 for the active Page/View context. If parent Seasonal Page renders an H1 while local View replaces it, only the active View heading is exposed.
- Capability chooser uses a labelled section and a list of three items.
- Interactive cards use native buttons/links according to action semantics; disabled entries expose their reason.
- Picked List uses a labelled section and semantic list/table appropriate to actual row density.
- Status text is accessible without noisy live-region announcements on every background refresh.

---

## 9. Interaction and state behavior

### 9.1 Entry Spotlight on Seasonal Tết

| State | Behavior |
|---|---|
| Rest | Clear full-card affordance; pointer cursor where appropriate |
| Hover (Desktop) | Subtle surface/edge response; no layout shift or hover-only information |
| Pressed | Immediate local compression/ink/surface feedback |
| Focus-visible | Strong outline/ring with adequate offset and contrast |
| Activated | Local View transition begins immediately |
| Transitioning | Duplicate activation ignored; no delayed action |

### 9.2 Capability Spotlights

Initial VS-00:
- Ready-made is non-interactive with “Chờ kết nối nguồn dữ liệu”.
- Display is non-interactive with “Chưa triển khai”.
- Customer is non-interactive with “Chưa triển khai”.
- All three remain equally legible and visually balanced; disabled does not mean invisible, washed out or semantically secondary.
- A later slice makes a card interactive only when its real destination View exists.

### 9.3 Picked List

- Current state: “Chưa kết nối dữ liệu Hamper đã xác nhận” (not an empty list).
- Verified-empty is shown only after successful local projection read/validation confirms zero committed records.
- Populated list renders only from committed-record projection.
- No create/edit/archive/delete/duplicate/export/detail action is assumed.
- A row is not clickable until a detail View and authorization contract exist.

### 9.4 Feedback

- Immediate pressed/focus feedback for controls.
- No toast for static readiness labels.
- No confirmation dialog for opening/closing landing View.
- No artificial progress animation while entering.
- Do not announce “Saved”, “Synced”, “Committed” or “Success” in VS-00.

---

## 10. Motion and spatial choreography

### 10.1 Local View enter — shared Hamper Kit card expansion

The transition preserves the identity of the exact Hamper Kit entry card; it is not a generic fade or replacement-page slide.

1. Capture the entry card's rendered geometry, radius, surface, artwork and content as the shared-element source. Keep the original source DOM/focus owner stable; use a visual proxy/clone if moving the live node would break layout or focus.
2. On accepted activation, the whole card expands from its exact on-screen rectangle to the Hamper workspace's full available content viewport. Width, height, position, radius, surface and art scale continuously; the card remains visually recognizable throughout.
3. At the end of expansion, the card resolves into the workspace shell. Only then does the inside composition reveal.
4. Reveal each element according to its own design role: workspace identity/ornament, section heading, active Spotlight carousel, then Picked List. Each may use a different mask/clip/scale/opacity/material transition; do not apply one generic identical stagger to every child.
5. Content becomes readable and interactive progressively without waiting for data/network work. No fake loading or commit animation.
6. The transition is interruptible. If navigation reverses mid-morph, cancel the active timeline and return to the source card's exact geometry; never leave a cloned surface, opacity override or focus trap behind.
7. Preserve parent Seasonal scroll and restore focus to the invoking Hamper Kit entry on Back.

Use a FLIP/shared-element strategy: First/Last geometry capture, Invert and Play. The visual proxy carries the same card artwork/material and remains one continuous object throughout expansion.

### 10.2 Exit / Back

- Back returns to the exact Seasonal overview context and restores focus to the invoking Hamper Kit card.
- Reverse the shared-card expansion to the original card bounds when the source Page is still mounted. If interrupted or source geometry is unavailable, settle safely to the parent View without a visual jump.
- Closing the feature-local dock is independent from leaving the workspace; leaving always collapses it and releases gesture listeners.

### 10.3 Interaction micro-motion

- Press response immediate; settle approximately 90–150 ms.
- Focus appearance has no delayed fade.
- Disabled status surfaces have no press/hover affordance.
- Background data update has no entrance choreography or full-region replay.

### 10.4 Reduced Motion and interruption

- Respect app reduced-motion preference.
- Reduced Motion removes spatial translation/stagger and uses immediate replacement or short opacity transition.
- Back, Shell navigation or higher-priority action cancels current timeline and releases handles.
- Animation never owns focus, business state or action completion.
- Every element ends in deterministic resting state after cancellation, interruption or Page unmount.

---

## 11. Technology and implementation decision

Technology is selected per responsibility. This is a VS-00 recommendation, not a repo-wide mandate.

| Concern | Recommended first choice | Alternative / reconsideration trigger |
|---|---|---|
| Structure and semantics | React + native semantic HTML | Change only if accessibility/runtime evidence requires it |
| Local View state | Feature-local React state/reducer | State machine if nested Views/interruption complexity justifies it |
| Layout/surfaces | Feature-owned CSS module or scoped stylesheet(s) | Another local styling technique if measurable benefit; no global CSS edits for feature-only styling |
| Fine-grain vector art | Inline/standalone SVG | Canvas only for a continuous/high-density visual |
| Local transition | Web Animations API (WAAPI) candidate | Motion for React if already installed and lifecycle integration is simpler; GSAP only if timeline becomes complex |
| Icons | Existing Lucide package for standard controls | Feature-local SVG marks for custom identity |
| Data | Static capability metadata | Future caches are owned by each capability/read model, not landing View |

### 11.1 Engine boundaries

Technology is selected per effect, not by a blanket library rule. Current implementation decision for VS-00:

| Effect | Selected technology | Why / constraints |
|---|---|---|
| Entry card → full workspace | Web Animations API (WAAPI) with FLIP geometry and a visual proxy of the source card | Precise bounds interpolation, per-property timing, cancellation/reverse and no new dependency. Keep original DOM/focus stable. |
| Internal element reveal | WAAPI timelines for bespoke clip/opacity/transform/material choreography; CSS owns static art and layout | Each element gets its own reveal recipe and order. One writer per animated property. |
| Mobile centered carousel | Native horizontal overflow + CSS Scroll Snap + scroll geometry/IntersectionObserver to identify center card; CSS transform/shadow transitions for active elevation | Native touch momentum and low bundle cost; no carousel library. Gesture must not hijack vertical page scroll. |
| Collapsible local dock | CSS transition + Pointer Events for swipe + accessible button/keyboard behavior | Dock is collapsed at lower-right on Mobile, opens only on demand, and is not permanently mounted as a bottom bar. |
| Reduced Motion | `prefers-reduced-motion` plus runtime preference; skip spatial morph/stagger and use immediate state/short opacity where appropriate | Essential content and navigation never depend on motion. |

No Motion/GSAP dependency is justified for this View. Re-evaluate if later workflow choreography exceeds native timeline complexity. Do not combine engines on the same element/property.

### 11.2 Explicitly not selected

- No Three.js/WebGL/Canvas scene: no continuous 3D/spatial task exists.
- No Lottie: no approved animated illustration asset exists.
- No GSAP dependency by default: the timeline is small/local.
- No universal Hamper design system, generic Card framework or global CSS consolidation.
- No new backend or Realtime connection.

---

## 12. Accessibility, localization and input support

- Keyboard: Tab/Shift+Tab in reading order; Enter/Space activates enabled cards; Escape returns only when no overlay owns dismissal.
- Focus is visible, high contrast and not conveyed by color alone; restore focus to invoking Spotlight on Back.
- Screen readers announce workspace heading, capability names/readiness reasons, then Picked List heading and its actual state.
- Disabled controls expose why unavailable; tooltip is never the only explanation.
- Touch hit area: full card; active controls target at least 44 × 44 CSS px.
- Hover is enhancement only; information/actions remain available without hover.
- Support browser zoom and large text without clipped labels/fixed-height cards.
- Verify WCAG 2.2 AA contrast for text, controls, boundaries and focus indicators.
- Reduced Motion preserves state and navigation result.
- Vietnamese copy wraps naturally; no fixed-width label assumptions.
- Live announcements are reserved for meaningful user-initiated outcomes, not cache refreshes.

---

## 13. Failure, recovery and boundary cases

| Scenario | Required behavior |
|---|---|
| Open while offline | Landing shell opens; static capability metadata renders; Picked List uses local committed projection only if valid cache exists |
| No Picked List cache (current) | Show “Chưa kết nối dữ liệu Hamper đã xác nhận”; never verified empty |
| Valid cache but source unavailable | Keep LKG rows visible; no technical sync toast |
| Invalid cache and no LKG | Show unavailable; do not imply zero records |
| Rapid repeated activation | One local transition; no duplicate View/event |
| Back during entry | Cancel/reverse transition and return to Seasonal |
| Shell navigation during local transition | Cancel local transition; existing Journey proceeds |
| Page unmount during animation | Cancel animation/listeners; no leaked resource |
| Account changes | VS-00 retains no employee Working State; future committed cache applies authenticated-user/site isolation |
| Ready-made feed absent | Explain source is not connected; do not show empty catalog |
| Display/Customer not implemented | Explicit not-implemented state; no fake launch action |

---

## 14. Verification and acceptance matrix

### 14.1 Navigation and behavior

- [ ] Hamper Kit Spotlight opens feature-local View inside existing Seasonal Tết Page.
- [ ] No new Journey destination, RetailModule or Shell navigation owner.
- [ ] Back returns to exact Seasonal overview scroll/focus context.
- [ ] Shell Home/Tết navigation uses existing Journey contract.
- [ ] Rapid activation, Back-during-enter and Shell-navigation-during-enter do not create duplicate/stuck transitions.
- [ ] No Working State, feature cache or business record is created by opening landing View.

### 14.2 Capability and Picked List truth

- [ ] Three Spotlights have equal priority and correct purpose/copy.
- [ ] Ready-made says source-not-connected, not zero kits.
- [ ] Display/Customer say not implemented until their own slices deliver real Views.
- [ ] No fake card action, sample kit or fake picked record.
- [ ] Picked List not-integrated state differs from verified empty.
- [ ] Future rows come only from committed Display/Customer projection.
- [ ] No Customer phone/PII in list summary.
- [ ] No price, budget, stock reservation or commit success implied.

### 14.3 Visual and responsive

- [ ] Desktop shows three equal Spotlights where width allows and reflows without shrinking readable content.
- [ ] Mobile presents all three in discoverable vertical stack; no horizontal carousel required.
- [ ] Picked List follows in normal document flow.
- [ ] Shell/dock, safe areas and viewport do not obscure content.
- [ ] Typography wraps at zoom/text scaling; no fixed-height clipping.
- [ ] Tablet not declared supported without separate platform decision.

### 14.4 Accessibility and motion

- [ ] Keyboard and touch reach all active controls.
- [ ] Focus-visible and focus restoration work.
- [ ] Screen reader announces hierarchy and readiness reasons.
- [ ] Reduced Motion preserves task completion and removes spatial reveal.
- [ ] Enter/exit animations are interruptible, reversible and cleaned up.
- [ ] No animation delays action or announces false success.

### 14.5 Engineering and regression

- [ ] No global Journey/Shell architecture duplicated.
- [ ] No global CSS consolidation or mandatory shared card abstraction.
- [ ] Feature-only styles/assets remain feature-owned.
- [ ] No dependency added without prototype evidence and bundle/runtime justification.
- [ ] Existing Seasonal destination tests updated for interactive parent Spotlight and local View.
- [ ] Desktop and Mobile browser tests cover workspace; Tablet remains separately gated.
- [ ] Build, TypeScript, preflight and relevant Playwright tests pass on exact PR head.
- [ ] DEV runtime evidence recorded separately from CI; physical iOS Safari/Android Chrome acceptance not inferred from Playwright.

---

## 15. Open decisions and prototype plan

### 15.1 Owner decisions recorded

1. Art direction must be more expressive/artful, aligned to RetailOS global typography and brand/DS colors, while feature-local Tết/Hamper visual layers retain their own identity.
2. Mobile uses a horizontal center-focused swipe carousel. The centered Spotlight is elevated/floating; adjacent peer cards remain visible as previews.
3. Hamper Kit entry uses a shared-card expansion to the full workspace viewport, followed by element-specific reveals. Each element's reveal behavior is designed individually.
4. A feature-local dock collapses to the lower-right edge on Mobile and opens only on swipe/tap. It must not cover workflow content. Global Shell navigation remains responsible for Home/Tết.
5. Technology selection is delegated to implementation: WAAPI/FLIP for shared-card transition, native CSS Scroll Snap + center geometry for carousel, and CSS + Pointer Events for the local dock. No extra animation dependency is selected.

These decisions do not reopen RD-04 business/data contracts.

### 15.2 Prototype sequence

1. Build the expressive Tết Hamper art direction using RetailOS font/semantic tokens and existing Seasonal Tết colors.
2. Prototype Desktop peer Spotlights and Mobile horizontal center-focused carousel.
3. Exercise shared-card FLIP expansion, per-element reveal choreography, Back reversal/interruption and Reduced Motion.
4. Exercise the collapsed lower-right local dock, swipe/tap open/close, safe-area clearance and no-overlap behavior.
5. Record visual/runtime evidence; then implement the approved VS-00 runtime.

### 15.3 Exit gate

VS-00 specification is complete when this document, linked feature ED record and RD-04 constraints agree. Runtime implementation may begin after owner accepts visual/interaction direction or explicitly authorizes a bounded prototype-first implementation. Completion still requires source, tests, exact-head CI and DEV runtime evidence.

### 15.4 Prototype evidence (exploration only)

A standalone interactive HTML prototype was prepared outside the RetailOS application bundle. It preserves the verified business states and compares:

- A. Hamper Atelier — warm mineral canvas, restrained capability accents and editorial hierarchy.
- B. Retail Operations Board — compact neutral surfaces and denser operational scan pattern.
- C. Seasonal Campaign Gallery — warmer seasonal treatment and more expressive surface color.

The prototype includes the Seasonal entry context, local workspace open/Back, three peer Spotlights, Picked List not-integrated state, Desktop and Mobile compositions, a Tablet exploratory layout (not a support decision), keyboard Escape, focus transfer/return and Reduced Motion control. Its current workspace topbar replaces the existing Page-level “Về Home” shortcut with “Quay lại Tết”, while the Shell Home item remains. This navigation composition is an exploration choice pending owner review. The prototype creates no Working State, sample business record, cache, network request or Realtime connection.

Chromium smoke checks: three capability Spotlights render; Mobile widths 390/360/320 CSS px show no horizontal overflow; cards reflow without clipping; 200% browser-zoom simulation shows no horizontal overflow; Back restores focus to the Hamper entry; Escape during entry returns to the parent; Reduced Motion opens the View without spatial animation. Candidate normal-text contrast checks for the three directions were 4.78:1 (A), 4.58:1 (B) and 4.86:1 (C); candidate focus and status treatments were 5.72:1 and 5.61:1. These are prototype color-pair checks, not a full WCAG audit of the application.

Comparative outcome: A is the strongest overall balance of seasonal identity and operational readability; B is the strongest scan-density fallback; C is the most campaign-oriented and is not recommended for a daily operational workspace without genuine approved campaign imagery. The recommended exploration is A's visual language with selected B-style status/divider discipline. This remains a recommendation, not an owner decision.

Not tested by this prototype: integration into the real React Page/Shell lifecycle, screen-reader behavior, actual iOS Safari/Android Chrome, physical device performance, or production CSS collision. Tablet remains review-required. Prototype evidence narrows the design choices but does not select an owner-approved direction.

**Current disposition:** owner design direction recorded; revised exploration prototype smoke-tested. Runtime implementation still awaits a separate bounded implementation authorization. No RetailOS runtime code, business workflow, cache, database, Worker, Realtime or Production change is included.
