# PS-02 — RetailOS Presentation Grammar & Geometry

**Status:** Proposed whole-app presentation grammar documented; no CSS/token/source migration included.
**Date:** 2026-12-02
**Repository:** banjk124-hub/retailos-home
**Source baseline:** main at fd683358ee16b85851dfeb0f1a4015308750b0a1 (DS-03B/03C merge); documentation builds on PS-01.
**Parent audit:** PS_01_WHOLE_APP_PRESENTATION_AUDIT.md
**Scope:** page hierarchy, containers, grid, responsive geometry, spacing rhythm, density profiles, radius/shape roles and component geometry.
**Change boundary:** Documentation/technical design contract only. No application source, CSS, tokens, component APIs, tests, dependencies, runtime behavior, business logic or deployment configuration changed.

## 1. Purpose and decision boundary

PS-02 translates PS-01's source findings into a reusable presentation grammar for RetailOS.

The grammar standardizes spatial relationships and quality constraints, not one fixed page template. It defines how content is contained, how layouts adapt, how spacing communicates hierarchy, how geometry signals component role, and how density follows the task.

A scanner, data table, login form, module browser and dashboard must not share identical geometry merely because they belong to one application. They should share a coherent spatial language while retaining task-specific composition.

Values and rules below are proposed defaults for validation. Existing source values remain implementation truth until a later approved migration. PS-02 does not silently turn proposed values into production CSS requirements.

## 2. Existing source foundation and discrepancies

### 2.1 Existing tokens in theme.css

| Existing token family | Current value | Existing role |
|---|---:|---|
| space-1 through space-6 | 4, 8, 12, 16, 20, 24px | Base spacing rhythm |
| space-7, space-8, space-10, space-12 | 28, 32, 40, 48px | Extended spacing |
| space-inline-compact/default | 8 / 12px | Inline grouping |
| space-inset-compact/default | 12 / 16px | Component inset |
| space-section | 32px | Section separation |
| radius-xs / sm | 6 / 8px | Small geometry |
| radius-md / control | 12px | Control geometry |
| radius-lg / panel | 16px | Panel geometry |
| radius-xl | 22px | Large surface |
| radius-feature | 24px | Feature geometry |
| radius-2xl | 28px | Largest current radius |
| radius-pill | 999px | Capsule |
| layout-content-max | 1440px | Global content cap |
| layout-page-gutter | clamp(16px, 2.4vw, 32px) | Page side gutter |
| layout-breakpoint-mobile | 700px | Responsive threshold |
| layout-breakpoint-tablet | 1024px | Responsive threshold |
| layout-breakpoint-wide | 1440px | Wide threshold |

The existing family is sufficient to define the first presentation grammar. PS-02 does not add a parallel spacing or geometry token system.

### 2.2 Verified implementation divergences

- Home's content wrapper currently uses a 1480px maximum while the canonical token is 1440px.
- responsive.css uses legacy thresholds around 1200px, 940px and 700px; theme.css declares 700px, 1024px and 1440px.
- mobile-tuning.css is globally imported and contains later responsive overrides.
- Home has four ordered stylesheets; effective geometry is a cascade result.
- Stocktake and Stocktake Import retain feature-owned spacing, input heights and card geometry.
- Surface variants express semantic surface roles; they do not own universal padding, radius or page layout.

These are findings, not instructions to replace every local value. A feature-specific value can be correct for its task.

### 2.3 Three distinct adaptation dimensions

1. Platform context: Desktop, Tablet or Mobile capability/presentation ownership.
2. Available layout space: actual viewport/container width and height, including split-screen, browser chrome and keyboard.
3. Workflow density: how much information and how many controls the task requires.

CSS breakpoints must not become a second platform detector. A narrower viewport does not itself grant or revoke a platform capability. The same platform context may require multiple layouts at different available widths.

## 3. Page composition hierarchy

Use this conceptual hierarchy where it helps the task:

Application Shell → Page frame → Page header/orientation → Primary task region → Supporting/contextual region → Persistent or contextual action area.

Rules:
- Shell-owned navigation and persistent platform framing remain outside Page-owned business content.
- Page frame owns available width, side gutters and vertical rhythm.
- The primary task region must be visually and spatially dominant.
- Supporting information must not compete with the primary action or data.
- Persistent actions must not obscure scrollable content or keyboard focus.
- Do not wrap every hierarchy layer in a card. Use spacing, alignment and typography before adding another border or elevation.

## 4. Page archetypes

| Archetype | Examples | Default composition | Geometry priority |
|---|---|---|---|
| Discovery/dashboard | Home, Module Library | Orientation → featured/contextual summary → browsable content → secondary information | Scannability, modular grid, balanced whitespace |
| Focused identity/form | Login, simple settings form | Narrow task column or desktop split → form → direct feedback | Readable width, keyboard-safe flow, clear action reach |
| Operational capture | Scanner, barcode/manual entry | Dominant capture/viewfinder → minimal controls → immediate result | Full usable viewport, stable optical area, reachable controls |
| Transaction workflow | Stocktake, Stocktake Import | Workflow context → step/task content → review/recovery → commit/export | Sequence clarity, state continuity, compact readable density |
| Data workspace | Inventory, Price & Cost, reports | Filters/search → context/summary → table/list/chart → row/detail action | Wide data canvas, stable columns, high information density |
| Configuration | Settings, Scanner Preferences | Grouped sections → descriptions → controls/actions | Predictable alignment, restrained width, clear grouping |
| Contextual overlay | Dialog, sheet, popover | One focused question/action or short contextual task | Content-fit size, interruption level, safe-area/focus geometry |

Archetypes are a starting point, not a rigid taxonomy. A feature may combine archetypes; choose the dominant task for each screen state.

## 5. Container and page width

### 5.1 Proposed width roles

These are starting ranges for prototype validation, not immutable pixel locks.

| Role | Proposed maximum width | Use |
|---|---:|---|
| Reading/focused form | 480–560px | Login form, narrow settings task, explanatory form |
| Compact workspace | 640–800px | Settings hub, focused review, operational panel |
| Standard content | 960–1200px | Home sections, activity lists, general feature pages |
| Wide workspace | 1280–1440px | Inventory, Price & Cost, Import preview, desktop dashboard |
| Full-bleed work surface | Available width | Camera viewfinder or genuinely edge-to-edge task |

Rules:
- A max width is a readability/scanability constraint, not a target to fill at every viewport.
- Center constrained content in the Page canvas; align title, body and primary action.
- Data workspaces may use wide content where columns need it; do not force dense tables into a reading column.
- Reserve full-bleed for tasks that benefit from edge-to-edge geometry.
- Desktop split layouts allocate width according to task priority, not equal halves by default.
- Home's 1480px cap is a candidate for reconciliation with the existing 1440px token. Verify computed width and real desktop screenshots before changing it.

### 5.2 Proposed page gutters

- Narrow mobile: 16px.
- Larger mobile/compact tablet: 20–24px where content width allows.
- Desktop: 24–32px.
- Wide desktop: keep a bounded content width; do not expand indefinitely.

Prefer the existing layout-page-gutter token as the starting authority. A feature may override it only for a documented reason such as camera framing, dense data or an intentional edge-to-edge interaction.

Safe-area insets are additive environmental constraints, not substitutes for design gutters. Fixed/sticky UI must account for both.

## 6. Grid and alignment

### 6.1 Principles

- Use CSS Grid for two-dimensional relationships and Flexbox for one-dimensional alignment/action rows.
- Prefer intrinsic sizing (minmax, min, max, clamp, auto-fit) where content can determine a stable layout.
- Change columns when content relationships change, not merely because of a device label.
- Avoid fixed card widths that create overflow or unusable slivers.
- Keep reading order and keyboard order aligned with visual order.
- Do not visually reorder content to conceal poor information hierarchy.

### 6.2 Proposed grid behavior

| Available content width | Typical behavior | Examples |
|---|---|---|
| Below 480px | One primary column; horizontal chip/filter rail only when deliberate | Login, mobile settings, scanner controls |
| 480–699px | One primary workflow column; optional two-column short metrics/category tiles when labels remain readable | Mobile Home, quick metrics |
| 700–1023px | One or two primary columns by task; dense tables use explicit row/card or horizontal-scroll behavior | Tablet compatibility, review panels |
| 1024–1439px | Two-column workspace or adaptive 3–4 card grid; retain dominant primary region | Home, settings, Import preview |
| 1440px+ | 12-column conceptual grid or equivalent fluid tracks; cap container and avoid stretching cards | Desktop dashboard/data workspace |

A 12-column framework is not required. Use simple CSS Grid when it solves the problem with less code.

### 6.3 Pattern-specific rules

**Discovery tiles**
- Equal tracks only when items have comparable importance and content length.
- Shared row height only when it improves scanability.
- Avoid tall minimum heights caused by one verbose item.

**Asymmetric workspace**
- Use a primary track plus bounded supporting track.
- Starting ratio: 2:1 or 3:2, validated with real content.
- Collapse to one column when the primary task becomes cramped.

**Data tables**
- Preserve column semantics and numeric alignment.
- Sticky headers only when scroll container and touch behavior are reliable.
- On narrow screens choose deliberately among priority columns, row detail, horizontal scroll or alternate list. Never silently drop business-critical fields.

**Action groups**
- Keep related actions adjacent and grouped.
- Give the primary action a stable placement within the workflow.
- Separate destructive actions from routine progression.

## 7. Spacing grammar

### 7.1 Retain the existing 4px rhythm

| Token | Value | Typical use |
|---|---:|---|
| space-0-5 | 2px | Optical micro-adjustment only |
| space-1 | 4px | Tight icon/label relationship |
| space-1-5 | 6px | Compact inline separation |
| space-2 | 8px | Inline/control grouping |
| space-3 | 12px | Compact inset / row gap |
| space-4 | 16px | Default inset / mobile gutter |
| space-5 | 20px | Comfortable internal separation |
| space-6 | 24px | Card grouping / mobile section separation |
| space-7 | 28px | Transitional section gap |
| space-8 | 32px | Default section separation |
| space-10 | 40px | Major region separation |
| space-12 | 48px | Large workspace separation |

Use semantic aliases where their meaning matches. Avoid repeating raw values in feature styles.

### 7.2 Spacing relationships and proposed defaults

- Inline gap: 8–12px.
- Compact control stack: 8–12px.
- Standard component gap: 12–16px.
- Compact panel inset: 12–16px.
- Comfortable panel inset: 16–24px.
- Mobile section gap: 24–32px.
- Desktop section gap: 32–40px.
- Major page-region gap: 40–48px.

Spacing hierarchy:
- Inside a control: smallest gap that preserves legibility.
- Inside a panel: inset scales with panel size and density.
- Between related controls: tighter than between unrelated groups.
- Between sections: larger than component gaps.
- Between major regions: whitespace establishes hierarchy; dividers are not mandatory.

Dense operational workflows may use smaller internal gaps, but must not shrink text, focus visibility or touch targets merely to fit more controls.

## 8. Density profiles

Density is a property of task and information model, not a global compact-mode toggle.

| Profile | Context | Spatial behavior | Guardrails |
|---|---|---|---|
| Discovery | Home, Module Library | More whitespace, larger item separation, short summaries | Avoid oversized empty cards and excessive scrolling |
| Comfortable | Login, Settings, general forms | Clear labels, generous grouping, readable line length | Keep primary action visible and keyboard-safe |
| Operational | Stocktake, Scanner Preferences, repeated entry | Compact repeated rows, stable controls, minimal decorative gaps | Preserve 44px touch targets, status and recovery |
| Data-dense | Inventory, Price & Cost, Import preview, reports | Higher information density, aligned columns, compact row rhythm | Preserve readable text, numeric alignment and overflow handling |
| Optical/immersive | Camera Scanner | Maximize useful optical area; controls at stable reachable edges | Do not obscure critical camera content or reticle |

A screen may combine profiles by region. Density must not be represented by changing font size alone. First remove redundant chrome, duplicate labels and poor information architecture. PS-02 does not introduce a persisted user density preference.

## 9. Radius and shape grammar

| Semantic role | Preferred existing token | Proposed use |
|---|---|---|
| Small icon container/compact chip | radius-xs or radius-sm | 6–8px |
| Input/button/control | radius-control or radius-md | 12px |
| Compact card | radius-md to radius-lg | 12–16px |
| Standard panel/card | radius-panel or radius-lg | 16px |
| Feature/hero surface | radius-feature or radius-xl | 22–24px |
| Large feature container | radius-2xl | 28px; use sparingly |
| Pill/capsule | radius-pill | Chips, badges and intentional capsule controls |

Rules:
- Radius communicates containment and interaction role, not decoration.
- A control inside a card does not automatically share the card's radius.
- Minimize nested rounded rectangles; avoid card-in-card-in-card.
- Segmented controls need a coherent outer silhouette and internal separators.
- Full-screen work surfaces and tables generally need less rounded framing than floating cards.
- Do not add radius tokens until a real consumer cannot be expressed with the current family.

## 10. Component geometry

### 10.1 Touch and pointer targets

- Touch-primary controls: target at least 44×44 CSS px, with adequate separation.
- Text inputs: 44–48px minimum control height as a starting range; Stocktake's existing 48px input is a useful source reference.
- Desktop pointer controls may be visually more compact, while preserving keyboard access and focus visibility.
- Icon-only actions require accessible names and a visible hit area, not just a 16px glyph.

### 10.2 Buttons, cards and panels

- Primary actions are distinct and placed near the task they commit.
- Secondary actions must not compete with the primary action.
- Destructive actions are spatially separated from routine progression and follow the workflow confirmation contract.
- Full-width mobile primary actions are appropriate for linear tasks, not mandatory everywhere.
- Fixed bottom actions reserve bottom safe-area space and enough scroll inset to prevent the last field/row being obscured.
- Use a card for a meaningful independently scannable unit, destination, summary or contained task.
- Use a flat section when content belongs to one continuous task.
- Use separators for repeated rows when full card borders fragment information.
- Surface variants express semantic surface role only; padding/layout/density remain consumer-owned.
- Interactive cards need coherent hit/focus behavior; avoid nested buttons and links.

## 11. Responsive geometry

### 11.1 Proposed design review bands

The existing token values are proposed as canonical review bands, subject to real-content validation:

| Band | Width | Intent |
|---|---:|---|
| Compact | below 700px | Single-column mobile-first composition |
| Intermediate | 700–1023px | Tablet/compact desktop reflow |
| Desktop | 1024–1439px | Multi-region workspaces |
| Wide | 1440px and above | Bounded wide content, not unlimited stretching |

Legacy 940px and 1200px thresholds may remain where a component demonstrably needs them. Do not mass-normalize breakpoints as cleanup.

### 11.2 Container-first adaptation

Prefer adapting to actual component container width when a component appears in different contexts. Container queries are a candidate technique, not a mandatory dependency or blanket migration.

Use viewport media queries for page-level reflow and platform Shell behavior. Use container queries when the same component appears in a narrow column and wide page and must respond to its own available space.

### 11.3 Height, keyboard and safe areas

- Mobile browser viewport height is dynamic; do not assume 100vh always equals visible area.
- Dynamic/small viewport units require verification against supported browsers and current PWA shell.
- Keyboard-open Login and data-entry screens must remain scrollable and keep active field/action visible.
- Avoid fixed-height panels for forms and long workflows.
- Sticky/fixed UI must not cover focus targets or anchor destinations.
- Safe-area padding and design gutters are separate values and compose additively.
- Persistent navigation reserves a real content inset; visual overlap alone is insufficient.
- Verify scroll-end reachability with the final interactive item focused, not only with a static screenshot.

### 11.4 Long and variable content

Test Vietnamese labels, long department/module names, employee names, product descriptions, large numbers and empty/error text. Use min-width:0 and deliberate wrapping/truncation for flex/grid children. Truncation must preserve access to the full value when operationally important. Never clip price, quantity, barcode, product identity or validation messages without an accessible way to inspect them.

## 12. Page archetype geometry contracts

### Login / identity
- Credential task is the dominant region.
- Constrained form width on desktop; single-column flow on mobile.
- Form reflows above keyboard and remains reachable in short landscape height.
- Hero/brand area may collapse or reduce in compact viewports.
- Do not add authentication behavior; this phase governs presentation geometry only.

### Home / discovery
- Standard content container and clear page gutters.
- Distinguish orientation, featured/contextual content, module discovery and secondary activity.
- Category grids adapt to available width and label length.
- Reserve bottom content inset for persistent dock and safe area.
- Avoid stacking multiple large cards with identical visual weight.
- Home's 1480px cap is a candidate for alignment with the 1440px token after computed-style validation.

### Settings / configuration
- Constrain settings groups; do not stretch short controls across a wide canvas.
- Use aligned rows with labels/descriptions and controls; stack when necessary.
- Separate groups with spacing rather than unnecessary nested cards.
- Preserve Overlay lifecycle and focus contracts.

### Scanner / optical workspace
- Camera preview is the primary full-bleed or near-full-bleed region.
- Controls remain at stable, reachable edges.
- Preserve viewfinder geometry, reticle, safe area, camera lease/lifecycle and decode behavior.
- Do not apply generic card gutters, rounded clipping or scroll containers to camera image without optical testing.

### Stocktake / operational capture
- Keep current zone/task identity visible.
- Input and commit controls remain reachable and unobscured by navigation/keyboard.
- Repeated rows align quantity, item identity, status and action; do not card-wrap every row by default.
- Recovery/history/summary can occupy a supporting region on wider screens.

### Stocktake Import / transaction workflow
- Separate source file/context, parse/preview, excluded/invalid rows, edits and commit/export actions.
- Desktop may use primary preview plus bounded context/recovery region; mobile should be sequential and explicit.
- Do not shrink table text or hit targets to force a desktop table into narrow screens.
- Preserve workbook formats, quantity resolution, excluded-row recovery, history and export behavior.

### Inventory / Price & Cost / reporting
- Use wide workspace geometry only where data model benefits from it.
- Keep filters/search discoverable without permanently consuming excessive vertical space.
- Align numeric columns and distinguish them from descriptive columns.
- On mobile choose an explicit compact data representation; never silently remove critical business fields.

## 13. Implementation mapping — no source migration in PS-02

| Existing foundation | PS-02 use | Migration approach |
|---|---|---|
| space tokens | 4px rhythm and semantic spacing | Reuse current tokens; map consumers before aliases |
| radius tokens | Control/card/panel/feature roles | Reuse current family; avoid token proliferation |
| layout-content-max | Standard max content width | Validate Home 1480px divergence first |
| layout-page-gutter | Default page gutter | Reuse; document optical/data exceptions |
| layout-breakpoint tokens | Page-level review bands | Keep separate from platform capability resolver |
| Surface variants | Semantic surface role | Do not expand into universal layout component |
| Feature-owned CSS | Workflow geometry/density | Migrate by archetype and measured impact |

Do not create a geometry provider, universal Page/Card component, CSS framework, new token namespace or extra global override sheet in PS-02.

## 14. Validation and acceptance matrix

| Test context | Required evidence |
|---|---|
| 320–374px mobile | No horizontal page overflow; primary action/content reachable |
| 375–430px mobile | Correct gutter, readable labels, dock/safe-area inset and stable grid |
| 431–699px mobile | No awkward card slivers; columns only when content remains legible |
| 700–1023px | Intentional one/two-column composition; no forced platform parity |
| 1024–1439px | Content max width, primary/supporting regions and data density validated |
| 1440px+ | Content bounded; no uncontrolled line length or oversized cards |
| Short landscape/keyboard open | Focused field, submit/commit action and scroll-end reachable |
| Long Vietnamese content | No destructive clipping, overlap or inaccessible truncation |
| Persistent dock/fixed action | Last row and focused target remain unobscured |
| Operational/data-dense workflow | Scan speed improves without reducing text/touch/focus usability |

Additional checks:
- Visual reading order matches DOM and keyboard order.
- Grid/flex children do not overflow due to intrinsic minimum sizing.
- Sticky/fixed controls do not cover focus or validation messages.
- Touch targets meet the proposed minimum where touch is primary.
- Reduced-motion and accessibility contracts remain unchanged.
- Camera and data workflows receive independent regression checks.
- Computed styles and screenshots verify winning declarations; source declarations alone are insufficient.

No browser/device test was executed as part of this documentation-only phase.

## 15. PS-02 outcome and next phase

**Outcome:** RetailOS now has a proposed whole-app grammar for page hierarchy, width, grid, spacing, density, radius, component geometry and responsive adaptation. It reuses DS-01/02/03 foundations rather than creating another design system.

**Not selected:** no single page template, fixed card formula, global breakpoint rewrite, new token family, user-configurable density setting or CSS migration is approved.

**Next: PS-03 — Surface, Depth & Effects.** Define canvas/panel/raised/floating/inverse relationships, material/elevation/effect roles, nested surface limits, alpha compositing and performance guardrails. PS-02 geometry is the spatial input, not permission for a universal visual style.

Substantial page-level creative direction and source migration remain separate owner-review gates.
