# DS-03 — RetailOS Design Foundation & Presentation Contract

**Status:** Audit baseline / foundation definition  
**Target:** DEV only  
**Base:** `main`  
**Branch:** `ui/retailos-design-foundation`

## 1. Product and architecture direction

RetailOS is one application with one business domain, one shared state/data model, and multiple adaptive presentations.

- One application runtime, not separate Desktop and Mobile apps.
- Shared business logic, validation, permissions, routing, data contracts, cache and synchronization.
- Desktop and Mobile may use different compositions, navigation placement, information density and interaction patterns.
- Device-specific capability policy is separate from presentation. A capability may be unavailable on a platform without duplicating the business application.
- New Tools, Applications, Connected Services and on-demand application experiences must be discoverable without forcing everything into the legacy “Module Library” concept.

## 2. Repository audit — current evidence

### Existing foundations to preserve and consolidate

- `src/styles/theme.css` already contains semantic color, typography, spacing, radius, elevation, status, data-visualization and focus tokens.
- `src/shared/platform/platformCapabilities.ts` distinguishes Desktop, Tablet and Mobile capability availability.
- `src/shared/navigation/ShellNavigation.tsx` selects Desktop/Mobile/Tablet presentation components while receiving a shared navigation contract.
- `src/platform/shell/shellNavigationContext.tsx` owns persistent navigation registration and page-transition behavior.
- `src/shared/components/surface/Surface.tsx` provides a semantic surface primitive.
- `src/App.tsx` is the shared application/authentication entry point.

These are useful architectural foundations. Do not replace them with separate platform apps.

### Problems requiring foundation work

1. **Token consolidation:** `theme.css` contains both legacy aliases and canonical semantic roles. Several role families overlap; establish one authoritative token contract and a compatibility/deprecation map before removing aliases.
2. **Typography:** role tokens exist, but display, UI, reading and data font families currently resolve to the same Be Vietnam Pro family. Define intentional pairings and preserve Vietnamese glyph coverage.
3. **Color composition:** semantic colors exist, but there is no explicit, testable 60/30/10 composition contract for surfaces, secondary information and accent emphasis across light and dark themes.
4. **Focus and interaction:** generic focus rules still use a conspicuous outline/ring treatment. Redesign focus-visible around subtle surface elevation/tonal change while retaining keyboard visibility and WCAG usability.
5. **CSS ownership:** global responsive/mobile tuning and feature-level CSS overlap. The current import order can allow later legacy rules to override newer composition. Inventory ownership and precedence before consolidation; do not add another override layer.
6. **Responsive composition:** the shared app and shell already have platform-aware components, but Home content is still authored as one composition with CSS breakpoints. Home needs adaptive composition using shared data/logic, not two applications or duplicated feature logic.
7. **Surface language:** `Surface` currently defaults to a bordered panel with elevation. Establish when to use open layouts, tonal surfaces, borderless groupings, separators and elevation instead of treating every component as a card.
8. **Application discovery:** `moduleRegistry.ts` models a fixed list of grouped modules. It does not yet express the future distinction between Tools, Applications, Connected Services, installable/on-demand experiences and lifecycle states. Do not implement the runtime prematurely; define the extensible product contract first.
9. **Legacy CSS:** `home.css`, `responsive.css`, `mobile-tuning.css`, `home-ux.css`, `home-redesign.css` and `home-engine.css` need a selector/import ownership inventory before Home replacement is accepted.

## 3. Design principles

### Visual direction
Retail Editorial + Operational Precision + Soft Technology.

- Minimal, calm, precise, data-oriented and approachable.
- Brand red remains the key identity, not a dominant page background.
- Use a 60/30/10 composition guideline: 60% primary foundation surfaces, 30% secondary surfaces/information hierarchy, 10% accent and semantic emphasis. Validate by visual composition rather than mechanically counting pixels.
- Support light, dark and mixed light/dark compositions using semantic roles.
- Allow complementary type families by role: display, interface/body, reading and numeric/data. Keep Vietnamese and numeric legibility as acceptance criteria.
- Use SVG/vector iconography (Lucide or the RetailOS icon registry); do not use emoji as interface icons.
- Avoid blanket borders, card wrappers, shadows, glass/backdrop blur and decorative gradients. Use them only when they communicate hierarchy or interaction.
- Focus-visible should subtly lift or tint the focused control/surface, with a clear accessible indicator; remove the default square red-box appearance.
- Feedback must be contextual: state, color, copy and affordance change according to the user's action and operation outcome.

### Adaptive presentation
- Desktop: independent wide-screen composition for operational overview, data comparison, tables, charts and multi-region work.
- Mobile: independent compact composition, reduced explanatory copy, high-priority data and touch-first actions; avoid unnecessary borders and nested cards.
- Both presentations consume the same feature contracts, domain state, services and data. No duplicated business rules.
- Tablet remains an explicit capability/presentation decision; do not infer it from Desktop or Mobile.

## 4. Workstream sequence and gates

### DS-03A — Foundation audit and contract
- Complete token inventory and semantic-role map.
- Map theme switching and light/dark token coverage.
- Inventory typography and Vietnamese font assets.
- Inventory icon sources and emoji usage in UI.
- Inventory focus, hover, active, disabled, loading, success, warning and error states.
- Inventory global/feature CSS imports, selector ownership, duplicate declarations and responsive overrides.
- Define component/surface usage rules and accessibility requirements.
- Output: accepted Design Foundation contract and regression baseline.

### DS-03B — Foundation implementation
- Consolidate semantic tokens without breaking legacy consumers.
- Establish 60/30/10 guidance, typography pairings, data typography, spacing, radii, surface/elevation and focus/feedback tokens.
- Align shared primitives (Surface, buttons, inputs, navigation and icon registry).
- Remove obsolete aliases/styles only after consumer migration and regression coverage.
- Verify light/dark and reduced-motion behavior.

### UI-01B — Shared Shell, adaptive presentation
- Keep one Shell/application lifecycle and shared navigation destination contract.
- Design Desktop and Mobile shell compositions independently.
- Verify route parity, active state, overlays, keyboard/touch operation and feature-to-feature transitions.

### UI-02 — Home Workspace
- Reframe Home as the operational workspace, not a long descriptive landing page.
- Desktop and Mobile have different composition, sharing the same snapshot, notice, calendar, search and navigation behavior.
- Preserve offline/snapshot semantics and all existing action triggers or replace them with demonstrably better flows.
- Keep Home ownership separate from App Space discovery.

### UI-03 — App Space / discovery
- Replace “Module Library” as the assumed universal information architecture.
- Define extensible entries for Tools, Applications and Connected Services, with lifecycle/readiness/capability metadata.
- Preserve existing working feature entry points while the new discovery model is introduced.

### UI-04+ — Other pages and runtime
- Migrate feature pages incrementally after Foundation and Home are accepted.
- Define on-demand application loading/runtime only after app catalog, permissions, lifecycle and shared service contracts are stable.

## 5. Acceptance criteria

- One application and one business/data model across Desktop and Mobile.
- No duplicate business logic introduced for platform-specific presentation.
- No unexplained legacy CSS override layer.
- Light/dark semantic roles are complete and tested.
- SVG iconography; no emoji icons in product UI.
- Typography roles are intentional and Vietnamese-safe.
- Focus-visible is subtle but keyboard-accessible.
- Interactive states provide contextual feedback.
- Desktop and Mobile are reviewed as distinct compositions at representative viewport sizes.
- Existing authentication, navigation, scanner, stocktake, snapshot cache, realtime synchronization and update flows remain regression-tested.
- CI validates the new contract rather than obsolete selectors or old layout assumptions.
- No merge or production deployment is implied by this workstream.

## 6. Relationship to PR #295

PR #295 (`ui/home-experience-replacement`) is not the Design Foundation and must not be treated as the final Home design. Its current CI passed at commit `aa3f11e` (run #2888), but that validates the current test suite only.

Review PR #295 against this contract after DS-03A is accepted. Reuse compatible implementation, revise or supersede incompatible Home composition, and do not merge merely because CI is green.
