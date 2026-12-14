# RetailOS Experience Pattern Library

**Purpose:** preserve original, context-aware design knowledge extracted from research and validated in RetailOS. This is not a third-party component mirror or a mandatory pattern catalog.

## Pattern record format

For each pattern, record:
- **ID / name**
- **Problem and context**
- **Principle** in original wording
- **Useful structure:** information, layout, interaction, motion or visual treatment
- **Where it fits / where it does not**
- **RetailOS adaptation**
- **Data/PCR-01 implications**
- **Platform, accessibility and performance implications**
- **Source/provenance and inspection depth**
- **Evidence and decision status**

## Pattern families

### A. Business workflow and information architecture
- Task-first workspaces and contextual work surfaces.
- Search, browse, filter, compare and detail transitions.
- Progressive disclosure without hiding high-frequency actions.
- Batch operations, inline editing, review/confirm and recovery.
- Context retention across detail views, tabs, overlays and back navigation.
- Empty, partial, stale, offline, unavailable and error states with truthful business meaning.

### B. Page, navigation and transition choreography
- Page/Tab/View/Overlay roles and nesting.
- Entry and exit choreography, including reverse/back transitions.
- Shared-element continuity only when identity and geometry are stable.
- Landing/arrival composition and departure behavior.
- Shell-to-feature handoff and return context.
- Interrupted transition, repeated activation, cancellation and reduced-motion behavior.

### C. Interaction and feedback
- Button/control selection by task semantics, frequency, risk and input modality.
- Pressed, selected, disabled, pending, success, error and destructive states.
- Immediate acknowledgement versus business-result feedback.
- Inline validation, contextual confirmation, undo and recovery.
- Focus, hover, touch, keyboard, scanner and gesture affordances.
- Feedback that does not shift layout or obscure critical operational content.

### D. Visual composition and product language
- Spacing scale and rhythm, density, alignment and content geometry.
- Typography roles, Vietnamese text behavior and retail numeric alignment.
- Semantic color and contextual accent.
- Surface materials, elevation, borders, translucency and layered depth.
- Backgrounds, imagery, texture, shaders, lighting and restrained VFX.
- Card families, panels, lists, tables, charts and non-card layouts.
- Iconography, illustration and feature-local visual signatures.

### E. Motion and temporal behavior
- Navigation transition versus component-state transition.
- Sequential reveal, stagger, morph, spring, parallax and scroll-linked behavior.
- Data-driven visualization and value interpolation.
- Micro-feedback and state continuity.
- Motion ownership, property ownership, lifecycle and cleanup.
- Reduced motion, low-power and low-end-device alternatives.

### F. Graphics and rendering
- CSS and DOM composition.
- SVG filters and procedural vector work.
- Canvas 2D and offscreen rendering.
- WebGL/Three.js materials, shaders and post-processing.
- Hybrid DOM + Canvas/WebGL composition.
- Static/raster fallback, context loss and GPU resource disposal.

## Initial research observations (not approved design decisions)

| Candidate | Principle worth studying | RetailOS question | Status |
|---|---|---|---|
| 21st.dev navigation and interaction catalog | Compare actual component families and variants before implementing from memory | Which patterns improve destination discovery, navigation handoff and action feedback without creating another global navigation system? | Research candidate |
| ThreeUI procedural / shader examples | Treat material and lighting as a controllable visual layer rather than decorative image-only treatment | Can a bounded effect add contextual depth without competing with operational information or harming mobile GPU/power? | Research candidate |
| React Bits motion components | Inspect how animation is packaged as composable React behavior | Can a useful behavior be adapted without importing a large dependency or weakening lifecycle/reduced-motion control? | Research candidate |
| Radix primitives | Accessibility and interaction behavior can be separated from visual styling | Is there a demonstrated focus/keyboard/ARIA gap in an existing RetailOS control? | Reference candidate |
| shadcn registry model | A registry can distribute source-owned components and patterns without requiring a single runtime library | Would an internal RetailOS pattern registry solve a real distribution/versioning problem? No such registry is assumed or approved. | Deferred question |
| Apple HIG / WCAG | Interaction clarity, feedback and accessibility are quality constraints, not surface styling | Does a proposed direction preserve user control, focus, target size and reduced-motion behavior? | Reference baseline |

## Adding a pattern

1. Inspect the source and record provenance.
2. Describe the problem and principle independently of the source's visual branding.
3. Record non-fit cases and trade-offs, not just benefits.
4. Validate against at least one real RetailOS workflow before calling it reusable.
5. Keep local patterns local until a second genuine consumer demonstrates shared value.
6. Retain rejected/failed experiments when they contain useful lessons.

No pattern in this initial file is an approved mandate or an instruction to add a dependency.
