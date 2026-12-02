# AI handoff — RetailOS

**Repository:** `banjk124-hub/retailos-home`  
**Verified main baseline:** `110632ce1f7e0bef6a01d4ad4a5339726542a514` (2026-12-02)  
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
- PR #258 is closed unmerged; it predates PRs #259–#261 and was superseded by PR #263. Do not revive the stale branch.
- GitHub branch metadata reports `main` unprotected; ruleset enforcement is not independently verified.
- Pages deploy success is not proof of departmental Production promotion or physical-device acceptance.
- The latest application changes are scoped to Stocktake Import. They do not establish a new whole-app architecture or change Stocktake core, Scanner, auth, remote sync or PWA runtime contracts.

## Workstream status and continuation

| Workstream | State | Continuation |
|---|---|---|
| Design System | DS-00 merged as `110632c`; DS-01 role-based Typography System is in progress on `feat/ds-01-typography-foundation`; Be Vietnam Pro brand/UI direction is owner-confirmed | Verify exact-head CI, package self-hosted font subsets, and compare data/mono roles and semantic hierarchy in rendered RetailOS screens. |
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

## Current DS-01 continuation

- DS-00 audit: `docs/ai-context/DS_00_DESIGN_SYSTEM_SOURCE_AUDIT.md`; merged by PR #264 at `110632ce1f7e0bef6a01d4ad4a5339726542a514`.
- DS-01 report: `docs/ai-context/DS_01_TYPOGRAPHY_BRAND.md`.
- Main source baseline: `110632ce1f7e0bef6a01d4ad4a5339726542a514`.
- Branch: `feat/ds-01-typography-foundation`.
- Runtime changes: root `base.css` consumes canonical UI family/regular-weight tokens; `theme.css` now defines role-based family and semantic hierarchy tokens; Brand lockup consumes the brand role; 22 tabular-number declarations across eight stylesheets consume `--font-variant-data`.
- Owner decision PD-011: Be Vietnam Pro is the primary brand/UI anchor, not the only font. Separate Data/Numeric, Technical/Identifier and optional Campaign/Editorial roles are part of the system; secondary families remain evidence-led.
- PR #265 adds pinned @fontsource/be-vietnam-pro 5.3.0, importing static weights 400/500/600/700/800/900. Vite bundles subset-aware WOFF2 assets as same-origin build assets; the release manifest/Service Worker asset cache is expected to manage them with the app release. The Inter/system fallback remains. Exact-head CI and generated artifact/offline verification are still required.
- Not yet verified: exact-head CI after the font integration, generated WOFF2 subset payload and release-manifest entries, offline first-load/warm reload/fallback, browser screenshots and physical iOS/Android. No secondary mono candidate has been selected.
- Next: verify exact-head CI and inspect generated WOFF2/release-manifest output; test cold/warm offline behavior and fallback; compare the specimen on desktop, iOS Safari/PWA and Android Chrome/PWA. Only then decide whether a dedicated monospace face adds measurable value.

## Continuity protocol

At every handoff record: repository/branch/SHA (volatile GitHub state, rechecked live); task scope and checkpoint; owner-approved decisions; open proposals/questions; changed files; tests/CI actually run; unverified device/production gates; risks; next smallest action. Recheck live GitHub state before volatile claims. Do not claim a change, merge, deployment or acceptance unless the corresponding tool/evidence confirms it.
