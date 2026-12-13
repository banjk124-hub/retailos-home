# RetailOS Experience Design (ED)

**Purpose:** Make experience design a first-class part of feature discovery, implementation and verification—not a cosmetic pass after business logic is complete.

## Activation and agent obligation

Treat these phrases as the same explicit trigger when attached to a feature request:
- `Experience Design`
- `ED`
- `ED Logic`

When triggered, the agent must execute [WORKFLOW.md](./WORKFLOW.md), not merely add visual polish or interpret the request as a styling task.

For any new or materially changed user-facing feature, perform baseline experience analysis even without an explicit trigger. A narrow bug fix, copy correction or internal refactor does not automatically require a full redesign; preserve the approved experience unless evidence shows it must change.

The requester supplies the business need. The agent is responsible for translating it into the experience proposal. Do not require the requester to name UX disciplines, navigation patterns, interaction patterns, animation techniques, libraries or implementation technologies.

## Non-negotiable operating principles

1. **Parallel design:** business logic, workflow and experience are analyzed together from the start.
2. **Proactive discovery:** inspect user context, current product, source, data, architecture, platform and constraints; surface important opportunities and risks not explicitly requested.
3. **Evidence before assumptions:** distinguish verified facts, assumptions, proposals, owner decisions and runtime evidence.
4. **One best direction by default:** do not generate multiple concepts mechanically. Present alternatives only when the product trade-off is material.
5. **Visual inspectability:** use mockups, interaction maps or prototypes when prose cannot reliably communicate or validate a meaningful decision.
6. **Feedback is actionable input:** translate ordinary-language owner feedback into changes to workflow, hierarchy, navigation, interaction, visual expression or motion; then revise the artifact and explain what changed.
7. **Feature-specific experience:** each feature may have its own composition, information density, navigation, interaction grammar and motion behavior.
8. **Coherent product identity:** preserve shared brand, semantic and accessibility foundations; reuse components only when responsibility, behavior and lifecycle truly match.
9. **Real-system feasibility:** validate against actual business rules, data, state, architecture, platform capability, offline/PWA behavior, accessibility and device performance.
10. **Explicit approval boundaries:** routine decisions are autonomous; consequential product direction, protected-contract changes and scope expansion require the appropriate owner approval.

## PCR-01 integration — mandatory cross-cutting contract

PCR-01 is not a separate visual-effects checklist and must not be treated as an isolated ED concern. It is the application-wide contract connecting feature experience/presentation with data readiness, Shared Cache updates and background computation. The canonical authority is [PCR_01_PROGRESSIVE_CONTENT_REVEAL.md](../ai-context/PCR_01_PROGRESSIVE_CONTENT_REVEAL.md); ED must apply it, not redefine or duplicate it.

**Scope clarification:** ED remains the broad Experience Design discipline and operating workflow defined by this document: business/user discovery, task and journey design, information architecture, navigation, interaction, state/feedback, content, visual composition, motion, accessibility, platform adaptation, prototyping and validation. PCR-01 is one cross-cutting continuity/presentation contract that ED must apply where relevant; it is not the definition, boundary or primary purpose of ED.

Every ED feature analysis must trace this complete chain:

1. **Data/runtime side:** identify which content is already available from the last-known-good Local/Shared/Feature Cache; what is refreshed or computed in the background; what event/version signal is emitted after a valid commit; what can fail, retry or resume.
2. **Feature/domain side:** identify which committed data the feature consumes, its own business calculations and derived Feature Cache, its Working State, and exactly which outputs become stale or change. Data Platform does not choose a feature's datasets or business calculations.
3. **Experience/presentation side:** decide what the employee can continue using, what content changes, which regions need a local update, how continuity is preserved, and whether a change has a real business consequence requiring visible feedback.
4. **PCR-01 boundary:** background Snapshot discovery/transfer/validation/commit and feature-cache preparation remain silent internal work. Do not expose technical sync/loading/progress UI, force acknowledgement, block interaction or reset unrelated content. Keep last-known-good content and active Working State. Replace each completed valid output independently; reveal or transition only the affected business content when it is actually read/rendered.
5. **Exception boundary:** show a user-facing warning only when a concrete business operation is unsafe or unavailable. Explain the operational impact and available action—not internal pipeline stages or technical errors. Diagnostics and recovery remain internal.

Do not confuse data lifecycle with application release lifecycle. PCR-01's silent data-processing rule does not authorize reusing the application update consent/progress/activation journey for Snapshot refresh.

**Ownership:** Data Platform owns reliable data delivery, validation, commit and change signals; each Feature owns data selection, business calculations, Feature Cache and Working State; ED owns the user journey and feature-specific presentation decisions; PCR-01 constrains the continuity and reveal behavior across those boundaries. No layer takes over another layer's responsibility.

## Required execution sequence

1. Understand the business problem, user job and operating context.
2. Inspect current implementation and canonical repository contracts.
3. Discover friction, missing states, adjacent opportunities and risks.
4. Design the feature-specific information, workflow, navigation, interaction, visual, motion and platform model.
5. Select the strongest direction; justify material alternatives only when needed.
6. Make the direction inspectable with an artifact appropriate to the decision.
7. Convert owner feedback into concrete revisions and record approval scope.
8. Prove feasibility against real source, data, architecture and devices.
9. Implement the approved experience without corrupting business truth or creating parallel foundations.
10. Verify business correctness, task quality, visual/accessibility quality, platform behavior and runtime performance.
11. Update one feature-owned Experience Record with decisions and evidence.

The full stages, deliverables and decision rules are defined in [WORKFLOW.md](./WORKFLOW.md). The definition of done is in [QUALITY-GATES.md](./QUALITY-GATES.md).

## Reading map

Start here, then load only the references relevant to the feature:

| Task need | Read |
|---|---|
| Full workflow, agent duties and decision points | [WORKFLOW.md](./WORKFLOW.md) |
| Vocabulary, distinctions and cross-links | [TERMINOLOGY-MAP.md](./TERMINOLOGY-MAP.md), then canonical [TERMINOLOGY_GLOSSARY.md](../ai-context/TERMINOLOGY_GLOSSARY.md) |
| Acceptance criteria and evidence labels | [QUALITY-GATES.md](./QUALITY-GATES.md) |
| Feature-specific experience record | [templates/FEATURE-EXPERIENCE.md](./templates/FEATURE-EXPERIENCE.md) |
| Brand, typography and semantic color | [DS_01](../ai-context/DS_01_TYPOGRAPHY_BRAND.md), [DS_02](../ai-context/DS_02_SEMANTIC_COLOR_SYSTEM.md), relevant DS/PS documents |
| Navigation, transitions, reveal and component reuse | [EXPERIENCE_SYSTEM_SPEC.md](../ai-context/EXPERIENCE_SYSTEM_SPEC.md), [COMPONENT_AND_PATTERN_GOVERNANCE.md](../ai-context/COMPONENT_AND_PATTERN_GOVERNANCE.md), relevant Journey/PS/PCR contracts |
| Platform, architecture and data truth | [PLATFORM_CAPABILITY_MATRIX.md](../ai-context/PLATFORM_CAPABILITY_MATRIX.md), [ARCHITECTURE.md](../ai-context/ARCHITECTURE.md), relevant domain/data contracts and current source |
| Runtime and release safety | [PWA_RUNTIME_RELEASE.md](../ai-context/PWA_RUNTIME_RELEASE.md) and the relevant operational contracts |

Existing repository documents remain authoritative for their owned concerns. ED does not create a competing Design System, component library, motion engine, architecture register or terminology glossary.

## Per-feature output

For full ED work, create or update one feature-owned record under `docs/experience-design/features/<feature-id>/` using the template. Keep it concise and evidence-linked; do not create a document for every screen or every minor change.

A complete record captures:
- Business frame, user context and current-state evidence.
- Required behavior, proactive opportunities, risks and scope boundaries.
- Recommended experience model and rationale.
- Key journey, information architecture, navigation, interactions and states.
- Feature-specific visual, content, motion and platform decisions.
- Mockup/prototype evidence, owner feedback and approval scope.
- Feasibility against source, data, architecture and device constraints.
- Implementation, tests, runtime evidence and known gaps.

## Scope and governance

- Shared identity and semantic foundations are governed by the existing Design System and product decisions.
- Composition, information architecture, interaction, navigation, motion and visual expression remain contextual to the feature and platform.
- Existing components and tokens are resources, not a mandatory design brief.
- A proposal or prototype is not approval; approval for one feature does not automatically authorize reuse elsewhere.
- Do not silently change business rules, data contracts, identity/security, persistence, offline truth, device lifecycle or release boundaries.
- Never claim browser, CI, accessibility, performance or physical-device acceptance without corresponding evidence.
