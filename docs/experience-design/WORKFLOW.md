# Experience Design Workflow

Run this process for explicit ED triggers. Scale effort to feature risk and complexity; do not turn a small correction into a design ceremony.

## 1. Understand the business and the user

Inspect the request, existing feature behavior, relevant source, current documentation, data/state contracts and runtime context.

Establish:
- Business outcome and operational consequence.
- Primary users, task frequency, environment, device/input and interruptions.
- Current journey, pain points, dependencies and failure/recovery paths.
- Available data, freshness, permissions, offline behavior and system states.
- Technical invariants, assumptions, non-goals and unresolved questions.

Do not ask the owner to supply information that can be discovered from the repository or reliable evidence. Ask one focused question only when a missing fact materially changes the product direction.

## 2. Discover experience opportunities

Translate the business request into the user's end-to-end job. Proactively inspect:
- Steps, friction, unnecessary decisions and avoidable navigation.
- Information hierarchy, timing, density and progressive disclosure.
- Input methods, repeated actions, shortcuts, bulk operations and error recovery.
- Empty, loading, partial, stale, offline, permission, success and failure states.
- Accessibility, localization, responsive/platform differences and low-end device limits.
- Useful improvements adjacent to the request that do not silently expand scope.

Separate required behavior from optional opportunities. Do not invent business rules or data.

## 3. Design the experience model

Choose the appropriate feature-specific model for:
- Information architecture and content hierarchy.
- Workflow and task sequence.
- Navigation and contextual entry/exit.
- Interaction patterns, control behavior and state transitions.
- Visual hierarchy, composition, density, typography, imagery, iconography and surfaces.
- Motion, transition and feedback behavior, including reduced-motion alternatives.
- Desktop, Tablet and Mobile capability/presentation differences.

Use the existing Design System, Presentation System, Journey, PCR and component-governance documents as owned foundations. Extend or bypass a shared pattern only with a reason; keep feature-specific composition local when semantics differ.

Select one recommended direction by default. Present alternatives only if there are materially different approaches with consequences the owner should decide. Explain the recommendation in terms of task outcome, not unexplained design jargon.

## 4. Make the direction visible

Create the smallest visual artifact that resolves the uncertainty:
- Static mockup for composition, hierarchy or visual direction.
- Clickable prototype for interaction and navigation.
- Source/runtime prototype when real data, responsive behavior, motion, lifecycle or feasibility is in question.

Show realistic content and representative states—not placeholder-only happy paths. A visual artifact is required when a meaningful design decision cannot be judged accurately from text. It is not automatically required for a narrowly scoped, already-settled change.

## 5. Validate feasibility before implementation

Map the proposed experience to:
- Actual React/component ownership, routing/Journey and state lifecycle.
- Real source data, domain services, persistence, permissions and error semantics.
- Existing APIs, offline/snapshot/cache and synchronization contracts.
- Platform capability and browser support.
- Accessibility, keyboard/touch, focus, screen reader and reduced motion.
- Bundle size, CPU/memory, animation cost and low-end device fallback.
- Existing shared foundations, consumers, migration and rollback needs.

Do not introduce a dependency, service, parallel design system or architecture layer without a demonstrated need and required approval. A prototype that cannot be reconciled with real contracts must be revised before implementation.

## 6. Review and decision

Present:
- Recommended experience and why it fits the task.
- The visual/prototype evidence.
- Important interaction/state behavior.
- Business, technical and device trade-offs.
- Any consequential owner decision still required.

Do not ask the owner to approve every button, spacing value or routine implementation detail. Obtain explicit approval for substantial creative direction, changes to protected contracts, scope expansion or choices with meaningful product consequences. Record the approved scope. Silence is not approval.

## 7. Implement and verify

Implement the approved experience in bounded slices. Keep business rules and data truth authoritative; presentation must not fabricate state or own business logic.

Verify the actual rendered result and key journeys with real or representative data. Test relevant viewport/platform variants, keyboard/touch, loading/empty/error/offline states, navigation, transitions, reduced motion and performance. Use browser automation/screenshots where useful. Distinguish source review, automated tests, browser verification and physical-device acceptance.

## 8. Close the feature record

Update the feature experience record with:
- Final experience decisions and approval scope.
- What was implemented and what remains intentionally out of scope.
- Tests, screenshots/prototype links and runtime evidence.
- Known limitations and unverified device/browser cases.
- Follow-up opportunities, if any.

Update existing canonical domain/status/handoff documents only when their owned information changes. Do not create duplicate project status records.
