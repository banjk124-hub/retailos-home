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
- **Next: JRN-05B — Global Entry/Exit Contract**, including the App ↔ active Page guard handshake and transition lifecycle semantics.


The canonical Journey/Shell/Page contract is `EXPERIENCE_SYSTEM_SPEC.md`; ADRs remain in `ARCHITECTURE.md`. The implemented pattern is **Single-App, Multi-Page, Persistent Shell**.

**JRN-01 → JRN-03D core ownership/lifecycle — complete on main**
- JRN-01 contract (#211), JRN-02 persistent Shell navigation (#212), JRN-03A JourneyController/Page Host (#215), JRN-03B Stocktake Page (#216), JRN-03C Stocktake Import Page (#217).
- JRN-03D-A/B/C audit, ownership contracts and integrated browser QA (#218–220).
- JRN-03D-D1 scanner exit/camera handoff (#221), D2 Mobile Feature shortcuts (#222), D3 Shell-owned Module Library (#223).
- UX-01 Module Library refinement (#224); Desktop Dock-connected Library tree is being completed in PR #225 while preserving the Mobile presentation.
- Current main: `f8a3c511fcc9d7575b4da4b5f839d8eeee846c99`; main CI #2150 and Pages Build & Deploy #216 passed.

**Explicitly deferred**
- **D4 Page Snapshot/Restore:** postponed. Do not add Page capture/restore, keep-alive, generic snapshot persistence or global state to preserve UI state. First define source-of-truth, freshness/version, invalidation and reconciliation rules, with fixtures for data changes while a Page is inactive.
- **D5 overlay visual consistency:** separate UX follow-up; not required to close the current ownership/lifecycle scope.
- Physical-device acceptance remains separate from browser/CI evidence.

**Remaining roadmap**
- JRN-04 Global Quick Actions: proposed; no extraction of Quick Search, Scanner, Settings, Calendar or Notifications is implied.
- JRN-06 shared System Data: audit source contracts first; no backend/realtime/global-store decision.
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

Automated coverage added/updated for controller transactions, guard staging, host lifecycle, Home restoration, full/reduced motion and lazy target failure. PR/CI validation, bundle comparison and physical-device acceptance remain required before marking the phase fully accepted.


## JRN-06 — Unified Exit Confirmation and Page Journey Motion (2026-11-29)

**JRN-06A — Source audit: complete (documentation-only).**  
Canonical report: `JRN_06A_EXIT_GUARD_OVERLAY_AUDIT.md`. Audited current main `a7d59a00d7560f0cec40055e4e670c0283561430`.

Confirmed findings:
- Stocktake and Stocktake Import already own Page-instance Exit Guards and their feature-specific dirty/busy safety rules.
- Dirty-data confirmation is currently implemented with feature-local browser-native `window.confirm()`; there is no shared Journey confirmation Overlay.
- The guard result type advertises `resolution: 'confirm'`, but JourneyController does not orchestrate that response. Feature guards currently prompt internally and return allow/stay.
- `dispatch()` publishes `isNavigating` before awaiting the guard path, including clean allow/no-guard cases. JRN-06B must remove the unnecessary visible intermediate state without weakening serialization or async wait/re-evaluation.
- Existing shared overlay infrastructure provides reference-counted body-scroll locking, not a reusable dialog/focus stack manager. Do not create a second body lock or an unnecessary generic overlay framework.
- ActivePageHost's translucent loading surface is target preparation feedback, not an Exit Guard confirmation. Target preparation must remain after the source safety decision.

**JRN-06B — Unified Exit Confirmation (next).** Replace both native browser prompts with one shared confirmation handshake and presentation. Clean exits proceed without confirmation/loading flicker; dirty exits show the bright foreground panel over a dimmed background. Stay preserves the source Page; Confirm closes the Overlay before continuing the original navigation intent.

**JRN-06C — Journey Direction & Motion.** Normalize source Exit and target Enter roles across push/pop/popToHome/replace and align motion choreography, including motion blur, without Page-local motion implementations.

**JRN-06D — Integration & Regression.** Verify shortcuts, Back, Home, Feature-to-Feature, replace, wait, stay, confirm, abort and reduced-motion paths through the same contract.

**JRN-06E — System Contract & Documentation.** Make new Pages inherit system guard/navigation/motion behavior through the existing Page registration and lifecycle boundaries. Remove superseded paths rather than retaining parallel mechanisms.

No JRN-06 runtime implementation is included in JRN-06A. Physical iOS/Android acceptance remains separate.
