# RetailOS Roadmap — 2026-11-28

This roadmap records future work, not a visual-style authority. Product and experience work follows [RETAILOS_PRODUCT_SKILL.md](./RETAILOS_PRODUCT_SKILL.md).

## Governance
- No active global visual language is selected. Explore and validate experience-specific directions; obtain owner approval before substantial creative implementation.
- Verify live branch, commit, PR, CI and deployment before volatile status updates.
- Merge, deployment and production transfer are separate approval gates.

## Experience development lifecycle
Discover the workflow, user context, environment and constraints; explore materially different directions; prototype where feasibility or interaction matters; validate technical constraints; obtain approval; implement and QA. Scale the process to the task. Do not inherit former M0 aesthetics or approval gates as active instructions.

## Cross-platform presentation governance
- Desktop and Mobile may own independent shells, navigation and presentation composition while sharing business logic, data contracts and operation results.
- A feature request without a platform qualifier defaults to shared Desktop + Mobile. Explicit platform-only scope must be recorded in the capability matrix.
- Nine current Home workflows are shared Desktop/Mobile. Camera barcode scanning and camera-only copy/presentation are Mobile-only; manual barcode lookup remains shared. Tablet is review-required.
- Responsive adapts the selected presentation; viewport breakpoints do not decide product capability.
- Canonical policy: DECISIONS.md PD-007/PD-008, ARCHITECTURE.md ADR-030 and PLATFORM_CAPABILITY_MATRIX.md.

## Technical workstreams
- **SH-01 shell/platform presentation — complete:** PR #193 merged to main at `58d478cf6e8d6e5277c7ca2b60b274731670dfd0`; exact-head CI #1948 passed on `3381cdf9c79521f29641ab41ef95b60033d9169a`, including 10 Playwright tests. The follow-up Mobile-only camera capability enforcement across Home and Stocktake was completed by PR #195 at `a64a49fe516b03cc7c8641a6e23c54a3391a6887`; exact-head CI #1968 passed on `ed466383ceaad2d619fd7e99932e65ebf23e311c`. See SH-01_SHELL_PRESENTATION_OWNERSHIP.md and PLATFORM_CAPABILITY_MATRIX.md.
- **PCM-01–06 Platform Capability Matrix reconciliation — complete:** PR #196 merged to `main` at `adc2ec310c46f3f050b2af81b02ba622e8dc18b3`. Documentation-only reconciliation; this does not close physical-device acceptance.
- **PW-01 physical PWA acceptance — deferred by owner:** physical iOS/iPadOS and Android installed-PWA validation is not claimed complete; reopen on a reproducible defect, material platform-sensitive change or explicit release requirement.
- **CSS-01 CSS ownership migration — bounded/closed with retained debt:** CSS-01A/B inventory and audit, bounded CSS-01C retirements and CSS-01D regression checks are recorded; remaining `.mobile-nav` declaration groups were intentionally retained where safe isolation was not demonstrated. See `CSS_01_CSS_OWNERSHIP_MIGRATION.md` and `AUDIT_03E_CSS_OWNERSHIP_CLOSURE.md`.
- **AUDIT-03A production CSS baseline — proposed:** measure production CSS delivery and bundle composition before deciding whether optimization is warranted.
- **UI-04 feature presentation migration — complete:** UI-04A–F are merged. See UI_UX_PHASE_04_FEATURE_PRESENTATION.md.
- **UI-03 CSS consolidation — complete:** merged in PR #180; see UI_UX_PHASE_03_CSS_CONSOLIDATION.md.

## Experience system and Journey workstream

**JRN-05A — Application Journey source audit: complete (documentation-only).**
- Source-backed journey map covers Login → Identity → Home, existing-session boot → Home, Home → Logout → Login, Home ↔ Stocktake, Home ↔ Stocktake Import, Feature Page ↔ Feature Page, and Page loading/error.
- App auth/session/logout and authenticated JourneyController/Page stack remain separate ownership layers.
- Findings: Logout currently bypasses active Page Exit Guard; Page direction exists but Page Host has no coordinated Exit/Enter choreography; logout timing/visual ownership is split across App, Shell and stylesheets.
- No runtime code changed. Canonical evidence: `JRN_05A_APPLICATION_JOURNEY_AUDIT.md`.
- JRN-05B and JRN-05C subsequently completed; the verified runtime outcome and remaining acceptance gates are recorded below and in `JRN_05C_RUNTIME_LIFECYCLE_IMPLEMENTATION.md`.


The canonical Journey/Shell/Page contract is `EXPERIENCE_SYSTEM_SPEC.md`; ADRs remain in `ARCHITECTURE.md`. The implemented pattern is **Single-App, Multi-Page, Persistent Shell**.

**JRN-01 → JRN-03D core ownership/lifecycle — complete on main**
- JRN-01 contract (#211), JRN-02 persistent Shell navigation (#212), JRN-03A JourneyController/Page Host (#215), JRN-03B Stocktake Page (#216), JRN-03C Stocktake Import Page (#217).
- JRN-03D-A/B/C audit, ownership contracts and integrated browser QA (#218–220).
- JRN-03D-D1 scanner exit/camera handoff (#221), D2 Mobile Feature shortcuts (#222), D3 Shell-owned Module Library (#223).
- UX-01 Module Library refinement (#224); Desktop Dock-connected Library tree is being completed in PR #225 while preserving the Mobile presentation.
- Historical JRN-03D closeout baseline: `f8a3c511fcc9d7575b4da4b5f839d8eeee846c99`. Current main after JRN-05C: `a7d59a00d7560f0cec40055e4e670c0283561430`.

**Explicitly deferred**
- **D4 Page Snapshot/Restore:** postponed. Do not add Page capture/restore, keep-alive, generic snapshot persistence or global state to preserve UI state. First define source-of-truth, freshness/version, invalidation and reconciliation rules, with fixtures for data changes while a Page is inactive.
- **D5 overlay visual consistency:** separate UX follow-up; not required to close the current ownership/lifecycle scope.
- Physical-device acceptance remains separate from browser/CI evidence.

**Remaining roadmap**
- JRN-04 Global Quick Actions: proposed; no extraction of Quick Search, Scanner, Settings, Calendar or Notifications is implied.
- Shared System Data remains a separate deferred proposal; the JRN-06 identifier is now reserved for the owner-approved System Journey / Exit Confirmation / Motion workstream. See `JRN_06_SYSTEM_JOURNEY_ROADMAP.md`.
- JRN-07 Experience System: proposed; visual direction remains open and owner-approved per scope.
- JRN-08 broader cross-platform/device QA remains separate from completed browser integration coverage.

## Technical invariants
Preserve auth/session, module registry and stable IDs, snapshot/cache/offline contracts, scanner engine/lifecycle, Stocktake persistence/export, Import parsing/precision/conflict handling, overlay lifecycle, PWA update-safety and GitHub Pages deployment boundaries. Scanner stabilization is closed; reopen only for a reproducible defect, measured bottleneck or new requirement.

## Verification discipline
Distinguish source inspection, automated CI, browser emulation, physical-device acceptance, owner approval, merge and deployment. Evidence for one gate does not imply completion of another.


## JRN-05B closeout — 2026-11-29

**JRN-05B — Source Audit & Lifecycle Contract: complete (documentation-only)** on main baseline `63c6b8f43616ae1f477e4307cec84f914ac3bcf1`, pending merge of its documentation PR.

- Audited actual Home Library launch, Feature Page return, Shell Library push, Mobile popToHome, Unavailable Page fallback and App-owned Logout callbacks.
- Confirmed ActivePageHost currently renders one active Page and unmounts/replaces it on destination change; no coordinated overlap/readiness/completion protocol exists.
- Confirmed JourneyController currently commits the stack after guard approval, records direction, and uses one Exit Guard registration slot.
- Identified that a two-Page overlap requires transaction-scoped guard ownership; otherwise the incoming Page could overwrite the outgoing Page's guard during the overlap.
- Corrected Logout scope: Home currently has no registered Exit Guard and Feature Pages do not render Logout. The direct App callback is a latent cross-owner gap if Logout is surfaced globally, not proof that the visible Home action currently bypasses a registered Feature guard.
- Defined the controller/host transaction, overlap, abort/recovery, resource safety, Reduced Motion and App external-exit contracts in `JRN_05B_PAGE_TRANSITION_LIFECYCLE_CONTRACT.md`.
- No runtime source, business logic, persistence, router, backend or motion values changed.

**Next: JRN-05C — runtime lifecycle implementation**, starting with tests for transaction state, guard ownership and Page overlap. Physical-device acceptance remains separate.


## JRN-05C — Runtime Lifecycle Implementation (2026-11-29)

**Implementation branch:** `feat/jrn-05c-runtime-page-lifecycle`  
**Baseline:** JRN-05B merge `bcd375dbf7988a7ddebeb23fe631a3f41dba153e`.  
**Canonical report:** `JRN_05C_RUNTIME_LIFECYCLE_IMPLEMENTATION.md`.

Implemented:
- JourneyController prepare/transition/complete/abort transaction with committed stack held until host acknowledgement.
- Page-instance-scoped Exit Guard and Shell navigation registries; outgoing guard/navigation remain authoritative during overlap and target registrations are promoted only after commit.
- ActivePageHost outgoing/incoming retention, lazy readiness, directional Enter/Exit, inert handoff, bounded completion fallback and target failure/timeout recovery.
- Keyed Page instance promotion to avoid remounting the incoming Page after animation.
- Home activation gate to defer scroll restoration and Home state persistence until commit.
- Reduced Motion opacity-only Page handoff (180 ms); full-motion Page handoff (260 ms).
- Logout remains Home-only and has no Exit Guard by product decision; matched 360/180 ms App/CSS exit timing replaces the old 420 ms delay.
- Existing shared AppErrorBoundary boot-failure reporting is retained.

- Added max-height-preserving grid overlap and post-commit Feature scroll reset; Home retains its saved scroll position on return.

Automated coverage added/updated for controller transactions, guard staging, host lifecycle, Home restoration, full/reduced motion and lazy target failure. Exact-head PR #232 CI #2267 / run `46214500289` passed, including Playwright 24/24 and bundle comparison. Physical iOS Safari and Android Chrome acceptance remains a separate, unverified gate.


## JRN-06 — Unified System Journey, Exit Confirmation & Motion

Owner-approved roadmap: [JRN_06_SYSTEM_JOURNEY_ROADMAP.md](./JRN_06_SYSTEM_JOURNEY_ROADMAP.md). JRN-06A–06D are complete; PR #256 merged at `7e4e0d11fc3abdb5995fdde050eb407e95031197`, exact-head CI #2359 passed, and post-merge main CI #2360 / Pages deployment #248 passed. JRN-06E System Contract & Documentation is next. See [JRN_06D_INTEGRATION_REGRESSION.md](./JRN_06D_INTEGRATION_REGRESSION.md) for the integration closeout.

| Phase | Scope | Outcome |
|---|---|---|
| JRN-06A | Audit JRN-03C, JRN-05B, JRN-05C and Overlay | Existing / Missing / Duplicate / Conflict / Unverified inventory and replacement plan |
| JRN-06B | Unified Exit Confirmation | **Complete:** System-owned dialog; immediate ALLOW path; Stay preserves source; Confirm resumes original transaction; App external-exit handshake |
| JRN-06C | Journey Direction & Motion | **Complete:** direction-aware source/destination layers, Push/Pop/Replace choreography, low-cost edge smear and Reduced Motion behavior |
| JRN-06D | Integration & Regression | **Complete:** PR #256 merged; exact-head CI #2359 and post-merge main CI #2360 passed; Pages deployment #248 succeeded |
| JRN-06E | System Contract & Documentation | Future Pages inherit the system contract; tests and technical documents remain synchronized |

Architecture principle: Pages own data and business logic; System owns navigation, confirmation orchestration and transition motion. New mechanisms must replace superseded mechanisms, preserve one authoritative owner and avoid duplicate active paths. The no-confirm path must not introduce an overlay, intermediate loading frame or artificial asynchronous pause.

JRN-05C is merged via PR #232 at `a7d59a00d7560f0cec40055e4e670c0283561430`; exact-head CI #2267 passed on PR head `1ad5895b76bcf6485601c48471c14447da080bc2` (24/24 Playwright). Physical iOS Safari and Android Chrome acceptance remains unverified.


### JRN-06A–JRN-06D closeout — 2026-11-30

JRN-06A source audit: [JRN_06A_SOURCE_AUDIT.md](./JRN_06A_SOURCE_AUDIT.md). JRN-06B implementation: [JRN_06B_IMPLEMENTATION.md](./JRN_06B_IMPLEMENTATION.md). JRN-06C audit and implementation: [JRN_06C_AUDIT_IMPLEMENTATION.md](./JRN_06C_AUDIT_IMPLEMENTATION.md). Direction/layer fix PR #239 merged at `17036f3794b331b9c829cd65346cfcc39b53d9d4`; low-cost smear correction PR #240 merged at `cc0b4dcfc44db44084ea06d85238f67fabdda1f2`. Final exact-head CI run `46226135480` passed on `f599047666f4d949482ba8d37fad53cb561acbaf`, Playwright 24/24. PR #256 completed JRN-06D integration regression and merged at `7e4e0d11fc3abdb5995fdde050eb407e95031197`. Exact-head CI #2359 passed on `c865ef60c587acf7caadc929081901efe1fcb09a`; post-merge main CI #2360 and Pages deployment #248 passed. **Next: JRN-06E System Contract & Documentation.** Physical-device and low-end frame-time acceptance remain unverified.

## AI Engineering System — continuation after DOC-A

DOC-A is merged. SRC-A has a completed source-level audit record, but its findings remain open and are not implementation authorization. Continue the AI capability architecture in the following order:

1. **HARNESS-A — Harness Engineering architecture (primary focus):** define context discovery/retrieval, state awareness, tool selection and orchestration, execution boundaries, observability, verification, human governance, continuity and learning loops. Preserve Foundation Model reasoning, research, creativity and the ability to challenge prior Skills/conventions. Harness should expose relevant context and capabilities, not impose a narrow reasoning script.
2. **CAPABILITY-A — Business capability and Skill taxonomy:** map recurring RetailOS business/engineering capabilities; define reusable Skills that orchestrate Knowledge and tools without copying project facts or creating one Skill per file/module.
3. **EVALUATION-A — Scenario-based capability evaluation:** exercise audits, research, architecture proposals, implementation and recovery using observable acceptance criteria. Do not claim effectiveness until real tasks have exercised the workflow.
4. **EVOLUTION-A — Knowledge/Skill learning loop:** preserve evidence, failed approaches, decisions and useful corrections with provenance; update Skills only when a repeatable method or evaluation gap justifies it.
5. **SRC-A follow-through:** return to the open findings in [SRC_A_SOURCE_ARCHITECTURE_RECONCILIATION.md](./SRC_A_SOURCE_ARCHITECTURE_RECONCILIATION.md) for owner discussion and bounded plans. No finding is silently closed by this AI-system work.
6. **Local-first Data Architecture:** separately research the owner-confirmed directions in [IDEA_REGISTER.md](./IDEA_REGISTER.md). This is deliberately deferred; do not select Supabase schemas, synchronization models or Cloud architecture during HARNESS-A.

The ordering is a planning baseline, not a restriction on Foundation Model exploration. New evidence may justify proposing a different sequence; changes to accepted scope require owner agreement.
