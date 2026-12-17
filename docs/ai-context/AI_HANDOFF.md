# Current handoff — Hamper / Product Workspace (2026-12-17)

**Active repository:** `banjk124-hub/retailos-home`  
**Active PR:** [#370 — feat(hamper): migrate active flow to Working Sessions](https://github.com/banjk124-hub/retailos-home/pull/370)  
**Branch:** `docs/hamper-ra01-ra02-audit`  
**Current PR HEAD:** `135b9abe5b61bc3f01f2cbdad7f7a64d430bd5a0`  
**Exact-head CI:** #4087 / run `49974715864` — SUCCESS on `de6d2f0bf568069421872c18b6b2dbe209ff58f3`. Preflight, TypeScript/production build, Auth Worker, Data Worker, responsive/runtime and IndexedDB/recovery all passed. The current follow-up commit only reconciles documentation and is awaiting its own exact-head CI.  
**PR state:** Open/Draft; source implementation CI #4087 passed; documentation follow-up commit is awaiting exact-head CI. Runtime/device acceptance remains a tracked follow-up, not claimed complete. Runtime/device acceptance remains a tracked follow-up, not claimed complete. No Supabase schema/data/RPC/RLS/grant change, Production access or deployment was performed.

## Current Hamper checkpoint

- RA-01 / RA-02 / RA-02B: source/business/ED and consumer/runtime ownership audits recorded.
- RA-04: DEV migration provenance and security audit closed with read-only evidence; live ledger was not repaired or reapplied.
- RA-03A–E: Working Session adapter, durable checkpoint/recovery, immutable Commit Intent, receipt-first recovery, Collection Review/Commit surface and active route cutover implemented.
- RA-03F: exact-branch source audit proved `HamperDraftLibraryView.tsx` has no active source/test imports; it has been removed. `hamper-vs02.css` remains because the Working Session recovery view uses it.
- Keep `hamperDraftStore.ts`, IndexedDB v5 physical stores, migration/quarantine metadata, legacy flat RPCs and compatibility exports until persisted-data, call-site and deployed-browser-client proof.
- Working State is transient local work; Working Session is a device-local recovery envelope, not a business Draft entity. Only explicit successful authoritative Commit creates shared Collection state. Realtime is invalidation only, followed by authoritative reconciliation.

## Remaining gates / next action

1. Complete RA-03F compatibility proof: full legacy store/RPC/export call-site inventory, persisted-data retention and deployed-client compatibility criteria. Do not delete stores or RPCs yet.
2. Run disposable authenticated DEV transaction/recovery tests without mutating the live DEV dataset.
3. Verify two-device, reconnect/replay and employee account-switch behavior.
4. Verify iOS Safari, Android Chrome, keyboard/focus, VoiceOver/TalkBack and reduced-motion behavior.
5. After RA-03 closure, proceed to RA-05 architecture reconciliation, RA-06 missing end-to-end vertical slices and RA-07 whole-product acceptance per `HAMPER_PRODUCT_COMPLETION_CHARTER.md`.

Resume from live GitHub state and the charter; do not repeat completed audits or ask the owner to restate architecture. Production remains untouched.

---

# Historical handoff baseline — parallel RetailOS workstreams (2026-12-14)

**Repository:** `banjk124-hub/retailos-home`  
**Latest inspected DEV `main`:** `06a81ae51d498cf66e0bae4f4a4d5f82dfb98507` (2026-12-14 documentation handoff commit).  
**Post-merge RetailOS CI:** PR #359 run `49278562880` — PASS; PR #356 merge run `49280374399` was in progress at this handoff snapshot.  
**Supabase DEV:** AUTH migration `20261214080000` and Hamper migrations through `20261213100000` appear in the applied ledger; Hamper schema/RLS/RPC boundaries were inspected read-only.  
**Coordination model:** multiple tracks may proceed concurrently; this file is the shared routing register, not a single-workstream lock. Read [WORKSTREAM_COORDINATION.md](./WORKSTREAM_COORDINATION.md).

## Current / observed workstream register

| Track | Verified state | Next handoff |
|---|---|---|
| Hamper / Product Workspace | PR #356 merged; source rebuild #339 and documentation baseline are integrated. Current business-flow model is not treated as frozen. | Owner will re-describe the complete flow after the currently confirmed Seasonal Tết parser concern is scoped; then apply full ED and PCR-01 together. Canonical detail: [Hamper README](../seasonal/hamper/README.md). |
| AUTH platform documentation | PR #358 merged at `47275416ae09158afda281ee58511e1ea640e7d3`; AUTH tree is on main. | No active AUTH code work is scheduled. AUTH supplies employee identity/session across devices and app/data security; it does not own feature business permissions. Keep findings in its domain tree until explicitly prioritized. |
| Design Intelligence / ED + PCR-01 | PR #359 merged at `5c7761e`; exact-head CI #3683 passed and post-merge main CI run `49278562880` passed | Use the new research Skill for full-feature audits and Navigation Design Exploration; no code/runtime adoption was included. Canonical entry: [Design Intelligence](../experience-design/knowledge/README.md). |
| DP-06 Snapshot Retention | PR #337 merged 2026-12-11 | Closed for its documented scope. |
| Snapshot on-demand cache | PR #322 open/non-draft; last updated 2026-12-08; `mergeable=false`; base `8bbc6b7` | Treat as blocked until revalidated against current main and owner confirms continuation. |
| Data sample repository | PR #303 Draft; last updated 2026-12-08; base `03ce3f1` | Parked until explicitly resumed and rebased. |
| Journey / CSS legacy branches | PRs #233, #229 and #204 remain open with November update dates | Parked pending owner reconfirmation. |
| PS-08 Home | Historical branches exist; no matching open PR in current open-PR list | Revalidate purpose, head and acceptance before resuming. |

**Rule:** Open PRs and branches are inventory, not proof of active work. Recheck live state before resuming or merging.

## AUTH platform role — supporting infrastructure

- AUTH provides employee identity/session, allows the same employee account to authenticate on multiple devices with separate device sessions, and protects app/data boundaries from external or invalid callers.
- It is not a business workflow, product feature permission matrix or central business authorization model.
- Hamper business purpose and workflow remain owned by the Hamper feature. Database RLS/session checks protect the data boundary; they do not define feature business UX.
- Detailed implementation/finding history remains in [AUTH technical tree](../retailos-auth/README.md). No AUTH continuation is prioritized here.

## Design Intelligence / ED + PCR-01 — merged 2026-12-14

- PR #359 merged into DEV `main` at `5c7761e3f0affded8a608a1575df7a292c5da931`.
- Exact-head CI #3683 / run `49277391891` passed; post-merge RetailOS CI run `49278562880` passed.
- Scope: Design Intelligence knowledge base, `retailos-experience-research` Skill, full-function audit/replacement/supplement method, ED intake integration, PCR-01 applicability intake and documentation governance.
- This is documentation/Skill capability only. No application code, dependency, Worker, Supabase, ETL or deployment change was part of PR #359.
- Intended first application: Navigation Design Exploration in research-only mode; compare alternatives before any source change.

## Hamper / Product Workspace — merged PR #356

- PR #356 merged into DEV `main` at `8c1a1101b04e3e40815865c04d85744a60fcdaf7` after branch reconciliation with PR #359.
- Final PR head `fe02e9f635dbb811c91abb50281e55c835a1484b`; exact-head CI #3689 / run `49279870909` passed. Post-merge main CI run `49280374399` was in progress when this handoff was updated.
- Scope integrated: HMP-01..12 roadmap, Hamper technical documentation tree, source-grounded findings, ED/PCR-01 and Data/AUTH/Cloud integration boundaries. The final difference against main was documentation-only; AUTH Worker/migration changes were already present on main.
- DEV read-only database review confirmed RLS on `tet_hampers` and `tet_hamper_items`, authenticated SELECT only (no direct authenticated writes), anonymous SELECT denied, public mutation RPC wrappers as SECURITY INVOKER and private mutation implementations as SECURITY DEFINER with empty search path.
- Next: complete business-flow rediscovery with full ED + PCR-01. Do not build generic orchestration or validation infrastructure without concrete evidence. Repeated GOLDCODE/BARCODE changes are not automatic defects, and upstream ETL tracing is out of scope. Two-device and physical-device acceptance remain separate; Production untouched.

## Data-layer scope correction — owner direction (2026-12-14)

- The only confirmed input-handling issue is Seasonal Tết's all-or-nothing parser behavior for malformed rows. Keep any follow-up feature-scoped; do not create a platform-wide validation/quarantine contract.
- No current evidence justifies app-wide Processing Orchestration, a task scheduler, Worker pool or cross-feature priority/resource system. Feature-specific execution remains valid; optimize only against a measured need.
- `sharedDatasetConsumer` remains the existing lifecycle/invalidation and reconciliation helper, not a scheduler. Do not replace it.
- Repeated GOLDCODE/BARCODE changes are not automatic defects. Upstream ETL tracing is out of scope.
- The current Hamper draft/business flow is not frozen. After the owner describes the complete flow, apply full ED and PCR-01 concurrently across experience, data and background processing.

## Handoff protocol

For every active track, preserve exact branch/head/base, owned paths, consumed/produced contracts, dependencies, tests/CI, deployment/database/runtime evidence, remaining gaps and one next action. Before merging a shared-contract change, rebase dependent tracks and rerun relevant cross-domain tests. Use [WORKSTREAM_COORDINATION.md](./WORKSTREAM_COORDINATION.md).

---

## Historical DP-06 handoff snapshot — closed by PR #337

**Repository:** `banjk124-hub/retailos-home`  
**Verified DEV MAIN parent:** `42984ecd268b85f6bbf2142300378cdebb4ea244` (PR #336).  
**Active branch:** `feat/dp-06-snapshot-retention`, PR #337.  
**Scope:** align local Transfer Journal and Cloudflare R2 snapshot retention to the two newest distinct snapshot dates. Preserve current release, previous snapshot date, Shared Cache and legacy module behavior.

## Work completed in the active branch

1. Local pruning uses the existing IndexedDB `snapshots` store and only deletes `recordType: snapshot-transfer` entries outside the two-date window.
2. Active `dataset:<id>` cache dates anchor the retention window. Recent `pending`/`downloading`/`downloaded`/`verified` records have a 15-minute lease; maintenance failure does not fail an already committed release.
3. Cloudflare R2 cleanup reads the existing SnapshotHub latest pointer, paginates only `releases/`, retains all release IDs on the two newest committed dates, protects malformed/conflicting groups, and deletes expired keys in batches.
4. New manifests carry `releaseId` and `snapshotDate` custom metadata. A daily DEV Cron runs at 11:00 UTC; cleanup is independent of the publisher commit path.
5. Worker tests cover two-date selection, multiple releases per date, latest-pointer protection, pagination and ambiguous metadata. Browser tests cover IndexedDB scope isolation.

## Remaining acceptance gates

1. Exact-head CI for PR #337 must pass, including TypeScript/build, Data Worker contract tests and Chromium IndexedDB tests.
2. Merge to DEV `main` after CI, then verify the actual Pages + DEV Worker/Auth/Database runtime. Do not use Preview as the acceptance environment.
3. Verify a release for today and the previous snapshot date remain available, older local transfer records are pruned, and the next DEV Cron removes only expired R2 release prefixes.
4. Confirm legacy module records, active Shared Cache datasets, WebSocket signaling and publish behavior remain unchanged.
5. No Production deployment or Production bucket cleanup.

**Evidence rule:** source changes, CI, merged-MAIN DEV runtime and Production promotion are separate gates. Do not report unrun checks as passed.


## Historical repository handoff baseline — 2026-12-05

**Repository:** `banjk124-hub/retailos-home`  
**Verified DEV main:** `7ec7d5232482ba4a21855694bd91e8afda10b3b1` (PR #290 / DS-03E merged)  
**Post-merge CI:** RetailOS CI #2843 / run `47475653275` succeeded for TypeScript and production builds.  
**Active branch:** `feat/ps-08-home-experience`, based on the verified main commit.

## Historical continuation record — PS-08 Authenticated Home (2026-12-05)

1. **Complete:** static Home source ownership/cascade map is recorded in `PS_08_HOME_SOURCE_AUDIT.md`. Do not repeat the static inventory; next capture property-level computed styles and CDP matched rules on the exact baseline.
2. Study shipped Home/workspace patterns and complete flows; translate only useful hierarchy, mixed-surface, navigation and interaction decisions to RetailOS.
3. After the property-level baseline, define one replacement architecture for Home presentation. Flatten the four ordered Home CSS generations and retire global Home-specific overrides only where matched-rule and route-parity evidence supports it. Do not add another override layer.
4. Recompose Home around real employee context, source-backed snapshot notices, module discovery and contextual actions. Do not invent KPIs or activity.
5. Keep Home orchestration and domain hooks as truth owners; move or replace presentation components/triggers as needed without changing business semantics.
6. Validate existing Home performance, navigation, composition, overlay, snapshot and module-readiness contracts. Add responsive/browser evidence for Desktop and Mobile; Tablet remains separately review-required.
7. Remove obsolete CSS/components after consumer and runtime evidence; update this handoff only with verified results.

**Current Home source facts:** `HomeScreen.tsx` imports `home.css`, `home-ux.css`, `home-engine.css` and `home-redesign.css` (72,630 source bytes combined). Global Home selectors also exist in mixed-owner global stylesheets. The three Home platform roots currently contain only `display: contents` markers. Current Home renders employee/department context, connectivity/notifications, Spotlight with source-backed notices and calendar, Module Library, an Activity placeholder and Home-owned transient surfaces. Static ownership map: `PS_08_HOME_SOURCE_AUDIT.md`.

**Design research:** supplied image is a composition/material reference, not a palette/content template. DS-02 semantic palette and DS-01 Be Vietnam Pro remain the shared foundation. Research shipped screens/flows (e.g. Mobbin), Apple layout/motion guidance and Android adaptive layout guidance; verify against RetailOS's actual task/data/runtime.

**Release boundary:** isolated DEV branch only. No merge, deployment, Production transfer or changes to business/data/auth/offline/scanner/Import-Export/PWA contracts without explicit approval.

## Historical handoff records


**Scope:** documentation/state reconciliation only. No application source, dependencies, tests, deployment configuration or runtime behavior are changed.

## Current owner direction

- RetailOS is an evolving whole-store operational PWA. Plan and document the app as one connected product and architecture, not as a collection of isolated feature roadmaps.
- Application development must continue alongside Harness Engineering. Harness is an enabling engineering system, not a gate that suspends product development until every Harness phase is complete.
- Preserve Foundation Model intelligence, broad research, critical reasoning, creativity and proactive exploration. Harness/Skills provide context, tools, repeatable methods, verification and governance; they must not constrain model intelligence to rigid checklists.
- Distinguish Constraint, Convention and Preference. Protect verified invariants and explicit owner decisions; challenge conventions with evidence; explore preferences in context.
- Skills are reusable capabilities/methods shaped by RetailOS's overall business needs, not one Skill per file or module. Knowledge is derived from source, contracts, decisions and evidence.
- **Owner-confirmed data architecture (ADR-045):** RetailOS is frontend-first and Snapshot-driven. Prefer device-side business logic, feature-owned IndexedDB/local persistence and Offline continuity; keep the last-known-good Snapshot usable when disconnected. Classify each dataset/workflow as local-only, Snapshot-distributed, eventual-sync, server-authoritative or realtime only when justified. Backend is a narrow control plane for trusted Auth/authorization, privileged mutations/audit, justified RQ dispatch, Snapshot/version publication and device update signals. Realtime carries small change/version signals, not whole datasets; avoid broad subscriptions and polling. Separate data refresh from application release. Evaluate current Free-tier quotas, egress, storage, invocation limits, pause behavior, reliability and total operating cost before provider expansion. Remote writes require idempotency, bounded retry/backoff, conflict/recovery rules and server confirmation. See `ARCHITECTURE.md` ADR-045.
- The development environment and separate departmental Production environment remain distinct. Merge, deploy and Production promotion are separate approval gates.

## Historical verified repository state — 2026-12-05

- Current `main`: `16f7f8fc53b89a7d636c2d9700e01041075d1205` (PR #272 merge).
- PR #268 merged DS-03B/03C. PR-head CI #2527 / run `46916168045` passed (27/27 Playwright tests); post-merge CI #2528 / run `46921210873` and Pages deployment run `46921210853` succeeded.
- PR #271 merged PS-01/02/03 at `15310f876529ec1462b811e2acf5c89f4e5a5929`; post-merge RetailOS CI #2532 / run `46997471504` and Pages deployment run `46997471231` succeeded.
- DS-01 Typography Specimen is accepted by owner without manual inspection. Manual offline cold/warm and physical-device visual acceptance are not claimed complete.
- PR #258 is closed unmerged; it predates PRs #259–#261 and was superseded by PR #263. Do not revive the stale branch.
- GitHub branch metadata reports `main` unprotected; ruleset enforcement is not independently verified.
- Pages deploy success is not proof of departmental Production promotion or physical-device acceptance.
- The latest application changes are scoped to Stocktake Import. They do not establish a new whole-app architecture or change Stocktake core, Scanner, auth, remote sync or PWA runtime contracts.

## Historical workstream status snapshot — 2026-12-05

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
| Local-first Data Architecture | Owner-confirmed principles recorded in `ARCHITECTURE.md` ADR-045; detailed per-dataset contracts and provider/transport choices remain open | Apply ADR-045 as the mandatory design basis for every new feature; research a specific dataset/workflow only when implementation requires it |
| Production authorization | SRC-A risk: local frontend identity is not server authorization | Design before controlled/sensitive Production data |

## Whole-app architecture boundaries to preserve

- Auth/session and employee identity ownership.
- Shell, platform presentation and destination identity.
- Journey transaction lifecycle, Page-instance guards and Page ownership.
- Feature-owned business state, IndexedDB and data contracts.
- Snapshot/cache/offline behavior under ADR-045; frontend-first processing and selective cloud sync, not universal synchronization.
- Scanner Engine, camera acquisition/lease/lifecycle and decoder contracts.
- Stocktake persistence/history/export and Stocktake Import's separate local database/output contract.
- Overlay/body-scroll-lock/focus behavior and accessibility.
- PWA update safety, Service Worker, boot health, rollback and deployment base path.
- Production/development account separation and approval boundaries.

Before a shared-contract change, inspect all consumers and domain contracts. Preserve backward compatibility and regression coverage for existing formats/workflows when adding new capabilities.

## Harness architecture boundary

The repository contains instructions, Skills, project Knowledge and evaluation specifications. It does not currently contain a complete agent orchestration runtime or automated Harness evaluation runner. Actual model/tool orchestration depends on the external host (ChatGPT, IDE agent or another supported agent environment). Repository work should define host-agnostic contracts/adapters and verifiable policies rather than embedding an agent runtime into the RetailOS PWA.

HARNESS-A findings HAR-01–HAR-07 remain the audit baseline. HA-00 should explore alternatives for Control Plane, Knowledge Retrieval, Capability Discovery, Execution Orchestration, Governance, Observability and Evaluation while preserving intellectual freedom and avoiding premature vector databases, additional Skills or runtime frameworks.

## Historical Presentation System continuation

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

## Historical PS-07 handoff (2026-12-03)

- Current continuation is PR #275, branch `design/ps-07-source-audit`, reconciled against main after PR #274 merged at `bcb9511bd6c1ec633a1ff456ae766a83d7f78bc1`.
- Owner authority: Contextual Retail Workspace is the approved working direction; PS-07 prototype/evaluation is authorized; PS-08 production source migration is not authorized; DS-03 remains paused unless measured evidence proves a semantic gap.
- PS-07A static source audit and PS-07C feature/overlay tracing are complete. PS-07D prototype is authored in `docs/prototypes/ps-07/` with Quiet, Contextual, Editorial and Command variants.
- Prototype interactions cover Home/Library, Import fixture editing, Login/Identity simulation and Settings/Update. All operational values are fixtures; no actual authentication, file parsing, persistence, export, camera or PWA activation is connected.
- Run `node scripts/test-ps-07-prototype.mjs` and `npx playwright test --config=playwright.ps07.config.ts`. The existing RetailOS CI workflow is `.github/workflows/ci.yml`.
- CI #2573 / run `47038660890` passed on exact HEAD `a4f1855e2d625628d6114d7c070ec8dc5927eb38`: production responsive/runtime 27/27, PS-07 source contracts 17/17, isolated Chromium interactions 5/5. Artifact `15687716100` contains production Desktop/Mobile screenshots and runtime/computed-style JSON.
- P07-B production rendered baseline and P07-D automated prototype browser verification are complete. Follow-up CI now captures all four prototype variants at matched Desktop/Mobile viewports and Contextual feature screens for P07-E inspection.
- Physical iPhone/Android, representative-user task observation, keyboard/screen-reader evaluation and performance profiling remain separate open evidence gates. P07-F owner selection remains pending; PS-08 production migration is not authorized.


## Historical PS-07 source implementation — owner authorized (2026-12-03)

The owner directed that review happen on the actual RetailOS source build, not through a separately deployed prototype. This explicitly supersedes the earlier restriction against source migration for the bounded implementation on PR #275. Implement directly on `design/ps-07-source-audit`; do not merge or deploy.

Approved direction: Contextual RetailOS with restrained cinematic retail imagery, DS-02 semantic colors, DS-01 Be Vietnam Pro, coherent icon/component feedback and soft high-quality motion. Preserve task focus and mid/low-device performance.

First source slice: authenticated shell decoration was simplified; the full-screen decorative PageGlassDock and animated ambient orbs were removed; authenticated background now uses a scoped DS-02 canvas; Mobile Dock active surface/action and label legibility were refined. Runtime evidence assertions were added. Prototype is now reference-only.

Next: implement Home composition, then Library and feature workspaces in bounded slices. Keep real notices/data and current business/lifecycle contracts. Recheck CI on the latest HEAD; run 47105317299 failed only because the README contract expected obsolete wording; the contract was corrected in e30526f. Do not claim the latest source commit passed until its exact-head run completes.


- **Latest PS-07 source slice:** commit `7ea603986fbdcbef3b16b7028e0dc2930e2f2ad2` refines Home canvas, topbar, spotlight, notice panel, Library card elevation, mobile stacking and reduced-motion feedback. Combined with the prior Shell/Dock slice, this is the first direct source implementation on PR #275. Generated cinematic supermarket image is not yet integrated as a repo asset. Check exact-head CI before reporting pass.


## Historical PS-07 continuation handoff — 2026-12-03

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

 
## Historical PS-07 handoff — Login completion only (2026-12-03)
 
PR #275 has already merged into `main` at `a61a740389f65b81353ef91862e1eb4d1a936505`. Continue only on `feat/ps-07-login-finish` under Draft PR #276: https://github.com/banjk124-hub/retailos-home/pull/276. The earlier instruction to keep PR #275 Draft/Open is superseded by the actual GitHub merge state; do not attempt to rewrite or reverse that merge.
 
**Do not begin Home.** Login remains the only active page until the owner accepts the rendered result. CI #2609 passed the prior cleanup head, but the follow-up photo asset, Login-only disabled state and expanded tests still require exact-head CI.
 
Follow-up source changes:
- Commit the optimized local asset `src/assets/retailos-login-cinematic.webp` (480×270, ~9.5 KB) and render it as a bounded, in-flow Login Hero figure. It is supporting retail context, not a background behind copy or form.
- Replace the previous abstract SVG artwork; old `src/assets/retailos-login-art.svg` was removed.
- Login-only disabled primary action uses DS-02 neutral surface/text/border tokens and remains semantically disabled. Shared button behavior is unchanged.
- Browser tests now cover responsive asset loading/geometry, disabled action legibility, matched employee identity, session handoff without storing employee code, loading/error feedback, keyboard Help disclosure and short mobile viewport focus.
 
**Next:** open the Draft PR, inspect exact-head CI logs and artifact screenshots, fix any failure on this branch, then re-run. Review the actual rendered result across Desktop/Tablet/Mobile/short landscape. Physical iOS/Android and assistive-technology checks must not be claimed from Chromium evidence. Login exits only after exact-head CI, state/responsive/accessibility review and owner visual acceptance. Home is next only after that gate.
 
Preserve employee lookup, local authentication result semantics, session persistence (identity fields only; never persist employee code), Journey handoff, scanner/camera, Import/Export, IndexedDB and PWA lifecycle.

## AUTH domain handoff — 2026-12-14

AUTH's canonical detail is [`docs/retailos-auth/README.md`](../retailos-auth/README.md); Shared Context no longer duplicates the AUTH specification.

- PR #357 merged at `a12511119a99ccd8c8f0eb0b0dde37e1e921fc91`; exact-head CI #3654 and post-merge CI #3655 passed.
- Auth Worker DEV deployment #25 succeeded and `/ready` passed.
- Supabase DEV migration `20261214080000` is applied; live RPC definitions and grants were verified.
- Actual employee first-login/password-change runtime acceptance remains open.
- AUTH-FINDING-001: Worker and PWA special-character allowlists differ. Next code PR must reconcile the canonical policy across UI, Worker, tests and Supabase settings.
- Keep strict `retailos_is_session_live` for operational access. Only `/auth/change-password` uses the scoped password-change RPC.
