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
