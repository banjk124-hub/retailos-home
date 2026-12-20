# RetailOS documentation index

## Start here
1. `AGENTS.md` — agent operating contract, safety and evidence rules.
2. `docs/experience-design/README.md` — mandatory ED entry point, trigger routing and task-specific reading map.
3. `RETAILOS_PRODUCT_SKILL.md` — product principles, experience discovery, creative exploration and delivery workflow.
4. `PROJECT_CONTEXT.md` — durable product/repository facts and current owner direction.
5. `IMPLEMENTATION_STATUS.md` — verified implementation state and open gates.
6. `AI_HANDOFF.md` — repository-wide handoff register for multiple concurrent workstreams.
7. Load only task-specific domain contracts and relevant decision history.
8. Use [DOCUMENTATION_CATALOG.md](./DOCUMENTATION_CATALOG.md) for the complete repository documentation inventory and [DOCUMENTATION_AUTHORITY.md](./DOCUMENTATION_AUTHORITY.md) for authority/conflict resolution.
9. Use [KNOWLEDGE_PRESERVATION_MAP.md](./KNOWLEDGE_PRESERVATION_MAP.md) to distinguish current Knowledge, History, proposals and continuity records.
10. Use [IDEA_REGISTER.md](./IDEA_REGISTER.md) to recover owner-confirmed directions and open research opportunities.
11. Use [WORKSTREAM_COORDINATION.md](./WORKSTREAM_COORDINATION.md) when multiple platforms, domains or features are being developed in parallel.

## Current repository state — 2026-12-19

- Verified DEV runtime baseline: `b589434efea7dbcbd5f7303347c3936d5187a82e` (PR #391 merge; exact base of PR #392).
- Exact-baseline RetailOS CI run [50361375447](https://github.com/banjk124-hub/retailos-home/actions/runs/50361375447) completed SUCCESS on that SHA.
- PR #392's post-merge state remains preserved on `recovery/backup-main-after-pr392-2026-12-19` at `37100a4f8657a81efbf77ab4b5b697bf714aacbb`; its changes are not in current `main`.
- Recovery evidence and ED/PCR-01 reconciliation: [Phase 0–1 baseline report](./RECOVERY_PHASE_00_01_BASELINE_AND_RECONCILIATION.md).
- Phase 2A source/platform audit: [Phase 2 report](./PHASE_02_FORENSIC_PLATFORM_RUNTIME_AUDIT.md).
- Phase 2B controller/presentation boundary and Desktop/Mobile entry points now exist; seeded Chromium journeys, Scanner Escape regression, Desktop → Mobile → Desktop state-preservation, eight-viewport geometry and 16 screenshot/geometry parity comparisons passed exact-head CI run 50448093457. Independent platform compositions, physical-device, accessibility and snapshot-refresh gates remain open. See [Phase 2B report](./PHASE_02B_HAMPER_PRESENTATION_BOUNDARY.md).\n- Phase 2C maps Desktop, Mobile portrait/landscape, Detail/Basket coupling, scroll/focus/overlay ownership and reconciles session deletion authority against VS-01B-02 §18.5.
- Phase 2E establishes extensible platform composition and multi-renderer architecture (DOM/CSS, SVG/Canvas 2D, WebGL/WebGPU 3D and motion adapters selected per surface). Basket and Detail now have platform-owned composition slices; exact-head CI [50455597288](https://github.com/banjk124-hub/retailos-home/actions/runs/50455597288) passed, including 15/15 Data Platform browser tests and Mobile portrait/landscape Detail/Basket geometry. See [Phase 2E architecture](./PHASE_02E_PLATFORM_COMPOSITION_AND_RENDERING_ARCHITECTURE.md). Phase 2D adds passing regressions for session deletion isolation, synthetic snapshot refresh/removed-row continuity and Mobile Detail/Basket geometry. Exact-head CI [50451224882](https://github.com/banjk124-hub/retailos-home/actions/runs/50451224882) passed (15/15 Data Platform browser tests). See [Phase 2C/2D view maps and acceptance](./PHASE_02C_HAMPER_VIEW_MAPS_AND_ED_RECONCILIATION.md).
- This is a source/CI baseline, not a Production deployment, physical-device acceptance or a claim that all feature workflows are complete.

## Historical PS-08 continuation snapshot — 2026-12-06

- PR #291 / PS-08A+B merged into DEV `main` at `063fbfff15ab457eb2db38b256f88934886ba938`; owner reports deployment smoke check without visible regression.
- Active PS-08C branch: `feat/ps-08c-home-composition`, based on the merge commit above.
- Home composition now prioritizes source-backed snapshot notices and Calendar context, then registry-backed Module Discovery; Activity remains a truthful empty state.
- Preserve the existing Home CSS import chain and all Shell/Journey/Scanner/Registry/offline/PWA contracts. No global CSS flattening or selector retirement is included in PS-08C.
- See `PS_08_HOME_SOURCE_AUDIT.md` §9 for exact scope, tests and remaining acceptance gates.
- No departmental Production promotion is included.

## Experience Design intelligence — 2026-12-14

- Every new capability or materially changed user-facing experience starts with ED discovery from the business description and a PCR-01 applicability assessment. This is not a late styling pass. Canonical entry: [ED README](../experience-design/README.md) and [ED Workflow](../experience-design/WORKFLOW.md).
- ED remains the full experience discipline; PCR-01 remains the full data-to-experience continuity contract. Neither is replaced or narrowed by the external research workstream.
- [Design Intelligence Knowledge](../experience-design/knowledge/README.md) records source provenance, research method, original patterns and whole-product coherence with feature-local expression. Load `.github/skills/retailos-experience-research/SKILL.md` for external reference-led tasks.
- Initial source catalog includes 21st.dev, ThreeUI, React Bits, Aceternity UI, Magic UI, Radix, shadcn registries, Motion for React, React Three Fiber, Apple HIG and WCAG. These are research candidates/reference sources, not approved dependencies or blanket licenses.


## Hamper Kit rebuild — selective reading

- Start at [Hamper domain entry](../seasonal/hamper/README.md), then read [HMP-RD-04 Architecture Gate](../seasonal/hamper/HMP-RD-04-ARCHITECTURE-GATE.md) before any implementation.
- Business capability and inherited rules: [BUSINESS_MODEL.md](../seasonal/hamper/BUSINESS_MODEL.md).
- Complete feature ED: [Hamper Kit Experience Record](../experience-design/features/hamper-kit/FEATURE-EXPERIENCE.md).
- PCR-01 feature data/cache/commit architecture: [PCR01_DATA_ARCHITECTURE.md](../seasonal/hamper/PCR01_DATA_ARCHITECTURE.md).
- Phase sequence and implementation gates: [Hamper roadmap](../seasonal/hamper/ROADMAP.md).
- Current Hamper source/runtime status: [Hamper implementation status](../seasonal/hamper/IMPLEMENTATION_STATUS.md).
- Do not use retired Hamper implementation documents, old Draft Library semantics or old VS labels as current instructions.

## Canonical ownership
| Concern | Owner |
|---|---|
| Product principles and experience/creative workflow | RETAILOS_PRODUCT_SKILL.md |
| Full Experience Design workflow, terminology map, quality gates and feature specification | docs/experience-design/README.md and its linked documents |
| ED navigation, element choreography, interaction feedback and motion engine strategy | [docs/experience-design/EXPERIENCE-ENGINE.md](../experience-design/EXPERIENCE-ENGINE.md) |
| Application Journey/Shell/Page architecture | EXPERIENCE_SYSTEM_SPEC.md |
| Data-to-experience continuity and data readiness | PCR_01_PROGRESSIVE_CONTENT_REVEAL.md (PCR-01) |
| Cross-platform capability/presentation policy | DECISIONS.md (PD-007/PD-008), ARCHITECTURE.md (ADR-030), PLATFORM_CAPABILITY_MATRIX.md |
| Shell & presentation ownership | SH-01_SHELL_PRESENTATION_OWNERSHIP.md |
| Documentation inventory and role classification | DOCUMENTATION_CATALOG.md |
| Documentation authority and conflict resolution | DOCUMENTATION_AUTHORITY.md |
| Concurrent workstream coordination and handoff | WORKSTREAM_COORDINATION.md |
| Knowledge/history provenance and continuity | KNOWLEDGE_PRESERVATION_MAP.md |
| Owner-confirmed directions and open ideas | IDEA_REGISTER.md |
| Architecture ADRs and technical invariants | ARCHITECTURE.md |
| Product/cross-domain decisions and superseded direction | DECISIONS.md |
| Shared components, patterns and feature ownership | COMPONENT_AND_PATTERN_GOVERNANCE.md |
| Design System current source baseline and audit | DS_00_DESIGN_SYSTEM_SOURCE_AUDIT.md / DS_01_TYPOGRAPHY_BRAND.md / DS_02_SEMANTIC_COLOR_SYSTEM.md / DS_03B_RESIDUAL_COLOR_AUDIT.md (§12 DS-03E) |
| Whole-app Presentation System audit and contracts | PS_01_WHOLE_APP_PRESENTATION_AUDIT.md / PS_02_PRESENTATION_GRAMMAR_GEOMETRY.md / PS_03_SURFACE_DEPTH_EFFECTS.md / PS_04_NAVIGATION_DOCK_PERSISTENT_ACTIONS.md / PS_05_TYPOGRAPHY_ICON_COMPOSITION.md / PS_06_PAGE_WORKFLOW_PRESENTATION.md / PS_07_RUNTIME_PROTOTYPE_EVALUATION.md |
| Application-wide progressive content readiness and reveal | PCR_01_PROGRESSIVE_CONTENT_REVEAL.md (PCR-01) |
| Technology evaluation | TECHNOLOGY_RADAR.md |
| Terminology/status vocabulary | TERMINOLOGY_GLOSSARY.md |
| Deprecation/removal lifecycle | DEPRECATION_REGISTER.md |
| Current verified state / continuation | IMPLEMENTATION_STATUS.md / AI_HANDOFF.md |
| Durable facts / future work / navigation | PROJECT_CONTEXT.md / ROADMAP.md / PROJECT_MAP.md |
| Cross-feature acceptance | ACCEPTANCE_CHECKLIST.md |
| PWA release lifecycle | PWA_RUNTIME_RELEASE.md |
| RetailOS Data architecture and lifecycle | [docs/retailos-data/README.md](../retailos-data/README.md) — SYSTEM, LIFECYCLE, DATA_MAP, OPERATIONS; Seasonal Tết-specific notes: INPUT_VALIDATION, READINESS |
| Employee Auth, session security and account lifecycle | [docs/retailos-auth/README.md](../retailos-auth/README.md) — canonical AUTH domain tree |
| Hamper Kit business/data domain | [docs/seasonal/hamper/README.md](../seasonal/hamper/README.md) — business model, PCR-01 data architecture, roadmap and status; ED record in docs/experience-design/features/hamper-kit/ |
| Scanner contracts/history | SCANNER_ENGINE.md / SCANNER_HISTORY.md |
| Existing Overlay architecture / scroll-lock lifecycle | UI_OVERLAY_ARCHITECTURE.md |
| Unified System Journey / exit confirmation roadmap | JRN_06_SYSTEM_JOURNEY_ROADMAP.md |
| JRN-06A source audit | JRN_06A_SOURCE_AUDIT.md |
| JRN-06B unified exit confirmation implementation | JRN_06B_IMPLEMENTATION.md |
| JRN-06C direction and motion audit/implementation | JRN_06C_AUDIT_IMPLEMENTATION.md |
| Stocktake Import | STOCKTAKE_FILE_IMPORT.md |
| Performance/bundle | PERFORMANCE_BUNDLE_PWA.md |

## Data architecture knowledge

- `docs/retailos-data/README.md` is the dedicated data-system tree and reading entry point. It owns data architecture, Snapshot/Shared Cache lifecycle, dataset/consumer mapping and data operations.
- ADR-045 in `ARCHITECTURE.md` remains the owner-confirmed cross-app architecture decision; the data tree translates it into domain-specific contracts and evidence, not a competing ADR.
- PCR-01 v1.2 is the data-to-experience contract linking Data Platform and Feature output to ED presentation: silent background processing, valid committed outputs, last-known-good continuity, Working State preservation and localized content updates. ED owns Page/Tab/View/Overlay navigation, interaction feedback, element choreography and experience timelines; these start from their triggers and do not wait for data readiness. The experience and data clocks may overlap but must not be conflated. PCR-01 does not define Cloud sync correctness or Feature calculation correctness.
- The route-independent Feature Cache lifecycle is a required cross-cutting contract: app/session-scoped Feature-owned consumers, persisted processed-input identity, idempotent startup/change reconciliation, no recompute when inputs are unchanged, localized live business-state/UI updates and impact-scoped deduplicated alerts. Canonical details: [PCR-01 feature data continuity contract](PCR_01_PROGRESSIVE_CONTENT_REVEAL.md#feature-data-continuity-contract) and `docs/retailos-data/SYSTEM.md` §8.1–8.2. This lifecycle remains separate from each Feature's own processing implementation; no app-wide scheduler is currently justified. ED remains the full experience-design discipline.
- Current data lifecycle gaps and SL-01..SL-07 acceptance are recorded in `docs/retailos-data/LIFECYCLE.md`.

## Historical technical workstream snapshot — 2026-12-03

- **DS-00 — merged:** source audit completed at `13e810f`; PR #264 merged as `110632ce1f7e0bef6a01d4ad4a5339726542a514`.
- **DS-01 — merged:** PR #265 merged at `2a77ae9`; exact-head CI #2455 passed. The owner accepts the Typography Specimen without manual inspection. Manual offline and physical-device QA remain distinct, unclaimed evidence. See [DS_01_TYPOGRAPHY_BRAND.md](./DS_01_TYPOGRAPHY_BRAND.md).
- **DS-02 — merged:** PR #266 at `681ae80`; semantic Light/Dark/Hybrid token foundation and first Home/Shell/Login/Settings migration wave. See [DS_02_SEMANTIC_COLOR_SYSTEM.md](./DS_02_SEMANTIC_COLOR_SYSTEM.md).
- **DS-03B/03C — merged:** PR #268 completed the residual color audit and bounded semantic migration. Exact-head CI #2527 passed 27/27 browser tests; post-merge CI #2528 and Pages deployment succeeded. Dark runtime and broader physical-device/compositing acceptance remain separately gated.
- **PS-01 — audit complete:** whole-app presentation architecture and ownership audit.
- **PS-02 — documented:** page archetypes, geometry, responsive bands and density grammar.
- **PS-03 — merged:** surface hierarchy, depth/elevation, translucency/compositing, overlays, decorative effects and performance guardrails. PR #271 merged the integrated PS-01/02/03 documentation into `main` at `15310f8`.
- **PS-04 — documented:** source-grounded navigation taxonomy, Desktop rail, Mobile dock/Feature shortcuts, Module Library, quick actions, persistent-action ownership, Journey handoff and acceptance matrix. Documentation-only; no runtime migration.
- **PS-05 — documented:** source-grounded typography/icon composition audit, existing DS-01 role foundations, shared Icon/MotionIcon boundaries, semantic icon roles and responsive/accessibility acceptance. Documentation-only; no source migration.

**Historical repository baseline (2026-12-03):** `main` at `15310f876529ec1462b811e2acf5c89f4e5a5929` (PR #271 merge). Use the current repository state above for live branch/CI/deployment claims.
- **SH-01 and camera capability enforcement — merged:** SH-01 PR #193 merged at `58d478cf6e8d6e5277c7ca2b60b274731670dfd0`; follow-up PR #195 closed the Stocktake Mobile-only camera policy gap at `a64a49fe516b03cc7c8641a6e23c54a3391a6887`. Exact-head CI #1948 and #1968 passed on their respective PR heads. Physical-device acceptance remains PW-01; CSS ownership migration remains CSS-01. See [SH-01_SHELL_PRESENTATION_OWNERSHIP.md](./SH-01_SHELL_PRESENTATION_OWNERSHIP.md) and [PLATFORM_CAPABILITY_MATRIX.md](./PLATFORM_CAPABILITY_MATRIX.md).
- **UI-04 feature presentation migration — complete:** UI-04A–F are merged. UI-04F closure is PR #191; exact-head CI #1909 passed with 9 browser tests. See [UI_UX_PHASE_04_FEATURE_PRESENTATION.md](./UI_UX_PHASE_04_FEATURE_PRESENTATION.md).
- **AUDIT-03 CSS & Design Foundation — static audit complete:** PR #185 is merged; AUDIT-03A production CSS delivery baseline remains proposed. No source cleanup is implied.
- **PW-01 physical PWA acceptance — deferred by owner:** no reproducible device defect observed; physical acceptance is not claimed complete and may be reopened on a reproducible issue or explicit release requirement.
- **CSS-01 CSS ownership migration — bounded/closed with retained debt:** consult `CSS_01_CSS_OWNERSHIP_MIGRATION.md` and `AUDIT_03E_CSS_OWNERSHIP_CLOSURE.md`; no broad deletion is implied.
- **JRN-01–JRN-03D core ownership/lifecycle — complete; JRN-05B contract and JRN-05C runtime lifecycle — complete:** JRN-05C merged via PR #232 at `a7d59a00d7560f0cec40055e4e670c0283561430`; exact-head CI #2267 passed, Playwright 24/24. Physical-device acceptance remains unverified. See `JRN_05C_RUNTIME_LIFECYCLE_IMPLEMENTATION.md`.
- **JRN-06A–06D — complete:** JRN-06D integration regression merged via PR #256 at `7e4e0d11fc3abdb5995fdde050eb407e95031197`; exact-head CI #2359 passed, followed by main CI #2360 and Pages deployment #248. **Next: JRN-06E — System Contract & Documentation.** Physical-device acceptance remains separate. See `JRN_06_SYSTEM_JOURNEY_ROADMAP.md` and `JRN_06D_INTEGRATION_REGRESSION.md`. Pages own data/business logic; System owns navigation, exit confirmation and transition motion.

## Whole-application workstream governance

- Product, architecture, Harness Engineering, application source, tests, deployment and documentation are one connected RetailOS system. No feature-specific status file may redefine the global roadmap or current AI workstream.
- Use `IMPLEMENTATION_STATUS.md` for the app-wide verified snapshot, `ROADMAP.md` for cross-app sequencing, and `AI_HANDOFF.md` as the register for multiple concurrent workstreams. Each domain tree owns its detailed status and continuation.
- Domain contracts (AUTH, Data Platform, Scanner, Stocktake, Stocktake Import, PWA, Journey, overlays, platform capabilities and others) own detailed behavior, implementation state and acceptance criteria only within their domain.
- Reconcile cross-domain dependencies before changing shared contracts. Keep historical phase records immutable as evidence; update current status owners rather than rewriting history. Multiple tracks may proceed concurrently when branch ownership, contracts, dependencies and integration order are explicit.

## Experience governance
There is no active global visual-style specification. Previous M0 art-direction requirements are superseded by owner direction recorded in DECISIONS.md and the current Product Skill. The former UI_UX_M0_GOVERNING_SPEC.md is retained as a historical record with a supersession notice; it is not an active constraint or acceptance authority.

For a new experience:
- Discover the user, task, environment, constraints and desired outcome.
- Follow the triggerable workflow in [docs/experience-design/README.md](../experience-design/README.md); explore materially different directions only when the problem warrants a real product-level choice.
- Prototype the proposed experience in the actual source/runtime when implementation feasibility or interaction matters.
- Validate technical constraints and obtain explicit owner approval before substantial creative implementation.
- Verify the result in browser/device contexts appropriate to the feature.

Existing source audits and blueprints remain evidence about the implementation at their recorded baseline, not prescribed target designs. Do not treat an audit's suggested layout, token, component or phase as an owner-approved creative decision.

## Historical Presentation System continuation snapshot — 2026-12-06

- PS-06A1–A5: whole-app source-grounded background/surface, Shell/navigation/overlay, Page/workflow/readiness and platform audit.
- PS-06B: creative direction exploration; three directions compared and Contextual Retail Workspace recommended as a proposal, not an owner-approved art direction.
- PS-06C: five source-grounded Page/workflow blueprint groups complete (Home/Library, Stocktake, Stocktake Import, Login/Identity, Settings/Update/overlays), including Desktop/Mobile composition, state matrices, DS role mapping, ownership and PS-07 evidence requirements.
- PS-06D: cross-page coherence contract and migration map complete; defines shared-vs-feature ownership, replacement/extension/retirement proof, seven dependency-aware migration waves and rollback/regression gates.
- PS-06E: owner decisions recorded in §E0.8. E-01–E-04 approved; PS-07 prototype/evaluation authorized; PS-08 production migration not authorized; DS-03 remains evidence-gated. Reference image informs composition/material/motion only; DS-01/DS-02 remain unchanged. Next: PS-07 baseline, prototype and comparative evaluation. Canonical record: PS_06_PAGE_WORKFLOW_PRESENTATION.md.
- PS-06 is documentation/concept work only. PS-07 owns runtime prototype/evaluation; PS-08 owns approved controlled source migration.

## Historical/source evidence
Historical audits, retired proposals, phase records and session logs preserve evidence only. Open them when a task needs the specific trace; do not treat them as current instructions. See DEPRECATION_REGISTER.md for retired documents and UI_UX_DOCUMENT_CONSOLIDATION.md for earlier consolidation history.

## Context rules
- Verify live branch, commit, PR, CI and deployment before volatile claims or edits.
- Read owning domain contracts before protected changes.
- Check DECISIONS, ARCHITECTURE, DEPRECATION and TECHNOLOGY_RADAR before material changes.
- Load only the context needed for the current task; do not bulk-load the archive.
- Keep one repository-wide status snapshot and one coordination handoff, while allowing multiple domain-owned status files and concurrent workstream handoffs.

## Progressive Content Reveal standard

- **PCR-01 — Baseline Standard:** `PCR_01_PROGRESSIVE_CONTENT_REVEAL.md` governs data validity/readiness at the UI boundary, non-blocking continuity, last-known-good content, Feature output commits and localized updates. ED's independent navigation/interaction timelines are defined in `docs/experience-design/EXPERIENCE-ENGINE.md`. PCR-01 does not prescribe a motion engine or require Page transitions to wait for data.
- Apply PCR-01 alongside the relevant DS, PS and feature/domain contracts whenever changing dynamic content presentation.

## Historical presentation continuation snapshot — 2026-12-06

- PS-06E owner decisions are resolved in `PS_06_PAGE_WORKFLOW_PRESENTATION.md` §E0.8: Contextual Retail Workspace; Desktop rail + Mobile dock; PS-07 prototype/evaluation authorized; PS-08 migration not authorized.
- PS-07 current report: `PS_07_RUNTIME_PROTOTYPE_EVALUATION.md`.
- Interactive prototype: `docs/prototypes/ps-07/index.html`; guide: `docs/prototypes/ps-07/README.md`.
- Verification: `scripts/test-ps-07-prototype.mjs`, `playwright.ps07.config.ts`, `tests/ps-07/prototype.spec.ts`; CI workflow: `.github/workflows/ci.yml`.
- Static audit/feature tracing, production rendered baseline capture and automated prototype Chromium verification are complete. Comparative visual review recommends Contextual as primary; physical-device/native keyboard, representative-user task, accessibility, full Import workflow, Journey/overlay motion and performance acceptance remain pending. Owner review and PS-08 migration approval are separate gates.

## Historical PS-08 implementation snapshot — 2026-12-06

- PS-08A Navigation Presentation and PS-08B Shell Layout & Scroll Contract are implemented on `feat/ps-08-home-experience`, Draft PR #291.
- Exact-head RetailOS CI #2852 / run `47639263158` passed on HEAD `d4ba776652be4a1d1b870a7ed5c8d5e4fbd451b7`. Runtime artifact `15982962473`; bundle artifact `15983022161`.
- See `PS_08_HOME_SOURCE_AUDIT.md` §8 for source scope, Shell reservation values, browser evidence, bundle delta and outstanding physical-device limits.
- Next: PS-08C Home composition. PR remains Draft/Open; no merge or Production deployment.


## ED-RECON — Hamper Detail / Basket lifecycle

- The original pre-fix reconnaissance is preserved as historical evidence in [ED-RECON audit](../ED/ED-RECON-HAMPER-LIFECYCLE-AUDIT.md).
- The implemented lifecycle, semantic motion contract, source map, exact-head CI evidence and remaining acceptance gates are recorded in [ED-RECON-01 — Detail / Basket Lifecycle](../seasonal/hamper/ED-RECON-01-DETAIL-BASKET-LIFECYCLE.md).
- PR #403's audit document and PR #404's runtime/test changes are consolidated into PR #404. This record refines, but does not replace, Hamper business, VS-01B-02, PCR-01 or feature ED authorities.
