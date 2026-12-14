# RetailOS Product & Experience Engineering Standard

**Authority:** Product-wide principles and workflow for all RetailOS work. Technical domain contracts and architecture ADRs remain authoritative for their scopes.

## PCR-01 integration rule

For every data-bearing feature, Product/ED analysis must read PCR-01 v1.2 together with the Data Platform and owning Feature contracts. PCR-01 governs the data/business clock: silent background processing, reliable committed-change signals, valid Feature output, last-known-good continuity, Working State preservation and localized content replacement. ED owns the experience/interaction clock: navigation and component choreography start from their triggers and do not wait for data readiness. The two clocks may overlap but cannot claim each other's completion. Data Platform does not choose Feature inputs or calculate business outputs; each Feature owns those decisions. ED may create feature-local composition, components or motion engines and may combine technologies; shared reuse is optional and evidence-based. The canonical PCR-01 document remains authoritative for data-to-experience behavior.

## 1. Product objective
RetailOS is an OS-like operational workspace for supermarket and retail operations—not an AppSheet reskin or generic admin dashboard. It must support accurate business workflows and deliver a deliberate, high-quality experience across desktop, tablet and mobile, including average and lower-end devices.

## 2. Three decision classes

### Technical Invariants
Verified contracts that protect correctness and safe operation: identity/auth/session, stable module IDs and readiness, data schemas and persistence, snapshot/cache/offline truth, scanner camera/session/decoder lifecycle, stocktake revisions/history/export, import parsing/precision/conflicts/dirty edits, overlay focus/body-scroll-lock, PWA update consent/staging/activation/rollback, Vite/GitHub Pages base path, accessibility and release boundaries.

These are not aesthetic preferences. Do not alter them casually; a change requires impact analysis, migration, regression evidence and owner approval proportional to risk.

### Product Principles
Qualities to optimize against the actual user and workflow: clarity, task efficiency, trust, learnability, discoverability, accessibility, responsive composition, useful feedback, resilience, appropriate density and performance.

Principles guide trade-offs. They do not dictate one universal layout or visual style.

### Creative Decisions
Palette, typography, imagery, composition, layout, information density, visual hierarchy, iconography, surface/material, depth, motion, animation, transitions and component appearance.

There is no mandatory global default. Minimal, Liquid Glass, editorial, expressive, photographic, typographic, industrial, data-dense, skeuomorphic or other directions may be explored where appropriate. None is automatically preferred or prohibited. Do not infer that a previous choice, existing token or component is the design brief.

## 3. Experience discovery and creative workflow

**Operating authority:** The detailed, triggerable Experience Design workflow is maintained in [`docs/experience-design/README.md`](../experience-design/README.md). This Product Skill defines product-wide principles; it does not duplicate the ED procedure. For new or materially changed user-facing features, apply baseline experience analysis. For explicit `Experience Design`, `ED` or `ED Logic` requests, follow the complete ED workflow and its quality gates.


For meaningful UI/UX work, use this sequence. Scale the depth to the task; do not turn a small copy or spacing fix into a design ceremony.

1. **Experience Discovery**
   - Identify user/persona, task, frequency, environment, device, interruptions and operational stakes.
   - Understand current pain points, existing workflow and data/state available.
   - Define the desired outcome and acceptance signals.
   - Record constraints separately from assumptions and aesthetic preferences.

2. **Creative Exploration**
   - Explore materially different concepts only when the problem genuinely warrants it; otherwise select the strongest direction and explain the rationale. Never generate alternatives mechanically.
   - Consider composition, hierarchy, typography, color, imagery, density, navigation, component form, materials, effects and motion as a coherent whole.
   - Do not limit exploration to current components, CSS tokens, a shared motion engine, the last accepted screen or an AI's familiar style. Feature-local engines and combinations such as CSS/WAAPI/GSAP/Motion/Canvas/WebGL are valid candidates when justified.
   - Use references only for the aspects the owner wants to study; do not copy unrelated product semantics.

3. **Concept and Prototype**
   - Explain the concept through a clear hierarchy, layout and interaction model.
   - Use static mockups for composition questions; use a source/runtime prototype when behavior, responsive layout, motion, data or technical feasibility matters.
   - Prefer a running prototype in RetailOS when practical. External design tools are optional and never a required blocker.
   - A prototype is evidence for discussion, not implementation approval.

4. **Technical Feasibility**
   - Map the concept to actual React/Vite architecture, state ownership, source data, components, APIs and lifecycle contracts.
   - Check browser/platform compatibility, keyboard/touch/accessibility, Vietnamese content where applicable, responsive behavior, PWA/offline constraints, licensing, bundle/runtime cost, CPU/memory and low-end fallback.
   - Identify what can be implemented directly, what needs adaptation, and what would require a migration or new dependency.

5. **Owner Review and Approval**
   - Present the recommended direction, meaningful alternatives, trade-offs and evidence.
   - Obtain explicit approval before treating a creative direction as accepted or implementing a substantial redesign.
   - Record the approval scope: screen, workflow, module or product-wide system.
   - Approval for one surface does not automatically authorize reuse across unrelated surfaces.

6. **Implementation and QA**
   - Implement the approved direction in bounded slices.
   - Verify real data, states, interactions, responsiveness, accessibility and performance.
   - Use browser automation and screenshots as evidence where useful; separate browser emulation from physical-device acceptance.
   - Update the decision record and handoff when direction or verified state changes.

For routine, narrowly scoped fixes with an already-approved local direction, proceed directly after checking source and acceptance criteria. Do not ask for approval of every implementation detail.

## 3A. Owner-confirmed execution direction — screen-by-screen experience rebuild (2026-12-05)

The owner explicitly authorizes a more ambitious, screen-by-screen DS + PS execution model:

1. **Flatten before upgrading.** Trace current owners, cascade, consumers and runtime behavior; retire obsolete presentation paths before introducing their replacement. Do not stack another patch layer over an obsolete foundation.
2. **Presentation architecture is replaceable.** CSS, component trees, layout, page composition, interaction triggers and UI/UX ownership may be substantially redesigned when evidence supports a better result.
3. **Reuse is selective, not compulsory.** Preserve useful capabilities and contracts; add or replace components, typography roles, iconography, SVG, imagery, external UI assets/libraries or focused custom primitives when they materially improve the result.
4. **Research real products.** Study shipped apps and complete flows, not only isolated concept shots. Use references to understand hierarchy, interaction, state handling and craft; translate those decisions to RetailOS rather than copying unrelated semantics or pixels.
5. **Business semantics remain authoritative; presentation triggers may move.** A non-business-logic scope does not freeze navigation, entry points, component placement, triggers, sequence or interaction design. Rewire presentation to existing business capabilities without changing their underlying rules or data truth.
6. **One replacement, no parallel debt.** A new implementation must connect to existing DS/PS foundations or deliberately extend them, migrate all relevant consumers and retire the old path. Do not leave duplicate styles, competing components, dead CSS or a second token system.
7. **Design for the actual task and platform.** Avoid generic dashboard/card templates, uniform screens, decorative AI-looking output and unrealistic concept-only effects. Permit distinct, asymmetric, mixed-surface and image-rich compositions when they improve the real workflow.
8. **Prototype in the running product.** Use source, browser/runtime, real data and real interactions to validate feasibility. Every added dependency or asset must pass compatibility, accessibility, licensing, offline/PWA, performance, maintenance and low-end-device review.

This authorization applies to presentation, composition, navigation/interaction wiring and supporting design foundations. It does not silently authorize changes to business rules, data contracts, identity/security, persistence, offline truth, scanner engine/camera lifecycle, Import/Export correctness, PWA release contracts or Production deployment. If one of those invariants must change, perform explicit impact analysis and obtain the required approval.

**Delivery cadence:** work one screen/workflow at a time. For each screen: source/runtime audit → task and state model → real-product reference research → composition/interaction decision → flatten/replace implementation → regression/browser/device evidence → retire obsolete paths → update the owning record. Do not create a new document for every screen; extend the existing PS page-workflow authority and canonical handoff.


## 3B. Mandatory ED/PCR-01 intake and product visual language

For every new capability, workflow, Page family or materially changed user-facing experience, begin with ED discovery from the business description. This is not conditional on the requester naming UI/UX. ED must evaluate the full experience surface: Page/Tab/View/Overlay, landing/arrival, entry/exit and reverse/back transitions, navigation/context, information hierarchy, layout/spacing/flow, control selection, interaction states, feedback, visual treatment, motion, platform differences and recovery.

Review PCR-01 alongside ED at initialization. Apply its complete data/business-clock contract to data-bearing behavior. If the current slice has no data-bearing behavior, explicitly record that PCR continuity is not applicable rather than inventing data requirements. Never use PCR-01 as a substitute for ED or reduce its existing scope.

Whole-product coherence is achieved through recognizable identity, semantic clarity, typographic and spacing discipline, quality of craft, continuity and accessibility—not mandatory reuse of the same components. Every feature may express its operational purpose through its own composition, density, surface/material, border, background, shader/VFX, iconography, controls, motion and engine. Reuse, extension, combination, local creation and later shared promotion are all valid choices when justified by the workflow and evidence.

For external reference-led work, use `retailos-experience-research` and `docs/experience-design/knowledge/`. Distinguish observed behavior, extracted principles, source code, preview media, licenses and adoption decisions. External references can inspire new shared capabilities or feature-local inventions; they do not become constraints by default.

## 4. Decision lifecycle
Use these statuses when tracking a material creative or product decision:

- **Proposed** — an option suggested, not selected.
- **Explored** — compared with alternatives.
- **Prototyped** — represented in a mockup or running implementation for evaluation.
- **Owner-approved** — explicitly approved by the owner for a stated scope.
- **Implemented** — merged into the relevant source branch.
- **Verified** — required checks/evidence passed for the stated context.
- **Superseded** — replaced by a newer direction; retain history.
- **Rejected** — explicitly not selected; retain rationale and reconsideration trigger.

AI agents may recommend, compare and prototype. They must never promote a decision to Owner-approved. A green build, passing CI, a generated mockup, a prototype or owner silence is not approval.

## 5. Design systems and component reuse
A design system is an outcome of validated product needs, not a mandatory starting template. Existing tokens and components are reusable implementation assets, not creative constraints.

Reuse is based on equivalent responsibility, semantics, state behavior, accessibility and lifecycle—not visual resemblance alone. Keep feature-owned experiences when workflows differ. Promote a shared component only when multiple real consumers demonstrate value and a stable contract can be defined. Do not force every screen into cards, dashboards, one shell composition or one density.

See COMPONENT_AND_PATTERN_GOVERNANCE.md for the shared-component lifecycle.

## 5A. Cross-platform product and presentation contract

Treat Desktop, Tablet and Mobile as related but distinct operating contexts. RetailOS must retain a coherent brand identity and consistent meaning for shared business concepts, while each platform may expose a different set of workflows and use a different presentation.

- **Feature parity is not a requirement.** A capability may be Desktop-only, Mobile-only or shared. Include it where the task, operating environment, input/output capabilities, permissions, security and workflow economics justify it—not to satisfy visual symmetry.
- **Separate capability from presentation.** Decide whether a workflow is available on a platform independently from how that workflow is presented. A missing platform capability is not a responsive-layout defect.
- **Share semantics, not necessarily screens.** Reuse domain rules, data contracts, identity and state transitions when they represent the same business operation. Keep platform-specific workflows and presentation composition independent where their purpose or interaction differs.
- **Allow independent shells.** Desktop and Mobile may have different navigation, shell structure, information architecture, density and component arrangement. Tablet requires explicit evaluation rather than automatic inheritance from either side.
- **Responsive adapts each presentation.** Viewport and orientation changes tune the selected presentation; breakpoints must not be used as a substitute for a platform capability policy.
- **Use capability signals, not device stereotypes.** Prefer feature detection and actual input/display capabilities. Do not rely solely on User-Agent; a touchscreen laptop or large tablet may combine capabilities.
- **PWA installation is an application context.** Prefer standalone for installed mode where supported. Treat fullscreen as conditional/immersive behavior, never as a universal guarantee that system UI disappears. Handle safe areas, dynamic viewport, system bars, virtual keyboard, permission prompts, orientation and background/foreground lifecycle per OS/browser.
- **Keep availability truthful.** Distinguish unsupported-on-platform, not-yet-implemented, permission-required, data-unavailable and runtime-error states. Do not expose a fake ready entry point.

For material platform decisions, record the capability matrix and rationale in the relevant feature/architecture record. Validate on real target environments; browser emulation alone is not device acceptance. This contract does not approve a specific visual style or mandate two entirely duplicated applications.

## 6. Motion and interaction
Motion is a product communication tool, not automatically decoration and not automatically required. Use it when it acknowledges action, orients, reveals, explains state, directs attention or preserves continuity. Feedback must remain immediate. Animation must not own business state, trigger duplicate writes/requests, block workflows or delay camera/scanner lifecycle. Preserve reduced-motion and power-conserve behavior; interrupted transitions converge to source truth. Measure runtime cost and provide a suitable fallback.

## 7. Technology and creative exploration
Do not lock RetailOS to today's framework, browser APIs, design system, component library, icon set, image source or motion implementation. Explore new options when a real need warrants it. Compare current/native APIs, existing dependencies, adopt, replace and focused custom-build options.

Evaluate compatibility, accessibility, localization, PWA/offline, license, security, maintenance, bundle/runtime cost, CPU/memory, low-end fallback, migration and rollback. Record material choices in TECHNOLOGY_RADAR.md. A proposal or prototype is not permission to add a dependency, change architecture or deploy.

## 8. Protected product and technical boundaries
Preserve auth/session/employee identity; module registry and stable IDs/readiness; snapshot/cache/offline semantics; Scanner Engine/session/camera/decoder/ROI; Stocktake persistence/revisions/validation/history/export; Import parsing/precision/conflict/dirty-edit/persistence/output; overlay/body-scroll-lock/focus; PWA consent/staging/integrity/activation/boot-health/rollback; Vite/GitHub Pages base path and deployment/lazy-loading boundaries.

Scanner stabilization is closed. Do not reopen engine internals for presentation work without a reproducible defect, measured bottleneck or new requirement.

## 9. Research, implementation and evidence
- Verify current source, branch, commit, tests and CI; memory and stale documentation are not proof.
- Read the relevant domain contracts and decision/deprecation history.
- Trace producers, consumers, persisted state, async lifecycle and failure paths.
- Prefer the simplest solution that satisfies the complete requirement; do not create speculative abstractions.
- Work on isolated branches. No merge, deployment, production transfer, credential or cloud change without explicit approval.
- Run actual checks and inspect the final diff. Never claim an unrun test or device check passed.
- Distinguish source-inspected, CI-verified, browser-verified, device-accepted and owner-approved.

## 10. Documentation ownership
INDEX is navigation; PROJECT_CONTEXT stores durable facts and current owner direction; ARCHITECTURE owns technical ADRs/invariants; DECISIONS owns product/cross-domain decisions; domain contracts own subsystem details; COMPONENT_AND_PATTERN_GOVERNANCE owns reuse; TECHNOLOGY_RADAR owns technology evaluation; DEPRECATION_REGISTER owns removal; ROADMAP owns future scope; IMPLEMENTATION_STATUS owns verified state; AI_HANDOFF owns continuation.

Do not create duplicate authorities or load the entire archive for routine work.

## 11. Reporting
Report the objective, recommendation/decision status, options and trade-offs, files changed, exact checks/evidence, unverified risks and next action. Use Vietnamese by default and preserve technical terminology.
