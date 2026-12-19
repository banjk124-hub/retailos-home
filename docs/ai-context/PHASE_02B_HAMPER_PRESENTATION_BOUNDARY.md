# Phase 2B — Hamper Presentation Boundary & Safe Runtime Correction

**Status:** Controller/presentation boundary and Desktop/Mobile entry points implemented; Chromium parity passed; independent platform compositions and physical acceptance remain open.  
**Repository:** `banjk124-hub/retailos-home` (DEV)  
**Base:** restored baseline `b589434efea7dbcbd5f7303347c3936d5187a82e`  
**Branch / PR:** `recovery/phase0-1-ed-pcr01-reconciliation` / [PR #393](https://github.com/banjk124-hub/retailos-home/pull/393)  
**Production:** untouched.

---

## 1. Owner constraint and implementation rule

Phase 2B is constrained to internal responsibility separation and source corrections that are demonstrably safe.

The following must remain unchanged unless a later, explicitly approved experience change says otherwise:

- Visible layout, dimensions, spacing, colors, typography and responsive breakpoints.
- Existing DOM order and visual hierarchy.
- Product discovery, Detail, Basket, Review, Session Switcher and Scanner entry/exit flows.
- Motion choreography, durations, easing and reduced-motion behavior.
- Working State, Working Session identity, persistence, recovery and snapshot reconciliation.
- Body-level Display portal and Shell navigation overlay ownership.
- Existing Tablet status: review-required, not approved for Hamper support.

No platform split may remount the state owner, create a second persistence subscription, duplicate Working State, or change when a session is loaded/saved.

## 2. Internal ownership boundary

The intended boundary is:

| Responsibility | Shared feature/domain owner | Platform presentation owner |
|---|---|---|
| Seasonal snapshot read and projection | Yes | No |
| Search ranking and product identity | Yes | No |
| Price/stock/promotion interpretation | Yes | No |
| Working Lines and reconciliation | Yes | No |
| Working Session persistence/recovery | Yes | No |
| Commit eligibility and validation | Yes | No |
| Journey exit guard and PWA update blocker | Yes | No |
| Camera lease and scanner lifecycle contract | Shared service contract | Platform capability decides availability |
| DOM composition and layout geometry | No | Yes |
| Scroll ownership and responsive surface composition | No | Yes |
| Focus scope and modal presentation | Shared interaction contract | Yes |
| Touch/keyboard affordances and motion choreography | Shared business outcome; implementation may vary | Yes |

**Platform identity must come from the resolved platform context, not inferred from CSS width.** CSS media queries may still tune geometry within a selected presentation; they must not be the only mechanism that decides whether a browser is Desktop or Mobile.

### Portal decision

Keep the existing body-level Display portal as the stable feature surface and preserve its Shell navigation overlay contract. Do not move it back under the Hamper Kit card/carousel or authenticated Shell DOM ancestry.

The platform branch is now selected inside that portal. DisplayHamperWorkspace remains the stateful controller and passes a stable presentation contract to DisplayHamperPresentationRoot. The root selects Desktop or Mobile entry points from the resolved platform; both currently delegate to one compatibility renderer. Tablet uses the shared fallback and is not claimed as supported. The controller remains above the branch and retains catalog, basket, session, focus refs, camera lease and callbacks.

This is an intentional first extraction: ownership is separated without creating two copies of the DOM or state. Independent Desktop/Mobile composition is deferred until each view map is approved and can be migrated one surface at a time.

## 3. Source-confirmed correction included in this phase

### H2B-01 — Basket and Scanner both handled the same Escape event

**Evidence at restored baseline:**

- `DisplayHamperBasket` registered a document-level bubbling `keydown` listener whenever the Basket was expanded and Detail was closed.
- `DisplaySeasonalScanner` registered another document-level bubbling `keydown` listener while mounted.
- Both listeners handled Escape, and the Basket listener did not know that Scanner was the topmost overlay.

With an expanded Basket underneath an open Scanner, one Escape could therefore close the Scanner and collapse the Basket behind it. This is a source-confirmed event-ownership collision, not a CSS or viewport inference.

**Correction:**

- Pass the existing `scannerOpen` state into `DisplayHamperBasket`.
- Suspend the Basket Escape listener while Scanner is open.
- Leave `basketExpanded` unchanged; closing Scanner restores the Basket's prior expanded/collapsed state and its normal Escape ownership.
- Keep Scanner's existing Escape handling and close lifecycle unchanged.

**External impact:** no visible DOM, CSS, dimensions, modal appearance, navigation, product workflow or persistence behavior changes. The only corrected edge case is that Escape belongs to the topmost Scanner while it is open; the covered Basket no longer receives the same key event.

**Regression protection:** the existing Hamper source-contract test now asserts the Scanner guard, effect dependency and state wiring. This is a source-level contract, not a substitute for the browser journey.

## 4. Explicitly not changed

- DisplayHamperWorkspace now owns controller/business state; DisplayHamperPresentation owns the existing JSX renderer. DisplayHamperPresentationRoot selects Desktop/Mobile entry points; both retain the same compatibility renderer. Tablet remains on the shared fallback.
- No CSS selectors, breakpoints, import order or legacy declarations have been removed or reordered.
- No modal/focus selector has been changed.
- No Session Switcher deletion policy or confirmation behavior has been changed.
- No scanner decoder, camera lease, PWA, IndexedDB, Supabase or data projection logic has been changed.
- No Working State or Working Session fields, keys, migration paths or persistence timing have been changed.
- No Tablet capability has been enabled.

## 5. Change Impact Declaration

| Impact area | Declaration |
|---|---|
| Business rules | Unchanged |
| Catalog/snapshot data | Unchanged |
| Working Lines / Working State | State is not reset or mutated by the new guard |
| Working Session persistence | Unchanged |
| DOM / visual presentation | Unchanged |
| CSS / responsive geometry | Unchanged |
| Motion | Unchanged |
| Navigation / portal lifecycle | Unchanged |
| Keyboard edge case | Corrected: topmost Scanner exclusively owns Escape while open |
| Accessibility | Chromium Escape ownership regression passed; screen-reader/AT acceptance remains open |
| Performance | One boolean prop and one effect dependency; no new subscription, timer or listener while Scanner is active |
| Rollback | Revert the controller/presentation extraction, Basket Escape guard, associated tests and documentation commits |

## 6. Remaining Phase 2B evidence gates

Completed in Chromium CI:
1. Deterministic seeded Seasonal Derived Cache and local Working State fixture with read-back verification.
2. Desktop and Mobile core journeys through session resume, search, Basket, Review, Detail, Add and local checkpoint verification.
3. Scanner/Basket Escape ownership regression on Mobile.
4. Desktop → Mobile → Desktop presentation-root switch preserves query, Basket expansion, quantity, Working Session identity and IndexedDB state.
5. Computed rectangles, scroll extents, overflow and matched CSS rules across the eight-viewport matrix.

Still open:
1. Snapshot refresh while search, Detail and dirty Working State are active; verify context and session identity survive.
2. Full focus restoration, nested-dialog and screen-reader/keyboard accessibility acceptance.
3. Physical iOS Safari and Android Chrome acceptance.
4. Session deletion transaction/isolation acceptance against VS-01B-02 §18.5; authority is reconciled, but runtime behavior still requires verification.
5. Tablet remains diagnostic only until explicit product approval.

## 6A. Deterministic browser and geometry evidence — 2026-12-19

**Exact-head CI:** [run 50446477128](https://github.com/banjk124-hub/retailos-home/actions/runs/50446477128) — SUCCESS on head bd7e4c1b01eb1d0fe57c47031a833369d34358c4.
**Evidence artifact:** hamper-phase2b-geometry, artifact ID 17293053917 (latest exact-head run).
**Test:** tests/browser/hamper-display-phase2b.spec.ts, executed by playwright.data.config.ts against the Vite source runtime.

The deterministic fixture seeds a known Seasonal Derived Cache release and an interrupted local Working State, verifies both by read-back, resumes the exact session, exercises Basket/Review/Detail/Add, and verifies the updated quantity is persisted locally.

The browser journeys ran with resolved Desktop and Mobile platform roots and recorded both expanded and collapsed Basket states:

- Desktop: 1440×900, 1280×720, 1024×768, narrow Desktop 900×700.
- Mobile: 390×844, 360×800, 320×568, landscape 844×390.

**Observed geometry:**

- All eight viewport contexts reported zero horizontal overflow and no duplicate DOM IDs.
- Display root dimensions were non-zero and CSSOM matched-rule/computed-style evidence was captured.
- At 900×700 Desktop, Product Discovery heading wraps and the two-column composition is tight; no clipping or horizontal overflow was observed.
- At 320×568 Mobile and 844×390 landscape, content extends vertically and the Display root has a scroll range. Result rows are below the initial fold at 320×568; the captured root remains vertically scrollable.
- Expanded Mobile Basket occupies a bottom-sheet surface and intentionally covers part of Product Discovery until collapsed. The sheet and its actions fit the tested viewport; no CSS change was justified by this evidence.

**H2B-01 browser regression:** Mobile test uses a deterministic denied-camera response (no physical camera request). With Basket expanded, opening Scanner and pressing Escape once closes Scanner while Basket remains expanded. A second Escape then collapses Basket. This verifies topmost overlay key ownership in a real Chromium event path.

The CI environment also emits an external Data Worker WebSocket 403 because its CI auth fixture is not a live Worker identity. The test records this transport response separately and still fails on Hamper page errors or unrelated console errors.

**H2B-02 platform-switch state regression:** Within one active Display session, the test changes resolved platform Desktop → Mobile → Desktop without reloading the page. Search query, expanded Basket state, quantity, Working Session ID and IndexedDB read-back remain unchanged. This verifies that the controller/state owner remains above the platform presentation branch.

**Post-extraction parity:** CI run [50447492029](https://github.com/banjk124-hub/retailos-home/actions/runs/50447492029) passed on exact source head 8f22faadaf91d551b5d496cb8e14c1b1a0e53403. All 16 before/after viewport screenshots were pixel-identical; all 16 corresponding geometry/CSSOM JSON records were identical. The extracted JSX return block was also compared against the restored baseline and is byte-for-byte identical. Follow-up exact-head CI [50448093457](https://github.com/banjk124-hub/retailos-home/actions/runs/50448093457) passed on 46cef376022ffa59634dcf892b787eb248bd89bd, including the Desktop → Mobile → Desktop state-preservation regression. This validates the controller/presentation extraction as behavior- and render-preserving for the tested matrix.

These results are Chromium emulation evidence, not physical iOS Safari/Android Chrome acceptance. No CSS, DOM composition, dimensions, visual hierarchy, motion, business flow, Working State schema or Working Session persistence behavior was changed.

## 7. Next implementation gate

The controller/presentation boundary and Desktop/Mobile entry points now exist. Both platform entry points intentionally use the same compatibility renderer; the state owner remains in DisplayHamperWorkspace. The next controlled step is to define concrete view maps and migrate one presentation surface at a time (Product Discovery, Detail, Basket, Sessions, Scanner). Preserve the existing DOM/CSS output until a surface has a verified platform-specific design and a before/after parity test. Do not duplicate state, change the portal, modal semantics, motion or responsive rules during this extraction.

Phase 2B is **partially implemented with Chromium browser evidence, render parity and platform-switch state preservation passed**. Independent platform-specific DOM compositions, snapshot-refresh continuity, accessibility and physical-device acceptance remain open.
\n\n## 8. Phase 2C handoff\n\nDesktop, Mobile portrait and Mobile landscape view maps, Detail/Basket coupling, scroll/focus/overlay ownership and the latest session-deletion authority are recorded in [Phase 2C — Hamper Display View Maps & ED/UI Reconciliation](./PHASE_02C_HAMPER_VIEW_MAPS_AND_ED_RECONCILIATION.md). VS-01B-02 §18.5 supersedes the earlier §6.2 no-manual-delete sentence. This documentation phase made no runtime or visual changes. The next gate is Phase 2D continuity, session-isolation and accessibility regression testing.\n\n\n## 9. Phase 2D acceptance update\n\nThe Phase 2D browser suite now verifies retained-session deletion isolation, snapshot refresh while Detail and edited Working State are active, removed-source-row continuity and Mobile Detail/Basket geometry/interaction across portrait and landscape. Exact-head CI [50451224882](https://github.com/banjk124-hub/retailos-home/actions/runs/50451224882) passed with 15/15 Data Platform browser tests. Remaining gates are independent platform compositions, collection-decision continuity, keyboard/focus, Reduced Motion and physical-device acceptance. See [Phase 2C view maps and Phase 2D gates](./PHASE_02C_HAMPER_VIEW_MAPS_AND_ED_RECONCILIATION.md).\n