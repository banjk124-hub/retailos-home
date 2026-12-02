
**Status:** DS-02 implementation is merged in PR #266 at `681ae80a5ec8740f8a969e10f67eacb5099b6b56`. The semantic Light/Dark/Hybrid token foundation and first Home/Shell/Login/Settings migration wave are in `main`; exact-merge CI and GitHub Pages deployment passed. DS-02 is not a claim of full application-wide color migration or Dark-mode runtime completion. DS-03A reconciles documentation; remaining feature migrations, Dark runtime review, browser visual/compositing QA and physical-device acceptance remain open.  
**Repository:**** `banjk124-hub/retailos-home`  
**Merged baseline:** `main` at `681ae80a5ec8740f8a969e10f67eacb5099b6b56` (PR #266 merge, 2026-12-02)  
**Implementation branch:** `feat/ds-02-semantic-color-foundation` (merged)  
**Reconciliation branch:** `docs/ds-03a-documentation-reconciliation`  
**Scope:** Select and implement one unified RetailOS palette; define Light, Dark and Hybrid surface/content pairings; separate brand, text, data, status and category color semantics; validate contrast; migrate consumers incrementally without disturbing business/runtime contracts.

## 1. Purpose and decision boundary

DS-02 establishes a coherent semantic color system for RetailOS. It is not a mandate to recolor every screen, select a global aesthetic, or replace every literal color in one pass.

Owner decisions governing this work:

- **PD-002:** the former no-global-palette constraint is superseded by the owner's explicit approval on 2026-12-02 to select and implement a complete, professional Light/Dark/Hybrid color system. The selected direction is recorded in §11.
- **PD-003 / PD-006:** preserve technical invariants and change/remove existing behavior only with consumer tracing, evidence, migration and regression coverage.
- **PD-009:** RetailOS requires one shared Design System foundation, including semantic color roles across the application.
- **PD-007 / PD-008:** shared business meaning remains consistent while Desktop/Mobile may own distinct presentation composition.

Therefore DS-02 is explicitly authorized to change palette values and migrate visual consumers. Changes remain controlled by semantic role, actual foreground/surface pair validation, source ownership and regression evidence—not blanket literal replacement.

## 2. Audit method and evidence limits

Reviewed the merged DS-01 baseline and relevant source/documentation paths:

- `src/styles/theme.css`, `src/styles/base.css`.
- `src/shared/brand/brand.css`, `src/shared/components/surface/surface.css`.
- `src/shared/config/backgrounds.ts`.
- `src/styles/home-engine.css`, `src/styles/home-redesign.css`.
- `src/styles/native-experience.css`, `src/styles/adaptive-appearance.css`.
- `scripts/test-design-foundation-contract.mjs`.
- `DS_00_DESIGN_SYSTEM_SOURCE_AUDIT.md`, `AUDIT_03_CSS_DESIGN_FOUNDATION.md`, `DECISIONS.md`, and the merged DS-01 report.

The source tree contains 41 CSS/SCSS files. A targeted high-impact subset was inspected, confirming multiple generations of local palettes across Home, Shell, Login, Settings, Native Experience and feature CSS. The remaining stylesheets and TSX inline style/color literals still require a property-level inventory. Existing DS-00 color occurrence counts belong to their recorded baseline and are not represented as fresh counts after DS-01. No local build, browser CSSOM capture, screenshot review, physical-device test or runtime contrast sampling was performed in this audit.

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

The current token architecture remains the single source of truth. DS-02 extends it in `theme.css`; it must not create another token file, CSS variable namespace owner, theme provider or parallel palette.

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

### DS02-F02 — Muted and tertiary are distinct roles; legacy alias naming is ambiguous

**Severity:** Medium · **Confidence:** Confirmed in source and prior ownership records.

The canonical muted role is `--color-text-muted: #6f6870` (5.40:1 on white). The legacy `--text-muted` alias intentionally remains mapped to `--color-text-tertiary: #918890` (3.43:1 on white). These values are not equivalent, but the difference is historical compatibility—not evidence that the canonical muted token itself is wrong.

The source/consumer audit found the Login department metadata label as the only indexed direct consumer of the legacy alias, and it already prefers canonical muted. Its fallback now resolves to canonical secondary text rather than the low-contrast tertiary alias. The old alias and tertiary token remain available for compatibility; do not use tertiary for essential small text.

**Direction:** preserve the historical alias, document the distinction, and migrate future consumers to explicit semantic roles. Do not rename or remap the legacy alias until a full repository consumer inventory proves it safe.

### DS02-F03 — Brand-primary on brand-subtle is below normal-text AA

**Severity:** High · **Confidence:** Confirmed by calculation on current solid token values.

Calculated contrast:

| Foreground | Background | Ratio | Result for normal text |
|---|---|---:|---|
| Brand primary `#d92736` | White `#ffffff` | 4.89:1 | Pass |
| Brand primary `#d92736` | Brand subtle `#fff0f1` | 4.42:1 | **Fail** |
| Brand strong `#a91829` | Brand subtle `#fff0f1` | 6.66:1 | Pass |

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

### DS02-F07 — Home has local focus overrides; the module-library ring misses 3:1

**Severity:** High · **Confidence:** Confirmed by source and composited contrast calculation.

The canonical global outline is `rgba(189,38,53,.68)`, with 3px width and 3px offset. It reaches at least 3:1 against white, canvas and the Home shell background sampled by the source contract. Home redesign previously declared another red outline, and the Module Library group declared `rgba(217,30,48,.55)`; composited over white that library ring is only about **2.58:1**, below the 3:1 non-text indicator target.

The bounded migration now routes both Home overrides through the canonical focus outline and offset. This slightly strengthens the library focus indicator while preserving its geometry. Search-field `:focus-within` treatments remain separate because they are component surface feedback, not keyboard focus indicators.

### DS02-F08 — The current contract test does not validate the full color-pair system

**Severity:** Medium · **Confidence:** Confirmed in source and existing audit.

`test-design-foundation-contract.mjs` checks selected semantic token presence, representative consumers and selected foreground contrast against white. It does not cover every text/surface combination, translucent notification pair, focus ring against adjacent surfaces, category/status separation or every state.

**Direction:** extend tests around accepted semantic pairs and representative consumers. Do not ban all literal colors globally: gradients, shadows, illustrations, SVG art, charts and feature-specific visuals can legitimately require local values.

### DS02-F09 — Token authority and presentation selectors are still mixed in theme.css

**Severity:** Medium · **Confidence:** Confirmed in source.

`theme.css` is the canonical token owner but also contains Home, department, navigation and feature presentation selectors. DS-02 must not turn it into a dumping ground for every color rule or start another stylesheet consolidation.

**Direction:** keep token definitions in `theme.css`; keep component/feature selectors in their current owners. Move a selector only in a separate, bounded ownership task with cascade evidence.

### DS02-F10 — Department and module-library tones need a dedicated identity namespace

**Severity:** High · **Confidence:** Confirmed in source.

Department icon/wave/preview colors and Module Library group tones were embedded in presentation selectors. They are domain/category identity cues, not operational outcomes. Fresh's green identity must not imply a stocktake operation succeeded; the Module Library's amber tone must not imply a warning.

The implementation now defines `--color-category-*` roles for FMCG, Fresh, Softline, Homeline and Warehouse, including their existing icon surfaces and wave accents. It also defines a separate `--color-module-group-*` namespace for blue/amber/green/rose/violet library group accents and tints. Existing values are retained.

**Direction:** category/module tones identify a department or group only. Status tokens encode operational meaning and retain textual/icon state labels.

### DS02-F11 — Brand component neutrals are separate identity roles

**Severity:** Medium · **Confidence:** Confirmed in source.

The shared Brand component uses `#252d43` ink and `#8c95a7` muted caption values, separate from body text roles. These are now represented by `--color-brand-ink` and `--color-brand-muted`, and the Brand component consumes canonical Brand tokens while retaining dark-surface overrides. No brand caption color value changed; its light-context contrast needs a separate rendered-context decision.

### DS02-F12 — Brand caption is below normal-text AA on light surfaces

**Severity:** High · **Confidence:** Confirmed by WCAG relative-luminance calculation on the declared solid colors.

The Brand caption token `#8c95a7` yields approximately **3.01:1 on white** and **2.91:1 on the canonical canvas `#fffafa`**. It is therefore not suitable for essential 8px text on light surfaces under the 4.5:1 normal-text criterion. Its current small size and letter spacing do not waive the contrast requirement.

**Direction:** the selected palette changes Brand muted to `#5B6675`, which measures 5.83:1 on white and 5.35:1 on the new light canvas `#F6F5F2`. Verify the rendered Brand lockup after consumer migration; retain the explicit dark-surface override.

### DS02-F13 — Gradient and inverse status treatments need context-specific pair validation

**Severity:** Medium · **Confidence:** Confirmed in source.

The light partial/unavailable notice pair now consumes semantic foreground/surface/border tokens. However, topbar notification buttons still use independent translucent gradients, and spotlight notification states use light text on dark/translucent surfaces with local border colors. A solid foreground-versus-white test cannot certify these treatments. The current theme declares `color-scheme: light`; there is no complete dark-theme semantic token set to validate or extend.

**Direction:** inverse notification pairs now have explicit contextual tokens. The new dark semantic palette is defined but not yet activated by the application appearance hook; full runtime Dark-mode activation and browser-rendered compositing remain separate migration/QA gates.

## 5. Semantic contract

This is the accepted technical role model. Exact selected values and pairings are recorded in §11.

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

## 6. Controlled implementation sequence

| Slice | Work | Exit evidence |
|---|---|---|
| DS02-A | Inventory token ownership and high-impact color consumers | **Substantially complete** — broader stylesheet survey; exhaustive TSX/property inventory remains open |
| DS02-B | Select palette and define complete Light/Dark/Hybrid token contracts in `theme.css` | **Implemented foundation** — Warm Neutral / Deep Ink / Retail Red / Cool Accents; Light, Dark, Hybrid, data/status/category and overlay roles |
| DS02-C | Migrate high-leverage shared consumers: root/base, Brand, Surface, shared controls and notifications | **Partial** — Brand, inverse notification fallbacks and shared Home/Shell surfaces consume canonical roles; broader shared controls remain |
| DS02-D | Map category, module, status and data-visualization roles without semantic collisions | **Foundation + Home/Shell migration** — Home and Shell module identity, ready/integration status and data/info roles are separate from brand identity |
| DS02-E | Add pair-aware Light/Dark/Hybrid contrast and source contracts | **Implemented source contracts** — solid foreground/surface pairs and Hybrid spotlight roles checked; browser-composited gradients and full visual QA remain |
| DS02-F | Migrate Home, Shell, Login, Settings and feature-local consumers in bounded slices | **Home/Shell/Login/Settings first wave implemented** — core workspace, Desktop/Mobile libraries, Login/auth identity, Settings Hub and PWA Update Center migrated; Scanner preferences and feature modules remain |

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

- Palette selection is now explicitly authorized; do not revert to the previous value-preserving-only scope.
- No mass find/replace of hex/RGB literals; each value must be classified by semantic purpose and actual rendered context.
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
| Initial value-preserving warning/danger token and consumer migration | Implemented in earlier slice; exact-head CI #2465 subsequently passed on `d1903e1` |
| Pair-aware warning/danger contrast test on white and canvas | Implemented; exact-head CI #2458 passed |
| Muted/tertiary alias consumer tracing and safe Login fallback | Implemented; historical alias preserved |
| Home focus migration and composited 3:1 focus checks | Implemented; exact-head CI #2460 cancelled when the documentation commit advanced the PR head |
| Department and Module Library identity token migration | Implemented for audited Home consumers; exact-head CI #2460 still running at head `5d5b39d` |
| Brand ink/muted canonical token adoption | Updated by the selected palette: Brand muted is now `#5B6675` (5.35:1 on the light canvas); rendered lockup QA remains open |
| CSS source inventory | 41 CSS/SCSS files enumerated; targeted high-impact subset inspected; remaining files and TSX inline styles require review |
| Browser computed-style/visual QA | CI #2471 captured 26 passing browser tests and one stale canvas-color assertion failure; the assertion was updated for the selected palette. Exact-head rerun for subsequent Home migration commits is pending |
| Physical iOS/Android PWA QA | Not performed |

## 10. DS-02 audit decision

**DS-02 is in active redesign and is not ready to close.** The selected palette foundation is implemented. Home's first source migration wave covers workspace/Spotlight, Module Library, notifications, loading overlay, barcode lookup results, toast and focus/interaction states. Shell's Desktop flyout, Mobile/Tablet library sheet and mobile shortcuts use the same canonical surface, content, focus, module identity and status roles while preserving separate layouts. Login and post-auth identity recognition now use the semantic Brand, text, success/error, spotlight and background roles. Settings Hub, shared Settings modal and PWA Update Center surfaces now use the same surface/content/status system. Scanner Preferences content remains a feature-specific follow-up. CI #2471 / run `46872305381` reached the browser suite: 26 tests passed; one test failed because its Home canvas assertion still expected `rgb(246, 241, 242)`. That expectation was updated while retaining the post-logout Login parity assertion. CI #2478 / run `46874343340` passed on the preceding documentation head `a34bb41`. CI #2487 / run `46876674026` is pending on source head `24fede6`; the latest documentation update requires a fresh exact-head result. Runtime Dark activation, Scanner Preferences/camera overlays, other feature migration, gradient compositing, browser visual review and physical-device QA remain open.

## 11. Selected RetailOS palette — Warm Neutral / Deep Ink / Retail Red / Cool Accents

**Owner decision:** selected and authorized on 2026-12-02. This replaces the previous PD-002 no-global-palette constraint for DS-02.

### 11.1 Design intent

- **Warm Neutral:** soft, low-glare light workspace surfaces; avoid sterile white as the only plane.
- **Deep Ink:** dark blue-charcoal for hierarchy, data surfaces and strong content contrast.
- **Retail Red:** controlled brand/action identity; not a universal color for every icon, metric or alert.
- **Cool Accents:** teal, blue, amber and violet differentiate data and domain identities without borrowing operational status meaning.
- **Hybrid composition:** light workspace can contain intentionally dark KPI/spotlight cards with their own foreground and data-color roles.

### 11.2 Core Light palette

| Role | Token | Value |
|---|---|---|
| Canvas | `--color-surface-canvas` | `#F6F5F2` |
| Panel | `--color-surface-panel` | `#FFFFFF` |
| Subtle surface | `--color-surface-subtle` | `#EEF1F4` |
| Primary text | `--color-text-primary` | `#1F2937` |
| Secondary text | `--color-text-secondary` | `#526071` |
| Muted text | `--color-text-muted` | `#5B6675` |
| Brand primary | `--color-brand-primary` | `#C92B3A` |
| Brand strong | `--color-brand-strong` | `#A61F2D` |
| Brand subtle | `--color-brand-subtle` | `#FCEBED` |
| Border | `--color-border-subtle` | `#DDE2E7` |

### 11.3 Status and data pairings

| Meaning | Foreground | Surface | Measured contrast |
|---|---|---|---:|
| Success / positive | `#176B4D` | `#E6F4EC` | 5.70:1 |
| Warning / caution | `#8C5A13` | `#FFF2D8` | 5.28:1 |
| Danger / negative | `#A61F2D` | `#FCEBED` | 6.39:1 |
| Information | `#245E86` | `#E8F2FA` | 6.13:1 |
| Comparison | `#69458A` | `#F3EAF8` | 6.36:1 |
| Neutral data | `#475569` | `#EEF1F4` | 6.68:1 |

Contrast values use WCAG relative luminance calculations on the listed solid pairs; they are not browser screenshots or proof of every alpha/gradient composition.

### 11.4 Dark palette contract

| Role | Value |
|---|---|
| Canvas | `#121A23` |
| Panel | `#18232E` |
| Raised | `#202D39` |
| Subtle | `#263645` |
| Primary text | `#F3F6F8` |
| Secondary text | `#C5D0DA` |
| Muted text | `#AAB8C6` |
| Brand primary | `#FF7B86` |
| Brand subtle | `#48232B` |
| Border | `#344554` |

Dark status/data foregrounds use distinct light tints paired with dark-tinted surfaces (e.g. positive `#9AE6C7` on `#17372B`, caution `#F2CB83` on `#3B2D16`, info `#9CCDF0` on `#1B3447`).

### 11.5 Hybrid spotlight contract

The light workspace may use a deep-ink spotlight surface `#202D39` with explicit foregrounds: primary `#F3F6F8`, secondary `#DCE4EC`, muted `#AAB8C6`. Data values can use mint `#8FE1C7`, coral `#FF9AA3`, amber `#F4C66A`, blue `#9CCDF0` or violet `#D5B5F0`. Each is measured above 4.5:1 against the spotlight surface. This explicitly rejects the rule that every number or text label must use one foreground color.

### 11.6 Activation and migration boundary

The CSS dark token contract is defined under `:root[data-theme="dark"]`, but `useAdaptiveAppearance.ts` currently forces `data-theme="light"` and removes the previous appearance preference. DS-02 does not silently reintroduce a user-facing theme setting. Hybrid spotlight roles are immediately available to migrated components; enabling a global Dark setting requires a separately reviewed Settings/runtime decision and migration of all feature-local surfaces first.

## 12. Remaining work

1. Finish Home source/consumer inventory, including the distinction between live Home presentation, retained legacy CSS and Scanner camera/viewfinder overlays. Intentional spotlight illustration, glint and translucency effects remain contextual decoration, not blanket tokenization targets.
2. Complete Shell source and consumer review, including residual Shell-owned color literals; retain separate Desktop flyout and Mobile/Tablet sheet composition.
3. Review Login and Settings visual rendering in browser/device contexts. Scanner Preferences content and Scanner camera/viewfinder overlays remain deferred to the Scanner feature migration.
4. Complete feature-level color mapping for Stocktake/Import, Scanner, Inventory, Price/Cost and other data-heavy modules. Map chart series, KPI values, numeric deltas, badges and statuses by meaning; do not invent chart roles in Home where no chart consumer exists.
5. Complete property-level CSS and TSX inline color inventory across the 41 CSS/SCSS files and relevant component sources.
6. Add browser computed-style and screenshot checks for representative Light, Dark and Hybrid contexts, including gradients and alpha compositing.
7. Review Settings/runtime ownership and migrate every feature-local surface before enabling global Dark mode.
8. Run exact-head CI and targeted responsive/device QA; do not infer physical-device acceptance from CI.


## 13. DS-02 merge verification and DS-03A reconciliation (2026-12-02)

### 13.1 Merge and automated evidence

- PR #266 is merged; merge commit: `681ae80a5ec8740f8a969e10f67eacb5099b6b56`.
- RetailOS CI #2500 / run `46887774988` completed successfully on the merge commit.
- The merge CI reported 27/27 Playwright browser tests passing, with the Design Foundation preflight, TypeScript/production build and GitHub Pages production build jobs successful. The artifact bundle report was generated; bundle-baseline comparison steps were skipped in the push workflow because no PR base comparison was available.
- Build and deploy PWA #256 / run `46887774905` completed successfully, including Pages build, artifact upload and deployment.
- These results verify the repository CI and GitHub Pages deployment only. They do not establish departmental Production promotion, physical-device QA, or untested visual states.

### 13.2 Implementation boundary at the merge

- The canonical Light, Dark and Hybrid semantic token foundation is present in `src/styles/theme.css`.
- The first migration wave covers Home, Shell Module Library (Desktop/Mobile presentation), Login/auth identity surfaces, Settings Hub, shared Settings modal and PWA Update Center.
- `src/shared/hooks/useAdaptiveAppearance.ts` continues to force `data-theme="light"` and removes the previous appearance preference. Dark tokens exist, but application-wide Dark runtime selection is not active.
- Scanner Preferences still contains local color values and remains deferred to the Scanner feature migration. Other feature-level consumers, including Stocktake/Import, Scanner, Inventory and Price/Cost, still require property-level review.
- The merge does not establish that every color literal should be replaced. Gradients, alpha compositing, illustration, chart and domain-specific accents require role- and context-aware review.

### 13.3 Remaining acceptance gates

1. Complete the CSS/SCSS and TSX inline color inventory, classifying values by semantic role and retaining legitimate decorative/context-specific values.
2. Migrate remaining feature consumers and define chart/data color semantics without conflating category identity with operational status.
3. Review Settings ownership, preference persistence and runtime lifecycle before any global Dark activation.
4. Add/perform browser computed-style, contrast, screenshot and alpha-compositing checks for representative Light, Dark-token and Hybrid contexts.
5. Perform targeted responsive and physical iOS/Android QA where available. Do not treat desktop Chromium CI as device acceptance.
6. Re-run exact-head CI after each source-bearing phase and separately verify deployment when required.

DS-03A updates the cross-app status, handoff, roadmap and documentation routing to this verified boundary. It does not modify application source, palette tokens, runtime appearance behavior or feature CSS.
