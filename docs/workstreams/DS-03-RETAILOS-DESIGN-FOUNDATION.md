# DS-03 — RetailOS Design Foundation & Adaptive Presentation Contract

**Workstream:** DS-03  
**Current phase:** DS-03A — Foundation audit and contract  
**Status:** Audit baseline documented; evidence checklist still open  
**Target:** DEV only  
**Branch:** `ui/retailos-design-foundation`

## Read this first

For session recovery, start at [UI/UX Session Handoff](../UI-UX-SESSION-HANDOFF.md).  
For source evidence and prioritized findings, read [DS-03A Foundation Audit](./DS-03A-FOUNDATION-AUDIT.md).

This specification records accepted product direction. An item marked “open” is not a silently approved design decision.

## 1. Product and architecture direction

RetailOS is **one application with one business domain and shared data/services, presented through adaptive platform experiences**.

- One application runtime and lifecycle; do not build separate Desktop and Mobile applications.
- Share domain logic, validation, permissions, routing, data contracts, cache, synchronization and feature services.
- Desktop and Mobile may have different compositions, information density, navigation placement and interaction patterns.
- Platform capability policy is independent of visual presentation.
- Tablet requires an explicit product/capability decision; do not infer it from Desktop or Mobile.
- Future Tools, Applications and Connected Services must be discoverable without forcing all capability types into the legacy “Module Library”.
- Prefer minimum necessary complexity. Do not add abstractions, dependencies, layers or runtime systems before there is a demonstrated need.

## 2. Visual direction

**Retail Editorial + Operational Precision + Soft Technology.**

The product should feel clear, creative, professional, calm, fast and operationally useful. It should not look like a generic AI-generated dashboard, a stack of cards, or a glassmorphism template.

### Color composition
- **60% Foundation:** neutral page canvas and primary working surfaces.
- **30% Supporting structure:** secondary surfaces, grouped information, quiet tonal regions and separators.
- **10% Accent:** RetailOS red, key actions, selection and semantic emphasis.

60/30/10 is a visual hierarchy guideline, not a literal pixel-count formula. Status colors communicate meaning; they are not decorative accents. Department colors identify business domains and must remain distinct from operational status colors.

Brand red remains recognizable but must not dominate the entire page. Support Light, Dark and intentional mixed light/dark compositions through semantic roles.

### Typography
Define intentional roles for:
- Display/editorial headings.
- Interface and body text.
- Reading or longer descriptions.
- Numeric/data/table/code content.

Preserve Vietnamese glyph coverage, clear hierarchy and numeric legibility. Use tabular numerals for quantities, stock, prices, dates, identifiers and KPIs. Do not add font families merely for visual variety; validate readability, rendering, payload and maintenance.

### Iconography
Use SVG/vector iconography through Lucide or the RetailOS icon registry. No emoji as product UI icons. Repeated business concepts should map consistently to semantic icon definitions. Decorative illustrations must not replace meaningful controls.

### Surfaces and layout
- Prefer spacing, typography, alignment and tonal contrast over enclosing every element in a bordered card.
- Use open canvas and borderless groupings where content does not need a separate container.
- Use borders as separators, boundaries or input affordances when they improve comprehension.
- Use elevation only when it communicates hierarchy or overlays.
- Avoid blanket Liquid Glass, backdrop blur, heavy shadows, excessive gradients and decorative ambient effects.
- A surface must have a semantic reason to exist; do not wrap components in panels by default.

### Focus, interaction and feedback
- Focus-visible must be subtle but clearly perceivable and keyboard-accessible. Do not remove focus indication.
- Avoid the default conspicuous square red outline/ring treatment as the universal focus language.
- Distinguish hover, active, selected, disabled, loading, validation, success, warning, error, partial and unavailable states.
- Feedback must describe the real operation state. A click is not evidence of success.
- Optimize for immediate acknowledgement and low-friction task completion, like a professional POS.
- Motion should explain state change or spatial continuity, not decorate every component. Respect reduced-motion and conserve modes.

## 3. Adaptive presentation contract

### Desktop
Purpose-designed operational workspace:
- Use available width for information hierarchy, comparison, tables, charts and multi-region workflows.
- Optimize mouse and keyboard operation, precision and information density.
- Navigation should support fast movement between operational areas without consuming unnecessary workspace.

### Mobile
Purpose-designed compact workflow:
- Prioritize urgent/current information and high-frequency actions.
- Reduce explanatory copy and unnecessary borders/nested cards.
- Use touch-first controls, readable type, adequate hit areas and safe-area-aware navigation.
- Consider the on-screen keyboard, scrolling, viewport resizing, install mode and camera behavior.

### Shared application contract
Desktop and Mobile consume the same domain state, business rules, permissions, services and data contracts. Presentation may differ; business logic must not be duplicated. Verify actual iOS Safari/PWA and Android behavior rather than assuming browser parity.

## 4. Existing foundations to preserve

- `src/main.tsx` and `src/App.tsx`: one application entry and lifecycle.
- `src/styles/theme.css`: existing semantic token foundation and dark palette.
- `src/shared/platform/platformCapabilities.ts`: platform capability policy.
- `src/shared/navigation/ShellNavigation.tsx`: platform renderers over a shared navigation contract.
- `src/platform/shell/shellNavigationContext.tsx`: persistent page-owned navigation registration and journey-aware transitions.
- `src/shared/components/surface/Surface.tsx`: semantic surface primitive; default styling requires revision.
- `src/shared/icons/Icon.tsx` and `icon.registry.ts`: typed SVG icon wrapper and partial registry.
- `src/shared/motion/*`: shared motion foundation.

Preserve these foundations unless evidence proves they are structurally incorrect. See the audit report for source-level findings and limitations.

## 5. Workstream sequence and gates

### DS-03A — Foundation audit and contract (current)
- Inventory token roles, aliases and consumers.
- Verify Light/Dark token coverage and actual runtime theme behavior.
- Inventory typography and Vietnamese font assets.
- Inventory icon sources and emoji usage.
- Inventory focus and interaction states.
- Inventory global and feature CSS imports, selector ownership, duplicates and responsive overrides.
- Define semantic surface/component usage and accessibility requirements.
- Capture regression and visual baselines.
- **Exit gate:** findings documented, open questions resolved or explicitly deferred, implementation contract accepted.

### DS-03B — Foundation implementation
- Consolidate semantic tokens without breaking legacy consumers.
- Establish 60/30/10 composition guidance, typography roles, data typography, spacing, radii, surface/elevation and focus/feedback tokens.
- Define deliberate theme preference/runtime behavior; keep theme preference separate from power-mode/reduced-motion detection.
- Align shared primitives: Surface, buttons, inputs, navigation and icon registry.
- Remove obsolete aliases/styles only after consumer migration and regression coverage.
- Verify Light/Dark, contrast, reduced motion and performance.

### UI-01B — Shared Shell and adaptive presentation
- Keep one Shell/application lifecycle and shared navigation destination contract.
- Design Desktop and Mobile shell compositions independently.
- Verify route parity, active state, overlays, keyboard/touch operation, focus return and feature-to-feature transitions.

### UI-02 — Home Workspace
- Reframe Home as the operational workspace, not a long descriptive landing page.
- Desktop and Mobile have distinct compositions sharing snapshot, notice, calendar, search, navigation and action behavior.
- Preserve offline/snapshot semantics and all working triggers, or replace them with demonstrably better workflows.
- Keep Home ownership separate from App Space discovery.

### UI-03 — App Space / discovery
- Evolve beyond “Module Library” as the universal information architecture.
- Define extensible entries for Tools, Applications and Connected Services, with lifecycle/readiness/capability metadata.
- Preserve existing working feature entry points while the discovery model is introduced.

### UI-04+ — Feature pages and application runtime
- Migrate feature pages incrementally after Foundation and Home are accepted.
- Define on-demand application loading/runtime only after catalog, permissions, lifecycle and shared service contracts are stable.

## 6. Acceptance criteria

- One application and one business/data model across Desktop and Mobile.
- No duplicated business logic introduced for platform-specific presentation.
- No unexplained legacy CSS override layer.
- Light/Dark semantic roles and runtime behavior are complete and tested.
- SVG iconography; no emoji icons in product UI.
- Typography roles are intentional and Vietnamese-safe.
- Focus-visible is subtle but keyboard-accessible.
- Interactive states provide truthful contextual feedback.
- Desktop and Mobile are reviewed as distinct compositions at representative viewport sizes.
- Authentication, navigation, scanner, stocktake, snapshot cache, real-time synchronization, offline and update flows remain regression-tested.
- CI validates the new contract rather than obsolete selectors or old layout assumptions.
- No merge or production deployment is implied by this workstream.

## 7. Relationship to PR #295

PR #295 (`ui/home-experience-replacement`) is a separate Home proposal, not the Design Foundation and not automatically the final Home design. Its CI success validates the current automated suite only. Review its composition against DS-03A/DS-03B and UI-02 before acceptance. Reuse compatible work; revise or supersede incompatible work. Do not merge without explicit user authorization.

## 8. Current execution status

- [x] Foundation branch created from DEV `main`.
- [x] Product direction and adaptive architecture contract recorded.
- [x] Initial source audit captured.
- [x] Durable session handoff created.
- [ ] Full CSS selector/import ownership inventory.
- [ ] Token alias/consumer/deprecation map.
- [ ] Repository-wide emoji/icon inventory.
- [ ] Shared component and representative feature interaction-state inventory.
- [ ] Light/Dark contrast and semantic-role coverage.
- [ ] Desktop/Mobile visual and interaction baselines.
- [ ] iOS Safari/PWA and Android behavior verification.
- [ ] DS-03A exit review and DS-03B implementation contract approval.

Do not mark DS-03A complete until remaining evidence is captured or explicitly waived with rationale.

## 9. Safety and scope boundaries

- DEV repository only.
- No PROD changes.
- No mass CSS deletion or broad refactor before ownership inventory and regression baseline.
- No theme behavior changes until product preference/runtime contract is explicit.
- No PR merge or deployment without explicit user authorization.


## 10. DS-03A continuation checkpoint — 2026-12-07

The audit has advanced through additional source-level review, but its exit gate remains open.

- Home .topbar/.content-wrap: targeted current-main TSX searches and direct Login markup inspection did not establish a non-Home consumer. Treat as ownership hygiene, not a demonstrated route regression. Full AST scan remains open.
- Token aliases: representative consumers and legacy fallback paths identified; no complete consumer counts or deprecation approvals.
- Dark appearance: semantic CSS palette exists; current runtime hook forces Light. Runtime Dark remains a separate product decision and is not part of this audit implementation.
- Surface: six semantic variants exist, but base styles still impose border/panel/elevation defaults. Callsite classification and a neutral/open-group decision remain open.
- Interaction states: representative coverage mapped; complete feature matrix and browser accessibility verification remain open.
- Iconography: typed Lucide wrapper and department registry exist; direct feature-local Lucide imports are not automatically defects. Complete Unicode/emoji scan remains open.
- Automated contract: source inspected, not executed on this audit head. Exact-head push-run lookup returned no runs.
- Browser/device: no computed-style, screenshot, screen-reader, offline-font or physical-device evidence claimed.

The Foundation branch is documentation-only. Latest handoff records the exact branch head, evidence and remaining gates. Do not mark any unchecked item below complete based on targeted source searches alone.
