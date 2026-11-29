# JRN-05C — Runtime Lifecycle Implementation

**Status:** Merged to main via PR #232 at `a7d59a00d7560f0cec40055e4e670c0283561430`. Latest exact-head automated validation PASS: CI #2267 (run `46214500289`, head `1ad5895b76bcf6485601c48471c14447da080bc2`). Physical iOS Safari and Android Chrome acceptance remains a separate, unverified release gate.  
**Baseline:** JRN-05B merge `bcd375dbf7988a7ddebeb23fe631a3f41dba153e`.  
**Branch:** `feat/jrn-05c-runtime-page-lifecycle`.  
**Scope:** JourneyController transaction, Page-instance Exit Guard ownership, ActivePageHost outgoing/incoming lifecycle, Page error/timeout recovery, Home activation handoff, Reduced Motion and Logout timing alignment.

## 1. Implementation summary

JRN-05C replaces the previous single-Page immediate-commit lifecycle with a controller/host transaction. The previous single-slot guard and immediate destination replacement are retired rather than kept as a parallel code path.

### Controller transaction

- `JourneyController.dispatch()` validates the command and serializes navigation.
- The committed stack and active Page instance ID remain unchanged while the outgoing Page Guard is evaluated and while the target Page is prepared/animated.
- Accepted dispatch creates a unique transaction with source/target destination keys, source/target Page instance IDs, direction and phase (`preparing` → `transitioning`).
- Dispatch resolves `true` when the transaction is accepted, allowing Shell/Home launchers to close their Library surfaces immediately. It does not claim the transition has completed.
- `markTransitionReady(id)`, `completeTransition(id)` and `abortTransition(id)` are host acknowledgements. Stale IDs and duplicate terminal acknowledgements are rejected.
- Only `completeTransition` atomically commits the target stack and active Page instance ID, increments revision, promotes the target Page instance and releases the navigation lock. ActivePageHost derives its active surface from this controller snapshot; it does not maintain a competing active-Page state. Abort leaves the committed source stack untouched.
- `lastTransition` records the terminal ID and outcome for deterministic verification.

### Guard ownership

- Replaced the single `exitGuard` slot with a map keyed by Page instance ID.
- Every Page surface receives a stable `JourneyPageIdentity` through `JourneyPageIdentityProvider`.
- Stocktake and Stocktake Import register their existing feature-owned guards against that identity.
- The controller evaluates only the active outgoing Page instance. An incoming Page can register its own guard during overlap without overwriting the outgoing registration.
- After commit, the target Page instance becomes authoritative. Stale cleanup removes only the exact registration it created.
- Existing feature rules, confirmation prompts, waiters, persistence, camera and PWA blockers remain inside their coordinators.

### ActivePageHost lifecycle

- The source Page remains mounted while the lazy target resolves. The target loading feedback is translucent; it does not replace the source Page.
- During overlap, the two surfaces share a CSS Grid cell. The host retains the maximum source/target content height, avoiding document-height collapse and scroll clamping while the outgoing Page is still visible. Horizontal overflow from directional transforms is clipped at the Page host.
- The target is prepared only after the source Guard approves.
- Once the target's lazy Page subtree commits, the host starts coordinated Enter/Exit animations in the direction supplied by JourneyController.
- The outgoing Page becomes inert once the Guard approves. The incoming loading status remains accessible while preparing; the resolved incoming Page becomes inert during the visual overlap and interactive only after commit.
- Page surfaces are keyed by their Page instance IDs. This is intentional: React promotes the already-mounted incoming surface to active instead of unmounting and remounting the target after the transition. Feature initialization, local component state and subscriptions therefore are not restarted at the handoff boundary.
- Animation completion waits for both Page surfaces, with a bounded host fallback. A target that does not become ready within 20 seconds aborts.
- Target render/lazy-load errors use the shared `AppErrorBoundary` with an error callback. The boundary retains its existing pre-boot `APP_BOOT_FAILED` behavior; a failed target aborts the transaction and leaves the source Page usable.
- No Page keep-alive cache or Page Snapshot/Restore was added.

### Home return continuity

A Home target mounts as an incoming Page before commit. Restoring `window.scrollY` or recalculating Home's active section during that preparation would move the still-visible outgoing Page and overwrite the saved Home state.

To prevent that:
- `JourneyPageProps.isPageActive` is false for staged/outgoing Pages and true only for the committed active Page.
- Home defers scroll restoration, active-section synchronization and Home UI-state persistence until it is promoted.
- The existing `HomeReturnContext` remains ephemeral navigation context; it is not moved into a new persistence layer.

## 2. Motion behavior

| State | Page Enter/Exit | Completion fallback |
|---|---:|---:|
| Full motion | 260 ms, direction-aware transform + opacity | 520 ms |
| Reduced Motion | 180 ms, opacity-only; no spatial travel | 280 ms |
| Replace (`none`) | Neutral opacity handoff | Same bounded fallback |

The Page transition remains perceptible under Reduced Motion. The implementation does not depend exclusively on CSS animation events; cancellation or suppressed events cannot leave navigation locked.

### Logout boundary

Logout remains:
- Home-only through the existing Home Logout control.
- App-owned and outside the authenticated Page stack.
- Not protected by a Journey Exit Guard under the explicit product decision; no new external-exit bridge was added.

The audited 420 ms App delay is replaced with a matched App/CSS lifecycle:
- Full motion: 360 ms.
- Reduced Motion: 180 ms opacity-only.

Camera release remains immediate; session/name clearing and cached module-data cleanup retain their existing ordering after the visual exit.

## 3. Replacement and integration audit

| Previous implementation | Replacement | Integration preserved |
|---|---|---|
| One mutable `exitGuard` registration | Page-instance-scoped Guard map | Stocktake/Import evaluate, wait, confirm and cleanup logic |
| Immediate stack mutation on Guard approval | Preparing/transitioning transaction with host commit/abort | push/pop/popToHome/replace, direction, HomeReturnContext |
| One active Page surface | Keyed outgoing/incoming surfaces | Persistent Shell, Home presentation root and lazy registry |
| One mutable Shell navigation registration | Page-instance registration map | Existing Home/Stocktake/Import navigation models and owner-scoped cleanup |
| Page destination-key error boundary replacing active content | Shared AppErrorBoundary per Page instance with target abort callback | Root boot-health and service-worker failure reporting |
| Immediate Home scroll/section restoration on mount | `isPageActive` handoff | Home section, search and scroll restoration without changing its store |
| Fixed 420 ms Logout delay | Matched 360/180 ms App/CSS timing | App auth/session ownership and camera/cache cleanup |

No duplicate router, second transition framework, new backend, Page cache, global feature state or replacement persistence store was introduced.

## 4. Automated coverage added/updated

### Controller/runtime contracts
- Guard allow, stay, confirm, wait/re-evaluation, thrown error and bounded wait exhaustion.
- Outgoing/incoming guard staging and promotion only after commit.
- Exact-owner cleanup and stale registration protection.
- Stack remains committed to the source during preparation and animation.
- Duplicate dispatch, stale readiness/completion, duplicate completion, abort and navigation-lock recovery.
- Terminal completed/aborted outcome recording.

### Page Host/ownership contracts
- Page identity provider and per-instance guard registration.
- Shell navigation staging/promotion and exact-instance cleanup during overlap/abort.
- Keyed Page instance promotion; no target remount at commit.
- Both staged surfaces inert until promotion.
- Home scroll restoration and persistence deferred until active.
- Shared AppErrorBoundary callback and boot-failure reporting retained.
- Reduced Motion and Logout timing contracts.

### Browser coverage
- Existing Home → Stocktake → Home → Stocktake Import → Home workflow now waits for transition settlement.
- Full-motion forward/back animation evidence.
- Reduced Motion opacity-only Page handoff and bounded duration.
- Lazy target chunk failure aborts and preserves the source Home Page.

## 5. Validation status and acceptance gates

The latest exact-head automated acceptance gates passed on PR #232, CI #2267 (run `46214500289`, head `1ad5895b76bcf6485601c48471c14447da080bc2`):
- Local-equivalent preflight passed, including Journey/feature ownership contracts, scanner/PWA regressions and static lifecycle tests.
- TypeScript, production build and GitHub Pages build passed.
- Chromium browser suite passed: 24/24 tests, including Home ↔ Feature, Feature → Feature, Stocktake recovery, Home scroll restoration, Reduced Motion and lazy target failure/abort.
- Bundle comparison against the JRN-05B main baseline passed: entrypoint gzip decreased 2.2%; total gzip decreased 0.4%.
- Source review confirms the previous single-slot guard and immediate-commit path are replaced; no parallel legacy Page host/guard path is retained.

A non-blocking esbuild CSS warning (`Unexpected "}"`, `<stdin>:419`) is present in both baseline and PR builds; it predates JRN-05C and is not introduced by this change.

Physical iOS Safari and Android Chrome acceptance remains a separate release gate; browser CI does not certify physical devices.

## 6. Deferred boundaries

- Page Snapshot/Restore and keep-alive remain out of scope.
- Login → Identity → Home remains the separate App-owned authentication journey.
- Logout remains Home-only and has no Page Exit Guard.
- Feature Page business state, camera and PWA safety remain feature-owned.
- Future global/Feature Logout or additional registered Pages require their own source/guard lifecycle audit before being added to this contract.


## Successor audit — JRN-06A (2026-11-29)

JRN-06A source audit is complete; see [JRN_06A_SOURCE_AUDIT.md](./JRN_06A_SOURCE_AUDIT.md). The audit confirms the JRN-05C transaction and Page-instance Guard registry are the correct foundation. The unified System exit-confirmation continuation is not implemented; Stocktake and Import currently own separate native discard prompts. No JRN-05C runtime changes are implied by the successor audit.
