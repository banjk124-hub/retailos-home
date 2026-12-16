# RetailOS Design Intelligence & Experience Knowledge

**Status:** Initial operating framework  
**Owner:** Experience Design (ED), coordinated with PCR-01, Design System (DS), Presentation System (PS), Product Skill and feature owners  
**Scope:** Whole RetailOS product and every user-facing capability

## Purpose

This knowledge area extends—not replaces—the existing ED, PCR-01, DS, PS, Journey, platform and domain contracts. It gives RetailOS and its AI collaborators a disciplined way to discover external design knowledge, study working implementations, extract transferable principles, create original variants, validate them in RetailOS and preserve what was learned.

External references may inform product workflow, information architecture, Page/Tab/View/Overlay composition, navigation, transitions, interaction, feedback, typography, spacing, color, surfaces, backgrounds, shaders, VFX, iconography, motion and runtime techniques. They are evidence and creative material, not authority over RetailOS business semantics.

## Authority and boundaries

- **ED remains the complete experience-design authority.** Use [ED README](../README.md), [ED Workflow](../WORKFLOW.md) and [Experience Engine](../EXPERIENCE-ENGINE.md) as the canonical workflow and detailed specification.
- **PCR-01 remains the complete data-to-experience continuity contract.** Its data/business clock, last-known-good continuity, valid commits, Working State protection and localized updates remain intact. See [PCR-01](../../ai-context/PCR_01_PROGRESSIVE_CONTENT_REVEAL.md).
- **DS and PS retain their existing responsibilities.** Shared foundations support coherent identity and quality; they do not force identical composition, controls, visual material or motion across features.
- **Feature owners retain contextual freedom.** A feature may reuse, extend, combine, replace or create local patterns and mechanisms. Promotion into shared foundations is a separate evidence-based decision.
- **Technology Radar owns technology adoption decisions.** Researching a library or source does not authorize a dependency, license commitment, hosted service or runtime migration.
- **Domain contracts own business truth.** A visual reference must never redefine workflow, permissions, data authority, persistence or operational semantics.

## Mandatory entry rule

Every new capability, feature, workflow, page family or materially changed user-facing experience must pass through ED discovery and a PCR-01 applicability assessment at initialization—not as a styling step at the end.

The business description is the input. ED discovers and evaluates the experience implications, including the appropriate page/view model, entry/exit, transition in both directions, layout, content hierarchy, interaction controls, action semantics, feedback, error/recovery and platform differences. The requester is not expected to supply a complete UI specification.

PCR-01 is reviewed in the same intake to identify data sources, readiness, validity, commit signals, cache/Working State, offline behavior and continuity risks. If no data-bearing behavior exists, record that PCR data continuity is not applicable to that slice; do not invent data work or UI.

Use the intake and workflow in [ED Workflow](../WORKFLOW.md). For an external-reference-led task, also load the `retailos-experience-research` Skill.

## Experience engineering discipline

The canonical engineering branch map and build-time duties are defined in [ED Engineering Tree](../ED-ENGINEERING-TREE.md). Use it together with this research framework: the tree identifies the disciplines and implementation concerns to discover; this knowledge area governs how external patterns and technologies are researched, adapted, licensed and validated.

## Knowledge model

| Layer | What it preserves | Canonical location |
|---|---|---|
| Source register | External source, access, scope, provenance, license and restrictions | [SOURCE_CATALOG.md](./SOURCE_CATALOG.md) |
| Research method | How to inspect, compare, decompose and test references | [RESEARCH_PROTOCOL.md](./RESEARCH_PROTOCOL.md) |
| Pattern knowledge | Original, reusable observations and context-specific applicability | [PATTERN_LIBRARY.md](./PATTERN_LIBRARY.md) |
| Product visual language | Whole-product coherence with feature-local expression | [VISUAL_LANGUAGE.md](./VISUAL_LANGUAGE.md) |
| Provenance and adoption | Rights, attribution, decision status, adaptation and validation record | [PROVENANCE_AND_ADOPTION.md](./PROVENANCE_AND_ADOPTION.md) |
| Feature decisions | Concrete direction, prototype, approval and runtime evidence | `docs/experience-design/features/<feature-id>/` |

Do not copy entire third-party catalogs, descriptions, previews, source bundles or assets into the repository. Preserve concise original analysis, exact source links, relevant version/date and permission status.

## Functional audit capability

Design Intelligence is not limited to collecting inspiration for new screens. It must be able to audit an existing RetailOS function as a complete user-facing and technical vertical slice, uncover opportunities and weaknesses across the journey, and recommend item-level Keep, Tune, Extend, Replace, Supplement, Create local or Retire decisions. Audit coverage includes experience, visual language, interactions, transitions, implementation ownership, state/data boundaries, platform behavior, accessibility, performance and connected consumers. Replacements and retirement require impact, migration, regression and rollback evidence. See [Research Protocol](./RESEARCH_PROTOCOL.md).

## Research-to-product lifecycle

1. **Frame:** understand the business job and current RetailOS baseline.
2. **Discover:** search external references and internal precedents without assuming a preferred library.
3. **Inspect:** examine live behavior, source when lawfully available, responsive states, interaction and runtime requirements.
4. **Decompose:** extract the underlying design/engineering principle, not just the surface appearance.
5. **Reimagine:** create a RetailOS-specific solution that may combine, adapt or depart from the reference.
6. **Prototype:** choose static, interaction, running-source or device prototype according to the decision being evaluated.
7. **Evaluate:** business fit, coherence, accessibility, platform support, performance, lifecycle, licensing and maintainability.
8. **Decide:** retain as research, reject, defer, use locally, extend a shared foundation or propose adoption.
9. **Preserve:** record provenance, rationale, evidence, limitations and reconsideration triggers.

## What coherence means

RetailOS coherence is not identical screens or mandatory reuse of the same button, icon, card, surface or motion. It is a recognizable product experience across different operational contexts: intentional hierarchy, disciplined spacing and rhythm, semantic color, typographic roles, clear action/feedback relationships, credible data communication, quality of transitions and a consistent level of craft.

A feature can express those principles through a distinct composition, density, material, interaction model or visual signature. See [VISUAL_LANGUAGE.md](./VISUAL_LANGUAGE.md).

## Initial research scope

Start with 21st.dev and ThreeUI as requested, then evaluate complementary sources by responsibility: React Bits, Aceternity UI, Magic UI, Radix UI, shadcn registries, Motion for React, React Three Fiber, Apple Human Interface Guidelines and W3C accessibility standards. The source catalog records access and licensing limitations; it is not an adoption list.

## Non-goals

- Replacing or rewriting ED, PCR-01, DS or PS.
- Establishing one universal design system, component kit, CSS strategy or motion engine.
- Automatically importing external code/assets or installing dependencies.
- Treating generated concepts, previews or successful builds as owner approval or production evidence.
- Building a new AI runtime, vector database or automated scraping pipeline without a demonstrated need.

## Maintenance

Update this knowledge when a source is materially evaluated, a pattern is validated/rejected, rights/access change, or an owner decision changes the product direction. Keep current facts in their owning documents; keep this area concise and link to the evidence.
