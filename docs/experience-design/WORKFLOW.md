# Experience Design Workflow

Run this workflow when a request contains `Experience Design`, `ED` or `ED Logic`. Scale the depth to risk and complexity, but do not omit a stage merely because the requester did not know its name. Business analysis and experience design run in parallel.

## Operating contract

The agent is responsible for discovering and translating the experience—not waiting for the owner to specify screens, controls, transitions, animation techniques or libraries.

- Treat the business request as the problem statement, not as a complete UI specification.
- Read the ED entry point, this workflow, relevant Product Skill guidance and the repository documents that own the affected domain, platform, data, design and runtime contracts.
- Inspect current source and running behavior before proposing a replacement. Existing components are evidence and assets, not mandatory design direction.
- Make routine design and implementation decisions autonomously. Ask only for missing facts or consequential choices that cannot safely be inferred.
- Never present a proposal, generated visual, prototype or passing build as owner approval or runtime proof.

## Stage 1 — Frame the business problem and operating context

Inspect the request, current feature, source, relevant documentation, data/state contracts and available runtime evidence.

Establish:
- Business objective, operational consequence, user job and definition of success.
- Primary and secondary users, expertise, task frequency, volume, time pressure and cost of error.
- Work environment: counter, warehouse, office, on-the-move, poor connectivity, noisy/bright environment, gloves, interruptions or shared devices where relevant.
- Input/output capabilities: touch, keyboard, mouse, camera, scanner, audio, printing, notifications and external devices.
- Current journey, entry points, handoffs, dependencies, pain points and recovery paths.
- Data sources, authority, freshness, permissions, persistence, offline availability and synchronization behavior.
- Technical invariants, platform capability, performance budget, accessibility and localization requirements.

Inspect repository evidence before asking the owner. Distinguish verified facts, assumptions, inferred context and unknowns. Ask one focused question only if the answer materially changes business behavior, risk or product direction.

**Output:** a concise problem frame containing user/job, business outcome, current friction, constraints, non-goals and unresolved decisions.

## Stage 2 — Proactive opportunity and risk discovery

Translate the request into the complete user job, not just the requested screen. Look for opportunities the requester may not know to describe:

- Remove steps, repeated entry, context switching, redundant confirmation and avoidable navigation.
- Improve information hierarchy, scanability, density, prioritization, grouping and progressive disclosure.
- Support high-frequency actions, batch operations, keyboard shortcuts, scanning, quick edits and interruption recovery.
- Clarify status, ownership, freshness, confidence, consequences and next best action.
- Handle empty, first-use, loading, partial, stale, offline, permission-denied, conflict, validation, success, failure and retry states.
- Preserve context when opening details, switching tasks, navigating back, refreshing or resuming after interruption.
- Identify accessibility, language, responsive, device capability, privacy and performance risks.
- Detect adjacent opportunities and classify them as required, recommended within scope, optional follow-up or out of scope.

Do not invent business rules, fabricate data or silently expand scope. Explain material opportunity in terms of operational value and trade-off.

**Output:** prioritized requirements, experience opportunities, edge cases and risk list.

## PCR-01 cross-boundary analysis — required for every data-bearing feature

Before finalizing the experience model, explicitly trace the relationship among Data Platform, Feature logic/cache and presentation under PCR-01 v1.1. Read the canonical [PCR-01 standard](../ai-context/PCR_01_PROGRESSIVE_CONTENT_REVEAL.md) and the [RetailOS Data Platform contract](../retailos-data/README.md), then inspect the relevant source/runtime contracts.

Answer these questions:
- What is immediately available from last-known-good cache at feature entry?
- Which data may refresh or be computed in the background, and what reliable commit/version signal announces a valid change?
- Which datasets/fields does this feature choose to consume, and which calculations/derived cache does the feature itself own?
- What active user Working State must remain untouched?
- Which exact UI regions depend on changed outputs? Can they update independently without full-screen refresh?
- Does this Feature process and persist its derived cache while its route is not mounted, for as long as the authenticated app runtime is active?
- What stable input/version identity is persisted with the Feature Cache? How does startup/re-entry skip already processed inputs and process only changed dependencies?
- If the Feature is open during a commit, how are values, text, counts, controls, validation, selections and alerts reconciled without losing Working State or silently changing employee intent?
- Are business alerts tied to concrete impact, affected entity and relevant task/device context, with stable deduplication across retries and startup reconciliation?
- Does the user need to know anything? If so, is it a concrete business consequence or merely internal data-processing status?
- How are first-use/no-cache, stale-but-usable, partial output, failed refresh, retry/resume and unavailable-for-operation cases represented truthfully?
- How will continuity be maintained without delaying available content, blocking interaction, replaying whole-screen animations or creating technical progress UI?

The correct default is **silent background work + continuously usable last-known-good content + independently committed feature outputs + localized presentation updates**. PCR-01 does not make background processing a user journey, does not move feature calculations into Data Platform and does not require an animation whenever cache changes. A visible transition is chosen only when it improves comprehension of a real content change.

## Stage 3 — Build the feature experience model

Design the experience as one coherent system. Decide the following based on the actual task; do not apply a universal page template.

1. **Information architecture:** what information exists, what matters first, grouping, hierarchy, labels, progressive disclosure and relationships.
2. **Task/workflow model:** task sequence, branching, decision points, repeated operations, bulk actions, handoffs, interruption and recovery.
3. **Navigation model:** destinations, contextual navigation, persistent workspace regions, local drill-down, overlays, back/forward behavior, deep links and return-to-task continuity.
4. **Interaction model:** action/response pairs, controls, gestures, keyboard behavior, focus, validation, confirmation, undo, feedback, state transitions and error recovery.
5. **Visual model:** composition, hierarchy, density, typography, color semantics, imagery, iconography, surfaces, depth, contrast and visual emphasis.
6. **Motion model:** when movement helps orientation, continuity, reveal, feedback or comprehension; timing, sequencing, interruption behavior and reduced-motion alternative.
7. **Platform model:** capability availability and presentation for Desktop, Tablet and Mobile. Do not equate responsive layout with feature parity.
8. **Content model:** real Vietnamese labels, realistic values, units, dates, status vocabulary, empty/error copy and data density.

Choose the smallest set of patterns that fully supports the workflow. A feature can have a distinct composition, navigation grammar, interaction density and motion character while sharing brand identity and semantic foundations with RetailOS.

**Output:** an experience proposal that describes the end-to-end journey, hierarchy, navigation, key interactions, state model, visual direction, motion intent and platform differences.

## Stage 4 — Select the best direction

Select one recommended direction when evidence supports it. Do not generate multiple concepts as a ritual.

Show alternatives only when they represent genuinely different product decisions—for example, a persistent operational workspace versus a linear wizard—with materially different trade-offs in speed, discoverability, learning, error risk, device use or future growth.

For each consequential alternative, state:
- What changes in the user's workflow.
- Benefits and costs.
- Business, data, technical and device implications.
- Why the recommended direction is stronger.

Do not ask the owner to choose between CSS and GSAP, a drawer and a bottom sheet, or other implementation details unless the choice changes product behavior or has a material trade-off the owner must own. The agent chooses the appropriate implementation after defining the experience need.

## Stage 5 — Make the experience inspectable

Use the smallest artifact that lets the owner evaluate the actual decision.

- **Annotated layout / static mockup:** composition, hierarchy, density, visual direction.
- **Interaction map / state flow:** branching, navigation, overlays, error/recovery and complex behavior.
- **Clickable prototype:** interaction sequence, contextual navigation and task completion.
- **Running source prototype:** real data, responsive behavior, motion, component lifecycle, platform capability or technical feasibility.
- **Before/after comparison:** when replacing an existing experience and the change in task flow needs to be judged.

Use realistic content, realistic data density and representative states. Include important non-happy paths. A beautiful hero screen with placeholder data is not sufficient evidence for an operational workflow.

The visual artifact should answer a specific question. Do not create visuals merely to decorate a proposal. If the direction is already settled and the change is narrow, explain why a new artifact is unnecessary.

**Output:** visual/prototype evidence linked to the proposed experience, with its status clearly marked as exploratory, proposed or approved.

## Stage 6 — Review and convert owner feedback

Present a focused review:
- Recommended experience and the problem it solves.
- What the user does from entry to completion.
- Key interaction, navigation and state behavior.
- Visual/prototype evidence and representative edge states.
- Important trade-offs, risks and unresolved owner decisions.

The owner should be able to react in ordinary language, without learning design terminology. Translate feedback such as “too many steps”, “feels cramped”, “I lose where I was”, “make scanning continuous” or “this needs more focus” into concrete changes to workflow, hierarchy, interaction, layout or motion.

After feedback:
1. Identify the underlying concern rather than applying a superficial visual tweak.
2. Update the affected experience decisions and prototype.
3. Recheck dependencies and downstream states.
4. Summarize what changed and what remains undecided.
5. Request approval only for consequential choices and record its scope.

Do not interpret silence as approval. Approval of one screen does not authorize the same composition for unrelated features.

## Stage 7 — Prove feasibility against RetailOS

Before implementation, map the proposal to the actual system:

- React component ownership, routes/Journey, shell and state lifecycle.
- Domain services, data contracts, source of truth, permissions and validation.
- Persistence, snapshots, local cache, offline operation, synchronization and conflict handling.
- Existing DS/PS, tokens, component governance, PCR-01 and transition ownership; trace data readiness → committed change signal → feature-owned computation/cache → affected presentation.
- Browser APIs, platform capability, camera/scanner/keyboard/touch and OS lifecycle where relevant.
- Accessibility: semantic structure, keyboard, focus order, screen reader, contrast, target size and reduced motion.
- Performance: bundle impact, CPU/GPU, memory, layout/paint cost, animation frame stability and lower-end device fallback.
- PWA install/update/release contracts, security, privacy, licensing and maintenance.
- Migration, existing consumers, rollback and regression scope.

A prototype that depends on fake state, unavailable APIs or incompatible lifecycle must be revised before implementation. Do not add a dependency, service, design system, component abstraction or architecture layer without demonstrated need and required approval.

## Stage 8 — Implement the approved experience

- Implement the approved workflow in bounded, testable slices.
- Keep business rules and data truth in their authoritative domain; presentation communicates state but does not invent or own it.
- Keep feature-specific composition local unless multiple real consumers justify a governed shared pattern.
- Reuse existing foundations where semantics, behavior, accessibility and lifecycle match—not merely because they look similar.
- Select CSS, native browser APIs, Motion/GSAP, Canvas/WebGL or another technique based on the required behavior and measured constraints. Do not default blindly to one technology.
- Ensure motion is interruptible, does not delay critical feedback, does not trigger duplicate business actions and converges to source truth.
- Remove obsolete paths when a replacement is approved and validated; do not stack permanent patch layers or leave competing implementations.

## Stage 9 — Verify the real experience

Verify both business correctness and experience quality on the running implementation.

Test:
- Primary and secondary journeys, frequent actions, bulk flows and task completion.
- Navigation, context preservation, back/forward, overlays, focus and keyboard/touch behavior.
- All relevant business/data states: first-use/no-cache, last-known-good/stale, partial, offline, permission, conflict, valid commit, failed refresh, retry/resume and business-unavailable cases.
- PCR-01 conformance: no technical background sync/progress UI, no blocked interaction, no lost Working State, no full-screen reset, independent output replacement and localized continuity for affected content.
- Responsive layout and platform capability—not just one desktop viewport.
- Motion, interruption, reduced motion and fallback behavior.
- Accessibility, localization, visual hierarchy, content density and discoverability.
- Performance on target and lower-end devices; distinguish measured results from assumptions.
- Existing feature regressions, domain contracts, offline/PWA and release behavior.

Use tests, browser automation, screenshots and physical devices as appropriate. Report source inspection, test results, CI, browser verification and device acceptance separately. Do not claim evidence that was not collected.

## Stage 10 — Close the feature record

Create or update one record under `docs/experience-design/features/<feature-id>/` using the feature template. Record:
- Business frame and verified user/context facts.
- Chosen experience, rationale and feature-specific decisions.
- Key journeys, navigation, interactions, states and platform differences.
- Visual/prototype references and owner feedback/approval scope.
- Source/domain contracts and feasibility decisions.
- Implemented scope, tests and runtime evidence.
- Known limitations, unverified cases, rollback and follow-up opportunities.

Update canonical domain, decision, status or handoff documents only when their owned information changes. Do not create duplicate authorities or one document per screen.