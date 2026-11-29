# JRN-06A — Exit Guard, Confirmation Overlay and Journey Motion Source Audit

**Status:** Source audit complete; documentation reconciliation in progress. No runtime implementation in this phase.  
**Repository:** `banjk124-hub/retailos-home`  
**Audited branch:** `main`  
**Audited commit:** `a7d59a00d7560f0cec40055e4e670c0283561430` (2026-11-29)  
**Predecessors:** JRN-03C, JRN-05B, JRN-05C; existing UI Overlay architecture  
**Next:** JRN-06B Unified Exit Confirmation

## 1. Objective and audit boundary

JRN-06A establishes the actual source-of-truth for:
- current Page navigation commands and source/target relationships;
- Page-instance Exit Guard ownership and feature dirty/busy state;
- confirmation behavior for unsafe-to-abandon work;
- existing shared Overlay, dialog, body-scroll-lock and focus behavior;
- ActivePageHost preparation, transition and commit lifecycle;
- duplicate or mismatched responsibilities across Journey, Feature and Overlay layers.

This is a source/contract audit, not a motion redesign or runtime change. No business state, persistence, scanner lifecycle, PWA update blocker, navigation stack, CSS or component behavior is changed by JRN-06A.

## 2. Executive findings

### 2.1 Exit Guard exists, but confirmation is not a shared Overlay

- `JourneyController` stores Exit Guards by mounted Page instance ID. This is the correct ownership model for the two-Page overlap introduced by JRN-05C.
- Stocktake and Stocktake Import register their existing feature-owned guards. Their feature coordinators remain the source of truth for dirty state, pending operations and resource safety.
- Both coordinators currently invoke browser-native `window.confirm()` directly inside `evaluate()` when dirty/unpersisted data is detected.
- The controller does not orchestrate a confirmation surface. It only understands `allow` and the blocking outcomes; it automatically waits only when `resolution === 'wait'`. A `confirm` resolution is declared in the type but is not currently used as a controller-to-overlay handshake.
- Therefore the current implementation does not meet the requested light confirmation panel over a dimmed background, with explicit Stay/Leave actions and coordinated close-before-transition sequencing.

### 2.2 Clean exits still enter an asynchronous dispatch path

Current `JourneyController.dispatch()`:
1. acquires the navigation lock by publishing `isNavigating: true`;
2. calls asynchronous `canExitPage()`;
3. awaits the guard result even when no guard is registered or the guard immediately returns `allow`;
4. only after that creates the Page transition transaction.

The no-dirty-data case does not open a confirmation, but it still passes through the same asynchronous boundary and publishes an intermediate navigation-lock snapshot. A repository-wide source search found no runtime UI consumer of `isNavigating` outside JourneyController; therefore this intermediate snapshot alone does not prove that a visible loading indicator is rendered. It is nevertheless an unnecessary state publication/microtask boundary and should be removed from the synchronous clean path. The observed shortcut pause may also come from an actual `wait` guard or the later target Suspense preparation surface; those are separate lifecycle phases and must be measured independently.

JRN-06B must optimize the clean path without weakening async wait/re-evaluation, stale-instance protection, serialization or fail-closed behavior.

### 2.3 Feature guards currently have distinct safety rules that must be preserved

Stocktake:
- `busy` → wait, then re-evaluate;
- scanner open → stay;
- pending zone replacement or clear confirmation → stay;
- uncommitted entry/manual input/barcode/quantity/zone input → browser-native discard confirmation;
- otherwise → allow.

Stocktake Import:
- workbook parse/merge/save, history read/export or history export → wait, then re-evaluate;
- pending import review, clear-history confirmation or new-session confirmation → stay;
- dirty zones or a result not successfully persisted to local history → browser-native discard confirmation;
- otherwise → allow.

These are feature-owned domain decisions. They must not be copied into JourneyController, a generic Overlay, the PWA update blocker or a second dirty-state store.

### 2.4 Existing Overlay infrastructure is not an Overlay stack manager

- `src/shared/services/bodyScrollLock.js` is the single shared, reference-counted body-scroll lock service.
- `useBodyScrollLock` binds lock ownership to React lifecycle.
- Existing Dialog/Sheet/Popover content and close policy are still locally owned by Home, Settings, Scanner Settings and feature workflows.
- `UI_OVERLAY_ARCHITECTURE.md` explicitly records that a reusable focus-trap/stack manager is not implemented.
- Do not add another body-scroll-lock service. Do not assume that a new global Overlay stack/focus manager is automatically required; first define the narrow confirmation contract and prove what shared lifecycle/focus capability is missing.

## 3. Current navigation graph (AS-IS)

| Source Page | Trigger | Command | Exit Guard | Destination / behavior |
|---|---|---|---|---|
| Home | Home Module Library | `push(feature)` | Home currently has no registered Journey Exit Guard | Home → Stocktake or Stocktake Import |
| Stocktake | Page Home/back action | `pop` | Stocktake coordinator | Previous stack entry, normally Home |
| Stocktake | Mobile Feature shortcut | `popToHome` | Same active Stocktake guard | Stocktake → Home |
| Stocktake | Shell Module Library | `push(feature)` | Same active Stocktake guard | Stocktake → another ready Feature Page |
| Stocktake Import | Page Home/back action | `pop` | Import coordinator | Previous stack entry, normally Home |
| Stocktake Import | Mobile Feature shortcut | `popToHome` | Same active Import guard | Stocktake Import → Home |
| Stocktake Import | Shell Module Library | `push(feature)` | Same active Import guard | Stocktake Import → another ready Feature Page |
| Unavailable Page fallback | Return Home | `replace(home)` | Controller's current active-Page guard path | Replace current entry with Home |
| Home | Logout | App-owned callback, outside Journey dispatch | No Page-stack guard handshake | Auth/session exit, not a Page Journey |

Important distinctions:
- `pop` and `popToHome` are separate commands but both represent a backward return; `popToHome` may skip intermediate stack entries.
- Feature → Feature through the Shell Library is a `push`, not a replacement or a special shortcut navigation path.
- Home Module Library and Shell Module Library have different UI close behavior around dispatch. Their commands still converge on JourneyController.
- Logout is not part of the authenticated Page stack and must remain a separate App-owned journey unless product scope explicitly changes.

## 4. Guard and transaction source findings

### 4.1 JourneyController

Source: `src/platform/journey/journeyController.ts`, `src/platform/journey/journey.types.ts`.

- Guard registrations are keyed by `JourneyPageIdentity.instanceId`, with exact-registration cleanup.
- Only the outgoing active Page instance is evaluated. Incoming Page registrations during overlap do not replace outgoing ownership.
- Navigation is serialized through `isNavigating` and `pendingTransition`.
- `dispatch()` publishes the navigation lock before awaiting `canExitPage()`.
- `canExitPage()` awaits the guard result, returns immediately for `allow`, loops for `wait` (bounded to eight attempts), and fails closed for other block resolutions or errors.
- A guard result with `resolution: 'confirm'` currently has no shared confirmation handshake in the controller. The current feature coordinators bypass that missing handshake by invoking `window.confirm()` internally and returning `allow` or `stay`.
- After guard approval and source-instance validation, dispatch creates the JRN-05C transition transaction. The committed stack remains unchanged until ActivePageHost calls completion. Abort preserves the source stack.

### 4.2 ActivePageHost

Source: `src/platform/journey/ActivePageHost.tsx`, `src/platform/journey/ActivePageHost.css`.

- The host retains the outgoing Page while it prepares the lazy incoming Page.
- The incoming Page's Suspense fallback is a translucent loading surface layered over the outgoing Page. It is target-preparation feedback, not an Exit Guard confirmation.
- Once the target subtree is ready, the host starts the Enter/Exit animations and waits for both surfaces or a bounded fallback before commit.
- The host has no responsibility for deciding whether source data is dirty, prompting the employee, or persisting/discarding feature data.
- Therefore an incoming loading state must not be used as a substitute for a confirmation overlay or shown while the source Guard is still deciding whether navigation is permitted.

### 4.3 Navigation direction

- `getJourneyTransitionDirection()` currently derives direction from command kind: `push → forward`, `pop/popToHome → back`, `replace → none`.
- ActivePageHost applies paired Enter/Exit classes to incoming/outgoing surfaces using that direction.
- The source/target role is implicit in the transition object and host surface role; the direction itself is command-derived.
- JRN-06C must preserve source/target role consistency for every command and define the visual inverse relationship between Enter and Exit. It must not infer Page role from a button label or duplicate per-Page motion logic.

## 5. Overlay and focus baseline (AS-IS)

Canonical source: `UI_OVERLAY_ARCHITECTURE.md`.

Implemented:
- one shared reference-counted body-scroll-lock service;
- React hook integration;
- feature-owned Dialog/Sheet/Popover content and close state;
- local nested confirmation/review surfaces in workflows;
- documented semantic dialog attributes and some focus entry/return behavior.

Not implemented as a shared system:
- reusable modal/dialog stack manager;
- reusable focus trap/containment manager;
- unified topmost Escape policy across all overlay types;
- a Journey-owned confirmation surface and response contract.

Known boundaries:
- body-scroll locking and focus management are different responsibilities;
- nested feature confirmations must not release a parent lock prematurely;
- the proposed Journey confirmation should use the existing body lock rather than implement another lock;
- the visual requirement (bright foreground panel, dimmed/diffused background) belongs to the confirmation presentation, not the dirty-state owner.

## 6. Gap and duplication register

| ID | Finding | Current state / risk | Required disposition |
|---|---|---|---|
| G-01 | Native confirmation in each feature | Two feature-specific `window.confirm()` implementations; inconsistent with requested Overlay experience | Replace these prompt calls with one shared Journey confirmation handshake; keep each Feature's dirty-state evaluation |
| G-02 | `confirm` guard resolution has no controller handshake | Type advertises a resolution the controller does not orchestrate | Give it one defined meaning and one response path in JRN-06B; remove dead/ambiguous branches |
| G-03 | Clean navigation awaits guard pipeline | Lock snapshot is published before an async boundary even for immediate allow/no guard; no current runtime UI consumer of `isNavigating` was found, so visible flicker is not yet proven to originate from this state alone | Add a genuinely synchronous fast path for synchronous clean guards; instrument/measure guard wait and target preparation separately |
| G-04 | Confirmation and target preparation are separate but not visibly specified | Risk of loading appearing before confirmation, or confirmation appearing after Page preparation | Required order: guard evaluation → optional confirmation → target preparation → synchronized Page transition → commit |
| G-05 | Home has no Journey Exit Guard | Current Home overlays/scanner remain Home-owned; no unified policy for any Home state that must block Page exit | Audit Home's actual state and define only the minimum exit-safety conditions; do not indiscriminately block for every open overlay |
| G-06 | Overlay stack/focus manager absent | Existing body lock is not a dialog manager | Do not build a broad manager without evidence; define the minimum accessible confirmation ownership and lifecycle |
| G-07 | Direction is command-derived | Correct for current simple push/pop/popToHome/replace semantics, but not an explicit source/target transition-role contract | Normalize source Exit and target Enter roles in JRN-06C; retain command semantics for stack behavior |
| G-08 | Existing loading surfaces can be conflated | Target Suspense loading exists during preparation; guard wait and target loading are different states | Keep preparation feedback after guard approval; avoid generic loading for immediate allow |
| G-09 | PWA update blockers overlap conceptually but not functionally | They protect release activation, not Page navigation | Preserve as independent safety channel; never use as Journey guard API |

## 7. Required lifecycle contract for JRN-06B+

The required navigation sequence is:

1. **Navigation intent** — capture the requested command and its source Page instance.
2. **Source safety evaluation** — query the active Page's current feature-owned safety state.
3. **Clean path** — if safe, continue without confirmation UI, avoid a visible intermediate loading/disabled frame, and begin target preparation.
4. **Confirmation path** — if discard consent is required, present one shared confirmation Overlay. The panel is bright and legible; the underlying Page is dimmed/diffused. The Page underneath remains the source Page.
5. **Stay** — close the Overlay, leave the source Page and all feature state intact, release navigation serialization and do not prepare the target.
6. **Confirm** — close the Overlay first, then resume the same pending navigation intent. Do not dispatch a second independent navigation or re-evaluate against stale captured state.
7. **Wait** — await the active critical operation, then re-evaluate live feature state. Do not show a discard confirmation for a state that becomes clean after waiting.
8. **Block/stay** — if the operation is unsafe to interrupt (e.g. active scanner or an unresolved in-feature confirmation), remain on the source Page and provide an appropriate reason where useful.
9. **Target preparation** — only after source safety is resolved, lazy-load and stage the target Page.
10. **Transition** — ActivePageHost coordinates source Exit and target Enter, then commits or aborts through the existing JRN-05C transaction.
11. **Abort** — preserve the source Page and its state; do not lose the original navigation intent silently or leave a modal/lock active.

The confirmation Overlay is a presentation/interaction surface. It must not own feature data, dirty-state calculation, persistence or the destination stack.

## 8. Replacement and integration rules

JRN-06B/06C must not create parallel systems:
- Keep `JourneyController` as the sole authenticated Page navigation and transaction authority.
- Keep Page-instance guard registration as the sole active-Page safety ownership mechanism.
- Keep Stocktake and Import feature coordinators as owners of dirty/busy/persistence/resource state.
- Replace feature-native browser prompts with the shared confirmation handshake; do not retain both native and Overlay confirmation branches.
- Keep `bodyScrollLock.js` as the sole shared body-lock service.
- Do not treat PWA update blockers as navigation guards.
- Keep ActivePageHost as the sole owner of Page overlap and Enter/Exit rendering.
- Keep App-owned Logout separate from Page-to-Page Journey motion.
- A future Page must inherit the system contract through the standard Page/guard registration path; it must not build its own Page transition, discard-confirmation mechanism or body-lock implementation.

## 9. JRN-06A acceptance and verification

Audit evidence is based on the current main source and the canonical docs listed below. No runtime behavior was modified and no browser/device acceptance is claimed by this phase.

Source files:
- `src/platform/journey/journey.types.ts`
- `src/platform/journey/journeyController.ts`
- `src/platform/journey/JourneyControllerProvider.tsx`
- `src/platform/journey/ActivePageHost.tsx`
- `src/platform/journey/ActivePageHost.css`
- `src/features/stocktake/components/StocktakeModule.tsx`
- `src/features/stocktake-import/components/StocktakeImportModule.tsx`
- `src/features/stocktake/StocktakePage.tsx`
- `src/features/stocktake-import/StocktakeImportPage.tsx`
- `src/features/home/HomeScreen.tsx`
- `src/platform/shell/FeatureMobileShortcuts.tsx`
- `src/platform/shell/ShellModuleLibrary.tsx`
- `src/shared/services/bodyScrollLock.js`
- `src/shared/hooks/useBodyScrollLock.ts`

Canonical documentation reconciled:
- `JRN_05B_PAGE_TRANSITION_LIFECYCLE_CONTRACT.md`
- `JRN_05C_RUNTIME_LIFECYCLE_IMPLEMENTATION.md`
- `JRN_03C_STOCKTAKE_IMPORT_PAGE.md`
- `UI_OVERLAY_ARCHITECTURE.md`
- `UI_OVERLAY_ACCEPTANCE.md`
- `EXPERIENCE_SYSTEM_SPEC.md`

## 10. JRN-06B implementation gates

Do not begin implementation until the following are treated as acceptance requirements:
- synchronous clean-allow path has no visible loading/lock flicker;
- one shared confirmation presentation replaces both feature-native prompts;
- Cancel/Stay closes the confirmation and preserves the exact source Page and feature data;
- Confirm closes the overlay before target preparation/transition and resumes the original command exactly once;
- busy operations wait and re-evaluate; scanner and unresolved in-feature confirmations remain protected;
- duplicate taps/commands cannot create duplicate confirmations or transitions;
- stale Page-instance guard registrations cannot authorize a later navigation;
- no second body-scroll-lock, dialog stack or competing navigation controller is introduced;
- tests cover Home → Feature, Feature → Home, Feature → Feature, Mobile popToHome, replace, wait, stay, confirm, abort and reduced motion;
- source ownership, technical docs and tests are updated together.

Physical iOS Safari and Android Chrome acceptance remains separate and must not be inferred from browser automation.
