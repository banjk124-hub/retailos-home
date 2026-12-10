# Experience Design Terminology Map

**Authority:** This document maps the relationships among disciplines, concerns, concepts, patterns, techniques and technologies. The canonical RetailOS vocabulary remains [TERMINOLOGY_GLOSSARY.md](../ai-context/TERMINOLOGY_GLOSSARY.md). Add or refine canonical definitions there; do not create a competing glossary.

## 1. A graph, not a single hierarchy

Experience design is an interconnected knowledge space. A term can belong to one category while participating in multiple relationships. For example, motion design is a discipline; motion is also a communication concern; a shared-element transition is a pattern/technique; a spring is a timing model; a browser animation API is an implementation technology.

Classify each term by its role, then describe its relationships. Do not flatten all terms into a parent/child tree.

| Classification | Meaning | Examples |
|---|---|---|
| Domain / discipline | Area of professional responsibility | Product Design, UX Design, Interaction Design, Visual Design, Motion Design |
| Concern | Problem or quality crossing disciplines | Usability, continuity, accessibility, discoverability, performance |
| Principle | Rule guiding decisions | Feedback, affordance, consistency, progressive disclosure |
| Concept | Abstract model or mechanism | State, context, hierarchy, transition, spatial continuity |
| Method | Way to investigate or decide | Task analysis, journey mapping, contextual inquiry, usability testing |
| Deliverable / artifact | Representation used to reason or communicate | Journey map, wireframe, interaction map, prototype, specification |
| Pattern | Recognizable solution to a recurring problem | Drawer, bottom sheet, command palette, inline validation, split view |
| Technique | Specific means of achieving an effect or behavior | Stagger, parallax, morphing, spring easing, shared-element choreography |
| Technology / engine | Implementation capability | CSS, WAAPI, SVG, Motion, GSAP, Canvas, WebGL |
| Quality attribute | Outcome to assess | Task efficiency, reliability, accessibility, responsiveness, frame stability |

## 2. Relationship vocabulary

Use explicit relations when documenting terms:

- **is-a:** specialization; a bottom sheet is a modal presentation pattern.
- **part-of:** constituent relationship; information architecture is part of experience design.
- **contains:** one concept groups several subordinate concepts; a workflow contains task steps and decision points.
- **implements:** a technology realizes a technique or behavior; WAAPI implements browser-driven keyframe animation.
- **uses:** a pattern/technique relies on another concept or technology.
- **overlaps:** responsibilities intersect; interaction design and motion design both shape feedback.
- **depends-on:** prerequisite; shared-element continuity depends on stable identity across views.
- **alternative-to:** different solutions address the same user need; wizard versus direct-manipulation workspace.
- **constrained-by:** business, data, platform, accessibility or performance contract limits a choice.
- **composed-of:** an experience is assembled from regions, tasks, states and interactions.
- **expressed-through:** an abstract principle appears in a concrete interface behavior.

## 3. Discipline map

- **Product Design:** frames the problem, value, scope, prioritization and product decision.
- **Experience Design:** orchestrates the complete relationship among user, task, information, behavior, environment and system response.
- **UX Design:** optimizes usefulness, usability, learnability and task success across the journey.
- **Information Architecture (IA):** organizes content, labels, hierarchy, grouping, relationships and findability.
- **Workflow / Task Design:** structures steps, decisions, sequencing, handoffs, repetition, exceptions and recovery.
- **Interaction Design (IxD):** defines actions, system responses, controls, states, feedback, constraints and error prevention/recovery.
- **Navigation Design:** defines movement among destinations, contexts, tasks and levels of detail.
- **Visual / UI Design:** communicates meaning and hierarchy through composition, typography, color, imagery, iconography, density, surfaces and depth.
- **Motion Design:** uses time and movement for orientation, continuity, reveal, focus, acknowledgement and state communication.
- **Spatial Interface Design:** organizes persistent regions, layered surfaces, contextual tools and workspaces in a navigable visual space.
- **Content Design:** shapes labels, instructions, status language, microcopy, empty/error messages and information tone.
- **Accessibility and inclusive design:** ensure people with differing abilities and contexts can perceive, understand and operate the experience.
- **Responsive / adaptive design:** adapts presentation to available space and capability; it is not equivalent to platform feature parity.
- **Performance engineering:** protects interaction latency, frame stability, startup, memory and responsiveness.

These disciplines overlap by design. They are not sequential departments where one finishes before the next begins.

## 4. Experience dimensions and their relationships

An experience specification should consider these dimensions as a connected model:

1. **User and context** — who is acting, why, where, under what constraints.
2. **Task and workflow** — what must be accomplished, in what sequence, with what exceptions.
3. **Information architecture** — what information is available and how it is prioritized.
4. **Navigation and orientation** — where the user is, where they can go and how they return.
5. **Interaction and control** — what can be acted on and how the system responds.
6. **State and feedback** — what the system knows, what changed and what remains pending.
7. **Visual communication** — how importance, grouping, status and affordance are perceived.
8. **Motion and time** — how change is revealed and continuity is preserved.
9. **Content and language** — how meaning is expressed clearly and consistently.
10. **Platform and accessibility** — how capabilities, input, output and inclusion constrain delivery.
11. **Runtime quality** — whether the experience remains responsive, resilient and truthful in real use.

## 5. Interaction patterns are not navigation models

Do not use these terms interchangeably:

- **Navigation model:** the overall logic for moving among destinations and contexts.
- **Navigation pattern:** a concrete structure such as tabs, sidebar, bottom navigation, breadcrumbs or command navigation.
- **Presentation pattern:** how a surface appears, such as modal, drawer, bottom sheet, popover or inline expansion.
- **Interaction pattern:** how an action is performed, such as direct manipulation, inline editing, drag-and-drop, scanning, multi-select or command execution.
- **Workflow pattern:** how a task is sequenced, such as wizard, queue processing, batch operation, continuous capture or exception-first handling.
- **Workspace pattern:** how multiple information regions and tools coexist, such as split view, master-detail, canvas or persistent operational cockpit.

A drawer may be a presentation pattern, a navigation container or a contextual tool surface depending on its role. Classify it by what it does in the specific feature, not by appearance alone.

## 6. Motion and effects: separate intent, technique and engine

Start with the communication purpose, then select a technique and only then an implementation engine.

| Intent | Possible techniques | Possible implementation |
|---|---|---|
| Acknowledge action | press response, checkmark reveal, brief emphasis | CSS, WAAPI, Motion |
| Preserve continuity | shared-element transition, matched geometry | Motion/GSAP or coordinated native APIs |
| Reveal hierarchy | stagger, clipping, progressive reveal | CSS, WAAPI, Motion, GSAP |
| Orient in space | parallax, spatial shift, depth cue | CSS transforms, Motion, GSAP, WebGL |
| Explain data/state | count interpolation, chart transition, state morph | SVG, Canvas, Motion, GSAP |
| Express rich visual effects | particles, distortion, lighting, 3D | Canvas, WebGL, SVG, specialized libraries |

Terms:
- **Transition:** change from one state/view to another; not a specific library.
- **Shared-element transition:** continuity of one identifiable object across views.
- **Morphing:** transformation of shape or representation.
- **Stagger:** offset timing across multiple elements.
- **Spring:** physics-inspired timing/settling model.
- **Parallax:** relative movement at different rates/depths.
- **Choreography:** coordinated timing and sequence among multiple elements.
- **Reduced motion:** alternative presentation that preserves meaning and task completion.

CSS is not the default answer for every motion requirement; GSAP, Motion, Canvas or WebGL are not default answers either. Choose according to lifecycle, complexity, control, accessibility, compatibility, bundle/runtime cost and measured device capability. Motion must never own business state or delay critical feedback.

## 7. Selection and documentation rules

- Begin with the user's job and required outcome, not a library or fashionable pattern.
- Identify whether a term is a goal, concern, model, pattern, technique or implementation technology before choosing it.
- Use the canonical glossary for definitions and this map for relationships.
- Add a new glossary entry only when it improves communication or prevents recurring ambiguity.
- Record feature-specific usage in its Experience Record; do not force a feature's pattern into a global standard.
- When two terms overlap, document the overlap and distinction instead of arbitrarily deleting one.
- Prefer plain-language explanations when presenting a decision to the owner; the owner is not required to supply specialist vocabulary.
## 8. PCR-01 as a cross-boundary contract

PCR-01 is not a synonym for Motion Design, Progressive Disclosure or animation. It is a RetailOS application-wide presentation/runtime standard that constrains the relationship between data readiness, feature state and rendered content.

Its position in the knowledge graph:
- **part-of / governed-by:** the RetailOS application experience and runtime contract.
- **constrained-by:** data truth, last-known-good cache, Feature Working State, domain correctness, platform lifecycle and performance.
- **connects:** Data Platform committed-data/version signals → Feature-owned input selection and business computation → Feature Cache/Working State → feature-specific presentation.
- **expressed-through:** immediate usable content, progressive reveal when useful, localized content replacement, continuity-preserving transitions and business-impact warnings only when necessary.
- **does-not-mean:** a user-visible background-processing journey, mandatory animation for every data change, a central business calculation engine or permission for presentation to own data truth.

Keep these responsibilities distinct:
- **Data Platform:** discover, transfer, validate and commit source data; preserve durable recovery and last-known-good cache; emit reliable change/version signals.
- **Feature/domain:** choose the data it needs; own business rules, calculations, derived Feature Cache and employee Working State.
- **Experience Design / Presentation:** decide how the employee works with the feature and how valid changes to business content are communicated.
- **PCR-01:** constrains the continuity and reveal behavior across these boundaries. Background processing stays silent; usable content and Working State remain intact; only affected valid outputs change independently.

Use the canonical [PCR-01 standard](../ai-context/PCR_01_PROGRESSIVE_CONTENT_REVEAL.md) for normative rules. The ED workflow and feature record reference it; they must not fork or redefine it.
