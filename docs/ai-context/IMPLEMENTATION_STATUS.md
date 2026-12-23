# Current implementation status — repository-wide snapshot (2026-12-19)

**Verified DEV runtime baseline:** `b589434efea7dbcbd5f7303347c3936d5187a82e` (PR #391 merge; exact base SHA of PR #392).  
**Exact-baseline RetailOS CI:** run `50361375447` — SUCCESS on the exact runtime baseline.  
**Recovery:** PR #392 post-merge state remains preserved on `recovery/backup-main-after-pr392-2026-12-19` at `37100a4f8657a81efbf77ab4b5b697bf714aacbb`; current DEV `main` is at the PR #392 base.  
**Detailed evidence:** [Phase 0–1 baseline and ED/PCR-01 reconciliation](./RECOVERY_PHASE_00_01_BASELINE_AND_RECONCILIATION.md).  
**Phase 2A source/platform audit:** [Forensic Platform & Runtime Audit](./PHASE_02_FORENSIC_PLATFORM_RUNTIME_AUDIT.md). **Phase 2B:** DisplayHamperWorkspace now owns state/business logic while DisplayHamperPresentation owns the unchanged JSX; Desktop/Mobile entry points select a shared compatibility renderer. Seeded Chromium journeys, Scanner Escape regression, Desktop → Mobile → Desktop state continuity, eight-viewport geometry and 16 screenshot/geometry parity comparisons passed exact-head CI run 50448093457 on 46cef37. No CSS, DOM, Working State or persistence behavior changed. Independent platform compositions, snapshot-refresh, accessibility, session policy and physical-device gates remain open. See [Phase 2B report](./PHASE_02B_HAMPER_PRESENTATION_BOUNDARY.md).  
**Cloudflare Pages (historical):** Preview https://129227fd.retailos-home-eah.pages.dev was recorded for the earlier `c7b05b9` baseline; this is not a deployment claim for the restored `b589434e` runtime baseline.  
**Supabase DEV (last recorded state):** reset migration `20261217052549` was recorded; do not treat this historical status as a fresh live schema verification.  
**Production:** no schema, data or deployment change was performed in this workstream.  
**Current VS-01 runtime closure (2026-12-24):** DEV main baseline `77c7c0f0ff534b5f4af6c304c5cc93ac0feeae1a`; exact-head push CI run `51351027404` SUCCESS. PRs #420–#423 completed Search/Quick Add, Desktop Basket scroll/footer, compact collapsed Basket and unclipped elevation/Search workspace. See [VS-01 Closure](../seasonal/hamper/VS-01-CLOSURE.md), [ED Detail/Basket lifecycle reconciliation](../seasonal/hamper/ED-RECON-01-DETAIL-BASKET-LIFECYCLE.md) §10 and [Phase 2E current runtime](./PHASE_02E_PLATFORM_COMPOSITION_AND_RENDERING_ARCHITECTURE.md) §10. Physical-device, Tablet and comprehensive assistive-technology acceptance are not claimed by Chromium CI.

**Authority:** repository-wide summary; active domain trees own detailed implementation state and acceptance.

> **Historical-section rule:** dated records below preserve earlier baselines. Treat them as historical unless reverified against current main.

## Historical Hamper Kit rebuild snapshot — 2026-12-17

- PR #371 clean-slated the former Hamper implementation and DEV feature schema. PR #375 merged only a static Hamper Kit entry Spotlight; main CI run 49989116714 passed on d5851db6043f1f8f7528fda0532413ecf3bbf945.
- The current owner-confirmed product model has three peer capabilities: ready-made supplied kits, independently picked display Hampers and customer-order Hampers. The lower picked list is a committed output of Display + Customer only.
- Pre-commit work is transient local Working State, not a user-managed Draft business entity. Only authoritative successful commit creates a shared Hamper.
- HMP-RD-04 Architecture Gate and slice-specific blockers are recorded in `docs/seasonal/hamper/HMP-RD-04-ARCHITECTURE-GATE.md`; the documentation workstream is PR #376. VS-00 and safe non-monetary Display discovery may proceed after view-level ED specification. Price-dependent commit, Customer PII persistence and Supabase writes remain blocked. No Hamper runtime, feature cache, replacement Supabase schema/RPC, Realtime consumer or ready-made feed is implemented.
- Do not resume legacy VS-01/VS-02, Draft Library, old IndexedDB stores or historical Hamper migrations as current implementation instructions. See docs/seasonal/hamper/ROADMAP.md for the new sequence.

## Current AUTH platform role

AUTH is supporting employee identity/session across devices and protection of app/data boundaries. Each device has its own session. AUTH is not the current business workstream and does not define feature-level business permissions. Details remain in [AUTH technical tree](../retailos-auth/README.md).


# Historical implementation snapshot — 2026-12-05 (PS-08 Home Experience active)

**Repository:** `banjk124-hub/retailos-home`  
**Verified DEV main:** `7ec7d5232482ba4a21855694bd91e8afda10b3b1` (PR #290 / DS-03E merge)  
**Latest merged Design System work:** PR #290 — DS-03E Feature Color Migration. DS-00 through DS-03E are merged.  
**Post-merge CI:** RetailOS CI #2843 / run `47475653275` succeeded on the merge commit; the reported job completed TypeScript and production builds. This is not physical-device or full visual acceptance.  
**Current active workstream:** PS-08 Authenticated Home, branch `feat/ps-08-home-experience`, based on the verified main commit above. The branch currently contains owner-direction and Home source-audit documentation; no Home runtime redesign is yet claimed.  
**Owner execution authority:** screen-by-screen DS + PS redesign; flatten obsolete presentation layers before replacing them; CSS, component structure, layout, navigation/interaction triggers and assets may be changed where evidence supports it. Preserve business semantics and protected data, identity, persistence/offline, scanner-engine/camera, Import/Export and PWA contracts.  
**Home static source audit:** completed and recorded in `PS_08_HOME_SOURCE_AUDIT.md`. The four ordered Home stylesheets total 72,630 source bytes; the cascade also crosses `theme.css`, `responsive.css`, `mobile-tuning.css`, `native-experience.css` and `adaptive-appearance.css`. Home controller/Library/Shell ownership and the global-selector boundary are mapped. Property-level computed-style/CDP winner evidence remains pending. The current composition contains source-backed notices, module readiness, employee/department context and calendar; Activity is only a placeholder. No unsupported KPI or fabricated activity is permitted.  
**Outstanding evidence:** property-level Home CSSOM/CDP matched-rule baseline, Desktop/Mobile browser captures and runtime interactions, then Android/physical-device acceptance. No source migration or visual acceptance is claimed by the static audit. No merge, deployment or departmental Production promotion is included.  
**Historical records:** dated sections below retain their original baselines and evidence; they are not current-main claims unless explicitly reverified.

**Owner art-direction decision (2026-12-03, PR #275 branch):** Contextual approved as primary; Quiet is selective for data-heavy workspaces; Command density is selective for frequent Desktop tasks. Owner requests restrained cinematic supermarket imagery, DS-02 semantic palette, DS-01 Be Vietnam Pro, coherent icon/component grammar and soft performant Apple-like motion. Avoid heavy blur/glass, excessive decoration and unapproved palette/font additions. This is art-direction approval, not PS-08 production authorization.

## Data processing presentation contract — PCR-01 v1.1

- Owner direction incorporated into PR #323: Snapshot synchronization, Shared Cache writes, feature dependency scheduling and Feature Cache calculations are silent background processing.
- No employee-facing data update/loading/progress UI, sync toast/badge/banner, manual acknowledgement or wait state.
- Keep last-known-good content usable; atomically replace each completed output independently; preserve active Working State.
- PCR-01 is updated to v1.1 with AC-13..AC-17. This is a documentation contract; runtime conformance remains to be implemented/verified.
- Application Release Lifecycle remains separate in PWA_RUNTIME_RELEASE.md; its consent/progress/activation experience must not be reused for data refresh.

## Data architecture review — SL-01 to SL-07

**Documentation review:** merged via PR #323 at `87eee68e48ef7e1e1183553b671d1163aeadb695` (documentation-only). Canonical domain tree: `docs/retailos-data/`.

- Added `LIFECYCLE.md` with reviewed SL-01 Cloud Release Discovery, SL-02 Resumable Transfer, SL-03 Shared Cache Commit/Acknowledgement, SL-04 Feature Dependency Registry, SL-05 Multi-output Feature Cache, SL-06 Manifest Data Classes and SL-07 Performance/PCR-01 acceptance.
- Reconciled `SYSTEM.md`, `DATA_MAP.md`, `OPERATIONS.md` and `README.md`; routed `PROJECT_MAP.md` and `INDEX.md` to the dedicated data tree.
- Source audit on merged `main` confirmed persistent app-level WebSocket/reconnect; Worker Durable Object stores latestRelease but had no authenticated HTTP discovery endpoint.
- PR #322 is not the accepted implementation baseline: its cache-complete short-circuit suppresses latest-release discovery and can leave stale data undetected.
- MAIN's authenticated WebSocket/latest-on-connect/broadcast/reconnect is the DP-01 baseline. PR #324's HTTP latest-discovery replacement is being removed; exact-head CI and DEV runtime must be rechecked after restoration.
- DP-02 durable per-dataset transfer journal/resume, generalized manifest/schema contract, and full DEV runtime verification remain open. Device acknowledgement is optional pending a concrete operational requirement. Feature scheduler/multi-output coordinator are not Data Platform requirements. Web Push is deferred.
- PR #323 was documentation-only; PR #324 is being corrected to restore MAIN runtime/Worker behavior and update technical documentation; no deployment or Production change is included.

## PS-07 current evaluation checkpoint — 2026-12-03 (PR #275 branch)

- PR #275 / `design/ps-07-source-audit` is Draft/Open; latest evaluation documentation commit is being validated by CI.
- P07-A source audit, P07-B Chromium production baseline, P07-C static feature/overlay trace and P07-D isolated prototype are complete for their documented scopes.
- P07-E comparative engineering evaluation is recorded in `PS_07_RUNTIME_PROTOTYPE_EVALUATION.md` §12. CI #2586 on HEAD `6d3ad51329faf0403910fa04881974bfa2b3575f`: production browser 27/27, prototype contracts 17/17, isolated prototype browser 6/6; bundle entrypoint/aggregate raw unchanged and aggregate gzip +1 byte.
- Direction recommendation: Contextual primary; Quiet for data-heavy workspace restraint; Command selectively for frequent Desktop operations; Editorial not default Home.
- P07-E field-validation gaps remain: Import rollback/recovery/export gating; keyboard/focus/contrast/screen-reader review; physical iPhone/Android; representative-user task observation; runtime performance profiling. These are not waived.
- P07-F owner review is pending. PS-08 production migration is not authorized. No production source/runtime changes are part of PR #275.

## Design Intelligence / ED + PCR-01 knowledge — 2026-12-14

- PR #359 merged into DEV main at `5c7761e3f0affded8a608a1575df7a292c5da931`; Design Intelligence knowledge and the experience-research Skill are available.
- Added the Design Intelligence knowledge area: source catalog, research protocol, original pattern library, whole-product visual-language governance and provenance/adoption controls.
- Added `retailos-experience-research` TASK Skill and integrated it into AGENTS, Product Skill, AI capability routing/evaluation, INDEX, Documentation Catalog/Authority, Technology Radar, Knowledge Preservation Map and AI Changelog.
- Extended ED initialization so every new capability is framed from business description, with Page/Tab/View/Overlay, landing/entry/exit/back, transitions, controls, interactions, feedback, visual language and platform behavior assessed early.
- Extended PCR-01 only with a mandatory applicability intake. Its existing full data/business-clock contract, acceptance criteria and Feature continuity rules remain intact. Non-data slices explicitly record not-applicable rather than inventing data work.
- Whole-product coherence is documented as identity/semantic/craft continuity without requiring identical components. Feature-local composition, surface/material, iconography, motion, shader/VFX and engine choices remain valid.
- Scope is documentation/AI Skill only. No application source, runtime, dependency, data contract implementation, Worker, Supabase, ETL or deployment changed.
- Exact-head CI, Markdown/link validation and owner review are pending. Do not report this workstream as merged or runtime-accepted.


## Current whole-application state

**PS-06A–D checkpoint (documentation branch, not yet merged):** A1–A5 audit, B0–B7 creative exploration, C0–C10 representative Page blueprints and D0–D8 cross-page coherence/migration planning are documented in `PS_06_PAGE_WORKFLOW_PRESENTATION.md`. Contextual Retail Workspace remains recommended but not owner-approved. No runtime prototype, computed-style/runtime/device validation or source migration is claimed.

| Area | Current state | Next handling |
|---|---|---|
| Application foundation / PWA | Existing React + TypeScript + Vite PWA; Pages workflow remains active | Preserve current runtime boundaries; validate PWA behavior for relevant changes |
| Auth, employee identity and session | Existing local/front-end identity model; SRC-A identified production authorization limitations | Treat as a production-readiness concern before sensitive/controlled data |
| Shell, platform presentation and Module Library | SH-01 and UI-04 work merged; Desktop/Mobile capability policy is documented | Continue experience work by user workflow, not broad shell rewrite |
| Presentation System | PS-01–PS-04 integrated into `main`; PS-05 and PS-06A1–A5/06B/06C/06D are documented on PR #274 branch | Next: PS-06E owner decision package; PS-07 runtime prototype and PS-08 controlled migration remain later gates |
| Design System | DS-00 through DS-03B/03C are the current foundation; implementation work is paused at DS-03 while PS defines page/workflow direction. | Resume DS after PS design decisions identify concrete token, color, typography or theme gaps; do not continue isolated DS work ahead of page-level evidence. |
| Journey / navigation / transition | JRN-06A–06D merged; current global contract principle: Pages own business/data logic, System owns navigation, exit orchestration and motion | JRN-06E system contract/documentation remains the next Journey closeout, coordinated with global docs |
| Scanner / camera | SC-00–SC-05 stabilization remains closed; shared camera capability policy is documented | Reopen only for reproducible defect, measured bottleneck or new requirement |
| Stocktake core | Existing feature and persistence boundaries remain protected | No change implied by Stocktake Import work |
| Stocktake Import / Xuất file | PRs #259–#261 merged; parser compatibility and recoverable excluded rows implemented | Complete real-workbook, history, TXT/ZIP parity and device acceptance where needed |
| Snapshot / cache / remote data | Existing snapshot/cache boundary; SRC-A found sync callsite/auth gaps | Revisit only for datasets that actually require cloud distribution |
| Offline/local persistence | IndexedDB and browser-local workflows remain part of the app | Preserve local-first behavior; no blanket cloud/database migration approved |
| Overlay / accessibility | Existing local overlay and scroll-lock patterns; SRC-A identified inconsistent focus/overlay behavior | Targeted audit and WCAG/keyboard validation before shared framework changes |
| Performance / bundle / device | CI/build evidence exists; physical iOS/Android and low-end acceptance is separate | Validate affected contexts; do not infer device success from Chromium CI |
| Harness Engineering | Documentation/policy baseline and HARNESS-A read-only audit exist; no repository-owned agent runtime or automated Harness runner | Reconcile HAR findings against current app-wide docs, then design HA-00 target architecture |
| Documentation / Knowledge | Repository/knowledge reconciliation merged in PR #263 at `13e810f` | Keep current status, roadmap, handoff and INDEX synchronized with live main |

## Cross-app risk and acceptance register

The following SRC-A items are historical audit findings from their recorded source baseline, not assertions that each condition still exists on current `main`. They have not all been revalidated against the current source. Treat each as an investigation candidate until the exact path is re-inspected and the behavior is reproduced or otherwise evidenced.

- **Production authorization:** SRC-A raised a concern that local employee directory/localStorage is not equivalent to server-enforced authorization. Revalidate current identity and access paths before controlled production data is exposed.
- **Local persistence integrity:** SRC-A raised transaction and cross-tab sequencing concerns. Revalidate current write paths and reproduce a race before describing it as a current defect.
- **Workbook resource safety:** SRC-A observed browser-main-thread ZIP/XML parsing. Re-measure current parser behavior, malformed-file handling and low-end-device limits.
- **Journey liveness:** SRC-A identified a theoretical safe-exit wait that could remain pending; no reproduced hang was established in that audit. Reproduce before classifying as a defect.
- **Overlay accessibility:** SRC-A noted focus/stack ownership was not globally unified at its baseline. Recheck current overlay consumers and keyboard/screen-reader behavior before standardizing.
- **Cloud distribution:** decide per workflow whether local-only, eventual-sync or realtime behavior is required; no universal sync requirement is implied.
- **Physical-device acceptance:** iOS Safari/PWA, Android Chrome/PWA and low/mid-tier device evidence remains distinct from desktop browser CI.
- **Harness governance:** written approval rules need matching GitHub/provider permission enforcement; prose alone is not a security boundary.

## Current workstream sequence

1. Repository-wide documentation reconciliation merged in PR #263 at `13e810f`; keep status/handoff aligned with live main.
2. DS-00 merged in PR #264; DS-01 merged in PR #265 at `2a77ae9`. Exact-head CI #2455 passed. The owner accepts the Typography Specimen without manual inspection. Manual cold/warm offline and physical-device visual evidence remain unverified and are not represented as completed.
3. DS-02 is merged in PR #266 at `681ae80a5ec8740f8a969e10f67eacb5099b6b56`. Exact-merge CI #2500 / run `46887774988` passed (27/27 Playwright tests); Pages deployment #256 / run `46887774905` passed. The merge includes the Light/Dark/Hybrid semantic token foundation and first Home/Shell/Login/Settings migration wave. The application still forces Light at runtime; Scanner Preferences and other feature consumers, chart/data roles, residual literal inventory, browser visual/compositing QA and physical-device QA remain open. Bundle baseline comparison was skipped in the push workflow. DS-03A is the current documentation-only reconciliation phase; Dark runtime activation remains gated pending feature migration and Settings/runtime review.
4. Continue HARNESS-A from HA-00 architecture blueprint as a parallel engineering workstream, not as a prerequisite that blocks app development.
5. Resume JRN-06E and other domain closeouts only where they add concrete app-wide value; do not treat one module as the entire roadmap.
6. Plan the separate Local-first Data Architecture and production authorization workstreams before adopting cloud services or changing persistence contracts.

---



**Repository:** `banjk124-hub/retailos-home`  
**Verified branch:** `main`  
**Verified main baseline:** `7e4e0d11fc3abdb5995fdde050eb407e95031197`  
**Latest merged Journey integration:** PR #256, merge commit `7e4e0d11fc3abdb5995fdde050eb407e95031197`.  
**Exact-head CI:** RetailOS CI #2359 / run `46273329925` passed on PR head `c865ef60c587acf7caadc929081901efe1fcb09a`.  
**Post-merge main CI:** RetailOS CI #2360 / run `46273811366` passed on the verified main HEAD.  
**Repository governance observation:** GitHub branch metadata reports `main` as unprotected (`protected: false`). Repository ruleset enforcement was not independently verified through the available repository interface; treat branch governance as a review item rather than claiming no required checks exist. DOC-A does not change branch protection or rulesets.

**Open documentation change:** PR #257 (branch `docs/doc-a-knowledge-integrity`) contains DOC-A1–DOC-A5 and is not merged. Check the PR's latest GitHub Actions status for the exact current head and validation result; intermediate runs may be cancelled when the documentation branch advances.

This is the current verified repository snapshot. Older dated phase sections below preserve their original evidence and must be interpreted as historical checkpoints, not as a competing current status. Physical iOS/Android and low-end-device acceptance remains unverified wherever the relevant acceptance records say so. Merge, deployment and production transfer remain separate approval gates.

## Owner direction and governance

- No global visual language is selected. Creative decisions remain experience-specific and require owner approval before substantial implementation.
- Cross-platform policy is canonical in DECISIONS.md PD-007/PD-008 and ARCHITECTURE.md ADR-030. The owner-confirmed matrix is in `PLATFORM_CAPABILITY_MATRIX.md`: nine Home workflows shared Desktop/Mobile; camera scanner and camera-only presentation Mobile-only; manual lookup shared; Tablet review-required.
- Merge, deployment and production transfer are separate approval gates.

## Verified merged work

| Work | State | Evidence |
|---|---|---|
| UI-03 CSS consolidation | PR #180 merged | Merge commit `7b679da9bbd3b3a21b50711a8b56be8ca14e2e54`; final docs CI #1817 passed |
| UI-04 initial presentation slices | PR #181 merged | Merge commit `e58bce634b9ff67e95250d36c8653593680463e9` |
| AUDIT-02 ownership implementation | PR #184 merged | Verified PR metadata |
| AUDIT-03 CSS & Design Foundation audit | PR #185 merged | Static audit only; no source implementation |
| Cross-platform governance | PR #186 merged | Merge commit `01c814e546688595d2796c70bd72df228047e5e8` |
| PA-02 capability matrix | PR #187 merged | Merge commit `ae0ee4cde5ce8ccd160b77cf5198dbb103b82b45` |
| UI-04D Stocktake presentation | PR #189 merged | Merge commit `e88ae240959a8deea85aee2fd2992d40563ad365`; CI #1877 passed |
| UI-04E Stocktake Import presentation | PR #190 merged | Merge commit `38192b2ce1c426edd6285594a57a2c2970bc14ee`; CI #1902 passed |
| UI-04F cross-feature closure | PR #191 merged | Merge commit `6925cf968ea2b9c37377856abaf4c4a2ca6785a0`; exact-head CI #1909 passed |
| SH-01B/C/D authenticated shell and platform roots | PR #193 merged | Merge commit `58d478cf6e8d6e5277c7ca2b60b274731670dfd0`; exact-head CI #1948 passed on `3381cdf9c79521f29641ab41ef95b60033d9169a`; 10 Playwright tests passed |
| Mobile-only camera capability enforcement across Home and Stocktake | PR #195 merged | Merge commit `a64a49fe516b03cc7c8641a6e23c54a3391a6887`; exact-head CI #1968 passed on `ed466383ceaad2d619fd7e99932e65ebf23e311c`; preflight, TypeScript, production/Pages builds, bundle comparison and Playwright responsive/runtime evidence passed |
| PCM-01–06 Platform Capability Matrix reconciliation | PR #196 merged | Merge commit `adc2ec310c46f3f050b2af81b02ba622e8dc18b3`; documentation-only reconciliation of platform policy and status references |
| CSS-01C Login legacy CSS retirement | PR #198 merged | Merge commit `ec10d1ceaa05ff95a232d3ad276866b63e612282`; first bounded retirement in `mobile-tuning.css` |
| CSS-01C remaining Login responsive retirement | PR #199 merged | Merge commit `2c2a5b60e87c05b06153fb534a0a4bbdc5c77e5`; removed legacy Login rules from `responsive.css` and obsolete `.login-identity-dock` cluster; exact-head CI #1985 passed on `e1e84f55829d374d676233ebefeff97dc72c3863` |
| CSS-01C orphan keyframe cleanup | PR #200 merged | Merge commit `b0b36487c27239fa283b380767e43ec4092f928f`; removed orphan Login keyframes and refreshed CSS status documentation |
| CSS-01C first mobile navigation legacy slice | PR #201 merged | Merge commit `7e787576d2ad1013eb2e2e8f0cbed3efd7d3d02f`; exact-head CI #1990 passed on `88fee8c6ca6374941bc5d47a57a9291547c986e5` |
| AUDIT-03E CSS ownership closure | PR #209 merged | Merge commit `dc952b3204d7d7eaf53b82f805218e56f7ea2562`; documentation-only; CI #2025 evidence and Build & Deploy #200 were verified on its pre-merge baseline; physical iOS/Android acceptance remains pending |
| CSS-01C closeout | PR #202 closed unmerged | No source changes accepted; remaining `.mobile-nav` groups intentionally retained because safe grouped-selector isolation was not demonstrated |
| JRN-02 Persistent Shell navigation | PR #212 merged | Runtime merge `b958d9033d8f5c1f7a0a48844bde1a9909ca66de`; exact-head CI #2047 and main CI #2048 passed; 15 Playwright tests passed; Pages deployments #204 and #205 succeeded |
| JRN-03C Stocktake Import Page | PR #217 merged | Merge `9e1c999bd27ab280e00cb1143b68f0865829c0f7`; guarded lazy Page; feature data/parser/history/export contracts retained |
| JRN-03D-A/B/C | PRs #218–220 merged | Home ownership audit, targeted contracts and integrated browser journey QA |
| JRN-03D-D1 scanner handoff | PR #221 merged | Merge `575e5e3d58da50d2561262b715e69951c78f9712`; one-shot camera handoff and bounded close fallback |
| JRN-03D-D2 Mobile shortcuts | PR #222 merged | Merge `8247f76a98d4977bcca7489b7e0fa344a0012ad5`; Shell-owned Home/Module Library shortcuts |
| JRN-03D-D3 Module Library | PR #223 merged | Merge `fa85395acfb9c949771114cb9106bd0d827623fe`; Shell-owned grouped/searchable Library |
| UX-01 Module Library refinement | PR #224 merged | Merge `f8a3c511fcc9d7575b4da4b5f839d8eeee846c99`; Mobile layout refinement, Journey contracts preserved |
| Desktop Module Library tree | PR #225 merged | Merge commit `bb38e04d3cfe106cb6ddf1f7774a772596ce62ac`; current behavior must be verified from main source for follow-up changes |

## Open work and acceptance gates

### Platform experience
- **SH-01:** implementation and automated integration closure are merged. PR #195 subsequently closed the Stocktake camera policy enforcement gap. See `SH-01_SHELL_PRESENTATION_OWNERSHIP.md` and `PLATFORM_CAPABILITY_MATRIX.md`.
- **PW-01:** physical iOS/iPadOS and Android installed-PWA validation is deferred by owner, not passed or complete. Browser emulation is not device acceptance.
- **CSS-01:** CSS-01A/B complete; CSS-01C closed after the bounded PR #198/#199 Login retirements, PR #200 orphan-keyframe cleanup and PR #201 first mobile-navigation legacy slice. CSS-01D exact-head automated/browser regression passed on PR #199 (CI #1985) and PR #201 (CI #1990). Remaining `.mobile-nav` declaration groups are intentionally retained as documented cleanup debt; PR #202 was closed unmerged with no source changes. AUDIT-03E CSS ownership closure is recorded in `AUDIT_03E_CSS_OWNERSHIP_CLOSURE.md` and merged through PR #209. No broad selector rewrite was justified; physical iOS/Android acceptance remains pending. See `AUDIT_03E_CSS_OWNERSHIP_CLOSURE.md` and `CSS_01_CSS_OWNERSHIP_MIGRATION.md`.
- **AUDIT-03A:** production CSS delivery/bundle baseline is proposed; implementation has not started.

### UI-04
UI-04A–F are merged. The canonical phase record is `UI_UX_PHASE_04_FEATURE_PRESENTATION.md`. Physical-device acceptance remains a separate gate where specified.

## Experience and Journey workstream

**JRN-05A — Application Journey source audit: complete (documentation-only).** Source audit at main baseline `6f3ee077e4a4b45af47b4490aa32a93ef639c59f`; specialist report: `JRN_05A_APPLICATION_JOURNEY_AUDIT.md`. Confirmed App auth journey and authenticated Page stack are separate; Shell persists across Page changes; Home/Stocktake/Import paths and their guards are mapped. Key findings: Logout bypasses the active Journey Exit Guard; Page direction is recorded but ActivePageHost has no coordinated Page Exit/Enter choreography; Logout timing/CSS ownership is split across App, Shell, `theme.css` and `native-experience.css`. No runtime source changed. Next: JRN-05B global Entry/Exit contract.


**JRN-01 through JRN-03D core ownership/lifecycle scope — complete on main.** The authenticated Shell persists across Page changes; JourneyController owns typed destination navigation and active Exit Guard coordination; ActivePageHost mounts the active lazy Page. Home remains a Page and only launches ready Feature Pages. Stocktake and Stocktake Import are separate Feature Pages; their coordinators retain business state, persistence, resource lifecycle, PWA update blockers and Exit Guards. Shell owns active navigation rendering, Feature Page shortcuts and Module Library. Desktop opens the Library as a Dock-connected group/tree flyout; Mobile retains its full-height group/module workspace.

- JRN-01 PR #211; JRN-02 PR #212; JRN-03A PR #215; JRN-03B PR #216; JRN-03C PR #217.
- JRN-03D-A/B/C PRs #218–220: ownership audit, contract coverage and integrated browser QA.
- JRN-03D-D1/D2/D3 PRs #221–223: scanner handoff, Mobile Feature shortcuts and Shell Module Library.
- UX-01 PR #224 refined the Module Library. Current main: `f8a3c511fcc9d7575b4da4b5f839d8eeee846c99`.
- Main CI #2150 and Pages Build & Deploy #216 passed on this baseline.

**Deferred / not implemented**
- D4 Page Snapshot/Restore is postponed. No Page capture/restore, keep-alive cache, snapshot store or generic Page-state persistence was introduced. Reconsider only after source-of-truth, freshness/version, invalidation and data reconciliation rules are defined and testable.
- D5 overlay visual consistency is a separate UX follow-up, not part of the completed ownership/lifecycle scope.
- Physical iOS/iPadOS and Android device acceptance remains separate; browser QA does not certify physical devices.

Home's typed Module Library launcher and ephemeral Home return context (section/search/scroll only) are intentional. Journey stack is navigation context, not business persistence. JRN-04 Global Quick Actions, shared System Data contracts and broader Experience System work remain separate future work.

## Protected technical boundaries

Preserve auth/session and employee identity, stable module/workflow IDs, snapshot/cache/offline truth, scanner engine/camera lifecycle, Stocktake persistence/revisions/history/export, Stocktake Import parsing/precision/conflicts/dirty edits/persistence/output, overlay focus/body-scroll-lock, PWA update consent/staging/integrity/activation/boot-health/rollback, Vite Pages base path and lazy-loading. Scanner stabilization SC-00–SC-05 remains closed unless a reproducible defect, measured bottleneck or new requirement appears.

## Evidence classification

- PR #193 and PR #195 merge states and merge commits were verified from GitHub repository state.
- Exact PR-head CI #1948 succeeded on `3381cdf9c79521f29641ab41ef95b60033d9169a`: preflight, TypeScript, production/Pages build, bundle comparison and 10 Playwright tests.
- Exact PR-head CI #1968 succeeded on `ed466383ceaad2d619fd7e99932e65ebf23e311c`: preflight, TypeScript, production/Pages builds, bundle comparison and Playwright responsive/runtime evidence.
- Exact PR #199 head CI #1985 passed preflight, TypeScript, production/Pages build, PR-base bundle comparison and Playwright responsive/runtime evidence.
- Exact PR #201 head CI #1990 passed; no merge/deployment or physical-device acceptance is inferred from this result.
- Post-merge Pages deployment is confirmed: deployment #204 followed JRN-02 and deployment #205 followed the documentation closeout; both succeeded. Physical-device QA remains unclaimed and PW-01 remains deferred.


## JRN-05B — Source Audit & Lifecycle Contract (2026-11-29)

**Status:** Documentation contract complete; runtime not implemented.  
**Baseline:** `main` `63c6b8f43616ae1f477e4307cec84f914ac3bcf1`.  
**Canonical report:** `JRN_05B_PAGE_TRANSITION_LIFECYCLE_CONTRACT.md`.

Verified:
- PR #230 is merged; current main baseline is its merge commit `63c6b8f43616ae1f477e4307cec84f914ac3bcf1`.
- PR #229 remains open on the pre-PR-230 baseline and is not the source baseline for JRN-05B.
- Navigation triggers and callbacks are mapped for Home → Feature, Feature → Home, Feature → Feature, Mobile popToHome, Unavailable Page fallback and Logout.
- ActivePageHost currently renders one Page; JourneyController has no transition transaction and a single Exit Guard registration.
- Stocktake and Stocktake Import own their guards and feature resource/persistence behavior.
- Home currently has no registered Exit Guard. The Home Logout callback is App-direct; Feature Pages do not currently expose Logout. The external-exit handshake is a future-proof ownership requirement.
- A bounded Page overlap requires destination/instance-scoped guard ownership, host readiness/completion signals, and abort/recovery handling.

**Not delivered in JRN-05B:** runtime transition, CSS/motion changes, guard registry changes, Logout runtime change, automated transition tests, deployment or physical-device QA.

**Next gate:** JRN-05C runtime implementation under the contract. Preserve App auth ownership, feature-owned business rules, persistent Shell, Page registry, HomeReturnContext and the explicit D4 Page Snapshot/Restore deferral.


## JRN-05C — Runtime Lifecycle Implementation

**Status:** Automated validation PASS on PR #232 / CI #2263 (run `46214164899`); PR ready for squash merge. Physical iOS Safari and Android Chrome acceptance remains pending.  
**Branch:** `feat/jrn-05c-runtime-page-lifecycle`.  
**Baseline:** `bcd375dbf7988a7ddebeb23fe631a3f41dba153e`.  
**Report:** `JRN_05C_RUNTIME_LIFECYCLE_IMPLEMENTATION.md`.

- Replaced immediate destination commit and single-slot Exit Guard with transaction phases and Page-instance-scoped guard registrations.
- Replaced the single Shell navigation registration with a Page-instance map; incoming navigation intent is staged and only the committed Page's model is rendered.
- ActivePageHost now stages and retains incoming/outgoing Pages, uses keyed instance promotion, and acknowledges completion/abort.
- Target lazy failure and 20-second readiness timeout abort without destroying the source Page.
- Home scroll/section/state restore is deferred until the Home Page is promoted.
- Full-motion Page transition is 260 ms; Reduced Motion is 180 ms opacity-only.
- Logout stays Home-only with no Journey Exit Guard; App/CSS timing is aligned to 360/180 ms.
- Existing feature-owned guards, scanner/camera lifecycle, IndexedDB/local persistence, PWA update blockers, Shell navigation, HomeReturnContext and shared AppErrorBoundary boot reporting are preserved.

- Feature destinations reset window scroll to the top after commit; Home restoration remains driven by HomeReturnContext, including a saved zero position.
- During overlap, outgoing/incoming surfaces share a grid cell that retains the maximum Page content height; horizontal transform overflow is clipped. This avoids scroll clamping and horizontal page overflow before commit.

**Automated validation:** PASS on PR #232 / CI #2263 (run `46214164899`): preflight, TypeScript, production + Pages builds, bundle comparison and Playwright 24/24. PR #232 is merged to main. Physical iOS Safari and Android Chrome acceptance remains pending; browser CI does not certify physical devices.


## Latest Journey status — 2026-11-29

**JRN-05C is merged and automated validation passed.** PR #232 merged to main at `a7d59a00d7560f0cec40055e4e670c0283561430`. Exact-head CI #2267 / run `46214500289` passed on PR head `1ad5895b76bcf6485601c48471c14447da080bc2`, including preflight, TypeScript, production and Pages builds, bundle comparison and Playwright 24/24. Physical iOS Safari and Android Chrome acceptance remains a separate, unverified gate. The non-blocking esbuild CSS warning was present in both baseline and PR builds.

JRN-05C implementation ownership now includes JourneyController prepare/transition/complete/abort transactions, Page-instance Exit Guard registrations, ActivePageHost outgoing/incoming lifecycle, bounded target preparation and abort recovery, and Page-instance Shell navigation registrations. Existing feature-owned guard decisions, business state, persistence, camera/resource lifecycle and PWA blockers remain feature-owned. JRN-06A confirmed that Logout remains App-owned and currently bypasses Journey; JRN-06B must add an external-exit handshake while keeping authentication/session ownership in App.

**JRN-06A–JRN-06D are complete on main.** PR #256 adds integration regression coverage and merged at `7e4e0d11fc3abdb5995fdde050eb407e95031197`. Exact-head CI #2359 / run `46273329925` passed on `c865ef60c587acf7caadc929081901efe1fcb09a`; post-merge main CI #2360 and Pages deployment #248 also passed. See `JRN_06D_INTEGRATION_REGRESSION.md`. **Next Journey phase: JRN-06E — System Contract & Documentation.** Physical-device and low-end frame-time acceptance remain unverified.

Owner-approved architecture principle: **Pages own data and business logic; System owns navigation, exit-confirmation orchestration and transition motion.** Reuse existing Journey/Guard/Overlay foundations where valid; replace superseded mechanisms instead of layering duplicates. The ALLOW path must proceed immediately without overlay, artificial loading or an avoidable async pause; CONFIRM and BLOCK remain distinct outcomes.


## JRN-06A source audit — complete (2026-11-29)

**Report:** [JRN_06A_SOURCE_AUDIT.md](./JRN_06A_SOURCE_AUDIT.md).

Key verified findings:
- JRN-05C transaction lifecycle and Page-instance Exit Guard registry are already implemented and must be reused.
- The current Guard type contains allow or block with wait/confirm/stay resolution, but JourneyController handles only allow and wait; confirm/stay return false. The runtime test explicitly expects block/confirm to remain blocked.
- Stocktake and Stocktake Import each call browser-native window.confirm() from their own Exit Guard for discard-risk state. These are the two Page-exit prompts to replace with one System confirmation; their feature-owned dirty-state evaluation remains local.
- Workflow confirmations (zone replacement, clear data, pending import review, new session, clear history, row delete/export) remain feature-owned. PWA update blockers remain separate.
- Shared bodyScrollLock exists; a reusable overlay stack/focus-trap manager and shared exit-confirmation surface do not.
- App-owned Logout bypasses Journey; reconcile through an external-exit handshake while App retains auth/session ownership.
- Page direction/overlap lifecycle exists; Page CSS currently uses opacity/translate only, without Motion Blur. No external isNavigating UI consumer was found; no-dirty frame-time profiling remains open.

Audit-only phase. Runtime implementation followed in JRN-06B; see the implementation closeout below. Physical-device and frame-time acceptance remain unverified.

## JRN-06B — Unified Exit Confirmation — complete (2026-11-29)

**PR:** #237 — [feat(jrn): implement JRN-06B unified exit confirmation](https://github.com/banjk124-hub/retailos-home/pull/237)  
**Merge commit:** `8ee8d4962e6d66ce1deaabfc87d9a03b09d6b71c`  
**Exact-head CI:** run `46224153811` on `ea9bee2aace46affb4cec2d23b6b4c403d3cfc51` — PASS; Playwright 24/24.

- Added first-class Exit Guard outcome `confirm`; `block` now represents only `wait | stay`.
- JourneyController retains the original navigation command, target stack, source Page instance and transaction ID while confirmation is open. Confirm resumes the same transaction; Stay preserves the source Page.
- Added System-owned `JourneyExitConfirmation` via ActivePageHost, with accessible alertdialog semantics, local focus trap, Escape/backdrop-to-Stay, reduced-motion behavior and existing reference-counted body-scroll lock.
- Replaced only the Stocktake and Stocktake Import Page-exit native prompts. Feature-owned workflow confirmations and PWA update blockers remain unchanged.
- Added App external-exit handshake for Logout without moving auth/session ownership out of App.
- No generic Overlay stack manager, second body-scroll-lock service, router, global dirty-state store or backend was added.
- Physical iOS Safari / Android Chrome acceptance and post-merge deployment verification remain separate, unverified gates.

Canonical report: [JRN_06B_IMPLEMENTATION.md](./JRN_06B_IMPLEMENTATION.md). **Next: JRN-06C — Journey Direction & Motion.**

- PS-06 visual baseline update: owner supplied ten iPhone screenshots of current RetailOS. They are current-state evidence, not the external inspiration. The accepted DS-02 palette and DS-01 Be Vietnam Pro remain the shared foundation. PS-06 is now explicitly investigating redundant canvas/background layers, nested surface framing/elevation, modal/dock composition, task-specific geometry and keyboard-open behavior. No source/runtime changes have been made; Desktop and Android visual acceptance have not been performed.


## PS-06C — Representative Page Blueprints — complete (2026-12-03)

**Canonical record:** `PS_06_PAGE_WORKFLOW_PRESENTATION.md` §C0–C10. **PR:** #274, branch `docs/ps-06-page-workflow-presentation`.

- Completed five source-grounded blueprint groups: Home + Module Library; Stocktake setup/count/review; Stocktake Import staged data workspace; Login/keyboard/identity handoff; Settings/Update Center/overlay family.
- Each records Desktop/Mobile composition, real workflow states, ownership/navigation/overlay boundaries, DS-01/DS-02 semantic roles, protected invariants and PS-07 validation requirements. Tablet remains review-required.
- Source behavior was checked against existing Page/coordinator/presentation components, module registry, PWA update surfaces, platform policy and canonical Stocktake Import contract.
- Documentation-only. No runtime/source, CSS, tokens, component, dependency, test, business logic, data contract, PWA or deployment changes. No CI run, prototype, browser/device acceptance or owner approval is claimed.
- **Next:** PS-06E owner decision package; PS-07 runtime prototype/evaluation and PS-08 controlled source migration remain separate gates.


## PS-06D — Cross-page Coherence & Migration Map — complete (2026-12-03)

**Canonical record:** `PS_06_PAGE_WORKFLOW_PRESENTATION.md` §D0–D8. **PR:** #274, branch `docs/ps-06-page-workflow-presentation`.

- Reconciled DS-01/02/03, PS-02–PS-05, Journey/Overlay, Platform Capability Matrix, CSS-01/AUDIT-03E and Component & Pattern Governance.
- Defined cross-page invariants for identity, typography, semantic color, geometry/density, surfaces/effects and interaction continuity without prescribing a universal Page template.
- Distinguished shared foundations, Shell/platform responsibilities and feature-owned compositions; added a component promotion gate aligned with existing governance.
- Refined 15 replacement/extension/retirement dispositions with current owners, target responsibility and proof-before-deletion criteria.
- Defined seven dependency-aware PS-08 migration waves, independent rollback and cross-platform/state/accessibility/performance regression requirements.
- Explicitly preserves CSS-01 retained-selector/cascade evidence boundaries, Stocktake/Import storage separation, Mobile-only camera policy, shared manual lookup, PWA update safety and Tablet review-required.
- Documentation/planning-only. No source/runtime, CSS, tokens, components, dependencies, tests, business/data/PWA contracts or deployment changes. No CI run, prototype, browser/device acceptance or owner approval is claimed.
- **Next:** PS-06E owner decision package → PS-07 runtime prototype/evaluation → explicit acceptance → PS-08 controlled migration.


## PS-06E — Owner Decision Package — complete (2026-12-03)

**Canonical record:** `PS_06_PAGE_WORKFLOW_PRESENTATION.md` §E0. **PR:** #274, branch `docs/ps-06-page-workflow-presentation`.

- Converted the six PS-06D §D7 open decisions into E-01–E-06 with recommended defaults, alternatives, scope boundaries and explicit PENDING owner status.
- Recommended Contextual Retail Workspace only as a PS-07 working direction proposal; it is not final art direction or owner-approved.
- Defined prototype targets: Home + Module Library, Stocktake Import and Login/Identity; Stocktake capture and Settings/Update are focused regression probes.
- Defined measurable evaluation across task completion/efficiency, discoverability, legibility, responsive fit, interaction continuity, data safety, visual coherence, performance/motion and accessibility.
- Defined matched-baseline evidence requirements, Desktop/Mobile coverage, Tablet review-only boundary and five approval gates separating direction, prototype, evaluation, migration and completion.
- Owner decisions E-01–E-06, PS-07 authorization/evaluation and PS-08 migration authorization remain pending. No prototype, source/runtime change, CI run or browser/device acceptance is claimed.


## PS-06E owner decisions — 2026-12-03

- E-01–E-04 approved: Contextual Retail Workspace working direction; distinct but related Login/authenticated canvas treatments; Desktop rail + Mobile bottom dock; approved PS-07 prototype target set.
- E-05: PS-07 prototype/evaluation authorized. PS-08 production source migration is not authorized and requires a later explicit bounded approval.
- E-06: DS-03 remains paused; reopen only for a measured semantic gap.
- Reference IMG_1574(6).jpeg guides composition, warmth, contrast, rounded geometry and motion, not literal colors/content/layout. DS-01/DS-02 remain the foundation.
- Owner's current-app quality assessment (visually unattractive, rigid, rough, not smooth) is the PS-07 problem statement. No runtime diagnosis or implementation is claimed by this decision record.
- Next: PS-07 baseline capture, prototype, comparative evaluation and bounded migration recommendations.


## PS-07 — Runtime Prototype & Evaluation — in progress (2026-12-03)

**PR:** [#275 — feat(ps-07): audit and prototype RetailOS presentation](https://github.com/banjk124-hub/retailos-home/pull/275)  
**Branch:** `design/ps-07-source-audit`  
**Canonical report:** `PS_07_RUNTIME_PROTOTYPE_EVALUATION.md`

- PS-07A static source audit: complete.
- PS-07C feature/overlay source tracing: complete at static-source level for Home/Library, Stocktake Import, Login/Identity, Settings/Update, Journey and shared overlay contracts.
- PS-07D isolated prototype: authored at `docs/prototypes/ps-07/`, with Quiet, Contextual, Editorial and Command variants; Home/Library navigation/search, Import fixture editing, Login validation/identity simulation, Settings/Update probe, responsive layout and reduced-motion support.
- Added standalone source contract check `scripts/test-ps-07-prototype.mjs`, Playwright config/spec and existing RetailOS CI workflow `.github/workflows/ci.yml`.
- No production React/CSS/token/component/business/data/PWA/runtime/deployment source was changed.
- P07-B rendered baseline: complete from CI #2573 artifact `15687716100`. P07-D isolated prototype verification: complete for prototype scope (CI #2581, 6/6 Chromium/evidence tests; source contracts 17/17); 100-row Import fixture and four composition variants captured. P07-E visual comparison recorded in the canonical report: Contextual recommended as primary, with Quiet restraint and Command density as selective influences. Physical iPhone/Android/native keyboard, representative-user tasks, screen-reader/keyboard accessibility, full Import rollback/recovery/export gating, Journey/overlay motion and performance profiling remain open. P07-F owner acceptance remains pending.
- PS-08 production source migration remains unauthorized. Keep PR #275 Draft/Open until remaining P07-E validation and P07-F owner review are complete.


## PS-07 source implementation checkpoint — 2026-12-03

Owner has explicitly authorized direct application-source implementation on PR #275, replacing the earlier prototype-only delivery boundary. PR #275 remains Draft/Open and is the review target; no merge or deployment is authorized.

Current first source slice: authenticated Shell scene now has one scoped Contextual canvas owner; duplicate animated ambient orbs and decorative PageGlassDock are removed; the authenticated canvas uses DS-02 semantic roles; shared Mobile Dock material/active feedback and label legibility are refined. Regression assertions verify the new authenticated scene boundary. See `PS_07_RUNTIME_PROTOTYPE_EVALUATION.md` §13.

This is not whole-app completion. Home, Library, Import/Stocktake, Login, Settings/Update, imagery, iconography and remaining motion refinement are next bounded implementation slices. Preserve DS-01/DS-02, business logic, auth/session, Journey, scanner, IndexedDB and PWA release contracts. CI must be checked against the exact latest HEAD before any pass claim.


- **PS-07 latest source work:** Shell canvas, Home composition and Mobile Dock first visual slice are committed on PR #275 through `7ea603986fbdcbef3b16b7028e0dc2930e2f2ad2`. Current implementation changes presentation only: authenticated scene decoration, Home surfaces/spotlight/notice composition, Mobile Dock feedback. Generated photo remains reference-only and is not yet in the repository. Exact-head CI is pending; do not infer pass from prior commits.


## PS-07 source continuation — 2026-12-03

- Commit a8386a1f2d1d3d7571e61e8a5558ced4e65a1e84 changes the Contextual Home reduced-motion override from 1ms to 0.01ms and caps non-essential animation duration, matching the existing browser acceptance threshold (<= 0.02ms).
- Commit 9acbcc6ddd742dfad663ceb6359135b4cf9c6215 adds src/assets/retailos-login-art.svg, a bespoke RetailOS retail-scene art visual.
- Commit 9ff688456f7e3596c69d1146a45b4c1314754462 integrates that asset into the Login hero identity column, with reduced opacity on Mobile and no additional motion under reduced-motion preference.
- The previously generated photographic supermarket asset is still not committed. The available text-file writer cannot upload image bytes; do not reference an absent photo path or claim photo integration until a binary-capable upload is verified.
- Exact-head CI has not yet been observed for these follow-up commits. The last verified run remains failed on the earlier head; do not report the current branch as green.

 
## PS-07 Login completion continuation — 2026-12-03
 
**Sequencing remains strict:** Login is the only active page. Home, Module Library and all feature-page work are blocked until Login is visually and functionally accepted by the owner.
 
**PR lifecycle correction:** PR #275 was merged into `main` at merge commit `a61a740389f65b81353ef91862e1eb4d1a936505`. The Login-only continuation is on branch `feat/ps-07-login-finish`, reviewed in Draft PR #276: https://github.com/banjk124-hub/retailos-home/pull/276. Do not write further commits to the merged PR. No additional merge or deployment is authorized.
 
**Baseline verification:** CI #2609 / run `47112377083` passed all 14 steps on the earlier source head `3c4f3bf41aa1d4020da0a47cd7887b0b96f0f48f`. That evidence validates the prior cleanup only; it does not validate the new work described below.
 
**Login-only source continuation on `feat/ps-07-login-finish`:**
- Added `src/assets/retailos-login-cinematic.webp`, a locally committed 480×270 optimized WebP (about 9.5 KB), derived from the approved cinematic supermarket produce/aisle visual. The photo is a distinct in-flow visual element, not a wallpaper behind the heading or form.
- Updated `LoginHero.tsx` to render the art as a decorative figure with an empty alt, asynchronous decoding and high fetch priority. The visual remains below the message and above the employee-access note.
- Updated `login-experience.css` for a bounded crop and responsive heights: Desktop, Tablet/Mobile, narrow Mobile and short landscape. Removed the old SVG background reference.
- Added a Login-scoped disabled primary-action style using DS-02 semantic surface/text/border roles. It remains disabled and non-interactive, but no longer relies on the shared global 0.52 opacity washout. Loading/success states are excluded from this override.
- Removed superseded `src/assets/retailos-login-art.svg`; no global button, Surface, theme, auth or business behavior was changed.
- Expanded `tests/browser/login-responsive.spec.ts` to check local art loading, responsive art geometry, disabled-state legibility, matched employee recognition, local session handoff (including that employee code is not persisted), loading/error feedback, keyboard-operated Help disclosure and a short mobile keyboard-focus viewport.
 
**Verification state:** the new source/test changes are committed to the follow-up branch but await exact-head CI. Do not mark Login complete until the run passes and the rendered evidence is reviewed. Chromium viewport coverage is not physical iOS/Android testing.
 
**Remaining Login acceptance:** review all new screenshots/states; validate contrast in Light/Dark contexts against DS-02; check keyboard/focus and screen-reader semantics; record physical iPhone/Android safe-area/keyboard checks as open unless actually performed; owner must accept the rendered Login result. Only then proceed to Home.


## AUTH — current domain state (2026-12-14)

- Canonical technical authority: [`docs/retailos-auth/README.md`](../retailos-auth/README.md). The previous single-file closeout is now a navigation pointer, not a competing specification.
- PR #357 merged to `main` at `a12511119a99ccd8c8f0eb0b0dde37e1e921fc91`. Exact-head CI #3654 and post-merge CI #3655 passed.
- Auth Worker DEV deployment #25 succeeded; the deployment workflow's `/ready` gate passed.
- Supabase DEV migration `20261214080000_employee_first_password_session_check` is applied. Live inspection verified both session RPC definitions and service-role-only grants.
- Strict operational session validation remains unchanged. Only `POST /auth/change-password` uses the scoped first-password-change RPC.
- Real employee first-login/password-change runtime acceptance remains open. Production remains untouched.
- Open finding AUTH-FINDING-001: PWA and Worker special-character password allowlists differ. See AUTH domain status for source paths and next action.
- Review-required AUTH-FINDING-002: Owner account-directory cache persists in IndexedDB across logout; offline continuity versus shared-device privacy needs an explicit policy decision.
- AUTH is one concurrent domain workstream; detailed state and handoff remain in the AUTH tree, while `AI_HANDOFF.md` coordinates it with other tracks.

## Data lifecycle architecture correction — 2026-12-09

- Owner-confirmed target: preserve MAIN's authenticated app-level WebSocket while the employee session is active. Durable Object sends persisted latestRelease on connect and broadcasts newly committed releases. Bounded reconnect recovers missed signals; foreground reconnect is conditional on a missing/closed socket. No periodic polling or unconditional HTTP latest check on foreground.
- PR #324's HTTP `/v1/latest` replacement and no-WebSocket runtime are being removed in favor of MAIN. Re-run exact-head CI and verify DEV runtime after restoration; no merge/deployment is implied.
- DP-02 durable per-dataset journal/resume remains unimplemented. Device acknowledgement is not a required foundation gate and remains deferred unless a concrete operational need is established.
- Shared Cache publishes common source datasets and a change event. Each Feature owns its dataset/field selection, business calculations, recompute policy, Feature Cache outputs, presentation and Working State protection. Do not create a central business scheduler/dependency engine as a prerequisite.
- Shared Cache release commit remains coherent/atomic; Feature outputs may commit independently when each output is complete. PCR-01 v1.1 keeps all background refresh/recompute silent.

## Data Platform implementation scope correction — 2026-12-09

The canonical execution plan is now DP-01..DP-06 in [docs/retailos-data/LIFECYCLE.md](../retailos-data/LIFECYCLE.md). Previous references to SL-04 dependency registry/scheduler and SL-05 generic multi-output Feature processing are not Data Platform requirements and must not be used as blockers. Feature input selection, field filtering, joins, calculations, Feature Cache, Working State, page/dashboard/report composition and PCR-01 transitions remain Feature/Presentation-owned. PR #324's HTTP discovery replacement is being reverted in favor of MAIN WebSocket behavior; see [AUDIT_2026-12-09.md](../retailos-data/AUDIT_2026-12-09.md) for source findings and remaining DP gaps. Re-run exact-head CI and verify DEV runtime after restoration; no Production deployment is included.


## Owner-directed data-layer scope correction — 2026-12-14

- The only confirmed input-handling concern is the Seasonal Tết parser's all-or-nothing behavior for malformed rows. See [Seasonal Tết input audit](../retailos-data/INPUT_VALIDATION.md); this is not a platform-wide validation framework.
- No current evidence justifies app-wide Processing Orchestration, a scheduler, Worker pool or cross-feature priority/resource system. Feature-specific processing remains the default; revisit only for a measured, concrete need.
- `sharedDatasetConsumer` remains the existing lifecycle/invalidation primitive. It is not a scheduler and should not be replaced.


## Hamper Phase 2E.1 — Basket composition (2026-12-19)

Desktop and Mobile now have separate Basket composition shells. Mobile owns a dock/sheet wrapper with safe-area and short-height allocation; Desktop retains its anchored dock. Shared Working Lines, calculation, collection resolution, persistence and callbacks remain single-source. Tablet remains review-required. Exact-head CI [50453416500](https://github.com/banjk124-hub/retailos-home/actions/runs/50453416500) passed on `848ba2e536c9da4b435dc90e84615cd870393f5e`, including TypeScript/build, preflight, worker tests, responsive/runtime evidence and 15/15 Data Platform browser tests. Remaining gates include Detail/Sessions/Review/Scanner platform compositions, keyboard/focus, Reduced Motion and physical-device acceptance.


## Hamper Phase 2E.2 — Detail composition and rendering architecture

- Added an isolated Detail presentation surface with Desktop, Mobile and diagnostic Tablet composition paths. Shared product-detail content remains a slot; workspace controller continues to own selected product, quantity, eligibility and Working State.
- Desktop: Basket rail beside Detail. Mobile: bounded Basket rail above Detail, with allocation selected by platform identity rather than CSS width, including landscape orientation.
- Fixed the expanded Basket/Detail collision by allocating a bounded Mobile rail and allowing its panel to shrink within the rail. The 844×390 landscape case is explicitly covered.
- Nested Review continues to hide Detail from the accessibility tree and relinquish modal ownership while remaining mounted.
- Exact-head CI [50455597288](https://github.com/banjk124-hub/retailos-home/actions/runs/50455597288) passed on `73560a4dac123dec2e0d2d3ab0ecb5b763296824`; Data Platform browser suite 15/15 passed. Geometry artifact [17296106560](https://github.com/banjk124-hub/retailos-home/actions/runs/50455597288/artifacts/17296106560).
- Rendering architecture is now explicitly engine-agnostic: DOM/CSS, SVG/Canvas 2D, WebGL/WebGPU 3D and motion/capability adapters may be combined per surface. Optional engines must be lazy-loaded and have accessible/fallback paths. See `PHASE_02E_PLATFORM_COMPOSITION_AND_RENDERING_ARCHITECTURE.md`.
- Remaining: Session Switcher, Review/Exit, Scanner, accessibility, Reduced Motion, physical iOS/Android and Tablet review.


## Hamper Phase 2E.3/2E.4 — Session and Decision presentation (2026-12-19)

PR #393 recovery branch includes separate Session Switcher and Review/Exit presentation boundaries. The workspace remains the single state/business owner. Portal stacking places Session above the feature overlay and Decision above Session. Mobile modal sizing is owned by the fixed inset backdrop with percentage-bounded dialogs; the prior cached viewport hook and independently rounded viewport units were removed. Exact-head CI verification is pending; do not mark the phase complete until the full Data Platform browser suite passes. Physical iOS/Android, keyboard/screen-reader, Reduced Motion and Tablet acceptance remain open.
