# RetailOS Experience Design (ED)

**Purpose:** Make experience design a first-class part of feature discovery, implementation and verification—not a cosmetic pass after business logic is complete.

## Activation

Treat these phrases as the same explicit trigger:
- `Experience Design`
- `ED`
- `ED Logic`

When a user describes a feature and adds any trigger, run the full workflow in [WORKFLOW.md](./WORKFLOW.md). A trigger is a workflow instruction, not a request to use a particular design tool, library or visual style.

For any new or materially changed user-facing feature, perform baseline experience analysis even without an explicit trigger. A narrow bug fix, copy correction or internal refactor does not automatically require a full redesign; preserve the approved experience unless evidence shows it must change.

## Operating rules

1. **Business and experience are parallel workstreams.** Understand the business outcome and design how the user achieves it at the same time.
2. **AI owns proactive discovery.** Inspect the current product, user context, workflow, data, source, constraints and relevant evidence. Surface opportunities, edge cases and missing decisions the requester may not know to mention.
3. **Do not require design vocabulary from the requester.** Translate business language into experience decisions and explain them plainly.
4. **Choose, do not generate options mechanically.** Recommend one best-fit direction when the evidence is clear. Show alternatives only when materially different directions have meaningful trade-offs.
5. **Make design inspectable.** Use a visual mockup or prototype when composition, behavior, navigation, responsive layout or motion cannot be evaluated reliably from prose.
6. **Feature-specific experience; coherent product identity.** Reuse shared foundations only where semantics and lifecycle match. Do not force unrelated features into one page template or interaction model.
7. **Prove feasibility and runtime quality.** Design must fit real business logic, data truth, architecture, platform capability, accessibility and device/performance constraints.
8. **Ask only at decision gates.** Resolve routine design details autonomously. Ask the owner when a consequential product choice, unresolved ambiguity or approval is genuinely required.

## Reading map

Start with this file, then load only what the task needs:

| Task need | Read |
|---|---|
| Full process and decision points | [WORKFLOW.md](./WORKFLOW.md) |
| Design vocabulary and relationships | [TERMINOLOGY-MAP.md](./TERMINOLOGY-MAP.md), then canonical [TERMINOLOGY_GLOSSARY.md](../ai-context/TERMINOLOGY_GLOSSARY.md) |
| Definition of done | [QUALITY-GATES.md](./QUALITY-GATES.md) |
| New feature artifact | [templates/FEATURE-EXPERIENCE.md](./templates/FEATURE-EXPERIENCE.md) |
| Existing visual foundations | [DS-01](../ai-context/DS_01_TYPOGRAPHY_BRAND.md), [DS-02](../ai-context/DS_02_SEMANTIC_COLOR_SYSTEM.md), relevant PS documents |
| Navigation, transitions and experience ownership | [EXPERIENCE_SYSTEM_SPEC.md](../ai-context/EXPERIENCE_SYSTEM_SPEC.md), [COMPONENT_AND_PATTERN_GOVERNANCE.md](../ai-context/COMPONENT_AND_PATTERN_GOVERNANCE.md), relevant Journey/PS contracts |
| Platform, data or runtime constraints | [PLATFORM_CAPABILITY_MATRIX.md](../ai-context/PLATFORM_CAPABILITY_MATRIX.md), [ARCHITECTURE.md](../ai-context/ARCHITECTURE.md), relevant data/domain contracts and current source |

Existing repository documents remain authoritative for their owned concerns. ED does not create a competing Design System, component library, motion engine, architecture register or terminology glossary.

## Per-feature output

For full ED work, create or update one feature-owned record under `docs/experience-design/features/<feature-id>/` using the template. Keep it concise and evidence-linked; do not create a document for every screen or every minor change. The record must distinguish verified facts, assumptions, proposals, owner decisions and runtime evidence.

## Scope and governance

- Shared identity and semantic foundations are governed by the existing Design System and product decisions.
- Composition, information architecture, interaction, navigation, motion and visual expression remain contextual to the feature and platform.
- Existing components and tokens are resources, not a mandatory design brief.
- Proposals and prototypes are not approvals. Record the owner-approved scope explicitly.
- Never claim browser, CI, accessibility, performance or physical-device acceptance without corresponding evidence.
