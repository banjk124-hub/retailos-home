# AI handoff — RetailOS

**Repository:** `banjk124-hub/retailos-home`  
**Verified main baseline:** `16f7f8fc53b89a7d636c2d9700e01041075d1205` (PR #272 merge, 2026-12-03)  
**Latest merged application work:** PR #261; PR #260 and #259 are also merged and update the Stocktake Import parser/workspace.  
**Latest merged Design System work:** DS-03B/03C PR #268 at `fd683358ee16b85851dfeb0f1a4015308750b0a1`; PR-head CI #2527 passed (27/27 browser tests), post-merge CI #2528 passed.  
**Latest Pages deployment:** run `46921210853` succeeded on the PR #268 merge baseline.  
**Documentation snapshot:** PS-01–PS-04 are on `main`; PR #273 is merged only into the PS-04 branch `docs/ps-04-navigation-dock` at `cc76c16`, not into `main`. PS-06 branch `docs/ps-06-page-workflow-presentation` continues from that PS-05 commit and is intended to integrate PS-05 + PS-06 through a PR to `main`. No runtime/source migration is included.  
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

- Current `main`: `16f7f8fc53b89a7d636c2d9700e01041075d1205` (PR #272 merge).
- PR #268 merged DS-03B/03C. PR-head CI #2527 / run `46916168045` passed (27/27 Playwright tests); post-merge CI #2528 / run `46921210873` and Pages deployment run `46921210853` succeeded.
- PR #271 merged PS-01/02/03 at `15310f876529ec1462b811e2acf5c89f4e5a5929`; post-merge RetailOS CI #2532 / run `46997471504` and Pages deployment run `46997471231` succeeded.
- DS-01 Typography Specimen is accepted by owner without manual inspection. Manual offline cold/warm and physical-device visual acceptance are not claimed complete.
- PR #258 is closed unmerged; it predates PRs #259–#261 and was superseded by PR #263. Do not revive the stale branch.
- GitHub branch metadata reports `main` unprotected; ruleset enforcement is not independently verified.
- Pages deploy success is not proof of departmental Production promotion or physical-device acceptance.
- The latest application changes are scoped to Stocktake Import. They do not establish a new whole-app architecture or change Stocktake core, Scanner, auth, remote sync or PWA runtime contracts.

## Workstream status and continuation

| Workstream | State | Continuation |
|---|---|---|
| Design System | DS-00 through DS-03B/03C merged; PR #268 completed residual color audit and bounded semantic migration. | Continue remaining feature/color acceptance and keep Dark runtime gated; PS-03 separately owns cross-app surface/depth/effects grammar. |
| Application development | Active product work should resume; no global freeze is intended | Select the next owner-prioritized app capability/defect and implement in a bounded branch |
| Presentation System | PS-01–PS-04 are integrated into `main`; PR #273 (PS-05) is merged into the PS-04 branch but not `main`; PS-06 is active from commit `cc76c16` | PS-06A1–A5 audit, PS-06B creative exploration, PS-06C page blueprints, PS-06D cross-page coherence/migration map and PS-06E owner decision package are complete on PR #274; next owner decision E-01–E-06, then authorized PS-07 prototype/evaluation and separately authorized PS-08 migration |
| Documentation integrity | Repository/knowledge reconciliation merged in PR #263 | Keep current status, handoff and roadmap aligned with live main |
| SRC-A | Read-only source/architecture reconciliation completed on its recorded baseline; findings remain open proposals/risks | Revalidate only findings affected by later source changes; do not silently convert recommendations into accepted architecture |
| HARNESS-A | Read-only audit completed; current system is a documentation/policy baseline, not an operational agent runtime | HA-00: research and design host-agnostic target architecture, boundaries and phased adoption |
| JRN-06 | JRN-06A–06D merged; Pages own business/data, System owns navigation/exit/motion | JRN-06E system contract/documentation; coordinate with PS-04 without duplicating Journey ownership |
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

- PS-01 whole-app presentation/ownership audit, PS-02 geometry grammar and PS-03 surface/depth/effects contract are merged to `main` through PR #271.
- PS-04 Navigation, Dock & Persistent Actions: `PS_04_NAVIGATION_DOCK_PERSISTENT_ACTIONS.md`.
- PS-04 is source-grounded and documentation-only. It maps Home/Feature registrations, Desktop rail, Mobile dock/Feature shortcuts, Library, task actions, Journey handoff and accessibility/viewport acceptance.
- Current architecture already has Page-instance navigation registrations, JourneyController, persistent Shell transition layers and platform-specific renderers. Do not replace these with a second router, global nav store, duplicate overlay manager or global hotkey framework.
- Keep Desktop/Mobile presentation distinct; Tablet remains review-required and its renderer is compatibility-only.
- Preserve Home section state/return context, module registry/readiness, manual lookup shared policy, Mobile-only camera scanning, scanner lease and full-screen overlay suppression.
- PS-04 review candidates include nav landmark/action semantics, Home section vs Settings selected state, Home/Feature composition differences, persistent content insets, Tablet threshold, overlay-owner lifecycle and short-height Desktop rail reachability.
- No source/CSS/token/component/test/dependency/runtime change or final visual direction is included or approved.
- PS-05 Typography & Icon Composition: `PS_05_TYPOGRAPHY_ICON_COMPOSITION.md`.
- PS-05 maps DS-01 type semantics, Vietnamese retail text/numeric contexts, Icon/MotionIcon APIs, direct Lucide usage and icon accessibility roles. It is documentation-only; the consumer inventory and rendered/device acceptance remain open.
- PS-06 Page & Workflow Presentation: `PS_06_PAGE_WORKFLOW_PRESENTATION.md`. PS-06A1–A5 audit, PS-06B creative exploration, PS-06C representative Page blueprints, PS-06D cross-page coherence/migration map and PS-06E owner decision package are complete at documentation/design-planning level. Contextual Retail Workspace remains a proposal pending owner decision E-01. PS-06E records E-01–E-06, a recommended PS-07 prototype set, measurable evaluation criteria and separate direction/prototype/evaluation/migration gates. All owner decisions remain pending. Next: owner decision → PS-07 authorized prototype/evaluation → separately authorized PS-08 migration. Runtime/computed-style, Desktop/Android/Tablet and physical-device acceptance remain open.
- DS implementation is paused at DS-03. Keep DS-01 Be Vietnam Pro and DS-02 semantic palette as the shared foundation. Reopen DS only for evidence-backed gaps or approved replacements. PS-06 remains design/discovery documentation; PS-06B's recommended direction is a proposal, not owner-approved. No runtime/source migration is approved. PS-07 prototype/runtime and PS-08 controlled migration remain separate later gates.

## Continuity protocol

At every handoff record: repository/branch/SHA (volatile GitHub state, rechecked live); task scope and checkpoint; owner-approved decisions; open proposals/questions; changed files; tests/CI actually run; unverified device/production gates; risks; next smallest action. Recheck live GitHub state before volatile claims. Do not claim a change, merge, deployment or acceptance unless the corresponding tool/evidence confirms it.

- Owner clarification (2026-12-03): use the existing DS-02 Warm Neutral / Deep Ink / Retail Red / Cool Accents palette and DS-01 Be Vietnam Pro typography foundation. The supplied iPhone screenshots are current RetailOS baseline evidence; the earlier amber/cream/charcoal wellness UI is inspiration only. Target a softer, less layered composition, contextual/asymmetric page layouts, refined Apple-level interaction continuity, and later explicit iPhone/Android/Desktop validation. PS-06A1–A5 source-grounded audit is recorded in PS-06 §A1–A5; no computed-style, Desktop/Android/Tablet runtime or physical-device acceptance is claimed.


- **PS-06C closeout (2026-12-03):** added directly to `PS_06_PAGE_WORKFLOW_PRESENTATION.md` on PR #274. Documentation/blueprint-only; no source/runtime, workflow/data contract, token, component, dependency or test changes. No prototype, browser/device validation, CI run or owner approval is claimed. Next: PS-06E owner decision package (now recorded below).


- **PS-06D closeout (2026-12-03):** added directly to `PS_06_PAGE_WORKFLOW_PRESENTATION.md` §D0–D8 on PR #274. Reconciled DS-01/02/03, PS-02–05, Journey/Overlay, Platform Capability, CSS-01/AUDIT-03E and Component & Pattern Governance. Documentation/planning-only: no runtime/source, CSS, token, component, dependency, test, business/data/PWA contract changes. No prototype, browser/device validation, CI run or owner approval is claimed. Next: owner decision on E-01–E-06, then PS-07 prototype/evaluation and separately authorized PS-08 migration.


- **PS-06E closeout (2026-12-03):** decision package added directly to PR #274, canonical `PS_06_PAGE_WORKFLOW_PRESENTATION.md` §E0. E-01–E-06 record proposed direction, Login/authenticated canvas, Desktop/Mobile navigation, prototype scope, prototype-vs-migration authorization and evidence-gated DS-03 follow-up. Recommended PS-07 set: Home/Library, Stocktake Import, Login; Stocktake capture and Settings/Update are regression probes. Defined matched-baseline task, responsive, accessibility, data-safety, coherence and performance criteria plus explicit approval gates. **All owner decisions remain pending**; this is not art-direction approval, prototype authorization or source-migration approval. Documentation-only; no CI, prototype, browser/device QA or runtime change claimed. Next: owner decision → PS-07 → separately authorized PS-08.


- **PS-06E owner decisions (2026-12-03):** owner selected Contextual Retail Workspace using uploaded reference IMG_1574(6).jpeg for composition/material/motion principles only; DS-01/DS-02 remain unchanged. E-01–E-04 approved; E-05 authorizes PS-07 prototype/evaluation only, not PS-08 production migration; E-06 keeps DS-03 paused unless measured evidence proves a semantic gap. PS-07 is authorized for Home/Library, Stocktake Import and Login/Identity, with Stocktake capture and Settings/Update as regression probes. The owner's assessment of current RetailOS as visually unattractive, rigid, rough and not smooth is the PS-07 quality problem statement. See canonical §E0.8.



- **PS-07E evaluation record (2026-12-03):** CI #2586 / run `47045439056` on exact HEAD `6d3ad51329faf0403910fa04881974bfa2b3575f` passed production browser checks 27/27, prototype source contracts 17/17 and isolated prototype browser checks 6/6. Matched visual/layout evidence and bundle comparison were recorded in `PS_07_RUNTIME_PROTOTYPE_EVALUATION.md` §12. Bundle entrypoint and aggregate raw size were unchanged; aggregate gzip increased by 1 byte. Comparative recommendation: Contextual primary, Quiet restraint for data-heavy workspaces, Command density selectively for frequent Desktop operations; Editorial is not the default Home direction. P07-E is complete as a CI-backed comparative engineering evaluation, not as physical-device/user/accessibility/runtime-performance field acceptance. Import rollback/recovery/export gating, keyboard/screen-reader review, physical iPhone/Android, representative-user observation and runtime performance remain open. PS-08 is not authorized.


- **Owner art-direction decision (2026-12-03):** Contextual approved as primary presentation; Quiet restraint for data-heavy workspaces; selective Command density for frequent Desktop operations. Add restrained cinematic supermarket imagery as supporting context, using DS-02 semantic palette and DS-01 Be Vietnam Pro roles. Use coherent purposeful iconography, defined component states and soft, short, performant motion; avoid blanket orange/yellow tokens, generic stock art, emoji placeholders, heavy glass/blur and decorative animation. This closes the art-direction choice only; physical-device, accessibility, representative-user, Import rollback/recovery/export-gating and runtime-performance gates remain open. PS-08 production migration is not authorized.

## PS-07 current handoff (2026-12-03)

- Current continuation is PR #275, branch `design/ps-07-source-audit`, reconciled against main after PR #274 merged at `bcb9511bd6c1ec633a1ff456ae766a83d7f78bc1`.
- Owner authority: Contextual Retail Workspace is the approved working direction; PS-07 prototype/evaluation is authorized; PS-08 production source migration is not authorized; DS-03 remains paused unless measured evidence proves a semantic gap.
- PS-07A static source audit and PS-07C feature/overlay tracing are complete. PS-07D prototype is authored in `docs/prototypes/ps-07/` with Quiet, Contextual, Editorial and Command variants.
- Prototype interactions cover Home/Library, Import fixture editing, Login/Identity simulation and Settings/Update. All operational values are fixtures; no actual authentication, file parsing, persistence, export, camera or PWA activation is connected.
- Run `node scripts/test-ps-07-prototype.mjs` and `npx playwright test --config=playwright.ps07.config.ts`. The existing RetailOS CI workflow is `.github/workflows/ci.yml`.
- CI #2573 / run `47038660890` passed on exact HEAD `a4f1855e2d625628d6114d7c070ec8dc5927eb38`: production responsive/runtime 27/27, PS-07 source contracts 17/17, isolated Chromium interactions 5/5. Artifact `15687716100` contains production Desktop/Mobile screenshots and runtime/computed-style JSON.
- P07-B production rendered baseline and P07-D automated prototype browser verification are complete. Follow-up CI now captures all four prototype variants at matched Desktop/Mobile viewports and Contextual feature screens for P07-E inspection.
- Physical iPhone/Android, representative-user task observation, keyboard/screen-reader evaluation and performance profiling remain separate open evidence gates. P07-F owner selection remains pending; PS-08 production migration is not authorized.


## PS-07 source implementation — owner authorized (2026-12-03)

The owner directed that review happen on the actual RetailOS source build, not through a separately deployed prototype. This explicitly supersedes the earlier restriction against source migration for the bounded implementation on PR #275. Implement directly on `design/ps-07-source-audit`; do not merge or deploy.

Approved direction: Contextual RetailOS with restrained cinematic retail imagery, DS-02 semantic colors, DS-01 Be Vietnam Pro, coherent icon/component feedback and soft high-quality motion. Preserve task focus and mid/low-device performance.

First source slice: authenticated shell decoration was simplified; the full-screen decorative PageGlassDock and animated ambient orbs were removed; authenticated background now uses a scoped DS-02 canvas; Mobile Dock active surface/action and label legibility were refined. Runtime evidence assertions were added. Prototype is now reference-only.

Next: implement Home composition, then Library and feature workspaces in bounded slices. Keep real notices/data and current business/lifecycle contracts. Recheck CI on the latest HEAD; run 47105317299 failed only because the README contract expected obsolete wording; the contract was corrected in e30526f. Do not claim the latest source commit passed until its exact-head run completes.


- **Latest PS-07 source slice:** commit `7ea603986fbdcbef3b16b7028e0dc2930e2f2ad2` refines Home canvas, topbar, spotlight, notice panel, Library card elevation, mobile stacking and reduced-motion feedback. Combined with the prior Shell/Dock slice, this is the first direct source implementation on PR #275. Generated cinematic supermarket image is not yet integrated as a repo asset. Check exact-head CI before reporting pass.


## PS-07 continuation handoff — 2026-12-03

Current branch: design/ps-07-source-audit, PR #275. Latest observed head at handoff: 9ff688456f7e3596c69d1146a45b4c1314754462.

Completed after the first CI audit:
1. Reduced-motion transition duration in src/styles/home-redesign.css reduced from 1ms to 0.01ms; non-essential animation duration is also bounded to 0.01ms.
2. Added bespoke src/assets/retailos-login-art.svg.
3. Integrated that asset into src/styles/login-experience.css on the Login identity column; Mobile opacity is restrained and reduced-motion disables animation/transition for the art layer.

Still open:
- Run exact-head CI and verify the reduced-motion assertion.
- Add committed photographic assets for cinematic retail coverage after a binary repository upload path is available. Generated PNG/WebP files exist in the working session but are not repository assets.
- Continue Home composition and Module Library refinement, then feature workspaces.
- Do not merge or deploy. Preserve business, navigation, scanner, Import/Export and PWA lifecycle contracts.


## PS-07 active handoff — Login is the only active page (2026-12-03)

**Do not start Home or any other page yet.** The owner has clarified that the work must proceed sequentially: finish Login to an accepted state first, then Home, then Module Library and feature pages one at a time. CI passing is necessary but not sufficient for visual acceptance.

- PR: #275 — `design/ps-07-source-audit`; keep Draft/Open. Do not merge, deploy or promote.
- Exact observed HEAD: `3c4f3bf41aa1d4020da0a47cd7887b0b96f0f48f`.
- CI #2609 / run `47112377083`: **passed all 14 steps** on that head, including production build, bundle baseline comparison, responsive/runtime evidence, PS-07 contracts and isolated browser checks.
- Login cleanup already applied: flattened the canvas; removed redundant ambient layers, decorative scroll arrow, focus ripple/energy elements and floating glass dock; consolidated Login styles; retained the compact-landscape stylesheet and authentication/session logic. Bespoke Login art is currently `src/assets/retailos-login-art.svg` (vector). Do not claim a photographic asset is integrated.
- Active files for the next review: `src/features/auth/screens/LoginExperience.tsx`, `src/features/auth/components/LoginHero.tsx`, `src/features/auth/components/LoginForm.tsx`, `src/features/auth/components/LoginDock.tsx`, `src/styles/login-experience.css`, `src/styles/login-compact-landscape.css`, `src/assets/retailos-login-art.svg`, and Login browser/contract tests.

### Login completion criteria
1. Finish removing unnecessary content/layers and resolve layout, alignment, spacing and asset issues before adding visual polish.
2. Validate all meaningful form states: idle, focus, invalid, loading, success/identity handoff and keyboard-open; preserve current auth behavior.
3. Validate Desktop, Tablet, Mobile, compact landscape, iOS safe-area/keyboard and Android viewport behavior. Mark physical-device cases unverified unless actually tested.
4. Apply DS-02 semantic Light/Dark roles and DS-01 Be Vietnam Pro typography; keep RetailOS red intentional; use restrained brand art and coherent icons/components.
5. Validate focus visibility, contrast, touch target size, reduced-motion and no layout/scroll obstruction.
6. Run exact-head CI after every source change. Review the rendered Login output and obtain owner acceptance before starting Home.

### Visual-art guardrails
Contextual is the primary page grammar; Quiet is for data-heavy workspaces; Command density is selective for frequent Desktop tasks. Do not turn these into one universal template. RetailOS art should be restrained cinematic retail context, not generic SaaS decoration. Use DS-02 and DS-01 only; no parallel palette/font. Prefer a small number of optimized assets, never background imagery behind operational controls/data. No emoji placeholders, stacked glass/shadows, persistent blur, parallax or decorative animation. Motion is short and state-explanatory, with a reduced-motion path. Simplify first, then art-direct.

**After Login is explicitly accepted:** proceed to Home only. Re-audit Home for redundant layers, effects, assets, CSS and spacing before rebuilding its operational hierarchy. Do not work ahead on Library or feature pages.
