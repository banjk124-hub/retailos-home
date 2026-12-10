# Experience Design Terminology Map

**Authority:** This file maps relationships between design concepts. The canonical project vocabulary remains [TERMINOLOGY_GLOSSARY.md](../ai-context/TERMINOLOGY_GLOSSARY.md); update that glossary rather than creating a competing dictionary.

## Do not force one flat hierarchy

Experience design is an interconnected body of disciplines and concerns. A term may belong to one category and participate in several relationships. Classify terms by role, then map how they relate.

| Type | What it represents | Examples |
|---|---|---|
| Domain / discipline | A broad area of practice | Product Design, UX Design, Interaction Design, Visual Design, Motion Design |
| Concern | A quality or problem area crossing disciplines | Usability, accessibility, performance, discoverability, continuity |
| Principle | A decision rule or desired quality | Feedback, consistency, affordance, progressive disclosure |
| Concept | An abstract idea or mechanism | State, hierarchy, context, transition, spatial continuity |
| Method | A way to investigate or decide | User journey mapping, task analysis, usability testing |
| Pattern | A repeatable solution to a recurring problem | Drawer, bottom sheet, command palette, inline validation |
| Technique | A specific way to realize a behavior or effect | Stagger, parallax, morphing, spring easing |
| Technology | An implementation engine or platform capability | CSS, Web Animations API, GSAP, Motion, Canvas, WebGL |
| Quality attribute | A measurable or assessable outcome | Responsiveness, reliability, accessibility, frame stability |

## Relationship vocabulary

Use explicit relations instead of implying that every term is a child of exactly one parent:

- **is-a:** specialization (a bottom sheet is a modal presentation pattern).
- **part-of:** a discipline or experience contains a concern (motion is part of interaction feedback).
- **implements:** a technology realizes a behavior or technique (WAAPI implements keyframe animation).
- **uses:** a pattern or technique uses a mechanism/technology.
- **overlaps:** two disciplines share responsibility (interaction design and motion design both shape feedback).
- **depends-on:** a solution relies on a prerequisite (a shared-element transition depends on stable identity across views).
- **alternative-to:** different solutions address the same need (drawer vs dedicated workspace navigation).
- **constrained-by:** an experience is limited by business, platform, accessibility or performance contracts.

## Practical map

- **Product / Experience Design** frames the user, business outcome, value and end-to-end journey.
- **UX Design** organizes tasks, information, journeys and usability.
- **Information Architecture** structures content, labels, hierarchy and findability.
- **Interaction Design** defines actions, responses, state transitions, feedback and recovery.
- **Navigation Design** defines how users move between destinations, contexts and tasks.
- **Workflow Design** optimizes the sequence and orchestration of operational work.
- **Visual Design** communicates hierarchy, identity, status, density and meaning through composition, type, color, imagery, iconography and surfaces.
- **Motion Design** uses time and movement to orient, connect, reveal, acknowledge and communicate state; it does not own business state.
- **Spatial Interface Design** organizes persistent regions, layered surfaces, workspaces and contextual tools in a navigable visual space.
- **Accessibility, responsive design and performance** constrain and inform all the above; they are not final polish stages.

## Example: transition

`Transition` is a concept, not a technology or one animation style.

- Page transition: a transition between destinations or page states.
- Shared-element transition: continuity of one identifiable object across views.
- Morphing: a technique that changes an object's shape or representation.
- Stagger: a timing technique that offsets a group of elements.
- CSS / WAAPI / Motion / GSAP: possible implementation technologies; select based on complexity, lifecycle, control, bundle and runtime cost.

The correct implementation is selected after the experience requirement is understood. Never require the requester to name the technique or engine.

## Selection rule

Start from the user task and required behavior, not from a fashionable pattern or library. Choose the simplest mechanism that achieves the intended experience at the required quality. Use a more capable engine only when the interaction complexity, choreography or rendering needs justify it.
