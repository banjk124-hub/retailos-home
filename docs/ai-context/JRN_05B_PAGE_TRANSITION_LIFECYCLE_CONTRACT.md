# JRN-05B — Page Transition Lifecycle Contract

**Status:** Source audit and lifecycle contract complete; documentation-only.  
**Repository:** `banjk124-hub/retailos-home`  
**Audited baseline:** `main` at `63c6b8f43616ae1f477e4307cec84f914ac3bcf1` (2026-11-28 17:37 +0700).  
**Predecessor:** JRN-05A, PR #230.  
**Scope:** Authenticated Page navigation callbacks, active Page guards, Page mount/unmount, transition ownership, Logout handoff, Reduced Motion and failure semantics.  
**Non-scope:** Runtime implementation, motion redesign, duration/easing selection, Page Snapshot/Restore, keep-alive, router/history, business workflow changes, persistence or backend changes.

## 1. Executive result

JRN-05B establishes the contract required before implementing Page-to-Page transitions.

1. `JourneyController` remains the authority for typed destination navigation, validation, guard evaluation, navigation serialization, direction and transition transaction state.
2. `ActivePageHost` becomes the authority for Page presentation lifecycle: retaining the outgoing Page, resolving/mounting the incoming Page, coordinating overlap, applying Enter/Exit states, and reporting completion or failure.
3. The authenticated Shell remains persistent presentation chrome. It does not own Page lifecycle policy, Page business state, feature guards or transition timing.
4. The outgoing and incoming Page must coexist for a bounded visual overlap. A simple CSS animation on the current Page is insufficient because the current host replaces the Page immediately when the active destination key changes.
5. The outgoing Page must pass its existing Exit Guard before any visual exit begins. A blocked or failed guard leaves the current Page mounted and visually stable.
6. Feature business state, camera ownership, persistence, PWA blockers and guard decisions remain inside their existing feature coordinators. Transition completion must never be the only mechanism responsible for resource cleanup.
7. Login, Identity and Logout remain App-owned authentication journeys. They are not destinations in the authenticated Page stack. An App-owned external exit must use a narrow guard handshake with the current Page; it must not be represented as a fake Page pop.
8. Reduced Motion changes the visual choreography, not the navigation lifecycle: Page identity, readiness, handoff, completion and failure handling remain deterministic, with perceptible but non-spatial feedback.

No runtime files were changed in this phase.

## 2. Repository and branch verification

- `main` was read from GitHub and verified at `63c6b8f43616ae1f477e4307cec84f914ac3bcf1`.
- PR #230 is merged. Its merge commit is the current main head.
- PR #229 remains open and is based on the pre-PR-230 commit `6f3ee077e4a4b45af47b4490aa32a93ef639c59f`. It is an earlier documentation-only JRN-05 proposal, not the current source baseline. This JRN-05B work is based on current main and does not depend on merging PR #229.
- All source observations below are from the current main tree at the audited baseline, not from the stale code-search index.

## 3. Source audit — actual navigation and exit triggers

### 3.1 Navigation trigger inventory

| Current Page | User/action source | Actual callback / command | Guard path | Result |
|---|---|---|---|---|
| Home | Home Module Library | `launchFeaturePage(moduleId)` → `JourneyController.dispatch(push)` | Controller evaluates the registered current-Page guard; Home currently registers none | Home → Stocktake or Stocktake Import |
| Stocktake | Page Home/back action | `returnHome` → `dispatch(pop)` | Stocktake coordinator's Exit Guard | Stocktake → previous stack Page |
| Stocktake | Mobile Feature shortcut | Shell shortcut → `dispatch(popToHome)` | Same active Page guard | Stocktake → Home |
| Stocktake Import | Page Home/back action | `returnHome` → `dispatch(pop)` | Import coordinator's Exit Guard | Import → previous stack Page |
| Stocktake Import | Mobile Feature shortcut | Shell shortcut → `dispatch(popToHome)` | Same active Page guard | Import → Home |
| Stocktake ↔ Import | Desktop/Mobile Shell Module Library | `dispatch(push)` | Current Feature Page Exit Guard | Push the other ready Feature Page |
| Unavailable Page fallback | ActivePageHost fallback action | `dispatch(replace, home)` | Controller's current guard path | Replace with Home when allowed |
| Home | Logout topbar action | `onLogout` → App `handleLogout` directly | No JourneyController dispatch or external-exit handshake | App-owned Logout journey |

The Home Library launcher closes its Library surface before dispatch and restores it if dispatch is rejected. Shell Library launchers close their own surface only after a successful dispatch. Feature Page return controls do not mutate the stack directly; they dispatch through JourneyController.

### 3.2 Guard registration and behavior

- `StocktakeModule` registers owner `stocktake` in a layout effect. Its guard waits for busy work, blocks while the scanner is open or a confirmation is pending, and asks before discarding uncommitted input.
- `StocktakeImportModule` registers owner `stocktake-import`. Its guard waits for busy/history/export operations, blocks pending confirmations, and asks before discarding dirty zones or an unpersisted result.
- Both feature coordinators own their own state and cleanup. The Page host must not reproduce these rules.
- Home currently has no `registerExitGuard` call. Its overlays and Home scanner are local to Home; the feature launch callback closes the Library but does not expose a general Page-exit lifecycle callback.
- `JourneyController.registerExitGuard` currently stores one active registration. That is sufficient while exactly one Page is mounted, but it is not a complete contract for a bounded two-Page overlap: the incoming Page could register while the outgoing Page is still mounted and overwrite the outgoing registration.

### 3.3 Logout finding — corrected scope

The visible Logout button is currently rendered by Home. Stocktake and Stocktake Import do not render a Logout action, although the common Page props carry an `onLogout` callback.

The Home Logout path does call App directly and does not consult JourneyController. However, Home currently has no registered Exit Guard, and the current Feature Pages do not expose Logout. Therefore, the normal visible Home Logout path does not presently skip a registered Stocktake/Import guard. The architectural gap is that the App callback has no active-Page guard handshake if Logout is later surfaced globally or invoked while a Feature Page is active. This is a latent cross-owner gap, not evidence that the current Home button can bypass a Feature Page guard.

## 4. Current Page lifecycle — AS-IS

### 4.1 ActivePageHost

Current implementation:
- Reads the current Journey snapshot and derives one active destination/key.
- Resolves exactly one Page from the lazy registry.
- Renders Home or a Feature Page under a destination-keyed error boundary and Suspense.
- When the destination key changes, React replaces the old Page tree; the previous Page unmounts as the new destination renders.
- Suspense provides a loading surface, but it is not an outgoing/incoming transition protocol.
- No outgoing Page retention, incoming Page readiness signal, overlap state, transition ID, completion acknowledgement or abort handshake exists.

### 4.2 JourneyController

Current implementation:
- Validates push/replace destinations and rejects duplicate destinations.
- Serializes dispatch through `isNavigating`.
- Evaluates the current Page Exit Guard before mutating the stack.
- Supports `allow`, `block/stay`, `block/confirm`, and `block/wait`; wait is bounded to eight guard attempts and failures fail closed.
- Commits the new stack and records direction: push → `forward`; pop/popToHome → `back`; replace → `none`.
- Does not expose a transition transaction or wait for the Page host to complete visual lifecycle work.

### 4.3 Existing motion references

- Logout applies `.app-transition-leave` to the ActivePageHost wrapper. `theme.css` defines a 360 ms `app-leave` animation ending at opacity 0, scale .985 and blur 6px.
- `native-experience.css` overrides the easing with `--motion-ease-exit`, currently `cubic-bezier(.4, 0, 1, 1)`, and suppresses the animation under `prefers-reduced-motion`.
- App separately waits 420 ms before session/name clearing and cached-module-data cleanup. Cache cleanup is asynchronous.
- Persistent Shell navigation is outside the fading wrapper.
- Login → Identity → Home has a separate App-owned choreography and must remain a separate journey family.
- Directional motion presets exist, but ActivePageHost does not consume them for Page navigation.

Logout is a sequencing and exit-quality reference only. Its exact duration, easing, blur, scale, delay and Shell composition are not a universal Page transition preset.

## 5. Required lifecycle contract — TO-BE

### 5.1 Ownership boundaries

| Owner | Owns | Must not own |
|---|---|---|
| App | Authentication state, employee session, Login/Identity/Logout, cache/session cleanup, app/PWA lifecycle | Authenticated Page stack, Feature Page guards, Page overlap rendering |
| JourneyController | Destination validation, command semantics, current-Page guard decision, navigation lock, direction, transaction identity/state, commit/abort | DOM animation, CSS, Page business state, resource cleanup |
| ActivePageHost | Outgoing/incoming Page instances, lazy readiness, visual overlap, inert/interactive presentation, Enter/Exit classes, animation completion/fallback, transition error boundary | Business decisions, data persistence, camera policy, guard prompts |
| Feature coordinator | Feature state, Exit Guard decisions, persistence, operation waiters, camera/resource lifecycle, PWA blockers | Global navigation stack, Page transition timing |
| Persistent Shell | Navigation chrome and Shell-owned navigation controls | Page transition state machine or feature workflow rules |

### 5.2 Lifecycle phases

A successful Page navigation must follow this ordered lifecycle:

1. **Idle / stable** — one destination is active; its Page and guard are authoritative.
2. **Request / validate** — dispatch validates the command, destination readiness and duplicate/current-destination conditions; controller acquires the navigation lock and creates a unique transaction identity.
3. **Guard** — evaluate the outgoing Page's registered Exit Guard. A wait result waits for the feature-owned safe-exit signal and re-evaluates within the existing bounded policy. Confirm/stay decisions remain feature/user-owned. No Exit animation starts before allow.
4. **Prepare incoming** — keep the outgoing Page mounted and visible. Resolve the incoming lazy Page. A loading state may be presented without replacing or unmounting the outgoing Page. If incoming preparation fails, abort and keep the outgoing Page active.
5. **Overlap / transition start** — after the incoming Page is ready to render, keep both Page surfaces mounted for a bounded interval. Start outgoing Exit and incoming Enter as one coordinated transition, with direction supplied by JourneyController. Prevent user actions from being applied to both Pages during the overlap.
6. **Complete / commit** — ActivePageHost reports completion for the matching transaction. JourneyController commits the target destination, makes the incoming Page/guard authoritative, releases the outgoing Page, increments revision and unlocks navigation.
7. **Abort / recovery** — on preparation failure, invalid/stale completion, unmount or unrecoverable animation failure, reject the transaction, release the incoming Page, retain the outgoing Page, and release the navigation lock. Never strand the app in a permanently navigating state.

The visual overlap is a bounded presentation lifecycle, not Page keep-alive or Page Snapshot/Restore. The outgoing Page is unmounted after its exit completes; it is not retained as an inactive cache.

### 5.3 Controller/host handshake

The implementation must expose a small, typed transaction contract rather than infer lifecycle from a changed destination key.

Minimum transaction information:
- Unique transaction ID.
- Source and target destination identities/keys.
- Direction (`forward`, `back`, `none`).
- Lifecycle phase (preparing, transitioning, completed/aborted).
- A host-to-controller completion/abort acknowledgement tied to the transaction ID.

Controller requirements:
- Do not commit the destination stack before guard approval.
- Do not allow a second dispatch while a transaction is active.
- Ignore stale completion/abort callbacks whose transaction ID does not match the active transaction.
- Keep the source destination as the authoritative current destination until the transition completion is acknowledged.
- Commit exactly once; every terminal path releases the navigation lock.
- Preserve current push/pop/popToHome/replace semantics and HomeReturnContext behavior.

Host requirements:
- Retain the outgoing Page instance until exit completion.
- Resolve and mount the incoming Page only after the outgoing guard allows exit.
- Coordinate Enter/Exit from one transaction and one direction value.
- Disable interaction on the outgoing surface at transition start; prevent duplicate interaction during overlap.
- Do not unmount the outgoing Page merely because the incoming lazy chunk is still loading.
- Use a bounded completion fallback in addition to animation events so missing/cancelled CSS events cannot deadlock navigation.
- Keep loading/error recovery local to the host; a failed incoming Page must not destroy the still-valid outgoing Page.

### 5.4 Guard identity during overlap

The current single-slot `exitGuard` registration is not sufficient once two Page components can be mounted concurrently.

Required behavior:
- Associate guard registration with the stable destination key and a unique Page instance/owner token.
- During overlap, the outgoing Page's guard remains authoritative for the in-flight exit; the incoming Page's guard is staged and must not replace it prematurely.
- After commit, the incoming Page's guard becomes authoritative.
- Unregistering an outgoing Page must never clear a newer incoming registration.
- A stale guard result from a Page instance that is no longer the transaction source must fail closed.
- Preserve the existing feature-owned `evaluate` and `waitForSafeExit` behavior. Do not move confirmation or dirty-state logic into JourneyController or ActivePageHost.

### 5.5 Resource and side-effect safety

- A guard must approve exit before the outgoing Page becomes inert or begins Exit.
- Feature operations that are unsafe to interrupt must finish or block before overlap starts.
- Resource cleanup must be triggered by the feature's own exit/unmount lifecycle or an explicit exit-start hook where immediate release is required. Animation completion must not be the sole cleanup trigger.
- Camera ownership remains in the camera session/feature integration. The host must not call camera APIs.
- PWA update blockers may temporarily coexist during overlap; each Page unregisters only its own blocker. The App-level transition blocker remains App-owned.
- Incoming Page initialization begins only after navigation has passed validation and the outgoing guard. It must not be used as a hidden prefetch mechanism before user intent/guard approval.

### 5.6 Direction and transition semantics

| Controller direction | Meaning | Required presentation behavior |
|---|---|---|
| `forward` | Push a deeper destination | Incoming Page reads as forward progression; outgoing Page exits in the opposing direction |
| `back` | Pop/popToHome | Incoming Page reads as return; outgoing Page exits in the opposing direction |
| `none` | Replace without stack progression | Neutral, non-directional handoff; it is not equivalent to no lifecycle |

Enter and Exit must be coordinated so that there is no blank frame or period in which neither Page is visually represented. The exact overlap offset, motion distance, opacity curve, duration and easing are intentionally not selected in JRN-05B; they belong to the subsequent motion implementation/validation slice.

### 5.7 Reduced Motion

Reduced Motion must preserve the same controller/host transaction, guard, readiness, overlap, commit and recovery semantics.

Visual policy:
- Remove nonessential spatial travel, scale, blur and parallax.
- Prefer a restrained opacity/surface handoff or another low-motion cue.
- Keep a perceptible indication that the destination changed; do not make the interaction appear unresponsive.
- Do not bypass guards, skip resource cleanup, or change stack semantics.
- Ensure the completion fallback works when CSS animation is suppressed or reduced to near-zero duration.
- Keep Logout's App-owned timing aligned with its CSS exit. JRN-05C resolves the audited 420 ms mismatch with matched 360 ms full-motion and 180 ms opacity-only Reduced Motion exits; no Logout Exit Guard is introduced.

No numeric Reduced Motion duration is selected here.

## 6. App-owned Logout boundary — product decision

Logout remains an App authentication action, not an authenticated Page navigation command.

- The only current Logout entry point is the Home Logout control.
- App remains the sole owner of session/name/cache cleanup and the auth-state switch to Login.
- Logout does not push, pop or replace the Journey stack.
- **No Journey Exit Guard is required for the current Logout flow.** The product owner explicitly confirmed that Logout is Home-only and there is no business input/state on that path that needs an additional exit confirmation.
- Do not add a generic external-exit guard bridge or duplicate feature guard policy for Logout.
- If Logout is later exposed from a Feature Page or globally from Shell, re-audit that new entry point as a separate scope before changing this decision.

The existing Logout visual/timing split (CSS exit and App delay) remains a separate cleanup consideration. It must not be used as a reason to introduce a Page Exit Guard.

## 7. Protected invariants

- Keep Login, Identity and Logout outside the authenticated Page stack.
- Keep App as the sole authentication/session owner.
- Keep JourneyController as the sole typed Page navigation authority.
- Keep Shell persistent and free of feature business state.
- Keep Page registry/readiness and stable destination IDs as the source of truth.
- Keep Stocktake/Import state, persistence, operation waiters, Exit Guards, camera lifecycle and PWA blockers feature-owned.
- Preserve HomeReturnContext as ephemeral section/search/scroll/focus navigation context only.
- Do not add Page Snapshot/Restore, keep-alive caching, global business state, router/history or backend dependencies.
- Do not make Page unmount/resource cleanup depend exclusively on animation completion.
- Do not impose Logout's exact motion values on all Pages.

## 8. Findings carried into implementation

| ID | Finding | Severity | Implementation response |
|---|---|---|---|
| J05B-F01 | ActivePageHost rendered one active Page and immediately replaced it on destination-key change | Resolved in JRN-05C: keyed outgoing/incoming surfaces with host acknowledgement and bounded completion |
| J05B-F02 | JourneyController committed stack immediately after guard and had no transition transaction | Resolved in JRN-05C: prepare/transition/complete/abort transaction and stale-ack protection |
| J05B-F03 | Exit Guard registry was single-slot and could not safely model two mounted Page owners | Resolved in JRN-05C: Page-instance registry, destination identity validation and exact-owner cleanup |
| J05B-F04 | Home has transient overlays and scanner presentation but no Exit Guard | Resolved for current flows: overlays remain Home-owned and unmount with Home; scanner lease cancellation remains Home-owned. No dirty business state requires a Home Exit Guard today |
| J05B-F05 | Logout is App-direct and Home-only; no guard is needed for the current flow by product decision | Resolved by preserving App ownership and keeping Logout Home-only; re-audit only if exposed elsewhere |
| J05B-F06 | Logout CSS exit and fixed App delay were mismatched under Reduced Motion | Resolved in JRN-05C: 360 ms full-motion / 180 ms opacity-only reduced exit, matched App teardown timing |
| J05B-F07 | Page transitions had no coordinated Reduced Motion behavior | Resolved in JRN-05C: opacity-only 180 ms handoff under the same transaction and completion fallback |
| J05B-F08 | Lazy-load failure replaced the current Page after destination commit | Resolved in JRN-05C: retain source until target readiness; abort on error or 20-second preparation timeout |

## 9. Validation required for JRN-05C implementation

Automated contract/runtime coverage must include:
- Guard allow, stay, confirm, wait, rejection, thrown error and wait-limit exhaustion.
- Source Page remains mounted and visible while the target lazy chunk is loading.
- Incoming preparation failure aborts and leaves source Page usable.
- Both Page surfaces overlap only for the bounded transition interval.
- Forward/back/none semantics and opposing Enter/Exit behavior.
- Stale completion, duplicate completion, animation cancellation and fallback completion.
- Outgoing guard remains authoritative during overlap; incoming guard becomes authoritative only after commit.
- Outgoing cleanup does not unregister the incoming guard or PWA blocker.
- Navigation lock releases on every success, abort and exception path.
- Home ↔ Stocktake ↔ Stocktake Import, including Feature → Feature via Shell Library.
- App Logout remains Home-only and outside the Page stack; do not introduce an Exit Guard for the current flow. Verify both full-motion and Reduced Motion teardown timing.
- Reduced Motion retains perceptible Page-change feedback and never hangs when CSS animation is disabled.
- Existing Login success, Identity recognition, existing-session boot and Logout behavior remain regression-covered.
- Desktop, Tablet and Mobile browser QA; physical iOS/Android acceptance remains a separate release gate.

## 10. Phase boundary

JRN-05B is complete when this source-backed contract is reviewed and recorded. It does not claim that runtime transitions, visual motion, automated tests or physical-device QA are implemented.

**Successor:** JRN-05C implemented this controller/host lifecycle transaction and is merged via PR #232. See the implementation outcome addendum and `JRN_05C_RUNTIME_LIFECYCLE_IMPLEMENTATION.md`.


## 11. Implementation outcome and successor workstream (2026-11-29)

JRN-05C subsequently implemented the controller/host transaction and Page-instance guard ownership described by this contract. The implementation is merged via PR #232 at `a7d59a00d7560f0cec40055e4e670c0283561430`; see [JRN_05C_RUNTIME_LIFECYCLE_IMPLEMENTATION.md](./JRN_05C_RUNTIME_LIFECYCLE_IMPLEMENTATION.md) for actual behavior and validation. The original JRN-05C implementation gate in Section 10 is historical and has been completed.

The next owner-approved workstream is JRN-06A–06E, defined in [JRN_06_SYSTEM_JOURNEY_ROADMAP.md](./JRN_06_SYSTEM_JOURNEY_ROADMAP.md). JRN-06A has audited the existing Page guards, feature confirmations, JRN-05C transaction lifecycle and Overlay architecture. The source-backed findings and JRN-06B plan are in [JRN_06A_SOURCE_AUDIT.md](./JRN_06A_SOURCE_AUDIT.md). The contract must not be interpreted as evidence that a unified System exit-confirmation overlay already exists.
