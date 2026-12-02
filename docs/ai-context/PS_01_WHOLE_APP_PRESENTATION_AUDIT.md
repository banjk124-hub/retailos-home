# PS-01 — Whole-App Visual Presentation & Design Architecture Audit

**Status:** Source/documentation audit complete; integrated with PS-02 and PS-03 in the consolidated Presentation System workstream. No creative direction or implementation approved by this record.  
**Audit date:** 2026-12-02  
**Repository:** `banjk124-hub/retailos-home`  
**Exact source baseline:** `main` at `fd683358ee16b85851dfeb0f1a4015308750b0a1` (PR #268 merge)  
**Scope:** Whole-app design architecture, presentation ownership, page/workflow composition, typography, color, geometry, surfaces, navigation, icons, spacing, motion, overlays, responsive behavior, technical documentation integrity.  
**Change boundary:** Documentation only. No application source, CSS, tokens, components, dependencies, tests, runtime behavior or deployment configuration changed.

## 1. Purpose and decision boundary

PS-01 establishes the current source-grounded design/presentation baseline for RetailOS and identifies where the implementation does or does not yet express a coherent product experience.

The owner supplied:
- One external visual reference showing light/dark mobile dashboards, card composition, geometry, hierarchy and bottom navigation.
- Current iPhone captures of RetailOS Login, authenticated Home, Module Library, activity/empty state, Settings, module-category sheet and other operational surfaces.

The requested learning scope is the reference's **presentation techniques**: geometry, dock/navigation, surface/depth, effects, iconography, spacing, layout, buttons/components and typography composition. The reference is not a request to copy its health/wellness semantics, orange/yellow palette, typography or specific layouts.

The owner explicitly retains RetailOS's own palette and typeface decisions: DS-01 Be Vietnam Pro and DS-02/DS-03 semantic color foundations are the starting assets, not a frozen visual brief. No new palette, font, universal page template, material style, motion style or global layout is selected by PS-01.

**PS-01 is an audit, not a design approval or implementation authorization.** Creative options and page-level composition belong to PS-02 onward and require review before substantial implementation.

## 2. Evidence method and limits

### 2.1 Inspected

- Recursive source tree at the exact main SHA above.
- 41 tracked CSS files and 58 TSX files at that SHA.
- Global CSS import order in `src/main.tsx`.
- App/authenticated shell composition in `App.tsx`, `AuthenticatedAppShell.tsx` and `AuthenticatedShellPresentationRoot.tsx`.
- Home source and its four ordered stylesheets: `home.css`, `home-ux.css`, `home-engine.css`, `home-redesign.css`.
- Platform Home presentation roots and Desktop/Mobile/Tablet Shell Navigation renderers.
- Shared Surface, Brand, Icon, Motion and LiquidDock source boundaries.
- Login, Home/Module Library/Settings, Stocktake, Stocktake Import, Scanner and Journey presentation entry points.
- DS-01, DS-02, DS-03B/03C, SH-01, component governance, overlay architecture, CSS ownership audits, Product Skill, screen maps/blueprints, documentation index/catalog and current handoff/status records.
- User-supplied visual reference and iPhone screenshots as qualitative visual evidence.

### 2.2 Not performed

- Full local CSS AST parse or complete selector-to-component consumer graph.
- Browser CSSOM/winning-declaration capture for every page and viewport.
- Full-page screenshot capture or side-by-side pixel/visual regression on all routes.
- WCAG contrast and alpha-compositing matrix for every rendered foreground/background pair.
- Physical iOS/Android, iPad/tablet, desktop or low-end-device acceptance.
- Interaction timing, paint/compositing, memory or performance profiling.
- Product workflow interviews, usage analytics or task-time measurements.

A source inventory and supplied screenshots are not substitutes for those forms of evidence. Findings below distinguish confirmed source facts, visual observations and architectural assessments.

## 3. Current design architecture — verified baseline

### 3.1 Design foundations

| Layer | Current source of truth | Verified state |
|---|---|---|
| Typeface | `DS_01_TYPOGRAPHY_BRAND.md`, root font imports in `src/main.tsx` | Be Vietnam Pro self-hosted; static weights 400–900, Vietnamese/Latin subsets; monospace role exists as a separate semantic candidate |
| Color | `src/styles/theme.css`, `DS_02_SEMANTIC_COLOR_SYSTEM.md`, DS-03 implementation record | Semantic Light/Dark/Hybrid token foundation; DS-03C migration is merged with PR #268 |
| Typography semantics | `theme.css` and DS-01 | Role-based semantic typography exists; feature-level composition and density are not thereby standardized |
| Surface primitive | `Surface.tsx` / `surface.css` | Variants: panel, control, raised, floating, inverse, brand; not universal page composition |
| Brand | `src/shared/brand/*` and `brand.css` | Shared Brand/BrandMark/Wordmark/Motion implementation |
| Icons | `src/shared/icons/*`, Home icon registries, direct Lucide usage | Shared Icon wrapper and presets exist; usage is not universal |
| Motion | `src/shared/motion/*` and `motion.css` | Shared page, presence, sheet, button, card and icon motion primitives/configuration |
| Navigation | `src/shared/navigation/*`, platform Shell roots | Explicit Desktop/Mobile/Tablet navigation renderers; Mobile uses LiquidDock |
| Feature composition | Feature-owned React components and CSS | Workflows retain local composition and lifecycle |
| Overlays | `UI_OVERLAY_ARCHITECTURE.md`, shared body scroll lock and MotionSheet | Overlay lifecycle/scroll locking has a shared contract; visual compositions remain feature-owned |

### 3.2 Global CSS delivery and cascade

`src/main.tsx` eagerly imports, in order:

1. `base.css`
2. `responsive.css`
3. `theme.css`
4. `interactions.css`
5. `mobile-tuning.css`
6. `performance.css`
7. `adaptive-appearance.css`
8. `native-experience.css`
9. `brand.css`
10. `motion.css`
11. `LiquidDock.css`

This import order is part of the current cascade and must not be reordered as a cosmetic cleanup.

Home imports a second ordered group: `home.css` → `home-ux.css` → `home-engine.css` → `home-redesign.css`. The final file contains later overrides; Home cannot be understood by reviewing a single stylesheet in isolation.

### 3.3 Current CSS inventory

The source tree contains 41 CSS files. The largest files are:

| File | Bytes | Audit significance |
|---|---:|---|
| `src/styles/mobile-tuning.css` | 78,659 | Mixed global/responsive/Home/overlay compatibility layer; highest cascade coupling |
| `src/features/stocktake-import/components/stocktake-import.css` | 66,247 | Large feature-owned workflow presentation; preserve feature ownership |
| `src/styles/theme.css` | 26,805 | Canonical token owner plus residual presentation selectors |
| `src/styles/home.css` | 23,139 | First Home cascade layer |
| `src/styles/login-experience.css` | 21,566 | Login-specific composition |
| `src/styles/home-ux.css` | 21,523 | Second Home cascade layer |
| `src/platform/shell/ShellModuleLibrary.css` | 14,673 | Shell-owned module library presentation |
| `src/styles/home-engine.css` | 12,429 | Home module/category and engine presentation |
| `src/shared/navigation/LiquidDock.css` | 12,066 | Mobile navigation material and interaction |
| `src/styles/home-redesign.css` | 12,033 | Final Home cascade/override layer |

These byte counts are source-file sizes from the Git tree, not compressed delivery size or runtime CSSOM measurements.

**Assessment:** The issue is not a lack of design foundations. It is the gap between semantic foundations and contextual composition, compounded by legacy cascade layers. Do not respond by adding a second global stylesheet, token namespace, component library or override layer.

## 4. Product presentation and platform ownership

### 4.1 App and authenticated Shell

- `App.tsx` owns authentication/session, employee identity, auth journey state, install/offline state, transition orchestration, camera release and PWA update-safety integration.
- `AuthenticatedAppShell.tsx` owns authenticated presentation composition and delegates platform resolution/presentation.
- `AuthenticatedShellPresentationRoot.tsx` establishes the platform-level authenticated frame.
- Pages/workflows are not the owners of app-wide identity/session or global navigation lifecycle.

**Design implication:** the persistent Shell, page canvas and page-specific content are separate composition layers. A new page design must not duplicate the Shell or reimplement its navigation lifecycle.

### 4.2 Desktop / Mobile / Tablet

- Home state/business workflow remains shared where the capability contract says it is shared.
- Desktop, Mobile and Tablet have separate Home presentation roots.
- Shell Navigation selects Desktop rail, Mobile dock or Tablet compatibility renderer.
- Tablet's compatibility surface is not proof of a fully approved Tablet experience.
- Platform capability policy is separate from responsive layout and must remain so.

**Design implication:** share business semantics and stable low-level primitives, not necessarily screen geometry. Mobile is not a squeezed desktop layout; desktop is not a stretched mobile card grid. Tablet requires explicit evaluation.

### 4.3 Home and Module Library

Home currently combines employee identity, hero/brand message, notifications/Spotlight, Home navigation, module library, search, calendar, activity and entry points to feature workflows/settings. The Home screen imports four ordered stylesheets.

The supplied screenshots show:
- Strong brand recognition and a clear red accent.
- A dark Hero region placed above a light content region.
- A large Module Library section with category cards and colored category identities.
- A floating bottom dock with a prominent central quick-action/search control.
- Notification presentation duplicated in a Hero summary and a separate popover.
- Category cards whose color, icon container, count badge, title, description, module chips and “open library” action compete for limited mobile space.
- The dock overlaps the visible lower card area by design, so safe content inset and scroll-end reachability are essential.
- Some text in the nested notification surface appears too low-contrast in the supplied screenshot; DS-03C addressed a related Spotlight nested-surface contrast defect in source, but this screenshot set is not post-fix physical-device evidence.

**Assessment:** Home currently has many strong elements, but their hierarchy is not sufficiently differentiated. Hero, notification panel, section heading, search, category cards and dock all compete for attention. The next design should decide which are primary, contextual and persistent instead of increasing decoration.

### 4.4 Login

The supplied Login screen uses a branded top introduction, large page statement, centered white login panel, employee code input, full-width primary action and a bottom internal-access/help bar. The keyboard-open capture changes the viewport substantially.

**Assessment:** Login is a focused authentication task, not a dashboard. Its composition should be evaluated around first-use clarity, returning-user recognition, numeric keyboard, short-height/keyboard-open viewport, safe-area and submit feedback. A large decorative hero is acceptable only if it does not displace the credential task or push the action out of reach.

### 4.5 Settings, alerts and contextual surfaces

Settings is currently presented as a centered modal/dialog with grouped update-center and scanner-settings entries. The Module Library category sheet uses a different overlay composition and displays a status line (“Đã triển khai”) with its own visual emphasis.

**Assessment:** These are different interaction semantics. A configuration hub, a category browser, a transient alert popover and a blocking confirmation must not be standardized into one generic modal/card. Choose dialog, sheet, popover, full-screen task or inline disclosure based on interruption, navigation depth, task continuity and viewport constraints.

### 4.6 Operational workspaces

| Workflow | Current source entry | Presentation responsibility / key constraint |
|---|---|---|
| Barcode Scanner | `BarcodeScanner.tsx`, scanner presentation CSS, shared scanner controls | Camera/viewfinder is an optical work surface; preserve inverse overlays, reticle visibility, camera lifecycle, focus and decode feedback |
| Scanner Preferences | `ScannerSettingsPanel.tsx`, `scanner-preferences.css` | Configuration task; controls, enabled/disabled states, sound/haptics feedback and local persistence |
| Stocktake | `StocktakeModule.tsx`, `StocktakePresentation.tsx`, `stocktake.css` | High-frequency operational task; zone context, scan/manual entry, quantity, review, persistence and export states |
| Stocktake Import | `StocktakeImportModule.tsx`, `StocktakeImportPresentation.tsx`, feature CSS | Multi-step data workflow; source file, parsing, preview, excluded/invalid rows, edits, zone actions, history, export and recovery |
| Inventory / Price & Cost | Current feature routes/contracts must be mapped before a page-level composition decision | Data workspace; distinguish lookup, comparison, filters, freshness, exceptions and dense tabular values. Do not invent a dashboard where a fast search/table is better |
| Activity / notifications | Home state and notification surfaces | Timeline/attention model; distinguish unread count, actionable alert, informational update and empty state |

Inventory/Price & Cost are business domains in the product scope; this audit does not claim their complete runtime screen implementation was inspected or that a future page composition has been selected.

## 5. Visual system findings

### PS01-F01 — Foundations exist; no coherent presentation grammar yet

**Evidence:** DS-01/02/03, Surface, Brand, Motion, Icon and navigation primitives exist. Feature pages still own separate composition and CSS.

**Assessment:** Tokens define values and meaning; they do not decide the composition, geometry, density, surface relationships or navigation appropriate to a task. RetailOS needs a presentation grammar above the tokens, not another palette or universal component template.

### PS01-F02 — Geometry and layout need role-based rules, not one card formula

**Evidence:** Home contains a Hero, category cards, chips, modal/sheet surfaces and a dock. Login is a centered task panel. Scanner is a camera viewport. Stocktake Import is a multi-step workspace.

**Assessment:** These page types require different layout primitives and density. Radius, card proportions, grid, alignment, padding and container width should be selected by semantic role and task, not copied uniformly from the reference.

### PS01-F03 — Surface/depth hierarchy is not sufficiently explicit

**Evidence:** Surface exposes six semantic variants; overlays and Dock have their own CSS/material treatment; Home includes dark/light and translucent nested surfaces.

**Assessment:** There is no single evidenced, app-wide surface composition contract that explains canvas → content → raised/interactive → overlay → inverse/optical context. The next phase should define surface relationships and depth cues while preserving intentional camera inverse surfaces and decorative treatments.

### PS01-F04 — Navigation, dock and quick action need clearer separation

**Evidence:** ShellNavigation routes to Desktop rail, Mobile dock or Tablet compatibility. Home defines four navigation destinations; a central visual search/quick-action control appears in the supplied mobile dock.

**Assessment:** Primary navigation, contextual navigation and quick actions should be separate concepts. The current central action should be assessed by task frequency and destination semantics; do not assume a center button is inherently required. Preserve direct interaction and safe-area/content reachability.

### PS01-F05 — Icon semantics are split across shared wrappers and direct feature usage

**Evidence:** `shared/icons/Icon.tsx` wraps a typed icon with shared size/stroke presets. Home has dedicated icon registries. HomeScreen also imports Lucide icons directly.

**Assessment:** The system has a shared icon foundation but no demonstrated universal adoption/role contract across all feature pages. A future audit should classify navigation, action, status, module identity, data type and decorative icons; it should not indiscriminately replace all Lucide usage.

### PS01-F06 — Typography roles exist; composition and responsive type rhythm remain contextual

**Evidence:** DS-01 defines Be Vietnam Pro and semantic type roles. The Login/Home screenshots show prominent headings and compact uppercase eyebrows, while operational views contain labels, status, numbers and long Vietnamese descriptions.

**Assessment:** Typography quality depends on hierarchy, line length, line-height, tracking, weight, wrapping and truncation in real Vietnamese content—not merely selecting a font or applying a token. Keep Be Vietnam Pro as the selected primary family; no new font selection is proposed.

### PS01-F07 — Spacing and density need task-specific contracts

**Evidence:** Home's two-column category grid, dock overlap, Login keyboard state, scanner camera controls and Import's dense data workspace have fundamentally different spatial requirements.

**Assessment:** A single “comfortable” spacing scale applied uniformly would either waste operational space or make discovery surfaces too dense. Define shared spacing primitives but allow page/workspace density profiles with explicit responsive behavior.

### PS01-F08 — Motion primitives exist; page-level choreography is not the same as motion tokens

**Evidence:** `motion.css` defines duration/easing/distance and page, sheet, button, card and icon behaviors. JRN-06 governs page transition/exit lifecycle separately.

**Assessment:** Motion must distinguish navigation travel, modal/sheet entrance, direct action feedback, state change and decorative motion. Avoid duplicate page transitions, input acknowledgement delays, motion that moves camera framing or data rows unexpectedly, and nonessential animation under reduced-motion/power-conserve.

### PS01-F09 — Buttons and controls require semantic role/state mapping

**Evidence:** Shared MotionButton and Surface exist, while features retain local controls and CSS. Login has a dominant submit button; Settings has list-entry actions; Stocktake and Import have dense action groups; Scanner has optical controls.

**Assessment:** Define primary/secondary/tertiary/destructive/quiet action roles and state coverage, but keep task-specific control layout. A primary action must not be styled solely by color; labels, icon placement, hit area, disabled/busy feedback and keyboard semantics matter.

### PS01-F10 — Overlay composition must follow interruption and task continuity

**Evidence:** UI_OVERLAY_ARCHITECTURE documents feature-owned content/close behavior and shared body-scroll-lock coordination. Current screenshots show Settings dialog, Module category sheet and notification popover.

**Assessment:** Modal vs sheet vs popover vs full-screen task is an information-architecture decision, not merely a visual variant. Preserve scroll-lock reference counting, focus/escape/return behavior, safe areas and exit-animation lifecycle.

### PS01-F11 — Global cascade is a material delivery risk

**Evidence:** 41 CSS files; 78,659-byte mobile-tuning.css; 66,247-byte Stocktake Import CSS; 26,805-byte theme.css; Home's four-file ordered cascade. Earlier CSS audits identify overlapping global/Home selectors and duplicate interaction/reduced-motion policies.

**Assessment:** Styling changes can be unintentionally overridden or affect unrelated pages. A new global override sheet or broad CSS consolidation would increase risk. Each next implementation slice needs source ownership, import/cascade trace and runtime evidence.

### PS01-F12 — The reference's palette/materials are not the target

**Evidence:** Owner explicitly requested to retain RetailOS palette and typography decisions while studying reference presentation techniques.

**Decision:** Do not copy the orange/yellow palette, health/fitness semantics, exact cards, typography or layouts. Use reference only as a source of compositional ideas. DS-01 Be Vietnam Pro and DS-02/03 semantic color roles remain the existing foundation.

## 6. Cross-cutting acceptance concerns

For every future page/presentation change, evaluate:
- Information hierarchy and task completion path.
- Geometry, spacing, density and responsive reflow.
- Surface pairing, foreground contrast, alpha compositing and focus visibility.
- Touch target size, safe areas, sticky/floating controls and keyboard-open behavior.
- Navigation destination identity, back/forward continuity and overlay exit lifecycle.
- Keyboard/focus order, accessible names, live status, reduced motion and non-color status cues.
- Empty, loading, partial, stale, offline, permission, error, success and recovery states.
- Long Vietnamese strings, variable employee/product names, large values and narrow viewports.
- Camera viewfinder/reticle visibility and scanner runtime invariants.
- CSS ownership/cascade and regression on unaffected features.
- Bundle, paint/compositing and low-end-device cost where the visual treatment adds layers/effects.

## 7. Documentation authority and consolidation

PS-01 becomes the current source-level audit and design-architecture map. It does not supersede the detailed authority of:
- `RETAILOS_PRODUCT_SKILL.md` — discovery, creative exploration, approval and delivery workflow.
- `DS_01_TYPOGRAPHY_BRAND.md` — font provenance and typography semantics.
- `DS_02_SEMANTIC_COLOR_SYSTEM.md` and `DS_03B_RESIDUAL_COLOR_AUDIT.md` — canonical color semantics and migration evidence.
- `SH-01_SHELL_PRESENTATION_OWNERSHIP.md` / `PLATFORM_CAPABILITY_MATRIX.md` — platform and Shell capability/presentation ownership.
- `COMPONENT_AND_PATTERN_GOVERNANCE.md` — shared vs feature-owned component lifecycle.
- `UI_OVERLAY_ARCHITECTURE.md` — overlay lifecycle and scroll lock.
- `JRN_06_SYSTEM_JOURNEY_ROADMAP.md` and JRN implementation records — navigation/exit/transition lifecycle.
- `AUDIT_03B_CSS_CASCADE_OWNERSHIP.md`, `AUDIT_03C_CSS_FOUNDATION_OWNERSHIP_POLICY.md`, `AUDIT_03E_CSS_OWNERSHIP_CLOSURE.md`, `CSS_01_CSS_OWNERSHIP_MIGRATION.md` — CSS ownership/cascade evidence and policy.
- `UI_UX_SCREEN_MAP.md`, `UI_UX_SCREEN_BLUEPRINTS.md`, feature/domain contracts — historical screen/behavior evidence; revalidate at current source before implementation.

Historical documents remain available as evidence. PS-01 does not rewrite their original baseline or turn an old proposal into current design authority. The documentation catalog and index route future work to the current authority.

## 8. Recommended next phases

| Phase | Scope | Required output |
|---|---|---|
| PS-02 — Presentation Grammar & Geometry | Define compositional rules, grid/container behavior, spacing/density profiles, radius/shape roles and responsive geometry | Proposed system grammar with examples; no global source migration |
| PS-03 — Surface, Depth & Effects | Define surface relationships, material/elevation/effect roles, contrast/compositing and performance guardrails | Surface/effect matrix and runtime prototypes |
| PS-04 — Navigation & Dock | Explore primary/contextual navigation, mobile dock, desktop rail, quick actions and contextual navigation | Platform-specific navigation concepts and behavior contracts |
| PS-05 — Typography & Icon Composition | Apply DS-01 roles to hierarchy, metrics, labels and identifiers; classify icon semantics/stroke/container behavior | Typography/icon composition guide, preserving current font |
| PS-06 — Page & Workflow Presentation | Create separate composition concepts for Login, Home, Library, Settings, Scanner, Stocktake, Import and data workspaces | Page-level blueprints and prototype(s) for owner review |
| PS-07 — Prototype & Runtime Evaluation | Browser/device evaluation of responsive layout, keyboard, safe area, focus, motion, contrast and performance | Evidence-backed selected direction(s) and explicit owner approval |
| PS-08 — Controlled Migration | Implement approved page slices with regression and rollback boundaries | Source changes, CI, visual and device acceptance |

The sequence is dependency-oriented but may be revised by evidence. Do not create an implementation PR for substantial visual redesign until the relevant concept is owner-approved.

## 9. PS-01 conclusion

**Audit result:** the design foundation is real and merged, but it does not yet provide a complete presentation grammar across all RetailOS workflows. The most material gap is contextual composition: how geometry, surface, navigation, typography, spacing, controls and motion work together for each task.

**Recommended direction:** build a coherent presentation system that standardizes semantics and quality guardrails while allowing page/workflow-specific compositions. Preserve DS-01/02/03, platform ownership, feature lifecycle and current technical contracts. Use the reference as compositional inspiration only.

**No source implementation, creative selection, Dark runtime activation, CSS consolidation, dependency change, merge or production promotion is authorized by this audit.**


## 10. Follow-up phase record

PS-02 Presentation Grammar & Geometry and PS-03 Surface, Depth & Effects are documented in the adjacent phase records and integrated into one review branch. Both reuse existing foundations; neither changes the source baseline or supersedes this audit's evidence limits.
