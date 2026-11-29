# Current handoff — RetailOS

**Repository:** `banjk124-hub/retailos-home`  
**Current main:** `f8a3c511fcc9d7575b4da4b5f839d8eeee846c99`  
**Latest merged work:** PR #224 UX-01 — Mobile Module Library refinement.  
**Verification:** main CI #2150 (run `46145238448`) passed; GitHub Pages Build & Deploy #216 succeeded.  
**Documentation branch:** `docs/jrn-03d-technical-closeout` (documentation-only; pending review/merge).

## Current owner direction

- No global visual language is selected; creative decisions remain scoped and require explicit approval.
- Share domain rules/data contracts where operations are equivalent; allow platform-specific presentation.
- Preserve feature-owned persistence and lifecycle. Do not create global state or Page caching without a demonstrated contract.

## Journey implementation — JRN-01 to JRN-03D core scope complete

PR #211 typed Journey contract; #212 persistent Shell navigation; #215 JourneyController/ActivePageHost; #216 Stocktake Page; #217 Stocktake Import Page; #218–220 ownership audit/contracts/integrated browser QA; #221 scanner exit/camera handoff; #222 Mobile Feature shortcuts; #223 Shell Module Library; #224 UX-01 refinement.

Current ownership:
- App: authentication, employee session and authenticated handoff.
- Authenticated Shell: persistent application chrome, active Shell navigation, Feature shortcuts and Module Library.
- JourneyController: typed Page stack, push/pop/replace and active Exit Guard coordination.
- ActivePageHost: lazy Page resolution; only active Page mounts.
- Home: Home workspace and typed feature launcher; return context is ephemeral section/search/scroll only.
- Stocktake and Import Pages: mount existing feature coordinators; feature state, persistence, resource lifecycle, PWA blockers and Exit Guards remain feature-owned.
- Module registry/readiness remains the single source of truth. Desktop Library opens as a compact flyout attached to the left Dock: groups first, then each group's function tree. Mobile keeps its separate full-height library workspace.

## JRN-05A source audit — complete

Source-backed audit: `JRN_05A_APPLICATION_JOURNEY_AUDIT.md`. The current implementation has two separate state machines: App auth journey (`login → identity → home`) and authenticated Page stack (Home/Feature Pages). Shell persists across Page navigation; only active Page mounts. Home/Stocktake/Import journeys and guards are mapped.

Important findings for JRN-05B:
- Home Logout calls App directly and bypasses the active Page Exit Guard.
- JourneyController records forward/back/none direction, but ActivePageHost does not coordinate outgoing/incoming Page animation.
- Logout exit is currently split across App timer, Shell wrapper and CSS declarations in `theme.css` + `native-experience.css`.
- Existing-session boot skips Identity; preserve as a distinct journey unless owner changes it.

No runtime code changed in JRN-05A. Next: define the global Entry/Exit contract and resolve logout guard ownership before implementation.

## Explicit deferrals

- **D4 Page Snapshot/Restore postponed.** No capture/restore, keep-alive, snapshot store or generic Page-state persistence exists. Revisit only after source-of-truth, freshness/version, invalidation and reconciliation semantics can be tested against upstream data changes.
- **D5 overlay visual consistency** is a separate UX follow-up, not part of this closeout.
- Physical iOS/iPadOS and Android PWA acceptance remains unverified; browser tests do not replace device testing.

## Other open gates

- PW-01 physical-device acceptance remains deferred.
- CSS-01 retained cleanup debt is documented in `CSS_01_CSS_OWNERSHIP_MIGRATION.md` and `AUDIT_03E_CSS_OWNERSHIP_CLOSURE.md`.
- JRN-04 Global Quick Actions, JRN-06 shared System Data and JRN-07 Experience System remain separate proposed work.

## Documentation authority

- `IMPLEMENTATION_STATUS.md`: verified implementation state.
- `ROADMAP.md`: future work and deferrals.
- `EXPERIENCE_SYSTEM_SPEC.md`: Journey/Shell/Page contract.
- `JRN_03D_A_HOME_OWNERSHIP_AUDIT.md`: closeout evidence.
- `INDEX.md`: selective documentation entry point.

Merge, deployment and production transfer remain separate approval gates.


## Latest handoff — JRN-05B (2026-11-29)

**Verified main baseline:** `63c6b8f43616ae1f477e4307cec84f914ac3bcf1` (PR #230 merge).  
**Canonical contract:** `JRN_05B_PAGE_TRANSITION_LIFECYCLE_CONTRACT.md`.  
**Current phase:** Source Audit & Lifecycle Contract complete; runtime implementation not started.

Key source facts:
- Home Library launches Stocktake/Import through JourneyController push; Feature Page back/Home and Mobile popToHome dispatch through the controller; Shell Library dispatches Feature → Feature push.
- Stocktake and Stocktake Import register feature-owned Exit Guards. Home currently registers none.
- ActivePageHost renders one active lazy Page; destination-key changes replace/unmount the previous Page. Suspense is loading, not Page overlap.
- JourneyController validates, serializes, evaluates one current guard slot, commits the stack and records direction; it has no transition transaction or host completion acknowledgement.
- Home Logout calls App directly. Home has no guard and Feature Pages do not currently expose Logout; retain an App-owned external-exit guard handshake for any global/future Logout path.
- Logout's 360 ms CSS exit and 420 ms App delay are split; Reduced Motion suppresses CSS animation but does not currently remove the App delay.

Implementation contract:
- JourneyController owns transaction/guard/commit semantics.
- ActivePageHost owns bounded outgoing/incoming overlap and completion/abort.
- Guard registration becomes destination + instance scoped before overlapping Page mounts.
- App remains sole owner of authentication/session/logout; Shell remains presentation-only.
- Feature coordinators retain business state, guard prompts, persistence, camera and PWA blocker ownership.
- Reduced Motion retains perceptible non-spatial Page-change feedback.
- No Page Snapshot/Restore, keep-alive, router, backend or global business state.

Next: JRN-05C runtime implementation with tests-first coverage. Do not start by adding CSS to ActivePageHost; implement the transaction and guard ownership contract first.


## Latest handoff — JRN-05C Runtime Lifecycle

**Branch:** `feat/jrn-05c-runtime-page-lifecycle`  
**Baseline:** JRN-05B merge `bcd375dbf7988a7ddebeb23fe631a3f41dba153e`.  
**Report:** `JRN_05C_RUNTIME_LIFECYCLE_IMPLEMENTATION.md`.

Implementation now separates navigation acceptance from host completion:
- JourneyController validates, guards and creates the transaction; the committed stack remains unchanged until host completion.
- ActivePageHost prepares the lazy target while retaining the outgoing Page, coordinates direction-aware Enter/Exit and commits or aborts through transaction-ID acknowledgements.
- Page surfaces are keyed by instance ID so the incoming Page is promoted without a second mount.
- Exit Guards and Shell navigation registrations are Page-instance scoped. Incoming registrations do not overwrite outgoing ownership; promotion occurs only after commit, and abort cleanup cannot clear the source Page's navigation model.
- Home scroll/active-section restoration and state persistence are deferred until `isPageActive` becomes true.
- Target load failure or 20-second preparation timeout aborts and preserves the source.
- Shared AppErrorBoundary still reports pre-boot service-worker failure.
- Full motion: 260 ms. Reduced Motion: 180 ms opacity-only.
- Logout remains Home-only/App-owned with no Exit Guard by product decision; its CSS/App timing is aligned to 360/180 ms.

Existing Feature business state, guard decisions, scanner/camera ownership, PWA update blockers, Shell and HomeReturnContext are preserved. No keep-alive, Page Snapshot/Restore, router, backend or second motion framework is introduced.

- The overlap uses a shared grid cell to preserve source/target content height. After commit, Feature Pages reset to scroll origin; Home restores its saved HomeReturnContext scroll position, including zero.

**Automated validation:** PASS on PR #232 / CI #2263 (run `46214164899`): local-equivalent preflight, TypeScript, production + Pages builds, bundle comparison and Playwright 24/24. **Next:** merge PR #232, verify the post-merge Pages deployment, then complete physical iOS Safari and Android Chrome acceptance. Browser CI does not certify physical devices.


## Latest handoff — JRN-06A Exit Guard & Overlay audit (2026-11-29)

**Branch:** `docs/jrn-06a-exit-guard-overlay-audit`  
**Audited main:** `a7d59a00d7560f0cec40055e4e670c0283561430`  
**Report:** `JRN_06A_EXIT_GUARD_OVERLAY_AUDIT.md`  
**Phase:** JRN-06A source audit complete; documentation-only.

Source-backed findings:
- Stocktake and Stocktake Import already register Page-instance Exit Guards; feature coordinators remain the source of truth for dirty/busy/resource state.
- Both dirty-data prompts use feature-local `window.confirm()`. No shared Journey confirmation Overlay exists.
- The `confirm` guard resolution is declared but not consumed by a controller/Overlay handshake.
- `JourneyController.dispatch()` sets `isNavigating` before awaiting guard evaluation, even for no-guard/immediate-allow cases. JRN-06B must provide a clean fast path while retaining async wait/re-evaluation and stale-instance checks.
- Existing Overlay infrastructure has one shared reference-counted body-scroll-lock service, but no reusable modal stack/focus manager.
- ActivePageHost's incoming Suspense surface is target-preparation feedback, not an Exit Guard prompt.

Next: JRN-06B. Keep feature-owned dirty-state evaluation; replace only the duplicated native prompt presentation/handshake. Confirmation Stay must preserve source state; Confirm must close the Overlay before preparing the target and resume the original navigation intent exactly once. Clean exits must not show a visible loading/lock frame. Do not add a second body lock, duplicate dirty-state store, router or competing transition owner.
