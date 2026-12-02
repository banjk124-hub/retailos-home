# AI handoff — RetailOS

**Repository:** `banjk124-hub/retailos-home`  
**Verified main baseline:** `2a77ae95aae42caed39cde2c6463fad05b23f160` (2026-12-02)  
**Latest merged application work:** PR #261; PR #260 and #259 are also merged and update the Stocktake Import parser/workspace.  
**Latest merged Design System work:** DS-01 PR #265, merge commit `2a77ae95aae42caed39cde2c6463fad05b23f160`; exact-head CI #2455 passed.  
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

- Current `main`: `2a77ae95aae42caed39cde2c6463fad05b23f160`.
- PR #265 merged DS-01. Exact-head RetailOS CI #2455 / run `46825076976` passed on `fb8a21a4f6a9dcd960507f23b311dcff934e7bfa` before merge.
- DS-01 Typography Specimen is accepted by owner without manual inspection. Manual offline cold/warm and physical-device visual acceptance are not claimed complete.
- PR #258 is closed unmerged; it predates PRs #259–#261 and was superseded by PR #263. Do not revive the stale branch.
- GitHub branch metadata reports `main` unprotected; ruleset enforcement is not independently verified.
- Pages deploy success is not proof of departmental Production promotion or physical-device acceptance.
- The latest application changes are scoped to Stocktake Import. They do not establish a new whole-app architecture or change Stocktake core, Scanner, auth, remote sync or PWA runtime contracts.

## Workstream status and continuation

| Workstream | State | Continuation |
|---|---|---|
| Design System | DS-00 and DS-01 merged; DS-02 redesign active on `feat/ds-02-semantic-color-foundation` | Implement the owner-approved Warm Neutral / Deep Ink / Retail Red / Cool Accents palette across Light, Dark and Hybrid contexts; migrate consumers in bounded slices and validate real foreground/surface pairs. |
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

## Current DS-02 continuation

- DS-00 audit: `docs/ai-context/DS_00_DESIGN_SYSTEM_SOURCE_AUDIT.md`.
- DS-01 report: `docs/ai-context/DS_01_TYPOGRAPHY_BRAND.md`; implementation merged via PR #265 at `2a77ae95aae42caed39cde2c6463fad05b23f160`.
- DS-01 exact-head CI #2455 / run `46825076976` passed. Owner accepts the Typography Specimen without manual inspection. Do not claim manual offline/device QA.
- DS-02 report: `docs/ai-context/DS_02_SEMANTIC_COLOR_SYSTEM.md`.
- DS-02 branch: `feat/ds-02-semantic-color-foundation`, created from merged DS-01 baseline `2a77ae95aae42caed39cde2c6463fad05b23f160`.
- Canonical token owner remains `src/styles/theme.css`. Do not create a second token stylesheet, provider or palette authority.
- Key audit findings: canonical muted `#6f6870` and legacy tertiary `#918890` are intentionally distinct; Home library focus ring was 2.58:1 against white; category tones must remain separate from operational status; Brand neutrals are their own identity roles.
- The former value-preserving-only scope is superseded by the owner's explicit approval on 2026-12-02 to select and implement a unified palette. Selected direction: Warm Neutral / Deep Ink / Retail Red / Cool Accents, with Light, Dark and Hybrid pairings.
- The DS-02 foundation in `theme.css` defines the selected Light/Dark palette, status/data/category pairs, Hybrid spotlight roles and overlay backdrop. Home migration now covers workspace/surface primitives, Spotlight, Module Library pagination and metadata, notifications, module-loading overlay, barcode lookup result flow, toast and focus/interaction states.
- Shell migration now covers Desktop flyout, Mobile/Tablet module-library sheet and mobile shortcuts. Existing module tones are bound to shared module/data tokens; ready, integrating and active states use success/info semantics. Desktop and Mobile composition remain independent.
- Login migration maps Login text, Brand, success/error feedback, employee recognition, help dock and post-auth identity transition to the selected palette. Login/Home background registry accents now use the canonical Brand token; Scanner background accent remains for its later feature pass.
- Settings migration covers the shared modal shell, Settings Hub menu and PWA Update Center/deferred-update surfaces. Scanner Preferences content CSS remains intentionally deferred to the Scanner feature pass.
- CI #2471 / run `46872305381` had 26 browser tests pass and one stale Home canvas assertion fail; that assertion was updated while retaining post-logout Login parity. CI #2478 / run `46874343340` passed on an earlier documentation head. CI #2487 / run `46876674026` is pending on source head `24fede6`; the latest docs commit requires a fresh exact-head run.
- `useAdaptiveAppearance.ts` still forces Light and removes the old appearance preference. Do not silently restore a theme toggle; complete feature-local migration and review Settings/runtime ownership before global Dark activation.
- Remaining: Scanner Preferences and camera/viewfinder overlays, residual Home/Shell/Login/Settings literal audit, feature consumers (Stocktake/Import, Scanner, Inventory, Price/Cost), chart/data role mapping, browser visual QA, gradient compositing and device QA. Keep compatibility aliases until consumer proof.

## Continuity protocol

At every handoff record: repository/branch/SHA (volatile GitHub state, rechecked live); task scope and checkpoint; owner-approved decisions; open proposals/questions; changed files; tests/CI actually run; unverified device/production gates; risks; next smallest action. Recheck live GitHub state before volatile claims. Do not claim a change, merge, deployment or acceptance unless the corresponding tool/evidence confirms it.
