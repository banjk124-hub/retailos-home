# AI handoff — RetailOS

**Repository:** `banjk124-hub/retailos-home`  
**Verified main baseline:** `13e810f9908a7ebb05514e27869d3cf8e8d4dd07` (2026-12-02)  
**Latest merged application work:** PR #261; PR #260 and #259 are also merged and update the Stocktake Import parser/workspace.  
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

- Current `main`: `13e810f9908a7ebb05514e27869d3cf8e8d4dd07`.
- PR #260 and #261 are merged. The latest verified application checks succeeded on application-code baseline `aec4e5556c194c1fd0080ef699ef7aabeaa3de49`; PR #263 then merged documentation-only changes at `13e810f`. Do not infer a new application build or physical-device acceptance from that documentation merge.
- PR #258 predates PRs #259–#261 and is superseded by the consolidated repository/knowledge reconciliation in PR #263. Do not merge the stale branch.
- GitHub branch metadata reports `main` unprotected; ruleset enforcement is not independently verified.
- Pages deploy success is not proof of departmental Production promotion or physical-device acceptance.
- The latest application changes are scoped to Stocktake Import. They do not establish a new whole-app architecture or change Stocktake core, Scanner, auth, remote sync or PWA runtime contracts.

## Workstream status and continuation

| Design System | DS-00 source audit complete on main baseline `13e810f`; documentation-only audit branch prepared | Continue DS-01: compare self-hosted font candidates against Vietnamese UI, numeric tables, offline behavior and bundle cost. No font, palette or global visual style has been selected. |

| Workstream | State | Continuation |
|---|---|---|
| Application development | Active product work should resume; no global freeze is intended | Select the next owner-prioritized app capability/defect and implement in a bounded branch |
| Documentation integrity | Current central status/handoff had stale baselines; consolidated replacement PR is the single review target | Validate exact-head CI/review, then refresh the snapshot after merge |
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

## Current DS-00 continuation

- Audit: `docs/ai-context/DS_00_DESIGN_SYSTEM_SOURCE_AUDIT.md`.
- Main source baseline: `13e810f9908a7ebb05514e27869d3cf8e8d4dd07`.
- Branch: `audit/ds-00-design-system-source-audit` (documentation-only).
- Verified: 34/34 stylesheet paths fetched; App/Shell/Home/Surface/token/test paths inspected; likely narrow-width Home Library cause identified at `home-engine.css` `max-width: 380px`.
- Not verified: local preflight/build, Playwright rendering, physical iOS/Android, low-end device performance.
- Next: DS-01 font candidate evaluation. Preserve the current theme/Surface/Brand/Motion foundations and do not add a parallel CSS token layer.

## Continuity protocol

At every handoff record: repository/branch/SHA (volatile GitHub state, rechecked live); task scope and checkpoint; owner-approved decisions; open proposals/questions; changed files; tests/CI actually run; unverified device/production gates; risks; next smallest action. Recheck live GitHub state before volatile claims. Do not claim a change, merge, deployment or acceptance unless the corresponding tool/evidence confirms it.
