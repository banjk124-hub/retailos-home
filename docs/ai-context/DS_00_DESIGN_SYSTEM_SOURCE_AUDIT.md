# DS-00 — RetailOS Design System Source Audit

**Status:** Source inventory and static audit complete; runtime/browser/device acceptance remains open.  
**Repository:** `banjk124-hub/retailos-home`  
**Audited branch:** `main`  
**Audited commit:** `13e810f9908a7ebb05514e27869d3cf8e8d4dd07` (2026-12-02)  
**Change scope:** Documentation only. No application source, CSS, dependencies, tests, runtime behavior or deployment configuration changed.

## 1. Objective

Establish a current, source-grounded baseline for the next RetailOS-wide Design System work. Identify existing foundations, ownership boundaries, duplicated presentation decisions, responsive risks and validation gaps before changing font, palette, typography, card composition or background treatment.

DS-00 does **not** select a final font, palette, visual style, surface material or universal page layout. Those remain creative decisions for subsequent evaluation and explicit owner approval.

## 2. Audit method and evidence boundary

Inspected the exact current-main source at the audited SHA, including:

- App entry and global stylesheet imports: `src/main.tsx`, `src/App.tsx`.
- Authenticated Shell composition and decorative background ownership: `AuthenticatedAppShell.tsx`, `ExperienceBackground.tsx`, `native-experience.css`.
- Shared tokens and semantic foundations: `theme.css`, `base.css`, `Surface.tsx`, `surface.css`, Brand and Motion styles.
- Home presentation and Module Library: `HomeScreen.tsx`, `HomeModuleLibrarySection.tsx`, `moduleRegistry.ts`, four ordered Home stylesheets.
- Global responsive and override stylesheets, feature stylesheets, navigation, Settings, Scanner, Stocktake and Stocktake Import styles.
- Existing design-foundation contract test, browser runtime evidence test, package scripts and preflight wiring.
- Existing CSS ownership records, current Product Skill, component governance and current repository status documents.

The CSS inventory was sourced from the repository's existing CSS-01 inventory and every one of its 34 listed paths was fetched successfully at the audited ref. Counts below are static source-occurrence counts, not unique values or runtime measurements. Character counts are JavaScript source-string lengths, not compressed transfer size or CSSOM size.

Not performed: local npm execution, production build, browser rendering, screenshots, computed-style capture, physical iOS/Android testing, low-end device profiling or production deployment. GitHub source inspection alone cannot establish those outcomes.

## 3. Executive findings

### DS00-01 — Shared token foundation exists, but ownership is mixed

**Severity:** High  
**Confidence:** Confirmed by source.

`src/styles/theme.css` already defines semantic roles for brand, text, surfaces, borders, status, typography, spacing, radius, elevation, focus and layout. It is imported after `base.css` in `src/main.tsx`.

However, the same file also contains substantial Home, navigation, department and legacy component presentation selectors. This conflicts with its intended role as the canonical semantic-token authority and makes future changes harder to reason about.

`src/styles/base.css` independently declares a legacy blue-gray root palette and its own Inter/system font stack. `theme.css` then declares another UI font stack and overrides body typography. The stacks currently share Inter but are not one canonical declaration.

**Impact:** A global brand or typography change can be undermined by legacy declarations, compatibility aliases and feature-specific overrides. A token's existence does not prove that all consumers use it.

**Smallest safe direction:** Keep `theme.css` as the one token authority; progressively move component-specific rules to their owning stylesheets only when the cascade and consumer evidence is available. Retain compatibility aliases until every consumer is migrated.

### DS00-02 — Typography roles exist, but typography is not yet governed app-wide

**Severity:** High  
**Confidence:** Confirmed by source.

Current tokens include `--font-family-ui`, `--font-family-data`, semantic sizes, weights, line heights and `--font-variant-data`. The current family is Inter with platform fallbacks; no bundled font asset or `@font-face` declaration was found in the inspected 34 CSS files and relevant source paths.

The static inventory found:
- 2 explicit CSS `font-family` declarations across the 34 stylesheet inventory (base and theme).
- 556 `font-size` declarations.
- 154 `font-weight` declarations.

Many feature and responsive rules still use direct numeric sizes/weights rather than semantic roles. The two family declarations are similar but independently authored.

**Impact:** Text hierarchy, small metadata, labels, numerical tables and responsive readability are not controlled by one enforceable contract. Vietnamese glyph quality and font loading/offline behavior have not been evaluated against an actual bundled candidate.

**Smallest safe direction:** Evaluate one self-hosted Vietnamese-capable UI family against real Login, Home, Stocktake and Import content. Then define UI/data roles and semantic type scale in the shared foundation. Do not ship a font change in DS-00.

### DS00-03 — Color roles exist, but the palette is not centrally enforced

**Severity:** High  
**Confidence:** Confirmed by source.

The theme defines brand and semantic status tokens, but the source still contains multiple direct color literals and independently tuned tints. The 34 stylesheet scan found approximately:
- 1,849 occurrences of hex colors or RGB/RGBA functions.
- 151 gradient declarations.
- 188 box-shadow declarations.

These are declaration occurrences, not unique palette entries. Examples include legacy blue-gray values in `base.css`, several red variants in Home/Brand/Native Experience and independent department colors in `theme.css`.

**Impact:** The same conceptual role can look different across features, and a brand palette adjustment requires locating many distributed values. Status meaning can drift if modules choose local colors.

**Smallest safe direction:** Define a semantic palette by role (brand, text, canvas/surface, border, status and domain-specific category accents). Migrate consumers by semantic meaning, not global find/replace. Verify contrast on actual surface combinations, not white alone.

### DS00-04 — Background and decorative depth are composed in several layers

**Severity:** High  
**Confidence:** Confirmed by source; rendered visual weight requires browser evidence.

`AuthenticatedAppShell` composes:
- `ExperienceBackground`;
- `AmbientBackground` with three decorative orb elements;
- `PageGlassDock` with two highlight elements.

`ExperienceBackground` itself renders two glow spans, a halo and a BrandMark. `native-experience.css` adds a multi-gradient fixed background, two large pseudo-element shapes, glow treatments and a halo. The Home stylesheet family then defines additional page, spotlight, card and pseudo-element backgrounds. `theme.css` also contains an `.app-shell` background rule.

The authenticated shell therefore has several independently owned decorative layers before considering page-specific content. Some may be intentionally subtle or context-specific; source inspection does not establish their actual opacity/compositing in every runtime state.

**Impact:** Visual noise, competing depth cues and extra compositing/paint work are plausible. The exact user-perceived severity and performance cost require rendered evidence.

**Smallest safe direction:** Define a minimal background ownership contract: one page canvas, semantic content surfaces and only purposeful accent/brand treatment. Evaluate each existing layer for a distinct user-facing role before removal. Do not delete by filename or component name alone.

### DS00-05 — Semantic Surface primitive exists, but adoption is not universal

**Severity:** Medium  
**Confidence:** Confirmed by source.

`src/shared/components/surface/Surface.tsx` and `surface.css` provide six semantic variants: panel, control, raised, floating, inverse and brand. The primitive is opaque and does not depend on backdrop filtering. This is the current shared surface foundation; legacy Glass material APIs are recorded as retired in current project documentation and must not be reintroduced as a parallel material system.

Feature and Home styles still author their own border, background, radius, shadow and hover combinations. The presence of `Surface` does not prove that all visual surfaces share the same contract.

**Impact:** Similar-purpose cards/panels may have different depth and spacing rules, while unrelated workflows may be forced into the same component if reuse is based only on appearance.

**Smallest safe direction:** Promote only stable semantic surface roles with real multiple consumers. Keep feature-owned composition when semantics or interaction lifecycle differ.

### DS00-06 — Global responsive CSS remains a high-coupling layer

**Severity:** High  
**Confidence:** Confirmed by source.

The 34 stylesheet inventory totals approximately 338,728 source characters. The largest stylesheet is `src/styles/mobile-tuning.css` at 76,289 characters / 2,594 lines, with 40 media-query blocks, 396 color/RGB occurrences, 150 font-size declarations, 54 gradients and 54 shadows. `responsive.css` adds broad legacy layout rules and 47 font-size declarations.

The Home screen imports four ordered stylesheets: `home.css`, `home-ux.css`, `home-engine.css`, `home-redesign.css`. Together they contain approximately 64,209 source characters. Their order is part of the cascade.

Existing CSS-01 and AUDIT-03 records already prohibit blanket deletion or import-order changes without computed-style evidence. This audit confirms that caution remains relevant on the current source.

**Impact:** A local-looking change may be overridden by a later global or Home stylesheet, and a new permanent override layer would add more cascade debt.

**Smallest safe direction:** Preserve import order and lazy-loading boundaries. Migrate one concern/consumer family at a time with before/after runtime evidence. Do not start another broad CSS consolidation or add a new override stylesheet.

### DS00-07 — Home Library has a narrow-width one-column rule

**Severity:** Medium  
**Confidence:** Strong source-based inference; physical-device reproduction pending.

In `src/styles/home-engine.css`:
- The base `.library-engine` grid uses two columns.
- The mobile rule at `max-width: 700px` explicitly keeps two columns.
- A later `max-width: 380px` rule changes it to one column.

This breakpoint is viewport-width based, not Android-specific. Android devices with a CSS viewport at or below 380px will therefore show one column, while wider phones can retain two. An iPhone at the same CSS viewport width would also hit the one-column rule.

**Impact:** A common 360px Android viewport can produce a long vertical library, matching the reported symptom. This is a plausible source explanation, not proof of the user's exact device viewport or rendered cascade.

**Smallest safe direction:** Re-evaluate the minimum usable card width and grid gap using actual content. Keep two columns where cards remain legible; switch to one only when the available width genuinely requires it. Validate 360px, 375px, 390px and larger mobile widths on Android Chrome and iOS Safari/PWA.

### DS00-08 — Existing design-foundation tests are useful but selective

**Severity:** Medium  
**Confidence:** Confirmed by source.

`scripts/test-design-foundation-contract.mjs` is wired into `scripts/preflight.mjs`. It checks required token presence, selected compatibility aliases, contrast of selected foreground tokens against white, selected Login/Home/Native/Adaptive/Stocktake Import consumers, Motion/reduced-motion/power-conserve and Surface contracts. It also rejects retired Glass/backdrop-filter references in source files.

It does not establish that every app-wide color, typography, spacing, surface or status declaration consumes a semantic token. Its contrast checks do not cover all tinted surfaces, translucent compositions, disabled states, images or component states.

`tests/browser/runtime-evidence.spec.ts` captures computed styles and an approximate CSS-rule trace. The trace is diagnostic: it samples a bounded number of nodes and uses approximate specificity; it is not a complete cascade oracle or a substitute for visual/device review.

**Impact:** The current suite protects important foundation contracts but cannot certify a coherent visual system across the entire application.

**Smallest safe direction:** Extend checks only when a concrete semantic contract is accepted. Prefer targeted consumer assertions and representative rendered evidence over a brittle blanket prohibition on all literal values.

## 4. Current foundation and ownership map

| Concern | Current owner/source | Verified role | DS-00 disposition |
|---|---|---|---|
| Global reset and baseline | `src/styles/base.css` | Document defaults, form font inheritance, baseline focus and selection | Keep; reconcile root typography/color with theme in a later bounded migration |
| Semantic tokens | `src/styles/theme.css` | Brand, text, surfaces, status, typography, spacing, geometry, elevation and layout tokens | Keep as canonical token owner; separate legacy presentation rules incrementally |
| Shared semantic surfaces | `src/shared/components/surface/` | Six semantic Surface variants | Keep; audit real consumers before expanding |
| Brand | `src/shared/brand/` | Brand mark/wordmark and brand motion | Keep one shared identity source; move visual values to semantic roles |
| Motion | `src/shared/motion/` | Motion tokens, provider and reduced-motion behavior | Keep; motion is not a substitute for layout or surface ownership |
| Global responsive/override | `responsive.css`, `mobile-tuning.css` | Legacy cross-feature viewport rules | High-priority ownership mapping; no blanket rewrite |
| Home presentation | Four Home CSS files and platform roots | Shared Home behavior with platform presentation boundary | Preserve ownership; tune Home independently without changing domain state |
| Feature presentation | Login, Settings, Scanner, Stocktake, Stocktake Import | Feature-owned workflows and task-specific composition | Migrate shared semantics, not workflow state or every local component |
| Background | `ExperienceBackground`, Authenticated Shell and page CSS | Multiple decorative scene layers | Simplify after purpose and runtime evidence review |

## 5. Platform and Home findings

- Desktop and Mobile Home presentation root components exist. Their current CSS files are only root markers; the four substantial Home stylesheets still contain shared Home presentation selectors.
- Tablet Home remains a compatibility presentation, not evidence of an approved Tablet product experience.
- The platform capability/presentation policy requires shared semantics but permits distinct platform compositions. DS-00 does not propose User-Agent-based CSS branching.
- The current Module Library remains driven by `MODULE_REGISTRY` and `MODULE_LIBRARIES`. Preserve stable module IDs, availability and readiness semantics.
- Seasonal must be a separate Home library/workspace concept. It must not be inserted into `MODULE_REGISTRY` as if Tết or Trung Thu were ordinary operational modules. DS-00 does not define Seasonal workflows or data schemas.

## 6. Recommended implementation sequence

| Phase | Scope | Exit evidence |
|---|---|---|
| DS-00 | Source inventory, ownership map, risks and acceptance baseline | This audit; exact source baseline and limitations recorded |
| DS-01 | Typography and Brand | Font evaluation on Vietnamese UI, data tables and offline/local font loading; owner approval |
| DS-02 | Semantic color system | Brand/domain/status roles, surface pair contrast and consumer map; owner approval |
| DS-03 | Shared presentation grammar | Page/section headers, card hierarchy, body/metadata, numerical and status treatments |
| DS-04 | Surface/background simplification | One canvas/surface hierarchy; removal only with consumer and runtime proof |
| DS-05 | Responsive Home libraries | iOS/Android/Desktop/Tablet viewport matrix; preserve independent platform presentation |
| DS-06 | App-wide consumer migration | Bounded feature-by-feature adoption, compatibility aliases retained until safe removal |
| DS-07 | Seasonal library foundation | Separate Seasonal entry/workspace, without speculative business modules or schemas |

Sequence may be adjusted if a concrete business workflow needs data sooner, but no phase should force unrelated pages into one layout.

## 7. Protected boundaries and non-goals

- No changes to auth/session, employee identity, navigation/Journey, module IDs/readiness, snapshot/cache/offline semantics, Scanner Engine/camera lifecycle, Stocktake or Import persistence/parsing/export, PWA update lifecycle or deployment.
- No font package, remote font request, design framework, CSS framework, component library or new runtime dependency.
- No final font, palette, theme, imagery style, surface material, universal card layout or motion signature selected by this audit.
- No deletion of legacy CSS, compatibility aliases or components based only on size, naming or static search.
- No claim of physical iOS/Android acceptance or low-end performance acceptance.

## 8. Validation record

| Check | Result |
|---|---|
| Exact current-main commit and changed-file diff inspected | Pass — audited main SHA recorded above |
| Existing CSS-01 inventory paths fetched | Pass — 34/34 |
| Relevant App/Shell/Home/Surface/token/test sources inspected | Pass — source inspection |
| Static stylesheet occurrence inventory | Pass — source-string counts recorded above |
| Local preflight / TypeScript / production build | Not run — no repository runtime was available in this audit session |
| Playwright/browser rendering and screenshot review | Not run |
| Physical iOS Safari / Android Chrome / installed PWA | Not run |
| Low/mid-range device performance | Not measured |

## 9. DS-00 completion decision

**DS-00 source audit is complete.** It establishes the current foundation, source ownership, highest-risk duplication and the likely narrow-width Home Library cause. It does not claim that the current app has a fully enforced Design System or that the reported Android layout was reproduced.

The next smallest safe step is DS-01: compare font candidates using real RetailOS screens and Vietnamese/data content, then present the evidence for owner approval before changing the shared font token.
