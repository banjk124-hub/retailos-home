# DS-02 — RetailOS Semantic Color System

**Status:** Source audit complete. First value-preserving status-pair migration is implemented in `theme.css` and `adaptive-appearance.css`; exact-head CI pending. No rendered palette values were intentionally changed.  
**Repository:** `banjk124-hub/retailos-home`  
**Audited baseline:** `main` at `2a77ae95aae42caed39cde2c6463fad05b23f160` (PR #265 merge, 2026-12-02)  
**Working branch:** `feat/ds-02-semantic-color-foundation`  
**Scope:** Shared semantic color roles, current palette/token ownership, status and category color separation, contrast-pair validation, and safe consumer migration.

## 1. Purpose and decision boundary

DS-02 establishes a coherent semantic color system for RetailOS. It is not a mandate to recolor every screen, select a global aesthetic, or replace every literal color in one pass.

Owner decisions governing this work:

- **PD-002:** no mandatory global visual aesthetic or palette has been selected. Exact color direction remains an explicit creative decision.
- **PD-003 / PD-006:** preserve technical invariants and change/remove existing behavior only with consumer tracing, evidence, migration and regression coverage.
- **PD-009:** RetailOS requires one shared Design System foundation, including semantic color roles across the application.
- **PD-007 / PD-008:** shared business meaning remains consistent while Desktop/Mobile may own distinct presentation composition.

Therefore DS-02 may establish token semantics and migrate existing colors without changing their rendered values. A material palette/value change is not silently authorized by the existence of a token or this audit.

## 2. Audit method and evidence limits

Reviewed the merged DS-01 baseline and relevant source/documentation paths:

- `src/styles/theme.css`, `src/styles/base.css`.
- `src/shared/brand/brand.css`, `src/shared/components/surface/surface.css`.
- `src/shared/config/backgrounds.ts`.
- `src/styles/home-engine.css`, `src/styles/home-redesign.css`.
- `src/styles/native-experience.css`, `src/styles/adaptive-appearance.css`.
- `scripts/test-design-foundation-contract.mjs`.
- `DS_00_DESIGN_SYSTEM_SOURCE_AUDIT.md`, `AUDIT_03_CSS_DESIGN_FOUNDATION.md`, `DECISIONS.md`, and the merged DS-01 report.

This is a targeted source audit, not a new exhaustive scan of every CSS declaration. Existing DS-00 color occurrence counts belong to their recorded baseline and are not represented as fresh counts after DS-01. No local build, browser CSSOM capture, screenshot review, physical-device test or runtime contrast sampling was performed in this audit.

## 3. Current semantic foundation

`src/styles/theme.css` remains the canonical token owner. It already defines these semantic groups:

| Group | Existing roles | Current observation |
|---|---|---|
| Brand | `--color-brand-primary`, `--color-brand-strong`, `--color-brand-subtle` | Aliases to legacy brand-color variables; values are not yet centrally consumed by every brand-like treatment |
| Text | `--color-text-primary`, `secondary`, `muted`, `inverse`, plus `--color-text-tertiary` | Two muted/tertiary paths currently resolve to different colors |
| Surface | `--color-surface-canvas`, `panel`, `raised`, `subtle`, `inverse`, `input` | Base roles exist; component and feature CSS still has local surfaces |
| Border | `--color-border-subtle`, `strong`, `inverse` | Existing values are alpha colors; contrast depends on the surface underneath |
| Status | `--color-status-success`, `warning`, `danger`, `info`, `neutral`, plus warning/danger surface and border roles | Light warning/danger notice pairs now have explicit tokens; remaining status pairs are still distributed |
| Focus | `--focus-color`, `--focus-outline-color`, width/offset/shadow | Several distinct focus colors remain in global and feature styles |

The current token architecture is a useful base. DS-02 should extend it, not create another token file, CSS variable namespace owner, theme provider or parallel palette.

### 3.1 Targeted source and consumer map

| Source | Current responsibility / color evidence | DS-02 disposition |
|---|---|---|
| `src/styles/theme.css` | Canonical token owner; also contains Home, department, navigation and local presentation selectors | Keep token definitions here; do not expand it into a global component stylesheet |
| `src/styles/base.css` | Legacy root foreground/background, focus and selection colors | Trace root consumers and effective import/cascade before value changes |
| `src/shared/brand/brand.css` | Brand primary/deep aliases plus separate Brand ink/muted values | Preserve Brand ownership; migrate only equivalent identity roles |
| `src/shared/components/surface/surface.css` | Shared panel/control/raised/floating/inverse/brand variants and error state | Use semantic Surface/status roles; preserve component API and states |
| `src/styles/adaptive-appearance.css` | Partial/unavailable/loading notification status pairs; light partial/unavailable pairs now consume DS-02 tokens | Continue with context-aware pair mapping; leave gradients/dark spotlight pairs until their actual composite backgrounds are validated |
| `src/styles/home-engine.css` | Scoped legacy red values and blue/amber/green/rose/violet module category tones | Separate category identity from status semantics; no blanket recolor |
| `src/styles/home-redesign.css` | Another scoped red family, focus treatment and local surface treatments | Trace actual consumers and cascade; preserve Home ownership |
| `src/styles/native-experience.css` | Primary and destructive action gradients | Treat primary and destructive as distinct interaction roles |
| `src/shared/config/backgrounds.ts` | RetailOS background accent configuration repeats a primary accent | Determine whether config is a source of truth or a visual parameter before migration |
| `scripts/test-design-foundation-contract.mjs` | Selected semantic token/consumer assertions and contrast checks | Extend with accepted role pairs; do not ban all literal colors |

## 4. Source findings

### DS02-F01 — Multiple red families still represent overlapping brand/action semantics

**Severity:** High · **Confidence:** Confirmed in source.

The canonical theme currently maps brand primary/deep/soft to `#d92736`, `#a91829`, and `#fff0f1`. Other current source paths retain separate red families:

- `home-engine.css`: scoped `--retail-red: #d91e30` and `--retail-red-dark: #9f1426`.
- `home-redesign.css`: scoped `--ro-red: #e51f2d` and `--ro-red-deep: #a90f22`.
- `native-experience.css`: primary/destructive button gradients use additional red pairs.
- Brand, navigation, update prompt and feature styles retain additional red literals.
- `backgrounds.ts` repeats the current primary accent as configuration data.

These values may reflect distinct component treatments, historical generations or intentionally different roles. Source presence alone does not prove every value should become the same token.

**Risk:** A primary action, brand accent, destructive action and decorative highlight can drift into similar-but-not-identical red values, or be accidentally conflated during a global replacement.

**Direction:** classify each value by purpose first: identity, primary action, destructive action, focus, status, or decorative art. Reuse a semantic role only when purpose and interaction are equivalent.

### DS02-F02 — Muted and tertiary text semantics conflict

**Severity:** High · **Confidence:** Confirmed in source.

The current theme defines `--color-text-muted: #6f6870`, but later defines `--color-text-tertiary: #918890` and maps the legacy `--text-muted` alias to tertiary. These are not value-equivalent aliases.

The calculated WCAG contrast against white is approximately:

- `#6f6870`: **5.40:1**.
- `#918890`: **3.43:1**.

The lighter tertiary value does not meet 4.5:1 for normal-sized text. It may still be suitable for non-essential large text or non-text decoration, but its actual consumers must be inspected before deciding.

**Direction:** map legacy consumers and intended hierarchy before reconciling the two roles. Do not silently darken or lighten the entire application as a side effect of alias cleanup.

### DS02-F03 — Brand-primary on brand-subtle is below normal-text AA

**Severity:** High · **Confidence:** Confirmed by calculation on current solid token values.

Calculated contrast:

| Foreground | Background | Ratio | Result for normal text |
|---|---|---:|---|
| Brand primary `#d92736` | White `#ffffff` | 4.89:1 | Pass |
| Brand primary `#d92736` | Brand subtle `#fff0f1` | 4.31:1 | **Fail** |
| Brand strong `#a91829` | Brand subtle `#fff0f1` | 6.50:1 | Pass |

The current brand-primary value is safe against white but not against every tinted brand surface. The system needs pair-aware validation, not a foreground-only test against white.

### DS02-F04 — Existing foreground-only status tokens lack a complete pair contract

**Severity:** High · **Confidence:** Confirmed in source.

The theme defines success, warning, danger, info and neutral foreground colors. The first implementation slice now adds value-preserving warning/danger surface and border tokens plus a dedicated warning text token, and migrates the light partial/unavailable notification notices in `adaptive-appearance.css`. Gradient topbar treatments and dark spotlight variants remain local because their composite surfaces need separate context-specific validation.

Calculated current foreground contrast against white is:

| Status role | Current foreground | Contrast on white |
|---|---|---:|
| Success | `#187456` | 5.72:1 |
| Warning | `#98601f` | 5.21:1 |
| Danger | `#b42332` | 6.51:1 |
| Info | `#356a8d` | 5.84:1 |
| Neutral | `#716970` | 5.31:1 |

These results do not certify their use on tinted or translucent surfaces. The status system needs explicit foreground/surface/border relationships where the application actually renders a paired status treatment.

### DS02-F05 — Domain/category accents and status meaning are mixed

**Severity:** High · **Confidence:** Confirmed in source.

The Home presentation uses category tones such as blue, amber, green, rose and violet. The shared theme also defines department-specific colors for FMCG, Fresh, Softline, Homeline and Warehouse. These are category/department identity accents, not necessarily operational states.

**Risk:** If green is globally interpreted as success, amber as warning, or red as error, a category's identity can accidentally communicate a false business status.

**Direction:** separate namespaces and contracts:
- **Status:** success, warning, danger, info, neutral.
- **Domain/category:** department, module family or workspace identity.
- **Brand/action:** identity and interaction emphasis.

Do not map a module/department tone to a status token merely because the colors look similar.

### DS02-F06 — Brand and root neutral values are not fully aligned

**Severity:** Medium · **Confidence:** Confirmed in source.

- Theme brand ink/muted values differ from the Brand component's local `--retailos-brand-ink` and `--retailos-brand-muted`.
- `base.css` retains an older blue-gray root foreground/background and local `--blue`/neutral values; `theme.css` overrides only selected declarations and aliases.
- Home's scoped `--retail-*` and `--ro-*` values create additional local palette layers.

Some differences may be intentional per context. The audit does not authorize collapsing them before consumer and rendered-cascade inspection.

### DS02-F07 — Focus indication is not one coherent color contract

**Severity:** Medium · **Confidence:** Confirmed in source.

The canonical focus token uses a dark-red focus color and a translucent outline, while `base.css` retains a blue focus ring and Home redesign uses another red alpha value. Focus is an interaction state, not decoration; it needs a consistent semantic role and sufficient non-text contrast against adjacent surfaces.

### DS02-F08 — The current contract test does not validate the full color-pair system

**Severity:** Medium · **Confidence:** Confirmed in source and existing audit.

`test-design-foundation-contract.mjs` checks selected semantic token presence, representative consumers and selected foreground contrast against white. It does not cover every text/surface combination, translucent notification pair, focus ring against adjacent surfaces, category/status separation or every state.

**Direction:** extend tests around accepted semantic pairs and representative consumers. Do not ban all literal colors globally: gradients, shadows, illustrations, SVG art, charts and feature-specific visuals can legitimately require local values.

### DS02-F09 — Token authority and presentation selectors are still mixed in theme.css

**Severity:** Medium · **Confidence:** Confirmed in source.

`theme.css` is the canonical token owner but also contains Home, department, navigation and feature presentation selectors. DS-02 must not turn it into a dumping ground for every color rule or start another stylesheet consolidation.

**Direction:** keep token definitions in `theme.css`; keep component/feature selectors in their current owners. Move a selector only in a separate, bounded ownership task with cascade evidence.

## 5. Proposed semantic contract

This is the technical role model for implementation. It does not select new palette values.

| Namespace | Required meaning | Example role shape |
|---|---|---|
| Brand | Identity and primary action emphasis | `--color-brand-primary`, `strong`, `subtle`, `on-brand` |
| Text | Content hierarchy and inverse text | `--color-text-primary`, `secondary`, `muted`, `tertiary`, `inverse` |
| Surface | Content planes and control backgrounds | `--color-surface-canvas`, `panel`, `raised`, `subtle`, `input`, `inverse` |
| Border | Separation and component boundaries | `--color-border-subtle`, `strong`, `inverse` |
| Status | Operational meaning | `--color-status-{success,warning,danger,info,neutral}` plus paired surface/border roles where used |
| Category/domain | Department, module and workspace identity | Explicit category/domain namespace; never reuse status semantics by visual similarity |
| Focus | Keyboard and high-visibility interaction indication | Dedicated focus foreground/outline role and tested adjacent-surface pair |

Compatibility aliases remain until every consumer is migrated and the replacement is proven equivalent. Canonical token definitions stay in `src/styles/theme.css`.

## 6. Bounded implementation sequence

| Slice | Work | Exit evidence |
|---|---|---|
| DS02-A | Establish token inventory and consumer map for brand, neutral, surface, border, status, focus and domain/category colors | **Complete** — this audit |
| DS02-B | Formalize missing semantic roles in `theme.css`, initially value-preserving | **Partial** — warning/danger light-pair roles added; other roles remain open |
| DS02-C | Migrate high-leverage shared consumers: root/base, Brand, Surface, shared controls and shared notifications | **Partial** — light partial/unavailable notice consumers migrated; remaining clusters open |
| DS02-D | Separate category/department tone roles from status semantics | Pending — no category values changed |
| DS02-E | Add pair-aware contrast and source contracts | **Partial** — warning/danger text pairs checked against white and canvas; focus, inverse and other states pending |
| DS02-F | Migrate bounded feature consumers and close only proven duplicate aliases | Pending — keep compatibility aliases until consumer proof |

Implementation order may change when source tracing shows a safer dependency order. Do not broaden the phase into a global CSS cleanup.

## 7. Accessibility and validation contract

Use WCAG 2.2 AA as the baseline:

- Normal text: at least 4.5:1.
- Large text: at least 3:1.
- Non-text UI components and focus indicators: at least 3:1 against relevant adjacent colors.
- Test actual foreground/background pairs, not foreground tokens against white only.
- For alpha colors, compute the composite over the actual underlying surface; gradients, images and stacked translucency require rendered/browser evidence.
- Do not use color as the only status signal; retain text, icon/shape, and accessible state semantics.
- Disabled-state exceptions must be explicit; do not use disabled opacity as a general contrast workaround.

Automated checks should cover:
1. Canonical role presence and expected alias relationships.
2. Representative Brand, Surface, global-control, notification and feature consumers.
3. Solid text/surface contrast pairs.
4. Status foreground/surface/border pairs where defined.
5. Focus indicator contrast against canvas, panel and relevant dark surfaces.
6. Category/domain tokens remain separate from operational status roles.

## 8. Protected boundaries and non-goals

- No global palette/aesthetic is selected by this audit.
- No mass find/replace of hex/RGB literals.
- No blanket migration of every gradient, shadow, illustration, chart or feature-local color.
- No new token owner, CSS variables file, theme provider, styling framework, preprocessor or runtime dependency.
- No broad CSS consolidation or stylesheet import-order change.
- No change to business state, domain values, workflow semantics, module IDs, data contracts, auth/session, scanner runtime, Stocktake/Import persistence, PWA update lifecycle or deployment.
- No removal of compatibility aliases before consumer proof.
- No physical-device or visual acceptance claim from static source inspection.

## 9. Audit validation record

| Check | Result |
|---|---|
| DS-01 merged baseline and PR metadata | Pass — PR #265 merged at `2a77ae95aae42caed39cde2c6463fad05b23f160` |
| Exact-head DS-01 CI | Pass — RetailOS CI #2455 / run `46825076976`, conclusion success |
| Theme/base/Brand/Surface/Home/native/adaptive source paths | Pass — targeted source inspection |
| Existing design-foundation test contract | Pass — source inspection |
| Solid-color contrast calculations | Pass — current token values; calculations are not browser rendering |
| Value-preserving warning/danger token and consumer migration | Implemented in source; exact-head CI pending |
| Pair-aware warning/danger contrast test on white and canvas | Implemented in design-foundation contract; exact-head CI pending |
| Full stylesheet literal inventory after DS-01 | Not performed |
| Browser computed-style/visual QA | Not performed |
| Physical iOS/Android PWA QA | Not performed |

## 10. DS-02 audit decision

**Source audit is complete and the first bounded implementation slice is in place.** It adds explicit warning/danger pair tokens, migrates only the existing light notification pair, and extends the regression contract with alpha compositing checks against white and canvas. Continue with the remaining consumer map and role conflicts without changing the final palette until the owner explicitly approves the color direction.
