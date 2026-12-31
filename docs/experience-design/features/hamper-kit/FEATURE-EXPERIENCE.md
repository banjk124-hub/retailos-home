# Feature Experience Record — Hamper Kit

**Status:** Existing Hamper Kit landing/runtime remains the foundation. Current custom workflow is one Hamper tự chọn journey; Customer is an optional association resolved at Review, not a separate entry or workflow. A Context without Customer is a normal Context with a null Customer association, never a no-Customer/anonymized Customer or a separate display record. Display workspace is the runtime foundation; its full ED audit, platform presentation reconciliation and owner/device acceptance remain open.  
**Owner approval scope:** One custom Hamper workflow with optional Customer association, a separate deferred Ready-made entry, and one shared Picked List. This does not imply approval of every child View or runtime interaction.  
**Last verified source commit:** `385c0abb7311d5b71f1c0f819bfee444796463bf` (PR #428 merge; exact post-merge CI #4960 SUCCESS).  
**Related domain contract:** [Hamper business model](../../../seasonal/hamper/BUSINESS_MODEL.md)  
**Data contract:** [Hamper PCR-01 Data Architecture](../../../seasonal/hamper/PCR01_DATA_ARCHITECTURE.md)

> This is the feature-owned ED authority. It is not a runtime implementation claim. Every vertical slice must refine and implement its own ED details without narrowing the full ED discipline.

## 1. Business frame

### Employee jobs

- Compose one or more Hamper configurations from loose Seasonal products in one Hamper tự chọn workflow.
- Optionally resolve a Customer and choose a new/supplement destination at Review; no-Customer Contexts remain valid.
- Inspect committed output in one Picked Hamper List; Customer association changes grouping, not data/workflow ownership.
- Ready-made supplied kits remain a separate deferred read-only capability until its upstream feed is approved.

### Intended outcome

A staff member can enter the correct Hamper workflow immediately, work without losing transient intent, understand the real product/price/stock context, confirm a complete Hamper, and see the committed result shared across authorized devices.

### Capability boundaries

| Entry | Employee intent | Output |
|---|---|---|
| Hamper Kit có sẵn | Browse supplied kits | Separate deferred read-only supplied-kit capability |
| Hamper tự chọn | Compose one or more Hampers from loose products; optionally identify a Customer at Review | One committed Context with nullable Customer association and one-or-more Hamper configurations |
| Danh sách Hamper đã pick | Inspect committed output | Read-only projection of all committed Contexts; presentation derives from Customer association |

## 2. User and operating context

- Primary user: store employee preparing or reviewing Hamper compositions.
- Environment: retail floor/backroom context with interruptions, shared devices and varying connectivity.
- Input: touch-first mobile use, with desktop pointer/keyboard operation where supported by RetailOS.
- Task cost: wrong product identity, wrong quantity, stale price or false commit feedback can create operational rework.
- Privacy: customer name/phone are sensitive operational data; expose only to authorized users and retain only the approved fields.
- Device variants: Desktop and Mobile share business outcomes but may use different navigation, composition, information density and interaction arrangements. Tablet remains governed by the platform capability policy; do not infer a third layout from a breakpoint.

## 3. Proposed experience architecture

### 3.1 Page / View map

| Level | Stable identity (proposed) | Responsibility |
|---|---|---|
| Seasonal Tết Page | Existing Seasonal Tết destination | Parent context and entry |
| Hamper Kit Page | `seasonal.tet.hamper-kit` | Landing, two entries and picked-list section |
| Ready-made View | `hamper-kit.ready-made` | Deferred browse of supplied kits |
| Hamper tự chọn View | `hamper-kit.display` (existing runtime identity retained) | Unified compose/review/commit; Customer is optional Review association |
| Picked-list section | `hamper-kit.picked-list` | Read committed Contexts regardless of Customer association |

The Landing has two entries: Ready-made (deferred) and Hamper tự chọn (current custom workflow). Customer is not a Spotlight or separate task View; it is resolved within Review. The picked list is a persistent lower section, not another creation mode.

Recommended navigation model: one Hamper Kit Page inside the existing Seasonal Tết Journey, with feature-local Views and owned overlays. Do not create a competing global Journey controller or duplicate the application destination registry. Reassess Page versus View only if source/runtime evidence proves that a workflow requires an independently addressable destination, independent lifecycle or separate resource ownership.

### 3.2 Landing composition

**Desktop / wide layout**
1. Existing authenticated Shell and Seasonal Page host.
2. Hamper Kit identity/header region.
3. Two entry cards: Ready-made (deferred) and Hamper tự chọn (current workflow).
4. Picked Hamper list beneath the card row, full content width.

**Mobile layout**
- Preserve the two entries in a horizontal, touch-scrollable rail with snap alignment; do not squeeze cards into unreadable narrow columns.
- Keep a visible cue when more content is available and preserve keyboard/accessibility access to both entries.
- Place the picked list below the rail in the normal vertical content flow.
- Avoid a fixed overlay or bottom dock that obscures the list or primary controls.

**Tablet**
- Select composition from the actual platform capability contract and observed viewport/device behavior. Do not force desktop columns or infer a new product mode from CSS breakpoints alone.

### 3.3 Surface hierarchy

| Surface | Role | Ownership |
|---|---|---|
| Shell / Journey host | Global navigation, Page lifecycle, safe exit | Platform |
| Hamper Kit page surface | Workspace identity and persistent context | Hamper Kit |
| Spotlight surface | Peer entry affordance | Hamper Kit |
| Workflow surface | Task-specific catalog, composition and review | Owning capability |
| Product detail surface | Product identity and selection intent | Workflow |
| Customer information surface | Optional Customer identity/details resolved at Review | Unified Hamper workflow |
| Review/confirmation surface | Exact payload being committed | Owning workflow |
| Picked-list surface | Committed shared records | Picked-list projection |
| Dialog/sheet/popover | Temporary local decision or detail | Feature-local overlay, coordinated with Shell |

Do not create an additional global overlay manager, body-scroll-lock implementation or Journey controller. Reuse platform contracts where their lifecycle fits; feature-local surfaces/engines remain allowed with explicit ownership.

## 4. End-to-end journeys

### 4.1 Ready-made kits

Entry Spotlight → ready-made View → truthful source-readiness state → supplied-kit list → kit detail → return to exact list context.

The upstream feed is not yet known. Do not fabricate kits, prices, composition or availability. Do not present a ready-made kit as a committed custom-picked Hamper. Any later action that copies a ready-made kit into a customer/display workflow requires a separately confirmed business rule.

### 4.2 Hamper tự chọn

Hamper tự chọn entry → establish transient Working Context only when an actual employee action requires it → browse/search/filter → product detail → explicit add → one-or-more Hamper configurations → Review (resolve optional Customer association) → explicit confirmation → authoritative Context commit → committed local cache → Picked List row → post-commit cross-device invalidation/reconciliation.

Exit before confirmation preserves only transient local Working State under the approved recovery/retention policy. It must never appear in the shared picked list.

### 4.3 Optional Customer identification at Review

The employee follows the same Hamper tự chọn journey regardless of Customer status: product discovery → detail → explicit add → one-or-more Hamper configurations → Review. At Review, no Customer selected yields the same Context with a null Customer association; a resolved Customer associates that same Context and allows multiple Hampers for that Customer. There is no separate Customer entry, duplicate composition workflow or display-to-customer conversion. Customer fields and matching rules require audit against the actual Customer dataset before UI/schema implementation.

### 4.4 Picked-list reading

Landing Page → Picked Hamper List → inspect a no-Customer Context or Customer-associated Context group → open a Hamper and its Product Lines → return to the same list position/context.

The list is read from the committed-record cache. It never reads a transient local Working State as if it were shared content. List detail/edit/archive semantics remain subject to the domain contract and owner decisions.

## 5. Information architecture and content hierarchy

### Landing Page
1. Hamper Kit page identity and short operational description.
2. Two entry cards: Ready-made (deferred) and Hamper tự chọn (current).
3. Picked Hamper list, visually distinct from the creation entry cards.
4. Truthful empty state when no committed records are available locally.
5. No technical sync/progress status.

### Spotlight card anatomy

Each peer card uses the same structural hierarchy:
- semantic icon;
- short kicker/category label;
- clear title;
- one concise operational description;
- explicit launch affordance;
- optional business-readiness state only when it conveys a real limitation.

The cards must be equal in interaction priority, visual weight, hit-target quality and hierarchy. Different accent treatments may distinguish their purpose, but no card is visually demoted to a secondary action.

### Picked-list row anatomy

At minimum, the row must support stable Context/Hamper identity, a human-readable summary, Hamper/configuration count, optional Customer presentation when associated, and committed time/revision context where available. Do not expose customer phone in the list row by default. Do not expose customer phone in the list row by default. Additional fields and filters require evidence from the actual staff task.

## 6. Visual language and craft direction

- Start from the existing Seasonal Tết brand context and current Hamper Kit red/ivory entry treatment; this is a seed, not a final locked art direction.
- Use DS semantic tokens for shared text, surfaces, focus and status roles. Feature-local surface composition, material, icon treatment and visual effects may be created when ED demonstrates a clear benefit.
- Keep the two Landing entry cards in one coherent family. Picked List is a separate output surface with its own information hierarchy.
- Use distinct but semantically justified accent cues; do not use color alone to communicate function or state.
- Use vector iconography with a consistent optical size/stroke grammar. Icons must be meaningful, not decorative emoji.
- Typography must distinguish kicker, title, description, product identity, price, quantity and metadata. Numeric content must remain legible and aligned.
- Surface depth, border, material, shadow and translucency must support grouping and hierarchy, not compete with operational content. Avoid heavy blur/glass that reduces readability or performance.
- Maintain stable card geometry for short/long localized text. Avoid text truncation that hides task meaning.

Final colors, exact typography scale, material recipes, icon set and component tokens are validated in the visual prototype; do not invent a new global token system for Hamper.

## 7. Interaction and physical response

| Input/state | Required response |
|---|---|
| Pointer hover | Subtle affordance/elevation only; no hover-only action |
| Pointer down / touch down | Immediate local pressed response at contact |
| Release / activation | Trigger navigation/action immediately after accepted input; do not wait for motion completion |
| Cancel / gesture handoff | Return to stable surface state; preserve scroll ownership |
| Keyboard focus | Distinct focus-visible treatment, not confused with selected state |
| Selected View | Clear persistent selected/active identity |
| Disabled/unavailable | Explain the business reason; do not imply a working destination |
| Pending commit | Only after employee initiated commit; keep interaction truthful and local |
| Commit success | Show success only after authoritative commit and required local reconciliation |
| Commit unknown | Preserve intent and present a safe recovery path; never claim success or encourage a duplicate commit |
| Background cache update | No generic toast, badge, progress, spinner or page replay |

Touch targets, focus order, Escape behavior, focus restoration, screen-reader labels and reduced-motion alternatives are specified for each actual control during its vertical slice.

## 8. Motion physics and journey choreography

### 8.1 Landing entry

The accepted workspace transition begins from the actual Hamper Kit card and does not wait for Seasonal or Hamper cache readiness.

Proposed reveal order:
1. Page structure and stable background/surface establish.
2. Hamper Kit identity/header enters.
Two Landing entries reveal as one grouped composition with a restrained stagger.
4. Picked-list heading and truthful local committed-cache state appear.
5. Interaction-ready/focus ownership is established.

Within each Spotlight, the intended reading order is icon → kicker → title → description → launch affordance. The card may use a shared container timeline, but text must remain readable and no delayed reveal may block activation.

### 8.2 Spotlight activation

- Press feedback is immediate and proportional, with a small compression/settle response rather than exaggerated bounce.
- The same live Hamper Kit card expands continuously into the workspace and remains its background. Workspace clusters reveal above it while the card is still moving; there is no pause followed by a replacement panel.
- Non-selected cards and the picked list leave or remain according to a single documented View transition; do not create competing animations over the same element/property.
- Back/return reverses or settles to the original landing context and restores focus to the invoking Spotlight.

### 8.3 Product and composition interactions

- Product selection changes the owning row/control immediately.
- Quantity changes update only affected line/set/summary regions after valid local state calculation.
- Adding/removing a Product Line must not replay the full Page entrance or reset Catalog query, scroll, filter or focus.
- Review/confirmation surfaces enter from the control that invoked them and return to the exact composition context.
- Commit success feedback begins only after the domain commit result is authoritative.

### 8.4 Picked-list updates

- A local employee-initiated commit may show a localized success transition after authoritative success.
- A background Realtime/cache reconciliation on another device is not a user command and must not replay the page, show a generic sync toast or animate a false success.
- Update only the affected row/count/summary after a valid committed record has been read and reconciled.

### 8.5 Timing and engine policy

Initial tuning ranges for prototype exploration only (not locked acceptance values):
- pressed response: immediate, typically 90–160 ms settle;
- card-to-View transition: explore approximately 240–420 ms;
- grouped Spotlight stagger: explore approximately 25–55 ms;
- local row/state morph: explore approximately 140–240 ms.

Choose timing from physical distance, hierarchy, input device and perceived weight. No dependency or engine is pre-approved. Evaluate CSS, WAAPI, Motion for React, GSAP, SVG or a combination against the actual target effect, interruption, cleanup, bundle, CPU/GPU and device performance. Assign one writer per animated property and define cancel/reverse/reduced-motion behavior.

## 9. State, empty and failure presentation

- No ready-made feed: truthful “upstream kit data not connected/not available” state; never infer that the store has zero kits.
- Ready-made feed with zero kits: truthful empty catalog state.
- Seasonal catalog unavailable: retain LKG where valid; block only operations that cannot be performed safely with current source truth.
- Ambiguous product identity: show the ambiguity and do not silently merge/select as a unique product.
- Unknown/unparseable price: do not calculate or display an invented total.
- Stock changed: surface the actual new source value and explicit business consequence; never reserve/decrement stock implicitly.
- No picked Hamper records: truthful empty list state.
- Offline: continue from valid local committed cache and transient Working State; remote commit remains unconfirmed until authoritative result is known.
- Commit conflict/unknown outcome: preserve intent and reconcile the same request identity; do not create duplicate records.
- Permission/account switch: never expose another employee's transient state or customer information outside the authorized scope.

## 10. PCR-01 experience mapping

| Data condition | ED behavior |
|---|---|
| Valid local Feature Cache exists | Render it immediately; no loading-first state |
| Seasonal source refreshes | Keep current LKG and active Working State; update only affected data after valid feature commit |
| No ready-made upstream source | Render truthful source-not-connected state; no fake kit content |
| Feature calculation fails | Preserve LKG; technical failure remains diagnostics unless a concrete operation is unsafe |
| Employee edits quantity | Immediate local interaction feedback; update only affected derived values |
| Commit initiated | Show operation-specific pending state only where it helps the employee understand an action they initiated |
| Authoritative commit succeeds | Reveal committed state and local list row |
| Realtime invalidation arrives | Re-read authoritative record/revision; update only affected list region, without generic sync UI |
| Data arrives during Page/View transition | Join only if identity/layout/continuity remain stable; otherwise update locally after transition |

ED owns experience and interaction clocks. PCR-01 owns data/business readiness and valid content timing. Neither waits for the other.

## 11. Accessibility and platform contract

- Semantic headings, landmarks, buttons/links and list structures.
- Full keyboard reachability and visible focus; focus and selection are distinct.
- Focus enters the destination View intentionally and returns to the invoking Spotlight on Back.
- Touch targets and gesture ownership remain reliable on handheld devices.
- Screen-reader labels describe capability and state, not icon appearance alone.
- Reduced Motion has a deliberate no-motion/opacity alternative; no essential information depends on animation.
- Respect safe areas, browser visual viewport, on-screen keyboard, orientation and scroll restoration.
- Desktop and Mobile receive task-appropriate composition; shared business outcomes remain identical.
- Physical iOS Safari and Android Chrome acceptance is separate from Playwright/user-agent simulation.

## 12. ED quality gates

Before each slice is accepted:
- Every Page, View, Overlay and state has an owner, entry/exit/back and focus contract.
- Every meaningful element has a deliberate motion decision: animate, morph, remain static or use an accessible alternative.
- Icon, kicker, title, description, action, surface and status have defined visual roles.
- Pointer, touch, keyboard, pressed, focus, selected, disabled, pending, success, conflict and error states are covered where applicable.
- Motion is interruptible, reversible where appropriate, cleans up resources and respects Reduced Motion.
- Data-backed content never implies readiness before valid commit.
- No animation blocks operation, camera/scanner, typing, scrolling or navigation.
- Desktop/mobile composition and physical-device risks are tested separately.
- Prototype and runtime evidence, not a static screenshot alone, support acceptance.


## 13. RD-04 implementation design freedom and view-spec contract

The binding architecture decisions and unresolved dependencies are recorded in [HMP-RD-04 Architecture Gate](../../../seasonal/hamper/HMP-RD-04-ARCHITECTURE-GATE.md). This section clarifies how ED should be applied without turning the gate into a visual straitjacket.

### 13.1 What is fixed and what remains open

**Fixed:** one custom Hamper workflow and one Context aggregate with optional Customer association; two Landing entries (Ready-made deferred, Hamper tự chọn current); one Picked List output; Seasonal projection as product source; one Hamper feature-cache boundary; Working State local and not a Draft business entity; only authoritative commit creates shared records; customer privacy and price truth cannot be bypassed.

**Open to exploration:** page composition, navigation pattern inside the feature Page, full-screen versus nested workspace, sheets, side panels, inline expansion, dialogs, card anatomy, visual art direction, material treatment, typography, bespoke SVG, motion style, interaction gestures and the technology used to implement them. The same pattern need not be used by all three capabilities.

### 13.2 View specification is an implementation artifact

Before implementing a View, produce a View Specification containing:
- task, user intent, entry/exit, parent context, Back behavior and focus return;
- exact information hierarchy and content model;
- mobile, tablet and desktop composition, with rationale;
- Page/route/nested View/sheet/drawer/dialog/popover decision and why it best fits the task;
- surface stack, scroll containers, sticky/floating regions, safe-area and keyboard behavior;
- component anatomy and all visible content fields;
- color roles and concrete values/token references; typography family, sizes, weights, line-height and numeric alignment;
- icon source/geometry and bespoke asset requirements;
- hover, focus, pressed, selected, disabled, loading, empty, stale, offline, error, pending, conflict and success states as applicable;
- transition choreography from origin to destination, including element order, transform/opacity/clip/blur/material changes, timing, easing, interruption, cancellation, reverse and cleanup;
- reduced-motion and assistive-technology behavior;
- implementation technology choice, alternatives considered and measurable reason;
- tests and visual/device acceptance evidence.

A generic statement such as “use a bottom sheet”, “use cards” or “add a smooth transition” is not an implementation specification. The selected pattern must be described in its actual dimensions, states, lifecycle and behavior.

### 13.3 Technology is selected per interaction, not by blanket convention

Do not require all Hamper styling to live in one CSS file or every View to use one component library. Scoped CSS/CSS Modules, CSS custom properties, SVG, native browser primitives, Web Animations API, Motion for React, GSAP or other installed/justified tools may be combined when each has a clear role. Avoid duplicate engines writing the same animated property and account for bundle/runtime cost, accessibility, interruption, cleanup and physical-device performance.

The design system supplies useful shared semantic foundations; it does not forbid feature-specific components, visual effects or local tokens. Reuse is a means to consistency, not a reason to erase meaningful differences between Display, Customer and Ready-made workflows.

### 13.4 Creative iteration without business drift

A prototype may challenge the proposed layout or discover a better interaction. Record the evidence and update the View Specification before implementation. It may not change business meaning, invent a source field, imply stock reservation, expose PII or claim commit success without the corresponding domain contract. If a creative direction requires a new business rule, raise it as an explicit decision rather than silently embedding it in the UI.


## 14. HMP-VS-00 — Detailed workspace View specification

The canonical, implementation-oriented specification for the Hamper Kit landing/workspace View lives in [HMP-VS-00 — Hamper Kit Workspace](../../../seasonal/hamper/view-specs/VS-00-HAMPER-KIT-WORKSPACE.md). It refines the provisional landing composition and records the navigation host, exact content hierarchy, capability readiness, Picked List data truth, Desktop/Mobile composition, concept directions, prototype palette/type values, interaction states, per-element choreography, technology selection, accessibility and acceptance.

**Owner-directed VS-00 refinement:** Mobile uses a compact horizontal center-focused carousel with adjacent previews, negative space and restrained VFX-like elevation. The same live Hamper Kit card expands continuously and remains the workspace background; independent content clusters reveal above it while it is still moving. The actual existing Shell dock contracts in place and expands from its own handle. Micro-interactions use controlled elastic settle/press depth, not exaggerated bounce. See the canonical VS-00 spec for behavior and technology decisions.

The first VS-00 React/Shell runtime is now implemented on PR #377. The three capability cards remain presentation-only until their actual destination slices exist; they must not be wired to placeholder business actions. Picked List truthfully distinguishes the missing committed-data integration from a verified empty projection.


## 15. VS-00 implementation reconciliation — 2026-12-17

The owner has refined the first workspace direction during source implementation:

- **Shared visual continuity:** the original live Hamper Kit card is the workspace background. It expands continuously and remains visible as the material surface; internal content reveals above it while the card is still moving. Do not stop, replace the card, then reveal a second panel.
- **Existing Shell dock:** use the existing persistent Shell navigation and LiquidDock component. It contracts in place at workspace entry and expands from its own compact handle. Do not add a Hamper-local dock or duplicate Home/Tết destinations.
- **Independent reveal choreography:** header, title, ornaments, capability group and Picked List each have their own motion recipe and timing. Avoid a generic top-to-bottom stagger.
- **Capability cards:** make the group more spacious and the individual cards more compact. On Mobile retain the horizontal center-focused carousel, adjacent previews and restrained VFX-like elevation with controlled spring/settle behavior.
- **Data:** Display and Customer consume the committed Seasonal Derived Cache and recalculate their own feature projection after its successful update. Ready-made has its own upstream kit feed and may recalculate explicit Seasonal product references/enrichment. The three Hamper Feature Caches are not created/populated by opening VS-00; each belongs to its own capability slice when its real data/calculation exists.

The canonical implementation contract is [HMP-VS-00](../../../seasonal/hamper/view-specs/VS-00-HAMPER-KIT-WORKSPACE.md). RD-04 remains authoritative for all business, source, cache, security and commit boundaries.


### VS-00 motion implementation notes

- Same-element WAAPI/FLIP preserves the Hamper Kit card as a continuous material background. The workspace does not swap to a second panel after a pause.
- Header, title, ornaments, two-entry capability group, each entry card and Picked List have independent reveal recipes and timing. Their exit choreography also reverses independently while the shared card contracts. Each animated property has one writer.
- The capability carousel derives the centered card from viewport geometry. Its lift uses controlled scale/translation, layered shadow and a restrained elastic easing; touch/press feedback has a short depth response.
- The existing Shell dock contracts/expands with an elastic but bounded width/radius transition. Expanded navigation moves focus into the dock; Escape restores focus to its compact handle; outside pointer collapse does not steal focus.
- The entry placeholder reserves the source card's layout only while the card is fixed to the workspace; it must not add blank height in the closed state. Reverse FLIP returns to that exact geometry.
- Reduced Motion bypasses spatial FLIP and suppresses decorative transitions.
- Integrated iOS/Android physical-device motion and assistive-technology acceptance remain pending; a Chromium prototype is not evidence for those environments.


### VS-00 focused-card and exit-frame correction

- Back keeps the reverse shared-card FLIP effect applied until the React commit removes the open workspace state. WAAPI handles are cancelled by the View layout-effect cleanup after that state commit; cancelling the fill effect before the state update can expose a one-frame full-screen entry card and is prohibited.
- The middle Desktop card and centered Mobile Display card are the initial focus surfaces. Center identity follows measured carousel geometry; keyboard/pointer focus updates it.
- Focus hierarchy is explicit: the centered card floats slightly larger with layered shadow and full visual weight; non-centered cards are smaller, flat and low-elevation. A tap/click or keyboard focus brings that card to center on Mobile; Desktop retains the approved two-entry Landing layout; Picked List remains a separate output section. The two entry cards retain equal interaction priority.
- Press temporarily sinks/compresses the card; release returns with bounded elastic settle. The card reveal animation must release its transform to CSS on completion so the focus treatment remains authoritative.
- Keep native horizontal swipe momentum. Card touch behavior must not block horizontal gestures; Reduced Motion removes spatial/elastic transitions without changing state or navigation.


### VS-00 owner refinement — card bounds and platform alignment

- Focus lift/scale stays within an explicit rail padding envelope so card edges, focus outline and external shadow remain fully visible at every Desktop and Mobile position.
- Desktop Hamper workspace content is centered in the viewport; do not reserve an asymmetric left content margin for the dock.
- The current Landing contains two peer entry cards (Ready-made deferred and Hamper tự chọn active); Picked List is a separate committed-output section, not a third Spotlight.
- Desktop capability cards remain crisp: no 3D perspective/backface blur or blur-filter focus treatment. Use an opacity-only capability reveal and restrained CSS scale/lift.
- Mobile initial carousel positioning is a single layout-based center placement. Avoid transformed-rectangle centering and competing reveal transforms that can trigger repeated scroll-snap/scale settling.


## 16. VS-00 experience closure and downstream boundary — 2026-12-17

The owner accepted the final integrated landing/workspace experience after the final visual correction. The closed experience contract now includes:

- Same-element entry-card expansion and reverse exit lifecycle; Back must not expose a one-frame full-screen source card.
- Existing Shell LiquidDock contracts in place; no Hamper-local dock or new Journey destination.
- Two peer Landing entry cards (Ready-made deferred and Hamper tự chọn current) plus a distinct Picked List output surface.
- Desktop: two-entry Landing layout (Ready-made deferred, Hamper tự chọn active), separate Picked List output, centered workspace content, crisp card focus with compact scale/lift and no 3D/blur reveal treatment.
- Mobile: center-focused horizontal snap carousel, adjacent previews, sufficient rail clearance for card outline/shadow, one-time layout-based initial centering and native swipe momentum.
- Focus, press and Reduced Motion states remain separate and do not turn unavailable capability cards into fake business actions.

Implementation/CI evidence is recorded in the canonical [HMP-VS-00 closure record](../../../seasonal/hamper/IMPLEMENTATION_STATUS.md). The final merge is `efc4058eccb909e7d14da81422db65f526c292b7`; post-merge CI #4201 / run `50023878977` passed. Physical iOS/Android, Tablet, screen-reader and full WCAG verification remain open under RD-06/platform acceptance and are not implied by the owner visual acceptance.

The next experience design task is to complete the unified Hamper tự chọn journey, including optional Customer identification and Review presentation. Preserve one Context model and PCR-01 boundaries; do not design Customer PII persistence ahead of the data/privacy audit.


## 17. Owner direction for VS-01 and VS-02 — 2026-12-18

The latest binding plan is [Hamper Owner Decisions & Next Plan](../../../seasonal/hamper/OWNER_DECISIONS_AND_NEXT_PLAN.md). VS-00 is the reference for exploration quality, creative ambition, visual craft and iterative refinement—not a layout or motion template to copy. ED covers business journey, information architecture, Views, interaction grammar, visual/art direction, responsive composition, motion, focus/accessibility, interruption/recovery and all meaningful states. PCR-01 is designed alongside it: source truth, freshness, cache ownership, incremental processing, Working State, commit/revision, cross-device reconciliation, offline recovery and archive lifecycle.

The prior separate VS-01 Display / VS-02 Customer sequencing is superseded by the unified Context model. Runtime proceeds directly from the owner-confirmed specification in dependency-ordered vertical slices. Each slice updates ED, PCR-01, source and executable acceptance together; no prototype approval gate is inserted. Ready-made remains deferred.

## 18. HMP-VS-01A Display discovery source of truth — 2026-12-18

The canonical Display business/experience discovery is [HMP-VS-01A — Display Business & Experience Discovery](../../../seasonal/hamper/view-specs/VS-01A-DISPLAY-DISCOVERY.md). It supersedes earlier VS-01 statements that limited Display discovery to non-monetary composition. It records owner-confirmed product search, direct scan-to-detail, Bottom Sheet, composition, price and promotion hierarchy, total calculation, stock-zero collection resolution, commit/edit behavior, feedback/motion principles, ED journey, opportunities, problem statements and open decisions.

This record does not freeze every visual detail. Each Runtime slice refines its View/state, content hierarchy, interaction, motion, accessibility and platform composition in ED alongside PCR-01 and direct implementation. Prototype is not a prerequisite; exact source review, CI and physical-device evidence remain acceptance gates.

## 19. VS-01B-01 — Product Discovery exploration

The first Display design-exploration artifact is [VS-01B-01 Product Discovery & Selection](../../../seasonal/hamper/view-specs/VS-01B-01-PRODUCT-DISCOVERY-EXPLORATION.md). It compares Search-led Catalog, Persistent Discovery Workbench and Intent-first Scan & Search Dock, records the current scanner-engine versus Home-presentation boundary, and documents external research provenance. The preliminary recommendation is a search-led baseline with a controlled Desktop workbench comparison. This is not yet an owner-approved direction or a runtime specification.


## 20. VS-01B hybrid entry direction — Seasonal-origin and Self-selected Hamper

VS-01B now explores two first-class Hamper entry contexts. Seasonal-origin retains the HamperKit-style entry from Seasonal, including Seasonal art/background continuity and an interior composition authored for that context. Self-selected Hamper uses the same recognizable opening principle where appropriate, but receives its own art/background direction and internal layout; it is not a stripped-down Seasonal screen. Shared business/state contracts may be reused without flattening the two experiences into one presentation.

The owner delegated design alternatives and evaluation. Do not assume Search-led Catalog is globally selected, or assign Search-led to Mobile and Workbench to Desktop without evidence. Explore responsive combinations across actual viewports and task contexts. ED and PCR-01 jointly shape each iteration, including visual authorship, journey, responsive composition, motion/accessibility, source truth, Working State and background/recovery behavior. See [VS-01B-01 §14](../../../seasonal/hamper/view-specs/VS-01B-01-PRODUCT-DISCOVERY-EXPLORATION.md) for the canonical exploration update. Prototype only; no runtime authorization is implied.



## 21. VS-01B correction — reuse the implemented Hamper Kit

The Hamper Kit landing/workspace UI and the Seasonal → Hamper Kit opening transition already exist. They are not redesign targets for VS-01B.

The new experience work begins from the existing Hamper Kit UI: select the card representing an existing Self-selected Hamper, open that exact Hamper, enter its own authored art/background and interior workspace, then return to the correct Hamper Kit context. Do not introduce a second landing UI or duplicate the Seasonal entry flow. The existing Seasonal opening is a baseline/reference only.

The key ED work is card recognition and affordance, card-to-workspace transition, distinct Self-selected art direction, responsive interior composition, motion/focus and return continuity. PCR-01 must preserve Hamper identity and truthful Working/committed state; opening is read/navigation, not implicit creation, commit or resume. Canonical detail: [VS-01B-01 §15](../../../seasonal/hamper/view-specs/VS-01B-01-PRODUCT-DISCOVERY-EXPLORATION.md).


## 22. VS-01 continuation — open the existing Display Hamper card

The Seasonal → Hamper Kit transition and the Hamper Kit landing/workspace UI already exist. The continuation is not a new Self-selected Hamper entity or a redesign of that landing experience. Start from the existing card that represents/contains the Display Hamper inside Hamper Kit; open that exact Display Hamper, enter its Display workspace, and return to the same Hamper Kit context.

Use the existing card and target record from implementation evidence; do not invent a new card or duplicate Hamper. The Display interior is authored for the VS-01A task while maintaining visual continuity with the established Hamper Kit language. VS-01B continues inside that interior with product discovery, responsive Search-led/Workbench alternatives, detail, Add, scanner convergence and composition. ED and PCR-01 jointly govern the journey, art direction, motion, identity/state integrity, explicit resume, source truth and recovery. Canonical correction: [VS-01B-01 §16](../../../seasonal/hamper/view-specs/VS-01B-01-PRODUCT-DISCOVERY-EXPLORATION.md).


## 23. VS-01 source audit — actual Display entry point

**Supersession:** this verified source audit supersedes §§21–22 where they describe a Self-selected Hamper card/record or a separate Hamper entity. The existing Hamper Kit `Hamper trưng bày` card is the Display capability Spotlight. The Spotlight itself renders as a static article with focus/scroll behavior and does not open a pre-existing Hamper record or launch the Display workflow. The later source reconciliation for VS-01B-02 also verified that Display workspace/data components exist separately in the runtime tree (including `DisplayHamperWorkspace.tsx`, `displayHamperData.ts` and the Display price parser). Therefore the task is to connect and reconcile the existing Spotlight with the existing Display implementation—not to treat Display as having no runtime or rebuild it from zero. No committed Display Hamper record is asserted to exist. Continue from that Spotlight into the Display workspace and return to the same Hamper Kit context. Do not create another card/entity or redesign the existing Seasonal/Hamper Kit opening. Canonical evidence: [VS-01B-02 §15](../../../seasonal/hamper/view-specs/VS-01B-02-DISPLAY-WORKSPACE.md) and [VS-01B-01](../../../seasonal/hamper/view-specs/VS-01B-01-PRODUCT-DISCOVERY-EXPLORATION.md).


## 24. VS-01B-02 — Display workspace and Giỏ Hamper

**Historical-state warning:** this section describes the earlier mock-prototype checkpoint. Its prototype-only authorization and implementation assumptions are superseded by §25 and the current canonical [VS-01B-02 §17](../../../seasonal/hamper/view-specs/VS-01B-02-DISPLAY-WORKSPACE.md). Use those records for current runtime evidence and open ED acceptance gates.

The Display workspace design is specified in [HMP-VS-01B-02](../../../seasonal/hamper/view-specs/VS-01B-02-DISPLAY-WORKSPACE.md), with an [interactive mock prototype](../../../seasonal/hamper/view-specs/VS-01B-02-prototype.html).

The selected model is one continuous discovery workspace and one Giỏ Hamper View with compact/expanded presentation states. The compact view appears only after the first successful Add and displays line count, unit count and applied total when all lines are priceable. It expands in place by tap/click or upward swipe; Product Detail remains a separate Bottom Sheet and has exclusive focus/gesture priority. While Detail is open, compact stays visibly re-anchored above the sheet boundary, outside the scrim and sheet content, but becomes inert. There are no Catalog/Composition tabs.

The Session Switcher is separate from the basket. Empty workspace is ephemeral and is not a saved session. A local session identity begins after the first successful Add; multiple non-empty local sessions may be retained, one active at a time. Leaving/switching requires an explicit keep/discard/stay decision and a verified save before navigation. Starting fresh must not delete or overwrite older sessions. The existing single-record Working State store remains an IndexedDB migration gap; the spec defines lifecycle/safety requirements but does not authorize schema implementation.

The Display price projection is typed and shared across Search, Detail, basket and Session Switcher. Unresolved lines remain visible, but they prevent a complete numeric total; no partial sum or fabricated price is allowed.

This is a design/prototype artifact only. The HTML prototype uses mock data and does not prove source integration, IndexedDB persistence, scanner lifecycle, commit behavior, physical-device quality or runtime acceptance. See the canonical specification for the complete ED/PCR-01, motion, accessibility and acceptance contracts.


## 25. VS-01B-02 — Display motion grammar and feedback contract — 2026-12-18

The complete current Display motion/feedback requirements are canonicalized in [VS-01B-02 §17](../../../seasonal/hamper/view-specs/VS-01B-02-DISPLAY-WORKSPACE.md). This binds those requirements to the Hamper Kit ED system; it does not declare the current PR fully accepted.

### 25.1 Motion is part of View architecture

Every Display View/state specifies its entry, exit, content reveal, focus behavior, interruption behavior and Reduced Motion equivalent. ED review covers:
- Macro transitions: existing Hamper Kit → Display Spotlight → Display workspace and the exact reverse path.
- Overlay transitions: Product Detail, Scanner, Session Switcher, Review and Exit Prompt, including nested modal hierarchy.
- Component choreography: search/results, compact/expanded Giỏ Hamper, product lines, price/stock/promotion regions and action controls.
- Micro-interactions: focus, hover, press, hold where meaningful, drag/swipe, spring-like settle, icon morph, semantic color and open/close state.
- Data feedback: localized changes to price, promotion note, stock, quantity, subtotal, total, collection state and add/remove state.

Parent View transition and child content reveal are one choreography. Children must not appear before parent geometry is stable; returning from an overlay must not replay the parent View.

### 25.2 Physical response and feedback grammar

- Press response is immediate bounded compression/sink; release uses restrained elastic settle.
- Direct manipulation uses bounded resistance and snap behavior; gestures are confined to designated handles/surfaces.
- Focus is persistent and distinct from hover. Hover is pointer-only and never the only state cue.
- Icons, colors, elevation and surface treatments change with semantic state. State changes are reversible and interruptible.
- Routine transient feedback is visual and local: icon morph, short value emphasis, localized state-color change, controlled line exit or surface response.
- Do not insert transient text, toast, banner or temporary inline labels that alter layout. Persistent business information and actionable errors are not suppressed.
- Do not claim vibration/haptics where browser/platform support is unreliable. The experience remains understandable without device haptics.

### 25.3 Motion implementation discipline

- Use shared ED tokens/primitives and component-owned styling; no broad ad-hoc CSS override layers.
- One animation writer per property; define cancellation, reverse, settle and cleanup.
- Honor shared Reduced Motion preference in CSS, WAAPI and JavaScript-timed lifecycle.
- Motion follows a real committed UI state change and never implies persistence, stock reservation or authoritative commit.
- CI/Chromium is engineering evidence; physical-device motion quality, touch arbitration and owner acceptance remain separate gates.

### 25.4 Current implementation comparison

PR #390 contains a baseline for Spotlight/Display entry/exit, Detail modal transitions, local result/data-value reveals, basket expansion/line/quantity feedback, scanner presentation and Reduced Motion. It does not yet establish complete choreography for every page/state. Mobile Dock ↔ Bottom Sheet interaction is explicitly open. See Implementation Status §24 for source-level comparison and remaining gates.

## 26. Display follow-up — integrated surfaces and Working Session lifecycle

The follow-up implementation extends the established Display workspace rather than adding a parallel UI layer. Detail and Giỏ Hamper are treated as one responsive vertical composition; the compact Basket summary remains visible while Detail is open, and expansion consumes available space rather than escaping the dialog. Product availability feedback is owned by the Add component. Motion connects accepted Add, line arrival and summary-total change. Session access is anchored to Gift with care, with explicit retained-session deletion and atomic bulk deletion.

The canonical behavioral details and boundaries are in [VS-01B-02 §18](../../../seasonal/hamper/view-specs/VS-01B-02-DISPLAY-WORKSPACE.md). Implementation evidence and verification status are tracked in [Implementation Status §25](../../../seasonal/hamper/IMPLEMENTATION_STATUS.md). The follow-up branch is not considered accepted until final-head CI, responsive review, physical-device testing and owner review are complete.



## 27. ED-RECON-01 — Product Detail / Basket lifecycle refinement (2026-12-20)

This section refines the existing Display motion and Detail/Basket composition requirements; it does not replace VS-01B-02 or the full ED/PCR-01 contracts.

- **Stable identity:** Product Detail and Giỏ Hamper are coupled surfaces, but changing Basket presentation context must not remount its React component or recreate its business state. Use one persistent host/outlet strategy.
- **Single close authority:** Close button, backdrop and Escape converge on one idempotent Workspace-owned transition coordinator. One request produces one surface exit and one state commit. Add-to-Hamper remains a distinct business completion path.
- **Surface-first choreography:** Bottom Sheet surface geometry settles before semantic product facts reveal. Mobile and Desktop may use distinct surface curves and composition; do not infer one platform's geometry from the other.
- **Semantic motion:** Product identity, identifiers, price, stock, promotion and primary action receive element-specific feedback. Disclosure remains native/content-driven. Availability must use a semantic indicator rather than a decorative rectangular halo.
- **Animation ownership:** One writer per element/property at a time. Cancel stale WAAPI effects on the semantic target before starting the next; freeze child Detail motion while the parent surface exits. Reduced Motion must remain a complete, understandable equivalent.
- **Return contract:** Closing Detail returns to the same discovery context and preserves Basket line state and prior expansion state. Dock summary must remain in viewport and hit-testable; expansion/collapse remains directly operable.
- **Business boundary:** No change to add/quantity/pricing/stock/collection/Working State/Review/Commit semantics is implied by presentation lifecycle work.

Implementation and evidence: [ED-RECON-01 — Detail / Basket Lifecycle](../../../seasonal/hamper/ED-RECON-01-DETAIL-BASKET-LIFECYCLE.md). The original pre-fix source findings remain historical at [ED-RECON audit](../../../ED/ED-RECON-HAMPER-LIFECYCLE-AUDIT.md).


## 28. Mobile dual-sheet composition — correction to the acceptance contract (2026-12-20)

The Mobile Product Detail and Basket are one coordinated viewport composition, not independent overlays and not a sequential stack that can overflow the viewport.

- The Basket rail is the first visual surface in the Detail composition, directly above the Product Detail sheet. The Detail sheet fills the remaining space and is anchored to the bottom safe-area boundary.
- The Basket summary is at the top of its rail; the expanded line panel opens below the summary, toward Detail.
- Expanding Basket increases the rail's in-flow height and pushes the Detail sheet down while reducing its available height. The Detail sheet uses a column layout with the primary Add action anchored at its lower edge when spare height exists; long Detail content scrolls inside the sheet. Basket lines scroll independently inside their capped panel.
- Expanding product disclosure does not reorder or displace the Basket. Both surfaces remain visible within the viewport and independently operable.
- The Basket panel must not be absolutely overlaid across the Detail content in this context. Its height participates in the shared layout.
- Mobile disclosure animation must have a Safari/iOS-compatible fallback when `details::details-content` is unsupported. Reduced Motion disables both paths.
- Desktop rail composition remains separately owned and must not inherit Mobile geometry changes.

The previous Mobile Dense-mode behavior (moving Basket after the full Detail content) is explicitly rejected. Implementation and regression evidence are tracked in [ED-RECON-01](../../../seasonal/hamper/ED-RECON-01-DETAIL-BASKET-LIFECYCLE.md).


Mobile uses a deterministic wrapper-level max-height/opacity/transform transition for disclosure content regardless of native `details::details-content` support. Desktop retains its independent native intrinsic-size transition. This avoids relying on partial Safari support for discrete content-visibility transitions and keeps one motion owner on Mobile.


## PR #405 Mobile dual-sheet regression follow-up (2026-12-20)

The latest CI failure exposed a stale Mobile Basket ordering rule and a panel animation height calculation that confused the shell's max-height with the panel's available flex allocation. The legacy `column-reverse` rule has been removed so the Summary remains before the expanded panel. In Mobile Detail context, the animation now measures the actual allocated shell height minus the Summary; the standalone Dock and Desktop behavior remain separately owned. The original geometry assertions remain strict. Acceptance is pending exact-head CI and screenshot/trace review; physical iOS Safari confirmation remains required.


## Mobile Detail Basket rail — post-merge correction (2026-12-20)

The Basket in Product Detail is a distinct compact rail, not the full Search Dock. It floats immediately above the bottom-anchored Product Detail Sheet with a deliberate 12px inter-surface gap. The collapsed Sheet remains content-sized and must not reserve unused viewport height as a blank region. When Basket expands, its line panel opens below the summary and consumes real composition space, yielding the Detail Sheet; intentional overlap is not used in this Detail context. The Sheet background reaches the viewport edge while its content respects the bottom safe-area inset exactly once. Search Dock behavior and Desktop layout remain independently owned.


## Mobile Basket session lifecycle — explicit composition boundary

A completely new Display session with no accepted Working lines is a standalone Product Detail experience: no Basket rail, no reserved gap, and a content-sized Sheet. Once the first product is accepted into the Working Basket, or an existing populated session is resumed, Product Detail becomes Basket-aware: the Basket floats above Detail with a 12px designed gap. A collapsed Basket never overlays Detail; user-initiated expansion may consume additional in-flow space and make Detail yield. Search's full Dock and Detail's floating rail remain different presentation contexts even though they share Basket state and behavior. The transition is explicit in `data-detail-basket-state` and covered by a Mobile lifecycle regression test.


## Mobile Detail geometry — CI regression correction (2026-12-20)

The PR #406 CI identified a 4.31px overflow in the never-started/no-Basket Detail dialog and a conflicting safe-area padding declaration (18px vs 20px content spacing). The dialog now uses flex-allocated auto height rather than combining a full 100% height with the backdrop's top safe-area offset. The Detail backdrop is the sole safe-area owner (20px + system inset); the duplicate inner Sheet declaration is removed. An unrelated extra closing brace at the end of the Session stylesheet was also removed to eliminate esbuild CSS syntax warnings. Acceptance geometry thresholds remain unchanged.


## Detail entrance motion and geometry verification

Mobile Detail entrance motion intentionally uses a short surface translation and staggered semantic child reveals. Geometry assertions must measure the settled composition, not an in-flight transformed bounding rectangle. The lifecycle regression test waits for the Sheet and its descendants to finish their finite entrance animations before measuring viewport alignment, content-sized height and Add-action position. This synchronizes evidence with the designed end state; it does not relax layout acceptance thresholds or alter runtime presentation.


## 2026-12-21 — Mobile Detail scroll ownership and pinned primary action

Mobile Product Detail now separates the information region from the primary action row. The sheet remains the bounded surface; `.display-hamper__detail-scroll-content` is the sole vertical scroll owner for product facts and the supplementary disclosure, while `.display-hamper__detail-add` remains outside that scroll region and stays anchored at the bottom of the visible sheet. This applies to both a new session without a Basket and an active session with a floating Basket. Expanding the disclosure promotes the Detail surface to its available viewport allocation; long metadata scrolls internally rather than pushing the add action below the viewport. The Basket remains in its own rail and must not move when Detail facts scroll.

Runtime verification added to `hamper-display-phase2b.spec.ts`: long seeded product information, disclosure + expanded Basket, scroll-to-end interaction, bounding-rect checks for the action and Basket before/after scrolling, and separate screenshots of the top and scrolled states at 390×844, 320×568 and 844×390. Assertions verify the Sheet is not a competing scroll container, the information region is scrollable, the action remains inside the viewport, and the Basket stays stationary.


## 2026-12-21 — Mobile interaction response and symmetric Detail motion

Owner recordings identified two independent presentation defects. The active Basket's opening animation previously derived its panel target from the collapsed rail's current client height; because that height contained only the summary, subtracting the summary produced a zero-height target and delayed visible expansion until the animation completed and reset to `auto`. The panel budget now derives from the rail's computed maximum height minus the summary, with content height as fallback.

Mobile Detail disclosure expansion also promoted its flex allocation immediately while the reverse motion was largely driven by the disclosure content collapsing. The Mobile Detail content, Sheet and scroll region now transition their `flex-grow` allocation over the same 300ms easing in both directions. Collapsed intrinsic sizing, expanded viewport allocation, independent scroll ownership and the fixed primary action remain unchanged.

Playwright regression coverage verifies that the Basket opening animation has a non-zero target immediately after activation, and that both opening and closing Detail create matching `flex-grow` transitions. Exact-head CI and screenshot/trace review remain required before merge.


## Owner correction — unified Customer-first Hamper Context with optional Customer identity (2026-12-25)

This decision supersedes every conflicting 2026-12-25 statement that Customer is excluded, deferred, future-only, or not part of the current Hamper workflow. It also supersedes any interpretation that Display and Customer are two separate creation workflows.

**Binding business interpretation**

1. There is one Hamper workflow and one Context aggregate. Customer is the primary/generalized business model, but Customer identification is optional at Review; it is not a separate workflow selector or a prerequisite for composing a Hamper.
2. The employee always composes Hamper(s) in the same workspace. At Review, the system derives the presentation and association from the Customer information actually supplied/selected:
   - **No Customer identified:** Customer fields remain empty/null. The Context is a valid no-Customer/display-style Hamper record. The normal case is one Hamper configuration; do not create a fake Customer or require Customer data.
   - **Customer identified:** associate the Context with that Customer. The Customer Context can contain multiple Hamper configurations, because one Customer may pick multiple baskets. Present and manage the result in the Customer context.
3. The two cases are one data model, not two capabilities, caches, workflows, commit paths or Picked List systems. Use one Context → zero-or-one Customer association → one-or-more Hamper configurations → Product Lines. Customer association is nullable; the Context and Hamper identity remain valid without it.
4. The generalized model must support the more expressive Customer case (one Customer Context with multiple Hampers) without making the common no-Customer/display case cumbersome. A no-Customer Context normally contains one Hamper, but this is a UI/business default, not a schema cardinality restriction.
5. Review must not ask the employee to choose “Display” versus “Customer”. It determines the case from the resolved Customer state. If all Customer-identifying fields are empty and no existing Customer is selected, treat it as no Customer. If Customer details are partially entered or ambiguous, do not silently create/match a Customer or misclassify the data; show a clear completion/resolve path and preserve the composition.
6. Do not invent mandatory Customer fields. If prior Customer-associated records exist in the committed Picked List, audit those records and the previously selected phone-primary matching rule before defining normalization/duplicate resolution. Do not assume an external Customer master/feed: new Customer details originate from employee-entered consultation information at final Review. Define privacy, visibility, retention and persistence only for fields actually collected. An empty Customer is not a Customer record.
7. Both cases use the same explicit Context Save, revision, local Working State/Edit Working State, shared Picked Hamper List, concurrency, Customer detach/delete and authoritative read-back contracts. Customer association and its authorized fields are included in the same atomic Context aggregate when present.
8. No Customer-specific second cache is required. Keep one Hamper feature cache boundary and the shared committed Picked List replica. Customer association and Customer presentation are projections/relationships within the unified model, not a separate writable cache or workflow.
9. Ready-made Kit remains separate and deferred. Single internal store remains the current deployment scope. Existing stock acknowledgement, price interpretation and employee/Owner permissions remain unchanged.

**Required specification reconciliation**

- Reopen Customer as an in-scope optional association and Review branch, not a deferred feature.
- Restore Customer data audit and privacy/security decisions as required specification gates only for the fields actually collected/persisted. Do not block no-Customer Hamper composition on Customer fields.
- Define how the Picked List presents no-Customer single-Hamper Contexts versus Customer-associated multi-Hamper Contexts without splitting the underlying aggregate.
- Reconcile Customer matching/selection, Context creation/continuation and the existing phone-primary decision against actual DEV data before finalizing field requirements.
- Update ED, PCR-01, RD-04 and SPEC-05 consistently. Do not initialize runtime or change schemas until the complete corrected specification and plan are approved.

This is a binding correction to the business model, not implementation authorization.

## Owner correction — Context-driven Customer and request orchestration (2026-12-25)

### Customer selection and continuation

- Selecting an existing Customer establishes the active Customer context for the current Hamper composition. Keep it selected while the employee continues working; do not ask for the same Customer again at Review unless the employee chooses to change it.
- Customer selection does not itself choose the request destination. At Review, show the employee the available paths together:
  1. Create a new request/Context for this Customer.
  2. Add the current composition to an existing eligible request/Context for this Customer.
- Show existing eligible requests with enough identifying summary to distinguish them. The employee explicitly chooses the destination. Never silently append or merge just because the Customer matches.
- If the employee changes Customer or destination, update the choices in place and preserve the current composition.
- If all Customer fields are skipped and no existing Customer is selected, infer the no-Customer/display-style Context without a Customer selector or forced prompt.
- Budget is normally a per-Hamper reference value and can be adjusted in the current Context; it is not a permanent Customer profile field or hard cap by default.

This is contextual orchestration within one Hamper workflow, not a separate Display/Customer mode or another workflow entry.


## ED behavior contract — supplement creates a separate configuration (owner-confirmed 2026-12-25)

**Decision status: CONFIRMED by the owner.** When an employee explicitly chooses to supplement an eligible existing Context, the incoming composition is appended as one or more new Hamper configurations within that Context.

Binding invariants:
1. Every existing committed Hamper configuration and its Product Lines remain unchanged by the supplement operation.
2. The incoming composition becomes a distinct new configuration (or distinct configurations where the working composition explicitly contains more than one), with its own stable identity, physical Hamper count and Product Lines.
3. Do not merge incoming Product Lines into an existing configuration, overwrite an existing configuration, or reinterpret a supplement as an edit.
4. The operation is an explicit Save against the whole Context aggregate, with authoritative eligibility and Customer checks, expected-revision/CAS, atomic persistence, idempotency and verified read-back.
5. A stale revision, changed lifecycle state, failed eligibility read or unknown Save outcome preserves the exact local composition and requires reconciliation; never redirect or retry as a second logical append.
6. Editing an existing committed configuration remains a separate Option B local Edit Working State + explicit Save flow. Any three-way merge used to reconcile concurrent edits is not supplement semantics and must not be reused to merge a new composition into an existing configuration.

This decision resolves the supplement semantics gate in HMP-SPEC-06. It does not approve implementation, schema, provider, authorization, archive-target or deployment choices. Those remain governed by the full specification and owner approval gate.


## ED owner-confirmed Picked List hierarchy and interaction contract — 2026-12-25

The Picked Hamper List must hide technical aggregate complexity behind progressive disclosure:

1. **No-Customer Hamper:** display each Hamper directly at the top level.
2. **Customer-associated Context:** display one compact group with Customer name, phone, Pick date and number of Hampers.
3. **Group detail:** selecting the Customer/pick group reveals its individual Hampers.
4. **Hamper detail:** selecting one Hamper reveals its Product Lines and fine-grained editing controls.

A Customer may have multiple independent Contexts; the interface must distinguish them rather than merge them merely because the Customer matches. The employee journey moves from overview to group to Hamper to Product Line. Avoid exposing database terminology, revisions, cursors or synchronization machinery as routine UI.

### Distinct destructive and non-destructive actions
- **Gỡ Customer** and **Xóa Customer** are different actions and must have different controls/labels and consequences.
- Gỡ removes the association but preserves all Hampers and Product Lines, which then appear as no-Customer entries.
- Xóa removes the Customer and all Hamper data belonging to that Customer. Show an explicit confirmation naming the cascade scope.
- Deleting one Hamper removes only that Hamper and its Product Lines.
- Product-level edits remain staged until one explicit Save.

The UI may use multiple components, buttons, menus and confirmation surfaces. Do not force unrelated actions into one generic control. Destructive confirmation must be proportional to the scope and must not imply that deletion is reversible.

### Save and synchronization feedback
- Product-level changes are grouped into one explicit Save; do not show repeated save/realtime feedback for every micro-interaction.
- Top-level detach/delete actions execute after confirmation and show one clear result.
- External changes update only the affected visible scope. If the employee is editing the affected Hamper, preserve the local work and enter a clear conflict-resolution state based on the latest committed data.
- On online entry/re-entry, the list is reconciled before display so stale content does not flash and then change. Offline display must clearly indicate that the cached list is not verified current.
- Routine Realtime/cursor mechanics remain invisible; show employee-facing feedback only when an action requires attention, a conflict must be resolved, or data cannot be verified.


## ED contract — new Working Session and explicit resume

- Entering Hamper tự chọn normally opens a new Working Session.
- Retained unfinished sessions are surfaced in the existing resume/session area. The employee explicitly chooses which session to resume; never automatically replace a new session with an old one.
- Resuming must return the employee to the same recoverable work checkpoint: selected composition, quantities, source context and relevant workflow step. Restore navigation/focus/scroll only where those details are deliberately persisted and verified.
- Revalidate source-derived product information on resume without silently replacing selected products or discarding local work. Missing/changed/ambiguous source states must be visible and resolvable.
- Keep Working Session recovery visually distinct from opening a committed Hamper in the Picked List. A local session is not a committed business record.


## 2026-12-26 — R1 Review stock exception experience

- The existing Review includes a snapshot-bound stock section using current Context demand and one exact ready Seasonal release/date from the Display projection.
- Per product, show sufficient, shortage, unknown or not-attributable. Shortage and identified unknown expose a distinct employee acknowledgement; missing snapshot and non-attributable/duplicate identity expose a blocking reason without a checkbox.
- Display release/date with the assessment. Do not present selection-time stock as current stock or imply reservation, decrement, collection, purchase order or fulfilment.
- The old zero-stock “Đã gom / Chưa gom” physical-collection prompt is retired. A zero-stock item remains selected demand for Review; acknowledgement is not physical collection evidence. Older `collectionState` values are ignored and stripped during local Working Line reconciliation, with read compatibility retained and no IndexedDB version migration.
- Acknowledgement is transient to the open Review and is reset when source/demand evidence or Review lifecycle changes. It is not shown as saved/committed evidence. Commit remains unavailable until authoritative Save stores revision-bound evidence.
- Use the existing crimson/ivory Hamper visual grammar and DS typography/status roles. Keep the stock breakdown scannable, keyboard operable, internally scrollable on constrained surfaces and reduced-motion safe. Update affected values without replaying all Review entrance choreography after each source refresh.


## 2026-12-28 — ED correction: Session-owned Gift Set composition

The Display workspace must treat Gift Sets as business entities inside the current local Working Session, not as UI configurations or templates.

- Keep the existing Session Switcher as the only employee-facing entry to retained/interrupted Working Sessions. Opening it must preserve the current exit/retain/discard guard. Resume is always explicit and restores the saved Context, all Gift Sets, their physical quantities, Product Lines and active Gift Set.
- The workspace itself owns the composition surface. It presents the Gift Sets belonging to the open Context as selectable cards; selecting one changes the active target for Product Discovery, Quick Add, Detail Add and Basket.
- Each card communicates the Gift Set's own product-line count and physical Hamper quantity. Quantity changes are direct stepper interactions, not raw number inputs or a separate configuration form.
- Adding a Gift Set creates another business entity in the same Context. It does not create another Working Session, route, page or configuration editor.
- Removing a Gift Set is an in-context destructive action with an application-owned confirmation that names the affected Gift Set and clarifies that its Product Lines are removed with it. Other Gift Sets and the enclosing Session remain intact.
- The Session Switcher summary must describe the saved Context (Gift Set count and Product Line count), not flatten it into an undifferentiated basket count.
- Preserve the existing Search, Scanner, Product Detail, Basket, Context Review and Stock Review surfaces. Search/Detail/Basket remain scoped to the active Gift Set; Review and Stock Review remain Context-wide.
- Visual direction: use the established Hamper seasonal visual grammar with a restrained gift-seal/packaging motif, layered ivory surfaces, deep garnet selection state, warm metallic detail and purposeful motion. The motif is informational grouping, not a template preview or decorative replacement for product imagery.
- Desktop uses a compact horizontal/grid arrangement that keeps discovery primary. Mobile uses a vertical, touch-sized sequence with stable card geometry and no horizontal overflow. Respect reduced motion and keyboard focus.

The prior detached “Cấu hình Gift Set” row/input treatment is rejected. This correction changes presentation and interaction only; it does not alter the Context data model, local persistence contract, authoritative Save, Supabase, Realtime or customer routing.


## 2026-12-30 — R2 Context continuity and R3A Review routing

### R2 runtime/ED binding

- The active Hamper workspace remains one Context with independently selectable Gift Sets. Search, Detail and Basket act on the active Gift Set; Review and stock assessment cover the complete Context.
- Session Switcher is the only resume entry. Resume must acquire the active writer lease before restored composition becomes editable. A foreign live/malformed lease blocks resume; a tab that loses ownership stops automatic retries. No automatic resume or new resume surface is introduced.
- The Basket remains the fixed lower region and is outside this slice's geometry changes. Desktop presentation remains protected.

### R3A — Review-time no-Customer route

The current Review opens with the no-Customer route when no Customer identity has been resolved:

- Present a compact inline section inside the existing Review surface; do not add another modal, page, Customer workflow or Landing entry.
- State is explicit: “Chưa gắn khách hàng” and “Context hiện tại không gắn Customer.”
- Explain that no empty Customer profile is created and no Customer information is written into the local Working Session.
- Keep the route section in the Review content flow; do not move focus away from Review, change Basket geometry, or reset the underlying Context/Gift Set composition.
- Customer lookup and existing-Context destination selection are optional capabilities and remain unavailable until a trusted Customer/Context read contract exists. Their absence must not block no-Customer Review or Save. Do not show fake search results or a disabled control that implies a working Customer source.
- Customer identity is optional. If an employee voluntarily begins a lookup and it is partial/ambiguous, show that state without losing composition and allow clearing it to continue with no Customer. A resolved Customer must explicitly choose new Context or an eligible existing Context; Customer equality never auto-supplements.
- Supplement is a distinct operation: append incoming Gift Set configuration(s), preserving every existing configuration and Product Line. It is not an edit.

### R3A micro-interaction and acceptance

- Review entry reveals the routing summary as part of the existing Review content; no independent transition or delayed overlay is introduced.
- Review close returns focus through the existing Review coordinator. The routing summary is informational and does not claim Save success.
- Automated browser acceptance checks the no-Customer state, explicit new-Context route, no placeholder Customer, preserved composition and disabled Commit. Customer lookup, supplement and committed lifecycle remain gated, not visually simulated.


## R4 data-boundary guard for Customer Review — 2026-12-30

- Review may show the no-Customer/new-Context route without requiring Customer data.
- Do not present a fake Customer search, pretend lookup result, or selectable supplement target until the trusted Customer/Context read contract is available.
- If an employee voluntarily starts an incomplete/ambiguous Customer lookup, preserve composition and allow clearing the optional identity to continue with no Customer; never auto-attach an uncertain Customer.
- Customer PII must not appear in local Working Session persistence, URLs, analytics, Realtime payloads or routine error messages. Only approved Customer fields may be displayed to employees authorized for that operation.
- Provider/API availability must not be represented as a successful Save. Commit remains unavailable until the authoritative transaction, idempotency, read-back and permission contracts are implemented and verified.


## 21. Hybrid platform experience boundary — 2026-12-30

- Hamper UX must not expose or imply a provider-specific workflow. Customer lookup, Review, explicit Save, Picked List and conflict resolution remain one continuous business experience whether the trusted API executes on Cloudflare or Supabase.
- Cloudflare and Supabase both participate in the RetailOS Hybrid portfolio with explicit ownership: Supabase Postgres is the single committed Hamper aggregate owner; Supabase private Broadcast is post-commit invalidation; existing Cloudflare Auth/Data Workers and R2/SnapshotHub retain their current profile and snapshot roles. D1 is not selected for this aggregate. Provider boundaries must not create duplicate Save controls, loading states, competing revisions or two sources of truth.
- Realtime is a quiet invalidation signal. The client rereads the authoritative aggregate revision; if the signal is missed, foreground/reconnect reconciliation recovers it. Never animate or announce a successful Save from an event alone.
- Provider outage/quota exhaustion must map to truthful UX: preserve local composition, keep Commit unavailable or report an unresolved Save outcome, and provide a retry/read-back path. Do not discard local edits or claim a write succeeded before authoritative read-back.
- Customer PII stays out of local Working Session persistence, URLs, analytics, Realtime payloads and routine errors regardless of which provider owns the Customer domain.

## 22. Duplicate-tab Working Session safety — 2026-12-30

- Duplicating a browser tab must never create two editable tabs with the same writer identity, even if the browser clones `sessionStorage`.
- The active tab keeps its current Working Session lease. The duplicate receives a new writer identity and must not resume or overwrite the active checkpoint.
- Reloading the owning tab may recover its identity and continue after the document releases/reacquires its origin-wide lock. If the browser lacks Web Locks, safety takes priority over instant reload continuity; the UI must preserve the checkpoint and use the existing recovery path rather than silently taking ownership.
- If a tab loses ownership, stop automatic persistence and show a clear recovery message. Never discard another tab's checkpoint.


## 23. R4 frontend-first synchronization experience — 2026-12-30

See [HMP-R4-FREE-FIRST-ARCHITECTURE.md](../../../seasonal/hamper/HMP-R4-FREE-FIRST-ARCHITECTURE.md).

- Composition, search, price/stock calculations and Review remain immediate local interactions. No typing, scanner frame, quantity change or animation triggers a server write.
- Only explicit Save, Customer lookup, destructive confirmed actions and authoritative refresh cross the network boundary.
- Save has truthful states: ready locally, submitting, committed after authoritative result, conflict requiring reconciliation, or unknown requiring idempotency read-back. A Broadcast event is never a success animation.
- Offline composition is retained. The committed Picked List is marked unverified while offline; PII is not persisted in the Working Session.
- Realtime quietly invalidates the affected scope. The UI coalesces events and rereads authoritative state; reconnect/foreground catches up without continuous polling.
- Provider outage or quota exhaustion preserves composition and avoids a paid fallback. Keep desktop/mobile behavior and existing Basket geometry unchanged.
## 2026-12-30 — Mobile Product Discovery and Composition M0–M3

The mobile Search and Session Composition surface is a coordinated viewport state machine. Search and Product Discovery remain the primary task; composition is progressively disclosed without changing the underlying Context/Gift Set state.

- **M0 — Idle/browse:** Search is not focused. Show the normal composition surface and active Gift Set context; the product result region remains available.
- **M1 — Search focused:** Focus collapses the detailed composition into a compact active-Gift-Set summary, freeing vertical space for the query and results. Preserve query, selected Gift Set and Product Lines.
- **M2 — Keyboard visible:** Use VisualViewport measurements to bound the mobile workspace to the actually visible area. Search results own their scroll container; the employee must not need to scroll the whole page past the keyboard to reach result rows. Do not resize or reposition the fixed Basket as a side effect.
- **M3 — Composition expanded:** An explicit compact-bar toggle expands the bounded composition panel while leaving search query and results intact and reachable. The toggle must not steal search focus during pointer interaction; focus and keyboard state must remain coherent when the employee returns to Search.

### M0–M3 micro-interaction and invariants

- Search focus transitions M0 → M1 without a route change, modal or loss of composition.
- Keyboard appearance transitions M1 → M2 using window.visualViewport; viewport resize/scroll events update only the mobile workspace's visible-height constraint.
- Expanding/collapsing composition transitions M1/M2 ↔ M3 without clearing query, results, active Gift Set or Product Lines.
- Search result scrolling is isolated to the result region. The document itself must not become the required scroll owner to reach results above the keyboard.
- Basket remains a fixed lower region with its existing portal ownership and geometry. This slice does not modify Basket component, portal host/outlet, dock sizing or Desktop presentation.
- Reduced-motion and keyboard accessibility remain part of final acceptance. Playwright responsive evidence is not a substitute for physical iOS Safari and Android Chrome checks.

### Acceptance evidence

Automated browser tests cover M0/M1/M2/M3, keyboard viewport simulation, composition expand/collapse, and query/result retention. Physical-device checks must still verify actual iOS Safari/Android Chrome keyboard occlusion, focus behavior, safe-area insets and touch scrolling before device acceptance is closed.

## 2026-12-31 — Picked List committed projection and first Save journey

This implementation refines the existing Picked List output beneath the two Hamper Kit entry cards. It does not turn Picked List into a third Spotlight, a separate route or a new Journey.

### Information hierarchy and interaction

- The list row keeps the operational scan order: Hamper name/summary, physical Hamper count, Product Line count/configuration count and last update time. Database IDs, raw revisions, Customer contact fields and synchronization mechanics are not routine row content.
- Expanding a row reveals its Gift Set configurations and Product Lines. Product identity and quantity remain primary; applied unit price, regular/reference price when applicable and promotion note remain distinct. Promotion detail must not replace the authoritative applied price.
- A deliberate refresh action is available. On return from a verified first Save, the parent Hamper Kit workspace refreshes the existing list without changing the employee's Journey or creating a second entry card.

### Truthful data states

- Loading is visually distinct from empty. Verified empty means a successful authoritative read returned zero committed Contexts; it is not used for a network failure or an uninitialized cache.
- Server-verified data is the normal state. When offline or refresh fails, the previous verified local copy is explicitly labeled with its last verification time. An unverified or partially written cache is never shown as authoritative.
- Error with no usable verified copy exposes retry and a clear failure state. Routine refresh feedback must not shift the surrounding layout or disguise persistent data errors.

### Responsive and motion treatment

- Desktop displays a compact two-column summary grid; expansion uses the available full row width. Mobile is a single-column stack with full-width touch targets and no desktop card compression. The feature remains inside the current Hamper Kit viewport/content flow.
- Expand/collapse is a local disclosure transition, not a page transition. Reduced Motion removes the animation while preserving the same hierarchy and keyboard-operable controls. Focus-visible state remains explicit.

This is the first connected ED slice, not final device acceptance. Screen-reader announcement quality, physical touch/focus response, low-end-device performance and full iOS/Android verification remain open with the corresponding R5/R8 runtime gates.

## 2026-12-31 — Committed Edit, field conflicts, Realtime and deletion interaction

### Edit journey

- Edit opens from an expanded committed Picked List entry. The existing Display workspace becomes the editing surface; no new route or third Spotlight is introduced.
- The committed aggregate becomes local Working State with its base revision and identity map. Edits remain local until explicit Save. Review displays Edit/Revision context and the action is labeled Lưu cập nhật.
- When another device changes the Context, Review shows the latest revision. Unchanged fields merge automatically. Only fields changed differently on both sides require a choice between Giữ bản đang sửa and Dùng bản chung. The employee may return to the local basket if the target Context has been deleted; the system never recreates it silently.

### Delete journey

- Delete starts on an individual Gift Set inside expanded Picked List details, not on every Product Line.
- Confirmation names the Gift Set and explains scope. The final Gift Set warning states that the parent Context will disappear from Picked List.
- Product Line removal remains a local Edit change until Save. Gift Set deletion is a separate immediate committed action after confirmation and revision validation.

### Realtime and trust states

- Realtime status is a small connectivity indicator; it does not claim that cached rows are current.
- An invalidation starts a subtle catch-up state while the last verified projection remains visible. The client replaces it only after a successful authoritative snapshot read.
- Offline/stale cache is labeled with its last verification time. Empty is shown only after a verified server read returns zero Contexts.
- Edit conflict values, delete confirmation and disclosure interactions remain responsive with keyboard-visible focus. Reduced Motion removes transition animation without removing state distinctions.

This remains source-level ED implementation. Physical touch response, focus restoration, low-end-device performance, screen-reader output and real network reconnect behavior are post-merge device-acceptance items.
## Owner correction — independent picks, Customer reuse and saved-order editing (2026-12-31)

**Owner-confirmed business boundary. This section supersedes earlier fresh-Review destination options that offered supplementing a Customer's existing order.**

1. During a fresh pick from **Hamper tự chọn**, Review may search and select an existing Customer. This reuses only the Customer identity. The current pick always creates a new independent order.
2. Fresh Review must not fetch, display or offer the Customer's previous orders as a destination. It must not offer a control to append the current pick into an older order.
3. Every independent pick remains a separate Picked Hamper List entry, including multiple orders belonging to one Customer. Order time, contents, Gift Sets, Product Lines, requested quantity, budget, revision and lifecycle remain independent.
4. Editing an existing order starts only from its specific Picked Hamper List entry: open that order, restore its Edit Working State, make local changes, then explicitly save changes to that same order under the existing revision/concurrency checks.
5. The entry point determines the operation: fresh picker → create; saved list item → edit. Selecting an old Customer during a fresh pick is never an instruction to edit or supplement an old order.
6. Customer remains optional. Saving without a Customer creates an unassociated order and must not create an empty Customer profile.

### Human-facing language and microcopy

- Prefer **đơn Hamper**, **khách hàng**, **bộ Hamper**, **sản phẩm**, **số liệu tồn**, **đơn đã lưu**, **phần đang làm dở** and **phần đã cất** in employee-facing UI.
- Keep Context, Customer UUID, Snapshot, Revision, Working Session, Pending Commit, idempotency and backend terminology in code, logs and technical documentation, not helper text or normal status labels.
- Helper text explains the employee's next action or what will change. Do not describe cache reads, server read-back, leases, revisions or event invalidation as routine interface copy.
- Provider/database error messages are diagnostic data. Map them to concise employee guidance; keep raw details in developer logs only.
- Use semantic typography roles. Operational labels, helper text, status and product metadata should remain readable; retain Be Vietnam Pro and tabular numerals for prices, quantity and dates. Do not solve dense UI by shrinking notes or metadata to 7–10px.
- Every icon-only action keeps a meaningful accessible name. The button's hit area is sized independently of its icon glyph; destructive copy names exactly what will be removed.

### Platform and rendering audit

- Desktop Review currently uses a wide dialog with a two-column content/stock review composition. Mobile Review uses a bottom sheet, single-column content, safe-area padding and keyboard-aware viewport behavior.
- Product search results have distinct Desktop and Mobile result renderers. However, the main Display experience still relies on one shared compatibility renderer with platform branches; separate wrapper components do not yet amount to independently owned Desktop/Mobile composition trees.
- Keep business rules, validation and data ownership shared. Move materially different shell, navigation, input and content composition into platform-owned views. Desktop should prioritize density, comparison and keyboard/pointer navigation; Mobile should prioritize thumb reach, keyboard/visual viewport, progressive bottom-sheet flow and touch targets. Tablet remains review-required; do not infer it from a width breakpoint.
- Do not add CSS-only overrides as a substitute for presentation ownership. Keep shared tokens/base components separate from feature-specific and platform-specific composition.

### PCR-01 continuity audit

- Picked List should render the last verified local copy first, then refresh authoritative data behind it. A refresh must not blank the list or make the employee wait for a network round-trip.
- Realtime, reconnect and foreground catch-up are silent. Do not show generic progress banners for background refresh; show a meaningful last-checked time only when serving the cached copy.
- A failed refresh preserves the last verified list and reports that a newer check could not be completed, without exposing backend messages.
- Customer search/profile data remains transient to Review. Do not introduce Customer name/phone in Working State or broad Picked List cache; the approved pending-commit exception remains opaque Customer UUID only.

### Completion status

- **Implemented in source slice:** fresh Review no longer offers supplement; selecting an old Customer creates a new order; saved-order editing remains anchored to the selected Picked List entry; employee-facing Review/Picked List language and helper typography updated; Picked List LKG-first refresh introduced.
- **Not yet verified:** exact-head CI, browser execution, rendered screenshots, iOS Safari, Android Chrome, tablet, low/mid-range hardware, virtual keyboard resize, reduced-motion and offline/reconnect acceptance.
- This is a targeted ED/PCR source correction, not a claim that the entire Hamper platform audit or every component's art direction is complete.
