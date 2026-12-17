# RetailOS Roadmap — whole-application view (reconciled 2026-12-17)

This is the cross-app sequencing authority. Domain documents own detailed implementation contracts and acceptance criteria; they do not independently define the entire RetailOS roadmap.

## Product and engineering principles

- RetailOS is developed as one connected supermarket operations PWA, with shared foundations and independently owned business capabilities.
- Application development and Harness Engineering proceed in parallel. Harness improves engineering quality and continuity; it must not become a long-running prerequisite that blocks useful product delivery.
- Preserve Foundation Model intelligence, research, critique, creativity and proactive alternative exploration. Harness provides context, tools, governance, execution evidence and repeatable methods—not an intellectual boundary.
- Preserve verified data, identity, persistence, lifecycle, compatibility, accessibility, offline and deployment invariants. Challenge conventions where evidence supports a better approach.
- **Owner-confirmed data architecture (ADR-045):** frontend-first execution, feature-owned local persistence/IndexedDB, Offline continuity and versioned Snapshot distribution are the default where operationally appropriate. Classify each dataset/workflow as local-only, Snapshot-distributed, eventual-sync, server-authoritative or realtime only when justified. Backend remains a narrow trusted control plane; Realtime should carry small change/version signals rather than full datasets. Avoid broad polling/subscriptions. Keep data refresh separate from application release. Evaluate current Free-tier quotas, egress, storage, invocation limits, pause behavior, reliability and total operating cost before expanding infrastructure. Remote writes require idempotency, bounded retry/backoff, conflict and recovery rules. ADR-045 is the design basis; detailed per-dataset/provider decisions remain evidence-gated.
- Desktop, Tablet and Mobile are distinct product contexts. Share business semantics and contracts where appropriate; do not force identical feature parity or presentation.
- DS-00 through DS-03 establish the current foundation, but DS work is paused at DS-03 until page/workflow exploration identifies concrete needs. Existing DS decisions are reusable starting points, not a creative ceiling; any replacement or extension must be reconciled with the old system.
- Merge, deployment and departmental Production promotion remain separate approval gates.

## Current verified baseline

- `main`: `d5851db6043f1f8f7528fda0532413ecf3bbf945` (PR #375 merge, 2026-12-17).
- Post-merge RetailOS CI run `49989116714` passed on that exact commit. PR #375 changed only the static Seasonal Tết Hamper Kit entry Spotlight and its two-column layout; it did not implement Hamper workflows.
- The current Hamper state is clean-slate: legacy feature source/schema was retired by PR #371 and DEV reset migration `20261217052549`; no replacement Hamper runtime/schema is present. See `docs/seasonal/hamper/` for the rebuild architecture and roadmap.
- Latest merged Design System implementation: PR #268 / DS-03B residual color audit + DS-03C semantic migration. PR-head CI #2527 / run `46916168045` passed (27/27 Playwright tests); post-merge CI #2528 / run `46921210873` and Pages deployment run `46921210853` succeeded. DS-01/02 remain merged.
- DS-01's in-app Typography Specimen is accepted by owner without manual inspection. This is not a claim of physical-device visual QA or manual cold/warm offline verification.
- PR #258 remains closed unmerged and superseded by PR #263. Do not revive the stale branch.
- See `IMPLEMENTATION_STATUS.md` for app-wide verified state and `AI_HANDOFF.md` for the current continuation point.

## Whole-app workstreams

| Workstream | Current state | Next useful action |
|---|---|---|
| Product capability development | Active; should resume without waiting for Harness completion | Prioritize the next business workflow/defect with the owner; use bounded source-first branches |
| Hamper Kit rebuild | HMP-RD-04 architecture shape documented with slice-specific blockers; runtime remains clean-slate | Deliver VS-00 and safe non-monetary Display discovery after View Specifications; close price, Customer PII and trusted authorization dependencies before affected commits/schema; see docs/seasonal/hamper/ROADMAP.md |
| Application foundation / PWA | Existing React + TypeScript + Vite PWA, IndexedDB, Service Worker and Pages deployment | Preserve startup/offline/update/release contracts; validate relevant lifecycle changes |
| Auth and Production authorization | DEV employee identity, provisioned accounts, Auth Worker JWT/live-session verification and operational-data session checks are implemented. Module-level permission matrix and Production rollout remain separate open scopes. | Complete AUTH-FINDING-001/002 decisions and real DEV first-login acceptance; design module authorization and Production migration/release only when the owner authorizes them. |
| Shell / platform presentation | SH-01 and UI-04 work merged; PS-04 maps navigation, dock, Library and persistent-action ownership | Review PS-04 contract and validate candidate risks before source changes |
| Design System | DS-00 through DS-03B/03C merged. PR #268 completed residual color audit and bounded semantic color migration; exact-head CI #2527, post-merge CI #2528 and Pages deployment passed. | Continue remaining color-system work and keep Dark runtime gated; route cross-feature surface/depth/effect grammar through PS-03 and compositing QA through Presentation System. |
| Journey / navigation | JRN-06A–06D merged; Pages own business/data, System owns navigation/exit/motion | JRN-06E system contract/documentation and targeted runtime QA |
| Scanner / camera | SC-00–SC-05 stabilization closed; camera capability policy documented | Reopen only on reproducible defect, measured bottleneck or new requirement |
| Stocktake core | Existing feature/persistence boundaries remain protected | Preserve independent storage and workflow semantics |
| Stocktake Import / Xuất file | PR #259–#261 merged; workbook compatibility and recoverable row editing added | Real workbook, IndexedDB history, TXT/ZIP parity and device acceptance |
| Data / snapshot / sync | DP-01..DP-05 foundations and hardening merged in PR #336. DP-06 two-date local/R2 snapshot retention is in PR #337; CI and merged-MAIN DEV runtime acceptance pending. | Verify Transfer Journal pruning, latest/previous release preservation, R2 prefix-only cleanup and no regression to WebSocket/publisher/Shared Cache. Feature-specific processing remains Feature-owned |
| Overlay / accessibility | Existing local overlay and scroll-lock patterns; global focus/stack behavior not unified | Targeted keyboard, focus, screen-reader and overlay lifecycle audit |
| Performance / device | CI/build evidence available; physical-device and low-end evidence separate | Measure on relevant hardware for affected workflows |
| Harness Engineering | HARNESS-A audit complete; policy/docs baseline, not an operational agent runtime | HA-00 target architecture and host boundary, while app work continues |
| Knowledge / documentation | PS-05 and PS-06 continuation now reconciled on the active PS branch; main still awaits PS-05/06 integration | Keep status, handoff, roadmap and index synchronized with the PR target/main baseline |


### PS-07 — Runtime prototype and comparative evaluation (PR #275)

**P07-A–D:** source audit, rendered Chromium baseline, feature-owner trace and isolated prototype are complete for documented scopes. **P07-E:** CI-backed comparative engineering evaluation is recorded in `PS_07_RUNTIME_PROTOTYPE_EVALUATION.md` §12; Contextual is the recommended primary direction, with Quiet and Command treatments borrowed selectively. Current PR-head evidence (CI #2586, HEAD `6d3ad51329faf0403910fa04881974bfa2b3575f`) passed production browser 27/27, prototype contract 17/17 and isolated prototype browser 6/6; bundle footprint is effectively unchanged.

**Still open:** Import rollback/recovery/export gating; keyboard/focus/contrast/screen-reader validation; physical iPhone/Android; representative-user task observation; runtime performance profiling. P07-F owner review is pending. PR #275 remains Draft/Open; PS-08 production migration is not authorized.

### Data Platform — DP-01 to DP-06

- Architecture/documentation review merged via PR #323 at `87eee68e48ef7e1e1183553b671d1163aeadb695`. Canonical data knowledge tree is `docs/retailos-data/`; do not create parallel SL documents under `docs/ai-context/`.
- Source audit and current PR branch evidence are recorded in `docs/retailos-data/AUDIT_2026-12-09.md`.
- MAIN implements DP-01 through authenticated WebSocket, latest-on-connect, broadcast and reconnect recovery. PR #324's HTTP `/v1/latest` replacement has been reverted.
- DP-02..DP-05 source foundations are present. PR #336 hardens transaction rollback/read-back, cross-tab stale-candidate rejection, timeout/retry, Shared Cache event isolation and behavioral tests. Exact-head CI and DEV runtime acceptance remain separate gates.
- DP-06 diagnostics/performance remains a separate workstream; do not add employee-facing pipeline UI or Feature dependency orchestration to DP.
- Feature dependency registry, central scheduler, universal recalculation and generic Feature Cache coordinator are explicitly out of Data Platform scope. Each Feature owns its own processing and cross-Feature integration.
- PR #322 is not the accepted implementation baseline because it suppresses Cloud discovery when local cache is complete.

## Hamper Kit — clean-slate rebuild (2026-12-17)

- PR #371 retired the previous Hamper implementation and reset its DEV feature schema; do not resume the old Draft Library or legacy VS-01/VS-02 implementation sequence.
- PR #375 restored only a static Hamper Kit entry Spotlight; it is not an implemented workflow.
- The owner-confirmed new capability model has three peer entry points: Hamper Kit có sẵn, Hamper trưng bày and Hamper khách đặt. The picked-list section below them contains committed Display and Customer Hampers only.
- All three capabilities consume the Seasonal normalized product projection and own separate feature caches. The picked-list replica is separate and contains only authoritative committed records.
- No user-managed Draft business entity: pre-confirmation work is transient local Working State; successful authoritative commit creates the shared Hamper.
- Canonical detailed authority: docs/seasonal/hamper/README.md; ED record: docs/experience-design/features/hamper-kit/FEATURE-EXPERIENCE.md; PCR-01 architecture: docs/seasonal/hamper/PCR01_DATA_ARCHITECTURE.md; delivery sequence: docs/seasonal/hamper/ROADMAP.md.
- Current architecture docs are not runtime/schema authorization. Close HMP-RD-04 before implementation; ready-made kit integration remains dependent on an upstream source contract.

## Immediate sequence

### R-01 — Repository and Knowledge reconciliation

**Status:** Completed in documentation-only PR #263; merged as `13e810f9908a7ebb05514e27869d3cf8e8d4dd07`.
- Reconciled current baseline, merged PRs and the app-wide status/handoff/roadmap/documentation router.
- Preserved domain status ownership and historical evidence boundaries.
- The merge is complete; later status changes must use the current live main baseline.

### PS — Presentation System
- PS-01: source-grounded whole-app presentation/ownership audit.
- PS-02: page archetypes, width/container roles, spacing, density, radius and responsive geometry.
- PS-03: surface hierarchy, elevation, alpha compositing, gradients, overlays, inverse/optical surfaces and performance guardrails.
- PS-01/02/03 merged in PR #271 at `15310f8`; post-merge CI #2532 and Pages deployment succeeded.
- PS-04 Navigation, Dock & Persistent Actions is documented as a source-grounded behavior/presentation contract; no source migration or final visual direction is approved.
- PR #273 records PS-05 Typography & Icon Composition and is merged into `docs/ps-04-navigation-dock` at `cc76c16`; it is not yet integrated into `main`.
- PS-06 Page & Workflow Presentation is active on `docs/ps-06-page-workflow-presentation`, based on the PS-05 merge commit. PS-06A1–A5 audit, PS-06B creative exploration, PS-06C representative Page blueprints and PS-06D cross-page coherence/migration map are complete on PR #274 branch. Contextual Retail Workspace remains a task-specific proposal pending owner selection. Next: PS-06E owner decision package.
- DS is intentionally paused at DS-03 while PS establishes page-level design direction. PS may propose additions, replacements or retirements across tokens, effects, components, iconography, imagery, layout and motion, with explicit replacement/extension tracking.
- PS-06 remains discovery/design documentation. The current audit/concepts do not claim computed-style, runtime prototype, Desktop/Android/Tablet or physical-device acceptance; PS-06B is not an owner-approved art direction. PS-07 owns prototype/runtime evaluation; PS-08 owns approved controlled migration.

### R-02 — Resume application development
- Select the next owner-prioritized capability or reproducible defect.
- Audit the relevant source path, shared consumers and domain contracts.
- Implement a bounded vertical slice with regression coverage.
- Preserve existing formats, behavior and data compatibility; no broad refactor without demonstrated need.
- Verify exact branch/commit, CI, browser evidence and device gates.

### R-03 — Harness Engineering HA-00
- Research current agent/harness architectures and evaluate them against RetailOS needs.
- Define the boundary between Foundation Model, repository Control Plane/Knowledge/Skills, external host runtime, MCP/Plugins/tools, verification and external permission enforcement.
- Compare lightweight and advanced options; avoid premature framework/vector database adoption.
- Define a staged, host-agnostic target architecture and validation strategy.
- Do not block app development on HA-00.

### R-04 — Cross-app architecture priorities
- Production authorization and identity boundary.
- Local-first data architecture and per-dataset sync policy.
- IndexedDB transaction/race safety and data recovery.
- XLSX resource limits and low-end device behavior.
- Journey safe-exit liveness and recovery.
- Overlay/focus/accessibility consistency.
- Physical iOS/Android and low/mid-tier PWA acceptance.

These are prioritized concerns, not approved implementation mandates. Revalidate impact and scope before starting each.

### R-05 — Design System DS-00 onward
- DS-00 source audit is complete and recorded in `DS_00_DESIGN_SYSTEM_SOURCE_AUDIT.md`.
- DS-01: merged in PR #265 at `2a77ae9`; exact-head CI #2455 passed. Be Vietnam Pro WOFF2 assets, OFL attribution, role tokens and the development-only Typography Specimen are integrated. Owner accepts the specimen without manual inspection; manual offline and physical-device QA remain separate evidence, not a blocker for the implementation closeout.
- DS-02: merged in PR #266 at `681ae80`. Selected direction: Warm Neutral / Deep Ink / Retail Red / Cool Accents, with Light, Dark and Hybrid surface/content pairings. Canonical tokens and pair-aware contracts are implemented. Home, Shell Desktop/Mobile Module Library, Login/auth identity, Settings Hub/shared modal and PWA Update Center consume shared semantic roles. Exact-merge CI #2500 passed (27/27 browser tests); Pages deployment #256 passed. This is implementation foundation/first migration-wave acceptance, not full color-system closeout. Dark runtime remains forced to Light; Scanner Preferences/camera overlays, other feature migrations, chart/data roles, visual/compositing and physical-device QA remain open.
- DS-03 is the color-system completion workstream: DS-03A documentation reconciliation; DS-03B residual CSS/SCSS and TSX color inventory; DS-03C bounded feature migrations and chart/data semantics; DS-03D Dark runtime architecture and explicit activation gate; DS-03E browser visual/compositing and responsive/device QA; DS-03F acceptance/closeout. Keep shared presentation grammar and surface/background hierarchy as separate scopes, not hidden inside DS-02.
- DS-05: validate Home Library card density at 360/375/390px and wider widths on Android Chrome and iOS Safari/PWA; the current `max-width: 380px` one-column rule is a source-confirmed candidate cause, not physical-device proof.
- DS-06: migrate shared semantics feature-by-feature; DS-07: implement Seasonal as a separate Home workspace after its entry/composition contract is ready.

## Governance and phase status

- Completed work remains completed at its recorded baseline; do not rewrite historical records as if tested on current main.
- Deferred work is not failed work. Reopen only with a new requirement, evidence or owner direction.
- Proposal is not approval. Architecture/provider choices, schema migrations, dependency additions, merge and deployment require the appropriate review/approval.
- A green CI run proves only the checks that actually ran. It does not prove physical devices, real workbook acceptance, data correctness outside tested fixtures or Production promotion.
- Keep one current app-wide status and one current handoff. Update domain contracts only when their actual behavior or acceptance evidence changes.

## Canonical references

- Current state and continuation: `IMPLEMENTATION_STATUS.md`, `AI_HANDOFF.md`.
- Product and durable context: `PROJECT_CONTEXT.md`, `RETAILOS_PRODUCT_SKILL.md`.
- Architecture and decisions: `ARCHITECTURE.md`, `DECISIONS.md`, `COMPONENT_AND_PATTERN_GOVERNANCE.md`.
- Platform capability: `PLATFORM_CAPABILITY_MATRIX.md`.
- Knowledge governance: `DOCUMENTATION_AUTHORITY.md`, `KNOWLEDGE_PRESERVATION_MAP.md`, `IDEA_REGISTER.md`.
- AI/Harness: `AI_CAPABILITY_SYSTEM.md`, `AI_CAPABILITY_EVALUATION.md`, repository Skills and entry instructions.
- Domain contracts: see `INDEX.md` and `DOCUMENTATION_CATALOG.md`.

- PS-06 owner clarification: the DS palette and Be Vietnam Pro are shared foundations, not open creative variables. Explore page-level composition freely within those foundations. Current iPhone screenshots are the RetailOS baseline; the amber reference informs composition/motion only. A new PS-06A subsection records observed background/surface stacking, nested card/elevation patterns, Home/overlay/navigation and keyboard-state issues. Desktop and Android evidence remains outstanding.


### PS-06C — Representative Page Blueprints (complete, 2026-12-03)
- Five source-grounded blueprint groups are documented in `PS_06_PAGE_WORKFLOW_PRESENTATION.md` §C0–C10: Home/Library, Stocktake, Stocktake Import, Login/Identity, Settings/Update/overlays.
- Desktop and Mobile compositions, state coverage, ownership boundaries, DS semantic roles, protected business/platform invariants and PS-07 acceptance evidence are recorded. Tablet remains review-required.
- Documentation/design only; no runtime migration, prototype, CI or device acceptance is claimed. Owner selection of the proposed Contextual Retail Workspace direction remains pending.
- Next: PS-06E owner decision package → PS-07 runtime prototype/evaluation → PS-08 approved controlled migration.


### PS-06D — Cross-page Coherence & Migration Map (complete, 2026-12-03)
- Canonical record: `PS_06_PAGE_WORKFLOW_PRESENTATION.md` §D0–D8.
- Cross-page coherence rules now distinguish shared product semantics from Page-specific composition and density. Shared foundation, Shell/platform and feature ownership are mapped against existing governance.
- A 15-item replacement/extension/retirement ledger identifies current owners, target responsibilities and proof required before removal. CSS-01/AUDIT-03E retained-selector and cascade restrictions remain intact.
- Seven dependency-aware PS-08 migration waves define prerequisites, acceptance and independent rollback. Stocktake and Import remain separate; scanner remains Mobile-only; manual lookup remains shared; Tablet remains review-required; PWA update safety is protected.
- Documentation/planning only. No runtime migration, prototype, CI or device acceptance is claimed. Contextual Retail Workspace remains a proposal pending owner decision.
- Next: PS-06E owner decision package → PS-07 runtime prototype/evaluation → explicit acceptance → PS-08 controlled source migration.


### PS-06E — Owner Decision Package (complete as proposal, 2026-12-03)
- Canonical record: `PS_06_PAGE_WORKFLOW_PRESENTATION.md` §E0 on PR #274.
- Converts D7 open items into six explicit owner decisions: working art direction, Login/authenticated canvas, Desktop/Mobile navigation, prototype target set, prototype-vs-migration authorization and evidence-gated DS-03 follow-up.
- Recommends Home/Library, Stocktake Import and Login as PS-07 prototype targets; Stocktake capture and Settings/Update are regression probes.
- Adds measurable evaluation and matched-baseline evidence requirements for task completion, efficiency, responsive fit, accessibility, data safety, coherence and performance.
- **Owner decisions remain pending.** No final art direction, PS-07 authorization, prototype, source migration, CI or device acceptance is claimed.
- Next: owner records E-01–E-06 → PS-07 authorized prototype/evaluation → explicit acceptance → specifically scoped PS-08 migration.


### PS-06E owner decisions (2026-12-03)
- Owner approved Contextual Retail Workspace as the working direction, with a more expressive Login scene and quieter authenticated operational canvas.
- Desktop persistent rail and Mobile bottom dock are the target navigation compositions; destination/Journey contracts remain unchanged. Tablet remains exploratory/review-required.
- PS-07 prototype/evaluation is authorized for Home/Library, Stocktake Import and Login/Identity, with Stocktake capture and Settings/Update as regression probes.
- PS-08 production migration is not authorized. It requires a later explicit, bounded approval. DS-03 remains paused unless evidence proves a semantic gap.
- The uploaded reference informs composition/material/motion only; DS-01/DS-02 remain unchanged.
- Next: PS-07 matched baseline → prototype → comparative evaluation → propose bounded PS-08 slices.


## PS-07 — Runtime Prototype & Evaluation (current continuation, 2026-12-03)

- PS-06E owner decisions are resolved: Contextual Retail Workspace is the working direction; PS-07 prototype/evaluation is authorized; PS-08 production source migration remains unauthorized; DS-03 remains paused absent measured semantic gaps.
- PR #275 `design/ps-07-source-audit` is being reconciled onto the latest main baseline after PS-06 merged. Canonical report: `PS_07_RUNTIME_PROTOTYPE_EVALUATION.md`.
- PS-07A static source audit and PS-07C static feature/overlay tracing are complete. PS-07D isolated prototype is authored with four comparable variants and Home/Library, Import, Login/Identity and Settings/Update probes.
- P07-B production rendered baseline is captured in CI #2573 artifact `15687716100`; P07-D prototype/evidence suite passed 6/6 in CI #2581 and source contracts passed 17/17. Artifact `15690320119` captures four composition variants at matched Desktop/Mobile viewports, Contextual Library/Import (100-row fixture)/Login and computed-style/layout evidence. P07-E visual comparison recommends Contextual as primary, borrowing Quiet restraint for data workspaces and Command density for frequent desktop operations. Physical-device/native keyboard, representative-user tasks, accessibility, full Import recovery/export behavior, Journey/overlay motion and performance remain open; P07-F owner review pending. PS-08 migration is not authorized.
- Next: inspect workflow after the reconciled branch is pushed, fix any test failures, then obtain matched Desktop/iPhone/Android evidence and complete P07-E/F. No PS-08 migration or merge is implied.


## PS-07 — owner-authorized source implementation (2026-12-03)

The owner has directed review against the real RetailOS application source, not a separately deployed prototype. Direct source implementation is authorized on PR #275 and supersedes the earlier prototype-only/PS-08-not-authorized boundary for this PR. Merge, Pages deployment and Production promotion remain unapproved.

First source slice: simplify authenticated canvas ownership, remove redundant animated shell decoration, refine the Mobile Dock surface/feedback and add runtime assertions. Next slices: Home, Library, Import/Stocktake, Login, Settings/Update, icon/component consistency, imagery and motion/performance validation. All changes must preserve existing business and lifecycle contracts and be delivered incrementally with exact-head CI evidence.


Latest source slice on PR #275: commit `7ea603986fbdcbef3b16b7028e0dc2930e2f2ad2` implements authenticated canvas simplification, Home composition refinement and Mobile Dock visual polish. Next slices remain Library/feature workspace, Import/Stocktake, Login and Settings/Update. Generated cinematic retail image is not yet committed; no binary asset integration has been completed.


## Data lifecycle — owner-confirmed direction (2026-12-09)

- Snapshot release discovery: preserve MAIN's authenticated app-level WebSocket while the employee session is active. Durable Object sends latest release on connect and broadcasts new releases; bounded reconnect recovers missed signals. No periodic polling or unconditional HTTP latest check on foreground. If app is closed, reconcile on next authenticated startup; push is optional future work.
- Preserve the authenticated MAIN WebSocket/latest-on-connect/reconnect path. The DP-02..DP-05 hardening work is tracked in PR #336; exact-head CI and DEV runtime acceptance remain separate gates. Do not infer deployment.
- Next data work: SL-02 durable per-dataset transfer journal/resume, then SL-03 post-commit/read-back device acknowledgement while preserving last-known-good Shared Cache.
- Shared Cache is the common source-data layer and emits change events. Every Feature owns its inputs, business calculations, Feature Cache outputs and Working State. Platform contracts/events are sufficient; no central universal scheduler or business recalculation engine is required.
- Keep Snapshot lifecycle independent from Application Release Lifecycle. All background data refresh and feature computation follow PCR-01 v1.2 silent-processing rules.

## Data Platform scope correction — 2026-12-09

The data workstream is implemented as **DP-01..DP-06**, defined canonically in [docs/retailos-data/LIFECYCLE.md](../retailos-data/LIFECYCLE.md). The former SL-01..SL-07 framing mixed platform delivery with future Feature-owned processing and is superseded for implementation planning. Data Platform covers latest-release discovery, transfer/resume, validation/Shared Cache commit, dataset access, change events, recovery and diagnostics. It does not include a central Feature dependency registry, business scheduler, universal recalculation engine or generic Feature Cache coordinator. Each Feature owns its dataset/field selection, business logic, derived outputs and relationships with other Features. Feature-specific implementation is planned only when that Feature is requested.
