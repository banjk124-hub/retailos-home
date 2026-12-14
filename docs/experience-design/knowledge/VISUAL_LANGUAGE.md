# RetailOS Visual Language & Whole-Product Coherence

**Status:** Working design-governance extension  
**Relationship:** Complements existing DS, PS and ED authorities; it does not replace their specifications or silently reopen accepted owner decisions.

## 1. The problem this document addresses

RetailOS contains operationally different capabilities. A stocktake workspace, product explorer, dashboard, import editor, scanner and a future campaign-design tool should not be forced into one layout or one component style. At the same time, they must feel like parts of one product rather than unrelated applications.

The target is **coherence without uniformity**.

## 2. Two levels of visual language

### Product-level identity and quality

The product-level layer provides recognizable continuity:
- Brand identity and semantic meaning.
- Typographic roles and readable Vietnamese/numeric content.
- Color semantics and disciplined accent use.
- Spacing/rhythm principles and alignment quality.
- Consistent standards for hierarchy, contrast, legibility and accessibility.
- Clear action semantics and truthful feedback.
- Craft quality: deliberate transitions, stable geometry, polished states and coherent finish.
- Shared platform expectations where a common behavior is genuinely useful.

These are principles and semantic contracts, not a fixed collection of components that every feature must use.

### Feature-level expression

A feature may independently define:
- Page composition, navigation presentation and information density.
- Its own layout grammar, grouping, panels, cards, tables or non-card surfaces.
- Local typography emphasis and contextual visual hierarchy within brand constraints.
- Surface materials, border language, depth, translucency, gradients and backgrounds.
- Photography, illustration, texture, shader, lighting and VFX.
- Icon family, bespoke symbols or feature-local control design.
- Motion signature, choreography and engine selection.
- Interaction model, control selection and feedback style.
- A feature-local design token layer or component family where justified.

Feature-level expression is not automatically a deviation. It is an intentional product decision that should still satisfy semantic clarity, accessibility, operational quality and whole-product coherence.

## 3. What should be shared—and what should not be forced shared

| Concern | Shared expectation | Contextual freedom |
|---|---|---|
| Brand | Recognizable RetailOS identity and accepted brand decisions | Feature-specific accent, imagery and composition within the brand |
| Color | Semantic meaning remains truthful and accessible | Local palettes/material treatment where semantics remain clear |
| Typography | Readability, hierarchy and numeric clarity | Feature-specific type scale, emphasis and display roles |
| Spacing | Deliberate rhythm, consistency within a view and clear grouping | Different density, grid and spacing cadence by workflow/platform |
| Surface | Material hierarchy communicates affordance and depth | Unique cards, panels, borders, translucency, texture and backgrounds |
| Navigation | Destination identity, back/exit and focus behavior remain coherent | Different navigation patterns and page transitions for different workflows |
| Controls | Action meaning, accessibility and state feedback are clear | Different button families, iconography, gestures and local interaction controls |
| Motion | Intentional triggers, interruption, accessibility and quality | Feature-local motion signatures, engines, shaders and choreography |
| Reuse | Reuse where semantics, lifecycle and quality fit | Compose, extend, fork locally or create new mechanisms when they fit better |

A shared component is not automatically better than a feature-local component. Visual similarity alone does not prove semantic or lifecycle compatibility. Conversely, local variation should not duplicate a proven shared responsibility without a reason.

## 4. Whole-product coherence review

When reviewing a feature, assess:
1. **Identity:** does it read as RetailOS, without merely copying another page?
2. **Hierarchy:** can an employee understand the primary task and next action?
3. **Rhythm:** do spacing, density and transitions feel deliberate rather than arbitrary?
4. **Semantics:** do color, type, icons and surface communicate correct meaning?
5. **Continuity:** do entry, exit, back, overlays and feedback feel intentional?
6. **Craft:** are borders, shadows, materials, backgrounds and motion resolved at element level?
7. **Context:** does the expression suit the task, operating environment and platform?
8. **Accessibility:** can users perceive, operate and understand the experience with relevant settings and input modes?
9. **Performance:** does visual quality hold on target and lower-end devices?

The review is not a similarity score and must not punish a valid feature-specific composition.

## 5. Design language decisions

- Keep accepted DS semantic foundations and owner-approved product direction unless evidence and an explicit decision authorize a change.
- Do not assume a single CSS, component, icon, animation or rendering mechanism.
- Do not impose glass, cards, gradients, shaders, 3D or cinematic effects as a universal aesthetic.
- Do not remove a distinctive local solution merely to increase superficial reuse.
- If a local pattern proves useful elsewhere, evaluate promotion separately: semantics, consumers, API, lifecycle, accessibility, performance, ownership and migration.
- Document local visual tokens and component families close to their feature; link them to product-level principles rather than duplicating global authority.
- Research references can inspire new shared capabilities or entirely new feature-local systems. The current system is incomplete and remains open to evidence-led improvement.

## 6. Relationship to ED and PCR-01

ED owns the end-to-end experience decision: business framing, page/view architecture, composition, interaction, transitions, feedback, visual language, motion and validation.

PCR-01 remains the data/business clock boundary. It does not choose visual style or motion technique. When data changes, the feature updates only valid committed outputs while preserving Working State; ED determines how the affected content is presented without implying false readiness or blocking the user.

## 7. Review checklist for every materially new experience

- Is the business task and user context clear?
- Has ED selected the page/view and navigation model?
- Are entry, exit, reverse/back and interrupted transitions specified?
- Are controls chosen for action semantics, frequency, risk and device input?
- Are control/content states and feedback defined?
- Is the feature-level visual expression described across spacing, flow, color, typography, surface, border, background and effects?
- Is whole-product coherence explained without demanding component uniformity?
- Has PCR-01 data applicability and continuity been assessed?
- Are accessibility, responsive/platform and performance fallbacks defined?
- Are source, license and attribution constraints recorded for external inspiration?
