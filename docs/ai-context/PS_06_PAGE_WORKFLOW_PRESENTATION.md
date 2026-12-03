# PS-06 — Page & Workflow Presentation

**Status:** Active discovery and source-grounded page/workflow design phase; documentation/design work only. No runtime implementation or visual direction is approved by this record.
**Date:** 2026-12-03
**Repository:** `banjk124-hub/retailos-home`
**Main baseline:** `16f7f8fc53b89a7d636c2d9700e01041075d1205` (PR #272 merge)
**Presentation baseline:** PS-05 branch merge commit `cc76c16ef23d299d4e370ad4ab017607b8fa2993` (PR #273 merged into `docs/ps-04-navigation-dock`, not yet integrated into main)
**Scope:** Whole-app experience mapping, page/workflow composition, creative direction exploration, design replacement/extension strategy and preparation for later prototype/runtime evaluation.
**Explicit non-scope:** React/CSS/token/component/dependency/runtime changes, business logic, data contracts, PWA behavior, production deployment or final owner-approved art direction.

## 1. Purpose

PS-06 moves the Presentation System from cross-cutting design contracts into the actual experiences users encounter across RetailOS. The goal is to establish how each Page and workflow should communicate its purpose, information, state and actions, while maintaining a coherent product identity without forcing every feature into one template.

PS-06 is not a requirement to preserve current layouts or current component boundaries. Existing source is evidence of current behavior and reusable capability—not a ceiling on creative exploration. A concept may replace, extend, reorganize or retire existing visual solutions when the rationale and migration consequences are recorded.

The supplied visual reference (warm amber/yellow environment, cream and charcoal interfaces, mixed light/dark pages, varied card geometry, strong type hierarchy, metric visualization, imagery and integrated navigation) is a creative reference for presentation techniques. It is not a selected RetailOS palette, mandatory aesthetic, layout template or source of health/wellness semantics.

## 2. Owner-confirmed design authority

The following rules govern PS-06:

1. RetailOS must use one coherent Design System foundation: the owner-selected DS-02 Warm Neutral / Deep Ink / Retail Red / Cool Accents semantic palette and DS-01 Be Vietnam Pro typography system. Do not invent a parallel palette or font system for page concepts.
2. Shared foundations do not mean uniform page composition. Apply color, type, data accents, surface material and density contextually; pages may be visually asymmetric and distinct while remaining recognizably RetailOS.
3. Learn from the supplied inspiration's composition, visual rhythm, mixed light/dark balance, hierarchy and restraint—not by copying its amber palette, health/wellness content or exact layout.
4. Design for RetailOS retail operations, not a generic admin dashboard or AppSheet reskin.
5. Do not limit concepts to current components, CSS, tokens, icon registries, page structure or the supplied reference.
6. DS is paused at DS-03 as an implementation workstream, not discarded as a foundation. Reopen DS only when PS evidence identifies a concrete token, font-role, semantic color, theme or surface-system gap/replacement; record the DS follow-up explicitly.
7. A new solution that replaces an old one must specify what is retired, migrated and deleted. Do not leave duplicate systems or dead visual paths.
8. A new solution that extends the system must connect to existing semantic roles, ownership and consumers; do not create an isolated parallel design system.
9. Keep platform-specific compositions where task, viewport, input method or information density justify them. Shared semantics do not require identical layouts.
10. Preserve verified technical invariants unless a deliberate change has impact analysis, migration strategy, regression evidence and owner approval.
11. A concept, mockup, prototype, PR or green CI does not itself constitute owner approval.
12. PS-06 is design/discovery work. Runtime prototype and code migration remain separately gated later phases.

## 3. Current source-grounded experience map

The following map is based on targeted inspection of current `main` source and existing PS documents. It is an initial inventory, not an exhaustive visual/runtime audit.

| Experience / Page | Current source anchors | Dominant task | Design questions to resolve |
|---|---|---|---|
| Login / Identity | `src/features/auth/screens/LoginExperience.tsx`, `LoginHero.tsx`, `LoginForm.tsx`, `LoginDock.tsx` | Identify employee and authenticate | Brand vs task hierarchy; credential focus; keyboard-open and short-height composition; first-use vs returning-user treatment |
| Authenticated Home | `src/features/home/HomeScreen.tsx`, Home hooks and styles | Orient, find information and launch work | Information priority; summary vs notices; search; quick actions; section navigation; content density |
| Module Library | `HomeModuleLibrarySection.tsx`, `ModuleLibraryEngine.tsx`, `moduleRegistry.ts` | Discover and open operational capabilities | Category vs module identity; readiness/status; browse/search; mobile vs desktop presentation |
| Settings / Update Center | `SettingsHub.tsx`, PWA update components/stores | Configure app and manage update state | Grouping, severity, deferral, update lifecycle and distinction between settings, notice and blocking decision |
| Scanner / Manual Lookup | `BarcodeScanner.tsx`, scanner hooks/services, Home lookup hooks | Capture or manually resolve a product | Camera-first geometry; optical area; feedback; controls; manual fallback; overlay and Shell coordination |
| Stocktake | `StocktakePage.tsx`, `StocktakeModule.tsx`, `StocktakePresentation.tsx` | Record and verify counted quantities | Scan-to-entry loop; item identity; quantity editing; confidence/error state; progress and commit/export |
| Stocktake Import / Export | `StocktakeImportPage.tsx`, `StocktakeImportPresentation.tsx`, parser/session/store | Import, inspect, recover, edit and export workbook data | Multi-stage workflow; file/source context; row-level validation; recovery; dense data; safe commit/export |
| Inventory / Price & Cost / Product data | Current module registry and data services; page-specific consumers require further discovery | Search, compare and inspect retail data | Data workspace layout, filters, table/chart balance, freshness, exception priority and responsive strategy |
| Notifications / Snapshot notices | Home notice hooks/rules and notification integration | Understand operational/system events | Priority, source, freshness, actionability and separation of transient vs persistent notice |
| Shared Shell / Journey | `AuthenticatedAppShell`, Journey, Shell navigation and platform renderers | Move between tasks and preserve context | Persistent navigation, page transition, content insets, platform composition and overlay lifecycle |

The registry currently includes inventory, price, products, orders, delivery, sales, product dates, stocktake and stocktake-import. Registry presence does not prove that every module has a complete page/workflow implementation. PS-06 must distinguish implemented, integrating, planned and conceptual capabilities rather than designing phantom functionality as if it were live.

## 3A. Owner clarification — RetailOS screenshots and intended visual outcome

On 2026-12-03 the owner supplied ten iPhone screenshots of the current RetailOS application. These are **current-product evidence**, not the external inspiration reference. The earlier warm amber/cream/charcoal wellness-app image remains an inspiration reference only.

The intended outcome is now explicit:

- Keep the selected DS-02 palette: **Warm Neutral / Deep Ink / Retail Red / Cool Accents**, with its semantic Light, Dark and Hybrid roles. Do not replace it with the reference's amber palette.
- Keep DS-01's **Be Vietnam Pro** as the selected primary Brand/UI typeface and use its semantic hierarchy. Preserve role-based numeric/technical treatment only where the existing DS contract requires it; do not introduce a new font family by aesthetic preference.
- Learn from the reference's asymmetric composition, restrained material use, balanced mixed light/dark surfaces, typography hierarchy and polished motion. A shared palette and type system must not force every Page into identical cards, colors or layouts.
- Target a materially softer, more deliberate and more refined result on both Mobile and Desktop. Android must also be validated; the supplied current-product captures are iPhone-only.
- Reduce visual noise by removing redundant decorative backgrounds, nested surface treatments and effects that do not communicate hierarchy or state. Preserve color where it carries business/data/status meaning.
- Treat Apple's interaction quality as a quality benchmark for continuity, responsiveness, feedback, safe-area handling and motion—not as a mandate to copy Apple UI or use Liquid Glass.

### Screenshot-grounded current-state observations

The ten supplied captures show the following visible conditions. These are visual observations only; the precise CSS selector/DOM owner for each effect still requires source tracing.

| Area | Visible evidence | PS-06 design/audit implication |
|---|---|---|
| Global canvas | Warm pink/near-white ambient gradients and decorative circular/blurred forms recur behind multiple Pages and Shell states | Trace the global background stack and ownership. Aim for one intentional canvas treatment per context; remove redundant decorative layers rather than stacking multiple page/root atmospheres |
| Page and card surfaces | White panels repeatedly sit on tinted/gradient backgrounds with borders, rounded corners and shadows; some content is nested inside other framed surfaces | Establish a clear plane hierarchy. Avoid giving every container its own border + shadow + tinted fill; reserve elevation for real overlay/priority relationships |
| Home hero and notices | Dark brand hero contains a separate pale alert panel; a notification popover can overlap the hero while the persistent dock remains visible | Separate brand composition, operational notice and transient notification ownership; inspect stacking, overlap, focus and dock interaction |
| Module Library | Two-column colored group cards use category identity, chips, count badges and repeated outlined controls | Preserve meaningful group/category color, but reduce redundant containers and competing labels; make module discovery and launch hierarchy clearer |
| Settings / Library overlays | Large floating panels sit above a dimmed Home with the persistent dock still present | Review overlay depth, backdrop opacity, panel material, available viewport and navigation suppression as one coherent composition |
| Feature navigation | Home uses a five-item bottom dock with a central quick action; feature Pages use two floating Home/Library shortcuts | These are context-specific navigation models. Evaluate their visual family and ownership without forcing the same geometry or introducing duplicate navigation |
| Stocktake | The setup Page has identity, region input, start action, history/export shortcuts, session rows and a destructive clear action; scanner entry has a distinct high-frequency capture loop | Preserve task sequence and destructive-action clarity. Optimize scan-first hierarchy and density without hiding session state or safety controls |
| Export workflow | The export Page is sparse, with a local-workbook message, file selection and explanatory copy | Avoid stretching a short workflow into a dashboard/card stack; use the available space intentionally and retain a clear file-processing state model |
| Login / keyboard | The login form uses the shared light canvas and a large panel; the keyboard-open capture shows significant viewport compression and a large numeric keyboard | Treat keyboard-open as a first-class layout state. Keep the active field, primary action and account context visible without unnecessary vertical whitespace |
| Bottom navigation / safe area | Floating navigation surfaces are visually prominent and appear over page backgrounds; feature pages use a different bottom shortcut arrangement | Audit content insets, safe-area behavior, dock occlusion and visual weight at real device dimensions |

### Source-traced visual stack — confirmed implementation evidence

Targeted source inspection on `main` at `16f7f8f` confirms that the screenshot-level concern has concrete implementation candidates. This is not yet a computed-style/cascade proof of which declaration wins in every viewport.

| Source owner | Confirmed source behavior | PS-06A disposition |
|---|---|---|
| `ExperienceBackground.tsx` + `native-experience.css` | Login and authenticated Shell mount a fixed `.retailos-background`. The base background itself combines two radial gradients and a linear gradient; pseudo-elements add large circular radial treatments, border and inset/outer shadows; child spans add two more radial glows and a halo; a Brand mark is also rendered | Highest-priority canvas ownership audit. Determine which ambient elements add real identity and which create unnecessary always-on decoration. Do not remove the whole background before checking Brand/motion ownership and route coverage |
| `AuthenticatedAppShell.tsx` | Authenticated Shell additionally mounts `AmbientBackground` (three ambient-orb spans) and `PageGlassDock` (two highlight spans), alongside `ExperienceBackground` | Verify whether these are visible/active in current composition and whether their effects duplicate the background or dock. Trace CSS and actual consumers before retiring either |
| `home-redesign.css` | Desktop `.app-shell` declares two radial gradients plus a linear gradient; `.app-shell::before` adds another radial highlight. Mobile has a separate canvas override | Competing page-level canvas definition. Reconcile with the Shell-owned ExperienceBackground and theme-level `.app-shell` rule; establish one canonical owner per route/platform |
| `theme.css` | A second `.app-shell` radial-gradient background rule exists, alongside semantic surface tokens and elevation definitions | Legacy/overlapping rule candidate. Confirm computed cascade and all consumers before consolidation |
| `Surface` primitive / `surface.css` | Default Surface includes border, inherited radius, panel background and elevation-1. Raised variants add elevation-2/3; interactive variants add another focus shadow | The primitive makes it easy for nested containers to accumulate visual treatments. Review variant use and nesting, not just token values |
| `LiquidDock.css` | Dock uses translucent radial/linear layers, layered shadow/highlight treatment; its quick-action and choice surfaces add further gradients and shadows | Review as one navigation composition. Keep the dock's affordance and selected-state clarity; remove material layers only where they do not improve separation or interaction |
| `mobile-tuning.css` | Home Spotlight notification preview builds pseudo-element backing layers and a notification card with its own radial/linear background, border, outer shadow and inset highlights. Calendar modal also layers radial/linear backgrounds and multiple shadows | Strong candidate for simplification: inspect whether decorative stacked previews add information or merely simulate depth. Preserve notification count/status and actual actionable notice content |
| `ActivePageHost.css` | Page loading backdrop has radial + linear background; loading panel uses translucent panel fill, elevation-3 and an inset highlight | System transition/loading surfaces should share the same depth grammar as dialogs and feature sheets; avoid a separate ornamental material language |
| `settings-dialog.css` | Settings dialog already uses canonical overlay backdrop, raised surface and elevation-4 | This is closer to a semantic overlay pattern; use as a comparison baseline, not an instruction to make every surface raised |
| `stocktake.css` | Core Stocktake content is largely semantic, but the setup area contains separate bordered/panel surfaces for employee identity, zone banner, entry form and action rows; the feature also has a full-height transparent shell override | Review task grouping and containment. Keep operational forms legible and distinct, but avoid redundant framing where spacing and typography can express grouping |

**Important cascade caveat:** `main.tsx` imports global styles in a defined order, while Home, Login and feature components import additional owner stylesheets. The specificity/order interplay must be checked in a real browser at representative routes and breakpoints. A static declaration inventory does not establish the final computed background, shadow, opacity, stacking context or repaint/compositing cost.

**Preliminary conclusion:** the issue is not that DS-02's Warm Neutral palette or DS-01 typography is wrong. The source already contains multiple ambient/background owners, overlapping page canvas declarations and highly layered local treatments. PS-06 should first simplify ownership and composition, then selectively retire obsolete visual paths through a later approved migration. This is not authorization for broad CSS cleanup or mass effect deletion.

### Surface simplification hypothesis — to verify, not a blanket deletion rule

The current captures suggest that the visual roughness is not caused by the DS palette or font selection. It is more likely a combination of inconsistent application of those foundations, multiple background/effect layers, excessive nested surface framing, competing elevations and layout/density decisions. This is a working hypothesis; confirm it against source and rendered computed styles before assigning exact causes.

Use the following target grammar as a review lens:

1. **Canvas:** one owner and one deliberate background treatment per Page/Shell context. Decorative atmosphere is optional and should not be repeated by every nested component.
2. **Content plane:** use the canonical DS surface roles. A content region should not receive a second panel fill/border/shadow unless it establishes a meaningful independent region.
3. **Raised plane:** reserve elevation for controls or content that truly floats above the current plane—e.g. a dialog, menu, popover or transient action surface.
4. **Data and status accents:** use the DS semantic data/category/status roles only for their actual meaning. Do not flatten operational meaning into monochrome, and do not color every card for decoration.
5. **Effects:** each gradient, blur, shadow, translucent layer, glow or inset highlight must have a named purpose. Remove redundant effects and obsolete implementations after tracing consumers.
6. **Motion:** transitions should feel continuous and settled, with clear start/end states and prompt feedback. Avoid motion or blur that merely decorates or delays a frequent retail task.

This grammar is a PS-06 design target for exploration and audit, not permission to change runtime code in PS-06.

### Required platform evidence

- The current screenshots establish only an iPhone presentation baseline.
- Desktop must be captured and reviewed as its own composition: navigation rail, content max-width/grid, whitespace, table/data density, overlays, keyboard/focus and responsive expansion.
- Android must be reviewed on at least one real or representative Android browser/device for safe areas, viewport resizing, font rendering, touch feedback, camera/permission surfaces and navigation placement.
- Do not claim cross-platform visual acceptance until the relevant captures and interaction checks exist.

## 4. Page archetypes are diagnostic, not templates

Use task archetypes to reason about composition, not to force uniform page layouts:

- Discovery and orientation: Home, Module Library.
- Focused identity and form: Login, credential and settings tasks.
- Capture and rapid feedback: Scanner, manual lookup, stocktake entry.
- Transaction and staged workflow: Stocktake Import, review and export.
- Data workspace: inventory, price/cost, product lookup and reporting.
- Configuration and system state: Settings, Update Center, scanner preferences.
- Contextual interruption: dialog, sheet, popover, toast and blocking confirmation.

A Page can combine archetypes. Evaluate meaningful states, not just its default screenshot: loading, empty, populated, error, offline, permission denied, keyboard open, overlay open, long content and completion.

## 5. Creative exploration framework

For each high-value experience, explore composition as a coherent whole:

- Information architecture: what is primary, supporting, contextual, persistent or hidden until requested.
- Layout and geometry: canvas, regions, grid, asymmetry, width, proportion, alignment and responsive reflow.
- Density: comfortable, compact or task-specific; optimize for actual scanning and decision speed.
- Typography: display, task title, labels, body, metadata, metric and technical identifiers.
- Color: semantic meaning, contrast, brand expression, theme and selective emphasis.
- Surfaces and materials: flat, layered, opaque, translucent, image-backed or mixed where justified.
- Effects: shadow, blur, glow, gradient, texture, clipping, masking and compositing; add or remove based on purpose, accessibility and runtime cost.
- Iconography and controls: existing glyphs, new custom icons, illustrations, buttons, control geometry and touch targets.
- Imagery: photography, illustration, diagrams, data visualization and contextual assets where they add information or identity.
- Motion: transitions, feedback, choreography and reduced-motion behavior.
- Navigation: page destinations, local workflow steps, quick actions and persistent controls.
- Responsive behavior: mobile, desktop and tablet contexts as distinct compositions when appropriate.

Do not evaluate a visual direction by a single hero screenshot. It must work with realistic Vietnamese content, retail data, long product names, currency/quantity values, operational statuses and edge states.

## 6. Replacement and extension ledger

Every proposed design change must be classified:

| Change class | Required record | Exit condition |
|---|---|---|
| Replace | Existing element/system, new proposal, why old solution fails, affected consumers, migration and deletion plan | New solution covers required consumers; old path removed or explicitly deprecated with owner and removal condition |
| Extend | Existing contract reused, new capability, integration point, token/API/consumer impact | New capability is connected and does not fork ownership or semantics |
| Recompose | Existing parts retained but hierarchy/layout/relationships change | Ownership and behavior remain valid; obsolete composition removed |
| Retire | Reason, usage evidence, replacement/fallback, compatibility and removal timing | No active consumer or an approved migration exists |
| Explore only | Hypothesis, references, alternatives and evaluation criteria | Remains clearly experimental until explicit decision |

Do not preserve an old effect, component, token or icon merely because it already exists. Equally, do not delete it just because a new concept looks different. Trace consumers and responsibilities first.

## 7. Protected technical invariants

PS-06 may challenge presentation architecture but must not accidentally rewrite product behavior:

- Employee identity, authentication/session and logout lifecycle.
- JourneyController, Page destination identity, transition lifecycle and return context.
- Shell/Page ownership, platform capability policy and navigation registrations.
- Business state, data schemas, IndexedDB/local persistence and snapshot/cache/offline truth.
- Scanner camera acquisition, lease, decoder, feedback and full-screen overlay lifecycle.
- Stocktake revisions/history/export and Stocktake Import parsing, compatibility, recovery and dirty-edit behavior.
- Overlay focus, Escape, body scroll lock, focus restoration and keyboard accessibility.
- PWA install/update consent, update blockers, Service Worker activation and rollback.
- Vite/GitHub Pages base path, deployment separation and Production authorization boundaries.

A visual redesign may require an architectural change, but that change must be explicit and assessed rather than smuggled into a styling task.

## 8. PS-06 work sequence

### PS-06A — Whole-App Experience Mapping
- Reconcile current routes, Pages, overlays, workflows, module registry and feature readiness.
- Identify primary users/tasks, frequency, environment, interruption, operational risk and desired outcomes.
- Map screen states and cross-page journeys.
- Separate verified source facts, observed usability issues, hypotheses and open questions.
- Produce an experience inventory and priority matrix.

### PS-06B — Creative Direction Exploration
- Explore materially different design directions for the whole product and representative page families.
- Use the supplied reference as one inspiration source among others, not as a constraint.
- Compare composition, color, typography, material/effects, iconography, imagery, density and motion.
- Identify which decisions are global, page-family-specific or page-local.
- Record replacement/extension consequences and trade-offs.

### PS-06C — Page Blueprints
- Create page-specific hierarchy, layout, component composition and state blueprints.
- Include desktop/mobile variants and tablet only where product needs justify it.
- Cover normal, empty, loading, error, offline, keyboard-open, overlay and completion states as relevant.
- Use realistic Vietnamese retail data and content.
- Keep business logic and presentation ownership explicit.

### PS-06D — Cross-Page Coherence Review
- Evaluate the app as a connected experience: navigation, page transitions, persistent actions, typography, icon language, color, surfaces and density.
- Detect duplicated patterns, competing hierarchies and accidental inconsistencies.
- Update shared-system proposals only when multiple consumers demonstrate a common need.
- Maintain the replacement/extension ledger.

### PS-06E — Design Decision Package
- Present recommended direction and meaningful alternatives.
- State trade-offs, risks, dependencies and what must be replaced, extended or retired.
- Obtain explicit owner approval by scope.
- Hand approved concepts to PS-07 for prototype/runtime evaluation; do not start broad source migration here.

## 9. Acceptance criteria

| Gate | Required evidence | Status |
|---|---|---|
| Whole-app Page/workflow inventory | Source-backed route, feature, overlay and module map | Partial; initial targeted inventory started |
| Capability/readiness truth | Implemented vs integrating vs planned distinction | Partial; registry inspected, full route reconciliation pending |
| Task and user context | Persona/task/frequency/environment/risk/outcome per experience | Not complete |
| State and journey coverage | Normal, empty, loading, error, offline, overlay, keyboard and completion map | Not complete |
| Creative alternatives | Multiple materially different options where the direction is open | Not started |
| Page blueprints | Approved composition for each in-scope experience | Not started |
| Cross-page coherence | Whole-app review and replacement/extension ledger | Not started |
| Technical feasibility | Architecture, lifecycle, accessibility, responsive, performance and PWA impact | Not complete |
| Owner approval | Explicit approval with scope recorded | Not granted by this document |
| Runtime/source migration | Excluded from PS-06; belongs to later approved phases | Not started |

## 10. Relationship to DS and later PS phases

- DS-00 through DS-03 remain the current Design System foundation. DS work is paused at DS-03 while PS discovers the actual page-level design needs.
- PS may propose new tokens, assets, components, icon families, effects or layout primitives when supported by page/workflow evidence.
- If a proposal changes DS-owned semantics or foundations, record the required DS follow-up instead of silently creating a competing token system.
- PS-07 evaluates selected concepts in a realistic prototype/runtime, including behavior, responsive layout, accessibility and performance.
- PS-08 performs controlled migration after approval, including replacement/deprecation/removal of superseded systems and regression QA.

**Current checkpoint:** PS-06A is active. The next work is to complete source-backed experience mapping and prioritize representative pages/workflows before selecting any global visual direction.


---

# PS-06A — Deep whole-app experience audit

**Audit baseline:** `main` at `16f7f8fc53b89a7d636c2d9700e01041075d1205` for application source.  
**Documentation branch:** `docs/ps-06-page-workflow-presentation`, based on the PS-05 branch commit recorded above.  
**Evidence boundary:** source inspection, existing architecture/acceptance documents and ten owner-supplied iPhone captures. No current-turn browser session, computed-style trace, desktop/Android capture or physical-device test was performed.

Evidence labels used below:
- **Verified source:** directly established by inspected source or an existing technical contract.
- **Screenshot observation:** visibly present in the supplied iPhone captures; does not prove exact CSS ownership.
- **Assessment:** design/architecture interpretation grounded in the evidence.
- **Open validation:** requires runtime/browser/device evidence before implementation.

## A1 — Background & Surface Ownership Audit

### A1.1. Background ownership map

| Layer / owner | Verified implementation | Scope and concern |
|---|---|---|
| Login scene | `App.tsx` mounts `ExperienceBackground experience="login"` in multiple Login render branches | Shared background component is reused by Login; removing it globally would affect authentication and Login identity |
| Login-local atmosphere | `LoginExperience.tsx` also renders `.login-experience__ambient` with two spans | Separate local decorative layer exists on top of the shared ExperienceBackground |
| Authenticated scene | `AuthenticatedAppShell.tsx` renders `ExperienceBackground experience="home"` | Shell-level canvas owner for authenticated experiences |
| Authenticated ambient layer | Same Shell renders `AmbientBackground` with three orb spans | A second atmospheric layer exists independently of ExperienceBackground |
| Authenticated decorative dock | Same Shell renders `PageGlassDock` with two highlight spans | Decorative shell element is separate from the functional Shell navigation |
| Experience CSS | `native-experience.css` gives `.retailos-background` two radial gradients plus a linear gradient; pseudo-elements add large circular forms, borders, radial fills and shadows; child spans add two glow fields and a halo | One component contains multiple simultaneous visual layers before any Page-specific treatment |
| Ambient CSS | `.ambient-background` adds radial + linear backgrounds; orb styling is supplied in global Home CSS | Additional canvas atmosphere is mounted by the authenticated Shell |
| Home canvas | `home.css`, `home-engine.css`, `home-redesign.css` and `theme.css` each declare `.app-shell` background behavior; `native-experience.css` also sets authenticated `.app-shell` background transparent | Multiple owners and overrides make visual responsibility difficult to reason about |
| Responsive canvas | `responsive.css`, `mobile-tuning.css` and `home-redesign.css` contain viewport-specific Home backgrounds/overrides | A mobile-only result may differ materially from desktop because the winning declarations change by breakpoint and source order |
| Power/performance adaptations | `performance.css` and `adaptive-appearance.css` simplify or disable selected ambient and decorative elements | Visual result also depends on pointer class, viewport, motion preference and power mode |

**Confirmed composition facts:**
1. Login has both the shared ExperienceBackground and a Login-local ambient element.
2. Authenticated Shell has ExperienceBackground, AmbientBackground and PageGlassDock simultaneously mounted.
3. Home has multiple stylesheet owners for `.app-shell` background; the global CSS import order and Home's ordered local stylesheet group determine the winner.
4. The source contains performance/power-mode overrides, so a source declaration alone does not prove what a given iPhone/Android/Desktop session displays.

### A1.2. Surface ownership and nesting

| Surface family | Verified implementation | Audit implication |
|---|---|---|
| Shared Surface | Six variants: `panel`, `control`, `raised`, `floating`, `inverse`, `brand`. Base `.surface` adds border, inherited radius, panel background, primary text and elevation-1 | A semantically flat panel still inherits a default shadow unless overridden; inspect every consumer before changing the primitive |
| Raised/Floating | Raised adds elevation-2; Floating adds elevation-3 | A Surface consumer can receive both base and variant declarations in the same cascade; verify computed winning shadow |
| Interactive Surface | Hover promotes to elevation-2; focus-within adds elevation-1 plus focus shadow; error adds a literal shadow ring | State feedback may compete with base elevation; define state layering so focus/error remains visible without unnecessary stacked shadow |
| LiquidDock | Functional dock uses `Surface variant="floating"`; CSS adds selected-indicator gradient, multiple inset/outer shadows, pseudo highlight, and a separate raised action button | Dock is a composite material, not a single floating surface; its total visual weight must be evaluated as one object |
| Settings | Settings/Update Center uses a fixed backdrop and opaque raised panel with elevation-4 | A relatively clear semantic overlay pattern; preserve the distinction between backdrop and foreground |
| Module Library | Mobile sheet uses backdrop + raised panel; Desktop library uses anchored panel with elevation-3 and a pointer notch | Same capability has two platform compositions; share information architecture and semantics, not necessarily shape |
| Stocktake | Main workflow uses a feature-owned full-screen backdrop and panel; internal employee, zone, form, history and review groups have separate surfaces | The operational task has multiple meaningful states; remove only redundant framing, not task boundaries |
| Stocktake Import | Feature CSS includes a page-level workspace, nested zone navigation/workspace, editor/table, preview, history and separate confirmation/review dialogs | Dense workflow needs explicit nesting levels; nested opaque data regions are often functional, but repeated border/background/shadow must be justified |
| Loading / transition | `ActivePageHost.css` and Home loading styles define separate loading/backdrop/panel treatments | Loading is a transient state, not another page design system; align its material with overlay semantics |

### A1.3. CSS cascade and ownership risk

The current global import order in `src/main.tsx` is:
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

Home adds its own ordered stylesheet group:
`home.css` → `home-ux.css` → `home-engine.css` → `home-redesign.css`.

Additional feature styles are imported by their owning lazy-loaded components. This is an intentional delivery/ownership pattern and must not be flattened or reordered as a cosmetic cleanup.

The global `mobile-tuning.css` is 2,592 lines in the inspected main baseline. Its contents include Home layout/typography, notification and modal material, responsive rules, decorative pseudo-elements, animation keyframes and older navigation styling. Its size is a maintainability and cascade-coupling signal, not proof that every rule is obsolete.

### A1.4. Confirmed candidate stack reductions

| Priority | Candidate | Why it is a candidate | Required safety check |
|---|---|---|---|
| P0 | Authenticated background: ExperienceBackground + AmbientBackground + PageGlassDock + Home canvas overrides | Several independent decorative/canvas owners are mounted in one authenticated scene | Verify Login/Home/feature routes, light/dark/adaptive appearance, power mode, and whether BrandMark/orbs communicate required identity |
| P0 | Home `.app-shell` background declarations across theme/home stylesheets | Multiple declarations and media overrides make ownership ambiguous | Browser CSSOM/cascade trace at desktop, mobile, narrow and dark/adaptive states |
| P1 | Surface base elevation inherited by every variant | Panel/control may receive elevation even where flat containment is intended | Map Surface variants to consumers and test focus/error/disabled/interactive states |
| P1 | Spotlight/notification nested pseudo-surfaces | Decorative backplates and inset/outer shadows may simulate multiple cards without adding meaning | Preserve notification state, priority, click targets, contrast and popover layering |
| P1 | LiquidDock material stack | Functional dock has a selected indicator and central action each with several material effects | Test active/inactive states, pointer/touch, reduced motion, keyboard-open and safe-area reachability |
| P2 | Calendar/notification detail entrance blur and layered material in mobile-tuning | Some modal animations use filter blur and layered shadows | Check motion ownership, transition continuity, reduced motion and low-end frame pacing |
| P2 | Stocktake Import repeated workspace framing | Some nested panels are necessary for file/zone/table separation; other borders/shadows may be redundant | Preserve dirty/invalid/ready states, row editing, preview, history, recovery and keyboard navigation |

### A1.5. A1 design disposition

**Keep as semantic foundations for now:** DS-02 canvas/panel/raised/inverse/status/data roles; DS-01 Be Vietnam Pro; Surface role names; overlay/backdrop ownership; reduced-motion and power-conserve policies.

**Recompose or simplify in later approved design/migration work:** duplicate scene atmospheres; repeated canvas declarations; ornamental pseudo-surfaces; default elevation where a flat panel is sufficient; excessive dock material layers; repeated card framing.

**Do not delete in A1:** any source CSS, tokens, components, BrandMark, motion primitive, overlay manager or feature surface. A1 is an audit and replacement ledger, not a source cleanup authorization.

**A1 exit:** source-level ownership map and candidate reduction plan are complete. Runtime winning declarations, actual visual stacking, alpha compositing, frame cost and physical-device behavior remain open and must be evaluated in PS-07 before code migration.

## A2 — Shell, Navigation & Overlay Composition Audit

### A2.1. Shell ownership and platform renderers

| Layer | Verified source contract | Presentation consequence |
|---|---|---|
| Authenticated Shell | `AuthenticatedAppShell` owns authenticated scene and composes the platform Shell root, Journey provider, ActivePageHost and persistent navigation | Pages must not recreate global Shell or own authentication/session |
| Platform Home root | `HomePresentationRoot` selects Desktop, Mobile or Tablet Home wrapper | Platform ownership exists, but wrapper CSS currently uses `display: contents`; wrappers do not themselves establish a distinct geometry |
| Desktop Home | `DesktopHomePresentation` wrapper | Actual geometry is supplied by Home CSS and desktop navigation, not by a dedicated Desktop frame in this wrapper |
| Mobile Home | `MobileHomePresentation` wrapper | Mobile geometry is largely controlled by global breakpoints and Home stylesheet overrides |
| Tablet Home | `TabletHomeCompatibilityPresentation` is explicitly temporary/review-required | Do not claim Tablet is an approved experience |
| Shell Navigation | `ShellNavigation` selects Desktop rail, Mobile LiquidDock or Tablet compatibility renderer | Shared destination contract, different platform presentation |
| Journey Page host | `ActivePageHost` resolves Home, Stocktake and Stocktake Import, mounts the active Page and coordinates Page transition | Page composition can change, but destination identity, lifecycle, guards and return context are protected |

### A2.2. Navigation models

**Desktop**
- Fixed vertical rail, 76px wide, pinned to the left edge.
- App content receives 88px left padding.
- Navigation items stack vertically; Library is a dedicated utility that opens an anchored Desktop library panel.
- A separate action utility may be rendered.
- At short viewport heights the rail switches to top-aligned scrolling.
- This is a compact rail, not a full-width desktop navigation bar.

**Mobile**
- Uses `LiquidDock`, fixed at the bottom with safe-area offsets.
- Current dock has four destination items plus an optional central action slot.
- Dock is hidden when its keyboard-open state is active.
- In Home, the dock can be suppressed by a Page-owned full-screen overlay such as the Home barcode scanner.
- On Feature Pages, Shell navigation is replaced by two fixed `FeatureMobileShortcuts` (Home and Library), not the normal dock.
- Feature shortcuts use a separate fixed layer and elevation-3 surface; the Page content gets a bottom inset to avoid obstruction.

**Tablet**
- Current implementation is a compatibility renderer: Desktop-style vertical rail above the 900px breakpoint and Mobile LiquidDock below it.
- Tablet Home wrapper is explicitly temporary and review-required.
- Product capability policy marks Tablet as review-required for capabilities declared shared on Desktop/Mobile; do not infer that Tablet is fully supported because CSS switches at 900px.

### A2.3. Navigation ownership during Page transitions and overlays

Verified Shell behavior:
- Each Page registers its navigation intent against its Journey Page instance identity.
- Persistent Shell renders the committed Page's navigation registration.
- During a Page transition, Shell navigation stays fixed and cross-fades; it does not join the Page horizontal pan.
- A Page-owned full-screen overlay can suppress persistent Shell navigation.
- Mobile Feature → Feature navigation keeps the two Home/Library shortcuts stable while Page content changes.

These are product interaction contracts, not decorative details. A redesign may change the visual form and placement, but must preserve registration, visibility, inertness, Page transition synchronization and overlay suppression unless a separately reviewed architecture change is approved.

### A2.4. Overlay and transient-surface inventory

| Surface | Current owner / behavior | Interruption model | Design direction to evaluate |
|---|---|---|---|
| Barcode lookup result | HomeScreen; dialog/result surface | Modal but short task | Compact contextual result or focused sheet if it preserves scan continuity |
| Calendar | HomeScreen; dialog with exit state | Modal task | Compact calendar surface with viewport-safe month navigation |
| Notification detail | HomeScreen; dialog with exit state | Modal detail | Distinguish operational alert from informational detail |
| Notification popover | HomeScreen; anchored non-modal popover; no page scroll lock | Non-modal | Preserve anchor, dismissal and scroll context; do not make it a blocking modal by default |
| Module Library on Mobile | HomeScreen + MotionSheet; scroll lock through exit | Full-screen/large sheet depending viewport | Browse-first composition with clear category-to-module hierarchy |
| Module Library on Desktop | Shell-owned anchored panel from Desktop rail | Non-modal anchored panel/dialog semantics | Use available width and keyboard focus; avoid simply stretching the mobile sheet |
| Settings / Update Center | SettingsHub dialog and nested view state; shared body scroll lock | Modal configuration task | One coherent settings workspace; Update Center is a nested destination, not just another card |
| Scanner preferences | Settings/Scanner settings panel; capability-gated | Modal configuration task | Keep controls and persisted preference explanation explicit |
| Home scanner | Home overlay; Shell navigation suppressed while active | Full-screen optical task | Camera-first, high contrast; keep camera lifecycle and optical geometry separate from global surface styling |
| Stocktake | Feature-owned; full-screen on Mobile, centered panel on Desktop per overlay architecture | Full-screen operational task on Mobile / workspace panel on Desktop | Preserve scan loop, session context, review and history |
| Stocktake Import | Feature-owned; full-screen on Mobile, workspace panel on Desktop | Staged data workflow | Preserve table editing, validation, history, preview and recovery; responsive table design is a major concern |
| Journey exit confirmation | System-owned alertdialog with existing lock/focus/Escape contract | Blocking confirmation | Keep it visually distinct from ordinary sheets/popovers |
| Lazy Page loading | ActivePageHost loading surface | Transient Page handoff | Use minimal status feedback; avoid a second hero-like panel or competing background |

The shared overlay contract remains authoritative for body-scroll-lock reference counting, safe areas, bounded content, internal scroll regions, Escape, focus restoration and feature ownership. It does not establish a generic global focus-trap/overlay-stack manager.

### A2.5. A2 design disposition

- Preserve separate Desktop/Mobile navigation renderers and shared destination semantics.
- Re-evaluate whether the current central dock action, four-item destination count, and Feature Home/Library shortcuts remain the right information architecture; do not assume current geometry is permanent.
- Treat Desktop Library, Mobile Library, Settings, Update Center, notification popover and Journey exit confirmation as distinct interaction patterns.
- Reduce decorative material independently from navigation affordance; active state, badge, labels, hit targets and keyboard focus must remain clear.
- Avoid simultaneous visibility of navigation and an overlay where the existing Shell contract suppresses navigation.

**A2 exit:** Shell, navigation, transition visibility and overlay ownership are mapped at source-contract level. Visual browser interaction and focus/scroll acceptance remain open.

## A3 — Page, Workflow & Feature Readiness Audit

### A3.1. Runtime destination truth

The current Journey registry resolves exactly:
- Home.
- Stocktake.
- Stocktake Import.

The resolver requires both a feature Page resolver and `MODULE_REGISTRY.availability === 'ready'`. Registry presence alone does not make a module a navigable Page.

### A3.2. Module readiness from current registry

| Module | Library group | Data source | Registry availability | Journey Page resolver | PS-06 classification |
|---|---|---|---|---|---|
| Inventory | Goods control | Snapshot | Integrating | None | Planned/integration target; no complete Page can be claimed |
| Price & Cost | Goods control | Snapshot | Integrating | None | Planned/integration target; no complete Page can be claimed |
| Products | Goods control | Snapshot | Integrating | None | Planned/integration target; no complete Page can be claimed |
| Orders | Goods processing | Snapshot | Integrating | None | Planned/integration target; no complete Page can be claimed |
| Delivery | Goods processing | Snapshot | Integrating | None | Planned/integration target; no complete Page can be claimed |
| Sales | Sales | Snapshot | Integrating | None | Planned/integration target; no complete Page can be claimed |
| Product Dates | Product Dates | Snapshot | Integrating | None | Planned/integration target; no complete Page can be claimed |
| Stocktake | Stocktake | Snapshot | Ready | Yes | Implemented Page; operational presentation audit required |
| Stocktake Import | Stocktake | Local | Ready | Yes | Implemented Page; workStatus is in-progress; workflow presentation audit required |

`availability` and `workStatus` are separate registry concepts. Stocktake Import is currently `availability: ready` and `workStatus: in-progress`; do not collapse these into one maturity label.

### A3.3. Experience and state matrix

| Experience | Primary user intent | High-value states to design/audit | Critical invariants |
|---|---|---|---|
| Login | Authenticate with employee code | Initial, typing, matched identity, invalid code, submitting, success handoff, keyboard open, short landscape | Local auth behavior, employee identity, input focus, numeric keyboard, auth/session lifecycle |
| Identity transition | Confirm recognized employee and enter workspace | Reveal, active recognition, handoff, reduced motion | App-owned session and Journey entry |
| Home | Orient, inspect notices, find and launch a task | Initial, loading, populated, no snapshot, notices, empty activity, offline, search/filter, popover, dialog, scanner overlay | Home return context, snapshot truth, Shell navigation, overlay/scroll lock |
| Module Library | Discover capability and readiness | Category selected, search, empty results, ready, integrating, disabled/unavailable, mobile sheet, Desktop anchored panel | Registry availability, module identity, launch resolvability |
| Settings | Configure and inspect system | Settings root, Update Center empty/downloading/staged/deferred/error/blocked, scanner settings, development specimen | PWA update safety, local preference persistence, capability policy |
| Barcode Scanner | Capture/resolve a barcode | Permission request/denied, camera starting, preview ready, scanning, decoded, error/retry, manual fallback, close/return | Camera lease, decoder lifecycle, optical geometry, focus/feedback |
| Stocktake setup | Create/select a region and session | No session, region input, invalid region, existing draft, revision conflict/restart, history, exports, destructive clear confirmation | Local persistence, revision/history, safe destructive confirmation |
| Stocktake scan | Record item quantities rapidly | Camera open, decoded item, manual entry, quantity edit, save, duplicate barcode, recent entry, pause, error | Scanner lifecycle, barcode semantics, quantity correctness, local write |
| Stocktake review/export | Inspect captured rows and export | Empty, populated, paginated, edit, export preview, exported/locked revision, history | Revision integrity, duplicate row preservation, export format |
| Stocktake Import | Select and accumulate workbooks | No files, file selection, parse, multiple files, duplicate file, duplicate zone, conflict confirmation, parse errors/warnings | Backward-compatible parser, file/source identity, no silent data loss |
| Import zone editor | Correct and validate data | Valid, invalid, excluded rows, dirty edits, saved, history not persisted, pagination, preview, export, ZIP | Dirty state, row identity, validation, save-before-export, local persistence |
| Activity / notices | Understand operational changes | Empty, unread, priority, stale, actionable, resolved | Source/freshness/actionability; avoid treating all notices as the same severity |
| Data workspaces (future) | Search, compare and inspect retail data | No snapshot, stale snapshot, filters, result, no result, data exception, offline, permission/availability | Snapshot/data contracts and module readiness must be confirmed before blueprints |

### A3.4. Workflow journeys

**Authentication → Home**
- Login and Identity are App-owned, not JourneyController Page destinations.
- Authenticated Shell starts Home after authentication/session resolution.
- Do not move login/session ownership into Page navigation as a design shortcut.

**Home → Stocktake → Home**
- Home launches Stocktake through Journey.
- Home can preserve active section, search query, scroll position and semantic focus key as ephemeral return context.
- Stocktake exit guard protects busy scanner, pending confirmation and uncommitted input.
- Home remount/restore must not lose local Stocktake business state.

**Home → Stocktake Import → Home**
- Import guard protects busy import/history/export operations and dirty/unpersisted zones.
- Confirmation is required before discarding dirty edits or unpersisted result.
- Home return context remains navigation context, not persistence for the import workflow.

**Home → Scanner overlay → Home**
- Home scanner is a Page-owned full-screen overlay.
- Shell navigation is suppressed while scanner is active.
- Camera lease/exit and overlay visibility must remain synchronized.

**Home → Settings → Update Center / Scanner Preferences**
- Settings is a dialog owned by Home/SettingsHub.
- Update Center is a nested Settings view with progress/status and deferred/staged/error handling.
- Scanner preferences are capability-gated and persist locally.
- Do not confuse update deferral with update activation or operational blockers.

### A3.5. A3 design disposition

- Design real navigable Pages first: Login, Home, Stocktake and Stocktake Import, plus their overlays and states.
- Treat integrating modules as future Page-family design targets, not as implemented pages. Their future blueprints can define patterns/hypotheses but must be clearly marked conceptual.
- Use task archetypes rather than one card/page template.
- Preserve the different density profiles: discovery, optical capture, high-frequency count entry, staged workbook editing, configuration and future data workspaces.
- Do not let the visual status of a module imply runtime readiness.

**A3 exit:** current route/readiness truth and major workflow/state inventory are mapped. User frequency, environment/task-time metrics and full feature-level state verification remain open; they cannot be inferred from the registry or screenshots.

## A4 — Desktop, Mobile, Android & Tablet Composition Audit

### A4.1. Evidence currently available

| Platform | Current evidence | What can be concluded |
|---|---|---|
| iPhone / iOS | Ten owner-supplied captures of current RetailOS | Visible baseline for selected Login, Home, Library, Settings, Stocktake and Import states only |
| Android | No current-product screenshot or physical-device evidence supplied | No visual quality, safe-area, keyboard, camera, font rendering or navigation acceptance can be claimed |
| Desktop | No current-product screenshot or browser capture supplied | Source geometry can be audited; rendered quality and whitespace/density cannot be judged from source alone |
| Tablet | No current-product capture; source explicitly calls Tablet Home compatibility temporary/review-required | Tablet experience remains unapproved |

### A4.2. Verified responsive architecture and concerns

- Platform Home wrappers currently use `display: contents`; they are platform markers, not meaningful independent layout frames.
- Home's structural geometry is primarily in shared Home styles with multiple breakpoints, not in separate desktop/mobile composition trees.
- Global `responsive.css` includes legacy breakpoints at 1500px, 1200px, 940px and 700px.
- Home's later styles add their own breakpoints around 1100px, 701px, 700px and 380px.
- `mobile-tuning.css` adds a large number of mobile-only adjustments and older Home selectors.
- Desktop navigation is a fixed 76px vertical rail with an 88px content inset; its labels are 9px and items are vertically stacked.
- Mobile navigation is a fixed bottom dock with labels as small as 9px (8px under 360px) and a raised central action.
- Tablet compatibility switches between rail and dock at 900px, while product capability policy independently marks Tablet review-required. A CSS breakpoint is not a platform capability approval.
- Stocktake Import has explicit Desktop workspace/table behavior and Mobile full-screen behavior; its large feature stylesheet has multiple later override sections and breakpoints. It needs dedicated table/keyboard/short-height review.
- Stocktake is full-screen on Mobile and a centered workspace panel on Desktop per the overlay contract.
- Login has a dedicated compact-landscape stylesheet and must be checked with the keyboard open, not only at full height.

### A4.3. Desktop design risks to verify in runtime

1. **Canvas width and whitespace:** Home content max-width is set in the 1,450–1,480px range across declarations; verify actual centered canvas, rail inset, ultrawide margins and intermediate laptop widths.
2. **Navigation weight:** A 76px fixed rail with 9px labels and a separate Library utility may consume meaningful width while still providing limited text context. Evaluate expanded/collapsed rail or other navigation patterns in PS-06B; do not select before prototype.
3. **Content composition:** Desktop Home's hero, two-column hero content, module groups and lower panels need an intentional grid; do not simply enlarge mobile cards.
4. **Dialog geometry:** Settings and other modal panels need a deliberate max-width and vertical scroll model at short laptop heights.
5. **Data workspaces:** Future Inventory/Price pages should exploit desktop table/filter space without turning every metric into a card.
6. **Import workspace:** Zone navigation, editor table, preview and history need an efficient multi-region layout with horizontal overflow and row editing carefully controlled.

### A4.4. Mobile and Android risks to verify in runtime

1. **Dock occlusion:** Content bottom padding and actual dock height must match at safe-area changes, short viewports and keyboard open/close.
2. **Feature shortcuts:** Home/Library floating shortcuts are a second navigation model. Verify that they do not obscure form actions, scanner controls or bottom table rows.
3. **Keyboard:** Login, Stocktake manual entry, Import table editing and Home search need viewport resize/scroll/focus checks. Hiding the dock is not sufficient if the focused field or primary action is obscured.
4. **Touch target and labels:** Small dock labels are not hit targets, but they affect readability and accessibility. Validate button dimensions and screen-reader names independently.
5. **Dynamic viewport:** Full-screen panels must handle browser chrome, safe areas, orientation and short landscape. Avoid fixed-height assumptions.
6. **Android rendering:** Validate Be Vietnam Pro Vietnamese glyphs, weight synthesis, form controls, status/navigation bars, camera permission, vibration/sound and overscroll on Android Chrome/PWA.
7. **Performance:** Multiple large fixed backgrounds, shadows, pseudo-elements and filter-based entrances must be profiled on representative mid/low-tier Android devices.

### A4.5. A4 design disposition

- Treat Mobile and Desktop as first-class, distinct compositions sharing DS-01/02 semantics.
- Treat Android as a required platform validation target, not as assumed equivalent to iOS.
- Keep Tablet in a review-required track until product scope and actual usage are established.
- PS-06B must produce Desktop and Mobile concepts together for representative pages; PS-07 must evaluate actual browser/runtime and device behavior.
- Do not set final responsive breakpoints from the current legacy CSS values. Choose breakpoints from content/task transitions and test actual viewport constraints.

**A4 exit:** source-level responsive architecture and platform evidence gaps are documented. Desktop/Android/Tablet visual acceptance remains explicitly open.

## A5 — Consolidated Experience Map, Priorities & Handoff

### A5.1. Whole-app priority

| Priority | Experience / concern | Why it comes first | Design work needed |
|---|---|---|---|
| P0 | Canvas/background ownership | Affects every Page; duplicated atmospheres create product-wide visual noise | One canvas owner per experience, clear Shell/Page boundary, explicit dark/spotlight exception |
| P0 | Shell navigation and content geometry | Persistent navigation and feature shortcuts frame every workflow | Desktop/Mobile compositions, content insets, overlay suppression, safe areas and keyboard behavior |
| P0 | Surface nesting/elevation grammar | Repeated panel borders/shadows make the interface visually heavy | Define flat/panel/raised/floating/overlay relationships and remove redundant treatments |
| P1 | Home + Module Library | Main discovery/orientation hub and primary entry to current/future modules | Recompose hero, alerts, search, category groups, module readiness and navigation hierarchy |
| P1 | Stocktake scan workflow | High-frequency operational task with real-time input and data correctness | Scan-first flow, quantity entry, recent capture, review, errors, session context |
| P1 | Stocktake Import | Complex, dense, high-risk workbook editing/export workflow | File intake, conflict resolution, zone navigation, table density, row validation, save/recovery/export |
| P1 | Login / keyboard | Entry point; current screenshots show strong viewport compression when keyboard is open | Focused authentication hierarchy, keyboard-safe geometry and identity handoff |
| P2 | Settings / Update Center | Important system control but secondary to daily task entry | Grouped configuration and clear staged/deferred/blocked update state |
| P2 | Notifications / Activity | Attention hierarchy affects Home but is currently nested with other focal elements | Separate actionable vs informational, freshness, severity and transient vs persistent |
| P2 | Future data modules | Seven modules are currently integrating and lack Journey Page resolvers | Define data workspace archetypes after product/data contract review; do not design as already shipped |

### A5.2. Experience archetypes and page families

| Archetype | Current/future members | Shared principles | Allowed composition variation |
|---|---|---|---|
| Identity / entry | Login, identity handoff | Brand, trust, clear focus, keyboard-aware form | Editorial intro vs focused compact form |
| Orientation / discovery | Home, Module Library | Strong hierarchy, search, category identity, readiness | Asymmetric hero, grouped modules, list-first discovery |
| Optical capture | Home Scanner, Stocktake Scanner | Viewfinder clarity, camera controls, immediate feedback | Full-screen camera, compact control rails, result sheet |
| Rapid operational entry | Stocktake | Low interaction cost, quantity legibility, progress and safety | Scan-first, manual-entry-first, review-first |
| Staged data processing | Stocktake Import | Source provenance, validation, dirty state, recoverability | Multi-pane desktop workspace vs stacked mobile workflow |
| Configuration / system | Settings, Update Center, scanner preferences | Clear state, reversible controls, status transparency | Dialog, page, sheet or grouped settings workspace |
| Data exploration / decision | Inventory, Price & Cost, Products, Sales, Orders, Delivery, Product Dates | Data freshness, filters, comparison, exception visibility | Search/list, table-first, analytical view, task queue |
| Transient interruption | Popover, dialog, sheet, confirmation, toast | Interruption level, context preservation, focus/scroll behavior | Anchored popover, compact sheet, blocking dialog, inline feedback |

### A5.3. Replacement / extension ledger — initial

| Existing system | Proposed disposition | Classification | Evidence / gate |
|---|---|---|---|
| ExperienceBackground + Authenticated AmbientBackground + PageGlassDock | Explore one intentional canvas owner and optional, page-scoped atmosphere | Replace/recompose candidates | A1 source evidence; confirm runtime route coverage and Brand/motion dependencies in PS-07 |
| Multiple `.app-shell` background declarations | Consolidate ownership after computed cascade map | Replace | A1 source evidence; browser winning-declaration trace required |
| Surface default elevation-1 | Reassess base treatment; likely keep flat semantic panel default and elevate only raised/floating roles if consumer audit supports it | Potential replacement to shared primitive | Requires consumer map, focus/error regression and owner decision |
| LiquidDock composite material | Recompose selected indicator/action/dock as one deliberate navigation object | Recompose/possible replace | A2 source evidence; test keyboard, safe area, active state, touch and reduced motion |
| Home/Library feature shortcuts | Retain two destination semantics but explore a lighter/less intrusive form | Recompose | A2 source contract; ensure Page navigation and overlay behavior remain |
| Settings dialog and Update Center nested view | Explore a coherent settings information architecture; preserve update lifecycle | Recompose/extend | A2/A3 evidence; PWA update safety remains protected |
| Stocktake and Import nested panels | Flatten redundant framing selectively; retain task and data boundaries | Recompose | A3 states and feature contracts; no business behavior change |
| Legacy mobile-tuning rules | Inventory by consumer and migrate/remove in bounded slices | Retire only after proof | A1 cascade/consumer tracing; never bulk-delete by file age/size |
| DS-01 Be Vietnam Pro / DS-02 semantic palette | Keep as shared foundation | Keep | Owner-confirmed; no replacement proposed |
| Semantic status/data/category color roles | Keep and apply contextually | Extend only if a documented semantic gap exists | DS-02 and current theme token source |

### A5.4. Priority validation matrix

| Validation | Required before PS-06B concept selection | Required before PS-07 prototype approval |
|---|---|---|
| Source ownership | A1 background/surface owners and consumers mapped | Confirmed by actual computed styles |
| Shell/navigation | A2 Desktop/Mobile/Tablet/overlay behavior mapped | Interaction/focus/safe-area tests |
| Page readiness | A3 route and registry truth mapped | Representative ready Pages load and return correctly |
| Workflow states | Major state/journey matrix defined | Key states exercised with realistic data |
| Responsive | A4 source breakpoints and evidence gaps documented | Browser viewport + physical iOS/Android/desktop acceptance |
| DS integration | Existing Be Vietnam Pro and semantic palette identified | Approved concept consumes canonical DS roles or records DS change request |
| Replacement/extension | Initial ledger created | Each selected change has migration/removal or integration plan |

### A5.5. PS-06A completion statement

PS-06A1–A5 are complete at the **source-grounded discovery and architecture-mapping level** for the currently inspected application baseline:
- A1: background/surface ownership, duplicate canvas declarations, elevation and effect candidates mapped.
- A2: Shell, navigation, Page-transition visibility and overlay ownership mapped.
- A3: Journey resolver truth, module readiness, principal workflows and state matrix mapped.
- A4: Desktop/Mobile/Tablet source architecture and Android/Desktop evidence gaps documented.
- A5: whole-app priorities, page archetypes and initial replacement/extension ledger consolidated.

This does **not** claim:
- Full runtime CSSOM/computed-style or pixel-level audit.
- Desktop, Android or Tablet visual acceptance.
- Physical iOS/Android keyboard, camera, safe-area or scrolling acceptance.
- Complete task-frequency/user-research or operational task-time evidence.
- Owner approval of an art direction or page blueprint.
- Runtime implementation, code migration or CI validation for a redesign.

Those are deliberate next gates, not hidden assumptions.

**Next workstream:** PS-06B — Creative Direction Exploration. Explore materially different ways to compose the existing DS-01/DS-02 foundation, beginning with representative Home/Module Library, Stocktake and Stocktake Import experiences. Bring Desktop and Mobile together in each direction; include Android behavior in the validation plan. Do not start broad source changes until a direction is reviewed and approved.
