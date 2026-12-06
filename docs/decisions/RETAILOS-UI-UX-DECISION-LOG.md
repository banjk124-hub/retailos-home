# RetailOS UI/UX — Decision Log

This log preserves explicit product/design decisions across sessions. Add a dated entry when a decision is made or changed. Do not silently overwrite a prior decision; record supersession.

## Accepted direction

### D-001 — One application, adaptive presentations
- **Status:** Accepted
- **Decision:** RetailOS remains one application/runtime with shared business logic, permissions, data contracts, cache, synchronization and navigation behavior. Desktop and Mobile may have different presentation and interaction composition.
- **Reason:** Avoid duplicated business rules and maintain one coherent operational product.
- **Implication:** Platform-specific components are presentation adapters over shared contracts, not separate applications.

### D-002 — RetailOS visual language
- **Status:** Accepted
- **Decision:** Retail Editorial + Operational Precision + Soft Technology. Professional, clear, restrained, fast and operationally useful.
- **Avoid:** Blanket Liquid Glass/backdrop blur, card-first layouts, heavy shadows, excessive gradients and decorative motion.
- **Implication:** Use hierarchy, spacing, typography and tonal surfaces before adding borders or elevation.

### D-003 — Color composition
- **Status:** Accepted
- **Decision:** 60/30/10 composition guideline: 60% foundation, 30% supporting structure, 10% accent.
- **Clarification:** This is visual hierarchy guidance, not literal pixel arithmetic. Status colors retain semantic meaning and are not decorative accents.

### D-004 — Iconography
- **Status:** Accepted
- **Decision:** SVG/vector icons through Lucide or RetailOS icon registry; no emoji as product UI icons.

### D-005 — Typography
- **Status:** Accepted direction; exact families pending audit
- **Decision:** Define display, UI/body, reading and numeric/data roles. Preserve Vietnamese glyph coverage and numeric readability.
- **Constraint:** Do not add font families solely for decoration; measure legibility, payload and maintenance.

### D-006 — Focus and feedback
- **Status:** Accepted direction; implementation contract pending DS-03B
- **Decision:** Focus-visible should be subtle but clearly perceivable and keyboard-accessible. Interaction feedback must be contextual and truthful.
- **Constraint:** Never remove keyboard focus indication or signal success before the operation succeeds.

### D-007 — Home before feature pages
- **Status:** Accepted
- **Decision:** Complete Foundation, then adaptive Shell, then Home Workspace and its adjacent actions. Only after Home is accepted should the team migrate other feature pages incrementally.
- **Implication:** Home is the first full implementation proving the design system.

### D-008 — Home and App Space separation
- **Status:** Accepted
- **Decision:** Home is the employee's operational command surface. App Space is capability discovery and launch (Tools, Applications, Connected Services).
- **Implication:** Do not turn Home into a catalog or assume the legacy Module Library is the final discovery architecture.

## Open decisions — do not assume

- Theme preference UX and persistence: system/light/dark, default behavior, cross-tab sync and no-flash boot.
- Exact typography family pairings and whether any additional family is justified.
- Final focus-visible visual treatment and contrast acceptance.
- Final desktop navigation geometry and mobile navigation arrangement within the adaptive Shell.
- Tablet product scope and capability policy beyond currently declared review-required defaults.
- App Space entity schema, lifecycle and on-demand runtime semantics.
- Which Home sections/actions belong in the initial Home release versus later phases.

## Change protocol

For each new decision, record:
- ID and date.
- Status: Proposed / Accepted / Rejected / Superseded.
- Context/problem.
- Decision and rationale.
- Impacted files/workstreams.
- Validation/acceptance criteria.
- Superseded decision, if any.

Only decisions explicitly marked **Accepted** are binding implementation requirements.

### D-009 — Adaptive Shell navigation composition
- **Status:** Accepted direction; reconcile against current Shell implementation during UI-01B.
- **Decision:** Desktop navigation should use a full-width navigation composition rather than assuming a narrow fixed vertical sidebar. Mobile should use two distinct corner-anchored navigation docks for Home and module/App Space access, rather than forcing every navigation action into one crowded bottom dock.
- **Reason:** Keep the primary operational surface uncluttered and make the two high-level destinations independently reachable.
- **Implication:** Reuse the existing shared navigation destination/action contract and shell ownership where possible, but redesign the presentation layer. Do not duplicate route/business logic.
- **Audit note:** Current source has an 84px fixed left Desktop rail and a single bottom-centered Mobile LiquidDock. These are existing implementation facts, not the accepted final UX. UI-01B must reconcile the implementation with this decision and verify route/overlay/focus parity.
