# Phase 2 — Forensic Platform & Runtime Audit (Restored Hamper Baseline)

**Audit status:** Phase 2A source/platform forensic audit complete. Phase 2B rendered geometry, browser interaction and physical-device evidence remains open.  
**Repository:** `banjk124-hub/retailos-home` (DEV)  
**Audited source SHA:** `b589434efea7dbcbd5f7303347c3936d5187a82e` (restored PR #391 merge; exact pre-PR #392 baseline).  
**Audit branch / PR:** `recovery/phase0-1-ed-pcr01-reconciliation` / [PR #393](https://github.com/banjk124-hub/retailos-home/pull/393).  
**Production:** untouched.  
**Runtime changes:** none in this phase.

---

## 1. Executive conclusion

The restored source contains platform-aware infrastructure at the authenticated Shell and navigation layers, but the Hamper Kit and especially Display do **not** yet have independent Desktop and Mobile presentation compositions.

The central architecture finding is:

> Platform identity is resolved separately from viewport width, but the Hamper Display's layout is still selected mainly by CSS width breakpoints over one shared React/DOM composition.

This is not a blanket argument for duplicating all code. The correct boundary is shared domain/business/data/validation/Working State contracts, with independently owned presentation compositions where the platform context requires them.

The audit also found that the Display workspace CSS contains a legacy presentation layer that is no longer represented in current JSX, while the existing static Hamper contract test still asserts parts of that old layer. This creates false confidence: source assertions can pass while the actual rendered DOM no longer uses the asserted structure.

### Phase 2 disposition

| Area | Audit result |
|---|---|
| Platform root and route ownership | **Gap confirmed** — Shell has platform context; Hamper Display does not receive independent platform presentation roots |
| Desktop/Mobile component composition | **Gap confirmed** — one Display JSX tree; responsive CSS selects layout |
| Tablet boundary | **Gap confirmed** — Tablet is review-required in platform policy, but Hamper's feature presentation has no explicit Tablet acceptance gate |
| CSS ownership/cascade | **Debt confirmed** — accumulated override layers and duplicated selectors; no safe blanket consolidation |
| Obsolete CSS/test contracts | **Gap confirmed** — old Basket/mobile-tab selectors remain asserted despite no current component markup |
| Basket/Detail/Session geometry | **Source risks mapped** — actual geometry requires viewport/CSSOM captures |
| Modal/focus/keyboard | **Interaction risks mapped** — overlapping global listeners and document-wide selector lookup require browser tests |
| PCR-01 data continuity | **Positive building blocks confirmed** — Display reloads its projection and reconciles Working Lines; full live event/interaction evidence remains unverified |
| Hamper browser journeys | **Coverage gap confirmed** — no dedicated Display browser journey spec in the restored tree |
| Physical-device acceptance | **Not performed** — iOS Safari, Android Chrome and low-end device evidence remains outstanding |

No UI fix is included because the current evidence does not justify a safe implementation choice yet.

---

## 2. Audit scope and evidence quality

### 2.1 Source baseline

All source conclusions below are against `b589434efea7dbcbd5f7303347c3936d5187a82e`, not the preserved post-#392 backup.

Primary paths traced:

- `src/features/seasonal/TetSeasonalPage.tsx`
- `src/features/seasonal/hamper/HamperKitWorkspace.tsx`
- `src/features/seasonal/hamper/HamperKitWorkspace.css`
- `src/features/seasonal/hamper/DisplayHamperWorkspace.tsx`
- `src/features/seasonal/hamper/DisplayHamperBasket.tsx`
- `src/features/seasonal/hamper/display-hamper-workspace.css`
- `src/features/seasonal/hamper/display-hamper-basket.css`
- `src/features/seasonal/hamper/display-hamper-sessions.css`
- `src/features/seasonal/hamper/DisplaySeasonalScanner.tsx`
- `src/features/seasonal/hamper/display-seasonal-scanner.css`
- `src/platform/home/HomePresentationRoot.tsx`
- `src/platform/home/presentations/*`
- `src/platform/shell/AuthenticatedShellPresentationRoot.tsx`
- `src/platform/shell/shellNavigationContext.tsx`
- `src/platform/journey/ActivePageHost.tsx`
- `src/shared/platform/platformContext.ts`
- `src/shared/platform/platformCapabilities.ts`
- Hamper static scripts and existing Playwright browser specs.

### 2.2 Evidence labels

- **Confirmed source fact:** directly visible in the audited source or repository test tree.
- **Structural risk:** follows from component/CSS/event ownership, but needs runtime evidence to prove the user-visible failure.
- **Not verified:** cannot be claimed from source inspection or text-only browser context.

A connected browser tab currently exposes the deployed Hamper Display page's text content. The available read-only browser context does not expose its viewport dimensions, screenshot, computed styles, hit testing or CSSOM matched rules. It is therefore not treated as geometry or visual acceptance evidence. The deployed tab's build SHA is also not established by that text context.

---

## 3. Platform architecture trace

### 3.1 Current route path

The Tết route renders `HamperKitWorkspace` inside the Seasonal Page. Display is not a separate Journey Page: it is opened from the Hamper capability card and portalled to `document.body`.

Trace:

1. `TetSeasonalPage` renders `HamperKitWorkspace`.
2. `HamperKitWorkspace` calls `useShellNavigationOverlay(displayPhase !== 'closed')`.
3. When Display opens, it creates a body-level portal with `hamper-display-overlay`.
4. The portal contains one `DisplayHamperWorkspace` instance.
5. `PersistentShellNavigation` returns `null` while a Shell overlay owner is active.

Sources:
- [TetSeasonalPage](https://github.com/banjk124-hub/retailos-home/blob/b589434efea7dbcbd5f7303347c3936d5187a82e/src/features/seasonal/TetSeasonalPage.tsx#L34-L72)
- [HamperKitWorkspace overlay ownership](https://github.com/banjk124-hub/retailos-home/blob/b589434efea7dbcbd5f7303347c3936d5187a82e/src/features/seasonal/hamper/HamperKitWorkspace.tsx#L43-L62)
- [Display portal](https://github.com/banjk124-hub/retailos-home/blob/b589434efea7dbcbd5f7303347c3936d5187a82e/src/features/seasonal/hamper/HamperKitWorkspace.tsx#L422-L432)
- [Shell overlay behavior](https://github.com/banjk124-hub/retailos-home/blob/b589434efea7dbcbd5f7303347c3936d5187a82e/src/platform/shell/shellNavigationContext.tsx#L81-L120)

The portal is an intentional isolation boundary: it prevents the Display surface from being clipped by the Hamper Kit carousel and hides persistent Shell navigation while Display is open. That behavior must be preserved if the Display presentation is later split.

### 3.2 What is genuinely platform-aware today

- `platformContext.ts` resolves Desktop, Mobile or Tablet from pointer, hover, touch, screen and user-agent signals. It deliberately does not use responsive breakpoints to infer the platform.
- `platformCapabilities.ts` keeps capability availability separate from platform identity.
- `AuthenticatedShellPresentationRoot` receives the resolved platform and scopes Shell CSS.
- Desktop and Mobile Shell navigation use separate React components.
- Tablet has an explicitly labelled compatibility presentation; Tablet remains review-required.
- `PersistentShellNavigation` owns the navigation handoff and keeps Mobile feature shortcuts stable across Feature-to-Feature transitions.

Sources:
- [Platform resolver](https://github.com/banjk124-hub/retailos-home/blob/b589434efea7dbcbd5f7303347c3936d5187a82e/src/shared/platform/platformContext.ts#L14-L48)
- [Capability policy](https://github.com/banjk124-hub/retailos-home/blob/b589434efea7dbcbd5f7303347c3936d5187a82e/src/shared/platform/platformCapabilities.ts#L1-L36)
- [Shell navigation composition](https://github.com/banjk124-hub/retailos-home/blob/b589434efea7dbcbd5f7303347c3936d5187a82e/src/shared/navigation/ShellNavigation.tsx#L8-L15)
- [Persistent Shell rendering](https://github.com/banjk124-hub/retailos-home/blob/b589434efea7dbcbd5f7303347c3936d5187a82e/src/platform/shell/shellNavigationContext.tsx#L81-L150)

### 3.3 What the current presentation roots do not yet provide

`HomePresentationRoot` selects Desktop, Mobile or Tablet wrappers, but those wrappers currently render `display: contents`; their CSS files contain only that declaration. They provide a platform identity hook for descendants, not distinct Home layout composition.

More importantly, `ActivePageHost` wraps only `destination.kind === 'home'` with `HomePresentationRoot`. Seasonal Feature Pages are not wrapped by those Home presentation components.

The authenticated Shell root does surround all authenticated Pages, but its platform CSS currently owns Shell navigation reserve and transition-layer behavior. It does not create separate Hamper presentation trees.

Sources:
- [HomePresentationRoot](https://github.com/banjk124-hub/retailos-home/blob/b589434efea7dbcbd5f7303347c3936d5187a82e/src/platform/home/HomePresentationRoot.tsx#L7-L10)
- [Desktop root CSS](https://github.com/banjk124-hub/retailos-home/blob/b589434efea7dbcbd5f7303347c3936d5187a82e/src/platform/home/presentations/DesktopHomePresentation.css#L1)
- [Mobile root CSS](https://github.com/banjk124-hub/retailos-home/blob/b589434efea7dbcbd5f7303347c3936d5187a82e/src/platform/home/presentations/MobileHomePresentation.css#L1)
- [ActivePageHost applies Home root only to Home](https://github.com/banjk124-hub/retailos-home/blob/b589434efea7dbcbd5f7303347c3936d5187a82e/src/platform/journey/ActivePageHost.tsx#L120-L135)
- [Authenticated Shell platform frame](https://github.com/banjk124-hub/retailos-home/blob/b589434efea7dbcbd5f7303347c3936d5187a82e/src/platform/shell/AuthenticatedShellPresentationRoot.tsx#L5-L8)

**Finding P1-01 — Hamper feature presentation ownership is not implemented.**

The Hamper Kit and Display have one shared JSX/DOM composition. Display reads `useRetailPlatform()` to decide scanner availability, but its layout and interaction presentation are not selected from the resolved platform. The body-level Display portal is also outside the authenticated Shell root's platform-scoped CSS ancestry.

This is the main architecture gap to address in the next design phase. Do not solve it by adding more global breakpoints or duplicating domain/data state.

---

## 4. Viewport rules versus platform identity

### 4.1 Confirmed mismatch

The platform resolver deliberately classifies the interaction context independently of CSS viewport breakpoints. Display's CSS, however, selects major presentation modes by width:

| Area | Current width rules | Effect |
|---|---|---|
| Display workspace | 900px, 700px, 380px; 1100px+ | Changes columns, scrolling, spacing and mobile-only controls |
| Basket | 901px+, 701–900px, 700px and below | Sticky rail → fixed lower-right panel → fixed bottom dock |
| Session Switcher | 600px and below | Anchored top-right surface → bottom sheet |
| Hamper Kit | 900px and 560px, scoped partly to Mobile root | Card rail and workspace layout changes |

Sources:
- [Display workspace breakpoints](https://github.com/banjk124-hub/retailos-home/blob/b589434efea7dbcbd5f7303347c3936d5187a82e/src/features/seasonal/hamper/display-hamper-workspace.css#L176-L220) and [second refinement layer](https://github.com/banjk124-hub/retailos-home/blob/b589434efea7dbcbd5f7303347c3936d5187a82e/src/features/seasonal/hamper/display-hamper-workspace.css#L338-L421)
- [Basket positioning rules](https://github.com/banjk124-hub/retailos-home/blob/b589434efea7dbcbd5f7303347c3936d5187a82e/src/features/seasonal/hamper/display-hamper-basket.css#L423-L492)
- [Session Switcher responsive surface](https://github.com/banjk124-hub/retailos-home/blob/b589434efea7dbcbd5f7303347c3936d5187a82e/src/features/seasonal/hamper/display-hamper-sessions.css#L195-L227)
- [Hamper Kit responsive rail](https://github.com/banjk124-hub/retailos-home/blob/b589434efea7dbcbd5f7303347c3936d5187a82e/src/features/seasonal/hamper/HamperKitWorkspace.css#L72-L105)

A Desktop browser narrowed below 700px can receive the same Display CSS mode as a Mobile browser. A Tablet may also fall into one of those width modes even though Tablet is review-required. Conversely, a Mobile device in landscape can cross a breakpoint without changing its resolved platform identity.

Responsive geometry is still necessary, but it must adapt a platform-owned composition rather than silently become the platform selector.

**Finding P1-02 — Tablet acceptance is not enforced at the Hamper feature boundary.**

The scanner capability is checked against `useRetailPlatform()`, but the Hamper feature layout is not gated by an approved Tablet presentation. The current Tablet compatibility wrapper is only selected for Home. This audit does not approve Tablet Hamper behavior.

### 4.2 Display layout and scroll ownership

The current Display root uses a fixed viewport-height surface with its own overflow scrolling. Product results introduce another scroll region on larger layouts; Mobile changes results to visible overflow and relies on the root scroll. Basket positioning changes from sticky to fixed depending on width. Detail and Session surfaces add further independently scrolling regions.

This can be a valid interaction model if deliberately composed, but it creates several independent scroll/viewport owners:

- Display root: `height/max-height: 100dvh`, `overflow: auto`.
- Results: viewport-derived `max-height` on wider layouts; no internal scrolling on Mobile.
- Basket: sticky at wider widths, fixed at intermediate and narrow widths.
- Basket line list/panel: additional internal scroll.
- Detail sheet and Session Switcher: independently scrollable modal surfaces.
- Scanner: a separate fixed viewport surface.

**Structural risk:** nested scroll and fixed positioning may interact with dynamic browser chrome, virtual keyboards, safe areas, long product names, long promotion notes and low-height landscape viewports. Source alone cannot establish whether a particular viewport crops content. Capture real rectangles, scroll extents and computed styles before modifying these rules.

---

## 5. Display/Basket/Session presentation findings

### 5.1 One Detail presentation for Desktop and Mobile

The Product Detail markup is rendered once in `DisplayHamperWorkspace`. Its backdrop is a bottom-aligned sheet on all platforms; width and height are constrained by shared CSS and width-based overrides. There is no Desktop-specific detail composition or Mobile-specific component tree.

The Basket is moved into the Detail dialog while Detail is open. The Basket component itself is shared; CSS changes it from sticky rail to fixed dock and then to a compact in-Detail rail.

**Finding P1-03 — Detail and Basket have responsive variants, not independent platform presentations.**

This does not mean Desktop must use a side panel. It means the current bottom-sheet and Basket composition is a single design choice applied to both platforms, rather than two separately reasoned experiences.

Sources:
- [Detail and Basket render ownership](https://github.com/banjk124-hub/retailos-home/blob/b589434efea7dbcbd5f7303347c3936d5187a82e/src/features/seasonal/hamper/DisplayHamperWorkspace.tsx#L978-L1016)
- [Shared Detail layout](https://github.com/banjk124-hub/retailos-home/blob/b589434efea7dbcbd5f7303347c3936d5187a82e/src/features/seasonal/hamper/display-hamper-workspace.css#L88-L120)
- [Basket Detail context](https://github.com/banjk124-hub/retailos-home/blob/b589434efea7dbcbd5f7303347c3936d5187a82e/src/features/seasonal/hamper/display-hamper-basket.css#L370-L420)

### 5.2 Session Switcher has a surface variant, but not independent platform ownership

The desktop surface is aligned to the upper-right region of its backdrop; at 600px and below it becomes a bottom sheet. The same React markup, state and interaction handlers serve both.

The source/spec conflict about manual deletion remains open from Phase 1. The current implementation also uses `window.confirm()` for one-session and bulk deletion. This native browser prompt is not a designed Hamper surface and must be reconciled with the owner-approved deletion policy before redesign.

Sources:
- [Session Switcher markup and actions](https://github.com/banjk124-hub/retailos-home/blob/b589434efea7dbcbd5f7303347c3936d5187a82e/src/features/seasonal/hamper/DisplayHamperWorkspace.tsx#L607-L625) and [rendered dialog](https://github.com/banjk124-hub/retailos-home/blob/b589434efea7dbcbd5f7303347c3936d5187a82e/src/features/seasonal/hamper/DisplayHamperWorkspace.tsx#L929-L976)
- [Session Switcher CSS](https://github.com/banjk124-hub/retailos-home/blob/b589434efea7dbcbd5f7303347c3936d5187a82e/src/features/seasonal/hamper/display-hamper-sessions.css#L1-L18) and [Mobile sheet override](https://github.com/banjk124-hub/retailos-home/blob/b589434efea7dbcbd5f7303347c3936d5187a82e/src/features/seasonal/hamper/display-hamper-sessions.css#L195-L227)

### 5.3 Basket keyboard ownership overlaps Scanner

The Basket registers a document-level Escape listener whenever it is expanded and Detail is not open. The listener does not check whether the Scanner is active. The Scanner registers a second document-level Escape listener to close itself; it does not stop propagation after handling Escape.

Therefore, if the Basket is expanded when Scanner opens, one Escape key can both collapse the Basket and close the Scanner. The Basket is visually behind the Scanner, so this is an unintended background action unless explicitly designed.

**Finding P2-01 — Escape event ownership is not exclusive when Scanner overlays an expanded Basket.**

Sources:
- [Basket Escape listener](https://github.com/banjk124-hub/retailos-home/blob/b589434efea7dbcbd5f7303347c3936d5187a82e/src/features/seasonal/hamper/DisplayHamperBasket.tsx#L139-L149)
- [Scanner Escape listener](https://github.com/banjk124-hub/retailos-home/blob/b589434efea7dbcbd5f7303347c3936d5187a82e/src/features/seasonal/hamper/DisplaySeasonalScanner.tsx#L76-L102)

This needs a browser regression test before a code fix: open Basket, expand it, open Scanner, press Escape once, verify only the topmost modal closes and background state remains unchanged.

---

## 6. CSS ownership and obsolete presentation layer

### 6.1 Cascade accumulation

`display-hamper-workspace.css` contains an initial base layout and responsive section, then a later “Display hierarchy refinement” layer that redefines many of the same selectors, followed by a second Mobile refinement section and additional width-specific rules.

Static selector inspection found repeated definitions such as:

- `.display-hamper__result`: 6 definitions.
- `.display-hamper__top`: 5 definitions.
- `.display-hamper__back`: 5 definitions.
- `.display-hamper__session`: 5 definitions.
- `.display-hamper__intro`: 5 definitions.
- `.display-hamper__sheet`: 3 definitions.
- `.display-hamper__detail-source`: 4 definitions.

The file also has multiple `max-width:700px` and Reduced Motion sections. Some are intentional later overrides; count alone is not proof of a visual defect.

**Finding P2-02 — CSS declaration ownership is fragmented.**

Before consolidation, the next audit must capture import order, matched-rule winners and computed styles for the actual runtime DOM. No selector should be deleted merely because it appears more than once.

### 6.2 Legacy selectors still asserted by static tests

The current JSX uses `DisplayHamperBasket` with `.display-hamper-basket__*` classes. It does not render the old workspace Basket classes such as:

- `.display-hamper__composition`
- `.display-hamper__composition-head`
- `.display-hamper__lines`
- `.display-hamper__line-controls`
- `.display-hamper__composition-foot`
- `.display-hamper__mobile-tabs`
- `.display-hamper__resume-gate`

Repository code search for these legacy selectors returns the workspace CSS and the static Hamper contract script, not current component markup.

The existing `scripts/test-hamper-vs00-runtime-contract.mjs` still asserts old composition, mobile-tabs and Basket CSS values. These assertions can remain green even though the old markup is not rendered.

**Finding P1-04 — Hamper static contract tests are partly coupled to obsolete CSS, not current DOM/runtime behavior.**

Sources:
- [Current Basket component](https://github.com/banjk124-hub/retailos-home/blob/b589434efea7dbcbd5f7303347c3936d5187a82e/src/features/seasonal/hamper/DisplayHamperBasket.tsx#L181-L265)
- [Legacy CSS section](https://github.com/banjk124-hub/retailos-home/blob/b589434efea7dbcbd5f7303347c3936d5187a82e/src/features/seasonal/hamper/display-hamper-workspace.css#L1-L176)
- [Static source assertions](https://github.com/banjk124-hub/retailos-home/blob/b589434efea7dbcbd5f7303347c3936d5187a82e/scripts/test-hamper-vs00-runtime-contract.mjs#L50-L108)

The correct future change is to replace obsolete CSS assertions with tests against actual rendered components, platform compositions and observable interactions. Do not simply delete assertions or styles in this audit PR.

---

## 7. Modal, focus and overlay lifecycle

### 7.1 Existing strengths

- Display has explicit modal priority: Exit Prompt → Session Switcher → Review → Detail.
- Detail and Session surfaces use `inert` when a higher-priority nested decision is active.
- The Display modal handler implements initial focus, Tab wrapping, Escape dismissal and focus restoration.
- Scanner has its own focus trap and restores previous focus on close.
- Body scroll locking is activated for Detail, Review, Exit Prompt, Session Switcher and Scanner.
- Display overlays are layered above the Basket; Scanner is layered above the Display modal surfaces.

These are real implementation building blocks and should be retained where they satisfy the final interaction contract.

### 7.2 Structural risks to verify

1. Display modal lookup uses `document.querySelector(selector)` rather than a ref scoped to the current Display instance. `ActivePageHost` can retain outgoing and incoming Page surfaces during transitions. If duplicate Display instances are mounted, a document-wide selector can bind focus behavior to the wrong instance.
2. Scanner has a separate document-level keyboard handler while Basket also listens at document level. Escape ownership is not centrally arbitrated.
3. The body-level Hamper Display portal has an outer `role="dialog" aria-modal="true"`; Detail, Session, Review and Exit Prompt render nested dialog semantics. Assistive-technology behavior must be tested, not inferred from role attributes.
4. The Detail and Session dialogs share a global focus-management effect in the Display component. A nested transition must preserve the intended parent/child focus origin, not simply restore whichever element happens to be active.

Sources:
- [Display modal selection and focus trap](https://github.com/banjk124-hub/retailos-home/blob/b589434efea7dbcbd5f7303347c3936d5187a82e/src/features/seasonal/hamper/DisplayHamperWorkspace.tsx#L300-L430)
- [Page transition retains multiple Page surfaces](https://github.com/banjk124-hub/retailos-home/blob/b589434efea7dbcbd5f7303347c3936d5187a82e/src/platform/journey/ActivePageHost.tsx#L43-L135)
- [Outer Display portal dialog](https://github.com/banjk124-hub/retailos-home/blob/b589434efea7dbcbd5f7303347c3936d5187a82e/src/features/seasonal/hamper/HamperKitWorkspace.tsx#L422-L432)

These are not declared confirmed accessibility failures. They are explicit browser-test targets.

---

## 8. PCR-01 and data-to-view continuity trace

### 8.1 Confirmed source behavior

- Display reads its own committed projection through `getDisplayCatalogSnapshot()`.
- It listens for `DISPLAY_CATALOG_UPDATED_EVENT` while mounted and reloads the projection when notified.
- When the product map changes, it reconciles existing Working Lines against the current product projection using `reconcileWorkingLine`.
- If the currently open Detail product has a new fingerprint, it refreshes the Detail projection.
- Working State persistence is debounced and separate from the Display catalog projection.
- Session retention verifies the saved record by reading it back before clearing the active checkpoint.

Sources:
- [Display load and update event](https://github.com/banjk124-hub/retailos-home/blob/b589434efea7dbcbd5f7303347c3936d5187a82e/src/features/seasonal/hamper/DisplayHamperWorkspace.tsx#L134-L215)
- [Working State persistence and retention](https://github.com/banjk124-hub/retailos-home/blob/b589434efea7dbcbd5f7303347c3936d5187a82e/src/features/seasonal/hamper/DisplayHamperWorkspace.tsx#L430-L549)

This is aligned with the PCR-01 direction: source projection and employee Working State have separate responsibilities, and the feature reconciles its own working lines when its product projection changes.

### 8.2 Evidence still required

The source trace does not prove the employee-visible sequence under real conditions. The next runtime tests must verify:

- Snapshot update while search results are visible.
- Snapshot update while Detail is open.
- Price, stock, identity and promotion-note changes for an item already in Basket.
- Source row removal while a Working Line exists.
- A stale or invalid projection does not replace the last-known-good Display projection.
- A data refresh does not reset search context, active modal, Basket expansion or Working Session identity.
- Background processing does not trigger a Page re-entry transition or block navigation.

No PCR-01 violation is asserted from static inspection alone.

---

## 9. Test and acceptance coverage map

### 9.1 Existing coverage

The restored tree contains:
- Hamper price parser fixture script.
- Hamper product search fixture script.
- Hamper Working State reconciliation fixture script.
- Hamper VS-00 source-level runtime contract script.
- General Playwright runtime evidence.
- General CSS foundation, keyboard focus and Reduced Motion acceptance.
- General Home/Application Hub responsive journeys.

### 9.2 Missing coverage

No dedicated Playwright Display journey spec was found in the restored repository tree. The existing `runtime-evidence.spec.ts` exercises Home, Settings, navigation, stocktake and Tablet capability behavior, not the Hamper Display workflow. The CSS foundation browser tests exercise Home, Settings, Stocktake and Stocktake Import, not Hamper Detail/Basket/Session/Scanner.

**Finding P1-05 — CI has no browser-level regression gate for the critical Hamper Display journey.**

Sources:
- [Runtime evidence tests](https://github.com/banjk124-hub/retailos-home/blob/b589434efea7dbcbd5f7303347c3936d5187a82e/tests/browser/runtime-evidence.spec.ts#L225-L395)
- [CSS foundation acceptance tests](https://github.com/banjk124-hub/retailos-home/blob/b589434efea7dbcbd5f7303347c3936d5187a82e/tests/browser/css-foundation-acceptance.spec.ts#L452-L493)
- [Existing Hamper unit/source scripts](https://github.com/banjk124-hub/retailos-home/tree/b589434efea7dbcbd5f7303347c3936d5187a82e/scripts)

### 9.3 Required browser regression matrix

| Journey | Desktop | Mobile | Tablet |
|---|---|---|---|
| Enter Hamper Kit → Display portal → exit to source card | Required | Required | Not approved; compatibility/review only |
| Search, long product name, barcode/Goldcode, no result | Required | Required | Review only |
| Open Detail, long information/promotion text, price/stock update | Required | Required | Review only |
| Add, quantity, Basket collapse/expand, remove, collection resolution | Required | Required | Review only |
| Detail with Basket visible; Review nested within Detail | Required | Required | Review only |
| Session list, interrupted session, resume, keep/discard/stay | Required | Required | Review only |
| Delete retained session policy | Blocked until owner decision | Blocked until owner decision | Blocked |
| Scanner open/close, Escape, camera lease release | Capability not offered | Required on supported device | Blocked pending decision |
| Snapshot refresh while Dirty Working State exists | Required | Required | Review only |
| Focus trap, return focus, keyboard/touch, screen reader | Required | Required | Review only |
| Reduced Motion and low-height landscape | Required | Required | Review only |

Viewport samples should include at least:
- Desktop: 1440×900, 1280×720, 1024×768, and a narrow split-window Desktop context.
- Mobile: 390×844, 360×800, 320×568, plus landscape 844×390.
- Tablet: only a diagnostic compatibility sample until the owner explicitly approves Tablet product behavior.

The test harness must seed a deterministic Seasonal Derived Cache and local Working State fixture. Do not rely on production employee data or a live mutable catalog for repeatable tests.

---

## 10. Change Impact Declaration — Phase 2 audit work

**Objective:** establish evidence-backed presentation/runtime ownership and identify the gaps before any visual refactor.

**Allowed change surface:** audit report, repository index, current implementation status and handoff metadata.

**Runtime impact:** none. No React/TypeScript/CSS behavior, scanner lifecycle, modal behavior, navigation, PWA service worker, data parser, IndexedDB schema or business logic changed.

**Data/business impact:** none. No Seasonal catalog, price, stock, Working State, session or commit behavior changed.

**Platform impact:** clarified current platform ownership and review-required Tablet boundary; no new platform behavior approved.

**Testing impact:** no test assertions were weakened or deleted. The report identifies the obsolete static assertions and missing browser journeys as follow-up work.

**Rollback:** revert the documentation-only commits in PR #393. The restored main and post-#392 backup refs remain unchanged.

---

## 11. Phase 2 exit and next gate

| Gate | Status | Exit evidence |
|---|---|---|
| Source/platform ownership trace | **Complete** | Route → Shell → Seasonal Page → Hamper Kit → Display portal mapped |
| Desktop/Mobile ownership gap | **Complete** | Confirmed shared Display JSX and width-selected CSS; no independent feature presentation roots |
| Tablet boundary | **Complete at source audit** | Tablet review-required policy compared against Hamper feature route and scanner capability |
| CSS cascade/legacy layer | **Complete at source audit** | Repeated selector groups and obsolete CSS/static-test contracts identified |
| Basket/Detail/Session/Scanner interaction risks | **Complete at source audit** | Fixed/sticky/scroll/modal/keyboard ownership mapped |
| PCR-01 source continuity | **Complete at source audit** | Projection, update event, Working State and line reconciliation traced |
| Dedicated Hamper browser journeys | **Open** | Deterministic seeded Playwright suite absent |
| Computed-style/geometry evidence | **Open** | Need viewport captures and matched-rule/CSSOM evidence for Hamper |
| Physical iOS/Android acceptance | **Open** | Must be performed separately |

### Next controlled step — Phase 2B / Experience Architecture Gate

1. Define the Hamper feature presentation boundary: shared domain/use-case/data/state contracts versus Desktop and Mobile presentation roots.
2. Decide whether the Display portal remains a single shared shell with platform-selected child presentation roots, or whether the entire portal surface needs platform-specific composition. Preserve the body-level portal and Shell navigation overlay contract.
3. Produce Desktop and Mobile View/interaction maps for Product Discovery, Detail, Basket and Working Sessions. Do not assume the same modal type or layout across platforms.
4. Resolve the manual deletion policy with the owner before designing destructive confirmation.
5. Build deterministic Playwright fixtures and browser journeys for both approved platforms.
6. Capture actual CSSOM/computed geometry, scroll and overlay evidence before any CSS consolidation.
7. Only then enter a bounded implementation PR with per-surface Change Impact Declaration and cross-platform regression gates.

**Phase 2B update (2026-12-19):** A source-confirmed Escape ownership collision has been corrected without changing the rendered UI. The Basket's document-level Escape listener is now inactive while the Scanner is open; the Basket's expanded state is preserved, and Escape remains owned by the topmost Scanner dialog. A source-contract assertion now protects this boundary. No CSS, DOM composition, modal surface, navigation, Working State, persistence schema or product workflow was changed.

The broader platform presentation split remains deliberately unimplemented until deterministic browser evidence and the Desktop/Mobile view maps exist. This is not a claim that Phase 2B visual/runtime acceptance is complete.

**No visual redesign or responsive CSS refactor is approved by this audit.** Subsequent internal separation must preserve the existing state owner and portal lifecycle, and must be based on browser evidence rather than another layer of responsive overrides.
