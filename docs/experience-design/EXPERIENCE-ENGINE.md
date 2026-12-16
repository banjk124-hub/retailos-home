# ED — Experience Composition, Motion Engine & Choreography

**Authority:** Canonical ED specification for experience composition, navigation/presentation mapping, element-level choreography, interaction feedback and experience-local motion engines.  
**Applies to:** Every new or materially changed RetailOS user-facing capability, including Home, feature workspaces, Seasonal experiences, overlays and platform-specific presentations.  
**Relationship:** Complements [ED README](./README.md), [ED Workflow](./WORKFLOW.md), [PCR-01](../ai-context/PCR_01_PROGRESSIVE_CONTENT_REVEAL.md), the Experience System, Design System, Presentation System, Journey and platform/domain contracts. This document does not own business rules or data truth.

## Engineering tree and proactive technique discovery

The detailed discipline map, build-time duties, visual/component craftsmanship requirements, technology-selection model, resource lifecycle and research protocol live in [ED-ENGINEERING-TREE.md](./ED-ENGINEERING-TREE.md). It is part of this canonical ED contract. The agent must discover and engineer the relevant experience disciplines from the business need; it must not wait for the owner to list controls, motion concepts, rendering APIs or libraries. CSS-only implementation is not a default mandate. Multiple engines may coexist with explicit target/property ownership, lifecycle and fallback.

## 1. ED is the complete experience discipline

Experience Design (ED) is not a final styling pass, a fixed component library, a single motion framework or a mandate to reuse every existing pattern.

ED combines and coordinates:
- Product/task framing, user context and operational workflow.
- Information architecture, content hierarchy and interaction design.
- Navigation, destination/view structure and spatial composition.
- Visual/UI design, typography, iconography, surfaces and visual effects.
- Motion design, transitions, timing, choreography and interaction feedback.
- Accessibility, input modalities, responsive/platform-specific presentation.
- Runtime feasibility, performance, lifecycle, prototype and acceptance evidence.

ED may reuse an existing shared capability, create a new feature-local pattern or engine, combine technologies, or propose a new shared foundation. The choice follows the experience requirement and evidence—not a reuse quota or a prohibition on invention.

A feature such as Seasonal may deliberately have a distinct visual language, workspace structure, interaction grammar, motion identity and local engine. If the result proves useful beyond that feature, ED may propose promoting a bounded part into shared infrastructure. Promotion is a later governance decision, not a prerequisite for feature design.

## 2. Separation of authority

| Concern | Authority | Boundary |
|---|---|---|
| Business rules, calculations, validation and business truth | Owning Feature/domain | UI cannot invent, mutate or reinterpret business truth |
| Data delivery, source validity, cache commit and change signals | Data Platform / data contracts | Does not design the feature journey or calculate feature outputs |
| Experience composition, workflow, navigation, interaction, visual design and motion intent | ED + owning Feature | Defines how the employee works and perceives the system |
| Shared visual foundations and semantic tokens | Design System (DS) | Provides reusable foundations; does not prescribe every screen composition |
| Presentation grammar and whole-app shell conventions | Presentation System (PS) | Provides shared structure and semantics; does not prohibit local composition or local engines |
| Data-to-experience continuity and valid content reveal | PCR-01 | Constrains how data-backed content is surfaced; does not own ED's navigation or baseline motion timeline |
| Destination transaction, Page lifecycle and safe exit | Journey / Shell contracts | Owns navigation transaction and lifecycle, not feature business operations |

ED can design around a slow business operation without changing it. For example, a Page transition can begin immediately on a navigation trigger while data work continues; the Page can establish its hierarchy, navigation and controls first, then present only truthful business content when that content is ready. The animation must not pretend that unavailable data exists.

## 3. Navigation and presentation map

Do not treat Page, Tab, View, Overlay and Component State as interchangeable. A feature may use any combination appropriate to its workflow.

| Level | Meaning | Typical examples | Navigation/lifecycle implication |
|---|---|---|---|
| **Application / Journey** | Movement among authenticated workspaces | Home → Seasonal → Stocktake | Uses the application Journey contract and destination identity |
| **Page / Workspace** | An independently owned task environment | Seasonal Tết, Hamper, Stocktake | May own durable workflow state, resources, navigation and exit guard |
| **Tab / Section** | A peer context within one Page/workspace | Catalog / Hamper / History | Usually local to the Page; define selection, state retention and browser/keyboard behavior |
| **View / Mode** | A different representation or task lens over a context | Grid/list, summary/detail, pick/consult mode | May preserve the same domain entity while changing composition and controls |
| **Overlay / Surface** | Temporary contextual layer over the current context | Dialog, bottom sheet, drawer, popover, command palette | Must define owner, modality, focus, stacking, dismissal and return context |
| **Component state** | State of one control or content element | Pressed, selected, saved, expanded, invalid | Must not create an accidental navigation transaction |

A visual tab is not automatically a Page. A bottom sheet is not automatically a route. A View may have its own local navigation history without changing the global Journey stack. Choose the level based on independent task ownership, state lifetime, deep-link/restore needs, resource lifecycle and user expectation.

### 3.1 Required navigation contract per feature

Document:
1. Stable Page/workspace IDs and parent context.
2. All tabs, sections, views and modes, including default and permitted transitions.
3. Entry points and triggers: Shell, Page action, shortcut, deep link (if supported), in-flow action or system event.
4. Back/forward semantics at each level: close overlay, return to prior view, switch tab, pop Page or leave application.
5. State retention: what remains when switching tabs/views, opening an overlay, leaving a Page, returning or reloading.
6. Guard/confirmation rules and the owning layer.
7. Focus and scroll restoration, keyboard behavior and accessibility landmarks.
8. Desktop and Mobile navigation/presentation differences, not merely responsive CSS.

The feature must not create a competing global Journey controller or duplicate stable destination registry. Local view navigation and feature-owned overlays remain valid when their lifecycle is local.

## 4. Element-level composition and choreography

A screen specification must be precise enough that an engineer can implement the smallest element transition without guessing.

For each important Page, Tab, View and Overlay, map the actual visible composition:
- Persistent regions: shell/navigation, page header, toolbars, workspace, status/action regions.
- Content regions and their hierarchy.
- Components and nested elements that materially affect orientation or task completion.
- Icon, label, value, badge, image, row, card, control and overlay identities.
- Geometry, anchor/origin, alignment, z-order, clipping, scroll ownership and responsive placement.
- Entry/exit/replace behavior and interaction states.

### 4.1 Element choreography record

For every animated or state-changing element, record the relevant fields:

| Field | Required meaning |
|---|---|
| Element key | Stable semantic identity; do not depend on array index or display text |
| Owner / parent | Page, tab, view, overlay or component that owns it |
| Trigger | Navigation command, tab/view selection, user action, state event, business result or explicit timeline event |
| Source → target | Visibility, geometry, content, icon, color, selection or semantic state before/after |
| Timeline slot | Before transition, during transition, after transition, parallel, staggered or independent |
| Enter / exit | Direction, origin, destination, clipping, opacity, transform, shape or effect |
| Timing | Delay, duration, easing/spring, stagger interval and completion condition |
| Layering | z-order, shared-element identity, backdrop, clipping and interaction hit testing |
| Interruption | Reverse, cancel, finish, replace or snap-to-truth behavior |
| Accessibility | Focus destination, announcement, semantic state and reduced-motion alternative |
| Platform variant | Desktop/Mobile-specific composition or input behavior where needed |
| Engine | CSS, WAAPI, GSAP, Motion, SVG, Canvas, WebGL or a deliberate combination |

Build the element inventory from the actual screen composition. Include every interactive control and every content/visual element that appears, disappears, changes position, changes identity or changes state—including text, labels, icons, values, badges, images, rows and overlays. Purely static decoration may be grouped when its individual timing/position has no interaction or comprehension consequence; do not leave an element's behavior ambiguous.

### 4.2 Timeline model

ED defines triggers and timelines. A timeline is a deterministic presentation plan, not a data-processing queue.

Typical timeline phases:
- **Pre-transition:** capture origin, establish outgoing state, prepare overlay/backdrop and protect focus/hit testing.
- **Transition start:** respond immediately to the accepted navigation/action trigger.
- **Travel:** move/transform the Page, tab, view or overlay; coordinate shell and persistent elements.
- **Reveal:** introduce destination hierarchy, content regions and supporting controls.
- **Interaction-ready:** expose correct focus and input ownership at the specified point.
- **Settle:** complete spatial/visual continuity and remove temporary compositor/layer resources.
- **Exit / dismissal:** reverse or dismiss the owned surface, restore invoking context and focus.

These are planning vocabulary, not a mandatory sequence. Elements can start together, overlap, stagger or remain static. A screen may have nested timelines: Page transition, tab transition, bottom-sheet transition and a local component state transition. Their ownership and cancellation must be explicit.

**Default rule:** every Page, Tab, View and Overlay navigation change must have an explicit transition decision. A designed transition is the default; choosing an immediate/no-motion handoff is a deliberate design decision, not an accidental omission. When motion is defined, it begins from the accepted navigation/action trigger. It does not wait for business data, Snapshot refresh or Feature computation. Data readiness is a separate timeline governed by PCR-01. The two timelines may overlap; neither may block the other.

If the target code chunk itself is not yet available, preserve the source context and run the destination transition using a truthful lightweight destination frame/structure where feasible. If the platform/runtime cannot do so, document the constraint and keep the failure state honest; do not claim the transition is data-independent until verified.

### 4.3 State choreography and layout stability

State feedback should normally transform the element that owns the state rather than append arbitrary text into an occupied layout.

Examples:
- Save: the action button/icon transitions to a saved state; label, icon, accessible name and persistence result stay consistent.
- Select: the selected tab/item changes its indicator, surface or icon state without rebuilding unrelated content.
- Press: immediate pressed/physical response; action execution is not delayed until animation completion.
- Success: a local icon/checkmark or bounded feedback surface communicates success after the operation has succeeded.
- Error: use a localized field/control state, anchored explanation or owned alert/overlay according to severity and required action.
- Confirmation: use a dialog/overlay when the user must make a decision; do not insert a new inline row that unexpectedly shifts the workspace.
- Keyboard selection: visible focus and selected state are distinct and both correctly represented.
- Pending: show a pending affordance only when the employee has initiated an operation and the pending state is meaningful; do not confuse it with silent background data processing.

Do not ban text feedback. Place it where it is needed for comprehension or correction. Avoid layout jumps by reserving space, using overlays, transitioning existing content or choosing a stable inline region. Color/icon changes alone are insufficient for critical or assistive-technology feedback.

### 4.4 Physicality and interaction feedback

Specify the response for each relevant input:
- Pointer hover and pressed state.
- Touch down, release, cancellation and gesture ownership.
- Keyboard focus-visible, activation, selection and escape.
- Disabled/unavailable state and reason.
- Pending, accepted, saved, success, warning, failure and recovery.
- Haptic/audio feedback only where platform capability, user setting and task semantics justify it.

A physically convincing control responds at the point of contact, uses proportionate resistance/settling, preserves hit targets and never makes animation a prerequisite for the operation. Avoid repeated shake, exaggerated bounce or color-only feedback that can obscure the real state.

### 4.5 Three cooperating experience systems

Treat these as distinct design responsibilities that may be coordinated in one experience:

- **UI Motion:** Page/Tab/View/Overlay transitions, component entry/exit, layout continuity, hierarchy reveal, state morphing, timing and choreography. It answers *what moves, where, when and why*.
- **Interaction Feedback:** immediate response to pointer, touch, keyboard, gesture and accepted business actions. It answers *what the employee feels/sees at contact and how the control communicates its real state*—pressed, focused, selected, pending, saved, successful, blocked or failed.
- **Visual Effects:** expressive/decorative rendering such as atmosphere, depth, light, particles, distortion, shader/3D scenes and short-lived accent effects. It answers *what visual layer enriches the experience without changing task meaning or business truth*.

They may share an engine or use separate local engines. A single feature may combine all three, but each effect must have an owner, trigger, lifecycle and bounded visual layer. A decorative effect must never obscure operational data, intercept input unintentionally, impersonate a business state or become a prerequisite for an operation.

A well-designed Page/Tab/View transition may create a natural perceived time window while independent business/data work continues. This is an experience benefit, not a guarantee that computation will finish: never add artificial waiting, block the operation on animation or imply that data is ready when it is not.

## 5. Motion and visual-effects engine strategy

There is no mandatory single animation technology and no rule that CSS must be the default.

Possible engines and rendering paths include:
- CSS transitions/keyframes for declarative, style-bound and simple composited motion.
- Web Animations API (WAAPI) for imperative browser-native timelines, playback control and cancellation.
- Motion (formerly Framer Motion) for React-oriented presence, layout and gesture choreography where its lifecycle model fits.
- GSAP for complex, coordinated timelines, sequencing, interruption and advanced property control.
- SVG for vector/icon/path animation.
- Canvas 2D for particle systems, custom drawing and high-volume 2D visuals.
- WebGL for GPU-driven 2D/3D, shader, lighting, distortion or spatial effects.
- Native browser/OS APIs and other specialist tools where supported and justified.

These can be combined within one experience. For example, a Page may use the Journey host's CSS transition, a feature-local GSAP timeline for a hero/visual composition, WAAPI for a control state, and Canvas for a short-lived visual effect. This is an option, not a required stack.

### 5.1 Engine ownership

- A feature or experience may own a dedicated engine/controller for its local choreography.
- A shared engine is appropriate only when multiple consumers truly share lifecycle, control semantics, accessibility behavior and failure modes.
- Multiple engines may coexist when each owns a clearly bounded surface or effect.
- Avoid two engines writing the same element/property at the same time. Define a single writer or explicit handoff.
- Engines own presentation playback only. They must not own business state, data truth, persistence, authorization or the success of an operation.
- The engine must expose or implement start, completion, cancel, reverse/interrupt, cleanup, reduced-motion and error/fallback behavior.
- Do not add a dependency merely because it is available. Compare complexity, control, browser support, bundle impact, CPU/GPU/memory, lifecycle and maintainability against the required result.
- A feature-local engine is not a competing design system. It becomes a shared capability only after explicit promotion and consumer evidence.

### 5.2 Runtime and quality

Select technology based on the effect and target environment, not ideology:
- Prefer compositor-friendly transforms/opacity when they achieve the intended result; this is guidance, not a ban on other properties.
- Use layout-affecting animation only when the design needs it and the cost is acceptable.
- Use Canvas/WebGL for work that benefits from their rendering model, with fallback and cleanup.
- Measure frame pacing, dropped frames, long tasks, memory, GPU/compositing and bundle impact for material effects.
- A brief, intentional effect lasting seconds may justify a richer engine when it materially improves experience and does not harm operational responsiveness.
- Protect scanner/camera preview, typing, scrolling, keyboard input and high-frequency workflows.
- Stop loops when hidden, detached, completed or no longer meaningful.

No single duration/easing table is correct for every feature. Define timing by task context, perceived weight, distance, device and hierarchy. Shared tokens can provide a starting vocabulary; feature-specific timelines may override them with an explicit rationale.

## 6. Desktop and Mobile experience contract

RetailOS uses a shared-by-default capability rule, not a shared-layout rule.

- If a request does not name Desktop or Mobile, the capability, business behavior, domain state, validation, data contracts and intended task outcome are shared by default.
- If a request explicitly names Desktop or Mobile, the scope may be platform-specific; do not silently change the other platform.
- Even when behavior is shared, Desktop and Mobile may use different Page composition, navigation, controls, information density, layout, interaction arrangement, gesture/keyboard affordances, transition geometry and local motion choreography.
- A platform variant may have separate components or engines when its interaction and rendering model genuinely differ. It must still produce the same shared business outcome unless the capability itself is platform-specific.
- A shared component is not required if separate platform components produce a better, safer experience. Shared logic/contracts can sit below them.
- Do not equate a CSS breakpoint with a product platform decision. Use the platform capability contract and actual runtime context.
- Tablet remains governed by the separate platform capability policy; do not infer a third approved experience.

For every supported platform, test its own real composition and primary journey. A responsive screenshot at one width does not prove platform equivalence.

## 7. ED and PCR-01: independent but coordinated timelines

There are at least three distinct clocks:
1. **Experience/navigation clock (ED):** starts from accepted navigation or presentation triggers; runs Page/Tab/View/Overlay choreography.
2. **Interaction clock (ED):** starts from input/action; provides immediate pressed/focus/selected response and later truthful result feedback.
3. **Data/business clock (Feature + PCR-01):** source readiness, committed signals, feature computation, cache commit and valid business output.

They may overlap, but no clock may falsely claim another has completed.

- ED does not wait for the data clock before beginning the designed Page/View/Overlay transition.
- PCR-01 does not require the Page transition to wait for data or prescribe its visual style.
- Data-driven value/chart/row transitions occur only after valid feature output is committed and the Feature has reconciled its business state.
- A background cache commit alone is not a user-facing event and must not trigger a generic “updated” animation, badge, toast or progress indicator.
- If a data change has a meaningful business consequence, the Feature determines that consequence; ED determines the appropriate local presentation; PCR-01 preserves correctness, continuity and non-blocking behavior.
- If no valid data exists yet, show an honest empty/unavailable/partial business state. Do not fabricate values, imply success or hold the Page transition open.

## 8. Feature-level deliverables

For a full ED engagement, create one feature-owned Experience Record and attach the smallest useful supporting artifacts:
- Journey map and destination hierarchy.
- Page / Tab / View / Overlay map and navigation/back behavior.
- Desktop and Mobile composition sheets where they differ.
- Screen/component inventory with stable element keys and ownership.
- State and feedback matrix for controls and important content.
- Transition map and timeline/choreography table for Page, Tab, View and Overlay.
- Engine selection record: effect → technique → engine(s), ownership and fallback.
- Data-to-UI map referencing PCR-01 and the owning domain contracts.
- Accessibility/input map and reduced-motion behavior.
- Prototype/browser/device evidence and open acceptance gates.

Use the full element inventory for high-impact, motion-rich or multi-step experiences. For a small change, specify only the affected region and its transitions.

## 9. Minimum per-screen checklist

- [ ] Page / Tab / View / Overlay identity and owner are explicit.
- [ ] Entry trigger, exit trigger and return target are explicit.
- [ ] Navigation model and back semantics are explicit.
- [ ] Every important visible element has a stable key and position/role.
- [ ] Enter, exit, replace and state-change behavior are defined where relevant.
- [ ] Trigger and timeline are defined independently from data readiness.
- [ ] Pressed, focus, selected, disabled, pending, success and error states are covered where applicable.
- [ ] No arbitrary text insertion or layout shift is used as the default status mechanism.
- [ ] Engine ownership and element-property writer are unambiguous.
- [ ] Interrupt, cancel, reverse, cleanup and reduced-motion behavior are defined.
- [ ] Desktop/Mobile differences are explicit; shared behavior remains consistent.
- [ ] PCR-01 data readiness, validity, continuity and business-impact rules are respected.
- [ ] Business operation and persistence complete independently of visual animation.

## 10. Non-goals

This specification does not require every component to animate, mandate one engine, mandate reuse, approve a visual style for every feature, prescribe exact timings globally, change business rules, change data architecture or authorize a source migration. It establishes the design and implementation questions that ED must answer.
