# ED Engineering Tree — Experience Architecture, Rendering & Runtime

**Authority:** Canonical engineering extension of RetailOS Experience Design. Read with `README.md`, `WORKFLOW.md`, `EXPERIENCE-ENGINE.md` and `QUALITY-GATES.md`.
**Purpose:** Make ED an end-to-end design-and-engineering discipline. The owner supplies the business problem; the agent discovers the required experience, disciplines, techniques, implementation architecture and evidence. The owner is not expected to enumerate UI/UX concepts, components, effects, libraries or implementation details.
**Boundary:** This document extends ED. It does not replace DS, PS, Journey, domain ownership, PCR-01, platform contracts or runtime/security policies.

---

## 1. ED is a tree of cooperating disciplines

ED is not a linear checklist and not a component library. The tree is a discovery map: branches can overlap, depend on each other, or be explored in parallel. The agent must discover the relevant branches from the task and add a missing branch when the experience requires it.

```text
Experience Design (ED)
├── A. Product & Human Context
│   ├── user / role / expertise / environment / accessibility needs
│   ├── jobs-to-be-done / task frequency / time pressure / error cost
│   ├── mental models / affordances / feedback / cognitive load
│   └── operational constraints / interruption / recovery
├── B. Experience & Information Architecture
│   ├── journey / workflow / task graph / decision points
│   ├── IA / taxonomy / content model / progressive disclosure
│   ├── Page / Tab / View / Mode / Overlay / local navigation
│   ├── state retention / deep-link / back / return / restoration
│   └── empty / first-use / loading / stale / offline / error / recovery
├── C. Visual & Art Direction
│   ├── brand expression / visual language / art direction
│   ├── typography / color / iconography / imagery / illustration
│   ├── surface / material / depth / light / shadow / texture
│   ├── composition / hierarchy / rhythm / density / geometry
│   ├── data visualization / semantic encoding / motion graphics
│   └── responsive composition / platform-specific visual grammar
├── D. Interaction & Input Design
│   ├── controls / affordance / action semantics / validation
│   ├── pointer / hover / press / touch / gesture / keyboard
│   ├── focus / selection / drag / direct manipulation
│   ├── haptics / sound / device capabilities when justified
│   └── feedback / confirmation / undo / interruption / recovery
├── E. Motion, Time & Spatial Choreography
│   ├── navigation / page / view / overlay transitions
│   ├── element entrance / exit / stagger / shared-element continuity
│   ├── physical response / spring / inertia / resistance / settling
│   ├── state morph / progress / count-up / reorder / layout change
│   ├── scroll-linked / gesture-driven / timeline / orchestration
│   └── reduced-motion / pause / cancellation / interruption
├── F. Rendering & Experience Engineering
│   ├── DOM / CSS / CSS Houdini / HTML semantics
│   ├── TypeScript / JavaScript controllers / state machines
│   ├── Web Animations API / View Transitions API
│   ├── Motion for React / GSAP / other timeline engines
│   ├── SVG / Lottie / Canvas 2D / WebGL / Three.js / shaders
│   ├── audio / haptic / native browser and device APIs
│   └── multi-engine composition / ownership / fallbacks
├── G. Data, State & Business Truth
│   ├── domain state / command lifecycle / validation
│   ├── PCR-01 / LKG / Working State / cache / commit / reconcile
│   ├── optimistic vs confirmed presentation / uncertainty
│   └── state-to-visual mapping / truthful acknowledgement
├── H. Platform, Accessibility & Inclusion
│   ├── desktop / tablet / iOS / Android / browser capability
│   ├── keyboard / screen reader / semantics / focus management
│   ├── contrast / scaling / target size / localization
│   ├── reduced motion / user preferences / input alternatives
│   └── safe area / viewport / keyboard / orientation / lifecycle
└── I. Runtime Quality & Validation
    ├── frame pacing / main-thread / CPU / GPU / memory / bundle
    ├── lifecycle / cleanup / resource disposal / visibility
    ├── compatibility / graceful degradation / error boundaries
    ├── visual regression / interaction / accessibility / device QA
    └── evidence / acceptance / telemetry / regression prevention
```

This tree is intentionally broader than the examples above. Depending on the task, ED may also need service design, content design, behavioral design, industrial/device interaction, spatial computing, realtime collaboration, data storytelling, personalization, privacy design or other disciplines. Do not omit a relevant branch because it is not explicitly named here.

## 2. Build-time obligation: discover before implementing

At feature initialization and before each material vertical slice, the agent must:

1. Understand the business objective, employee job, operational environment, domain rules and success conditions.
2. Inspect the existing application, source, design system, presentation system, feature records, runtime constraints and actual behavior.
3. Build a task-specific ED branch map from §1; identify relevant and not-applicable disciplines with reasons.
4. Inventory every destination, state, surface, component family, content type, input method and meaningful transition.
5. Identify quality gaps, overlooked user needs, opportunities and cross-branch conflicts before choosing an implementation.
6. Research unfamiliar or rapidly evolving techniques using authoritative current sources, runnable examples and compatibility data. Record what was actually inspected; do not cite a library merely because its name is known.
7. Select a recommended experience direction and implementation strategy. The agent chooses technologies; do not delegate library selection to the owner unless it changes a consequential product constraint.
8. Prototype the uncertain/high-impact parts before committing to a large implementation when a static specification cannot prove them.
9. Implement experience and domain/data behavior together. Do not postpone ED until after the feature works.
10. Verify the result at the level of the task, component, platform, lifecycle and runtime; update the feature record and ED evidence.

The agent must proactively generate the missing design questions and likely solutions. The owner is not responsible for supplying a complete UX specification.

## 3. Visual language and component craftsmanship

Visual quality is evaluated at two levels: **individual craft** and **system relationships**.

### 3.1 Visual language
Specify, where relevant:
- Brand personality, art direction, visual metaphor and feature identity.
- Color roles and semantic states, not merely a palette.
- Typography roles, scale, weight, line length, numeric alignment and localization.
- Icon family, optical size, stroke/fill, baseline, silhouette, metaphor and state variants.
- Surface grammar: hierarchy, material, opacity, blur, edge, border, elevation, shadow, light, texture and background.
- Composition grammar: alignment, proportion, spacing rhythm, density, grouping, whitespace, focal point and responsive reflow.
- Imagery/illustration, crop, aspect ratio, image states, loading and fallback.
- Data visualization, status representation and visual hierarchy for operational values.

A coherent system does not mean every component must look identical. Distinct tasks may require distinct composition grammars. Reuse must not flatten feature identity or force unrelated content into the same card, icon container, button or panel pattern.

### 3.2 Component craftsmanship
For every component family actually used, inspect:
- Shape, proportion, optical alignment, internal spacing and visual weight.
- Relationship between icon, label, value, helper text and action.
- Surface treatment, hierarchy, affordance and context.
- Default, hover, focus-visible, pressed, selected, disabled, pending, success, warning, error and recovery states as applicable.
- Content length, localization, truncation, density, scaling and responsive behavior.
- Keyboard, touch, pointer, screen-reader and hit-target behavior.
- Motion response and state morphing; no inert or visually unfinished state without a deliberate reason.

A component is not considered designed merely because it has a border, radius, background, icon or CSS class. A no-effect or no-surface treatment is acceptable only when it is an intentional, documented choice for that element and context.

## 4. Interaction and motion are engineered behaviors

Design interactions as action-response contracts, not decorative animations:
- Contact feedback must be immediate and must not wait for async business work.
- Press/release/cancel and keyboard activation must have coherent outcomes.
- Hover is pointer-specific; do not use hover as the only affordance.
- Gesture ownership, thresholds, direction, cancellation and scroll handoff must be explicit.
- State feedback belongs to the element or surface that owns the state.
- Count-up, progress, reorder, morph and success effects must use real values and truthful completion signals.
- Animation may explain a state transition but may not create, delay, fake or commit business state.
- Motion must be interruptible and return to a valid visual state when the underlying state changes mid-flight.

Do not require every element to move. Require every meaningful element to have an explicit motion decision: animate, morph, remain static, or use an accessible alternative. Omission by accident is a defect; deliberate stillness is a design decision.

## 5. Rendering and engine selection

No rendering or animation technology is the default answer for every problem. The implementation may combine:
- **CSS / CSS Houdini:** layout, material styling, simple transitions, keyframes, paint/worklet techniques where support and cost justify them.
- **TypeScript / JavaScript:** state machines, orchestration, interaction controllers, measurement, scheduling and lifecycle.
- **Web Animations API:** browser-native playback controls, keyframes, timing, cancellation, reverse and finish handling.
- **View Transitions API:** snapshot-based document or same-document transitions when its lifecycle and interaction blocking behavior fit the use case.
- **Motion for React:** React presence, gestures, layout and shared-element transitions.
- **GSAP:** complex timelines, sequencing, precise orchestration, SVG and advanced motion effects.
- **SVG:** scalable iconography, path animation, masks and vector morphing.
- **Lottie:** authored motion-graphics playback when asset workflow, payload, renderer and interaction requirements justify it.
- **Canvas 2D:** custom 2D rendering, particles, procedural illustration and high-volume visual effects.
- **WebGL / Three.js / shaders:** spatial scenes, 3D objects, lighting, material, distortion and GPU-driven effects.
- **Audio/haptic/native APIs:** only where the task, platform and user settings make them useful.

These are capabilities, not a mandatory stack. Research current versions, licensing, bundle cost, browser support, React compatibility, rendering model, maintenance and security before adding a dependency. Prefer a browser primitive when it is sufficient; prefer a specialist engine when it materially improves control, fidelity or implementation reliability.

### 5.1 Engine ownership and property ownership
- Assign each animation/effect a stable owner, target, trigger and lifecycle.
- Define a single writer for each animated property at a time; use explicit handoff between engines.
- Separate domain state from animation playback state.
- Define start, complete, cancel, reverse/interrupt, cleanup, visibility pause, reduced-motion and fallback.
- Avoid global animation managers when a feature-local controller is sufficient; avoid isolated controllers when multiple experiences demonstrably share the same lifecycle contract.
- Keep visual effects from intercepting input or obscuring operational content.
- Stop animation loops when hidden, detached, completed or no longer meaningful.

### 5.2 Resource lifecycle
- DOM animations: cancel or finish deliberately; remove stale effects and event listeners.
- GSAP: scope and revert/kill animations and ScrollTriggers with component lifecycle.
- Canvas: stop frame scheduling, detach observers/listeners and release large backing stores when no longer needed.
- Lottie: stop playback, detach listeners and destroy the player instance when the owning surface unmounts.
- WebGL/Three.js: dispose geometries, materials, textures, render targets, controls and renderer-owned resources according to ownership; do not dispose shared resources still in use.
- Audio/haptics: release contexts/handles and honor browser activation and platform permission constraints.

## 6. Runtime budgets and degradation strategy

Every material effect must have a reason to exist and an explicit cost budget appropriate to its surface and device. Evaluate:
- Initial bundle and lazy-loaded feature cost.
- Main-thread long tasks and input latency.
- Frame pacing, dropped frames and layout/paint/composite work.
- CPU/GPU utilization, texture/geometry memory and canvas resolution.
- Battery/thermal impact for sustained or background activity.
- Scanner/camera preview, typing, scrolling and high-frequency task protection.
- Low-power, older-device, reduced-motion, unsupported API and context-loss behavior.

Use progressive enhancement: preserve task completion and semantic feedback first, then add richer rendering where supported. A fallback is a complete experience, not a broken version. Do not create a WebGL scene for a task that a small SVG or DOM composition serves better.

## 7. Research and knowledge acquisition protocol

When ED lacks a technique, pattern or domain concept, the agent must learn rather than narrow the solution to familiar tools.

Research order:
1. Official API/library documentation and release notes.
2. Platform vendor guidance and accessibility standards.
3. Maintained examples, reference implementations and issue discussions.
4. Credible design-engineering case studies and specialist communities.
5. Targeted experiments in the actual RetailOS stack and target browsers/devices.

For every adopted external idea, record:
- Source URL, title, publisher/author and access/review date.
- Exact feature/API/version inspected and its support status.
- The underlying principle being adapted.
- How it changes the RetailOS experience or implementation.
- Licensing/attribution constraints for code, assets, fonts, motion files or visual material.
- Risks, limitations, fallback and what was deliberately not adopted.

Do not copy a site's visual identity, assets or proprietary composition. Extract transferable principles and design an original RetailOS expression. Web research is not proof of compatibility with the current app; verify through source inspection and a prototype.

## 8. ED ↔ PCR-01 and business truth

The experience engine owns presentation playback, never business truth:
- Input feedback can be immediate after a valid user gesture.
- Pending state begins only after an operation is actually initiated.
- Saved/committed/success appears only after the owning persistence/domain contract confirms success.
- Unknown outcomes remain unknown; preserve intent and provide safe recovery.
- LKG, Working Draft and committed state remain distinguishable.
- Background data refresh/transfer/cache preparation remains silent under PCR-01 unless a concrete business operation is affected.
- Data updates should reconcile only affected content and must not replay a whole Page entrance or erase active work.

## 9. Required implementation artifacts

Scale artifacts to the task, but for a substantial feature or remediation produce:
- ED branch map and opportunity/risk register.
- Journey / Page / Tab / View / Overlay map with return and lifecycle contracts.
- Platform composition maps for relevant device classes.
- Visual language and surface grammar with component inventory.
- Interaction/action-response and state-feedback matrix.
- Motion decision inventory and choreography timelines.
- Rendering/engine decision record with ownership, dependency and fallback.
- ED ↔ PCR-01 data/state mapping.
- Prototype or running proof for high-risk visual/interaction/technical assumptions.
- Acceptance evidence for visual quality, accessibility, performance and platform behavior.

## 10. Quality gate: no accidental omissions

For each visible/interactive element, ask:
1. What task does it support?
2. Why is it positioned and styled this way?
3. What is its visual owner and relationship to adjacent elements?
4. What happens on every supported input?
5. What does it look/feel like in each meaningful state?
6. What happens when its state changes while an animation is running?
7. Which rendering engine owns it and who cleans it up?
8. What is the reduced-motion and unsupported-device behavior?
9. Does it preserve domain and PCR-01 truth?
10. What evidence proves it works at the intended viewport/device?

A missing answer is an unresolved design/engineering item, not an assumption of completion.
