# RetailOS project context — durable facts

**Repository:** `banjk124-hub/retailos-home`  
**Default branch:** `main`  
**Product and experience workflow:** [RETAILOS_PRODUCT_SKILL.md](./RETAILOS_PRODUCT_SKILL.md)

- RetailOS is a React, TypeScript and Vite PWA for supermarket and retail operations.
- GitHub Pages project-site base path is `/retailos-home/`.
- Product intent: an OS-like operational workspace with retail-specific workflows and meaning; not an AppSheet reskin or generic admin dashboard.
- Development is source-first and cost-conscious. Preserve the current lightweight PWA architecture unless a measured requirement justifies a change.
- Current source and domain contracts are authoritative for implemented behavior. Documentation status and historical audit claims must be revalidated against the current branch before use.
- The repository contains established auth/session, module registry, snapshot/cache/offline, scanner, stocktake, import/export, overlay and PWA update/release boundaries. Consult their domain contracts before touching them. AUTH's canonical tree is `docs/retailos-auth/README.md`; employee identity/session is distinct from module-level business permission.
- Scanner stabilization SC-00–SC-05 is closed. UI presentation work must not reopen scanner engine internals without a reproducible defect, measured bottleneck or new requirement.
- Development work occurs on isolated branches. Multiple platform/domain/feature tracks may proceed concurrently when branch ownership, contracts, dependencies and handoffs are explicit; see `WORKSTREAM_COORDINATION.md`. Merge, deployment and production-account transfer are separate explicit approval gates.

## Owner-confirmed platform experience direction

RetailOS shares one brand identity and consistent business semantics, but Desktop, Tablet and Mobile are distinct product contexts—not merely responsive sizes of one interface. A workflow may be Desktop-only, Mobile-only or cross-platform; feature parity is not mandatory. Share domain/data/state and business rules where the underlying business operation is the same, while allowing platform-specific capabilities, shell/navigation, information architecture, layout, density and component composition. Responsive behavior adapts within each presentation; it does not force parity. Installed PWA experience should prefer standalone where supported; fullscreen/immersive behavior is conditional and must respect OS chrome, safe areas, viewport, keyboard, permissions and lifecycle. See PD-007/PD-008 in DECISIONS.md, ADR-030 in ARCHITECTURE.md and the owner-confirmed `PLATFORM_CAPABILITY_MATRIX.md`. A generic feature request defaults to shared Desktop + Mobile; only explicit platform scope creates a platform-only capability. Current nine Home workflows are shared, camera scanner and its dedicated copy/CSS are Mobile-only, and Tablet remains review-required. This is target policy plus an explicit matrix; it is not a claim that separate shells or independent presentations are already implemented.

## Current owner direction — experience and visual design

The owner has withdrawn previous global aesthetic constraints. No global visual style is currently selected. Do not assume minimal, Liquid Glass, burgundy/dark-red, retail photography, a particular typography system, card-based layouts or any other former concept is the default.

For each experience, discover the problem and explore creative directions. Color, type, imagery, composition, density, layout, components, materials, icons and motion are open creative decisions until explicitly approved for that scope. Existing code and design tokens are resources to inspect, not boundaries that limit exploration.

## Current owner execution direction — screen-by-screen DS + PS (2026-12-05)

The owner authorizes a source-first, experience-led redesign one screen at a time. Flatten obsolete CSS/component/presentation layers before upgrading; substantially replace CSS, component structure, layout and interaction triggers when evidence supports it. Reuse is selective: retain proven capabilities and business contracts, but add custom components, typography roles, SVG, imagery, icon systems or external libraries where they materially improve the real product. Study shipped apps and full flows, then validate the adaptation in RetailOS source/runtime. A replacement must fully migrate consumers and retire the old path; do not leave parallel systems or design debt. Do not force screens into one template, card grammar or visual style.

Presentation triggers, navigation entry points, UI ownership and UX sequences may be moved or replaced without changing underlying business semantics. Protected data, identity/security, persistence/offline, scanner engine/camera lifecycle, Import/Export correctness, PWA release and Production contracts remain explicit invariants. Work proceeds screen by screen, with browser/runtime evidence and relevant device checks; avoid creating a new document per screen.

DS-02 semantic color foundations and DS-01 Be Vietnam Pro remain the current shared starting points unless a concrete screen-level gap justifies a deliberate, reconciled extension or replacement. The supplied app image is a composition/material reference, not a RetailOS palette or business-content template.

## Current owner direction — ED, PCR-01 and Design Intelligence (2026-12-14)

- Every new capability, feature, workflow, Page family or materially changed user-facing experience must pass through ED discovery at initialization, starting from the business description. ED evaluates the complete experience: Page/Tab/View/Overlay, landing/entry/exit, forward and reverse/back transitions, navigation, composition, information hierarchy, controls, interaction, state feedback, visual language, motion, platform differences and recovery.
- PCR-01 is reviewed at the same intake for every capability. Its complete data/business-clock continuity contract applies where data-bearing behavior exists. A genuinely non-data slice records PCR data continuity as not applicable; do not invent datasets, cache, sync or progress UI.
- Preserve the complete existing ED and PCR-01 scope. Design Intelligence adds research, source provenance, knowledge preservation and additional creative options; it does not replace either discipline.
- RetailOS maintains recognizable whole-product coherence without forcing identical screens or mandatory shared-component reuse. Spacing/rhythm, flow, semantic color, typography, surfaces/materials, borders, backgrounds, shaders/VFX, iconography, motion and controls may vary by feature when the workflow warrants it.
- Features may reuse, extend, combine, replace or create feature-local patterns and mechanisms. Promotion to shared infrastructure is a separate evidence-based decision, not a prerequisite for local innovation.
- External sources such as 21st.dev and ThreeUI are research inputs, not automatic code adoption or blanket licenses. Verify access, item-level rights, attribution, compatibility and runtime cost before reuse.

## Owner-confirmed Hamper / Product Workspace direction

- Product discovery should not require creating a Hamper first: `Product Explorer → optional Temporary Working Basket → convert/save as Operational Hamper or Customer Consultation Hamper`.
- Operational/Display Hamper and Customer Consultation Hamper are distinct saved purposes. Customer details are optional; one consultation may contain multiple Hamper sets. Checkout barcode generation remains deferred.
- Temporary Working Basket is device-local only: no Cloud persistence and no cross-device sync.
- Current merged source implements Tết saved-Hamper workflow and employee-local Working State, not the full three-purpose domain or Product Explorer-first journey. See `docs/seasonal/hamper/README.md`.
- AUTH is identity/session and app/data security infrastructure. Each device has its own authenticated session. It is not the owner of feature-level business permissions or Hamper workflow rules.

## Decision classification

- **Technical invariants:** stable data, identity, persistence, lifecycle, API, deployment, accessibility and compatibility contracts. Change only through evidence and an approved migration.
- **Product principles:** clarity, workflow efficiency, trust, learnability, accessibility, responsive behavior, useful feedback and performance. Evaluate in context.
- **Creative decisions:** visual and interaction language. Discover, explore, prototype and obtain explicit owner approval; never infer a product-wide rule from a single approved screen.

## Current verified repository state

See [IMPLEMENTATION_STATUS.md](./IMPLEMENTATION_STATUS.md) and [AI_HANDOFF.md](./AI_HANDOFF.md) for branch-specific verified status. This file intentionally avoids duplicating volatile commit, PR, CI or deployment claims.
