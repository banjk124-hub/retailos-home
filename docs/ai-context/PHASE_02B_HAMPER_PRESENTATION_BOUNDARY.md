# Phase 2B — Hamper Presentation Boundary & Safe Runtime Correction

**Status:** Partial implementation complete; visual/runtime acceptance remains open.  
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

The future platform composition should be selected *inside* that portal. The stateful feature owner must remain above the Desktop/Mobile presentation branch so a platform presentation change cannot discard in-memory state. The branch should receive the same stable state/actions contract; it must not own a second copy of catalog, basket or session state.

This is the selected architecture direction. It is not yet implemented as separate visual trees because the current source does not provide the rendered geometry and interaction evidence needed to define those trees without risking layout or behavior changes.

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

- No Desktop/Mobile JSX trees or new presentation roots have been introduced.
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
| Accessibility | Prevents a covered Basket action from firing under the Scanner; browser/AT acceptance remains open |
| Performance | One boolean prop and one effect dependency; no new subscription, timer or listener while Scanner is active |
| Rollback | Revert the three source/test commits and this documentation update |

## 6. Remaining Phase 2B evidence gates

These remain open and must not be reported as passed:

1. Deterministic seeded Hamper browser fixture covering Seasonal Derived Cache and local Working State.
2. Desktop and Mobile journeys for entry/exit, search, Detail, Basket, Review, Sessions and Scanner.
3. Escape regression in a real browser: expanded Basket → open Scanner → press Escape once → Scanner closes, Basket expansion is unchanged.
4. Computed rectangles, scroll extents, overflow, matched CSS rules and overlay geometry at the agreed viewport matrix.
5. Snapshot refresh while search, Detail and dirty Working State are active; verify context and session identity survive.
6. iOS Safari and Android Chrome physical-device acceptance.
7. Tablet remains diagnostic only until explicit product approval.

The connected browser session available during this pass did not provide a Hamper Display runtime with inspectable screenshot/CSSOM/computed geometry. Therefore no visual crop, overlap or breakpoint failure is claimed as reproduced, and no layout/CSS correction has been made.

## 7. Next implementation gate

Once the seeded browser fixture and geometry captures exist, define the concrete Desktop and Mobile view maps for Product Discovery, Detail, Basket and Working Sessions. Then extract presentation components around the existing state owner, with a before/after DOM and interaction comparison proving that the current UI and workflows remain unchanged.

Phase 2B is **partially implemented**, not visually accepted or closed.
