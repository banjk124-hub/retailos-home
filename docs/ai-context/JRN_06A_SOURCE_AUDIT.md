# JRN-06A — System Journey, Exit Confirmation & Overlay Source Audit

**Status:** Audit complete; implementation not started.  
**Repository:** banjk124-hub/retailos-home  
**Audited baseline:** main after PR #234, merge commit 97065541f040fd3dfc61470dce862bb5db8cf2bd (2026-11-29).  
**Runtime baseline:** JRN-05C PR #232 merge, a7d59a00d7560f0cec40055e4e670c0283561430.  
**Scope:** JRN-03C Stocktake Import Page, JRN-05B lifecycle contract, JRN-05C runtime lifecycle, existing overlay architecture and navigation callsites.  
**Change boundary:** Source audit and documentation only. No runtime, tests, dependencies or build configuration changed.

## 1. Executive result

The repository already has a strong Journey transaction and Page lifecycle foundation, but it does **not** have the owner-requested Unified Exit Confirmation.

The main gap is precise:

- JRN-05C owns Page-instance Exit Guard registration and navigation transactions.
- Stocktake and Stocktake Import each detect their own unsafe-to-discard state.
- Both features invoke the browser-native window.confirm() from inside their own Guard evaluation and translate the answer into allow or block/stay.
- The shared Journey controller does not render or orchestrate a confirmation surface. A Guard result with resolution 'confirm' is currently treated as a rejected navigation, not as a request for a System confirmation.
- The existing overlay architecture shares body-scroll locking only. It does not provide a reusable System confirmation dialog, overlay stack or focus-trap manager.

Therefore JRN-06B should **connect and replace the duplicated exit-confirmation presentation**, not rebuild JourneyController, the Page Host, feature dirty-state ownership, business confirmations or the body-scroll-lock service.

## 2. Evidence-backed findings

| ID | Classification | Finding | Evidence / consequence |
|---|---|---|---|
| J06A-01 | **Existing** | JRN-05C has a transaction-based Journey controller and Page-instance Exit Guard registry. | registerExitGuard(owner, guard, identity) stores by Page instance and owner-safe cleanup checks registration identity. dispatch() serializes requests; target stack is committed only after host completion. |
| J06A-02 | **Missing** | There is no System-owned exit-confirmation orchestrator or shared exit-confirmation component. | The controller has no confirmation UI/continuation path. resolution: 'confirm' returns false; the runtime test explicitly expects the navigation to remain blocked. |
| J06A-03 | **Duplicate** | Stocktake and Stocktake Import each implement their own native discard confirmation inside their Exit Guard. | Both use window.confirm() and separately translate Confirm → allow, Cancel → block/stay. Native browser UI cannot meet the requested bright overlay/darkened backdrop/collapse behavior. |
| J06A-04 | **Existing; preserve** | Feature Guards already distinguish active operations that must wait from states that must stay. | Stocktake waits for busy, stays for scanner/pending-zone/clear-confirm; Import waits for busy/history/export work and stays for pending review/clear/new-session confirmations. |
| J06A-05 | **Existing; preserve separately** | PWA update blockers are independent of Journey Exit Guards. | Both features register registerPwaUpdateBlocker(...) separately from registerExitGuard(...). Their release-safety semantics must not be merged into navigation confirmation. |
| J06A-06 | **Missing / Conflict** | Home has no registered Exit Guard; Logout bypasses Journey and is App-owned. | Home has no registerExitGuard('home', ...). Home Logout calls onLogout; App handleLogout releases camera and starts the App-owned session/logout sequence directly. This conflicts with the newly owner-confirmed requirement that Logout be treated as Home exit for safe-exit orchestration. |
| J06A-07 | **Existing; partial** | Shared overlay infrastructure consists of reference-counted body-scroll locking and feature-owned surfaces. | bodyScrollLock.js / useBodyScrollLock are shared. Feature dialogs remain local. UI_OVERLAY_ARCHITECTURE.md explicitly says a reusable focus-trap/stack manager is not implemented. |
| J06A-08 | **Existing; partial** | Page Enter/Exit lifecycle, direction and source/destination identity are already centralized in ActivePageHost. | JRN-05C carries source/target destination keys and Page instance IDs; ActivePageHost retains outgoing/incoming surfaces and applies direction-specific Enter/Exit classes. |
| J06A-09 | **Missing** | Page transition Motion Blur is not implemented in the current Page transition keyframes. | ActivePageHost.css uses opacity and translate3d for forward/back/none; no blur filter or blur token is applied to those Page transition classes. |
| J06A-10 | **Risk / needs performance verification** | The no-guard path still enters an async dispatch/guard sequence, but no user-facing loading UI is driven by isNavigating. | dispatch() sets isNavigating: true before awaiting canExitPage(). canExitPage() is async and awaits Guard evaluation. Repository search found no external isNavigating consumer. This is state/microtask overhead, not proof of a visible loading frame. |
| J06A-11 | **Existing; distinguish** | A lazy target Page can show a preparation loading surface before its transition begins. | ActivePageHost wraps target resolution in Suspense with PageLoadingSurface for incoming surfaces. This is separate from Exit Guard/confirmation and must not be conflated with the no-dirty confirmation path. |
| J06A-12 | **Existing boundary** | In-app Page Back and Shell shortcuts use Journey commands; browser-history Back/Forward is not integrated. | Page Back uses pop; Mobile Feature shortcut uses popToHome; Shell libraries use push; unavailable Page fallback uses replace. Architecture docs explicitly defer URL/history/popstate integration. |
| J06A-13 | **Existing; preserve** | Workflow-specific confirmations are distinct from confirming Page exit. | Stocktake zone replacement and clear-data dialogs; Import pending-file review, new-session and clear-history dialogs; row deletion/export confirmation are business actions. They must remain feature-owned and must not be replaced by the global exit confirmation. |
| J06A-14 | **Partial** | New Page instances automatically receive Journey identity and shared host transition behavior, but feature-specific exit safety is opt-in through registration. | ActivePageHost wraps Page surfaces with JourneyPageIdentityProvider; a Page must still register its own Exit Guard when it has protected work. No global dirty-state detector exists, nor should one be invented. |

## 3. Detailed source trace

### 3.1 Journey contract and controller

- src/platform/journey/journey.types.ts lines 50–61 defines JourneyExitGuardResult as allow or block with resolution: wait | confirm | stay. The semantic confirm value is nested under block; it is not a first-class continuation result.
- src/platform/journey/journeyController.ts lines 88–96 registers and unregisters Guards by Page instance identity.
- journeyController.ts lines 98–132 serializes dispatch, validates the target, sets isNavigating, awaits the source Guard and creates a preparing transaction only after the Guard allows exit.
- journeyController.ts lines 232–248 returns immediately for no registered Guard, accepts allow, waits/re-evaluates only for resolution: wait, and returns false for confirm or stay.
- scripts/test-jrn-03a-controller-runtime.mjs explicitly asserts that a block/confirm result causes dispatch(pop) to return false with the message “unconfirmed exit must remain blocked”. A separate feature-owned test Guard can return allow after its own confirmation.
- JourneyController does not retain a suspended command awaiting a System overlay decision. JRN-06B needs a continuation/decision seam that preserves the original command and transaction identity.

### 3.2 Stocktake Exit Guard

Source: src/features/stocktake/components/StocktakeModule.tsx lines 87–122.

- busy → block/wait, with waitForSafeExit() resolved after the operation completes.
- scannerOpen → block/stay.
- pendingZone or showClearConfirm → block/stay.
- Uncommitted entry/manual input/barcode/quantity/zone text → browser-native window.confirm().
- Confirm → allow; Cancel → block/stay.
- The same feature separately registers its PWA update blocker.
- The scanner, zone replacement and clear-data overlays are workflow-specific; preserve their feature ownership.

### 3.3 Stocktake Import Exit Guard

Source: src/features/stocktake-import/components/StocktakeImportModule.tsx lines 171–220.

- busy, historyBusy or historyExportingId → block/wait; the Guard waits for operations and re-evaluates.
- pendingImport, showClearConfirm or showNewSessionConfirm → block/stay.
- Dirty zones or an in-memory result whose local history persistence failed → browser-native window.confirm().
- Confirm → allow; Cancel → block/stay.
- PWA update safety is registered separately.
- The Import workspace itself is a non-modal Page. Pending import review, new-session and clear-history surfaces are nested feature-owned alertdialogs.

### 3.4 Existing Overlay architecture

- src/shared/services/bodyScrollLock.js is the single reference-counted body scroll-lock service; src/shared/hooks/useBodyScrollLock.ts is its React binding.
- UI_OVERLAY_ARCHITECTURE.md records the existing owners and explicitly states that reusable focus-trap/overlay-stack management is not implemented.
- MotionSheet is a presentation primitive used for the Home Module Library sheet; it is not a semantic confirmation dialog or navigation transaction coordinator.
- Stocktake and Import have separate alertdialog markup and styles for their business workflows.
- No shared exit-confirmation component was found in the inspected source or component search.

### 3.5 Navigation and external exit paths

| Path | Current entry point | Journey command / owner | JRN-06 implication |
|---|---|---|---|
| Home → Stocktake / Import | Home Module Library | push | Uses current Home Guard if one exists; Home currently registers none |
| Feature → previous Page | Stocktake / Import Page Back | pop | Uses current feature Guard |
| Feature → Home | Mobile Feature shortcut | popToHome | Uses current feature Guard |
| Feature → another Feature | Desktop/Mobile Shell Library | push | Uses current feature Guard |
| Unavailable Page → Home | ActivePageHost fallback | replace | Uses current feature Guard path |
| Home → Login (Logout) | Home topbar → App callback | App-owned handleLogout, outside Journey | Must be reconciled with the new owner requirement; keep session/auth ownership in App |

The app does not currently use popstate, history.pushState or browser Back/Forward synchronization. The current Back contract is the in-app Page/Shell navigation path; browser-history integration is a separate deferred adapter.

### 3.6 Motion and no-dirty performance boundary

- ActivePageHost already retains source and target Page surfaces and applies direction-specific Enter/Exit classes. Push is forward; pop/popToHome is back; replace is neutral.
- Current Page keyframes use opacity and translate3d; no Page-level blur is present. Reduced Motion switches to opacity-only behavior.
- MOTION_CONFIG already owns Page transition durations, fallback durations and preparation timeout. Do not introduce a second timing registry.
- dispatch() writes isNavigating: true before awaiting Guard evaluation. No external UI consumer of isNavigating was found, so the audit does not claim this currently displays a loading spinner. The no-dirty path still incurs async/microtask and snapshot work; JRN-06B must verify the user-visible path and avoid introducing an extra confirmation/loading frame.
- Incoming lazy Page preparation may render the existing Suspense loading surface. Treat target readiness/loading as a separate concern from exit confirmation; do not hide a real load failure or remove the existing source-retention/abort guarantee.

## 4. Ownership boundaries to preserve

| Responsibility | Canonical owner | Do not move into |
|---|---|---|
| Business data, dirty baseline, persistence, workflow-specific prompts | Feature coordinator/Page | JourneyController, Shell or global dirty store |
| Exit-safety facts and operation waiters | Feature Guard | Shared overlay component |
| Navigation intent, source/target, transaction serialization and commit/abort | JourneyController | Page-local navigation implementation |
| Shared exit-confirmation orchestration/presentation | System-level Journey integration (to be implemented) | Each Page independently |
| Page retention, target readiness and Enter/Exit lifecycle | ActivePageHost | Feature coordinator or Shell |
| Body scroll lock | Existing shared bodyScrollLock service | New overlay-specific lock manager |
| PWA update activation blockers | Existing PWA update-safety service and feature owners | Journey exit-confirmation flow |
| Authentication/session/logout | App | Authenticated Page stack |

## 5. JRN-06B implementation plan derived from audit

1. **Extend the existing Guard-to-Journey seam; do not replace the registry.** Introduce an explicit confirmation request/result contract that can carry the feature-specific explanation/action context needed by the shared overlay. Preserve wait and stay semantics.
2. **Add one System-owned confirmation surface and coordinator.** It suspends the original navigation intent; it must not dispatch a second command. Use the existing body-scroll-lock service and define focus entry/return, keyboard dismissal, accessibility semantics and overlay exit lifecycle.
3. **Migrate only Page-exit discard prompts.** Replace the two window.confirm() calls inside the Stocktake and Stocktake Import Exit Guards with the shared System confirmation contract. Keep feature-specific dirty-state evaluation and copy/context with the feature. Do not migrate row deletion, export confirmation, zone replacement, pending-import review, new-session or clear-history confirmations.
4. **Keep operation policy distinct.** Active operations continue to wait/re-evaluate; workflow states that cannot safely leave continue to stay/block; only genuine discard-risk state requests confirmation.
5. **Integrate App-owned Logout as an external exit handshake.** The App remains the authentication/session owner. Before App performs Logout, the active Home Page must be allowed to return ALLOW/CONFIRM/BLOCK through the same System policy. The decision must not turn Login/Identity into fake Journey destinations.
6. **Preserve fast ALLOW.** A Page with no Guard, or a Guard that synchronously reports allow, must not show confirmation or a confirmation-specific loading state. Avoid an unnecessary rendered isNavigating/loading phase before the decision. Measure the path rather than assuming a microtask is a visible frame.
7. **Keep the current transition transaction.** After confirmation exit completes, resume the same target/action/direction and then use existing ActivePageHost prepare/transition/complete/abort behavior.
8. **Add tests before migration.** Cover ALLOW without overlay, CONFIRM + Stay, CONFIRM + Confirm exactly once, repeated activation, BLOCK, WAIT/re-evaluation, source identity changes, abort/failure, Logout handshake, Reduced Motion and feature-specific business confirmation regression.

## 6. JRN-06C–06E follow-through

- **JRN-06C:** extend the existing ActivePageHost motion contract only; add the approved Motion Blur treatment to source/destination choreography without a second animation framework. Keep Reduced Motion non-spatial and verify low-end/mobile performance.
- **JRN-06D:** exercise Home push, Feature pop, popToHome shortcut, Feature-to-Feature push, replace fallback, App Logout external exit, abort, confirm and stay. Browser Back/Forward remains out of scope unless separately approved.
- **JRN-06E:** make Page onboarding contract explicit: Page identity and host transition are automatic; feature safety is declared through the canonical Guard contract; Pages never implement global confirmation/navigation/motion. Add static/runtime tests that prevent bypass and duplicate system mechanisms.

## 7. Non-goals and preserved mechanisms

- No second dirty-state store or generic global form observer.
- No second overlay stack, focus manager or body-scroll-lock service unless later evidence proves the current contract insufficient.
- No changes to PWA update blockers or release activation semantics.
- No migration of business confirmations into the exit confirmation.
- No router, browser-history adapter, Page Snapshot/Restore, keep-alive, backend, global business store or second motion framework.
- No runtime code or test changes in JRN-06A.

## 8. Unverified items / release gates

- No physical-device confirmation-overlay behavior exists to verify yet; iOS Safari and Android Chrome remain separate QA gates.
- No frame-time/performance trace has been captured for the no-dirty dispatch path or incoming lazy-load surface.
- Browser-history Back/Forward is not integrated.
- The exact visual design, timing and blur amount for the new shared confirmation/motion must be finalized against the owner-approved interaction contract and low-end device constraints.
- This audit is source-backed; it does not claim the new System overlay has been implemented or that any runtime regression has been fixed.

## 9. Phase result

**JRN-06A is complete.** The primary missing seam is the System-owned confirmation continuation between feature Guard decision and the existing Journey transaction. The replacement plan is defined above. Proceed to JRN-06B only after reviewing this audit; JRN-06A itself makes no runtime changes.


## 10. Direct source and test references

- [Journey Guard result contract](https://github.com/banjk124-hub/retailos-home/blob/main/src/platform/journey/journey.types.ts#L50-L61)
- [JourneyController Page-instance Guard registration and dispatch](https://github.com/banjk124-hub/retailos-home/blob/main/src/platform/journey/journeyController.ts#L88-L132)
- [JourneyController Guard evaluation / wait handling](https://github.com/banjk124-hub/retailos-home/blob/main/src/platform/journey/journeyController.ts#L232-L248)
- [Stocktake Exit Guard](https://github.com/banjk124-hub/retailos-home/blob/main/src/features/stocktake/components/StocktakeModule.tsx#L87-L122)
- [Stocktake Import Exit Guard](https://github.com/banjk124-hub/retailos-home/blob/main/src/features/stocktake-import/components/StocktakeImportModule.tsx#L171-L220)
- [ActivePageHost source/target surfaces and Suspense loading fallback](https://github.com/banjk124-hub/retailos-home/blob/main/src/platform/journey/ActivePageHost.tsx#L85-L105)
- [ActivePageHost directional Page transition keyframes](https://github.com/banjk124-hub/retailos-home/blob/main/src/platform/journey/ActivePageHost.css#L42-L64)
- [App-owned Logout](https://github.com/banjk124-hub/retailos-home/blob/main/src/App.tsx#L60-L78)
- [Home Logout action](https://github.com/banjk124-hub/retailos-home/blob/main/src/features/home/HomeScreen.tsx#L461)
- [Mobile Feature shortcut popToHome](https://github.com/banjk124-hub/retailos-home/blob/main/src/platform/shell/FeatureMobileShortcuts.tsx#L20)
- [Stocktake workflow confirmation surfaces](https://github.com/banjk124-hub/retailos-home/blob/main/src/features/stocktake/components/StocktakePresentation.tsx#L340-L368)
- [Stocktake Import review and nested confirmation surfaces](https://github.com/banjk124-hub/retailos-home/blob/main/src/features/stocktake-import/components/StocktakeImportPresentation.tsx#L136-L173)
- [Shared body-scroll-lock service](https://github.com/banjk124-hub/retailos-home/blob/main/src/shared/services/bodyScrollLock.js)
- [Existing MotionSheet primitive](https://github.com/banjk124-hub/retailos-home/blob/main/src/shared/motion/MotionSheet.tsx)
- [Controller runtime test for confirm/stay behavior](https://github.com/banjk124-hub/retailos-home/blob/main/scripts/test-jrn-03a-controller-runtime.mjs#L108-L118)
- [Stocktake Page guard and feature confirmation contract tests](https://github.com/banjk124-hub/retailos-home/blob/main/scripts/test-jrn-03b-stocktake-page.mjs)
- [Stocktake Import guard and nested confirmation contract tests](https://github.com/banjk124-hub/retailos-home/blob/main/scripts/test-jrn-03c-stocktake-import-page.mjs)
- [Existing Overlay ownership and accessibility boundaries](https://github.com/banjk124-hub/retailos-home/blob/main/docs/ai-context/UI_OVERLAY_ARCHITECTURE.md)
