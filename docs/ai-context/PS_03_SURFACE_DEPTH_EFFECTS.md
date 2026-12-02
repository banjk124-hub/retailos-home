# PS-03 — Surface, Depth & Effects System

**Status:** Source-grounded presentation contract proposed; documentation-only. No visual direction, new material technology or source migration is approved by this record.
**Date:** 2026-12-02
**Repository:** `banjk124-hub/retailos-home`
**Source baseline:** `main` at `fd683358ee16b85851dfeb0f1a4015308750b0a1` (PR #268 merge).
**Integrated foundations:** PS-01 Whole-App Presentation Audit; PS-02 Presentation Grammar & Geometry.
**Scope:** semantic surface hierarchy, depth cues, elevation, opacity/translucency, overlays, gradients, decorative effects, inverse/optical surfaces, compositing, performance and accessibility guardrails.
**Change boundary:** Documentation/technical design contract only. No application source, CSS, token values, component APIs, tests, dependencies, runtime behavior, business logic or deployment configuration changed.

## 1. Purpose and decision boundary

PS-03 defines how RetailOS surfaces relate visually and how depth/effects communicate hierarchy, containment, interaction and context.

It is not a mandate to make every page glass-like, card-based, elevated or visually uniform. A data table, camera viewfinder, Login form, Home discovery page, Settings dialog and operational capture workflow have different material needs. They should share semantic rules while retaining the freedom to use distinct compositions.

PS-03 builds on:
- PS-01's source-grounded ownership and architecture map.
- PS-02's page archetypes, geometry, density and responsive constraints.
- DS-01/02/03 typography and semantic color foundations.
- The existing Surface, Motion, overlay, Shell and feature-owned presentation contracts.

**Proposal is not implementation approval.** The rules below establish a coherent default and identify review criteria. They do not select a final art direction for Home, Login, Scanner or any other page.

## 2. Source baseline — existing surface/effect capabilities

### 2.1 Shared Surface primitive

At the recorded baseline, `src/shared/components/surface/Surface.tsx` exposes six variants:
- `panel`
- `control`
- `raised`
- `floating`
- `inverse`
- `brand`

The component is deliberately opaque and role-based. It forwards the underlying element/props and does not own page layout or material effects.

The current stylesheet assigns:
- A shared border, inherited radius, panel background, primary text and default elevation.
- Panel/control backgrounds from semantic surface roles.
- Raised/floating variants with elevation-2/elevation-3.
- Inverse and brand variants with corresponding semantic foreground/background pairs.
- Hover, active, focus-within, error and disabled treatments.
- Reduced-motion handling for transitions.

**Assessment:** the primitive supplies semantic starting points, but it does not define a complete nested-surface grammar or guarantee that every consumer uses variants consistently.

### 2.2 Existing depth and elevation tokens

`src/styles/theme.css` already defines:
- `--elevation-0`: none
- `--elevation-1`: subtle 1px/3px shadow
- `--elevation-2`: medium 8px/24px shadow
- `--elevation-3`: stronger 16px/40px shadow
- `--elevation-4`: large 24px/64px shadow
- `--elevation-brand`: brand-specific shadow

It also defines Light and Dark semantic surface pairs and a semantic overlay backdrop token. These are existing implementation facts, not proof that every rendered composition has been visually or contrast-validated.

### 2.3 Existing contextual treatments

Source inspection confirms different effect families already exist:
- `LiquidDock.css`: translucent/gradient selected indicator, inset highlights, layered shadows and an elevated brand quick-action control.
- `native-experience.css`: ambient radial gradients, decorative halo/orbit, gradient action surfaces and shadow treatments.
- `settings-dialog.css`: opaque raised dialog with overlay backdrop and elevation-4.
- `motion.css`: spatial movement, opacity, sheet/backdrop entrance/exit and interaction feedback.
- `performance.css`: removes selected ambient effects/animations and simplifies the floating dock on constrained/coarse-pointer contexts.
- `surface.css`: semantic opaque surfaces with border/elevation and state transitions.

This means RetailOS already has both restrained semantic surfaces and more expressive feature-owned treatments. PS-03 must organize them, not erase the creative range or create a second material framework.

### 2.4 Evidence limits

This phase reviewed source and existing design/architecture records. It did not execute:
- Full browser CSSOM/computed-style capture for every surface consumer.
- An exhaustive foreground/background/alpha compositing contrast matrix.
- Screenshot comparison across all routes, themes and viewport classes.
- GPU compositing, paint, memory or frame-time profiling.
- Physical iOS Safari, Android Chrome, tablet, desktop or low-end-device acceptance.

A declared shadow or color token is not evidence of its final appearance after cascade, opacity, stacking contexts, gradients and underlying content are composed.

## 3. Surface hierarchy

### 3.1 Semantic layers

Use these roles as a conceptual hierarchy, not as a requirement that every screen contain every layer.

| Layer | Meaning | Typical examples | Default treatment |
|---|---|---|---|
| Canvas | The continuous environment of a Page or workspace | App background, full-page work area | Flat/quiet; ambient treatment only when it supports orientation |
| Panel | A meaningful content region within the canvas | Form group, summary region, settings section | Opaque semantic panel; border or spacing may be enough |
| Control | An input or directly manipulated control surface | Search field, input, segmented control | Opaque, high legibility, clear focus and state |
| Raised | A region that needs separation from adjacent content | Selected card, anchored context panel | Tonal/border separation plus restrained elevation |
| Floating | A transient or independently layered surface above the workspace | Popover, floating action group, compact menu | Clear separation, bounded shadow and explicit stacking ownership |
| Overlay | A surface that interrupts or temporarily covers the current context | Dialog, sheet, confirmation | Independent backdrop + opaque/high-contrast content surface |
| Inverse / optical | A deliberate context switch for optical or high-contrast content | Scanner controls over camera preview, dark Spotlight region | Pair-aware inverse tokens and validated foreground contrast |
| Brand | An action or identity emphasis, not a generic container | Primary action, selected brand marker | Brand role used selectively; elevation is optional and contextual |

Not every hierarchy step must be represented by a different color or shadow. Whitespace, alignment, typography, borders and grouping can communicate containment more cleanly than additional cards.

### 3.2 Surface role is not DOM depth or z-index

- A visually raised panel does not automatically belong in a higher global stacking layer.
- A floating menu must follow the existing overlay/navigation ownership and stacking contracts.
- Do not derive z-index from elevation token numbers.
- Portals, fixed elements and transformed ancestors can create stacking contexts; inspect actual runtime placement before changing layer order.
- Keep z-index ownership with Shell/navigation/overlay infrastructure and the owning feature, not with a generic Surface variant.

### 3.3 Nested-surface rules

1. Prefer one clear container surface around a meaningful region.
2. A control inside a panel may use its own control surface, but should not acquire an extra card-like shadow.
3. Avoid repeated panel → raised card → floating card nesting unless each level has a distinct task or interaction role.
4. Separate sibling groups with spacing, typography or a divider before adding another background.
5. A selected/active state should be recognizable without stacking multiple shadows and tinted fills.
6. A panel inside a dialog should usually be flatter than the dialog itself.
7. Do not wrap every repeated operational row in a card; preserve continuous scanning and data alignment.

## 4. Elevation and depth cues

### 4.1 Proposed role mapping using existing tokens

| Role | Candidate elevation | Use |
|---|---|---|
| Canvas / flat content | elevation-0 | Default workspace and continuous data surfaces |
| Panel / control | elevation-0 or elevation-1 | Prefer border/tonal contrast; use subtle shadow only if separation needs it |
| Raised | elevation-2 | Distinct selected/contained region |
| Floating | elevation-3 | Popover, anchored menu or floating control group |
| Modal/dialog | elevation-4 | Interruptive surface above a backdrop |
| Brand action | elevation-brand or none | Only when the action benefits from visual lift |

This is a proposed mapping, not a mandate to change existing token values. A page may use a flat panel and a strong modal without requiring every intermediate elevation.

### 4.2 Depth is multi-channel

Depth can be communicated through:
- Relative luminance and semantic surface tone.
- Border contrast and edge definition.
- Shadow softness, spread and direction.
- Spatial separation and overlap.
- Scale/position changes during a transient transition.
- Occlusion and backdrop dimming.

Choose the smallest combination that communicates the relationship. Do not use shadow as the only separator, especially in Dark mode or for dense operational content.

### 4.3 Shadow discipline

- Shadows should describe separation from a nearby plane, not decorate every component.
- Keep control shadows minimal or absent.
- Use broad ambient shadows sparingly; they can muddy dense layouts and increase compositing cost.
- Avoid simultaneous heavy outer shadow, inset highlight, bright border and gradient on ordinary cards.
- Do not animate large blur radius, spread or multiple shadow layers during high-frequency interactions.
- Preserve a visible focus indicator; elevation is not a substitute for focus.
- Validate shadow color/alpha against the actual Light, Dark, inverse and tinted background, not against white alone.

## 5. Opacity, translucency and compositing

### 5.1 Default material policy

- Opaque semantic surfaces are the default for forms, tables, operational rows, dialogs and important text.
- Translucency is an intentional contextual effect, not a default component property.
- Reserve translucent treatment for short-lived navigation indicators, selected floating controls or a clearly defined ambient layer where the background is nonessential.
- Keep primary text, numeric data, barcode/product identity, validation and action labels on stable opaque or sufficiently controlled backgrounds.
- Never depend on blur/translucency to make text readable.

### 5.2 Alpha compositing is pair-dependent

For every translucent surface, validate the final composite over:
- The actual page canvas and any decorative gradient.
- Light and Dark semantic themes where supported.
- Scrolled content and high-contrast imagery behind the surface.
- Disabled, hover, active, focus and selected states.
- Browser/device combinations where the effect may be unsupported or rendered differently.

The visible result depends on foreground alpha, background color/image, intermediate layers and blend behavior. Testing the translucent foreground against a nominal token alone is insufficient.

### 5.3 Limits and fallback

- Avoid stacking multiple translucent layers; the result becomes unpredictable and can reduce contrast.
- A translucent surface must have a stable opaque fallback if its effect is unsupported, expensive or disabled.
- Do not introduce a global backdrop-filter/Glass material API or revive retired Glass tokens as part of PS-03.
- Any future proposal for a different compositing technology requires a separate measured prototype, browser support review, accessibility evidence and owner decision. This boundary does not prohibit creative exploration of other visual techniques that respect the existing architecture.

## 6. Gradients, ambient backgrounds and decorative effects

### 6.1 Separate functional from decorative color

Functional colors communicate brand, status, data meaning, selection, focus or validation and must use the appropriate semantic role.

Decorative color may include:
- Brand atmosphere and ambient glows.
- Hero/Spotlight gradients.
- Non-informational highlights and illustration.
- Selected navigation indicator treatments.

Decorative color must never impersonate success/warning/error, conceal data meaning or carry information that is unavailable without the effect.

### 6.2 Gradient rules

- Use gradients to establish a meaningful focal region, brand atmosphere or intentional action emphasis.
- Avoid gradients on every card, field, button and panel; too many competing gradients flatten hierarchy.
- Keep text contrast stable across the full gradient area, including its least favorable point.
- Avoid using a decorative gradient as a substitute for a semantic surface token.
- Preserve a solid-color fallback for critical content and actions.
- Gradients on dense data tables, forms and scanner overlays require a specific visual reason and direct contrast validation.

### 6.3 Ambient effects

- Ambient backgrounds are subordinate to content and must not create false depth behind every region.
- Keep nonessential orbits, halos, glows and animated decoration outside the critical interaction path.
- Disable or simplify decorative effects for reduced-motion and power-conserve modes, and on constrained devices when profiling demonstrates a benefit.
- Do not make layout geometry depend on a decorative asset, animation or pseudo-element.
- Prefer a small number of coordinated focal effects over many independent animations.

## 7. Overlay and transient-surface contract

Overlay behavior remains governed by existing overlay/scroll-lock and Journey contracts. PS-03 defines only the visual relationship:

- Backdrop and foreground surface are separate visual layers.
- Backdrop communicates interruption/occlusion; it must not carry dialog content.
- Dialog/sheet content uses a stable, high-contrast surface.
- The foreground surface has clear boundary, readable content and bounded elevation.
- Avoid excessive backdrop darkness that destroys context when the overlay is non-blocking.
- A blocking confirmation may use stronger occlusion than a non-blocking popover.
- Popovers, menus, sheets and dialogs must remain visually distinguishable by interruption level and task continuity; do not normalize them into one modal treatment.
- Keep focus, scroll locking, escape/back behavior, safe area and lifecycle ownership in their existing contracts.
- Never add a second global overlay manager or duplicate body-scroll-lock service as a styling shortcut.

## 8. Inverse and optical surfaces

Scanner is a distinct optical workspace:
- The camera preview remains the primary visual field.
- Reticle, decode feedback and essential controls must remain legible over variable camera imagery.
- Use controlled opaque/inverse scrims behind controls where necessary; do not assume a fixed camera background.
- Avoid broad shadows, decorative gradients or translucent panels that reduce viewfinder clarity.
- Do not clip, transform, blur or change the geometry of the camera preview as a side effect of generic surface styling.
- Camera lease/session, scanner lifecycle, focus recovery and decode behavior remain protected.

Dark Spotlight or other inverse feature regions may use a deliberately different tonal context, but text/status/data roles must be validated as a complete pair. Do not infer that an inverse surface is automatically suitable for a camera overlay.

## 9. Interaction states and visual continuity

Surface state must remain understandable without relying on a single effect:
- Default: clear boundary and stable fill.
- Hover: modest border/tone change; avoid large lift that shifts nearby content.
- Active/pressed: immediate local feedback; avoid excessive scale on dense controls.
- Focus-visible/focus-within: retain the canonical focus ring with adequate offset and contrast.
- Selected: distinct from hover and from operational success.
- Disabled: visibly unavailable while retaining readable labels and state explanation.
- Error: use semantic danger border/text/surface roles; avoid hard-coded shadow-only signaling.
- Loading/busy: preserve the underlying surface and communicate progress without implying a different elevation layer.

Source review identified a few candidate consistency checks in the current Surface stylesheet: the default surface applies elevation-1 even for a plain panel; interactive hover promotes all interactive variants to elevation-2; focus-within replaces the current shadow stack; error uses a literal alpha shadow; disabled opacity applies to the entire surface subtree. These are **review candidates**, not confirmed defects. Validate actual consumers and computed styles before changing them.

## 10. Performance, rendering and accessibility guardrails

- Prefer opacity and transform for short-lived transitions; avoid animating expensive large-area blur, filter, shadow or gradient properties without measurement.
- Do not apply `will-change` globally or persistently. Scope it to a measured, active transition and remove it when complete.
- Large fixed ambient layers and multiple pseudo-elements should be evaluated on low/mid-tier devices.
- Avoid unnecessary full-screen repaint regions, oversized shadows and nested opacity layers.
- Respect `prefers-reduced-motion`, the app's motion preference and power-conserve policy. Nonessential ambient animation should stop; state changes and focus feedback must remain clear.
- Preserve text contrast, focus visibility, keyboard navigation, semantic DOM and touch targets from PS-02.
- Effects must not obscure content, focus targets, validation messages, scanner reticles or the final row/action in scrollable workspaces.
- Validate both static rendering and interaction transitions; a screenshot alone cannot establish performance or state behavior.

## 11. Page/workflow application matrix

| Context | Surface/depth approach | Avoid |
|---|---|---|
| Login / identity | One focused form surface; quiet canvas; primary action carries emphasis | Multiple nested cards, heavy ambient motion behind credential fields |
| Home / discovery | Distinguish canvas, featured region, module groups and transient notifications; choose one or two focal depth levels | Every category card receiving equal heavy shadow/gradient; dock competing with hero |
| Settings | Opaque configuration surface; clear group boundaries; dialog elevation reserved for the dialog | Floating cards nested repeatedly inside modal panels |
| Scanner | Optical/inverse context, controlled scrims and stable controls | Blur/translucency that obscures camera content or reticle |
| Stocktake | Mostly flat operational rows; selected/error/focus states explicit | Card-per-row decoration or animated elevation on every scan |
| Stocktake Import | Opaque workspace/table surfaces; preview and recovery regions separated by hierarchy | Translucent data grid, shadow-heavy table cells, clipped error/excluded-row details |
| Inventory / Price & Cost | Flat data canvas, restrained header/filter panels, clear selected/exception states | Dashboard-style elevation applied to every metric/table cell |
| Popover / sheet / dialog | Distinct interruption levels; separate backdrop and foreground surface | One generic modal material for every transient interaction |
| Mobile dock | Translucency may remain a distinctive navigation treatment if contrast, fallback and performance pass | Depending on blur, stacking multiple translucent layers, overlapping scroll-end content |

This matrix is contextual guidance, not a prescribed screen design.

## 12. Validation plan and acceptance criteria

### 12.1 Static/source review
- Map each Surface variant to its actual consumers and intended semantic role.
- Trace shadow/elevation tokens and literal shadow declarations in shared and high-impact feature styles.
- Identify all translucent surfaces and the real backgrounds behind them.
- Separate functional gradients/status colors from decorative effects.
- Confirm overlay/backdrop ownership and z-index/portal behavior.
- Verify that no retired Glass API/token or global material framework is reintroduced.

### 12.2 Browser/compositing QA
- Capture computed styles for canvas, panel, raised, floating, inverse, brand, dialog, popover and dock surfaces.
- Test Light and Dark token sets without enabling the Dark runtime implicitly.
- Test opaque fallback and alpha compositing on actual underlying backgrounds.
- Check contrast at gradient extremes and translucent overlap points.
- Inspect focus, selected, disabled, error, hover and active states.
- Capture representative screenshots at PS-02 width bands and short-height/keyboard-open contexts.
- Confirm stacking order, clipping, scroll behavior and safe-area reachability.

### 12.3 Performance/device QA
- Compare paint/composite behavior with decorative effects enabled and simplified.
- Measure representative low/mid-tier device frame pacing for navigation, overlay and high-frequency operational interaction.
- Verify reduced-motion and power-conserve behavior.
- Test physical iOS Safari/PWA and Android Chrome where the affected surface is used.
- Scanner acceptance must include real camera imagery, reticle visibility and decode-feedback clarity.

### 12.4 Acceptance gate
PS-03 can be considered technically ready for concept/prototype work when:
1. Surface roles and nested-surface rules are documented and traceable to current primitives.
2. Existing elevation and effect usage is mapped without a blanket token rewrite.
3. Translucent/gradient compositions have an explicit contrast/fallback test plan.
4. Overlay, optical and operational exceptions are documented.
5. Performance/reduced-motion guardrails are explicit.
6. Proposed rules remain compatible with PS-01 ownership and PS-02 geometry.
7. No unverified browser/device/performance result is represented as passed.

No browser/device/compositing/performance test was executed as part of this documentation-only phase.

## 13. Implementation boundaries and next phase

**PS-03 outcome:** a proposed semantic model for canvas/panel/control/raised/floating/overlay/inverse/brand surfaces, depth/elevation, alpha compositing, decorative effects and performance guardrails.

**Not authorized:** new Surface variants, a new material/Glass framework, global blur/backdrop-filter, global elevation or shadow replacement, new token namespace, universal page/card component, global CSS rewrite, scanner/camera geometry changes, overlay lifecycle changes, or activation of the Dark runtime.

**Next proposed phase: PS-04 — Navigation, Dock & Persistent Actions.** Audit navigation roles and shell-owned persistent/contextual actions across Desktop/Mobile/Tablet, using the PS-01 ownership map and PS-02 geometry. Preserve Journey lifecycle, module registry and platform capability contracts. Keep page-level creative exploration and source migration as separate review/approval gates.

Substantial visual direction and source migration remain separate owner-review gates.
