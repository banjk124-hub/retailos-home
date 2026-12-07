# DS-03A — Foundation Audit & Findings

**Audit target:** DEV repository `banjk124-hub/retailos-home`  
**Audit ref:** `main` (source inspected during 2026-12-07 session)  
**Workstream branch:** `ui/retailos-design-foundation`  
**Scope:** global design foundation, theme runtime, typography, surface primitives, navigation presentation, motion/performance hooks and Home CSS composition.  
**Status:** Source audit baseline captured; full-repository selector/icon scan and browser evidence remain open. This is not a claim that every UI component has been exhaustively audited.

## 1. Executive assessment

RetailOS already contains meaningful design-system and adaptive-shell foundations. The main problem is not absence of tokens or components; it is **fragmented ownership and a gap between declared design capability and runtime behavior**.

The current repository has:
- A substantial semantic palette and a dark token override in `src/styles/theme.css`.
- Role-oriented typography tokens, but all primary text roles resolve to the same Be Vietnam Pro family.
- Desktop/Mobile/Tablet navigation renderers behind a shared navigation contract.
- A shared application entry point and shell navigation registration.
- A semantic `Surface` primitive, but its default treatment is a bordered, elevated panel.
- Multiple global CSS files with overlapping responsive and interaction rules.
- A mobile-tuning stylesheet of 1,591 lines containing repeated and contradictory generations of responsive overrides.
- A theme hook that currently forces the root theme to light and removes a former appearance preference key, so the declared dark palette is not currently a user-selectable runtime theme through this hook.

**Conclusion:** do not start DS-03B by changing colors or adding a new stylesheet. First define ownership, runtime theme behavior, token roles, component contracts and the CSS migration baseline.

## 2. Architecture and ownership map

| Concern | Current source | Audit finding | Direction |
|---|---|---|---|
| App entry | `src/main.tsx`, `src/App.tsx` | One React application entry; global CSS is imported centrally in main and feature CSS from feature components | Preserve one runtime; document global vs feature ownership |
| Theme tokens | `src/styles/theme.css` | 503 lines; canonical semantic roles coexist with legacy aliases | Establish semantic source of truth and alias migration map |
| Appearance runtime | `src/shared/hooks/useAdaptiveAppearance.ts` | Forces `data-theme=light`, removes `retailos.appearance.v1`; no theme selection contract here | Separate theme preference from power/motion adaptation |
| Global responsive | `src/styles/responsive.css` | Legacy Home selectors and hard-coded responsive compositions coexist | Retire only after selector ownership and route parity |
| Global mobile tuning | `src/styles/mobile-tuning.css` | 1,591 lines; repeated media blocks and overrides for the same selectors | Split by ownership only when migration plan is ready; no new override file |
| Interaction | `src/styles/interactions.css` | Global button transitions and compact-prototype typography overrides | Align with component-level interaction contract |
| Adaptive appearance | `src/styles/adaptive-appearance.css` | Repeats tap/target/width rules also present elsewhere | Consolidate with responsive and motion ownership |
| Performance | `src/styles/performance.css` | Alters surfaces/shadows on coarse pointers | Move responsive appearance decisions to presentation owner |
| Native experience | `src/styles/native-experience.css` | Contains button system, authenticated scene and additional modal/surface overrides | Separate reusable primitive styles from scene-specific composition |
| Brand | `src/shared/brand/brand.css` | Owns brand lockup, mark and background mark motion | Keep brand identity isolated from generic UI components |
| Motion | `src/shared/motion/motion.css` | Shared motion system is imported centrally | Preserve; align usage to semantic interaction roles and power modes |
| Navigation | `src/shared/navigation/*`, `src/platform/shell/shellNavigationContext.tsx` | Shared registration with platform renderers already exists | Keep shared destination/behavior contract; redesign composition without duplicating routing |
| Surface | `src/shared/components/surface/Surface.tsx`, `surface.css` | Generic Surface defaults to border + panel + elevation | Default should be neutral; opt into border/elevation only by semantic role |
| Icons | `src/shared/icons/*`, Lucide imports | Registry exists for departments, but feature code also imports Lucide directly | Establish shared icon policy and gradually consolidate repeated domain icons |
| Home | `src/features/home/HomeScreen.tsx` plus feature styles | Large component (700 lines at audited ref) and multiple style imports | Extract presentation by composition, not business logic; separate Home from App Space |
| Module catalog | `src/features/home/moduleRegistry.ts` | Fixed groups and module metadata; not a general app catalog | Keep as compatibility adapter until App Space model is defined |

### CSS import sequence observed

Global imports in `src/main.tsx`:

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

Home imports, in `HomeScreen.tsx` (corrected against the CSS-01 import-owner map):

1. `home.css`
2. `home-ux.css`
3. `home-engine.css`
4. `home-redesign.css`

CSS import order is therefore a real runtime dependency. Do not reorder imports or delete a stylesheet until the selectors it owns have been migrated and visual/functional parity has been checked.

## 3. Token audit

### 3.1 Existing strengths

`theme.css` includes:
- Brand roles: primary, strong, subtle, ink and muted.
- Text roles: primary, secondary, muted, inverse.
- Surface roles: canvas, panel, raised, subtle, inverse, input and spotlight.
- Border roles: subtle, strong and inverse.
- Status roles: success, info, warning, danger and neutral.
- Department identity roles and module-group tints.
- Data-viz roles: positive, negative, caution, info, comparison and neutral.
- Typography roles: family, size, weight, line-height, letter spacing and tabular data.
- Spacing aliases, radii, elevation and focus tokens.
- A dark token override block under `:root[data-theme="dark"]`.

This is a useful semantic base. Do not replace it wholesale.

### 3.2 Consolidation risks

The same file declares legacy and canonical names together, including:
- `--brand-color-*` and `--color-brand-*`
- `--text-*` and `--color-text-*`
- `--surface-*` and `--color-surface-*`
- `--color-success/warning/error/info` and `--color-status-*`
- multiple overlapping font-size and font-weight scales
- `--focus-ring-*` and `--focus-outline-*`

Some aliases are intentionally retained for compatibility. They must not be removed based only on naming similarity. DS-03B needs a consumer inventory and an explicit deprecation table (alias → canonical role → consumer count → removal gate).

### 3.3 60/30/10 composition rule

Treat 60/30/10 as a visual hierarchy guideline, not a literal pixel-count rule:
- **60 — Foundation:** dominant canvas and neutral working surfaces.
- **30 — Supporting structure:** secondary panels, grouped information, separators and quiet tonal areas.
- **10 — Accent:** brand red, key actions, selected states and semantic emphasis.

Status colors (success/warning/danger/info) communicate meaning and must not be used as decorative accent quota. Department colors identify business domains and must not be confused with status.

### 3.4 Theme runtime gap — high priority

Observed in `useAdaptiveAppearance.ts`:
- The hook writes `document.documentElement.dataset.theme = 'light'`.
- It removes `retailos.appearance.v1` from local storage.
- It separately derives `data-power-mode` from reduced-motion, battery and constrained-device signals.

Therefore the dark palette in `theme.css` is present as CSS data but the current hook forces light at runtime. This is a code-evidence finding, not a proposal to restore the old storage key. DS-03B must define a deliberate theme preference contract (system/light/dark if product-approved), persistence, initial no-flash application, cross-tab behavior if required, and safe fallback. Power mode and theme preference must remain separate concerns.

## 4. Typography audit

- Font assets currently imported centrally are Be Vietnam Pro weights 400, 500, 600, 700, 800 and 900, with both Latin and Vietnamese subsets.
- `--font-family-display`, `--font-family-ui`, `--font-family-reading` all resolve to `--font-family-brand`; `--font-family-data` resolves to UI.
- Role tokens exist for display, page title, section title, component title, body, description, label, metadata, metric, table and code.
- The design system therefore has **role differentiation but not yet typographic family differentiation**.

DS-03B decision criteria:
1. Keep Vietnamese glyph coverage and font loading reliable.
2. Define display/editorial, UI/body, reading and numeric/data roles only where the visual or functional gain is measurable.
3. Do not add multiple font families merely for variety; validate readability, file size, rendering and numeric alignment.
4. Use tabular numerals for stock, price, quantity, date, code and KPI values.
5. Define minimum sizes by context and viewport; eliminate legacy 6–8px body/metadata text where it harms legibility.

## 5. Color and appearance audit

- Light palette uses warm-neutral canvas `#F6F5F2`, white panel, dark ink and RetailOS red.
- Dark palette is defined with deep blue-grey surfaces and softened semantic foreground colors.
- Department and data-viz colors are separated conceptually.
- Authenticated scene styling is restrained compared with the earlier decorative background, but legacy global selectors still introduce radial gradients and other decorative effects.

Open checks:
- Contrast matrix for all text/surface/status combinations in both themes.
- Color-blind-safe distinctions for operational states and charts.
- Verify all semantic roles have light/dark values or intentional invariant values.
- Check raw hard-coded colors in components and stylesheets.
- Check mixed light/dark compositions for contrast, not merely token existence.

## 6. Surface and component audit

### Current Surface behavior

`Surface` supports `panel`, `control`, `raised`, `floating`, `inverse`, `brand`. The base `.surface` applies border, inherited radius, panel background and elevation-1. This makes a border/elevation treatment the default even when a component only needs semantic grouping.

### Proposed component contract (to implement in DS-03B)

- **Canvas:** page/workspace background; normally no border, no card wrapper.
- **Section/group:** hierarchy via spacing, typography and optional separator; no automatic panel.
- **Panel:** bounded region only when content needs grouping or independent state.
- **Raised:** transient/high-priority content that must sit above its parent.
- **Floating:** overlay/popover/dialog surfaces only; never a default page container.
- **Control:** input/control background with clear focus, disabled, invalid and selected states.
- **Inverse/spotlight:** intentional contrast region for key operational information.
- **Brand:** reserved for primary action or branded identity, not a generic card color.

Avoid wrapping every component in Surface. Border and shadow are optional semantic affordances, not default decoration.

## 7. Focus, interaction and feedback audit

Observed:
- `theme.css` globally assigns a 3px red outline plus a 4px ring shadow to focus-visible controls.
- `base.css` also defines a focus outline.
- `Surface` adds a focus-within border and shadow.
- Desktop navigation has a separate hard-coded 3px outline.
- LiquidDock sets an outline and then overrides its offset.
- Buttons receive global active scale transforms from several stylesheets.

Design requirement:
- Focus must remain clearly visible to keyboard users and meet contrast/visibility requirements; do not simply remove outlines.
- Replace the harsh default red box with a controlled focus treatment: tonal surface, subtle elevation/edge cue and a clear focus indicator that remains detectable against both themes.
- Keep hover, active, selected, disabled, loading, success, warning and error visually distinct.
- Feedback must describe the actual operation state (for example queued, processing, completed, partial, unavailable, failed); never imply success merely because a click occurred.
- Avoid global active transforms that conflict with feature-specific interaction or scanner controls.
- Ensure touch targets, keyboard navigation, escape handling, focus return and screen-reader labels.

## 8. Responsive and adaptive presentation audit

### Existing architecture worth preserving

- `ShellNavigation` selects Desktop, Mobile or Tablet renderer from a shared navigation contract.
- `shellNavigationContext.tsx` registers page-owned navigation and resolves the active page from the journey controller.
- `platformCapabilities.ts` separates capability availability from visual presentation.
- App and page lifecycle remain shared.

### Current gaps

- Home is a single large component with shared markup and multiple responsive CSS layers.
- Desktop navigation is currently a fixed vertical rail (84px); Mobile uses a bottom dock. This is not yet proof that the intended future desktop/mobile composition has been implemented.
- The user's product direction is not “desktop shrunk to mobile”: Desktop needs its own operational overview, multi-region data and efficient keyboard/mouse workflows; Mobile needs compact high-priority information and touch-first workflows.
- The exact Home navigation geometry and module/app discovery affordance must be settled in UI-01B/02 design review, not inferred from the current component.

### Required viewport evidence

At minimum:
- Mobile: 360px, 390px, 430px widths; portrait and safe-area behavior.
- Tablet: representative 768px and 1024px, but only after explicit tablet product/capability decision.
- Desktop: 1280px and 1440px, plus a shorter viewport height.
- Verify keyboard open/closed, scrolling, sticky/persistent navigation, overlays, page transitions and focus return.
- Verify actual iOS Safari/PWA and Android browser behavior for safe areas, viewport units, keyboard, install mode and camera where relevant.

## 9. Motion and performance audit

Strengths:
- Shared motion package exists.
- Reduced-motion CSS handling exists in several global and feature files.
- Power mode is derived from reduced motion, low battery and constrained hardware.

Risks:
- Motion and active-state rules are repeated across global CSS, native-experience CSS and navigation styles.
- `useAdaptiveAppearance` combines preference detection and power-mode derivation in one hook; theme selection should be a separate concern.
- Device APIs such as Battery Status are not consistently available; the current hook gracefully treats unsupported API as no battery signal.
- Need performance budgets and device QA; “animation exists” is not a quality metric.

Policy:
- Motion should communicate state change, spatial continuity or action acknowledgement.
- Avoid perpetual decorative animation in operational screens.
- Reduced motion and conserve mode must suppress nonessential motion.
- Prioritize immediate feedback and perceived performance, not animation density.

## 10. Iconography audit

- `Icon.tsx` wraps a typed React SVG icon component.
- `icon.registry.ts` currently maps department icons to Lucide icons.
- Home and navigation import Lucide icons directly in several places; this is not automatically wrong, but repeated business meanings should have one registry mapping.
- Product policy: use SVG/vector iconography; no emoji used as UI icons.
- Audit still required: repository-wide emoji scan, icon duplication map, size/stroke presets, semantic meaning, filled/outline consistency and accessibility labels.

## 11. Home and App Space boundary

Home is the operational workspace:
- operational context and priority signals
- snapshot freshness/offline state
- calendar or shift context when useful
- quick search/lookup and high-frequency actions
- recent activity or task continuity
- direct route into operational workflows

App Space is discovery and launch:
- Tools
- Applications
- Connected Services
- readiness/lifecycle/capability metadata
- installed/on-demand experiences when supported by a later runtime contract

Do not turn Home into a catalog page, and do not force every Home action into App Space. Keep the current module registry as a compatibility source until the replacement catalog contract is designed.

## 12. Prioritized findings

| ID | Severity | Finding | Required action |
|---|---|---|---|
| F-01 | Critical | Dark token palette exists but appearance hook forces light | Define and implement explicit theme runtime contract before dark-theme acceptance |
| F-02 | High | Global CSS ownership and precedence are fragmented | Produce selector/import inventory and migration map |
| F-03 | High | Mobile tuning has repeated generations of overrides | Consolidate by owner after parity baseline; do not add override layer |
| F-04 | High | Home component and CSS are tightly coupled | Design adaptive Home composition sharing domain logic |
| F-05 | High | Default Surface always borders and elevates | Make surface treatment role-specific |
| F-06 | Medium | Typography roles resolve to one family | Define intentional type roles and validate Vietnamese/data legibility |
| F-07 | Medium | Focus rules are duplicated and visually heavy | Define one accessible focus contract |
| F-08 | Medium | Motion/active feedback rules overlap | One owner per interaction behavior |
| F-09 | Medium | Icon registry is partial | Inventory and consolidate domain icon semantics |
| F-10 | Medium | Fixed module registry assumes one catalog type | Define App Space contract; defer runtime implementation |

## 13. DS-03A completion checklist

- [x] Inspect central CSS import order.
- [x] Inspect semantic theme tokens and dark token override.
- [x] Inspect theme/power-mode runtime hook.
- [x] Inspect Surface primitive and CSS behavior.
- [x] Inspect icon wrapper and department registry.
- [x] Inspect shared navigation renderers and registration architecture.
- [x] Inspect Home component and its current CSS ownership.
- [ ] Complete repository-wide selector/import ownership inventory.
- [ ] Complete token consumer/deprecation map.
- [ ] Complete repository-wide emoji/icon inventory.
- [ ] Complete focus/feedback state inventory across shared components and representative features.
- [ ] Run contrast checks for all semantic roles in both themes.
- [ ] Capture Desktop/Mobile browser screenshots and interaction evidence.
- [ ] Validate iOS Safari/PWA and Android behavior.
- [ ] Review all findings with user and freeze DS-03B implementation contract.

DS-03A is **not complete** until the unchecked evidence items are either completed or explicitly waived with rationale. This document is a reliable starting baseline, not a false completion declaration.

## 14. Next execution sequence

1. Complete CSS ownership inventory and identify selectors by owner (global foundation, shell, Home, shared overlays, feature page).
2. Produce token alias and consumer inventory; identify raw color/font/spacing values.
3. Produce icon/emoji and interactive-state inventory.
4. Create visual baseline at agreed viewport sizes and theme states.
5. Review the findings and freeze DS-03B scope.
6. Implement Foundation incrementally, then UI-01B Shell, then UI-02 Home, then UI-03 App Space.

No production changes, PR merge, mass CSS deletion or feature-page migration is authorized by this audit.


## 15. Additional Shell navigation finding

A previously accepted product direction requires:
- Desktop: full-width navigation composition, not a narrow fixed left rail as the final design.
- Mobile: two distinct corner-anchored docks for Home and module/App Space access, not one crowded bottom dock.

Current source evidence:
- `DesktopShellNavigation.css` fixes navigation to the left edge at 84px and adds 96px left padding to the authenticated app.
- `MobileShellNavigation.css` positions a single shared `LiquidDock` at the bottom center.
- The shared navigation registration and destination contract in `shellNavigationContext.tsx` remains reusable.

This is a **presentation mismatch**, not a reason to replace navigation routing or duplicate the Shell. UI-01B must redesign the presentation and verify route parity, overlay suppression, keyboard focus, active states and mobile touch behavior. The accepted direction is also recorded as D-009 in the UI/UX decision log.

## 16. Audit boundary and evidence confidence

This pass directly inspected the named source files and their contents at DEV `main`. It did not yet run a repository-wide AST/CSS parser or enumerate every selector consumer. Therefore:
- File sizes, import order, named declarations and directly observed runtime assignments are source-backed.
- Statements about overlap/fragmentation are evidence-based findings from inspected files, but exact duplicate-selector counts and complete consumer lists remain unmeasured.
- No contrast report, automated emoji scan, screenshot baseline or device QA has been produced yet.
- Do not treat this audit as an exhaustive repository-wide certification until the unchecked DS-03A checklist is completed.


## 17. Reconciliation with prior RetailOS audits

The first DS-03A draft did not fully reconcile earlier work already present in the repository. These records are now upstream evidence and must not be duplicated or contradicted:

- docs/ai-context/DS_00_DESIGN_SYSTEM_SOURCE_AUDIT.md — prior design-system source inventory and evidence boundary.
- docs/ai-context/CSS_01_CSS_OWNERSHIP_MIGRATION.md — 34-file ownership/import inventory, CSS-01B selector-consumer classification, bounded retirement history and retained-selector safety boundary.
- docs/ai-context/AUDIT_03_CSS_DESIGN_FOUNDATION.md and its 03C/03D/03E addenda — token authority, selector ownership and cascade policy.
- docs/ai-context/DS_01_TYPOGRAPHY_BRAND.md and docs/ai-context/DS_02_SEMANTIC_COLOR_SYSTEM.md — accepted Be Vietnam Pro and Warm Neutral / Deep Ink / Retail Red / Cool Accents foundation. DS-03A audits current consumers and residual gaps; it does not reopen accepted choices without measured evidence.
- docs/ai-context/PS_05_TYPOGRAPHY_ICON_COMPOSITION.md — typography hierarchy, Vietnamese retail content, numeric/identifier treatment, icon semantics and accessibility.
- docs/ai-context/PS_08_HOME_SOURCE_AUDIT.md — Home-specific ownership and import/cascade evidence.

**Reconciliation rule:** earlier audit records are evidence with their own exact baseline and date, not automatic proof of the current main commit. Revalidate relevant source at the declared audit ref before carrying historical classifications forward. CSS-01B legacy selector classifications do not authorize selector deletion in this workstream.

### 17.1 Current source baseline

- DEV main: 732fdba74c1f5f63595ad683edd3bcab90e8bde2.
- ui/retailos-design-foundation compares as 11 commits ahead, 0 behind; merge base is the same main SHA.
- DS-03A branch remains documentation-only; no runtime source was changed by this workstream.
- Home CSS order is home.css → home-ux.css → home-engine.css → home-redesign.css. The earlier draft listed the final two in reverse order; corrected here.
- All 34 stylesheet paths listed in CSS-01 were fetched from current main during this continuation pass.

### 17.2 Current-main CSS inventory refresh

Measurements below were taken by fetching each of the 34 paths listed in CSS-01 from main at 732fdba74c1f5f63595ad683edd3bcab90e8bde2. “Characters” means the fetched decoded source-string length, not UTF-8 byte count, compressed bundle size, CSSOM size or performance metric. Line counts are newline-split source counts.

| CSS path | Lines | Source characters |
|---|---:|---:|
| src/styles/base.css | 4 | 1,477 |
| src/styles/theme.css | 503 | 25,108 |
| src/styles/interactions.css | 43 | 1,405 |
| src/styles/responsive.css | 8 | 5,194 |
| src/styles/mobile-tuning.css | 1,591 | 49,280 |
| src/styles/performance.css | 40 | 775 |
| src/styles/adaptive-appearance.css | 96 | 3,075 |
| src/styles/native-experience.css | 351 | 9,393 |
| src/styles/auth-journey.css | 105 | 3,281 |
| src/styles/login-experience.css | 555 | 16,363 |
| src/styles/login-compact-landscape.css | 146 | 2,852 |
| src/styles/home.css | 7 | 17,866 |
| src/styles/home-ux.css | 423 | 13,144 |
| src/styles/home-engine.css | 233 | 17,455 |
| src/styles/home-redesign.css | 247 | 7,830 |
| src/platform/home/presentations/DesktopHomePresentation.css | 2 | 56 |
| src/platform/home/presentations/MobileHomePresentation.css | 2 | 55 |
| src/platform/home/presentations/TabletHomeCompatibilityPresentation.css | 2 | 55 |
| src/shared/navigation/DesktopShellNavigation.css | 132 | 4,912 |
| src/shared/navigation/MobileShellNavigation.css | 12 | 620 |
| src/shared/navigation/TabletShellNavigation.css | 100 | 3,892 |
| src/shared/navigation/LiquidDock.css | 316 | 8,847 |
| src/shared/brand/brand.css | 213 | 5,482 |
| src/shared/motion/motion.css | 349 | 11,112 |
| src/shared/components/surface/surface.css | 58 | 2,361 |
| src/shared/pwa/pwa-update-prompt.css | 122 | 11,989 |
| src/styles/settings-dialog.css | 60 | 2,307 |
| src/styles/settings-hub.css | 58 | 2,267 |
| src/styles/scanner-preferences.css | 40 | 4,436 |
| src/features/scanner/barcode-scanner-presentation.css | 180 | 5,214 |
| src/features/scanner/scanner-shared-controls.css | 26 | 640 |
| src/features/stocktake/components/stocktake-scanner-presentation.css | 131 | 6,770 |
| src/features/stocktake/components/stocktake.css | 112 | 12,279 |
| src/features/stocktake-import/components/stocktake-import.css | 1,114 | 66,245 |

**Current-main totals:** 34/34 paths fetched; 324,037 source characters. Largest owners are Stocktake Import (66,245 / 1,114 lines), global mobile tuning (49,280 / 1,591), theme (25,108 / 503), Home base (17,866 / 7 newline-split lines), Home engine (17,455 / 233) and Login (16,363 / 555). The low line count of compact CSS files does not imply low selector complexity.

This refresh supersedes older file-size figures only for this exact current-main snapshot. It does not change CSS-01 ownership policy or justify moving/deleting any stylesheet.

### 17.3 What prior audits already establish

- CSS-01 supplies the 34-path import-owner inventory and static mapping for high-risk global/Home selector families, including the rule that grouped selectors, pseudo-states, media queries, generated class names and portal content must be checked before retirement.
- CSS-01 records bounded legacy Login selector retirement and .mobile-nav / .mobile-nav-icon history. Remaining legacy groups were retained because safe block isolation was not proven. DS-03A does not reopen their deletion.
- AUDIT-03 records canonical token ownership and the requirement to retain compatibility aliases until consumers are migrated.
- DS-01 and DS-02 provide accepted font and semantic color foundations. Remaining work is consumer coverage, real pair contrast, mixed/invariant roles and current feature exceptions.
- PS-05 defines icon semantics and accessibility policy. The outstanding task is an exhaustive current-source inventory of emoji/Unicode and icon consumers, not a new icon-family decision.

### 17.4 Current-main CSS risk interpretation

- mobile-tuning.css remains a large global mixed-ownership override layer; 1,591 lines / 49,280 source characters are confirmed at current main. Repeated media blocks do not prove each repeated selector is redundant.
- stocktake-import.css is the largest individual stylesheet by source characters but remains feature-owned and lazy-feature scoped. Size alone is not a reason to split or globalize it.
- Home's four CSS files are ordered and imported from its feature entry. Their order is a cascade contract.
- Platform Home root stylesheets remain tiny root markers; their existence does not prove substantial Desktop/Mobile feature CSS migration.
- Static inventory does not reveal Vite-emitted CSS chunks or runtime cascade winners. Those require a built artifact and browser evidence.

## 18. DS-03A remaining evidence ledger (updated)

| Audit domain | Current evidence | Status | Remaining requirement |
|---|---|---|---|
| Main/branch baseline | main 732fdba; branch +11 / -0 | Verified | Recheck before final closeout |
| CSS file inventory | All 34 CSS-01 paths fetched from current main; current source lengths recorded | Verified static inventory | Emitted chunk map remains separate |
| CSS import ownership | CSS-01 import-owner map and current source review | Verified source map | Runtime chunk composition only if import boundaries change |
| Selector/consumer ownership | CSS-01B maps primary global/Home/Login/navigation families and retained unknown groups | Partially verified | Refresh current-ref map including dynamic classes, pseudo states, portals, tests and generated markup |
| Cascade winner map | Import order, grouped selector and breakpoint dependencies documented | Partially verified | Computed-style trace by viewport and representative state |
| Token alias/deprecation | DS-00/AUDIT-03/DS-02 establish semantic authority and compatibility policy | Partially verified | Current-main declaration → canonical role → consumer → alias → removal-gate matrix |
| Typography | DS-01 + PS-05 role contract; current theme roles inspected | Partially verified | Current consumer scan, small-text/line-height audit, Vietnamese and tabular numeric rendered review |
| Color/status | DS-02 semantic Light/Dark/Hybrid roles and current theme declarations | Partially verified | Pairwise contrast matrix for actual role combinations and feature states |
| Icon/emoji | PS-05 contract and current code search confirms registry plus direct Lucide imports | Partially verified | Full current-source emoji/Unicode scan; icon consumer map and decorative-vs-semantic classification |
| Component interaction states | Current search confirms representative loading, busy, invalid, alert/error and navigation focus contracts | Partially verified | State matrix across shared controls, Home, Login, Scanner, Stocktake, Import, Settings and PWA Update |
| Motion/power behavior | Shared Motion and adaptive hook exist; reduced-motion/power selectors span multiple owners | Partially verified | Consumer/state matrix and browser emulation; Battery API support varies |
| Browser visual baseline | Historical Chromium/Playwright CI artifacts are referenced by prior workstreams | Not verified for this DS-03A audit ref | Retrieve exact current-head artifacts/screenshots and inspect representative screens/states |
| Physical device acceptance | Prior audits leave iOS Safari/PWA and Android open | Open | Real iPhone/iOS PWA and Android browser/device validation |
| DS-03B freeze | Audit and decision log exist | Open | Resolve findings, approve scope and record owner gate |

**No-completion rule:** DS-03A remains open until each row is supported by current-ref evidence or explicitly waived by the owner with the consequence recorded. No source/CSS change, PR merge, deployment or PROD action is part of this audit.

## 19. Corrected next execution order

1. Complete current-ref selector and dynamic-class consumer inventory using CSS-01B as baseline; do not repeat already documented historical migrations.
2. Build token declaration → canonical role → current consumer → legacy alias → removal-gate matrix.
3. Complete emoji/Unicode and icon semantic/accessibility inventory.
4. Complete shared/feature interaction-state matrix, including empty, offline, partial and retry states.
5. Produce role-pair contrast report for Light and Dark token sets; distinguish static calculations from rendered compositing.
6. Retrieve and inspect current-head browser artifacts or run the existing browser suite where available.
7. Record physical-device validation as open unless actually performed on iOS Safari/PWA and Android.
8. Review consolidated findings and freeze DS-03B acceptance criteria with the owner.



## 20. Design Foundation automated contract — current source inspection

Inspected scripts/test-design-foundation-contract.mjs on current main at 732fdba74c1f5f63595ad683edd3bcab90e8bde2. This is a substantial existing acceptance harness and must be treated as primary evidence rather than replaced with a parallel checklist.

### 20.1 Coverage already encoded

The script statically reads a broad but explicit set of files and asserts:
- Required canonical brand, text, surface, border, status, control, selection, category, module-group, typography, spacing, radius, elevation, focus and layout tokens.
- Selected Light foreground/background contrast pairs at 4.5:1, category/module icon contrast at 3:1, focus outline contrast at 3:1, and status alpha compositing on selected base surfaces.
- Selected Dark semantic pairs at 4.5:1, dark status alpha compositing, selection pairs, cyan module identity, enabled-control accent and Hybrid spotlight foreground pairs.
- Legacy alias preservation for --text-muted → --color-text-tertiary, with an explicit assertion that tertiary is below 4.5:1 and must not be treated as normal-text AA muted copy.
- Semantic status/category separation; Surface variants, native element semantics, prop forwarding, hover/active/focus-within, disabled/ARIA-disabled, explicit error state and reduced-motion behavior.
- Retired Glass APIs/tokens and all backdrop-filter declarations are forbidden in scanned src files.
- Be Vietnam Pro version pin, Latin/Vietnamese weights 400–900, OFL license parity, no Google-hosted runtime font dependency, code-family role and tabular numeral token.
- A selected finite set of numeric typography consumer files must use the shared tabular-number role.
- Development-only Typography Specimen and selected Home, Shell, Login, Settings, Scanner, Stocktake Import and Journey semantic-role consumers.

### 20.2 Coverage limits

1. Contrast pairs are deliberately selected; they do not enumerate every actual text/surface/status pairing across every feature, alpha compositing, gradient, image, disabled, hover, selected, focus and mixed-theme composition.
2. Most consumer assertions use includes() on a finite hard-coded file list. They do not prove all source consumers use canonical tokens.
3. The source walk scans CSS/TS/TSX for retired Glass and backdrop-filter patterns, but is not a general token-consumer inventory or emoji/Unicode pictograph classification.
4. The numeric consumer list is explicit and finite; passing it does not prove every operational numeric value uses tabular numerals.
5. Existence of the dark token block and valid dark pairs does not prove runtime user selection, system preference handling or application of the dark dataset.
6. Static assertions do not prove computed-style winners, keyboard traversal, touch geometry, focus return, screen-reader output, real data wrapping or physical-device behavior.
7. The test source was inspected but not executed in this session. No pass/fail claim is made for current main or the DS-03A branch.

### 20.3 Additional confirmed findings

- The test explicitly preserves --color-text-tertiary: #918890 as a compatibility role and asserts its contrast on white is below 4.5:1. This is intentional historical compatibility, not a normal body-text role. Consumer inventory must identify every use and prevent silent substitution for accessible muted body copy.
- settings-hub.css contains an 8px font-size rule for a scanner-settings metadata/status-like label. This is a concrete legibility candidate requiring component/context review; it is not sufficient evidence by itself to change size without identifying the exact element and density purpose.
- DS-01 explicitly calls for cold offline, warm cache, failed font fetch and layout-shift verification. These remain distinct from static font-package/asset/license assertions.
- DS-02 explicitly says it is not a claim of complete app-wide color migration or Dark runtime completion.
- PS-08 contains the more detailed Home same-document CSS leakage and matched-rule acceptance plan, including Login → Home lazy CSS load → Logout → Login, computed-style targets and platform states. Reuse this as the Home runtime basis.

## 21. Interaction-state evidence — initial current-source sample

| State/behavior | Current evidence sample | Audit interpretation |
|---|---|---|
| Loading / busy | Login submit, first password change, Journey Page host, Home module lazy boundary, Stocktake, Stocktake Import | Explicit busy feedback exists in representative flows; verify consistency and lifecycle across feature boundaries |
| Success | Login feedback and PWA staged/deferred status | Existing success/status roles; verify persistence, announcement and truthful completion |
| Error / alert | Login, AppErrorBoundary, Journey unavailable/transition error, Home push setup, Settings Update Center, PWA Update Prompt, Scanner | Multiple feature-owned error presentations; verify recovery/retry/close/focus behavior and duplicate announcements |
| Invalid | Login input and Surface error selector | Native aria-invalid and visual state exist in Login; other form owners remain to inventory |
| Disabled | LiquidDock, Desktop/Tablet navigation and Surface | Shared disabled semantics exist; verify contrast and discoverability, not opacity alone |
| Empty | Home notification empty/partial message | Some explicit empty/partial messaging exists; no complete cross-feature standard proven |
| Offline / stale | App network/session handling and snapshot notice behavior; acceptance checklist requires stale/offline states | Business-level offline behavior exists, visible presentation coverage not exhaustively mapped |
| Partial | Home snapshot notification partial state and warning semantic surface | At least one explicit partial state exists; map all partial-success workflows separately |
| Retry | Scanner retry, auth validation retry, PWA release staging retry contract | Retry is feature-specific; ensure it is safe and communicates the real recovery path |

This is a sample of source-confirmed state patterns, not a complete component matrix. Remaining audit must enumerate no-result, stale, conflict, cancelled, permission-denied, unavailable, queued, processing, completed, partial and retryable/non-retryable failures where applicable.

## 22. Current-main search evidence and limits

GitHub code search against default branch returned current examples for aria-busy, aria-invalid, aria-disabled, role=status, role=alert, prefers-reduced-motion, direct lucide-react imports and an 8px metadata rule.
- Direct Lucide imports coexist with the shared Icon/MotionIcon wrapper and registries in Login, Home, Shell and feature components. This is not inherently a defect; audit semantic meaning, decorative/interactive status, label ownership and repeated domain meaning before proposing consolidation.
- Searches for exact emoji glyphs (🔥, 📦, ✨) returned no matching code results. This is not proof of zero emoji: GitHub indexing and Unicode normalization can omit matches. A full local Unicode-property scan or equivalent complete repository scan remains required.
- Search for broad terms such as offline returns runtime logic and documentation; phrase matches are not state coverage inventory.
- Current GitHub search covers default branch, not branch-only changes unless separately fetched.

## 23. Updated DS-03A exit gate

The existing automated contract test is valuable and should be retained/extended only when a specific missing invariant is identified. DS-03A cannot be accepted solely because the script exists or its assertions are green.

Outstanding mandatory evidence:
1. Execute existing preflight/design-foundation contract on exact DS-03A head and record exact CI run/head SHA.
2. Build current-ref token consumer/deprecation matrix, including --color-text-tertiary compatibility role and raw literals.
3. Complete selector-level ownership/cascade trace, reusing CSS-01 and PS-08, with exact same-document route sequence and computed-style evidence.
4. Complete full source emoji/Unicode and icon semantic/accessibility inventory using a complete source scan, not glyph-only GitHub search.
5. Complete interaction-state coverage for all in-scope shared and feature components.
6. Extend or map existing contrast contract to actual consumer pairs and required Light/Dark/Hybrid states; review disabled/focus/status/selection and alpha-composited surfaces.
7. Review actual Desktop/Mobile browser evidence at required viewport sizes, including keyboard, touch, reduced-motion and power-conserve.
8. Verify font cold/warm/offline/failure behavior and layout shift.
9. Complete physical iOS Safari/PWA and Android checks, or obtain explicit owner waiver with consequences recorded.
10. Reconcile with ROADMAP's current DS pause condition: page/workflow exploration must establish concrete needs before DS-03B implementation is authorized. DS-03A completion does not itself authorize DS-03B implementation.


## 24. Continuation verification — 2026-12-07

### 24.1 Branch and automation state

- Rechecked `ui/retailos-design-foundation` against `main` through the DEV GitHub comparison endpoint.
- `main` remains `732fdba74c1f5f63595ad683edd3bcab90e8bde2`; branch head remains `727d720c1c11f9307dedeb9ad82ba058a838ce8a`.
- Actual comparison is **11 commits ahead, 0 behind**, 11 total commits. The delta remains exactly four added documentation files; no runtime source or CSS changes.
- Queried workflow runs for the exact branch head with event `push`; the endpoint returned no runs. This is not evidence of a passing test. The design-foundation contract script remains inspected but unexecuted in this session.
- Corrected the earlier +9 references in the baseline and evidence ledger above.

### 24.2 Settings small-label context

Current-main `src/styles/settings-hub.css` and `src/features/home/components/SettingsHub.tsx` were fetched together to resolve the earlier 8px finding.

- `.scanner-settings-update-tag` styles the text **“ĐANG CHỜ”** inside the Update Center entry when an update is in the center.
- The tag uses `font-size: 8px`, `font-weight: 900`, 0.5px letter spacing, 5px × 7px padding and a pill radius.
- The adjacent explanatory copy uses 11px. The 8px rule is therefore a compact status badge, not a body paragraph or general metadata label.
- Audit disposition: **legibility risk / review candidate**, not an automatic defect and not a source-change authorization. Validate rendered badge dimensions and readability at mobile 360px/390px and desktop before changing it. Consider the semantic urgency and whether the adjacent 11px copy already carries the status meaning.

### 24.3 Legacy tertiary token search boundary

A current-main GitHub code search for `color-text-tertiary` returned:
- The canonical declaration and historical alias in `src/styles/theme.css`.
- The documented contrast distinction in `docs/ai-context/DS_02_SEMANTIC_COLOR_SYSTEM.md`.
- The explicit compatibility assertions in `scripts/test-design-foundation-contract.mjs`.
- The CSS cascade ownership documentation.

The search response did not expose a complete consumer list. GitHub code search is indexed search, not a repository-wide AST scan; **consumer count remains unverified**. Do not infer zero consumers or remove/change the legacy alias. The required declaration → canonical role → consumer → removal-gate matrix remains open.

### 24.4 Remaining work — no false closure

The following still require repository-complete or runtime evidence unavailable from the current GitHub file/search surface:
1. Complete source scan for Unicode pictographs/emoji and icon semantics/accessibility.
2. Complete token/raw-literal consumer matrix and selector/dynamic-class ownership trace.
3. Execute the existing design-foundation test and relevant preflight on the exact head, with CI logs or a reproducible local result.
4. Browser computed-style and same-document route sequence evidence, including the PS-08 Login → Home lazy CSS load → Logout → Login regression.
5. Complete interaction-state matrix and actual consumer contrast pairs.
6. Desktop/Mobile screenshots and keyboard/touch/reduced-motion/power-conserve browser evidence.
7. Cold/warm/offline/failed font loading and layout-shift verification.
8. Physical iOS Safari/PWA and Android validation, or an explicit owner waiver.

**Disposition:** DS-03A remains open. No source code was changed, no PR was created, no merge or deployment was performed, and PR #295 remains outside this workstream.


## 25. Continuation pass — token and selector consumer reconnaissance

**Source ref:** DEV main `732fdba74c1f5f63595ad683edd3bcab90e8bde2`  
**Method:** re-read AUDIT-03B static ownership map and DS-02/PS-05 contracts; run targeted GitHub code searches against the same main ref; inspect representative current CSS/TSX files. This is indexed source reconnaissance, not a complete repository scan or AST-derived consumer count.

### 25.1 Existing authority reused

AUDIT-03B already records:
- 151 custom-property declaration occurrences / 137 unique names in its recorded audit baseline.
- Fourteen compatibility names declared twice in theme.css, with later declarations remapping to canonical roles.
- Exact normalized selector intersections among Home CSS files and mobile-tuning.css.
- The primary global ownership hotspots and the requirement to preserve imports until browser computed-style baselines exist.

DS-02 separately records the legacy muted/tertiary contrast distinction: `--color-text-muted` is the canonical readable muted role; `--text-muted` intentionally bridges to `--color-text-tertiary`, whose historical value is not suitable for essential small text. PS-05 explicitly rejects blanket replacement of direct Lucide imports with the shared wrapper.

These historical counts and dispositions are retained as historical audit evidence; they are not relabelled as freshly measured current-main totals.

### 25.2 Targeted alias consumer search — indexed evidence only

Searches were made for all fourteen compatibility names from AUDIT-03B. The returned top results show that compatibility and canonical names coexist in current feature CSS. Examples include:
- `--text-muted`-family references in Settings Hub, Home UX, Settings Dialog, PWA Update Prompt, Stocktake, Desktop Shell Module Library and global styles.
- `--text-primary` / `--text-secondary`-family references in Login, Settings, PWA, Journey and Home styles.
- `--surface-raised` references in Native Experience, Settings Dialog, Home redesign, Surface, Scanner controls, Mobile Shortcuts and Journey host.
- `--surface-input` references in Surface, Home redesign, Account Management and Stocktake.
- `--border-soft` references in Adaptive Appearance and Native Experience.
- Legacy status aliases (`--color-success/warning/error/info/neutral`) remain declared in theme.css; indexed results show some direct references in Native Experience and Adaptive Appearance.

**Limit:** GitHub search was capped at 8 results per term for this pass and may omit files, inline style usage, generated class consumers and dynamically composed names. This is not a full consumer list and no consumer counts are asserted. Do not change or delete any compatibility alias based on this pass.

### 25.3 Selector and interaction overlap reconnaissance

Targeted indexed searches for `.content-wrap`, `.topbar`, `button:active`, `:focus-visible`, `prefers-reduced-motion`, `aria-disabled` and `aria-busy` returned the following current source owner candidates:

- `.content-wrap`: Home redesign/engine, Adaptive Appearance, Mobile Tuning and Native Experience, with additional legacy/audit references.
- `.topbar`: Home UX/engine/redesign, Adaptive Appearance, Native Experience, Mobile Tuning and theme styles.
- `button:active`: Home UX/redesign, Native Experience, shared Motion, Mobile Tuning and Stocktake Import.
- `:focus-visible`: Settings Dialog, Desktop/Tablet navigation, Feature Mobile Shortcuts, theme, Home engine/UX/redesign, shared Motion, Native Experience, Mobile Tuning and Journey Exit Confirmation.
- Reduced-motion rules: shared Motion, Performance, Interactions, Settings Hub, Auth Journey, Surface, Home, Native Experience, Adaptive Appearance, LiquidDock, PWA prompt, Login compact landscape, Mobile Shortcuts, Mobile Tuning, Brand and other feature owners.
- Busy-state markup: Login, Home, Journey Page host, First Password Change, Stocktake and Stocktake Import.
- Disabled semantics: LiquidDockItem, Desktop/Tablet navigation, Surface and Native Experience.

**Interpretation:** these results corroborate the already documented distributed ownership and identify concrete files for the next trace. They do not establish conflicting declarations, actual browser winners, missing accessibility names or incorrect runtime behavior. Same selector text can be safe when scoped to different roots, properties, states or media queries.

### 25.4 Concrete next trace order

1. Inspect exact selector blocks and their containing media queries in the identified current-main files.
2. Map selector → property → state/media → feature owner, starting with `.content-wrap`, `.topbar`, focus-visible and active/transition rules.
3. Preserve AUDIT-03B's existing Home overlap counts; do not recompute or reinterpret them as declaration conflicts.
4. Use the existing browser acceptance protocol for computed winners and the Home lazy-CSS sequence. Static GitHub search cannot complete that gate.
5. For compatibility aliases, obtain a complete local source/AST scan before declaring consumer counts or authorizing deprecation.

**Disposition:** token and selector reconnaissance advanced; complete consumer inventory and computed cascade trace remain open. No source/CSS changes, PR, merge or deployment.

## 26. Selector ownership trace — source-level findings

**Source ref:** `732fdba74c1f5f63595ad683edd3bcab90e8bde2`  
**Method:** fetched the complete current-main contents of Mobile Tuning, Adaptive Appearance, Native Experience, Home UX, Home Engine, Home Redesign, shared Motion and Theme CSS; inspected exact selector blocks and nearby media-query context for the high-risk selector families. No browser CSSOM/computed-style access was available.

### 26.1 Selector/property ownership samples

| Selector family | Source owner(s) and observed declarations | Static interpretation |
|---|---|---|
| `.content-wrap` | Mobile Tuning: mobile padding and narrow-width padding; Adaptive Appearance: mobile width/min-width; Home Engine: page composition; Home Redesign: max-width and desktop padding; Theme/other global owners may add further rules | Multiple legitimate responsive/layout concerns. Need same element + property + viewport comparison to establish a conflict. |
| `.topbar` | Mobile Tuning: mobile height/padding; Native Experience: app-shell border/background/shadow; Home Engine: scoped sticky Home topbar composition; Home Redesign: unscoped panel/border/radius/shadow; Theme: global panel background/border | Confirmed ownership boundary leak candidate: Home Redesign's unscoped `.topbar` can affect non-Home topbars after Home CSS is loaded. Exact runtime impact is not established without route-sequence capture. |
| Active button states | Mobile Tuning: generic `button:not(:disabled):active` animation timing and mobile-nav pseudo/icon animation; Native Experience: `.ro-button:active:not(:disabled)` transform; Home Redesign: `.topbar-action-button:active, .icon-button:active` transform; shared Motion: icon-specific child transforms | Different scopes and targets coexist. Do not flatten them into one rule; compare transform/animation winners for each actual control. |
| Focus-visible | Theme: global button/input/select outline, offset and shadow; Home Redesign: focus rule scoped under `:where(.home-presentation-root)`; Native Experience: icon-specific focus effects; navigation and dialog owners provide their own control focus styles | Multiple focus owners exist, some intentionally scoped. Must test keyboard focus on actual elements and verify source winner/contrast; do not remove a local rule based on selector overlap alone. |
| Reduced motion | Mobile Tuning: broad Home/nav/button animation shutdown; Native Experience: selected `.ro-button`, Home and library animations; Adaptive Appearance: ambient/dept-wave behavior; shared Motion and feature files: additional motion contracts | Policy is distributed. Static evidence confirms overlapping responsibility but not which declaration wins or whether any animation escapes reduced-motion handling. |

### 26.2 Confirmed Home boundary risk

- `home-redesign.css` is imported lazily with Home but contains unscoped `.topbar` and `.content-wrap` rules, in addition to the scoped `:where(.home-presentation-root)` focus rule.
- `home-engine.css` uses `.app-shell .topbar.home-topbar`, which is substantially more scoped.
- `native-experience.css` uses `.app-shell .topbar`, also scoped to the application shell.
- Consequently, the unscoped Home Redesign `.topbar` rule is a concrete candidate for the PS-08 same-document leakage test. It may alter another route's `.topbar` after Home has been visited, depending on DOM class reuse and cascade order.
- This is a **confirmed static scope leak**, not yet a confirmed visible regression. No selector should be moved or deleted until Login → Home lazy CSS load → Logout → Login computed-style comparison is run.

### 26.3 Required property-level runtime comparisons

Capture matched element, property, state, media query, winning rule and stylesheet for:
1. Login and Settings `.topbar` before and after Home CSS lazy-load.
2. Home `.topbar.home-topbar` at 1440×900, 390×844 and 844×390.
3. `.content-wrap` width, max-width, padding and min-width at 1440×900, 1024×768, 390×844 and 844×390.
4. Primary button, icon button, navigation item and `.ro-button` transforms/transition/animation under default, reduced-motion and power-conserve.
5. Keyboard focus on button, input, select, navigation item, dialog action and Home action in both pre-Home and post-Home document states.

**Disposition:** selector source trace is advanced for the highest-risk shared families. The Home Redesign `.topbar` scope leak is now a confirmed static finding and elevated to a runtime verification priority. Computed winners, route parity and safe remediation remain open. No source/CSS change, PR, merge or deployment.

## 27. Review of the existing same-document CSS leakage probe

**Source refs:** audit branch ui/retailos-design-foundation; test source reviewed at the same branch ref. The source implementation under test remains the DEV main baseline recorded above.

The existing Playwright test "AUDIT-03C P0 diagnostic: same-document Home lazy CSS leakage after logout" is useful infrastructure, but its current assertions do **not** close the specific .topbar / .content-wrap leakage question.

### 27.1 What the test actually observes

- It captures a fresh Login page, loads Home in a second page, logs out in that page, then compares selected computed-style snapshots.
- sampleGlobalStyles() captures html, body, the first button, .retailos-scene, .retailos-interface, .topbar-logout and stylesheet hrefs.
- However, styleDifferences() iterates only html, body, button and wrappers. It never compares the captured topbarLogout object.
- It does not sample or compare a Login .topbar or .content-wrap target. The Home-only CSSOM test later captures .topbar.home-topbar, not the Login route's corresponding shared selector consumers.
- homeLoadDifferences is written to the artifact but has no acceptance assertion. The final parity assertion therefore covers only the subset selected by styleDifferences().

### 27.2 Consequence

The test can pass while a post-Home stylesheet changes the Login topbar or content wrapper, provided the sampled html/body/button/wrapper properties remain unchanged. It therefore cannot currently disprove the static scope-leak candidate identified in §26.2.

This is a **test-coverage gap**, not proof that a visible Login regression exists. It also does not invalidate the broader CSS-01 / PS-08 evidence; it narrows what this particular test can claim.

### 27.3 Required bounded correction before using this probe as acceptance evidence

1. Add explicit Login targets that exist in the rendered Login DOM (first inspect the actual markup): the Login header/topbar if present, the main content wrapper, Login panel, and one representative form control.
2. Capture a stable property set for each target: display, position, width/max-width, margin, padding, background/color, border/radius, box-shadow, font-size/line-height, transform and outline where applicable.
3. Compare each target before Home and after Logout in the **same document**; compare equivalent target identity and visibility, not only selector strings.
4. Capture CDP matched rules for changed properties so a regression can be attributed to the lazy Home stylesheet and exact source rule.
5. Keep stylesheet residue as diagnostic evidence only. A lazy stylesheet remaining loaded is expected; only a changed non-Home computed result is a leak.
6. Assert the intended route state and target presence before comparison. If a target legitimately differs because the Login component has a dynamic state, normalize or explicitly exclude that property with a documented reason.

Do not fix this by deleting the unscoped Home selectors before the strengthened test establishes their actual impact. If the Login DOM has no shared .topbar / .content-wrap consumers, record that result and test the real non-Home consumers instead.

### 27.4 Execution boundary

The repository Playwright config runs tests/browser against a locally built Pages preview. The CI workflow runs npm run test:browser, but its triggers are pull requests targeting main or feat/ps-07-login-finish, and pushes to main; it has no manual workflow_dispatch trigger. The current Foundation branch has no PR and its latest commit has no push run. The available connected browser interface can read open tabs but cannot drive the local Playwright sequence. Consequently, this review is source-level only: no browser result, screenshot, CSSOM capture or runtime pass is claimed.

**Disposition:** the existing probe is a diagnostic starting point, not acceptance proof for the identified .topbar / .content-wrap boundary risk. Next bounded action is to inspect actual Login markup and strengthen the target/property comparator on a dedicated test branch, then run the exact-head browser suite through an authorized CI path. No application CSS or runtime source was changed in this pass.


## 28. Login DOM cross-check — refine the scope-leak hypothesis

**Source ref:** DEV main 732fdba74c1f5f63595ad683edd3bcab90e8bde2. Inspected LoginExperience.tsx, LoginForm.tsx and login-experience.css directly after reviewing the probe in §27.

### 28.1 Actual Login ownership and markup

LoginExperience renders:
- main.login-experience
- .login-experience__layout
- LoginHero
- LoginForm / .login-experience__panel
- LoginDock

LoginForm owns .login-form, .login-form__field, .login-form__input-wrap, .login-form__password-toggle and .login-form__submit. LoginExperience imports login-experience.css and login-compact-landscape.css. There is no Login .topbar or .content-wrap in this inspected render tree.

### 28.2 Updated interpretation

The unscoped Home .topbar / .content-wrap selectors remain weak ownership boundaries and should be reviewed. However, their generic names alone do not establish a Login regression: the inspected Login DOM does not contain those classes. Therefore the earlier phrasing that they may directly alter Login's topbar/content wrapper is not supported by this Login source inspection.

The current same-document Login parity probe is still incomplete as a general Login CSS regression check because its comparator omits topbarLogout and other captured target properties. But it is not the correct direct test for a .topbar collision when Login has no .topbar consumer.

The better question is whether any **non-Home route or persistent Shell region** renders the same class names. Existing CSS-01 / AUDIT-03E evidence classifies the unprefixed Home presentation class families as Home-owned and does not establish a non-Home consumer. That historical ownership evidence must be checked against current source consumers before claiming the candidate is a real leak.

### 28.3 Correct next verification target

1. Complete the class-consumer check for .topbar and .content-wrap across Shell, Journey Page, Settings, Scanner, Stocktake and Stocktake Import render trees.
2. If there is no non-Home consumer, downgrade this from a runtime regression candidate to a naming/ownership hygiene issue; retain the Home-local declarations until the Home redesign is migrated.
3. Strengthen Login route parity independently using actual Login targets: .login-experience, .login-experience__layout, .login-experience__panel, .login-form__input-wrap, .login-form__submit and .login-dock. Compare their relevant computed geometry, typography, surface and focus properties before Home and after logout.
4. If a non-Home consumer is found, add that exact route and exact DOM target to the same-document lazy-CSS test; capture matched rules and computed values before/after Home CSS load.

**Disposition:** static Home selector scope concern remains; direct Login collision is not demonstrated and is weakened by the actual Login markup. No CSS source change is justified. The next source-level action is a consumer inventory across persistent Shell and feature Page markup, followed by a route-specific browser test only for confirmed shared class consumers.


## 29. Current TSX consumer check for the Home boundary selectors

**Source ref:** DEV main 732fdba74c1f5f63595ad683edd3bcab90e8bde2. Method: targeted GitHub code searches for className/topbar and className/content-wrap, then direct inspection of the Home and Login render owners. GitHub code search is indexed evidence, not a complete AST scan.

### Findings

- The current HomeScreen markup is the surfaced TSX consumer for the .topbar family: header.topbar.home-topbar.
- The current HomeScreen markup is also the surfaced TSX consumer for .content-wrap: div.content-wrap.home-content.
- LoginExperience uses .login-experience and its feature-owned descendants; it does not render either .topbar or .content-wrap.
- The targeted source searches did not surface another current TSX className consumer for either selector. Prototype HTML and documentation matches are not production TSX consumers.

### Revised risk classification

The available evidence does **not** establish a cross-route runtime leak from these two selectors. Their generic names are an ownership and future-collision risk, but current markup evidence points to Home-only consumers. The existing same-document test is still incomplete as general Login parity evidence (§27), yet it is not necessary to prove a .topbar collision when no Login .topbar exists.

Retain the declarations for now. Do not rename or scope them as a cosmetic cleanup: selector changes can affect the intentional Home cascade and would need exact CSSOM evidence. If a later source-wide scan discovers a non-Home consumer, re-open the leak classification for that consumer.

**Disposition:** downgrade the earlier Home .topbar/.content-wrap concern from "likely route-leak candidate" to **"generic selector ownership hygiene; no non-Home TSX consumer found in targeted search"**. Confidence is moderate, not exhaustive, because GitHub indexing is not a substitute for a complete local source scan. No CSS changes are justified by current evidence.


## 30. Semantic-token consumer and runtime-boundary review

**Source ref:** DEV main 732fdba74c1f5f63595ad683edd3bcab90e8bde2. Reviewed theme.css, the existing design-foundation contract script, Surface.tsx/surface.css, useAdaptiveAppearance.ts, and targeted current-main code-search results. Search results are representative and capped; no complete consumer counts are asserted.

### 30.1 Compatibility aliases — retain, do not mass-replace

The theme declares historical names and then remaps selected compatibility aliases to canonical semantic roles. Existing source and prior DS-02 / AUDIT-03B records show the aliases remain part of active fallback paths. In particular:
- --text-muted deliberately resolves to --color-text-tertiary (#918890), not the stronger canonical --color-text-muted. The contract explicitly checks that tertiary does not meet 4.5:1 on white. Treating this legacy alias as ordinary helper/body text would be an accessibility defect; deleting or silently remapping it would be a behavior change.
- --surface-raised is self-aliased to --color-surface-raised in the compatibility block. This is redundant indirection, but must not be removed until consumers/fallback semantics are completely mapped.
- --surface-page, --surface-card, --surface-muted, --surface-input, --border-soft and the legacy status/text aliases remain in a compatibility layer. Current indexed searches surfaced multiple feature/global fallback references. Keep them until a complete consumer inventory and fallback-equivalence review is available.
- --retail-red / --retail-ink and --blue / --blue-dark are older brand vocabulary. The Home Engine and Home Redesign now also have their own scoped aliases delegating to canonical roles. Their declaration presence alone does not establish whether all downstream consumers are migrated.

### 30.2 Important runtime distinction: Dark tokens are not a Dark user setting

theme.css contains a complete :root[data-theme="dark"] semantic palette and the contract parses and validates selected Dark foreground/background pairs. However, useAdaptiveAppearance.ts currently forces data-theme="light" and removes the retired retailos.appearance.v1 storage key. DS-02 explicitly records that Dark runtime activation is a separate Settings decision and must not be silently reintroduced by Foundation work.

Therefore:
- Dark token completeness is a source-level contract, not proof that users can select Dark at runtime.
- Current production-like runtime path remains Light plus selected Hybrid spotlight surfaces.
- Do not change useAdaptiveAppearance or add a theme selector as part of DS-03A. This would be a separate product/runtime decision after feature surface migration.

### 30.3 Surface primitive contract — useful base, but default treatment is still opinionated

Surface.tsx currently defaults variant to panel. surface.css applies border, panel background and elevation-1 to every .surface before variant overrides; panel/control/raised/floating/inverse/brand then change selected properties. This means the semantic variant API exists, but the base primitive still imposes a panel-like border/elevation baseline on every use.

This is not automatically wrong for existing callsites. It is a Foundation design question: future DS-03B should decide whether canvas/open-group surfaces need a neutral/no-chrome variant or whether callers should use non-Surface layout elements. Do not change the default or add variants during this audit without callsite classification and parity evidence.

### 30.4 Contract strengths and limits reaffirmed

The existing script does more than check token presence: it validates selected Light/Dark paired contrast, alpha-composited focus outlines, category/module distinction, status pairs, selected semantic consumer contracts, Surface states, Be Vietnam Pro package/weights/subsets/license, retired Glass/backdrop-filter patterns and selected Home/Shell/feature consumers.

However it is still a finite static contract:
- selected pair checks do not cover every rendered consumer, overlay, disabled state or composite surface;
- the source-file list and consumer assertions are explicit rather than generated from every source file;
- token presence and CSS block existence do not establish runtime theme activation or winning computed styles;
- static pattern checks do not replace keyboard, touch, assistive-technology, offline-font or physical-device QA.

The script was inspected but **not executed** in this pass. No pass/fail result is claimed.

### 30.5 Disposition

No alias is approved for deletion or remapping. No Dark runtime behavior is authorized. No Surface API change is justified yet. The next audit slice is a bounded semantic consumer matrix by feature and role, with exact source paths and fallback classification; complete counts require a local repository scan or equivalent full-source retrieval, not capped GitHub search results.


## 31. Interaction-state coverage — representative feature evidence

**Source ref:** DEV main 732fdba74c1f5f63595ad683edd3bcab90e8bde2. Directly reviewed ActivePageHost.tsx, AppErrorBoundary.tsx, LoginForm.tsx, BarcodeScanner.tsx, StocktakeScanner.tsx, StocktakeImportPresentation.tsx, SettingsHub.tsx, Surface.tsx/surface.css and shared motion CSS. This is a representative state-owner audit, not a complete source-wide state inventory.

### 31.1 Observed state coverage

| State / condition | Source evidence | Audit assessment |
|---|---|---|
| Loading / busy | Login submit aria-busy; Journey Page Suspense role=status aria-busy; Stocktake Import panel aria-busy; Update Center download progress | Present in major workflow boundaries |
| Success / completed | Login success role=status; Stocktake Import noticeTone success; Update Center staged state | Present, but each feature has its own presentation vocabulary |
| Error / failure | Login role=alert; AppErrorBoundary fallback; Journey unavailable page; Scanner retry alert; Stocktake Import error; Update Center lastError | Present with recovery paths in several flows |
| Invalid input / validation | Login aria-invalid and described error; Stocktake Import invalidCount/row issues | Present; inspect per-field association and table row announcements in feature QA |
| Disabled / unavailable action | Login submit disabled; scanner torch disabled while pending/closing; Surface native disabled and aria-disabled | Shared primitive and feature controls both implement this |
| Empty / no result | Update Center empty state; Home empty states documented in prior audit | Present in selected features; do not infer all features covered |
| Permission denied / unsupported | Home push setup denied/unsupported/needs-install; camera error and retry | Explicitly modeled for notification and camera capability |
| Partial / stale / offline | Home snapshot partial/offline notices documented; not fully re-traced in this pass | Requires dedicated snapshot state mapping |
| Retry / recovery | Scanner retry, AppErrorBoundary reload, Journey return Home, auth validation retry | Present, but retryability is not yet classified as transient vs terminal |
| Cancel / discard / conflict | Stocktake Import has pendingImport, dirtyZones, clear/new-session confirmation, cancel actions and merge-conflict decision | Strong workflow-specific coverage; preserve distinct semantics |
| Processing / queued / staged / deferred | Update Center downloading/staged/deferred/error and progress; import busyAction | Explicit operational lifecycle states exist |
| Focus / dialog | Settings Update Center focuses back button; Scanner and Update Center declare modal dialogs | Focus restoration, trapping and screen-reader behavior require runtime verification |

### 31.2 Specific design-system concerns

1. Surface handles hover, active, focus-within, error, native disabled and aria-disabled. However, the interactive Surface focus-within rule uses a shadow that combines elevation and focus; global button/input/select focus adds outline plus shadow. The final visible focus treatment depends on element nesting and cascade, so source presence is not enough to prove a consistent ring.
2. Login input errors are associated to the password input through aria-describedby; employee code uses aria-invalid but the shared status error is not specifically described by that field. Confirm whether the same error text applies to both fields before altering association.
3. Scanner camera errors are announced with role=alert and a retry button. The scanner runtime's camera/decoder lifecycle remains protected; DS-03A must not alter engine behavior.
4. Stocktake Import deliberately distinguishes invalid rows, excluded rows, dirty unsaved zones, pending file conflicts and busy actions. A generic universal status badge must not collapse these domain states.
5. Update Center differentiates download, staged, deferred, error and blocked activation. Downloading does not mean activation; keep that operational distinction.

### 31.3 Coverage gaps to close

- No complete component/state matrix yet for Settings, Account Management, Stocktake, Stocktake Import, Scanner, Home, PWA Update Prompt and Journey Page.
- No verified visual or assistive-technology behavior for status announcement timing, repeated updates, focus trap/restoration, keyboard dismissal, touch target size or focus visibility.
- No common classification of transient/retryable vs terminal/non-retryable errors.
- Snapshot freshness states (fresh, stale, partial, unavailable, offline, last-updated) need to remain distinct from generic network connectivity.
- Queued, processing, saved/persisted, cancelled and conflict resolution need owner-specific wording and visuals; do not infer a single shared lifecycle from similar labels.

### 31.4 Disposition

The current system already contains meaningful state semantics and must be preserved. The audit should not trigger a universal status-component refactor. Next step is a state-to-owner inventory using exact source components and existing tests, then browser/keyboard/assistive-tech validation for the shared patterns with the highest reuse. No state logic or presentation source changed in this pass.


## 32. Reconciliation of the earlier selector-risk statement and compact status typography

### 32.1 Superseding correction to §26.2–§26.3

Sections 27–29 added later evidence and therefore refine the earlier statement in §26.2 that Home Redesign .topbar may leak into Login/Settings:

- Direct Login markup inspection shows no Login .topbar or .content-wrap consumer.
- Targeted current-main TSX consumer searches surfaced HomeScreen as the only production TSX consumer for these class families.
- No non-Home consumer was established by the available source evidence.

Accordingly, the phrase "confirmed static scope leak" in §26.2/§26.3 is too strong if read as a demonstrated cross-route consumer collision. The correct current disposition is the one in §29: **generic selector ownership hygiene; no non-Home TSX consumer found in targeted search; no runtime regression demonstrated**. This does not certify a complete absence of dynamic consumers because no full AST scan was possible. Retain the rules; no remediation is authorized by this evidence.

### 32.2 Compact Update Center status tag

Direct component/CSS pairing confirms .scanner-settings-update-tag is only rendered when updateEntry.inCenter is true, and the adjacent menu copy independently describes the actual lifecycle state (staged/deferred/downloading/error/pending). The tag itself is the short "ĐANG CHỜ" label.

The 8px font is a genuine small-text legibility risk, but it is not the sole carrier of state meaning. The adjacent 11px description provides the state detail. Keep this as a visual QA candidate, not an automatic defect. Check at 360px and 390px mobile widths and desktop; if the tag is difficult to read, increase its type size or remove the redundant tag while preserving the adjacent lifecycle description and icon semantics. Do not alter Update Center state logic.

### 32.3 Current confidence boundary

The current audit has progressed through representative source inspection and indexed consumer checks. It has not obtained a complete local repository AST scan, computed CSS cascade capture, actual browser screenshots, screen-reader evidence or physical-device results. The report must keep these as open gates rather than presenting targeted searches as exhaustive proof.


## 33. Iconography, Unicode and typography-size audit boundary

### 33.1 Icon system confirmed

Current source provides:
- RetailIcon is a LucideIcon type alias.
- Icon is a typed SVG wrapper with standard sizes and stroke width; it uses aria-hidden by default and role=img plus aria-label when a label is supplied.
- icon.registry.ts maps department IDs to Lucide icons with Building2 fallback.
- HomeScreen still imports Lucide symbols directly and also uses Home-specific semantic icon registries. Other feature components similarly import Lucide directly.

This is not inherently inconsistent. Direct Lucide imports are appropriate when the icon is feature-local and its meaning/label is owned by that feature. Shared registry consolidation should focus on repeated domain concepts, not force every SVG through one wrapper. Preserve the existing PS-05 rule against blanket conversion.

### 33.2 Emoji / Unicode scan remains unverified

The existing design-foundation contract recursively reads every .css/.ts/.tsx file under src, but its current assertions cover retired Glass APIs and backdrop-filter declarations; it does not scan Unicode pictographs or emoji presentation characters. Earlier targeted glyph searches returned no indexed examples, but that is not proof of zero use.

A complete scan must inspect source code points using Unicode properties (including Extended_Pictographic and variation selectors), classify each match by context, and distinguish:
- actual UI icon/decoration;
- user-facing sample/content strings;
- test fixtures and comments;
- non-emoji symbols or text glyphs.

Only actual product UI emoji used as icons should be flagged against the accepted SVG/Lucide policy. Do not automatically replace legitimate text content or test fixtures.

### 33.3 Typography size observations

The current source uses a role-based type scale and Be Vietnam Pro assets for weights 400–900 with Latin and Vietnamese subsets. The Settings Update Center tag is 8px, while other eyebrow/section/status labels include 9–11px values. Those sizes are compact and deserve contextual review, but size alone does not prove a WCAG failure; actual rendered text size, contrast, purpose, scaling and whether the information is repeated elsewhere all matter.

Prioritize essential operational data, helper/error text, table values, controls and status meaning over decorative eyebrow/caption labels. The Update Center state remains redundantly communicated by adjacent 11px explanatory copy, so the 8px tag is a lower-risk review item than an essential standalone status.

### 33.4 Disposition

Icon wrapper and department registry foundations are valid; direct feature-local Lucide usage is not automatically debt. No complete emoji scan has been executed. No icon migration or typography-size changes are authorized by this source-only pass. A full Unicode scan requires local repository access or a dedicated CI script run against the exact source tree.



## 34. DS-03A automated source inventory — implementation added, execution pending

**Updated branch:** `ui/retailos-design-foundation`  
**Implementation commits:** `05292ccb8ce8569c91dc2377d7b2631aa842be9e` (source inventory) and `1b99eda18ceb1d402e5de71edf6a3376c415b37d` (CI trigger scope).  
**Scope:** test-only and CI workflow changes; no application runtime, UI or business logic changes.

### 34.1 What was added

The existing `scripts/test-design-foundation-contract.mjs` already recursively enumerated `src/**/*.css`, `src/**/*.ts` and `src/**/*.tsx` for retired Glass/backdrop-filter assertions. This continuation extends that same exact source set with diagnostic inventories for:
- CSS custom-property declaration occurrences and `var(--token)` consumer occurrences;
- raw hexadecimal color literals;
- CSS selector occurrences and selectors appearing in multiple source files;
- Unicode Extended_Pictographic code points with source path and line number.

The inventory is diagnostic, not a policy gate: it does not automatically fail on emoji or raw colors because comments, tests, fixture strings and legitimate examples require human classification. The existing forbidden Glass/backdrop-filter assertions remain gates.

### 34.2 CI trigger

The CI workflow push trigger now includes the dedicated Foundation branch's relevant source, scripts, audit/specification/decision documents and workflow file. This allows a push to `ui/retailos-design-foundation` to execute the existing preflight, including the design-foundation contract, production builds, browser suite and PWA compatibility contracts. Pull-request trigger behavior is unchanged.

### 34.3 Evidence still required

The GitHub connector can read and write repository files but cannot run a local Node process or dispatch a workflow. After the workflow file commit, the CI run must be fetched and inspected. Until then:
- the new inventory has **not** been executed;
- no counts or classification conclusions are claimed;
- design-foundation contract and preflight remain unverified on the resulting head;
- browser screenshots/computed styles, font cold/warm/offline/failure behavior and device QA remain open.

The first CI run should be reviewed for syntax/runtime failures in the inventory before its output is used as an audit baseline. Unicode matches must be classified by exact context, not treated as automatic product defects.


### 34.4 Trigger correction and scan precision follow-up

The first CI-path-only change did not include the Foundation branch in the `push.branches` allowlist. It therefore could not trigger on a direct push to `ui/retailos-design-foundation`. This was corrected in commit `14483d66c113bfc258ab3b44ac451d38b3a1c4ba` by explicitly adding that branch while retaining `main` and leaving the existing PR base filters unchanged.

A follow-up correction in `a2fb38646ce0c30cb5aaaa250fa33833e81dcb8e` changed pictograph line reporting to derive the line from each match's character offset. The original loop used the first occurrence of a repeated character and could report incorrect line numbers; do not use its output as evidence.

The push path filter was then broadened to include `tests/**`, package manifests, Playwright config and `docs/**`, in addition to `src/**`, `scripts/**` and the workflow itself. This ensures future audit documentation and test/config changes on the Foundation branch also trigger CI.

**CI evidence:** GitHub Actions run **#2891** (`47684535854`) was created for push commit `a2fb38646ce0c30cb5aaaa250fa33833e81dcb8e`. At the time of inspection it was `pending`; no job results or pass/fail conclusion were available. The subsequent path-filter update is a newer commit and must be checked for its own run before using #2891 as final-head evidence.


## 35. DS-03A CI inventory and browser evidence — run #2903

**Verified execution**
- Repository: `banjk124-hub/retailos-home`
- Branch: `ui/retailos-design-foundation`
- CI run: [#2903](https://github.com/banjk124-hub/retailos-home/actions/runs/47687760416)
- Run ID: `47687760416`
- Exact head: `a6f8daafbab2a87d60d8eedb1c8ad83f155c99c9`
- Result: job `TypeScript and production builds` completed with **success**; all 15 executed steps succeeded, including local-equivalent preflight, Cloudflare Auth Worker security tests, responsive/runtime evidence, PS-07 source contracts, isolated interactive browser checks and evidence upload.
- Runtime artifact: `retailos-ui-runtime-evidence`, artifact ID `16002809013`, 8,030,823 bytes; SHA-256 `deedafb41ece65824a66f3bacf43e7d2918e311137c503471f58e781e2031b3a`.
- Bundle artifact: `retailos-bundle-analysis`, artifact ID `16003228166`, 6,179 bytes.
- The runtime artifact now contains `audit-evidence/ds-03a-source-inventory.json`. This verifies the #2901 artifact-loss correction: inventory output is outside Playwright's cleanable `test-results/` directory and is explicitly included in upload paths.

### 35.1 Full-source inventory results

The scanner enumerated 210 files under its configured `src` scope, including 42 CSS files. It reported:

| Inventory | Result | Interpretation |
|---|---:|---|
| Unique token declarations | 329 | Custom-property names found by the declaration regex |
| Unique token consumers | 223 | Names found in `var(--token)` references |
| Declarations without a detected consumer | 126 | Candidate review list, **not** safe-to-delete tokens |
| Consumers without a detected local declaration | 20 | May be runtime/inline/inherited/feature-defined or out-of-scope declarations; resolve by exact owner before changes |
| Unique raw hex literals | 130 | Requires context classification; not all are design-token violations |
| Unique selector strings | 1,760 | Regex-derived selector-like blocks |
| Repeated selector strings | 431 | Includes repeated media/state declarations and parser false positives |
| Selector strings across multiple files | 116 | Candidate ownership review list, not proof of cascade collision |
| Extended_Pictographic matches | 0 | No pictographs found in the configured source scan |

Important scanner limitations:
- The scan covers `.css`, `.ts` and `.tsx` under `src`; it does not claim coverage of public assets, HTML, Markdown/docs, dependencies or other file types.
- This is regex inventory, not a CSS/TypeScript AST. Keyframe labels such as `to`, `from`, `0%`, `50%` and `100%` appear as selector false positives. Comments, strings, embedded SVG and examples can also affect token/color/selector counts.
- A repeated selector in one stylesheet may be an intentional media-query/state variant. Cross-file presence alone does not establish competing ownership or a runtime defect.
- The inventory does not retain declaration/consumer line-level context for every token or selector. Exact source inspection is required before deprecation, deletion or migration.
- Zero Extended_Pictographic matches applies only to this configured scan scope; it is not a claim about user-generated content or excluded assets.

### 35.2 Highest-value ownership findings

The cross-file inventory reinforces the previously identified Home/global CSS concentration:
- `.content-wrap`: 15 occurrences across `adaptive-appearance.css`, `home-redesign.css`, `home.css`, `mobile-tuning.css`, `responsive.css`.
- `.app-shell`: 8 occurrences across the same five stylesheet families.
- `.topbar`: 8 occurrences across `home-redesign.css`, `mobile-tuning.css`, `responsive.css`, `theme.css`.
- `.panel-card`: 6 occurrences across Home, mobile tuning, responsive and theme styles.
- `.toast-message`: 5 occurrences across Home, mobile tuning, responsive and theme styles.
- `.search-field`: 6 occurrences across Home Redesign, Home, mobile tuning and responsive styles.
- `.topbar-actions`: 7 occurrences across Home, mobile tuning and responsive styles.
- Feature-owned Stocktake Import selectors repeat heavily within `stocktake-import.css`; these are not cross-file ownership conflicts by themselves.

The most important disposition remains unchanged: Home selector repetition and broad global tuning justify an ownership/migration map, but do not authorize bulk deletion. Earlier targeted TSX search did not establish a non-Home production consumer for Home `.topbar`/`.content-wrap`; the new regex scan cannot reverse that conclusion because it scans CSS selector text, not JSX/TSX ownership relationships.

### 35.3 Browser/runtime evidence from the same run

- Runtime health summary: `errors: []`, `failedRequests: []`.
- Horizontal overflow: 0 at 1440×900, 1280×800, 1024×768, 768×1024, 390×844, 360×740 and the short-landscape profile.
- Required feature entry points were asserted reachable by the runtime evidence test.
- Home CSSOM/CDP baseline captured 15 selected targets at Desktop 1440×900 and Mobile 390×844, with two loaded CSS bundles per profile. This is a selected-target baseline, not a full stylesheet/cascade dump.
- Same-document Login → Home → logout → Login probe reports `postLogoutComputedStyleParity: true` and `postLogoutParity: true`. The lazy Home stylesheet remains in `document.styleSheets` after logout, but the probe explicitly treats this as diagnostic only; no post-logout Login computed-style differences were recorded. This is evidence against the previously suspected cross-route style leak for the tested Login targets, not proof for every route or selector.
- Focus CDP evidence confirms keyboard focus visibility on the Home logout button: 3px solid red outline, 3px offset and a 4px soft red halo; target geometry is 42×44px. Normal and conserve modes match. This confirms visibility for the tested target, while the visual treatment remains stronger than the restrained design direction and needs a later cross-component focus contract. Do not weaken or remove it without replacement evidence.
- The Home CSSOM baseline still reflects current presentation: fixed left Desktop rail and one bottom-centered Mobile dock. This does not meet the accepted future navigation composition in D-009; UI-01B owns that migration.
- Artifact captures are Chromium/Playwright CI evidence. They do not establish real iOS Safari/PWA, Android, VoiceOver/TalkBack, font cold-cache/offline/failure or physical-device behavior.

### 35.4 Token and color disposition

The 126 declaration-without-consumer names are a triage list only. They include legacy aliases, typography/spacing scales, role tokens and compatibility variables; a regex consumer miss does not prove the token is dead. The 20 consumer-without-local-declaration names include dynamic values such as motion/scanner origins, dock slots, identity reveal values and shadow names; these require owner tracing and may be supplied by inline styles, component state, inherited scopes or files outside the scanner's local declaration match.

The 130 raw hex literals are concentrated primarily in `theme.css`, `home.css`, `mobile-tuning.css`, `scanner-preferences.css`, `responsive.css`, Surface CSS and Journey/Shell styles. The inventory does not classify each literal as canonical token, legacy fallback, feature-local semantic value, data visualization, SVG/illustration or test/example. Therefore no raw color is approved for automatic replacement. Next token work should build a role/value/consumer/fallback table from exact declarations and callsites, starting with canonical theme roles and Home/global overrides.

### 35.5 DS-03A exit status

**Completed by this run**
- [x] Exact-head CI preflight/build/security/browser suite passed.
- [x] Full configured `src` inventory artifact captured and downloaded.
- [x] Token declaration/consumer, raw color, selector and pictograph count baselines recorded.
- [x] Selected Desktop/Mobile CSSOM/CDP baseline captured.
- [x] Same-document Login parity probe passed for tested targets.
- [x] Runtime health and tested viewport overflow checks passed.
- [x] Keyboard focus visibility verified for the selected Home logout control.

**Still open — do not mark DS-03A fully complete**
- [ ] Exact declaration/value/consumer/fallback classification for all token aliases and raw colors; the regex artifact is a discovery index, not a complete semantic map.
- [ ] Full winning-cascade/ownership map for all repeated and cross-file selectors; current CSSOM evidence covers 15 selected targets only.
- [ ] Complete interaction-state and component coverage, including all route surfaces and overlays.
- [ ] Contrast coverage for every real consumer, mixed/composited surface, disabled/error/status state and any runtime Dark state. Existing static contract checks selected pairs only.
- [ ] Font cold/warm/offline/failure and layout-shift evidence.
- [ ] Keyboard and assistive-technology validation, including dialog focus trap/restore and live announcements.
- [ ] Real iOS Safari/PWA and Android physical-device QA, or an explicit owner waiver with accepted consequences.
- [ ] User review and freeze of DS-03B implementation scope.

**Decision:** DS-03A has a verified automated baseline and meaningful browser evidence, but is **not exit-approved**. Do not begin DS-03B implementation or alter application CSS/runtime under this audit result alone. No app source/CSS, merge, PR, deploy or PROD changes were made by run #2903.


## 36. DS-03A Exit Review — source-backed token/color and selector ownership classification

**Source ref:** branch head `40bd4822cf59f2cc6195e695faa07a58826d833b` (CI #2905 passed on this exact head).  
**Evidence basis:** exact `src` inventory artifact from CI #2903 plus direct reads of `src/main.tsx`, `src/styles/theme.css`, `base.css`, `responsive.css`, `mobile-tuning.css`, `interactions.css`, `adaptive-appearance.css`, `performance.css`, `native-experience.css`, Home styles, navigation CSS, Journey CSS, Surface CSS and representative feature styles/components.  
**Boundary:** this section classifies ownership and risk. It does not authorize source cleanup or change runtime behavior.

### 36.1 Token declarations and consumers — classification

The inventory reports 329 unique declaration names and 223 unique consumer names. The 126 declaration names without a detected `var(--token)` consumer fall into these practical classes:

| Class | Source-backed examples | Assessment / disposition |
|---|---|---|
| Historical brand aliases | `--blue`, `--blue-dark`, `--retail-muted`, `--retail-white`, `--retail-red-soft`, `--ink`, `--muted`, `--line` | Compatibility vocabulary remains in `base.css`/`theme.css`; some values delegate to canonical semantic roles. Candidate for deprecation only after TSX/inline-style/runtime string consumers and feature-local overrides are checked. |
| Historical surface/text aliases | `--surface-page`, `--surface-card`, `--surface-input`, `--surface-control`, `--surface-control-hover`, `--text-muted`, `--color-info`, `--color-warning`, `--color-neutral` | Several are re-declared as aliases near the end of `:root`; `--text-muted` intentionally maps to historical `--color-text-tertiary: #918890`, not the AA-oriented `--color-text-muted: #5B6675`. Preserve until every consumer/fallback is resolved; do not alias tertiary to normal body copy. |
| Newer semantic roles not yet consumed by scanned `var()` | `--color-data-neutral`, `--color-data-neutral-surface`, `--color-data-caution-surface`, `--color-spotlight-data-*`, inverse neutral/warning roles | Some are defined in both Light and Dark palettes. Their presence indicates palette completeness or intended future states, not proof of current rendered use. Keep as semantic contract candidates; verify against runtime states before removing. |
| Typography role/scale candidates | `--font-family-reading`, `--font-family-data`, `--font-family-campaign`; `--font-size-page-title`, `--font-size-section-title`, `--font-size-component-title`, `--font-size-meta`, `--font-size-table`; associated weight/line-height/letter-spacing roles | Multiple overlapping scales coexist. All family roles currently resolve to Be Vietnam Pro/UI; no family pairing is implemented by the role names alone. Consolidate only after role-by-role typography mapping and Vietnamese/data legibility review. |
| Geometry/layout candidates | `--layout-content-max`, `--layout-page-gutter`, `--layout-breakpoint-*`, `--radius-control`, `--radius-panel`, `--radius-feature`, several spacing aliases | Some values duplicate literal breakpoints or spacing in CSS. Treat as a migration opportunity, not unused/dead proof. A breakpoint token used only by JS or dynamic CSS may not be found by the regex. |
| Motion/legacy brand candidates | `--motion-duration-instant`, `--motion-ease-emphasized`, `--motion-spring-expressive`, `--motion-spring-gentle`, `--motion-stagger-short`, `--retail-red-shadow`, `--shadow-ambient` | Motion tokens may be consumed through provider/config/JS or be legacy. Trace `motion.config.ts`, inline custom properties and computed styles before classifying as removable. |
| Platform/runtime variables | `--ro-safe-*`, `--ro-shell-padding-x`, `--ro-radius-*`, `--ro-*` | Home Redesign declares safe-area/layout aliases in scoped presentation rules. Some are consumed dynamically or by selectors outside the scanner's simple `var()` pattern. Keep scoped until Home presentation migration is complete. |

The 20 consumer names without a detected local declaration are not automatically broken references. They include:
- inline/runtime-owned values: `--brand-background-accent`, `--brand-background-glow`, `--brand-background-mark-opacity`, `--identity-reveal-radius`, `--dock-slot*`;
- animation origins/phases: `--motion-origin-*`, `--motion-phase-*`, `--journey-page-transition-*`;
- scanner viewport/origin variables: `--scanner-origin-*`, `--scanner-visual-viewport-*`;
- elevation names: `--shadow-card`, `--shadow-elevated`, `--shadow-modal`.

These require tracing to component inline styles, animation APIs, provider state or ancestor scopes. The inventory only tests for declarations matching its regex within the configured source set; it cannot establish CSS computed inheritance or JS assignment.

**Specific token risk — `--text-muted`:** `theme.css` lines 274–278 rebind the legacy name to `--color-text-tertiary: #918890`, while canonical `--color-text-muted` is `#5B6675` in Light and `#AAB8C6` in Dark. This is a semantic distinction, not a harmless alias. Do not globally remap `--text-muted` without classifying every consumer's intended text hierarchy and checking contrast.

**Specific token risk — self-alias:** `--surface-raised: var(--color-surface-raised)` exists in the compatibility section while `--surface-raised: #fff` appears earlier in the same root block. The later declaration wins. This is redundant/ambiguous declaration history; do not remove until all legacy references and intended fallback semantics are checked.

### 36.2 Raw color literals — source classification

The 130 unique hex literals are distributed by source file as follows (file count means number of distinct literal values with at least one occurrence in that file; one literal may appear in multiple files):

| Source file | Distinct literals | Classification |
|---|---:|---|
| `styles/theme.css` | 64 | Canonical Light/Dark palette values, semantic roles, focus and compatibility values. This is the intended token source of truth, not a hard-coded consumer violation. |
| `styles/home.css` | 24 | Legacy Home styling, including compact/old visual values and literal fallbacks. High-priority migration inventory for Home ownership. |
| `styles/mobile-tuning.css` | 13 | Historical mobile override values, including gradients, shadows and control colors. High-priority migration inventory; avoid adding more overrides. |
| `styles/scanner-preferences.css` | 12 | Predominantly semantic-token fallback literals (e.g. border, surface, brand, text, enabled state). These are resilience fallbacks, not necessarily active hard-coded colors. |
| `styles/responsive.css` | 12 | Legacy responsive Home composition includes literal background/border/icon colors. High-priority Home migration inventory. |
| `shared/components/surface/surface.css` | 9 | Semantic fallback values for Surface border, panel, text, elevation, status and focus. Preserve fallback resilience; align values with canonical tokens during component-contract work. |
| `platform/journey/JourneyExitConfirmation.css` | 8 | Semantic token fallbacks plus a deliberate darkening mix with `#000`; classify as feature-local fallback/overlay treatment. |
| `platform/journey/ActivePageHost.css` | 8 | Semantic token fallbacks in loading/unavailable page presentation. |
| `styles/base.css` | 8 | Root and compact prototype fallback values plus legacy focus/selection defaults. Review against theme token ownership. |
| `styles/native-experience.css` | 8 | Legacy decorative/background and button gradient literals coexist with newer token-driven authenticated scene rules. Split classification by selector/scene; not all are interchangeable. |
| `shared/navigation/LiquidDock.css` | 7 | Mostly semantic fallback values for shared navigation states. |
| `shared/navigation/DesktopShellNavigation.css` / `TabletShellNavigation.css` | 7 each | Semantic fallback values for shared shell navigation. |
| `features/stocktake/components/stocktake-scanner-presentation.css` | 5 | Camera preview/reticle colors are feature-local visualization colors; keep distinct from general palette unless scanner visual contract changes. |
| `shared/brand/brand.css` | 5 | Brand/background identity styling; validate against brand token ownership. |
| `features/data/exportFormats.ts` | 5 | Colors embedded in generated print/export HTML/CSS. These are document-output styles, not app UI tokens; decide separately whether export templates share the UI palette. |
| `styles/home-ux.css` / scanner presentation | 3 each | Home interaction/scan-result styling and scanner-local visual states; classify per component. |
| `styles/adaptive-appearance.css`, `home-redesign.css`, `shared/config/backgrounds.ts` | 1 each | One fallback or configuration color per file; review at the owning component/config boundary. |

**Conclusion:** raw hex count is not a violation count. A useful split is (1) canonical token declarations, (2) token fallback values, (3) legacy Home/mobile literals, (4) feature-specific camera/print/overlay colors, and (5) brand/illustration configuration. Only class (3) is an obvious consolidation target; even there, preserve behavior and visual parity before replacing.

### 36.3 Selector ownership — source-backed matrix

The actual import/ownership chain from the current source is:

**Global bootstrap — `src/main.tsx`**
1. `base.css`
2. `responsive.css`
3. `theme.css`
4. `interactions.css`
5. `mobile-tuning.css`
6. `performance.css`
7. `adaptive-appearance.css`
8. `native-experience.css`
9. `shared/brand/brand.css`
10. `shared/motion/motion.css`
11. `shared/navigation/LiquidDock.css`

**Home feature — `src/features/home/HomeScreen.tsx`**
1. `home.css`
2. `home-ux.css`
3. `home-redesign.css`
4. `home-engine.css`

Correction to earlier ordering notes in §2: the current source imports **Home Redesign before Home Engine**. Home Engine is therefore later in this feature import sequence and can override earlier Home rules when specificity and media conditions allow. The earlier ordering that placed Home Engine before Home Redesign is superseded by this exact-source check.

**Other feature/shared owners:** Login styles are split between `login-experience.css` and `login-compact-landscape.css`; Surface owns `surface.css`; Journey's active page host and exit confirmation import their own styles; Shell presentation and Desktop/Tablet navigation import platform-specific styles. Their repeated selectors are often intentional variants within the same feature/platform boundary.

### 36.4 Selector findings: genuine ownership debt vs expected repetition

| Selector family | Source files | Classification | Required handling |
|---|---|---|---|
| `.app-shell`, `.content-wrap`, `.topbar`, `.panel-card`, `.toast-message`, `.search-field`, `.topbar-actions`, `.attention-*`, `.mobile-nav` | `home.css`, `home-ux.css`, `home-redesign.css`, `home-engine.css`, global `responsive.css`, `mobile-tuning.css`, `theme.css`, `adaptive-appearance.css`, `native-experience.css` | Home-specific selectors are distributed across feature styles and globally imported legacy layers. This is real ownership fragmentation, but not automatically a route regression. | Move ownership incrementally to Home presentation owner; retire global rules only after exact selector/cascade and route parity verification. |
| `.login-experience*`, `.login-form*`, `.login-dock*`, `.login-panel*` | `login-experience.css`, `login-compact-landscape.css` | Expected base + compact-landscape responsive override pair. | Preserve; review only where a compact rule duplicates or contradicts a base state. |
| `.authenticated-shell-root--tablet .app-shell.has-shell-navigation` | `AuthenticatedShellPresentationRoot.css`, `TabletShellNavigation.css` | Shared cross-owner integration selector between shell root and Tablet navigation. Potentially intentional integration contract. | Keep under Shell ownership; document the shared contract and test tablet route parity. |
| `.app-shell .topbar`, `.app-shell .library-engine__group:hover` | `mobile-tuning.css` / `native-experience.css` and `home-engine.css` / `native-experience.css` | Cross-layer overlap: a global native-experience file targets Home-specific classes; this is a stronger ownership smell than a repeated selector within one feature. | Rehome Home-specific rules into Home owner when migration is scheduled; do not blindly delete without checking visual effect. |
| `button:focus-visible,input:focus-visible,select:focus-visible` | `base.css`, `theme.css` | Duplicate global focus contract. Theme comes after Base in `main.tsx`, so Theme wins where declarations overlap. | Consolidate to one canonical focus owner in a later focus-contract task; retain visible focus throughout. |
| `button:not(:disabled):active` | `interactions.css`, `mobile-tuning.css` | Duplicate global active behavior. Mobile tuning is later and may override duration/animation behavior. | Consolidate only after feature controls (scanner, dock, form) are checked for regressions. |
| `body`, `html`, `:root`, `::selection` | Base/theme/mobile/brand/motion files | Global reset/theme layers and scoped provider variables; repeated names do not alone imply conflict. | Keep one clear global contract; distinguish root tokens, reset and provider scopes. |
| `to`, `from`, `0%`, `50%`, `65%`, `100%` | Many CSS files | CSS keyframe selectors misclassified by the inventory regex. | Exclude from selector ownership metrics; do not treat as collisions. |

The Home TSX source confirms Home itself owns `.topbar.home-topbar` and `.content-wrap.home-content`, and imports the four Home styles in the order above. The previously documented targeted TSX consumer search did not find a non-Home production consumer for the generic `.topbar`/`.content-wrap` families. The CI same-document Login parity probe also passed for its selected Login targets. Together, these facts reduce the demonstrated route-leak risk; they do not prove the global rules are safely scoped for every dynamic/portal/overlay route.

### 36.5 Selector ownership exit disposition

- **Confirmed ownership debt:** legacy Home presentation is split between Home feature styles and globally imported responsive/mobile/theme/native layers. This is the primary CSS ownership migration target.
- **Confirmed duplicate contract:** global focus-visible rules exist in Base and Theme; active button behavior exists in Interactions and Mobile Tuning.
- **Expected repetition:** Login base/compact-landscape pair, feature-local repeated media/state rules, keyframe selectors, and platform-specific shell integrations.
- **Not demonstrated:** a current Login visual regression caused by Home CSS; the tested same-document parity probe passed.
- **No cleanup authorized:** do not delete/rewrite Home selectors, aliases, fallbacks or feature-local colors in this exit review. That is implementation work requiring a separate approved migration step and visual/route parity.

### 36.6 DS-03A gate closure review

| Gate | Exit review result | Status |
|---|---|---|
| Full configured source inventory | CI #2903 artifact exists and was inspected | <span>Closed — automated baseline</span> |
| Token declaration/consumer classification | Semantic families and highest-risk aliases classified; exact all-consumer callsite map still incomplete | Open — migration map not frozen |
| Raw color classification | File/owner families classified; Home legacy literals separated from semantic fallbacks and feature-local colors | Closed — audit-level classification; exact per-literal replacement list deferred |
| Selector/import ownership | Exact global/Home import order and cross-file ownership hotspots classified; full computed cascade for every target not captured | Closed — ownership baseline; cleanup deferred |
| Runtime health / tested viewport overflow | CI #2903 passed | Closed — tested Chromium profiles only |
| Login same-document parity | Selected targets passed | Closed — scoped to tested route/targets |
| Focus visibility | Tested Home logout control visible | Partial — cross-component/accessibility review remains |
| Contrast | Selected static token pairs pass; all rendered consumers/composites not covered | Open |
| Typography/font resilience | Source roles and assets reviewed; cold/offline/failure and layout shift not tested | Open |
| Full interaction/accessibility | Representative state owners inspected; keyboard/screen reader/dialog/live region coverage incomplete | Open |
| iOS Safari/PWA and Android physical devices | No physical-device evidence in CI artifact | Open — no waiver recorded |
| User approval of DS-03B contract | Not yet performed | Open |

**Exit decision:** the source-backed classification requested in this review is complete at audit level for the highest-impact token/color and selector ownership families. The evidence does **not** support declaring DS-03A fully exit-approved: token-level exhaustive consumer mapping, contrast coverage, font resilience, assistive-technology behavior and physical-device QA remain outstanding. Keep DS-03A in **Exit Review / evidence gaps open**; do not start DS-03B implementation until those gates are completed or explicitly waived by the user. No app runtime/CSS changes are included in this review.


### 36.7 Remaining-gate evidence review — CI #2907

**Verified head:** `82dd53705b86c46879b3a619af12a78b532a8a5` on `ui/retailos-design-foundation`.  
**CI:** [Run #2907](https://github.com/banjk124-hub/retailos-home/actions/runs/47729146446) completed **SUCCESS**. Job `TypeScript and production builds` completed all 15 steps successfully, including local-equivalent preflight, Cloudflare Auth Worker security tests, responsive/runtime evidence, PS-07 source contracts and isolated browser checks. Runtime and inventory artifacts were produced for this exact head.

This review separates automated evidence from the evidence that the current test harness does not produce:

| Remaining gate | Existing source/test evidence | What it proves | Still required to close |
|---|---|---|---|
| Token consumer mapping | `scripts/test-design-foundation-contract.mjs` scans all configured `src/**/*.css`, `.ts`, `.tsx` files and emits declaration/consumer indexes with file paths. The scanner uses regex and records paths/occurrences, not AST-resolved callsites or per-use line/owner semantics. | A broad discovery inventory and candidate declaration/consumer relationships. | Resolve each outstanding alias and each consumer-without-local-declaration to the actual declaration/assignment owner and component/route; classify alias intent, fallback chain and removal risk. Preserve `--text-muted` → tertiary role distinction and runtime/inline variables. Do not delete tokens from counts alone. |
| Contrast and compositing | Contract checks selected normal-text tokens against white, category/module accents against their designated surfaces, paired warning/danger foregrounds against two light bases, and focus outline against selected adjacent surfaces. | Selected static color pairs meet their coded thresholds. | Build a rendered-consumer matrix for Light and any actually supported Hybrid/Dark surfaces; include text, icons, controls, disabled/selected/hover/focus/status states, overlays, alpha compositing and adjacent surfaces. Capture browser-resolved colors for representative components. Do not infer whole-product WCAG conformance from selected token tests. |
| Keyboard/focus and motion | `tests/browser/css-foundation-acceptance.spec.ts` includes keyboard focus checks on Home logout, Settings, Stocktake and Stocktake Import, Escape/close paths, reduced-motion checks, and a Home logout CDP focus-rule capture. CI #2907 passed. | Those selected Chromium paths and states passed. | Extend route/component coverage to all interactive controls and dialog variants; verify focus enters, remains trapped where modal, returns to invoking control, and is not obscured by docks/overlays at mobile breakpoints. Verify visible focus under actual pointer/keyboard state changes. |
| Screen-reader semantics | No equivalent end-to-end assistive-technology run is produced by the current Playwright suite. | No screen-reader conformance claim. | Manual NVDA or VoiceOver pass on representative desktop/mobile flows; verify accessible name, role, state, reading order, live announcements, errors, dialog labeling and status updates. Record AT/browser/OS versions and outcomes. |
| Font resilience | `scripts/test-design-foundation-build.mjs` validates 12 emitted WOFF2 assets (Latin/Vietnamese × six weights), OFL notice, Service Worker asset manifest and `font-display: swap`. | Release artifact contains the expected font assets and caching declarations. | Exercise cold cache, warm cache, offline after install, font request failure/404 and slow network. Capture actual rendered fallback, text wrapping and layout shift (CLS or equivalent) across Vietnamese-heavy screens and representative viewport sizes. |
| Physical platform QA | CI uses Playwright Chromium viewport/device emulation; no physical-device evidence is attached to #2907. | Browser-emulated responsive behavior only. | Run real iOS Safari/PWA and Android Chrome/PWA on named OS/device/browser versions; test install/standalone, safe areas, viewport/keyboard, camera-adjacent layouts, scrolling, focus and offline font behavior. No waiver currently recorded. |

**Token inventory limitation:** the full-source scanner is useful for discovery, but its regex does not resolve TypeScript/React runtime assignments, CSS inheritance, custom-property cascade, dynamic class construction or semantic component ownership. The 126/20 counts remain triage sets, not a completed token migration map. The next source-only task should turn these into a line-level owner ledger, prioritizing compatibility aliases, Home/global CSS and runtime-defined variables. This can be done without changing app behavior.

**Exit gate decision after #2907:**
- Closed: CI execution on exact documentation head; source inventory generation; audit-level raw-color classification; selector/import ownership baseline; selected Chromium responsive/runtime/Login parity; selected keyboard focus and reduced-motion checks; selected static contrast checks; font asset/build contract.
- Open: line-level token consumer/assignment ownership; complete rendered contrast/compositing matrix; exhaustive interaction/focus coverage; screen-reader/manual AT validation; font cold/warm/offline/failure and layout-shift validation; physical iOS Safari/PWA and Android QA.
- No waiver exists for physical-device or assistive-technology validation.

**Disposition remains:** `DS-03A — Exit Review / Evidence Gaps Open`. CI #2907 does not change the exit decision. No application CSS/runtime change, DS-03B implementation, PR, merge, deployment or PROD action is authorized by this review.
