# JRN-05A — Application Journey Source Audit

**Status:** Source audit completed; documentation-only.  
**Repository:** `banjk124-hub/retailos-home`  
**Audited baseline:** `main` at `6f3ee077e4a4b45af47b4490aa32a93ef639c59f` (2026-11-28).  
**Scope:** Existing application authentication journey, authenticated Page navigation, entry/exit lifecycle, guard behavior and motion implementation.  
**Non-scope:** Runtime changes, motion redesign, duration/easing selection, Page Snapshot/Restore, router/history integration or feature business logic changes.

## 1. Executive findings

1. RetailOS currently has **two separate navigation state machines**, correctly separated by ownership:
   - App authentication state: `login → identity → home`, owned by `src/App.tsx`.
   - Authenticated Page stack: `home ↔ feature:stocktake`, `home ↔ feature:stocktake-import`, owned by `JourneyController`.
   Login, Identity and Logout are not JourneyController destinations.

2. The authenticated Shell is persistent across Page navigation. `ActivePageHost` mounts only the current destination and lazy-resolves Home, Stocktake and Stocktake Import.

3. Home → Feature Page has a defined push path and captures ephemeral Home return context. Feature Page → Home uses pop and each Feature coordinator's Exit Guard. The two ready Feature Pages can also be launched from the Shell Library, subject to the current Page's guard.

4. The Home → Logout → Login reference is implemented as a **timed outgoing Page fade/scale/blur followed by session/cache cleanup and a root-state switch**. It is not a single shared-element or cross-screen animation. The Dock/Shell navigation is outside the fading Page wrapper and therefore remains mounted/visible until the authenticated Shell unmounts.

5. Login success and Login → Home use a different choreography: Login's local success exit, employee identity reveal, timed identity hold, then Home arrival. It should not be treated as the same transition family as Logout.

6. **Important safety gap:** Logout calls App's `handleLogout` directly. That callback releases the camera and starts the logout transition/cleanup but does not ask JourneyController's active Page Exit Guard. The current visible Logout control is on Home's topbar; Feature Page components do not render that Home topbar. This is a real ownership/guard boundary to resolve in JRN-05B/implementation planning, not to patch during this source-audit slice.

7. **Page-to-Page motion is not currently a coordinated transition system.** JourneyController records semantic direction (`forward/back/none`) but ActivePageHost changes the active Page immediately by key. The current host has a loading surface and error boundary, but no outgoing/incoming Page choreography or transition-completion protocol. Shared Motion primitives exist, but their presence does not mean Page navigation consumes them.

8. No universal timing/easing should be selected from this audit. Existing values below are observations of the current implementation, not target standards.

## 2. Ownership and runtime composition

### 2.1 Root boot and authentication

Source: `src/main.tsx`, `src/App.tsx`, `src/features/auth/screens/LoginExperience.tsx`.

- `main.tsx` mounts `App` inside React StrictMode, AppErrorBoundary, MotionProvider and MotionBoundary. PwaUpdatePrompt is mounted alongside App within the motion boundary.
- `App` restores employee session synchronously through `readSession()`. Initial auth state is `home` when a session exists, otherwise `login`.
- App owns `employee`, `authJourney`, identity origin, Home enter/leave flags, install/offline state, boot-health signaling, app-level PWA update blocker and logout.
- Auth states are `login`, `identity`, `home`. Login/Identity do not mount the authenticated Shell.
- A successful local login saves the employee session and last-login name, sets employee and identity origin, then switches to `identity`.
- Invalid department state clears session/name and returns to Login.
- Existing session restoration goes directly to Home; it does not replay the identity recognition sequence.

### 2.2 Authenticated Shell and Page Host

Source: `src/platform/shell/AuthenticatedAppShell.tsx`, `src/platform/shell/AuthenticatedShellPresentationRoot.tsx`, `src/platform/journey/JourneyControllerProvider.tsx`, `src/platform/journey/ActivePageHost.tsx`, `src/platform/journey/journeyPageRegistry.tsx`.

- `AuthenticatedAppShell` is rendered for authenticated `identity/home` states, but its Page/Journey providers and Shell presentation are mounted only when `journey === 'home'`. Identity recognition is a separate full-screen App-owned view.
- In Home state, ShellNavigationProvider and JourneyControllerProvider wrap AuthenticatedShellPresentationRoot.
- ActivePageHost and PersistentShellNavigation are siblings inside the authenticated presentation root. Page changes do not own/remount the Shell navigation.
- ActivePageHost reads the active Journey snapshot, resolves one Page and keys the Page error boundary by destination. Home gets its HomePresentationRoot; Feature Pages render in the shared workspace.
- Registry currently resolves Home, Stocktake and Stocktake Import. Feature destinations require both a concrete resolver and `MODULE_REGISTRY.availability === 'ready'`.
- Inactive Pages unmount. Loading/error surfaces are local to the active Page host; Shell/auth remain outside the Page error boundary.

### 2.3 JourneyController

Source: `src/platform/journey/journey.types.ts`, `src/platform/journey/journeyController.ts`.

- Destination identity is `{ kind: 'home' }` or `{ kind: 'feature', moduleId }`.
- Commands: `push`, `pop`, `popToHome`, `replace`.
- Direction mapping: push → forward; pop/popToHome → back; replace → none.
- The controller validates target resolvability before push/replace, serializes navigation with `isNavigating`, evaluates the current owner-scoped Exit Guard, and only then changes the stack.
- Guard results are allow or block with wait/confirm/stay resolution. Controller itself only waits when the guard supplies `waitForSafeExit`; confirm/stay remain feature/user decisions.
- Home return context is limited to active section, search query, scroll position and optional semantic focus key. It is navigation context, not business persistence.
- The controller stores direction in its snapshot, but the current ActivePageHost does not consume direction to animate the outgoing/incoming Page.

## 3. Source-backed journey map (AS-IS)

| Journey | Trigger and path | Exit behavior / guard | Entry behavior / readiness | Current assessment |
|---|---|---|---|---|
| J05-AUTH-01 Login → Home | Login form validates locally; LoginExperience calls App `onAuthenticated`; App saves session/name and sets `identity`; timer advances to `home` | Login success state animates out; local authentication failure remains in Login with error | Identity recognition screen, then Home Page lazy-loads; Home reports boot-ready | Implemented as a staged auth journey, not a Page push |
| J05-AUTH-02 Existing session → Home | App initial state reads session and starts at `home` | No Login or Identity exit phase is shown | Authenticated Shell starts directly with Home as initial Journey destination | Implemented; distinct from fresh login |
| J05-AUTH-03 Home → Logout → Login | Home topbar Logout invokes App `handleLogout` | Camera stream released immediately; Page exit class applied; after fixed delay session/name are cleared; cached module data clear is awaited with catch fallback | App sets employee null and returns to Login; authenticated Shell and Journey provider unmount | Implemented; active Page Exit Guard is bypassed |
| J05-PAGE-01 Home → Stocktake | Home Library calls `launchFeaturePage('stocktake')`; captures Home UI state; dispatches push | JourneyController evaluates current Home guard registration if present; Home overlays are not a separate destination | Registry verifies ready resolver; lazy Stocktake Page mounts | Implemented |
| J05-PAGE-02 Stocktake → Home | Stocktake Page `returnHome` dispatches pop; Shell Home destination selects same callback | StocktakeModule guard handles busy operation, active scanner, pending confirmations and uncommitted input (explicit discard confirmation) | Home remounts and receives saved ephemeral section/search/scroll context | Implemented; guard protects normal Page exit |
| J05-PAGE-03 Home → Stocktake Import | Home Library calls `launchFeaturePage('stocktake-import')`; captures Home UI state; dispatches push | Current Home guard evaluated by controller | Registry verifies ready resolver; lazy Import Page mounts | Implemented |
| J05-PAGE-04 Stocktake Import → Home | Import Page `returnHome` dispatches pop; Shell Home destination selects same callback | Import guard waits for busy/history/export operations; blocks pending confirmations; asks before discarding dirty zones or unpersisted result | Home remounts with ephemeral return context | Implemented; richer guard than a simple dirty-form check |
| J05-PAGE-05 Stocktake ↔ Import | Shell-owned Feature Page Library can launch the other ready module through JourneyController push | Current Feature Page Exit Guard is evaluated before the new Page is pushed | Target must have resolver and registry readiness; only target Page mounts | Supported by current Shell Library + controller contract; verify actual UI path in browser during later QA |
| J05-PAGE-06 Page load/error | Lazy Page resolution/mount through ActivePageHost | Current Page remains subject to its Exit Guard before navigation; load error does not use a transition guard | Suspense loading surface; AppErrorBoundary provides reload fallback; unavailable resolver offers Home return | Recovery exists; no coordinated Page enter/exit choreography |

### 3.1 Journey graph

```text
Unauthenticated
  Login
    └─ successful local auth
        → Identity Recognition
            └─ identity hold completes
                → Authenticated Shell
                    → Home

Existing valid session
  App boot → Authenticated Shell → Home

Authenticated Shell (persistent)
  Home
    ├─ Library → Stocktake
    │             └─ guarded Back/Home → Home
    └─ Library → Stocktake Import
                  └─ guarded Back/Home → Home

  Stocktake ↔ Stocktake Import
    └─ Shell Library push; current Page Exit Guard first

  Home → Logout
    └─ App-owned logout sequence
        → Login
```

## 4. Login → Identity → Home choreography (AS-IS)

### 4.1 Login success

Source: `LoginExperience.tsx`, `login-experience.css`.

1. Submit sets status to `submitting`, captures submit-button motion origin and schedules local authentication after 120 ms so the loading/pressed state can paint.
2. On success, status becomes `success`; `.is-authenticating` is applied.
3. Login hero exits with `login-hero-out` (260 ms); panel and Login Dock exit with `login-panel-out` (260 ms).
4. LoginExperience calls App `onAuthenticated` after a further 180 ms (or immediately if reduced motion).
5. App saves session/name and enters Identity state.

Observed source timings: 120 ms pre-validation delay + 180 ms success handoff timer. The CSS exit animations are 260 ms. These timers are separate mechanisms; the callback can occur before the 260 ms CSS animation has fully completed.

### 4.2 Identity recognition and Home arrival

Source: `App.tsx`, `AuthenticatedAppShell.tsx`, `auth-journey.css`, `motion.config.ts`, `HomeScreen.tsx`.

- Identity view is a full-screen App/Shell-owned recognition surface with reveal origin from the Login submit control.
- Surface uses a circular `clip-path` expansion from the captured origin. Current token: `--motion-duration-identity-expansion: 620ms`; identity easing: `cubic-bezier(.45, 0, .2, 1)`.
- Identity panel animates opacity and translate/scale over `--motion-duration-emphasized: 360ms`, using `--motion-ease-enter: cubic-bezier(.2, .8, .2, 1)`.
- App holds Identity for `identityHoldMs: 1350ms`, then changes auth state to Home and sets `isEnteringHome`.
- Home's `home-enter` / `home-enter-active` classes drive its arrival presentation. App clears the flag after `homeArrivalMs: 1100ms`.
- Reduced motion sets the Identity hold and Home arrival timers to zero; CSS also disables the identity reveal animations and applies near-zero shared motion tokens.

The values above describe the current source. They do not define the future global transition standard.

## 5. Home → Logout → Login choreography (reference, AS-IS)

Source: `App.tsx`, `AuthenticatedAppShell.tsx`, `theme.css`, `native-experience.css`, `motion.css`.

1. Home topbar Logout calls `onLogout` directly.
2. App calls `releaseCameraStream()` immediately and sets `isLeavingHome=true`.
3. AuthenticatedAppShell applies `.app-transition-leave` to the wrapper around ActivePageHost only. PersistentShellNavigation is a sibling outside this wrapper.
4. `theme.css` defines `.app-transition-leave { animation: app-leave .36s ease both; }`; `app-leave` ends at opacity 0, scale .985 and blur 6px.
5. `native-experience.css` later overrides the timing function to `var(--motion-ease-exit)`. In the shared motion tokens this is `cubic-bezier(.4, 0, 1, 1)`. The same stylesheet disables the animation under reduced-motion.
6. App waits a fixed 420 ms, then clears session and last-login name, then awaits `clearCachedModuleData()`. On success or failure it calls finishLogout, sets employee null and auth state Login.
7. Once App renders Login, AuthenticatedAppShell and its Shell navigation/Journey provider unmount. Login mounts as the unauthenticated root surface.

**Measured from source, not from a runtime recording:** the Page exit CSS is 360 ms while App waits 420 ms before beginning session/cache cleanup. Cache clearing is asynchronous and adds variable time before Login mounts. The Shell Dock is not inside the fading wrapper; it remains visible during the Page fade and disappears when the authenticated Shell unmounts.

### 5.1 Duplicate/overlapping CSS ownership observation

- `.app-transition-leave` animation shorthand and `@keyframes app-leave` are defined in `theme.css`.
- `native-experience.css` separately owns the timing-function override and reduced-motion suppression for the same selector.
- `AuthenticatedAppShell` applies the class to the Page Host wrapper, while the App controls the class state and 420 ms timer.
- This is split ownership across App state, Shell markup and two global stylesheets. It is an audit finding for JRN-05B design, not an instruction to consolidate CSS during JRN-05A.

## 6. Authenticated Page transitions (AS-IS)

### Home → Feature

- Home captures its current Home UI state and creates `HomeReturnContext`.
- Home closes the Library surface and dispatches JourneyController push.
- The controller validates readiness/resolver and evaluates the active Page guard before committing the stack.
- The active Page key changes. ActivePageHost resolves the new lazy Page and renders Suspense fallback while loading.
- No explicit outgoing Home exit animation, incoming Feature Page enter animation, overlap phase or transition-complete signal is implemented at the Page Host level.

### Feature → Home

- Feature Page's Home/Back action dispatches pop.
- Controller evaluates the Feature coordinator's guard first.
- If guard allows, the feature Page unmounts and Home mounts with the ephemeral return context.
- No Page-level outgoing/incoming choreography is coordinated by ActivePageHost.

### Feature → Feature

- Shell Library can dispatch push to the second ready Feature Page.
- Controller evaluates current Feature guard before stack mutation.
- Current Page unmounts; target lazy Page mounts.
- Direction is recorded as forward; no actual directional Page transition consumes it.

### Important distinction: loading and motion primitives

- ActivePageHost has a Suspense loading surface with a spinner and accessible busy state. This is a loading state, not an incoming Page transition.
- Shared MotionProvider exposes `prefersReducedMotion`; motion tokens/presets and MotionPage/MotionPresence/MotionSheet primitives exist.
- `MotionPage` animates its first two children for its own local phase. Login uses it locally. ActivePageHost does not wrap Page destinations in MotionPage.
- Existing presets include directionalForward/directionalBackward names, but this does not prove a working Page transition implementation.
- Reduced-motion support exists in the shared motion system and specific auth CSS; Page-level Journey transition has no coordinated reduced-motion choreography because it has no coordinated animation yet.

## 7. Exit/entry guard and resource lifecycle map

| Boundary | Current owner | Observed behavior | Audit note |
|---|---|---|---|
| Login validation | LoginExperience + local auth service | Local employee-code authentication; success/error state | No remote auth provider or password flow in this path |
| Auth session save/clear | App + session store | Save on successful local auth; clear during logout | App-owned |
| Camera release on logout | App | `releaseCameraStream()` before logout delay | Immediate cleanup, not animation-completion dependent |
| Home → Feature exit | JourneyController + active Page guard | Controller invokes current guard before stack mutation | Guard registration is owner-scoped |
| Stocktake exit | StocktakeModule | Waits for busy work; blocks active scanner/pending confirmation; asks before discarding uncommitted input | Feature-owned state remains outside Journey |
| Import exit | StocktakeImportModule | Waits for busy/history/export; blocks pending confirmation; asks before discarding dirty zones/unpersisted result | Feature-owned state remains outside Journey |
| Feature unmount | Feature coordinator/component lifecycle | Existing cleanup and PWA blocker unregister are feature-owned | Must remain independent of transition animation |
| Logout from Home | App direct callback | Does not dispatch through JourneyController | **Guard bypass finding** |
| PWA update safety | App + feature blockers | App registers `app-transition`; features register their own blockers | Update safety and navigation guards are separate mechanisms |

### 7.1 Logout guard gap (priority finding)

The current Home Logout control calls App `handleLogout` directly. The App callback does not dispatch a JourneyController command and does not evaluate the active Page Exit Guard. Today the visible Logout action is in Home's topbar; Stocktake and Stocktake Import Page components use their own Shell navigation and do not render Home's topbar. Nevertheless, the contract for a global Logout must decide how active Feature Page work is handled if Logout is exposed from those Pages or becomes a global Shell action.

JRN-05B must explicitly decide:
- whether Logout is allowed only from Home or is a global action;
- if global, how active Page Exit Guard is evaluated before session teardown;
- how the app-level logout transition handles an allow/block/wait/confirm outcome;
- how camera/resource cleanup, session clearing and cache clearing are ordered;
- what happens if cache cleanup fails or the app is interrupted.

Do not silently route Logout through Page `pop` or move authentication into JourneyController. App remains the owner of session/logout; this is a cross-owner guard handshake requirement.

## 8. Findings and decisions for JRN-05B

| ID | Finding | Severity | Required decision / follow-up |
|---|---|---|---|
| J05A-F01 | Logout bypasses JourneyController's active Page Exit Guard | High | Define App ↔ active Page guard handshake before enabling global logout from Feature Pages |
| J05A-F02 | Page stack records direction but ActivePageHost does not animate Page exits/entries | Medium | Define coordinated Exit/Enter contract and interruption/fallback semantics before implementation |
| J05A-F03 | Logout fade CSS is split between `theme.css` and `native-experience.css`; class state is App-owned and applied by Shell | Medium | Decide one clear ownership boundary for the transition contract without broad CSS rewrite |
| J05A-F04 | Logout waits 420 ms while CSS fade is 360 ms; cache clear adds variable delay | Medium | Define explicit lifecycle milestone vs visual completion; do not assume fixed delay equals completed cleanup |
| J05A-F05 | Login success callback timing (180 ms) can precede 260 ms Login exit animation completion | Medium | Define entry/exit synchronization and reduced-motion behavior for auth handoff |
| J05A-F06 | Existing-session boot skips Identity and starts at Home | Informational | Preserve as a distinct boot journey unless product explicitly changes it |
| J05A-F07 | Page loading fallback exists but is not a Page enter transition | Informational | Keep loading/readiness distinct from motion choreography |
| J05A-F08 | Feature→Feature push is supported by Shell Library + controller; browser-level confirmation should be included in JRN-05D/E QA | Medium | Verify guard and stack behavior for both directions and both platforms |

## 9. Source inventory and evidence

| Source | Responsibility used in this audit |
|---|---|
| `src/main.tsx` | Root providers and App mount |
| `src/App.tsx` | Auth state machine, login callback, logout sequence, PWA transition blocker and boot health |
| `src/features/auth/screens/LoginExperience.tsx` | Local login submission, success timer, motion origin and Login exit state |
| `src/styles/login-experience.css` | Login success exit animation and reduced-motion handling |
| `src/styles/auth-journey.css` | Identity surface/panel reveal and reduced-motion handling |
| `src/shared/motion/motion.config.ts`, `motion.css`, `MotionProvider.tsx`, `MotionPage.tsx` | Current motion timings/tokens, reduced-motion provider and primitives |
| `src/platform/shell/AuthenticatedAppShell.tsx` | Identity view, persistent Shell composition and logout Page wrapper |
| `src/platform/journey/journey.types.ts` | Destination, commands, return context, direction and guard types |
| `src/platform/journey/journeyController.ts` | Stack mutation, readiness check, guard evaluation and direction |
| `src/platform/journey/ActivePageHost.tsx`, `ActivePageHost.css` | Active Page resolution, loading/error boundary; no Page choreography |
| `src/platform/journey/journeyPageRegistry.tsx` | Home/Feature Page lazy registry and readiness gate |
| `src/features/home/HomeScreen.tsx` | Library launch/Home context and visible Logout control |
| `src/features/stocktake/StocktakePage.tsx`, `StocktakeModule.tsx` | Stocktake Page return path and exit guard |
| `src/features/stocktake-import/StocktakeImportPage.tsx`, `StocktakeImportModule.tsx` | Import Page return path and exit guard |
| `src/styles/theme.css`, `src/styles/native-experience.css` | Logout exit animation and timing/reduced-motion override |

Relevant existing contract/runtime tests include `scripts/test-jrn-03a-controller-runtime.mjs`, `scripts/test-jrn-03b-stocktake-page.mjs`, `scripts/test-jrn-03c-stocktake-import-page.mjs`, `scripts/test-jrn-03d-b-ownership-contracts.mjs`, and browser journey tests under `tests/browser/`. These tests cover navigation/guard and workflow contracts; this audit does not claim that they measure transition smoothness or actual device frame performance.

## 10. JRN-05A conclusion and next gate

**JRN-05A source audit is complete.** The existing architecture already provides the correct ownership split and guarded Page stack. The largest unresolved safety issue is Logout's direct App callback bypassing the active Page Exit Guard. The largest experience gap is that Page navigation direction is stored but no coordinated Page Exit/Enter motion is implemented.

Proceed to **JRN-05B — Global Entry/Exit Contract** before changing runtime motion. JRN-05B must settle:
- App/session journey vs authenticated Page journey;
- Logout guard handshake and logout visibility policy;
- Page Exit/Enter readiness, failure, interruption and cleanup rules;
- Shell persistence and reduced-motion behavior;
- transition families without imposing one choreography on all Pages.

No runtime source was modified in JRN-05A.
