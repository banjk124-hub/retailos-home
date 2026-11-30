# JRN-06D — Integration & Regression

**Status:** Complete; PR #256 merged to `main` on 2026-11-29  
**Merge commit / current main baseline:** `7e4e0d11fc3abdb5995fdde050eb407e95031197`  
**PR head:** `c865ef60c587acf7caadc929081901efe1fcb09a`  
**Exact-head CI:** RetailOS CI #2359 / run `46273329925` — SUCCESS  
**Post-merge verification:** main CI #2360 / run `46273811366` — SUCCESS; Pages deployment #248 / run `46273811445` — SUCCESS  
**Work PR:** #256 — [test(jrn): complete JRN-06D integration regression coverage](https://github.com/banjk124-hub/retailos-home/pull/256)  
**Scope:** Validate the integrated Journey contract across navigation entry points, Page lifecycle, exit confirmation and App-owned exit. No runtime navigation or motion behavior is changed in this slice.

## 1. Existing integration already present on main

The audit found that the repository already contains substantial JRN-06D implementation and regression work. The following changes are retained; this workstream does not recreate them:

- PR #246: Home module launch, Desktop/Mobile Shell libraries, Feature navigation, Mobile Home shortcut and Page-owned Home return dispatch through JourneyController; Forward/Back spatial behavior.
- PR #250: Desktop/Tablet Feature Page Home action uses `popToHome`, matching Mobile; one-level `pop` remains a distinct controller command.
- PR #251: Feature viewport normalization occurs during incoming Page preparation; mobile overlap clipping and browser geometry assertions.
- PR #252: Persistent Shell navigation handoff is synchronized with Page transition; Shell remains outside the Page pan, with inert transition layers and hit-testing protection.
- PR #253–#254: motion intensity/timeline and transform-only transition contract refinements.
- PR #255: Page-owned full-screen scanner overlays suppress persistent Shell navigation without changing Journey transaction ownership.

Existing test coverage on main:

| Contract | Existing evidence |
|---|---|
| Home → Feature Push, Feature → Home, Feature → Feature Push, Home return context and persisted Stocktake recovery | `tests/browser/jrn-03d-cross-page-journey.spec.ts` |
| Mobile Shell shortcut, Feature → Feature handoff and shortcut → Home / `popToHome` | `tests/browser/jrn-03d-d2-mobile-shortcuts.spec.ts` |
| Stocktake and Stocktake Import exit confirmation Stay/Confirm and feature-state preservation | `tests/browser/stocktake-presentation.spec.ts`; `tests/browser/stocktake-import-presentation.spec.ts` |
| Directional Push/Pop, layer order, timing, Reduced Motion and lazy Page abort/recovery | `tests/browser/jrn-03d-cross-page-journey.spec.ts` |
| Controller push/pop/popToHome/replace, ALLOW/WAIT/BLOCK/CONFIRM, transaction identity, duplicate dispatch, external-exit immediate/confirm, abort, stale guard cleanup and host acknowledgement | `scripts/test-jrn-03a-controller-runtime.mjs` |
| Page-host source contract and Replace/unavailable fallback wiring | `scripts/test-jrn-03a-controller-page-host.mjs` |

## 2. Gaps identified and bounded additions

Two browser-level integration paths were not covered by the existing suite:

1. **Keyboard interaction with the shared exit confirmation.** Existing browser tests clicked Stay and Confirm, but did not verify Escape → Stay, focus wrapping, or Enter → Confirm.
2. **Actual App-owned Logout handoff.** The controller runtime test covered external-exit immediate and guarded-confirm branches, but there was no browser test proving that the visible Home Logout control reaches Login, clears the persisted session and unmounts the authenticated Journey.

PR #256 adds `tests/browser/jrn-06d-integration-regression.spec.ts` with those two browser cases:
- A dirty Stocktake Page remains mounted and retains its value after Escape; focus wraps between Stay/Confirm; Enter on Confirm resumes the suspended Home navigation.
- Home Logout uses the existing App-owned lifecycle, returns to Login, clears `retailos.session.v2`, and unmounts the authenticated Page host.

No production runtime files are modified.

## 3. Integration contract and boundaries

| Scenario | Verification layer | Result / boundary |
|---|---|---|
| Home Push / Feature Pop / Feature-to-Feature Push | Browser + controller runtime | Existing coverage |
| Mobile shortcut / `popToHome` | Browser + controller runtime | Existing coverage |
| `replace` / neutral direction / stack replacement | Controller runtime + Page-host source contract | Existing coverage |
| Unavailable destination fallback | Page-host source contract | Defensive fallback only; unregistered destinations are rejected before user-visible dispatch |
| ALLOW / WAIT / BLOCK | Controller runtime + feature browser tests | Existing coverage |
| CONFIRM / Stay / Confirm same transaction | Controller runtime + Stocktake/Import browser tests | Existing coverage |
| Escape / focus wrap / keyboard Confirm | Browser | Added in PR #256 |
| App external exit | Controller runtime + actual Home Logout browser flow | Guarded/immediate controller branches existing; real App logout browser path added |
| Lazy target failure / abort | Browser + controller runtime | Existing coverage |
| Browser Back/Forward | Not tested | Explicitly out of scope in JRN-06A; no History API/router adapter is introduced |
| Physical iOS Safari / Android Chrome | Device acceptance | Not established by Chromium CI |

## 4. Source ownership preserved

- `JourneyController` remains the owner of typed stack, command validation, Guard evaluation, pending transaction and external-exit handshake.
- `ActivePageHost` remains the owner of lazy Page preparation, source/target overlap, transition completion and abort/recovery.
- Pages retain business state, dirty-state evaluation, persistence and resource lifecycle.
- App retains authentication/session ownership and performs actual Logout cleanup.
- The shared exit confirmation remains System-owned and uses the existing reference-counted body-scroll-lock service.
- No router, browser-history synchronization, second Guard registry, global dirty-state store, generic Overlay manager or new motion framework is introduced.

## 5. Validation

**Closeout:** PR #256 exact-head CI #2359 passed on `c865ef60c587acf7caadc929081901efe1fcb09a`; post-merge main CI #2360 and Pages deployment #248 passed on `7e4e0d11fc3abdb5995fdde050eb407e95031197`. The CI result confirms only the automated checks that ran; physical-device and low-end frame-time acceptance remain separate.

Physical iOS Safari, Android Chrome, low-end device frame pacing and GPU profiling remain separate acceptance gates. Browser CI does not certify physical-device behavior.
