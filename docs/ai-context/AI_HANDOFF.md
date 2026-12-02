# AI handoff — RetailOS

**Repository:** `banjk124-hub/retailos-home`  
**Verified main baseline:** `fd683358ee16b85851dfeb0f1a4015308750b0a1` (PR #268 merge, 2026-12-02)  
**Latest merged application work:** PR #261; PR #260 and #259 are also merged and update the Stocktake Import parser/workspace.  
**Latest merged Design System work:** DS-03B/03C PR #268 merged at `fd683358ee16b85851dfeb0f1a4015308750b0a1`; exact-head CI #2527 and post-merge CI #2528 passed (27/27 browser tests in #2527). DS-01/02/03 foundations are merged.  
**Latest Pages deployment:** Build and deploy PWA run `46921210853` succeeded on `fd683358ee16b85851dfeb0f1a4015308750b0a1`.  
**Documentation snapshot:** whole-application state reconciliation based on the verified main baseline. The active branch/PR is intentionally not embedded here because it changes as work is consolidated; verify live GitHub state before continuing.  
**Current design continuation:** PS-01 audit and PS-02 Presentation Grammar & Geometry are documented on the stacked design branches. PS-02 defines proposed spatial/layout rules only; no CSS/token/source migration or page visual direction is approved. See `PS_01_WHOLE_APP_PRESENTATION_AUDIT.md` and `PS_02_PRESENTATION_GRAMMAR_GEOMETRY.md`.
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

- Current `main` at the last verified application baseline: `fd683358ee16b85851dfeb0f1a4015308750b0a1` (PR #268 merge).
- DS-03B/03C PR #268 merged; PR-head CI #2527 / run `46916168045` passed (27/27 Playwright tests), post-merge CI #2528 / run `46921210873` passed, and Pages deployment run `46921210853` succeeded.
- DS-01 Typography Specimen is accepted by owner without manual inspection. Manual offline cold/warm and physical-device visual acceptance are not claimed complete.
- PR #258 is closed unmerged; it predates PRs #259–#261 and was superseded by PR #263. Do not revive the stale branch.
- GitHub branch metadata reports `main` unprotected; ruleset enforcement is not independently verified.
- Pages deploy success is not proof of departmental Production promotion or physical-device acceptance.
- The latest application changes are scoped to Stocktake Import. They do not establish a new whole-app architecture or change Stocktake core, Scanner, auth, remote sync or PWA runtime contracts.

## Workstream status and continuation

| Workstream | State | Continuation |
|---|---|---|
| Design System | DS-00 through DS-03B/03C merged. Semantic Light/Dark/Hybrid foundation and bounded residual color migration are in main. | Preserve Dark runtime gate; continue visual/compositing and device QA through Presentation System. |
| Presentation System | PS-01 audit and PS-02 grammar documented; documentation-only, no source migration. | PS-03 Surface, Depth & Effects. |\n| Application development | Active product work should resume; no global freeze is intended | Select the next owner-prioritized app capability/defect and implement in a bounded branch |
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

## Current PS-02 design continuation

- PS-01 whole-app audit baseline: `fd683358ee16b85851dfeb0f1a4015308750b0a1`; PR #269 is the parent documentation PR.
- PS-02 document: `docs/ai-context/PS_02_PRESENTATION_GRAMMAR_GEOMETRY.md`.
- PS-02 reuses current space, radius, layout tokens and Surface variants; it does not introduce a second token system.
- Proposed page archetypes: discovery/dashboard, focused form, operational capture, transaction workflow, data workspace, configuration and contextual overlay.
- Proposed responsive review bands: below 700, 700–1023, 1024–1439 and 1440+ CSS px. These are layout bands, not platform capability detection.
- Proposed width roles range from 480–560px focused forms to 1280–1440px wide data workspaces; full-bleed is reserved for optical/edge-to-edge work surfaces.
- Home's 1480px cap vs canonical 1440px token and legacy responsive thresholds require computed-style validation before source changes.
- No source/CSS/tokens/components/tests/dependencies/runtime/business behavior or deployment configuration changed in PS-02.
- Next: PS-03 Surface, Depth & Effects. Browser/device, screenshot, contrast/compositing and performance QA remain unperformed.

## Historical PS-01 design continuation

- PS-01 audit: `docs/ai-context/PS_01_WHOLE_APP_PRESENTATION_AUDIT.md`, audited against `fd683358ee16b85851dfeb0f1a4015308750b0a1`.
- Supplied visual reference is a source of compositional techniques only; its palette, font, health/fitness content and exact layout are not adopted.
- DS-01 Be Vietnam Pro remains the selected primary typeface; DS-02/DS-03 semantic colors remain canonical. No new font/palette/token authority is proposed.
- Current tree inventory: 41 CSS files and 58 TSX files. Global CSS import order and Home's four-file ordered cascade are part of the runtime contract.
- Main design gap: contextual presentation grammar (geometry, spacing/density, surfaces/depth, navigation/dock, icon roles, typography composition, controls and motion) across distinct page/workflow types.
- Next proposed phase: PS-02 Presentation Grammar & Geometry. It should define rules and examples before source migration; substantial visual direction still requires explicit owner approval.
- Do not activate Dark runtime, consolidate CSS, add a parallel token/component system or redesign all pages from one template.

## Historical DS-03 continuation (superseded by merged DS-03B/03C) 

- DS-02 report: `docs/ai-context/DS_02_SEMANTIC_COLOR_SYSTEM.md`.
- DS-02 merged in PR #266 at `681ae80a5ec8740f8a969e10f67eacb5099b6b56`.
- Exact-merge CI #2500 / run `46887774988`: success; 27/27 Playwright browser tests passed. Bundle report generated; baseline comparison was skipped in the push workflow.
- Pages deployment #256 / run `46887774905`: success. This is GitHub Pages deployment, not departmental Production promotion.
- Canonical semantic token owner remains `src/styles/theme.css`; do not create a parallel token stylesheet, provider or palette authority.
- Merged migration coverage: Home, Shell Desktop/Mobile Module Library, Login/auth identity, Settings Hub/shared modal and PWA Update Center.
- Runtime boundary: `useAdaptiveAppearance.ts` still forces Light and clears the previous appearance preference. Dark tokens exist; global Dark selection is not active and must not be enabled implicitly.
- Open work: residual CSS/SCSS and TSX color inventory; Scanner Preferences/camera overlays; Stocktake/Import, Scanner, Inventory and Price/Cost consumers; chart/data role mapping; browser computed-style, contrast, gradient/alpha compositing and screenshot QA; responsive and physical-device validation.
- DS-03A is documentation-only. It must not alter application source, token values, runtime appearance, feature behavior or deployment configuration.
- Next after DS-03A: DS-03B residual color inventory, followed by bounded feature migrations and a separately reviewed Dark runtime architecture/activation gate. Sequence can be adjusted if audit evidence shows a more valuable dependency order.

## Continuity protocol

At every handoff record: repository/branch/SHA (volatile GitHub state, rechecked live); task scope and checkpoint; owner-approved decisions; open proposals/questions; changed files; tests/CI actually run; unverified device/production gates; risks; next smallest action. Recheck live GitHub state before volatile claims. Do not claim a change, merge, deployment or acceptance unless the corresponding tool/evidence confirms it.
