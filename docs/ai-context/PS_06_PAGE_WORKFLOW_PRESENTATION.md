# PS-06 — Page & Workflow Presentation

**Status:** PS-06A1–A5 source-grounded audit, PS-06B creative exploration and PS-06C representative page blueprints complete at documentation/design level. PS-06D cross-page coherence and migration map is next. No runtime implementation or final visual direction is owner-approved by this record.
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


---

# PS-06B — Creative Direction Exploration

**Status:** Creative exploration and design-direction proposal; owner decision pending.  
**Date:** 2026-12-03  
**Parent:** PS-06A1–A5, completed at source-grounded discovery/architecture-mapping level above.  
**Scope:** Whole-app experience direction, visual language, representative page composition, workflow-specific information hierarchy, platform composition, and replacement/extension strategy.  
**Explicit non-scope:** No React/CSS/token/component/dependency/runtime/business/data/PWA changes; no prototype or final art-direction approval is claimed.

## B0. Design brief and evidence discipline

PS-06B starts from the actual RetailOS product and the source-grounded A1–A5 audit. It is not a fresh generic UI exercise.

### B0.1. Non-negotiable design authority

1. **DS-01 remains the typography foundation:** Be Vietnam Pro is the Brand/UI anchor. Preserve the role-based type system and evaluate a different family only when an actual role/reading/data need demonstrates a gap. Do not introduce a second font system for visual novelty.
2. **DS-02 remains the semantic color foundation:** Warm Neutral / Deep Ink / Retail Red / Cool Accents, with existing Light, Dark and Hybrid pairings. Reuse canonical roles; do not create a parallel palette, CSS variable namespace, theme provider or page-local semantic token system.
3. **Color must retain business meaning:** Brand/action, operational status, department/category identity, data visualization and decorative accent are separate semantic purposes. A green department identity is not a success state; amber category identity is not a warning; red brand identity is not automatically destructive.
4. **One product, distinct workspaces:** Login, Home, Scanner, Stocktake, Import/Export and Settings may use different composition and density. They must still read as RetailOS through typography, semantic color, interaction behavior, navigation semantics and consistent quality.
5. **No AppSheet reskin or generic admin dashboard:** RetailOS is an operational retail workspace. Interfaces must communicate real retail entities, source provenance, quantities, units, price/cost, department/category, barcode, session, import validation and data freshness only where those concepts are actually supported.
6. **No Liquid Glass dependency:** Do not make translucent blur, glass panels, glowing orbs or floating capsules the defining visual system. Material effects are optional tools for separation, never the product identity.
7. **No copy of the inspiration application:** Use it to explore composition, rhythm, hierarchy, mixed light/dark balance and motion. Do not copy its palette, content semantics, layouts or decorative motifs.
8. **No visual feature may invent product behavior:** A card, metric, alert, chart, action or workflow step must map to a current source/contract or be explicitly marked as a future concept requiring product approval.
9. **No parallel implementation paths:** If a future design replaces an existing background, surface, dock or overlay, the old path must have a consumer inventory, migration plan, regression gate and retirement/removal step. Do not leave both systems active indefinitely.
10. **Proposal is not approval:** All directions and recommendations in PS-06B are proposals until the owner selects a scope and direction. PS-07 is the separate runtime prototype gate; PS-08 is the controlled migration gate.

### B0.2. Evidence labels

- **Verified product/source fact:** confirmed by current source, module registry or canonical domain contract at its recorded baseline.
- **Current visual observation:** visible in the ten owner-supplied iPhone screenshots; not proof of exact DOM/CSS ownership.
- **Design hypothesis:** a proposed way to improve clarity, hierarchy or task efficiency; requires concept review and/or prototype evidence.
- **Future concept:** applies to a module/workflow that is not currently a ready Journey Page; must not be represented as shipped functionality.
- **Open validation:** requires runtime, browser, data fixture, user task or physical-device evidence.

### B0.3. What PS-06B must optimize

| Quality dimension | Required outcome | Failure condition |
|---|---|---|
| Operational clarity | The user can identify current workspace, current task, relevant data and next safe action | Attractive composition hides the task or its state |
| Information hierarchy | Primary action and high-value information are visually dominant; secondary metadata stays quiet | Every card, badge and number competes for attention |
| Density fit | Density follows the work: browse, scan, count, compare, configure or edit | One card density is forced onto every workflow |
| Data integrity communication | Source, freshness, validation, dirty state, exclusion and persistence are explicit when relevant | Decorative status implies a business fact that is not true |
| Navigation continuity | Users can move between ready workspaces and global actions without losing context or bypassing guards | Navigation is hidden, duplicated or coupled to a feature's local state |
| Platform fit | Desktop uses available workspace area; Mobile protects focus, touch, safe areas and task continuity | Desktop is an enlarged phone screen or Mobile is a compressed desktop table |
| Visual restraint | Decoration supports hierarchy, identity or state | Backgrounds, borders, shadows and glows compete with content |
| Engineering integrity | One owner per visual responsibility; bounded replacements; no dead/duplicate paths | New design is layered over legacy rules and left unresolved |
| Accessibility/performance | Contrast, focus, reduced motion, keyboard, scrolling and low-end rendering remain first-class | Blur, animation or subtle contrast undermines task completion |

## B1. Creative direction options

Three materially different directions are evaluated. They share the same DS-01/DS-02 foundation; the differences are in composition, hierarchy, geometry and the amount of visual expression—not in parallel design systems.

### B1.1. Direction A — Quiet Operational Canvas

**Thesis:** Make the work itself the visual focus. The application canvas is calm and mostly neutral; typography, spacing, alignment and a small number of purposeful accents establish hierarchy.

**Composition**
- One intentional canvas treatment per experience. Prefer a stable semantic canvas over several permanently visible ambient gradients and blurred decorative forms.
- Pages use broad, unframed content regions when grouping is already clear through spacing and alignment.
- Use a border, fill or elevation only when it communicates a real boundary, selected state, data grouping or interruption level.
- Primary actions are visually decisive but not oversized. Secondary actions become quieter text/outline actions.
- Large display typography is reserved for page identity or a genuinely important value, not repeated across every card.
- Use asymmetric composition sparingly: one dominant content region with a smaller contextual region where it helps the task.

**Strengths**
- Strong operational readability and low visual noise.
- Easier to maintain across different workflows and content density.
- Lower risk of nested card/elevation accumulation.
- Good foundation for long work sessions and mixed data quality.

**Risks**
- If reduced too far, pages may become visually generic or lose RetailOS identity.
- Home can become a plain list unless category, brand and priority hierarchy are composed deliberately.
- Needs strong typography and spacing discipline; cannot rely on decoration to create hierarchy.

**Best fit:** Stocktake, Stocktake Import, settings, data-heavy workspaces and dense operational tasks.

**Do not interpret as:** Remove all brand expression, remove all surfaces, make every page white, or flatten meaningful status/data grouping.

### B1.2. Direction B — Editorial Retail Workspace

**Thesis:** Give each workspace a recognizable editorial composition: strong page identity, asymmetry, intentional typography, selective color fields and clear transitions between overview and work.

**Composition**
- A page may begin with a compact identity/header region and one dominant focal region, rather than a uniform grid of equal cards.
- Use a large title, contextual description or key operational signal only when it helps the user orient.
- Allow one page-specific composition feature: a hero-like summary, a category rail, a large scan area, a data table, a timeline or a staged workflow.
- Use DS-02 brand/category accents contextually; avoid repeating the same colored tile treatment everywhere.
- Light and dark surface pairings may coexist within one page only when they clarify a real hierarchy (for example, a brand identity region or a camera viewfinder), not as arbitrary decoration.
- Motion should reveal hierarchy and state, not animate every card.

**Strengths**
- Strong product personality and more memorable Home/Library composition.
- Supports contextual/asymmetric layouts without requiring a new color or type system.
- Better expresses that different Pages are different workspaces.

**Risks**
- Can drift into a marketing dashboard if hero regions dominate operational content.
- Repeated editorial headers can waste vertical space on Mobile.
- In dense workflows, decorative composition may reduce visible working area.
- Requires a strict rule for when a page earns a hero/large focal region.

**Best fit:** Home, Module Library, Login/Identity and selected overview states.

**Do not interpret as:** A hero banner on every page, large display typography for every metric, or an editorial redesign of a dense data editor.

### B1.3. Direction C — Command Surface

**Thesis:** Treat RetailOS as a compact command environment. Navigation, task state, filters, data and actions are organized for rapid repeated operations with strong information density.

**Composition**
- Persistent workspace framing and clear navigation landmarks.
- Compact headers, toolbars, filters, dense lists/tables and keyboard/touch-efficient controls.
- Strong alignment and predictable placement of actions.
- Selected state, validation, dirty state and data freshness are explicit and persistent.
- Desktop can use multiple coordinated regions; Mobile reorganizes the same task into a focused sequence rather than shrinking the desktop arrangement.
- Surface depth is minimal; state is communicated primarily by type, position, semantic color and shape.

**Strengths**
- Excellent potential for Stocktake Import and future data-intensive workflows.
- Efficient for repeated scanning, reviewing, comparing and editing.
- Clear operational state and less decorative overhead.

**Risks**
- Can feel overly technical or dense for Home, Login and first-time discovery.
- May overemphasize controls and reduce the sense of a coherent retail product.
- Small labels and dense toolbars can become inaccessible on Mobile.
- Should not become a universal layout mandate.

**Best fit:** Stocktake Import, table-heavy data workspaces and advanced operational review.

**Do not interpret as:** A command-line aesthetic, universal compact typography, or forcing Mobile into a desktop multi-pane layout.

### B1.4. Comparative evaluation

Scores are directional design assessments, not measured user outcomes. Scale: 1 = weak fit, 5 = strong fit.

| Criterion | A — Quiet Canvas | B — Editorial Workspace | C — Command Surface |
|---|---:|---:|---:|
| Operational readability | 5 | 4 | 5 |
| Product identity / memorability | 3 | 5 | 3 |
| Home / discovery | 3 | 5 | 3 |
| Dense data editing | 5 | 3 | 5 |
| Repeated operational actions | 5 | 4 | 5 |
| Mobile focus / viewport efficiency | 5 | 4 | 3 |
| Low decorative complexity | 5 | 3 | 5 |
| Risk of generic appearance | 3 | 2 | 3 |
| Risk of over-design | 1 | 4 | 2 |
| Risk of over-density | 1 | 2 | 5 |

**Interpretation:** No single direction should govern every Page. A is the strongest baseline for sustained work and restrained surfaces; B provides the most distinctive Home/identity composition; C provides the strongest dense-workspace model. Treating one direction as a universal template would recreate the very uniformity PS-06 is intended to avoid.

## B2. Recommended exploration hypothesis — Contextual Retail Workspace

**Status: Recommended proposal; not owner-approved.**

Combine the restraint of A, the composition and identity of B, and the task density of C according to the actual workflow. This is a composition strategy, not a fourth token system or a fixed template.

### B2.1. Shared visual principles

1. **Canvas first, decoration second.** Establish a stable, legible base canvas. Use no more than one intentional atmospheric treatment in a given experience unless a specific task has a functional reason for another layer.
2. **Hierarchy through layout before material.** First use alignment, whitespace, type scale, grouping and content order. Only then add a border, fill, shadow or backdrop if the boundary is otherwise unclear.
3. **One dominant focal point per viewport.** The focal point may be a Home overview, a scan viewfinder, a current stocktake session, an import validation result or a focused settings task. Do not create several simultaneous hero elements.
4. **Color is semantic, not confetti.** Retail Red is reserved for brand/action emphasis and the exact status/destructive roles defined by DS-02. Department/category identity and data visualization keep their separate meanings.
5. **Surface depth expresses interruption and ownership.** Page canvas, content grouping, raised control, anchored popover, modal and full-screen task are distinct levels. Do not give every nested container the same border, radius and shadow.
6. **Typography carries information hierarchy.** Use Be Vietnam Pro role semantics; numbers, identifiers, barcodes, prices and quantities must be optically clear and aligned. Do not make all data look like marketing metrics.
7. **Motion is contextual.** Use the existing motion/Journey contract for Page transitions and reduced motion. Local animation is reserved for state change, reveal, progress or direct manipulation. Never add decorative perpetual motion as a substitute for hierarchy.
8. **Distinct page composition, common behavior.** Shared controls should behave consistently, but a scanner, data editor, Home overview and settings workspace should not look like variants of one card layout.

### B2.2. Composition grammar proposal

| Region | Role | Preferred treatment | Avoid |
|---|---|---|---|
| App canvas | Establish environment and theme | One semantic canvas owner; quiet base with optional restrained context accent | Multiple independent full-screen ambient stacks |
| Page identity | Tell the user where they are | Compact title, optional short contextual line, clear back/close only where Journey contract permits | Oversized hero repeated on every Page |
| Primary work region | Main task or data | Task-specific layout: scan area, table, form, overview, staged workflow | Wrapping every region in a floating card |
| Secondary context | Supporting information | Inline grouping, side region on Desktop, collapsible/stacked region on Mobile | Duplicate panel framing around every field |
| Operational state | Ready/loading/empty/error/dirty/saved/stale | Explicit text + semantic state + action when applicable | Color-only status, unexplained badges or invented percentages |
| Primary action | Complete the current task | Stable placement and strong semantic emphasis | Multiple competing primary buttons |
| Secondary action | Supporting task | Text/quiet/outline treatment | Same weight as primary action |
| Transient surface | Short interruption or choice | Anchored popover, compact sheet or blocking dialog according to interruption semantics | One generic modal for every interaction |
| Navigation | Change workspace or open global action | Shell-owned persistent platform navigation | Page-local duplicate navigation |
| Data region | Inspect/edit business data | Purpose-fit table/list/form with explicit unit, identifier and row state | Metric cards used as a substitute for real data structure |

### B2.3. Surface hierarchy — proposed use, existing semantic roles only

This is a usage proposal over the current DS-02 and Surface contract, not a new token set.

| Conceptual level | Intended purpose | Candidate existing role | Design rule |
|---|---|---|---|
| L0 — Canvas | Page/environment | DS-02 canvas | Owns the page background; no nested page-wide background competing with it |
| L1 — Content grouping | Related content in the same plane | DS-02 panel / subtle | Prefer spacing and type; add a subtle boundary only when grouping needs reinforcement |
| L2 — Interactive control | Inputs and actionable controls | DS-02 input/control | Focus, disabled, error and selected states must remain distinguishable |
| L3 — Raised work object | A truly independent task object or selected/active region | DS-02 raised | Use selectively; not as the default for every section |
| L4 — Transient foreground | Popover, sheet, dialog or temporary task | DS-02 raised/inverse plus overlay contract | Backdrop and foreground are separate responsibilities; match interruption level |
| Special — Brand/inverse | Brand identity or intentional high-contrast region | DS-02 brand/inverse | Use only where it improves identity or readability; do not turn every page into a dark/light patchwork |

**Important:** The conceptual levels describe relationships, not a requirement to create five nested DOM containers. A flat page may use only L0 and L1. A modal may use L0 + a backdrop + L4. Avoid building a component stack simply to represent every conceptual level.

## B3. Representative page composition proposals

These are design blueprints for exploration, not claims that every proposed control or data element exists in the current runtime. Current business operations and readiness remain authoritative.

### B3.1. Login and Identity

**Verified workflow:** employee-code authentication, identity recognition and authenticated handoff. The authenticated navigation shell is not shown during Login.

**Proposed composition**
- A focused entry composition with a clear RetailOS identity and one dominant authentication task.
- Brand treatment is present but secondary to the active credential field and primary continuation action.
- The employee-code field remains the primary focus. Error, submitting and recognized-identity states have distinct feedback.
- The identity handoff is a deliberate transition state, not a second login page.
- Keyboard-open and compact-landscape states are designed as first-class layouts. The field, validation and primary action remain reachable; decorative intro content yields first.
- The Login canvas may retain a distinct identity treatment from authenticated workspaces, but it must not require the authenticated Shell background stack.

**Do not change:** credential format, local authentication/session behavior, employee identity ownership, focus behavior or App-owned Login → Identity → authenticated handoff.

**Validation:** keyboard open/close, invalid and recognized identity, short landscape, reduced motion, Vietnamese text and physical iOS/Android input behavior.

### B3.2. Home — orientation and task discovery

**Verified purpose:** orient the employee, surface supported notices and provide access to Home sections, ready modules and global actions. The Activity section is currently a placeholder, not an operational feed.

**Proposed composition**
- Home should read as a workspace, not a generic analytics dashboard.
- Use a compact page identity and a deliberately selected focal region. The focal region may communicate current operational context only when its source and meaning are real.
- Distinguish three information classes:
  1. **Operational notices:** source-backed information requiring attention or action.
  2. **Navigation/discovery:** categories and modules with their actual availability/readiness.
  3. **Global actions:** Shell-owned entry points such as Scanner, Calendar, Notifications or Settings where current contracts permit.
- Avoid presenting module readiness as business success or using decorative KPI tiles when no supported KPI contract exists.
- Category identity may use DS-02 category accents, but category color must not be mistaken for status.
- The lower part of Home should be intentionally composed: useful content, discovery or a genuine empty state—not filler panels added to balance the page.
- Activity remains an explicit placeholder/empty state until a real activity feed, data source and business meaning are approved.

**Desktop proposal:** a composed overview with a main information column and a secondary contextual/discovery region when content warrants it. Use the width for comparison and hierarchy, not for simply making every card wider.

**Mobile proposal:** one clear reading sequence; reduce decorative hero height, preserve the most useful first-screen content and place navigation/actions where they do not obstruct the active content. Avoid a fixed multi-column layout that collapses into a long stack of equally weighted cards.

**Do not change:** Home section identity, Module Library readiness, Home return context, global-action ownership, notification semantics or snapshot truth.

### B3.3. Module Library — capability discovery, not a dashboard

**Verified workflow:** Module Library reads the canonical module registry. Only modules with an implemented resolver and ready availability are navigable Pages. Integrating/placeholder entries must not be presented as working destinations.

**Proposed composition**
- Treat category as the browse structure and module as the actionable capability.
- Make module name and purpose primary; readiness is explicit but visually subordinate to the name.
- Ready, integrating, unavailable and platform-review states must not collapse into one generic disabled card.
- Search and category selection should help find a capability without hiding its readiness.
- Category color is identity, not status.
- Use one concise module row/tile with a clear action affordance; avoid repeating category badge, count badge, status chip and outlined button if they all communicate the same thing.
- Preserve Desktop's anchored Library relationship to the Shell and Mobile's browse-first full-height/large sheet. They share information architecture and registry truth, not identical geometry.

**Future module guard:** Inventory, Price & Cost, Products, Orders, Delivery, Sales and Product Dates are currently integrating in the PS-06A registry audit. They may be shown as clearly labeled integration states if current product policy wants discovery, but must not receive invented page content, KPIs, filters or actions in PS-06B.

**Do not change:** module IDs, registry ownership, availability/workStatus distinction, Journey resolver requirements or platform capability policy.

### B3.4. Stocktake — high-frequency operational workflow

**Verified workflow:** Stocktake is a ready Feature Page with feature-owned session/region state, scan/manual entry, quantity capture, review/history and export behavior. Scanner/camera lifecycle and local persistence remain protected. Camera-only scanning is Mobile-scoped by current capability policy; manual lookup remains shared.

**Proposed composition**
- Treat Stocktake as a working instrument, not a dashboard.
- The active session/region identity and current task state must be visible without consuming the entire viewport.
- Setup should prioritize the actual next operation: select/create the correct region/session, then begin counting. History/export and destructive clearing remain available but visually secondary.
- During counting, the item identity and captured quantity are the primary content. Barcode/product description must be distinguishable from quantity input; quantity editing must not be confused with stock-on-hand or sales metrics.
- Scanner controls should support the capture loop with immediate decoded/error feedback. Do not bury the viewfinder under decorative overlays or place nonessential cards over the optical area.
- Recent captures and progress may support confidence, but only show values that are derived from actual session records. Do not invent completion percentages or expected totals.
- Review/export should make the captured data and its revision/session context explicit. Destructive actions remain visually and interaction-wise separate from normal continuation.

**Desktop proposal:** centered operational workspace or split layout where setup/session context and the active count region can coexist without excessive card nesting. Use available width for item context/review, not for decorative empty space.

**Mobile proposal:** camera-first when scanning, compact task header, thumb-reachable controls and a clear manual fallback. When camera is unavailable/not offered, manual entry remains a first-class shared route where the existing policy allows it. Keep safe-area and keyboard behavior explicit.

**Do not change:** quantity semantics, barcode-to-product resolution, session identity, revision/history, local persistence, export data, duplicate handling, camera lease or scanner decoder/runtime.

### B3.5. Stocktake Import — staged data-processing workspace

**Verified workflow:** Stocktake Import is a ready Journey Page but its workStatus remains in-progress. It owns a separate local import/edit/history/export workflow. Existing workbook compatibility and parser behavior are protected. The workflow includes source-file intake, zone mapping, validation, excluded-row recovery, editable data, preview, history and export.

**Proposed composition**
- Present the process as a staged data workflow, not a collection of unrelated cards.
- Keep the selected source/workbook context visible while the user navigates zones and edits rows.
- Separate these concepts clearly:
  1. Source files and their identity.
  2. Zones/sections and their mapping/selection.
  3. Parsed and editable rows.
  4. Validation, excluded rows and recoverable issues.
  5. Save/dirty/persisted state.
  6. Preview and export result.
  7. Import history and recovery.
- Validation should be close to the affected row or zone. A global summary may help orientation, but must not hide row-level evidence.
- Dirty edits, unsaved state, excluded rows and parse warnings need different semantics. Do not use one generic warning color/badge for all of them.
- Preview must be visually distinguishable from the editable source. Export success must not be implied before the file is actually created.
- Use compact table/list density on Desktop while preserving row identity, units, source fields and editing affordances.
- On Mobile, reorganize into a clear sequence or focused subviews; do not compress the desktop multi-region workspace into unreadable columns or a horizontally scrolling card maze.
- The export step should be intentionally sparse when there is no additional task. Do not add decorative dashboards to fill unused space.

**Do not change:** parser input/output contracts, legacy workbook compatibility, quantity resolution precedence, excluded-row recovery, row identity, zone mapping, local history/persistence, TXT/ZIP behavior or export format. Any visual affordance must map to a real state/operation.

**Required source-contract references:** STOCKTAKE_FILE_IMPORT.md and the current Stocktake Import implementation/acceptance records remain authoritative. PS-06B does not redefine business rules.

### B3.6. Settings and Update Center — system configuration

**Verified workflow:** Settings is a global transient surface; Update Center is a nested Settings view. PWA update safety includes staged/deferred/blocked/error states and must not be confused with immediate activation.

**Proposed composition**
- Settings is a configuration workspace, not a second Home dashboard.
- Group controls by user intent and consequence. Keep current value, changed value and persistence/availability visible where relevant.
- Update Center separates update discovery, download/progress, staged update, deferred state, blockers, error and safe activation.
- A deferred update is not a failed update; a staged update is not an activated update; a blocker is not an ordinary informational notice.
- Scanner preferences remain capability-gated and do not become a generic cross-platform setting merely because the visual panel is shared.
- Keep modal/sheet geometry proportional to the task. Do not make every setting group a raised card.

**Do not change:** Service Worker/update activation/rollback, update blockers, local preference persistence, platform capability policy or scanner settings semantics.

### B3.7. Scanner, notification and calendar transient surfaces

**Scanner:** optical task first. Preserve camera lifecycle, permission/error/decoded states, viewfinder geometry, feedback and manual fallback. Remove decorative surfaces only when they do not aid optical focus or control recognition.

**Notification popover:** remain non-modal and anchored when its current contract says so. Distinguish operational notices from informational/system notices; preserve source, freshness and actionability. Do not silently turn a popover into a blocking modal.

**Calendar:** optimize date selection and viewport-safe month navigation. Do not add a second navigation model or unrelated dashboard content.

**Barcode lookup result:** keep product identity and lookup result clear, with the result connected to the invoking task. Do not imply a stock or price fact that is not in the returned source.

**Journey exit confirmation:** preserve System-owned alertdialog semantics and guard transaction. Its visual style may be refined, but it is not a generic sheet or a Page-owned confirmation.

## B4. Platform composition strategy

Desktop and Mobile are distinct presentation contexts over shared product/domain semantics. Tablet remains review-required; a responsive breakpoint does not approve Tablet support.

### B4.1. Desktop

**Design objective:** use width for simultaneous context and efficient work, not for oversized cards.

- Keep the authenticated Shell persistent and its destination identity consistent.
- Evaluate the current narrow 76px rail as a composition choice, not an invariant visual style. Its 76px width and 88px content inset are source facts, not target dimensions.
- The active Page owns the workspace. A Desktop Page may use a main region plus a contextual side region when the task genuinely benefits.
- Dense data workspaces may use tables, filters, detail panes and preview regions. Only implement regions supported by the feature's actual workflow.
- Keep anchored Library and global quick actions in Shell ownership.
- Short-height laptops need bounded panels and internal scroll regions; avoid making the whole document scroll behind a fixed navigation frame.
- Do not simply increase Mobile padding and card widths to create Desktop.

### B4.2. Mobile

**Design objective:** protect the active task, touch accuracy, reading order and viewport space.

- Preserve the distinction between Home navigation and Feature Page shortcuts unless a reviewed information-architecture change proves a better pattern.
- Bottom navigation must not obscure the final actionable content. Safe-area, actual dock height and Page bottom inset must agree.
- Keyboard-open is a separate layout state for Login, manual entry, search and Import editing. Hiding the dock alone does not prove that focus, action and content remain visible.
- Use vertical sequencing and focused subviews where simultaneous panes would be too small.
- Camera experiences prioritize the optical region and controls; do not place decorative overlays over the viewfinder.
- Keep important data labels and units visible. Never truncate an identifier or quantity in a way that changes business meaning.
- Touch targets and focus indication are separate from small visual labels; test both.
- Avoid full-screen sheets for every transient task; interruption level and workflow continuity determine the surface.

### B4.3. Android and Tablet

- Android is a required validation target, not an assumption that iOS CSS will behave identically. Validate Chrome/PWA system bars, dynamic viewport, safe areas, keyboard, camera permission, focus, font rendering and performance on representative hardware.
- Tablet remains review-required under the platform policy. Do not create an implied Tablet layout merely by interpolating Desktop and Mobile breakpoints.
- Any future Tablet direction requires an explicit product decision about shell, navigation, layout, touch/keyboard and supported workflows.

## B5. Replacement, extension and retirement strategy

This section turns PS-06A's candidate list into a controlled design replacement plan. It does not authorize source deletion.

| Existing solution / owner | Proposed target | Change type | Required migration / retirement proof | Priority |
|---|---|---|---|---|
| ExperienceBackground + Login-local ambient + Authenticated AmbientBackground + PageGlassDock + Home canvas overrides | One clearly owned canvas per experience; optional local identity/task accent only when justified | Recompose; likely retire redundant decorative layers | Enumerate Login/authenticated routes and all consumers; identify BrandMark/motion dependencies; computed-style capture by theme/viewport/power mode; migrate each owner; remove retired markup/CSS; verify no dead selector | P0 |
| Multiple .app-shell background declarations | One canonical canvas owner; Page-specific surface only where semantically needed | Consolidate/replace | CSSOM winning-declaration map; import-order/route inventory; responsive and theme regression; delete old declarations after consumer proof | P0 |
| Surface base elevation applied broadly | Flat semantic grouping by default where appropriate; raised/floating reserved for true separation/interruption | Refine shared primitive usage/API only if consumer audit supports it | Inventory all Surface consumers/variants; verify focus/error/disabled/hover states; update tests and migrate consumers; no parallel "new Surface" | P0 |
| LiquidDock composite material | A coherent navigation object with clear active, action and touch/focus affordances | Recompose | Preserve Shell registration, active-state timing, overlay suppression, keyboard state, safe area and reduced motion; remove old highlights/shadows after runtime proof | P1 |
| Feature Home/Library shortcuts | A coherent Feature navigation treatment consistent with Shell identity but optimized for two destinations | Recompose | Preserve Page-to-Page navigation and return context; verify content inset, overlay and focus behavior; do not duplicate dock state | P1 |
| Home Spotlight and notification pseudo-surfaces | One hierarchy for notice preview, popover and detail; distinguish priority and interruption | Recompose | Preserve notice source, freshness, unread/action state, anchor/dismissal, non-modal vs modal behavior; delete old pseudo-layers after regression | P1 |
| Module Library category tiles/chips/counts/outlined actions | Category-led browse structure with one clear module action and explicit readiness | Simplify/recompose | Preserve module registry IDs, readiness, category identity and Desktop/Mobile composition; no invented ready pages | P1 |
| Stocktake setup/count/review surfaces | Task-first setup and scan/count workspace with deliberate state hierarchy | Recompose | Preserve session, region, quantity, barcode, revision, history, export and scanner lifecycle contracts | P1 |
| Stocktake Import nested workspaces | Staged source → zone → rows/validation → preview → export/history workspace | Recompose; retain semantically necessary regions | Full state/operation matrix; real workbook fixtures; dirty/invalid/excluded/recovered/history/export regression; do not flatten meaningful workflow boundaries | P1 |
| Settings/Update Center modal layers | Coherent configuration surface and nested update lifecycle | Recompose | Preserve staged/deferred/blocked/error and PWA safety behavior, scroll/focus/keyboard and platform settings gates | P2 |
| Legacy mobile-tuning.css presentation rules | Incremental owner-based migration into existing shared/platform/feature owners | Retire only after proof | Rule-to-consumer map; computed cascade; move or delete in bounded groups; no bulk file rewrite or blanket selector deletion | P0 governance |
| DS-01 Be Vietnam Pro / DS-02 semantic color system | Retain canonical foundation; use contextually | Keep/extend only on evidence | Reuse existing token/type roles; record any actual semantic gap as a DS follow-up; no parallel namespaces | Foundation |

### B5.1. Technical-debt prevention rules

1. No second background manager, theme provider, token file, CSS namespace or page-shell framework.
2. No duplicate Surface primitive to bypass the current consumer contract. If the existing API is inadequate, document the exact semantic gap and propose one bounded API evolution.
3. No broad CSS selector override appended to mobile-tuning.css, home-redesign.css or another late-loaded stylesheet to imitate the concept.
4. No global style migration based only on file size, age, screenshot appearance or a search-and-replace count.
5. Every retired visual owner must have zero live consumers or an explicit remaining consumer/migration schedule.
6. Every new visual role must map to an existing DS-02 semantic role or have a documented, evidence-backed DS change request.
7. Shared CSS owns shared semantics; platform CSS owns platform composition; feature CSS owns feature-specific workflow presentation.
8. Preserve lazy loading and feature style ownership. Do not flatten feature CSS imports into a global bundle for convenience.
9. Keep one owner for navigation state, overlay lifecycle, Journey transitions and feature business state.
10. No visual redesign may change module readiness, source truth, business meaning, data persistence or operation ordering.
11. Each migration slice must remove/reconcile the superseded implementation rather than merely hide it behind a new class.
12. Rollback must be possible at the phase boundary; do not leave an indefinite dual-path compatibility layer without an expiry/retirement condition.

## B6. Risks, open questions and evidence needed

| ID | Question / risk | Current evidence | Required resolution |
|---|---|---|---|
| B6-01 | Which current ambient layers are actually visible and winning by viewport/theme/power mode? | Source owners and declarations mapped in A1 | PS-07 browser CSSOM/computed-style capture and screenshot comparison |
| B6-02 | Does Home have enough trustworthy current operational information for a focal summary? | Home hooks/notices and screenshot observations; no new KPI contract approved | Inspect exact source data fields/freshness and owner-approved operational priority; otherwise use discovery-first Home without invented KPIs |
| B6-03 | What is the final Desktop navigation form? | Current 76px rail and 88px content inset verified | Prototype compact rail vs contextual/expandable treatment; test short laptop, keyboard and Page content width |
| B6-04 | Is the current central Mobile dock action still the highest-value global action? | Existing Shell and Home action contracts mapped | Inspect actual action priority/frequency and platform capability; do not assume Scanner is universally primary |
| B6-05 | Which module states should be visible in Library? | Registry availability/workStatus and Page resolver truth | Owner/product decision on how to present integrating entries; never label them ready |
| B6-06 | Which Stocktake progress/context values are meaningful? | Session and row data contracts exist; no new progress metric approved | Derive only from actual persisted records and existing business rules |
| B6-07 | What is the optimal Stocktake Import Desktop workspace split? | Multi-region editor/preview/history and Mobile full-screen workflow exist | Prototype with real workbook fixtures, actual row widths and editing actions |
| B6-08 | Which modal/sheet pattern should each transient task use? | Overlay owner and interruption model mapped in A2 | Test context retention, focus, scroll lock, dismissal and short-height viewport per surface |
| B6-09 | What does Hybrid mean in actual page composition? | DS-02 semantic pairings exist; runtime remains gated | Select only explicit foreground/surface pairs; verify composited contrast and theme runtime in PS-07 |
| B6-10 | Is the proposed quieter canvas still sufficiently distinctive as RetailOS? | Owner direction asks for softer, less layered composition; DS identity is fixed | Compare concepts on actual Home/Login/Stocktake screenshots and seek owner selection |

## B7. PS-06B decision package

### B7.1. Current recommendation

**Recommended to take into PS-06C/D exploration:** Contextual Retail Workspace:
- Quiet Operational Canvas as the default restraint and surface philosophy.
- Editorial Retail Workspace for Home, Library and Login where product identity/discovery benefits.
- Command Surface for Stocktake Import and future data-intensive workspaces where real task density justifies it.
- Stocktake uses a focused operational instrument composition, not a dashboard or generic table editor.
- Scanner remains an optical task, not a decorated modal.
- Settings remains a configuration workspace with explicit update lifecycle states.

This is a compositional recommendation. It does not select final pixels, exact geometry, colors, typography scale, tokens, components or motion values.

### B7.2. What must not be decided prematurely

- Exact palette values or new semantic color tokens.
- Exact type scale or an additional font family.
- Universal radius, shadow, blur or spacing values.
- A new navigation architecture, router, global action manager or overlay manager.
- New business metrics, dashboard KPIs, notification severity rules or data fields.
- A complete Tablet experience.
- A new shared component before real equivalent consumers are proven.
- Dark runtime activation or a blanket Hybrid theme rollout.
- Any source deletion before cascade/consumer/runtime evidence.

### B7.3. Exit criteria for PS-06B

PS-06B is complete as a creative exploration document when:
1. At least three materially distinct directions have been evaluated against actual RetailOS tasks.
2. A recommended composition strategy explains where each direction is appropriate and why no single template fits all Pages.
3. Representative Home, Library, Login, Stocktake, Stocktake Import, Settings and Scanner compositions are described without inventing workflow capabilities.
4. Desktop and Mobile compositions are distinguished; Android and Tablet evidence boundaries are explicit.
5. The replacement/extension/retirement ledger identifies old owners, target responsibility, migration proof and deletion conditions.
6. Business/data/Journey/platform invariants are explicitly protected.
7. Open questions and required evidence are recorded.
8. No design proposal is represented as owner-approved.

**PS-06B status:** creative exploration and recommended direction package complete at documentation/concept level. Owner selection remains pending. No runtime prototype, final art direction, implementation or device acceptance is claimed.

### B7.4. Next phase

**PS-06C — Representative Page Blueprints** is recorded in §C0–C10 below. **PS-06D — Cross-page coherence and migration map** is next. PS-06E packages explicit owner decisions. PS-07 remains the runtime prototype/evaluation gate; PS-08 remains controlled source migration.


---

# PS-06C — Representative Page Blueprints

**Status:** Complete at source-grounded blueprint/documentation level.  
**Date:** 2026-12-03  
**Source baseline:** PR #274 head branch `docs/ps-06-page-workflow-presentation`; application behavior is traced to the PS-06 source baseline `16f7f8fc53b89a7d636c2d9700e01041075d1205`.  
**Design authority:** DS-01 Be Vietnam Pro; DS-02 Warm Neutral / Deep Ink / Retail Red / Cool Accents with semantic Light/Dark/Hybrid pairings; owner-confirmed Desktop/Mobile product distinction; Tablet review-required.  
**Scope:** Concrete information architecture, task hierarchy, platform-specific composition, state presentation, navigation/overlay relationships and source ownership for five representative experience groups.  
**Non-scope:** Runtime markup/CSS/token/component changes, business rule changes, parser/store/API changes, scanner engine/camera lifecycle changes, new KPIs/data fields, final pixel specifications, owner approval or device acceptance.

## C0. Method, evidence and blueprint notation

PS-06C translates the PS-06B **Contextual Retail Workspace** proposal into actionable Page blueprints. It does not freeze the recommended art direction. Each blueprint separates:

- **Verified behavior:** source-backed current operations, states, owners and capability policy.
- **Presentation proposal:** hierarchy, grouping, composition and responsive arrangement to explore.
- **Protected contract:** behavior that visual work must not alter.
- **Unverified evidence:** details that require PS-07 runtime capture, device testing or owner decision.

Blueprints are intentionally expressed as semantic regions and reading/task order rather than pixel-perfect wireframes. Exact spacing, type sizes, color values, component selection, surface elevations, breakpoints and motion timing remain open until actual viewport prototypes and contrast/compositing checks exist.

### C0.1. Source anchors inspected

| Experience | Source anchors | Contract / supporting evidence |
|---|---|---|
| Home and Library | `src/features/home/HomeScreen.tsx`, `HomeModuleLibrarySection.tsx`, `ModuleLibraryEngine.tsx`, `moduleRegistry.ts`, `src/platform/shell/AuthenticatedAppShell.tsx`, `journeyPageRegistry.tsx` | PS-04, Experience System Spec, Platform Capability Matrix |
| Stocktake | `src/features/stocktake/StocktakePage.tsx`, `components/StocktakeModule.tsx`, `components/StocktakePresentation.tsx`, `StocktakeScanner.tsx` | Stocktake domain types/store/export, scanner contracts, Platform Capability Matrix |
| Stocktake Import | `src/features/stocktake-import/StocktakeImportPage.tsx`, `components/StocktakeImportModule.tsx`, `components/StocktakeImportPresentation.tsx` | `STOCKTAKE_FILE_IMPORT.md` (canonical workflow contract), `modules/EXPORT_FILE.md` (operational status) |
| Login / Identity | `src/features/auth/screens/LoginExperience.tsx`, `components/LoginHero.tsx`, `components/LoginForm.tsx`, `components/LoginDock.tsx`, `src/App.tsx`, `src/platform/shell/AuthenticatedAppShell.tsx` | local authentication and App-owned session/identity handoff |
| Settings / Update Center | `src/features/home/components/SettingsHub.tsx`, `src/shared/pwa/updateCenterStore.ts`, PWA update safety services, Home overlay entry | PWA runtime/release contract, scanner capability policy, overlay architecture |

**Evidence caveat:** source inspection establishes component ownership and rendered state branches, not final computed CSS, browser viewport behavior, visual contrast on composited surfaces, animation smoothness or physical-device quality. The current supplied screenshots establish iPhone visual baseline only.

### C0.2. Shared composition grammar

1. **One active task focal point.** Each Page or transient surface should make its primary task immediately apparent. Supporting context must not compete with the task.
2. **One meaningful content plane by default.** Use hierarchy, spacing, typography and alignment before adding another bordered/elevated card.
3. **Elevation means interruption or separation.** Dialogs, menus, popovers and floating navigation may be raised; ordinary content groups need not be.
4. **Semantic color remains semantic.** DS-02 brand, text, surface, status, category and data roles must not be substituted for one another based on visual similarity.
5. **Status is explicit.** Consequential state uses label/text and accessible semantics, not color or icon alone.
6. **Desktop uses width for parallel context.** It may expose navigation, list and detail/editor regions simultaneously when that improves the actual task.
7. **Mobile uses ordered focus.** It sequences the same task into readable, touch-safe regions or focused subviews instead of shrinking Desktop columns.
8. **The Shell stays the Shell.** Navigation, Journey, global actions and app-level feedback are not duplicated inside Page workspaces.
9. **The feature owns its workflow.** Page presentation receives state and actions from its existing coordinator; visual composition must not become a second business-state owner.
10. **No invented data.** Empty, unavailable, stale, loading and error states must be derived from existing sources. No sample KPIs, fake counts or implied operational readiness.

## C1. Blueprint 01 — Authenticated Home + Module Library

### C1.1. User jobs and source truth

Home currently combines orientation, employee/store context, offline/install state, snapshot notices, calendar, Library discovery, Home section navigation, Activity empty state and global actions. Home is an authenticated Page inside the persistent Shell. Home sections such as `home`, `modules` and `activity` are in-page anchors, not Journey destinations.

The Module Library is backed by `MODULE_REGISTRY` and `MODULE_LIBRARIES`. The current registry contains nine workflow IDs across five groups. Only **Kiểm kê** and **Xuất file** have resolvable operational Pages and are marked `availability: ready`; other modules are `integrating`. `workStatus`, platform availability, data source and UI availability are separate dimensions. Registry presence or snapshot support is not proof of a complete feature.

### C1.2. Proposed hierarchy and content order

**Home Page**
1. **Shell-owned navigation and global action layer** — persistent navigation, destination selection and global action entry points remain outside the Home content owner.
2. **Identity/context header** — RetailOS brand, employee name and department; online/offline and install affordances remain compact utility metadata.
3. **Operational attention region** — snapshot notice summary with source/status clarity. A notice must identify what it concerns and open the corresponding notice detail; the empty/loading/partial/unavailable states must remain distinguishable.
4. **Home focal identity region** — editorial brand statement or concise orientation, not a KPI dashboard. The current source does not authorize new sales, stock, target or productivity metrics.
5. **Calendar preview** — a compact date orientation entry point. The expanded calendar remains a distinct transient selection surface.
6. **Module discovery entry** — direct path to the Library section, with clear visual priority but no duplicate navigation system.
7. **Module Library section** — grouped categories and discoverable modules; search filters actual registry metadata.
8. **Activity section** — render actual activity when an authoritative source exists. The current source presents an empty state; do not invent a feed or placeholder events.
9. **Footer/version metadata** — low-priority application identity.

**Module Library**
- Group identity and module identity are separate levels. A group is a discovery category; the module name is the actionable destination.
- Search is global across current module title, description and group text, and the current count reflects filtered modules/groups.
- Group selection opens the existing Library group surface; module selection uses the existing readiness/Journey resolution path.
- A module row/tile should prioritize module name and operational purpose. Category tone supports recognition; it must not imply success/warning/error.
- Ready modules expose a clear launch action. Integrating modules remain discoverable with truthful unavailable/in-progress treatment and must not look launchable.
- Do not create detail pages, preview content, roadmap badges or data cards for modules that do not have a real workflow.

### C1.3. Desktop composition

- Keep persistent Desktop navigation rail as a Shell region, not part of Home grid.
- Home workspace may use a wide editorial lead region with a separate operational-attention region where the actual viewport allows both to remain legible.
- Identity/context belongs near the top of the workspace and should not consume the dominant content width.
- Calendar can occupy a compact secondary region; it must not compete with high-priority notices.
- Library should use a clear grouped browse structure with enough width for category identity, module title, description and readiness. Do not enlarge decorative group cards simply because Desktop has more width.
- Search remains attached to the Library heading and remains visible while browsing the group content.
- Activity should collapse to a simple empty state when no real data exists; do not reserve a large dashboard panel for absent information.
- Short-height laptop: page-level scrolling may be used for Home, but popovers and dialogs must have bounded internal scrolling and not be clipped by the persistent rail.

### C1.4. Mobile composition

- Keep Shell navigation and global actions reachable without forcing the user to scroll to the top of Home.
- The Home header is compact; employee identity, network state and notification access remain clear without a large utility toolbar.
- The focal brand region may be more expressive, but must not push actionable Library entry and current notices far below the first useful viewport.
- Snapshot notices may collapse to a concise preview group; expansion must preserve notice identity and not hide the fact that more notices exist.
- Calendar is a compact preview opening a focused calendar surface.
- Library is a vertical, category-led list/grid according to actual width. At narrow widths, prioritize module name and readiness over decorative chips or multiple secondary labels.
- Search input, clear action and filtered count remain associated.
- Respect the persistent navigation safe-area/content inset. No final row or primary action may sit underneath the dock.

### C1.5. State and interaction matrix

| State | Presentation response | Protected behavior |
|---|---|---|
| Online / offline | Compact explicit connectivity indicator; offline banner only when state is offline | Do not infer data freshness from connectivity alone |
| Snapshot loading / empty / ready / partial / unavailable / error | Distinct message and notice treatment; preserve source context | Keep snapshot notice rules and data source status authoritative |
| Notices absent | Quiet empty state | Do not imply all operational data is healthy if snapshot status is not ready |
| Notice present | Show actual priority notices and actionable detail entry | Preserve notice ID, source, freshness and action |
| Push setup idle / prompt / loading / ready / denied / unsupported / needs-install / error | Present only the actual push capability state and available action | Do not request permission during Login; preserve browser/installed-PWA constraints |
| Library search active | Filter groups/modules and update counts; explicit clear and no-results state | Do not change registry or readiness |
| Ready module | Launch through Journey controller | Destination resolver remains authoritative |
| Integrating module | Visible but non-launchable or otherwise truthfully disabled | Never promote to ready based on presentation |
| Activity empty | Compact empty state | No fabricated events |
| Calendar open | Focused date-selection surface | Preserve selected date and current calendar logic |

### C1.6. Platform and ownership contract

| Concern | Owner |
|---|---|
| Destination identity, readiness, Journey and Page transition | Journey/Shell |
| Desktop rail and Mobile adaptive navigation | Platform Shell renderers |
| Home sections, Home return context and Home content | Home |
| Module IDs, group metadata and readiness | Existing module registry/domain contract |
| Snapshot notice rules and source freshness | Home notice hooks/domain source |
| Manual product lookup | Shared lookup operation invoked from Home/global action |
| Camera barcode scanner | Mobile-only capability; no camera control/copy/CSS on Desktop |
| Settings, Calendar, Notifications and notice detail surfaces | Existing Shell/Home overlay owners according to current lifecycle; do not relocate ownership in PS-06C |

**DS mapping:** Brand roles for identity; primary/secondary/muted text roles for hierarchy; canvas/panel roles for content grouping; Retail Red for brand/primary actions; category/domain accents for module identity; status roles only for notice/connectivity/push state; focus roles for keyboard navigation.

**Acceptance evidence required in PS-07:** Home at representative Desktop widths and short-height laptop; Mobile at 360/375/390px and larger; search and empty/no-result states; ready/integrating module launch; notice popover and detail; Calendar; offline/push states; keyboard/focus and dock safe-area. Android Chrome/PWA and iOS Safari/PWA are both required. Tablet remains excluded pending product decision.

## C2. Blueprint 02 — Stocktake setup, active count and review

### C2.1. User jobs and verified workflow

Stocktake is a ready Journey Page. `StocktakeModule` owns session, zone, entry, revision, action log, export, scanner state, local store orchestration and exit guard. `StocktakePresentation` receives a typed model and callbacks and renders the screens. The current presentation screens are `home`, `scan`, `review`, `history` and `exports`.

The actual flow is:
1. Resolve employee and load/reuse the local active session.
2. Enter a zone code (example AT01); validate and create or resolve the zone/revision.
3. Resume an existing zone or start a new revision when the zone replacement flow requires it.
4. Capture entries by Mobile camera scan when offered, or by manual barcode input.
5. Enter quantity and save the entry.
6. Review rows, edit/remove where allowed, and inspect the output-format preview.
7. Confirm export; exported revision becomes locked.
8. Review history and previously exported files.
9. Clear all local Stocktake data only through the explicit destructive confirmation.

Barcode duplicates are retained as separate entries; the visual design must not silently deduplicate them.

### C2.2. Setup workspace hierarchy

1. **Page identity and employee/session context** — employee name, department and local-session context.
2. **Primary zone form** — zone code field, concise format guidance and primary “Bắt đầu vùng” action.
3. **Resume/current zones** — zone code, revision, timestamp and truthful draft/exported state.
4. **Secondary navigation** — operation history and files already exported.
5. **Destructive maintenance action** — clear all Stocktake data on device, visually separated from ordinary workflow actions and clearly destructive.

**Desktop**
- Use a task-oriented work area with employee/session context adjacent to, but visually subordinate to, the zone form.
- Current zones/history can use a readable list/table with revision and state columns.
- Do not convert setup into a KPI dashboard; the meaningful data is current zone/revision and saved records.
- Destructive clear action belongs in a lower-priority maintenance area, never beside the primary start action.

**Mobile**
- One vertical sequence: employee/session → zone input → start → resume zones → history/export shortcuts → destructive action.
- Keep the zone input and start action within the initial useful viewport where feasible.
- Avoid multiple nested cards around the same form.
- Keep the destructive action separated by spacing and explicit label.

### C2.3. Active count workspace hierarchy

1. **Current zone context** — zone code and revision remain persistently visible.
2. **Counted-entry context** — current number of recorded lines, not an invented “completion percentage”.
3. **Input surface** — barcode field, quantity field and one primary save action.
4. **Optional camera action** — shown only when Mobile camera capability and device support are available.
5. **Recent entries** — latest five entries for immediate feedback and correction.
6. **Workflow controls** — open review/export or pause zone.
7. **Manual route** — available when the current capability/flow allows it; on Desktop, manual entry is the shared route and camera UI must not appear.

**Desktop**
- Barcode and quantity inputs are the dominant task. Keyboard flow should support rapid entry without pointer-only dependency.
- Recent entries can sit beside or directly below the input depending on available width.
- Camera button and scanner-specific helper text are absent.
- Review/pause actions remain secondary to save.
- Short-height viewport must preserve current zone and primary save action.

**Mobile**
- When camera scanning is available, keep the optical action and scanner entry clear without allowing a decorative panel to obscure the viewfinder.
- The scan overlay is a separate camera task and suppresses Shell navigation according to the existing overlay contract.
- Manual barcode and quantity remain a visible fallback; do not bury manual entry behind camera permission.
- Quantity entry uses numeric/decimal keyboard and retains the current default/edit value.
- After a successful scan, the returned code is presented in the existing entry flow; no new auto-save behavior is implied by the blueprint.

### C2.4. Review, history and export

- Review header anchors the active zone and revision; row list preserves barcode, sequence/source and quantity.
- Row edit/remove actions appear only while the revision is not exported.
- Duplicate barcode rows remain separate, with sequence/source helping distinguish them.
- The output preview is a literal preview of the existing export structure; it must not be styled as a separate business data source.
- Export is disabled when there are no entries. The explicit confirmation must state zone and row count. Success state must occur only after the export operation succeeds.
- Exported revision is locked; the user is told to create a new revision to redo work.
- History distinguishes superseded, exported/locked and draft states.
- Export list allows download of prior exports; loading/error/empty states remain explicit.
- Large review/history lists retain existing incremental loading rather than rendering an unbounded list.

### C2.5. State and interruption matrix

| State | Presentation response | Protected behavior |
|---|---|---|
| Session loading | Focused loading state with busy semantics | Do not allow conflicting writes before hydration |
| No active zone | Setup state and zone form | Preserve session/employee association |
| Invalid zone code | Inline error adjacent to zone field | Keep existing parser/validation |
| Existing zone/revision conflict | Explicit replacement decision with current zone context | Preserve revision and superseded-history semantics |
| Active scan/count | Persistent zone/revision, entry count, inputs and recent entries | Keep local persistence and entry ordering |
| Scanner unavailable | Camera action omitted; manual path remains | Desktop never offers camera; Mobile capability/device policy remains authoritative |
| Scanner permission/device failure | Scanner-owned error/recovery and close path | Do not redesign camera/decoder lifecycle in PS-06 |
| Save busy/error | Action-specific progress and inline error | Avoid duplicate save and false success |
| Review empty | Explicit no-entry state; export disabled | No empty export |
| Exported revision | Read-only/locked review state | Do not allow editing exported revision |
| History loading/empty | Dedicated state | Preserve local history source |
| Clear confirmation | High-consequence alertdialog with exact scope | Clear only Stocktake store, never Import database |
| Exit while busy/scanner/confirmation | Existing Journey Guard block/wait/confirm behavior | No silent data loss or camera lease leak |

**DS mapping:** neutral work canvas; strong text for zone/barcode/quantity; tabular/numeric role where existing DS contract provides it; category identity only for module/department; status colors for draft/exported/error; destructive role for clear; focus ring for keyboard data entry.

**Acceptance evidence required in PS-07:** Desktop keyboard-only count loop; Mobile camera and manual fallback; permission denied; duplicate barcode; decimal quantity; zone replacement/revision; 100+ row review pagination; exported lock; prior file download; clear confirmation; navigation guard while busy/scanning; update blocker; safe-area/keyboard viewport. No camera performance or scanner engine acceptance is claimed by a visual prototype.

## C3. Blueprint 03 — Stocktake Import staged data-processing workspace

### C3.1. User jobs and verified workflow

Stocktake Import is a ready Journey Page with `workStatus: in-progress`. It is a local-only workflow, independent from Stocktake's own store. `StocktakeImportModule` owns parser invocation, source fingerprint/duplicate detection, conflict and merge decisions, session state, dirty edits, IndexedDB operations, TXT/ZIP export and PWA update blockers. `StocktakeImportPresentation` owns the workspace markup and interaction callbacks.

Canonical behavior is owned by `STOCKTAKE_FILE_IMPORT.md`; PS-06C does not redefine workbook compatibility or quantity resolution. Current file intake accepts OOXML `.xlsx`, allows multiple files, and the processing happens on-device/offline after the PWA is loaded. The workflow supports source intake, zone resolution, editable rows, validation, excluded-row recovery, preview, history, restore and export.

### C3.2. Desktop composition — three working regions

**Region A — Source and session context**
- Page title and history entry.
- Local processing statement: workbook stays on device; offline use is supported after app load.
- Primary file intake action and “add file to session” state.
- Source filename(s), source identity/fingerprint context and session actions.
- Summary values derived from actual result: zones, retained rows, excluded rows and unique product codes.
- Blocking issues and warnings in a collapsible diagnostics region, with separate semantics.

**Region B — Zone navigation**
- Zone list with selected state.
- Per-zone retained row count, excluded row count, unique product count and action state.
- Action states remain distinct: ready, saved, copied, downloaded, zipped, dirty and invalid.
- Bulk ZIP action appears only when the existing `canExportAll` conditions are satisfied.
- The zone list remains available while switching the active zone; it must not own parser/session logic.

**Region C — Active zone workspace**
- Zone code and contextual counts.
- Current invalid-row count and excluded-row count close to the zone being edited.
- View/edit action mode.
- Table with barcode, quantity and existing source/row context; row identity must remain stable.
- Row-level validation appears adjacent to the affected row/field.
- Row actions: add, edit, duplicate and delete only as allowed by current workflow.
- Save/cancel controls are explicit; dirty state is visible and save only becomes available when a real change exists.
- TXT preview opens a read-only view, clearly separate from editable source.
- Copy, TXT download and ZIP actions are enabled only when current output readiness permits.

The source summary must not be inflated into an executive dashboard. Counts exist to explain the selected workbook/session and the integrity of its output.

### C3.3. Mobile composition — staged single-workspace sequence

Mobile must not compress the Desktop three-region layout into three narrow columns or an oversized horizontal card maze.

Recommended sequence:
1. **Source stage:** source file intake, session status and compact source summary.
2. **Zone stage:** focused zone selector/list with per-zone status and counts.
3. **Rows stage:** active zone editor with compact but readable row list/table adaptation; keep barcode and quantity labels visible.
4. **Validation/recovery stage:** focused invalid/excluded rows view with restore actions and clear reason.
5. **Preview/export stage:** read-only TXT preview and explicit copy/download action.
6. **History stage:** saved session list and restore/download operations.

The currently selected source/session and zone identity remain visible as compact context while navigating stages. Do not create new parser steps or persist new workflow state solely to support the proposed visual sequence. If the existing presentation only has `import` and `history` views plus nested preview/excluded-row states, Mobile composition must map onto those existing states rather than inventing a new workflow state machine.

### C3.4. Row/table rules

- Barcode/code and quantity are business-critical values. Never ellipsize, mask or visually merge them in a way that can change interpretation.
- Preserve row order and row identity; duplicate rows may be intentional and must not be deduplicated by presentation.
- Keep the actual source field / code-source semantics where the contract exposes them.
- Retained rows, excluded rows, blocking issues and warnings are different concepts. They must not share one generic warning treatment.
- Dirty edits invalidate prior “saved/copied/downloaded/zipped” confirmation for that zone.
- Invalid data prevents unsafe output; show the reason and the affected row. Do not silently repair, normalize or discard a value.
- Excluded rows remain recoverable and should be shown as a separate, inspectable collection with per-row and restore-all actions where currently supported.
- Preview is read-only and must be clearly marked as output, not the editable source table.
- No successful export/download state may be shown before the file operation returns successfully.

### C3.5. Conflict, history and exit states

| State | Presentation response | Protected behavior |
|---|---|---|
| No source selected | Focused intake surface and clear supported format | Keep accepted file format and multi-file behavior |
| Parsing/import busy | Action-specific progress and busy semantics | Do not accept duplicate conflicting operations |
| Multiple source files | Visible source identity and session membership | Preserve source fingerprints and duplicate detection |
| Pending duplicate/zone conflict | Review dialog with actual duplicate files, same-name/different-content and zone conflicts | User chooses existing merge/skip path; no automatic merge |
| Blocking issues | Clearly block preview/export where contract says output is not ready | Keep parser issue semantics |
| Warnings | Non-blocking but inspectable diagnostics | Do not elevate every warning into a blocking error |
| Excluded rows | Separate collection with issue reason and restore | Preserve recovery path and row identity |
| Editing zone | Inline edit state; Cancel discards local edit session, Save persists | Keep dirty-zone tracking and existing save boundary |
| Dirty zone | Persistent unsaved indicator; block new session and unsafe exit | Preserve exit guard |
| Saved/copied/downloaded/zipped | Action-specific confirmation tied to zone | Editing invalidates stale confirmation |
| Preview | Read-only TXT and back-to-table action | Preserve output generation and format |
| History loading/empty | Dedicated loading/empty state | Preserve IndexedDB history isolation |
| Restore history item | Explicit restore progress/result | Preserve historical source and session data |
| Clear history | Destructive confirmation scoped to Import history only | Never clear Stocktake database |
| Exit while busy | Wait/block with exact operation reason | Do not unmount active file work |
| Exit while dirty/not persisted | System-owned confirmation; stay or discard according to existing Journey contract | No Page-local duplicate exit prompt |

### C3.6. Density and responsive data presentation

- Desktop may use compact row height and multiple simultaneous regions, but labels, quantity units, source identity, row error and row actions must remain scannable.
- Mobile may replace columns with stacked row records or a focused row editor; it must retain a stable barcode/quantity relationship and explicit edit context.
- Avoid sticky panels that cover the last row, footer actions or keyboard-focused fields.
- With the keyboard open, the active row/field, error and Save/Cancel controls must remain reachable. Scroll the workspace, not the entire underlying Page behind a modal.
- Long filenames and fingerprints may truncate visually only if a detail affordance preserves full identity; do not remove the source distinction.
- Do not add chart/KPI regions: current workflow has no approved chart or executive metrics contract.

**DS mapping:** neutral/canvas roles for workspace; strong text for barcode and quantity; muted metadata for source file/fingerprint/timestamp; warning/danger/info status pairs for actual diagnostics; category accent for zone/module identity only where meaningful; success for completed save/export; focus roles for row editing. Do not map “dirty” to danger automatically; it is an unsaved state, not necessarily an error.

**Acceptance evidence required in PS-07:** actual legacy and current workbook fixtures; multiple file intake; same-file duplicate; same-name/different-content; zone merge/skip; retained/invalid/excluded rows; restore one/all; duplicate row; decimal/percentage quantity; dirty/save/cancel; preview; TXT per zone; ZIP all; history restore/download; clear history isolation; PWA update blocker; keyboard-open editing; Desktop width and Mobile focused sequence. Parser and output contracts remain unchanged.

## C4. Blueprint 04 — Login, keyboard-open and identity handoff

### C4.1. Verified identity flow

Current Login uses local employee-code authentication through `authenticateLocally` and the local employee directory. Entering a valid code may show a matched employee/department preview. Login states are `idle`, `submitting`, `success` and `error`. On success, Login schedules the App-owned authentication handoff after the current reveal timing; reduced-motion preference removes the delay.

The source flow does **not** contain a password, remember-login checkbox or remote identity provider. These must not appear in a proposed Login blueprint unless a separate product/security decision changes the contract.

After local authentication, App owns session state and the Identity Recognition stage before authenticated Shell/Home. Login does not render authenticated navigation.

### C4.2. Page hierarchy

1. **Brand identity** — RetailOS mark and concise workspace context.
2. **Authentication task** — employee-code label/input and primary submit action.
3. **Matched employee preview** — employee name and department only when a valid directory match exists; this is a preview, not a separate login step.
4. **Feedback** — validation error, submitting state and successful handoff state.
5. **Help/access context** — internal employee access guidance; camera permission is requested only when a scanner is explicitly opened later.

The brand composition may be editorial on Desktop, but the form must remain the dominant actionable region. Do not let a large hero make the form inaccessible at short viewport heights.

### C4.3. Desktop composition

- Use a balanced two-region composition when width allows: brand/context region and focused login form.
- The form remains visually dominant in the task sequence; employee preview occupies the same form context and should not shift the submit action unpredictably.
- Help remains secondary and accessible without competing with submit.
- Short-height laptop and 200% zoom need a single-column fallback or bounded content scroll. Do not rely on a fixed-height hero that pushes the form below the fold.
- Keyboard focus is obvious; Enter submits through the existing form semantics.

### C4.4. Mobile and keyboard-open composition

- Use one column with brand identity compact enough to leave room for the input, matched employee preview and primary action.
- Keyboard-open is a first-class composition, not a squeezed version of the resting screen.
- When the numeric keyboard opens, reduce/collapse nonessential hero/footer/help content; retain the field label, entered employee code, validation feedback and submit action in a reachable scroll region.
- Avoid fixed bottom elements that collide with the keyboard or safe area.
- Matched employee preview must not be obscured by the keyboard or push the submit action beyond the reachable viewport.
- Preserve input focus and value when validation fails; do not clear the code automatically unless current logic does so.

### C4.5. Identity handoff

- Identity Recognition is App-owned, not Login-owned and not a second authentication form.
- Show only actual employee and department identity data from the authenticated session.
- Transition origin may be derived from the submit action as currently implemented; motion must respect reduced-motion and not delay a successful handoff unnecessarily.
- The authenticated Shell is introduced after the App-owned identity transition; do not show its navigation before authentication is complete.
- Logout remains App-owned and returns through the established auth lifecycle.

### C4.6. State matrix

| State | Presentation response | Protected behavior |
|---|---|---|
| Empty/idle | Employee code input and clear primary action | Local employee-code authentication |
| Partial/unknown code | No fabricated employee identity; allow continued entry | Directory match remains source truth |
| Matched employee | Inline identity/department preview | Preview does not itself authenticate |
| Submitting | Disable duplicate submit; clear stale error; show progress | Preserve asynchronous local validation timing/guard |
| Error | Adjacent explicit error; preserve entered code | Do not reveal unrelated employee records |
| Success | Positive acknowledgement and transition | App owns session and handoff |
| Keyboard open | Compact composition, field/action visible | Preserve input/focus and mobile viewport |
| Reduced motion | Immediate/near-immediate handoff without reveal delay | Respect shared motion preference |

**DS mapping:** Brand role for identity; primary text for task labels; input/panel surface role; Retail Red for primary action only; status-danger for validation error; status-success for confirmed match/success where applicable; focus roles for keyboard. Department color/icon is identity metadata, not operational status.

**Acceptance evidence required in PS-07:** Desktop wide/short; Mobile keyboard closed/open; iOS numeric keyboard and Android keyboard; empty/invalid/matched code; submitting/error/success; screen reader labels/live feedback; 200% zoom; reduced motion; identity transition and logout return. No auth provider or credential model expansion is included.

## C5. Blueprint 05 — Settings, Update Center and transient overlay family

### C5.1. Ownership and interruption levels

Settings is a global transient surface, not a Journey Page and not a Home dashboard. Update Center is a nested view inside Settings. Scanner Preferences are shown only when the Mobile platform capability allows them. The Typography Specimen entry is development-only and is not a production preference.

Use three interruption levels:
- **Anchored non-modal popover:** brief contextual information that should preserve the active Page and allow surrounding context to remain visible.
- **Modal task surface:** Settings, Update Center, Calendar, manual lookup result or other task requiring focused interaction and appropriate body-scroll/focus handling.
- **System-owned alertdialog:** consequential confirmation such as Journey exit, destructive clear or workflow conflict; it must retain its existing owner and guard transaction.

Do not promote a non-modal notification popover into a blocking modal merely to unify appearance.

### C5.2. Settings overview

1. Header: Settings identity, concise purpose and close action.
2. Grouped preference/utility entries by user intent and consequence.
3. Update Center entry with current real status and concise summary.
4. Mobile-only Scanner Preferences entry when the platform policy exposes it.
5. Development-only Typography Specimen only in development builds.

The current Settings content is compact. Do not add hypothetical settings, account/security controls, theme toggles or preference persistence not present in source.

### C5.3. Update Center detail

- Header provides Back to Settings and close/back affordance.
- Release identity: title, summary, current version and offered version.
- Release notes, compatibility notes and operational warnings remain separate sections.
- Current status is visible near release identity.
- Download progress is shown only while status is `downloading`.
- Error and activation-block reason are explicit and distinct.
- A `staged` update exposes explicit activation confirmation.
- A `downloading` update explains that the current version remains active.
- Empty state explains no update is currently stored.
- The footer clarifies that download is not activation and activation depends on user confirmation and safety blockers.

### C5.4. Update state semantics

| Update state | User-facing meaning | Primary interaction |
|---|---|---|
| No stored entry | No update currently available in Update Center | Close/return |
| Pending discovery/available | Update can be reviewed/downloaded | Download when offered by current lifecycle |
| Downloading | Assets are being downloaded; current version remains active | Observe progress; do not imply activation |
| Staged | Downloaded and verified, waiting for user confirmation | Explicit activate action |
| Deferred | User chose “later”; not an error | Return/review when appropriate |
| Activation blocked | A workflow or system safety condition prevents activation | Explain blocker; preserve active work |
| Error | Update operation failed and needs attention | Show actual error and available retry path |
| Activated | New version is running only after the lifecycle confirms it | No pre-emptive success presentation |

The visual blueprint must not invent a “rollback” action, progress state or automatic activation behavior. Use only states and actions exposed by the PWA update contract.

### C5.5. Overlay family blueprint

| Surface | Interruption / anchor | Composition requirement | Ownership / invariant |
|---|---|---|---|
| Home notification popover | Anchored, non-modal | Keep trigger relationship, source/status and notice list; fit viewport and avoid covering critical dock controls | Existing Home notice state and popover behavior |
| Notice detail | Focused detail surface | Preserve originating notice context, source, freshness and action | Existing notice detail owner |
| Calendar | Modal/focused selection | Compact month navigation, selected date and viewport-safe content | Existing Home calendar state |
| Manual barcode lookup | Modal task/result | Query field, loading/error/empty/found states; result tied to lookup source | Shared manual lookup contract; Desktop + Mobile |
| Camera scanner | Full optical task | Viewfinder/control visibility, permission/error/decoded feedback, explicit close | Mobile-only; scanner engine/camera lease unchanged |
| Settings | Modal configuration | Grouped settings, clear close/back and bounded scroll | SettingsHub |
| Update Center | Nested modal detail | Back to Settings, state-specific release and safe activation | PWA update store/safety lifecycle |
| Scanner Preferences | Nested Mobile-only configuration | Sound/haptics and actual supported controls | Scanner preference owner; no Desktop camera settings |
| Journey exit confirmation | System alertdialog | Clear consequence, Stay/Confirm; preserve source Page underneath | Journey/ActivePageHost, not feature-local |
| Workflow confirmation | Feature-owned alertdialog | Exact operation and data scope | Stocktake / Import coordinator |
| Lazy Page loading | Page transition/loading surface | Destination identity, accessible busy state and close only where current flow permits | ActivePageHost/Journey |

### C5.6. Shared overlay behavior

- Keep one overlay owner per interaction. Do not add a second global overlay manager.
- Preserve existing body-scroll-lock service and focus restoration behavior; do not create a new lock service.
- Backdrop dismissal, Escape and close affordances must follow the current contract of each surface; do not assume every dialog dismisses identically.
- Non-modal surfaces must not claim modal focus or hide the active Page from assistive technology.
- When a global action opens from a Feature Page, closing it returns to the invoking Page and does not reset the feature's domain state.
- Camera lease, object URLs, subscriptions and update blockers are released/retained according to their owning lifecycle, not visual animation completion.
- Keep modal height bounded on short screens with internal scrolling; avoid scroll bleed into the underlying Page.
- Avoid stacking multiple simultaneous dialogs unless an existing explicit nested flow requires it.

**DS mapping:** raised/inverse roles only where interruption requires them; status semantic pairs for update states; brand/action roles for primary controls; neutral text/surface roles for settings rows; focus and destructive roles for controls. Do not use color as the only state signal.

**Acceptance evidence required in PS-07:** open/close/backdrop/Escape; focus entry/return; screen-reader modal/non-modal semantics; body-scroll-lock; viewport-short and keyboard-open; invoking Page retention; notification anchor reposition; scanner Mobile-only and camera lease release; staged/deferred/error/blocked update lifecycle; no premature activation or false success.

## C6. Cross-blueprint platform contract

| Experience | Desktop | Mobile | Tablet |
|---|---|---|---|
| Home + Library | Persistent rail + workspace; grouped browse and optional parallel context | Adaptive Shell navigation; vertical Home/Library focus | Review-required |
| Stocktake | Manual-first count workspace; no camera controls | Camera optional + manual fallback; focused scan/count/review | Review-required |
| Stocktake Import | Multi-region source/zone/editor workspace | Staged focused subviews with persistent source/zone context | Review-required |
| Login | Two-region brand/form where width permits; short-height fallback | Single-column; keyboard-open layout is first-class | Review-required |
| Settings/Update Center | Bounded modal configuration/detail | Viewport-safe sheet/modal; keyboard-safe | Review-required |
| Camera Scanner | Not offered | Available only when policy and device capability allow | Review-required |

**Policy distinction:** Platform availability is product policy; runtime device/API capability is a separate runtime check; module readiness is engineering/UI state; workStatus is informational lifecycle metadata. Do not derive one from another or from a CSS breakpoint.

## C7. DS-01 / DS-02 semantic application map

This is a role mapping, not a new token proposal.

| Semantic role | Home / Library | Stocktake | Stocktake Import | Login | Settings / Update |
|---|---|---|---|---|---|
| Brand | RetailOS identity and focal mark | Small Page identity | Page identity | Dominant brand region | Small system identity |
| Primary text | Section/module names | Zone, barcode, quantity | Source, zone, row values | Form title/field | Setting/release title |
| Secondary/muted text | Employee, department, timestamps | Revision/source metadata | File fingerprint and helper | Help text | Version/compatibility |
| Canvas/content surface | Home canvas and Library work plane | Operational workspace | Data workspace/table plane | Login task plane | Modal/configuration plane |
| Raised surface | Popover/dialog only | Confirmation/scanner only | Conflict/clear/preview where required | Help overlay only | Settings/Update dialog |
| Brand action | Explore/open ready module | Start/save/export | Select/save/export | Submit | Download/activate |
| Status | Snapshot/push/offline | Draft/exported/error/busy | Invalid/dirty/saved/exported | Error/success | Download/staged/deferred/blocked/error |
| Category/data identity | Module group tone | Department identity | Zone/source identity | Department identity | Setting group identity |
| Focus | Search/navigation | Barcode/quantity keyboard | Table/editor controls | Employee-code input | Modal controls |

Rules:
- Use Be Vietnam Pro and existing type roles; no new font family.
- Use existing semantic Light/Dark/Hybrid pairings only where the runtime supports them; this blueprint does not claim Dark runtime completion or approve Hybrid activation.
- Keep category identity separate from operational status.
- Do not add new tokens for page-specific styling unless PS-07 proves an actual semantic gap and DS governance accepts a bounded change.
- The table does not choose exact foreground/surface combinations; validate each composited pair and contrast in PS-07.

## C8. Shared state, navigation and data invariants

1. App owns authentication, employee session, identity recognition and logout.
2. Authenticated Shell owns persistent navigation, Journey provider, active Page host and global navigation surfaces.
3. Journey owns destination stack, navigation command, exit confirmation transaction and Page transition lifecycle.
4. Home owns Home sections and ephemeral return context; section anchors are not new Page destinations.
5. Module registry remains the single authority for module ID, group metadata, platform policy, availability and workStatus.
6. Stocktake owns its session, zone, revision, entry, history and export data in its existing local store.
7. Stocktake Import owns its separate session/parser/dirty state/history/export and IndexedDB database.
8. Stocktake Import is local-only and must not enter snapshot synchronization or shared Stocktake storage.
9. Settings reads current update entry and sends actions through the existing PWA update event/safety lifecycle.
10. Camera scanning remains Mobile-only and camera lease ownership remains with the existing scanner integration/coordinator.
11. Manual lookup remains shared; camera scan does not replace manual entry.
12. Global overlays preserve invoking Page context; feature-owned confirmations remain feature-owned; Journey exit confirmation remains System-owned.
13. Visual state is a projection of actual domain/system state. A new label, count, badge, progress bar or action requires an authoritative source and a valid operation.

## C9. PS-06C review checklist and acceptance gate

| Gate | Required review | Pass condition |
|---|---|---|
| C9-01 Source fidelity | Every visible field/action/state mapped to current source or an explicit proposal | No invented workflow/data or readiness |
| C9-02 Information hierarchy | Primary task, supporting context, secondary actions and destructive actions | Clear first action and no competing focal points |
| C9-03 Desktop composition | Wide and short-height workspaces | Width used for task context, not oversized cards |
| C9-04 Mobile composition | Narrow/wide phone and keyboard-open | Reading order, focus, safe area and final action remain usable |
| C9-05 Platform policy | Desktop/Mobile/Tablet and camera capability | No camera UI on Desktop; Tablet remains review-required |
| C9-06 DS semantics | Brand/text/surface/status/category/data/focus roles | No parallel palette/font/token system or semantic collision |
| C9-07 State coverage | Loading/empty/error/dirty/busy/ready/locked/deferred/blocked etc. as relevant | Each existing state has an honest presentation |
| C9-08 Ownership | Shell/Journey/Page/feature/system overlay responsibilities | No duplicate state/overlay/navigation owner |
| C9-09 Accessibility | Labels, keyboard, focus, live status, dialog semantics, touch target | No color-only or icon-only consequential state |
| C9-10 Regression safety | Existing workflows, stores, contracts and update/camera lifecycle | No business/data/runtime changes in this phase |
| C9-11 Evidence discipline | Static source vs prototype/device evidence clearly separated | No claim of rendered/device acceptance without captures |
| C9-12 Owner decision | Direction, unresolved geometry and creative choices | Proposal remains unapproved until explicit owner decision |

### C9.1. Explicitly unresolved after PS-06C

- Exact Home focal region proportions and final relationship between hero, notice preview and calendar.
- Final Desktop rail treatment and exact workspace max-width/grid.
- Whether Mobile Library category presentation should be one-column or a responsive compact grid at each width.
- Final Stocktake Desktop layout split between input and recent entries.
- Exact Import Desktop region widths and Mobile subview navigation affordance.
- Exact Login hero collapse threshold and keyboard-open geometry.
- Exact modal/sheet geometry per overlay and whether any surface needs a distinct platform presentation.
- Final Light/Dark/Hybrid page pairing and composited contrast; Dark runtime remains a separate DS gate.
- Which of the existing ambient/background layers remain after browser CSSOM and visual comparison.
- Any owner-approved art direction selection or final rendered visual.

These are not missing business definitions. They are design/prototype decisions to validate without changing the existing workflow.

## C10. PS-06C completion and next phase

**PS-06C is complete at documentation/blueprint level** when this record provides:
1. Five representative experience blueprints covering the agreed PS-06B scope.
2. Desktop and Mobile composition for each, with Tablet explicitly review-required.
3. Primary/secondary hierarchy and content order.
4. Existing state/interaction coverage grounded in source.
5. DS-01/DS-02 semantic role mapping.
6. Navigation, overlay and ownership boundaries.
7. Protected business/data/platform invariants.
8. PS-07 evidence requirements and unresolved design decisions.
9. No source/runtime migration or owner approval claimed.

**PS-06C status:** complete as a source-grounded blueprint package. No visual prototype, pixel-level spec, runtime change, CI run, browser screenshot, physical-device validation or owner approval is claimed.

**Next — PS-06D: Cross-page coherence & migration map**
- Compare the five blueprints against one another for consistent shell/canvas/surface/type/status/interaction semantics without making layouts identical.
- Map shared patterns vs feature-owned composition and identify which current visual owners are candidates for replacement, extension or retirement.
- Produce a bounded, dependency-aware migration sequence with explicit rollback, consumer tests and deletion conditions.
- Resolve conflicts with DS-02/DS-03, PS-02/PS-03, PS-04/PS-05 and Journey/Overlay contracts.
- Keep PS-07 as the runtime prototype/evaluation gate and PS-08 as approved controlled source migration. Do not implement source changes in PS-06D.
