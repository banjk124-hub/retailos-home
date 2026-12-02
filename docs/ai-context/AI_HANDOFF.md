# AI handoff — RetailOS

**Repository:** `banjk124-hub/retailos-home`  
**Verified main baseline:** `fd683358ee16b85851dfeb0f1a4015308750b0a1` (PR #268 merge, 2026-12-02)  
**Latest merged application work:** PR #261; PR #260 and #259 are also merged and update the Stocktake Import parser/workspace.  
**Latest merged Design System work:** DS-03B/03C PR #268 at `fd683358ee16b85851dfeb0f1a4015308750b0a1`; PR-head CI #2527 passed (27/27 browser tests), post-merge CI #2528 passed.  
**Latest Pages deployment:** run `46921210853` succeeded on the PR #268 merge baseline.  
**Documentation snapshot:** whole-application state reconciliation based on the verified main baseline. The active branch/PR is intentionally not embedded here because it changes as work is consolidated; verify live GitHub state before continuing.  
**Scope:** documentation/state reconciliation only. No application source, dependencies, tests, deployment configuration or runtime behavior are changed.

## Current owner direction

- RetailOS is an evolving whole-store operational PWA. Plan and document the app as one connected product and architecture, not as a collection of isolated feature roadmaps.
- Application development must continue alongside Harness Engineering. Harness is an enabling engineering system, not a gate that suspends product development until every Harness phase is complete.
- Preserve Foundation Model intelligence, broad research, critical reasoning, creativity and proactive exploration. Harness/Skills provide context, tools, repeatable methods, verification and governance; they must not constrain model intelligence to rigid checklists.
- Distinguish Constraint, Convention and Preference. Protect verified invariants and explicit owner decisions; challenge conventions with evidence; explore preferences in context.
- Skills are reusable capabilities/methods shaped by RetailOS's overall business needs, not one Skill per file or module. Knowledge is derived from source, contracts, decisions and evidence.
- The architecture remains cost-conscious and local-first by default where operationally appropriate. Do not force every workflow or dataset into a database/cloud sync model. Decide local-only, eventual-sync or realtime per business requirement.
- The development environment and separate departmental Production environment remain distinct. Merge, deploy and Production promotion are separate approval gates.

## Verified repository state

- Current `main`: `fd683358ee16b85851dfeb0f1a4015308750b0a1` (PR #268 merge).
- PR #268 merged DS-03B/03C. PR-head CI #2527 / run `46916168045` passed (27/27 Playwright tests); post-merge CI #2528 / run `46921210873` and Pages deployment run `46921210853` succeeded.
- DS-01 Typography Specimen is accepted by owner without manual inspection. Manual offline cold/warm and physical-device visual acceptance are not claimed complete.
- PR #258 is closed unmerged; it predates PRs #259–#261 and was superseded by PR #263. Do not revive the stale branch.
- GitHub branch metadata reports `main` unprotected; ruleset enforcement is not independently verified.
- Pages deploy success is not proof of departmental Production promotion or physical-device acceptance.
- The latest application changes are scoped to Stocktake Import. They do not establish a new whole-app architecture or change Stocktake core, Scanner, auth, remote sync or PWA runtime contracts.

## Workstream status and continuation

| Workstream | State | Continuation |
|---|---|---|
| Design System | DS-00, DS-01 and DS-02 merged. PR #266 delivered the semantic Light/Dark/Hybrid token foundation and first Home/Shell/Login/Settings migration wave. | DS-03A documentation reconciliation; then residual color inventory, feature migration, chart/data roles, visual/compositing QA and device validation. Dark runtime remains gated. |
| Application development | Active product work should resume; no global freeze is intended | Select the next owner-prioritized app capability/defect and implement in a bounded branch |
| Documentation integrity | Repository/knowledge reconciliation merged in PR #263 | Keep current status, handoff and roadmap aligned with live main |
| SRC-A | Read-only source/architecture reconciliation completed on its recorded baseline; findings remain open proposals/risks | Revalidate only findings affected by later source changes; do not silently convert recommendations into accepted architecture |
| HARNESS-A | Read-only audit completed; current system is a documentation/policy baseline, not an operational agent runtime | HA-00: research and design host-agnostic target architecture, boundaries and phased adoption |
| JRN-06 | JRN-06A–06D merged; current principle: Pages own business/data, System owns navigation/exit/motion | JRN-06E system contract/documentation, coordinated with whole-app docs |
| Stocktake Import | PR #259–#261 merged; new workbook quantity compatibility, excluded-row recovery and workspace editing are in main | Complete real workbook/history/TXT/ZIP/device acceptance; do not let this module own app-wide documentation |
| Local-first Data Architecture | Deferred research direction; no provider/schema/sync contract approved | Separate research workstream; decide by dataset and workflow |
| Production authorization | SRC-A risk: local frontend identity is not server authorization | Design before controlled/sensitive Production data |

## Whole-app architecture boundaries to preserve

- Auth/session and employee identity ownership.
- Shell, platform presentation and destination identity.
- Journey transaction lifecycle, Page-instance guards and Page ownership.
- Feature-owned business state, IndexedDB and data contracts.
- Snapshot/cache/offline behavior; cloud sync is selective, not universal.
- Scanner Engine, camera acquisition/lease/lifecycle and decoder contracts.
- Stocktake persistence/history/export and Stocktake Import's separate local database/output contract.
- Overlay/body-scroll-lock/focus behavior and accessibility.
- PWA update safety, Service Worker, boot health, rollback and deployment base path.
- Production/development account separation and approval boundaries.

Before a shared-contract change, inspect all consumers and domain contracts. Preserve backward compatibility and regression coverage for existing formats/workflows when adding new capabilities.

## Harness architecture boundary

The repository contains instructions, Skills, project Knowledge and evaluation specifications. It does not currently contain a complete agent orchestration runtime or automated Harness evaluation runner. Actual model/tool orchestration depends on the external host (ChatGPT, IDE agent or another supported agent environment). Repository work should define host-agnostic contracts/adapters and verifiable policies rather than embedding an agent runtime into the RetailOS PWA.

HARNESS-A findings HAR-01–HAR-07 remain the audit baseline. HA-00 should explore alternatives for Control Plane, Knowledge Retrieval, Capability Discovery, Execution Orchestration, Governance, Observability and Evaluation while preserving intellectual freedom and avoiding premature vector databases, additional Skills or runtime frameworks.

## Current Presentation System continuation

- PS-01 whole-app audit: `PS_01_WHOLE_APP_PRESENTATION_AUDIT.md`.
- PS-02 spatial/presentation grammar: `PS_02_PRESENTATION_GRAMMAR_GEOMETRY.md`.
- PS-03 surface/depth/effects contract: `PS_03_SURFACE_DEPTH_EFFECTS.md`.
- These phases are consolidated in one documentation-only branch/PR against `main`; the two earlier stacked Draft PRs are being superseded, not merged in sequence.
- PS-03 is grounded in the existing six-variant opaque Surface primitive, elevation-0–4 tokens, overlay/backdrop contracts, Motion system, Dock treatments and performance simplification rules.
- The main gap is not missing primitives: it is the lack of explicit nested-surface, elevation, alpha-compositing and effect-selection rules across contexts.
- Do not introduce a parallel Glass/material API, global backdrop-filter, new elevation namespace, universal Page/Card component or broad CSS override layer.
- Keep opaque semantic surfaces as the default for forms, data and operational workspaces; reserve translucency and ambient effects for contextual uses with fallback, contrast and performance evidence.
- No source/CSS/token/component/test/dependency/runtime change or Dark runtime activation is included or approved.
- Next proposed phase: PS-04 Navigation, Dock & Persistent Actions. Validate against Shell/Journey ownership and PS-02 geometry before any source migration.

## Continuity protocol

At every handoff record: repository/branch/SHA (volatile GitHub state, rechecked live); task scope and checkpoint; owner-approved decisions; open proposals/questions; changed files; tests/CI actually run; unverified device/production gates; risks; next smallest action. Recheck live GitHub state before volatile claims. Do not claim a change, merge, deployment or acceptance unless the corresponding tool/evidence confirms it.
