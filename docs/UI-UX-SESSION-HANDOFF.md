# RetailOS UI/UX — Session Handoff & Restart Guide

> Read this file first when resuming RetailOS UI/UX work in a new ChatGPT session. It is the durable entry point; do not rely on previous chat history.

## 1. Current project identity

- Repository: `banjk124-hub/retailos-home`
- Development branch for current Foundation work: `ui/retailos-design-foundation`
- DEV base: `main`
- Workstream: DS-03 / DS-03A
- Primary specification: `docs/workstreams/DS-03-RETAILOS-DESIGN-FOUNDATION.md`
- Source audit: `docs/workstreams/DS-03A-FOUNDATION-AUDIT.md`
- Persistent decision record: `docs/decisions/RETAILOS-UI-UX-DECISION-LOG.md`
- This work is DEV-only. Do not access or modify PROD unless the user explicitly requests it.
- PR #295 (`ui/home-experience-replacement`) remains a separate Home proposal and must not be merged without explicit authorization.

## 2. Product direction — decisions already established

### Architecture
RetailOS is **one application**:
- One application runtime and lifecycle.
- One shared business/domain model, data contracts, validation, authorization, routing, cache and synchronization.
- Desktop and Mobile are adaptive presentations and interaction models over shared capabilities, not separate applications.
- Platform capability is a separate policy from whether a visual feature is shown.
- Tablet must be an explicit product/capability decision; never assume it is simply Desktop or Mobile.

### Visual language
**Retail Editorial + Operational Precision + Soft Technology.**

- Clear, creative, professional, calm and operationally useful.
- RetailOS red is brand identity and focused emphasis, not a page-wide dominant background.
- 60/30/10 composition guideline: 60% foundation surfaces, 30% supporting structure, 10% accent/semantic emphasis. This is a hierarchy guide, not pixel arithmetic.
- Support Light, Dark and intentional mixed light/dark composition through semantic tokens.
- Typography should have roles (display, UI/body, reading, data); preserve Vietnamese glyph coverage and numeric readability.
- SVG/vector icons only for UI iconography; no emoji icons.
- Use spacing, hierarchy, typography and tonal surfaces instead of putting borders/cards around everything.
- Avoid blanket Liquid Glass, backdrop blur, heavy shadow, excessive gradient and decorative motion.
- Focus-visible should be subtle but unmistakable and keyboard-accessible; do not remove the focus indicator.
- Feedback is contextual and truthful: loading, partial, completed, unavailable, failed, selected, disabled and validation states must be distinct.
- Optimize for fast, low-friction workflows and immediate acknowledgement like a professional POS, not animation density.

### Adaptive UX
- Desktop must be a purpose-designed operational workspace: wider information hierarchy, data comparison, tables/charts, multi-region work and efficient mouse/keyboard operation.
- Accepted navigation direction: Desktop uses a full-width navigation composition; Mobile uses two distinct corner-anchored docks for Home and module/App Space access. Current 84px Desktop rail and single bottom Mobile dock are implementation mismatches to resolve in UI-01B (see decision D-009).
- Mobile must be a purpose-designed compact workflow: priority information, concise copy, touch-first controls and reduced visual framing.
- Do not shrink Desktop into Mobile or duplicate business logic.
- Preserve native iOS/Android browser/PWA constraints, safe areas, keyboard, viewport, camera and installation behavior.

## 3. Required workstream order

1. **DS-03A — Foundation audit and contract** (current)
2. **DS-03B — Foundation implementation**
3. **UI-01B — Shared Shell and adaptive Desktop/Mobile presentation**
4. **UI-02 — Home Workspace**
5. **UI-03 — App Space / discovery**
6. **UI-04+ — Feature pages, one group at a time**
7. **ARCH-APP — On-demand application/runtime model**, only after catalog, permissions, lifecycle and shared services are stable.

Do not jump directly to Home visual implementation while Foundation ownership is unresolved.

## 4. Home and App Space are different products

### Home Workspace
The operational command surface for the employee:
- current operational context
- priority notices and actionable signals
- snapshot freshness and offline status
- calendar/shift context where useful
- high-frequency actions and search/lookup
- recent activity/task continuity
- direct entry into workflows

Home is not a marketing landing page and should not become a long catalog.

### App Space
The place to discover and launch capabilities:
- Tools
- Applications
- Connected Services
- readiness/lifecycle/platform capability
- installable/on-demand experiences if later runtime architecture supports them

The existing `moduleRegistry.ts` is a compatibility input, not the final information architecture.

## 5. Source architecture to preserve

Known useful existing foundations:
- `src/App.tsx` and `src/main.tsx`: shared app lifecycle and global bootstrap.
- `src/styles/theme.css`: semantic token foundation and dark palette.
- `src/shared/hooks/useAdaptiveAppearance.ts`: reduced-motion/power-mode signals (but currently forces light theme; see audit).
- `src/shared/platform/platformCapabilities.ts`: platform capability policy.
- `src/shared/navigation/ShellNavigation.tsx`: platform-specific renderer selection over shared navigation contract.
- `src/platform/shell/shellNavigationContext.tsx`: page-owned navigation registration and journey-aware persistent shell navigation.
- `src/shared/components/surface/Surface.tsx`: semantic surface primitive (default treatment needs revision).
- `src/shared/icons/Icon.tsx` and `icon.registry.ts`: typed SVG icon wrapper and partial department registry.
- `src/shared/motion/*`: shared motion foundation.

Preserve these foundations unless audit evidence proves they are structurally wrong. Prefer minimum necessary complexity.

## 6. Audit findings already established

See `DS-03A-FOUNDATION-AUDIT.md` for details. Highest priority:
1. Dark token palette exists, but appearance hook currently writes `data-theme=light` and removes the old appearance key. Runtime theme behavior must be explicitly designed.
2. `theme.css` mixes canonical semantic roles and legacy aliases. Build consumer/deprecation map before removing aliases.
3. `mobile-tuning.css` is very large (1,591 lines) and contains successive responsive overrides; global CSS ownership is fragmented.
4. `responsive.css`, `adaptive-appearance.css`, `performance.css`, `interactions.css` and `native-experience.css` overlap in responsive, interaction and surface behavior.
5. Home is a large component with feature-specific CSS layers; adaptive composition is not yet a fully separate Desktop/Mobile presentation.
6. Surface defaults to border + panel + elevation, encouraging card-first UI.
7. Typography roles all resolve to Be Vietnam Pro; no intentional family pairing yet.
8. Focus styling is duplicated and currently uses a strong red outline/ring in global and navigation CSS.
9. Icon registry exists but direct Lucide imports remain widespread; repository-wide emoji/icon audit is still pending.

## 7. DS-03A work remaining

- Full CSS selector/import ownership inventory and duplicate/override map.
- Token consumer/deprecation map and raw-value inventory.
- Repository-wide emoji/icon inventory.
- Shared component and representative feature state inventory (hover, focus, active, selected, disabled, loading, validation, success, warning, error, empty, offline, partial).
- Light/Dark contrast verification and semantic-role coverage.
- Desktop/Mobile baseline screenshots and interaction evidence.
- Actual iOS Safari/PWA and Android behavior verification.
- Freeze DS-03B scope and acceptance criteria with user.

Do not claim DS-03A complete until evidence is captured or a remaining item is explicitly waived.

## 8. Engineering rules

- Inspect current DEV source and current branch head before editing; never rely on a stale PR or prior assistant summary.
- Keep changes incremental and scoped to the current workstream.
- Do not add another stylesheet override layer.
- Do not remove aliases/selectors until all consumers are identified and migrated.
- Preserve authentication, authorization, navigation, scanner, stocktake, snapshot cache, real-time sync, update flows and offline behavior.
- Separate presentation from business logic; use shared hooks/services/contracts.
- Validate with TypeScript, production build, source contract tests, Playwright/responsive tests and visual QA.
- Test Desktop and Mobile separately, including 360/390/430px mobile and 1280/1440px desktop; Tablet after explicit product decision.
- Check accessibility, focus, touch targets, reduced motion, contrast and Vietnamese typography.
- No merge, production deploy or PROD changes without explicit user authorization.
- Do not introduce dependencies unless there is a clear, measured need and license/maintenance/performance review.

## 9. How to resume in a new session

Start by reading, in this order:
1. `docs/UI-UX-SESSION-HANDOFF.md`
2. `docs/workstreams/DS-03-RETAILOS-DESIGN-FOUNDATION.md`
3. `docs/workstreams/DS-03A-FOUNDATION-AUDIT.md`
4. `docs/decisions/RETAILOS-UI-UX-DECISION-LOG.md`
5. Current source at the current branch head (do not assume the branch has not moved).

Then:
- Confirm current branch/commit and worktree status.
- Revalidate any status claims against GitHub.
- Continue the first unchecked DS-03A item.
- Update the audit checklist and this handoff document after meaningful decisions/commits.
- If a design decision is not recorded here or in the decision log, treat it as unresolved and ask before making a disruptive assumption.

## 10. Current known state at handoff creation

- Foundation branch created from DEV `main`: `ui/retailos-design-foundation`.
- Foundation contract: commit `e7e53d5`.
- DS-03A source audit: commit `22bf87b` (includes Shell navigation mismatch and audit evidence boundaries).
- Session handoff guide: commit `74562e5`.
- UI/UX decision log: commit `4d9416d` (includes D-009 navigation composition).
- This branch currently contains documentation and source-audit findings only; no UI implementation changes have been made.
- No UI implementation changes have been made on this Foundation branch yet; it currently captures the contract and audit evidence.
- PR #295 is not the Foundation branch and is not approved for merge.
- No Cloudflare live visual QA or production deployment is claimed by this handoff.

## 11. Immediate next actions

1. Complete the full CSS selector/import ownership inventory and duplicate/override map.
2. Build token alias/consumer and raw-value inventory.
3. Complete repository-wide icon/emoji and interaction-state inventories.
4. Capture Light/Dark contrast and Desktop/Mobile visual baselines.
5. Resolve open decisions in the decision log with the user before DS-03B.
6. Update this guide, audit report and decision log as evidence/decisions are completed.


## 12. DS-03A continuation checkpoint — 2026-12-07

**Historical source head at checkpoint:** 199062a8981ced9c95a5cabe0afd0e3b61c0fe0e  
**Base:** DEV main 732fdba74c1f5f63595ad683edd3bcab90e8bde2  
**Comparison:** 21 commits ahead, 0 behind. The branch delta at that checkpoint was four documentation files only.

Latest audit additions:
- §27–29: review of the same-document CSS leakage probe, direct Login DOM inspection, and targeted TSX consumer search for Home .topbar/.content-wrap.
- §30: semantic token/alias risks, Dark token vs runtime distinction, Surface default treatment and static contract limitations.
- §31: representative interaction-state owner matrix across Login, Journey, Scanner, Stocktake Import, Settings and Surface.
- §32: correction of the earlier overstatement that Home .topbar is a confirmed cross-route scope leak; current evidence shows no non-Home TSX consumer in targeted search.
- §33: Icon wrapper/registry behavior, direct Lucide import policy, emoji scan limitation and typography-size review.

Important corrections:
- Do not describe .topbar/.content-wrap as a demonstrated cross-route regression. Current classification is selector ownership hygiene; targeted search found Home as the surfaced production TSX consumer. Confidence remains moderate because a complete AST scan was not available.
- Do not remove or remap compatibility tokens. Consumer counts are not complete.
- Dark semantic tokens exist, but useAdaptiveAppearance still forces Light. Dark runtime activation remains a separate product/runtime decision.
- Surface has a semantic variant API, but the base class still applies border/panel/elevation defaults. No API change is approved.
- Interaction states are meaningfully represented in current features; avoid collapsing workflow-specific semantics into a universal status abstraction.

**Execution boundary at checkpoint:** GitHub Actions push-run lookup for exact head 199062a8981ced9c95a5cabe0afd0e3b61c0fe0e returned no runs. The existing design-foundation contract and preflight have not been executed in this continuation. The connected browser interface is read-only and cannot drive local Playwright; no runtime, screenshot, computed-style, screen-reader or physical-device result is claimed.

**Next open gates, in order:**
1. Complete selector/token/Unicode consumer inventories with a full local source scan or equivalent exact-source CI job.
2. Execute design-foundation contract and preflight on this exact source head.
3. Strengthen and execute the relevant browser tests for focus, route parity, responsive layout and state behavior.
4. Capture actual Light/Hybrid contrast/compositing and Desktop/Mobile visual evidence.
5. Verify font cold/warm/offline/failure behavior and layout shift.
6. Verify iOS Safari/PWA and Android, or record an explicit owner waiver with consequences.
7. Conduct DS-03A exit review; only then authorize or defer DS-03B.

No application source/CSS, production repository, PR #295, merge or deployment was changed by this audit continuation.


### 12.1 Head refresh after checkpoint documentation

The checkpoint above was written before the final DS-03A/contract status reconciliation commits. The current verified branch head is now **55bf7994a32f77671f33b1e0f73c633de52f02af**, still based on DEV main **732fdba74c1f5f63595ad683edd3bcab90e8bde2** and **23 commits ahead, 0 behind**. The branch delta remains four documentation files only. Push-run lookup for this refreshed exact head returned no workflow runs. Treat this as the authoritative current ref until the next verification.


### 12.2 DS-03A automation continuation — 2026-12-07

- Current work branch remains `ui/retailos-design-foundation`, based on DEV `main`.
- Exact latest implementation sequence:
  - `05292ccb8ce8569c91dc2377d7b2631aa842be9e`: added diagnostic full-source token/consumer, raw hex color, CSS selector occurrence and Unicode Extended_Pictographic inventory to the existing Foundation contract script. Results include path and line for pictographs; output is diagnostic for manual classification, not an auto-fail on all matches.
  - `1b99eda18ceb1d402e5de71edf6a3376c415b37d`: expanded CI push path filters to include this audit's source/script/docs/workflow changes so the dedicated branch can trigger CI.
  - `fe99c8bab818944bcdfe61bdcdfe2fdcf79aa580`: documented the added inventory and remaining execution boundary.
- These are additive audit/CI changes; no application source, CSS runtime, feature behavior or data/business logic changed.
- The workflow trigger is now configured for matching pushes on this branch. The connector's exact-head workflow lookup must still be used to confirm that a run was created and then inspect jobs/logs.
- The automated inventory and preflight are **not yet verified as passing**. Browser visual/computed-style evidence, font network/cache failure evidence, screen-reader interaction evidence and physical iOS/Android QA remain open.
- The branch now includes CI, audit-script and audit-document changes; the previous "four documentation files only" delta no longer describes its current state.
- Do not merge, deploy, or mark DS-03A complete until CI output and remaining manual evidence are reviewed.


### 12.3 CI trigger correction and current execution — 2026-12-07

**Corrected workflow:** `.github/workflows/ci.yml`

- Push branch allowlist now explicitly includes `main` and `ui/retailos-design-foundation`.
- Existing PR trigger remains `main` and `feat/ps-07-login-finish`; it was not replaced or widened.
- Push path filters cover source, scripts, tests, package manifests, Playwright config, docs and the workflow itself.
- The previous path-only change was insufficient because it retained `push.branches: [main]`. This has been corrected; a direct push to the Foundation branch now demonstrably triggers CI.

**Inventory scanner correction:**
- Unicode pictograph line numbers now derive from each match offset. The earlier implementation could report the wrong line when a code point repeated; do not use output from that version.

**GitHub Actions evidence:**
- Run #2894 — [RetailOS CI](https://github.com/banjk124-hub/retailos-home/actions/runs/47684620690)
- Head commit: `279c1a663f40ddb967c2793d399c92b44f60111d`
- Event: `push` on `ui/retailos-design-foundation`
- At latest inspection, job `TypeScript and production builds` was in progress; dependency installation had started and preflight had not yet begun.
- Earlier runs #2890 and #2893 were cancelled by newer pushes under the workflow concurrency policy. They are not pass evidence.

**Current boundary:** Trigger is verified. CI completion is not yet verified. Keep DS-03A open until run #2894 or a later final-head run completes and its job steps/logs are inspected. Physical-device and real-world font/offline evidence remain independent manual gates.


## 13. DS-03A CI #2903 evidence checkpoint — 2026-12-07

**Authoritative branch head at this checkpoint:** `a6f8daafbab2a87d60d8eedb1c8ad83f155c99c9` before this documentation update.  
**CI:** [Run #2903](https://github.com/banjk124-hub/retailos-home/actions/runs/47687760416), completed successfully. All 15 job steps passed.  
**Artifacts downloaded and inspected:**
- `retailos-ui-runtime-evidence` — artifact ID `16002809013`; includes `audit-evidence/ds-03a-source-inventory.json`.
- `retailos-bundle-analysis` — artifact ID `16003228166`.

**Inventory baseline:** 210 configured source files / 42 CSS files; 329 unique token declarations; 223 token consumers; 126 declarations without a detected consumer; 20 consumers without a detected local declaration; 130 unique raw hex literals; 1,760 selector strings; 431 repeated selector strings; 116 selector strings across multiple files; 0 Extended_Pictographic matches. These are regex-derived discovery counts, not semantic deletion or conflict decisions. Keyframe tokens and other regex false positives are documented in `docs/workstreams/DS-03A-FOUNDATION-AUDIT.md` §35.

**Browser evidence:** runtime health errors and failed requests are empty; no horizontal overflow at seven tested viewport profiles; selected Home CSSOM/CDP targets captured for Desktop 1440×900 and Mobile 390×844; same-document Login → Home → logout → Login computed-style parity passed; tested Home logout control retains visible keyboard focus (3px outline/4px halo, 42×44px target).

**Current status:** automated baseline and selected browser evidence are verified. DS-03A is **not exit-approved**. Token/raw-color semantic classification, full cascade ownership, all-route interaction/accessibility evidence, complete consumer contrast, font cold/offline/failure behavior and physical iOS/Android QA remain open. No device QA waiver has been granted. Do not start DS-03B implementation, merge, deploy or touch PROD without explicit authorization.

The audit report is the detailed source of truth for exact findings and limitations. Resume by refreshing branch head and CI evidence, then close remaining DS-03A exit gates with the user; do not repeat the already verified #2903 inventory run unless source changes invalidate it.


## 14. DS-03A Exit Review — token/color and selector ownership classification

**Source ref reviewed:** `40bd4822cf59f2cc6195e695faa07a58826d833b`; CI #2905 passed on this head.  
**Detailed report:** `docs/workstreams/DS-03A-FOUNDATION-AUDIT.md` §36.

Key source-backed outcomes:
- 126 token declarations without a detected `var()` consumer were classified into compatibility aliases, semantic roles not yet consumed, typography scales, geometry/layout, motion/brand and platform/runtime candidates. They are not a safe deletion list.
- 20 consumer names without local declarations are likely inline/runtime/ancestor-scope values (brand background, dock slots, identity reveal, motion/scanner origins, journey transition and shadow variables); trace their assignment owners before changes.
- `--text-muted` resolves through `--color-text-tertiary: #918890`, distinct from canonical `--color-text-muted`; preserve this distinction until every consumer's intent and contrast are verified.
- 130 unique raw hex literals were classified by file family: canonical theme tokens, Home legacy styles, mobile/responsive legacy values, semantic fallbacks, scanner/print/Journey feature-local colors and brand configuration. Raw hex count is not a violation count.
- Source check corrected the Home CSS import order to `home.css → home-ux.css → home-redesign.css → home-engine.css` (Home Engine loads last).
- Confirmed ownership debt: Home-specific selectors remain split across Home styles and globally imported responsive/mobile/theme/native layers. Duplicate global focus and active-button contracts also remain.
- Expected repetition includes Login base/compact-landscape overrides, platform integration selectors, feature-local states and CSS keyframes; do not count keyframe labels as selector collisions.
- No source cleanup was performed. No application runtime/CSS behavior changed.

**Gate disposition:** automated inventory, audit-level raw-color classification, selector/import ownership baseline, tested runtime health/overflow and selected Login parity are closed. Exhaustive token consumer callsite map, all-consumer/composite contrast, font cold/offline/failure, full assistive-technology interaction and physical iOS/Android QA remain open. No device waiver exists. DS-03A remains in **Exit Review / evidence gaps open**, not exit-approved. DS-03B implementation remains blocked pending completion or explicit waiver of remaining gates.


### 15. DS-03A remaining-gate review — CI #2907

**Verified source head:** `82dd53705b86c46879b3a619af12a78b532a8a5`.  
**CI #2907:** [Run](https://github.com/banjk124-hub/retailos-home/actions/runs/47729146446) completed SUCCESS; all 15 job steps passed. Artifacts were generated for this exact head.

The current contract/test source was re-opened before this status update:
- `scripts/test-design-foundation-contract.mjs`: full configured source discovery for token declarations/consumers, raw hex colors, selector strings and pictographs; selected static contrast/compositing assertions; token compatibility assertions. The regex inventory is path/occurrence discovery, not AST-level semantic ownership or a line-level consumer ledger.
- `tests/browser/css-foundation-acceptance.spec.ts`: selected Chromium keyboard-focus, reduced-motion, Home/Login parity and CSSOM/CDP evidence. This does not substitute for screen-reader testing or exhaustive route/component coverage.
- `scripts/test-design-foundation-build.mjs`: 12 WOFF2 asset checks (Latin/Vietnamese × six weights), OFL license, Service Worker precache and `font-display: swap`; no network/offline/font-failure/CLS simulation.

**Gate disposition:**
- Automated/source gates verified: exact-head CI, inventory generation, selected static contrast tests, selected keyboard focus/reduced-motion tests, selected route parity/runtime viewport tests, font asset/build contract.
- Still open: semantic line-level token assignment/consumer owner ledger; complete rendered contrast and alpha-compositing matrix; complete focus/dialog interaction coverage; screen-reader/manual AT validation; cold/warm/offline/font-failure and layout-shift validation; physical iOS Safari/PWA and Android QA.
- No physical-device or assistive-technology waiver has been recorded.

**Next execution sequence:** (1) build the token owner ledger without changing runtime behavior; (2) expand rendered contrast and focus evidence for representative component/state/surface combinations; (3) perform manual AT and physical-device passes, recording exact environment/results; (4) refresh CI on the final documentation/source head; (5) conduct final DS-03A exit review. DS-03B remains blocked until the open gates pass or the user explicitly waives specific gates with recorded consequences.

No app CSS/runtime, merge, PR, deployment or PROD changes were made in this review.
