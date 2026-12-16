# Experience Design Workflow

Run this workflow when a request contains `Experience Design`, `ED` or `ED Logic`. Scale the depth to risk and complexity, but do not omit a stage merely because the requester did not know its name. Business analysis and experience design run in parallel.

## Operating contract

The agent is responsible for discovering and translating the experience—not waiting for the owner to specify screens, controls, transitions, animation techniques or libraries. ED must be constructively critical: challenge weak assumptions, surface better workflows and propose creative solutions. Existing shared components and technologies are options, not constraints or a reuse quota.

- Treat the business request as the problem statement, not as a complete UI specification.
- Read the ED entry point, this workflow, relevant Product Skill guidance and the repository documents that own the affected domain, platform, data, design and runtime contracts.
- Inspect current source and running behavior before proposing a replacement. Existing components are evidence and assets, not mandatory design direction.
- Make routine design and implementation decisions autonomously. Ask only for missing facts or consequential choices that cannot safely be inferred.
- Never present a proposal, generated visual, prototype or passing build as owner approval or runtime proof.

## ED Engineering Tree — mandatory discovery reference

Before Stage 0/1 is considered complete for a substantial feature or remediation, use [ED-ENGINEERING-TREE.md](./ED-ENGINEERING-TREE.md) to discover relevant disciplines, rendering techniques, interaction modalities and runtime concerns. Build a task-specific branch map; do not treat the tree as a rigid checklist or require the owner to name its branches. When knowledge is missing or techniques have evolved, research official sources and validate the result in the actual stack. The agent owns technology selection and must include lifecycle, accessibility, compatibility, fallback and measured cost in that decision.

## Stage 0 — Mandatory feature initialization and ED/PCR-01 intake

Run this stage whenever a new capability, feature, workflow, Page family or materially changed user-facing experience is initialized. The owner may provide only a business description; ED is responsible for discovering the experience implications. Do not wait for a separate UI request or for business logic to be implemented.

Create a concise intake record containing:
- Business objective, employee job, users, operational context, success and non-goals.
- Initial Page/Tab/View/Overlay hypothesis and entry/exit/return context.
- Landing/arrival and departure behavior; forward and reverse/back transition questions.
- Likely interaction/control families, action semantics and expected immediate/business feedback.
- Content hierarchy, information density, visual character and platform differences.
- Unknowns requiring source inspection, external research, prototype or owner decision.
- PCR-01 applicability: data sources, authority, readiness, valid commit/change signal, Feature-owned calculation/cache, Working State, offline/last-known-good continuity and user-visible business impact—or an explicit not-applicable reason for this slice.

This is an initial assessment, not a premature UI specification. Revise it as source and workflow evidence emerge. The complete ED and PCR-01 contracts remain authoritative.

A feature may begin with a local concept or a new mechanism if existing RetailOS patterns do not fit. Do not force it into current components, tokens or engines. Conversely, do not create a new shared foundation without demonstrated need. When external examples can materially improve the result, invoke the [Design Intelligence Research Protocol](./knowledge/RESEARCH_PROTOCOL.md) and `retailos-experience-research` Skill.

**Output:** an ED/PCR-01 intake frame with known facts, hypotheses, data applicability and unresolved experience decisions.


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

Before finalizing the experience model, explicitly trace the relationship among Data Platform, Feature logic/cache and presentation under PCR-01 v1.2. Read the canonical [PCR-01 standard](../ai-context/PCR_01_PROGRESSIVE_CONTENT_REVEAL.md) and the [RetailOS Data Platform contract](../retailos-data/README.md), then inspect the relevant source/runtime contracts.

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

The correct default is **silent background work + continuously usable last-known-good content + independently committed feature outputs + localized presentation updates**. PCR-01 does not make background processing a user journey or move feature calculations into Data Platform. Separately, ED starts Page/Tab/View/Overlay and interaction choreography from accepted triggers without waiting for data. Data-backed transitions occur only after valid Feature output is committed; a background cache commit alone does not require a visible update animation.

## Stage 3 — Build the feature experience model

Design the experience as one coherent system. Decide the following based on the actual task; do not apply a universal page template.

1. **Information architecture:** content inventory, priority, grouping, hierarchy, labels, progressive disclosure and relationships.
2. **Task/workflow model:** task sequence, branching, decisions, repeated operations, bulk actions, handoffs, interruption and recovery.
3. **Navigation model:** map Page/workspace, Tab/section, View/mode and Overlay/surface; define stable identity, entry trigger, exit, back/forward, nesting, state retention and return context.
4. **Interaction model:** action/response pairs, pointer/touch/keyboard/gesture affordances, focus, pressed/selected/disabled/pending/success/error states, validation, confirmation, undo and recovery.
5. **Visual model:** per-view composition, element hierarchy, geometry, density, typography, color, imagery, iconography, surfaces, depth and visual effects.
6. **Motion/choreography model:** define what moves, what stays, trigger, source/target, timeline, order, delay, duration, easing, interruption, reverse, settle and reduced-motion behavior at Page, Tab, View, Overlay and component level.
7. **Feedback model:** define state response for every important control/content element; decide when to morph an existing icon/label/control, update a local surface, use inline feedback or open an overlay. Avoid default text insertion/layout shifts.
8. **Platform model:** capability and distinct Desktop/Mobile composition, navigation, information density, input, transition geometry and interaction. Do not equate responsive layout with feature parity.
9. **Content model:** real Vietnamese labels, realistic values, units, dates, status vocabulary, empty/error copy and data density.
10. **Data-to-experience boundary:** trace source readiness → valid commit/change signal → Feature-owned calculation/cache/Working State → affected rendered content under PCR-01. Keep this data clock separate from ED's navigation and interaction timelines.
11. **Whole-product coherence and feature expression:** identify the product-level identity/quality principles that should remain recognizable, then define the feature's own visual language. Explicitly consider spacing/rhythm, flow, semantic color, typography, surfaces/materials, border/depth, backgrounds, imagery, shaders/VFX, iconography and motion. Do not equate coherence with reusing the same component or visual treatment.
12. **Reference and knowledge provenance:** when using external examples, record what was actually inspected, source/version/author, access and license status, what principle is being adapted, and what must not be copied.

Choose the strongest set of patterns for the workflow. A feature may use shared foundations, extend them, or create a feature-local composition, component family, visual language or motion engine. Seasonal is not required to use every shared mechanism. If a feature-local solution later proves reusable, propose a separate promotion decision.

**Output:** an experience proposal containing a Page/Tab/View/Overlay map, per-platform composition, key element inventory, interaction/state feedback matrix, trigger/timeline choreography and engine strategy, alongside the end-to-end workflow and PCR-01 data boundary. Use [EXPERIENCE-ENGINE.md](./EXPERIENCE-ENGINE.md) as the detailed specification.

## Stage 4 — Select the best direction

Select one recommended direction when evidence supports it. Do not generate multiple concepts as a ritual.

Show alternatives only when they represent genuinely different product decisions—for example, a persistent operational workspace versus a linear wizard—with materially different trade-offs in speed, discoverability, learning, error risk, device use or future growth.

For each consequential alternative, state:
- What changes in the user's workflow.
- Benefits and costs.
- Business, data, technical and device implications.
- Why the recommended direction is stronger.

Do not ask the owner to choose an implementation library for its own sake. The agent selects and may combine CSS, WAAPI, Motion, GSAP, SVG, Canvas, WebGL or other technologies after defining the intended experience. Escalate only when the choice materially changes product behavior, risk, platform support, cost or maintainability.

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
- Existing DS/PS, Journey, platform and overlay contracts; identify what is reusable and what should remain feature-local.
- ED trigger/timeline ownership versus PCR-01 data readiness: navigation/interaction motion must not wait for data; data-backed content must not reveal uncommitted or invalid output.
- For every selected engine, verify browser/platform support, lifecycle, cancellation, element ownership, reduced motion, bundle impact, CPU/GPU/memory and fallback.
- Browser APIs, platform capability, camera/scanner/keyboard/touch and OS lifecycle where relevant.
- Accessibility: semantic structure, keyboard, focus order, screen reader, contrast, target size and reduced motion.
- Performance: bundle impact, CPU/GPU, memory, layout/paint cost, animation frame stability and lower-end device fallback.
- PWA install/update/release contracts, security, privacy, licensing and maintenance.
- External reference provenance, source/item license, attribution, account/paid access, usage restrictions and whether the actual source was inspected or only a preview.
- Whole-product coherence versus feature-local expression; avoid both arbitrary inconsistency and forced component uniformity.
- Migration, existing consumers, rollback and regression scope.

A prototype that depends on fake state, unavailable APIs or incompatible lifecycle must be revised before implementation. Do not add a dependency or shared platform service without demonstrated need. A feature-local engine, component or visual system is allowed when it solves a real experience requirement; document its scope, owner, lifecycle and non-goals. Shared promotion remains a separate governed decision.

## Stage 8 — Implement the approved experience

- Implement the approved workflow in bounded, testable slices.
- Keep business rules and data truth in their authoritative domain; presentation communicates state but does not invent or own it.
- Keep feature-specific composition and local engines local unless real consumers justify shared promotion.
- Reuse existing foundations only where semantics, behavior, accessibility, lifecycle and platform behavior match. A similar visual shape is not enough.
- Combine CSS, WAAPI, Motion, GSAP, SVG, Canvas, WebGL or other techniques when their responsibilities are clearly bounded and the combination improves the result.
- Define a single writer/handoff for each animated element/property; avoid competing engines controlling the same property.
- Start navigation and interaction timelines from their triggers. Do not wait for Snapshot refresh or feature computation. Data-backed content remains truthful and follows PCR-01.
- Ensure motion is interruptible, does not delay action execution/critical feedback, does not trigger duplicate business actions and converges to source truth.
- Remove obsolete paths when a replacement is approved and validated; do not stack permanent patch layers or leave competing implementations.

## Stage 9 — Verify the real experience

Verify both business correctness and experience quality on the running implementation.

Test:
- Primary and secondary journeys, frequent actions, bulk flows and task completion.
- Navigation at Page, Tab, View and Overlay levels; context preservation, back/forward, focus and keyboard/touch behavior.
- Element-level choreography, trigger timing, state feedback, transition interruption, cancellation, reversal and reduced-motion paths.
- Desktop and Mobile independently: composition, navigation, input, touch/keyboard, density, geometry and performance.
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
- Chosen experience, rationale, constructive alternatives and feature-specific decisions.
- Page/Tab/View/Overlay map, navigation/back semantics and state-retention rules.
- Element inventory, interaction feedback matrix, motion timeline and engine ownership.
- Desktop/Mobile-specific composition and behavior.
- Visual/prototype references and owner feedback/approval scope.
- Source/domain contracts and feasibility decisions.
- Implemented scope, tests and runtime evidence.
- Known limitations, unverified cases, rollback and follow-up opportunities.

Update canonical domain, decision, status or handoff documents only when their owned information changes. Do not create duplicate authorities or one document per screen.