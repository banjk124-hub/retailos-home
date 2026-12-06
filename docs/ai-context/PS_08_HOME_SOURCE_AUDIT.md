# PS-08 — Home source ownership and cascade baseline

**Audit date:** 2026-12-05  
**Audited source:** `main` at `7ec7d5232482ba4a21855694bd91e8afda10b3b1` (DS-03E merge / PR #290).  
**Audit branch:** `feat/ps-08-home-experience` (documentation and baseline work only).  
**Evidence type:** current source inspection and static selector/import trace. No current-turn browser CSSOM, computed-style winner trace, screenshots or physical-device acceptance is claimed.

## 1. Executive result

Home is not controlled by four isolated feature stylesheets. Its rendered experience is affected by the ordered Home feature chain, the eager global stylesheet chain, and Shell/Journey/platform presentation owners. The immediate problem is **ownership and cascade coupling**, not merely file count.

The four Home stylesheets are imported in this exact order from `HomeScreen.tsx`:

1. `src/styles/home.css` — 23,139 bytes
2. `src/styles/home-ux.css` — 21,523 bytes
3. `src/styles/home-engine.css` — 12,427 bytes
4. `src/styles/home-redesign.css` — 15,541 bytes

Total Home chain: **72,630 source bytes**. This is raw source size, not compressed transfer size, CSSOM size or runtime cost. The order is currently behaviorally significant and must not be reordered until matched-style evidence proves parity.

The Home feature chain is not self-contained:
- `main.tsx` eagerly imports the global sequence: `base.css` → `responsive.css` → `theme.css` → `interactions.css` → `mobile-tuning.css` → `performance.css` → `adaptive-appearance.css` → `native-experience.css` → Brand → Motion → LiquidDock.
- `theme.css` contains canonical tokens plus document/body/focus declarations and legacy Home selectors including `.app-shell`, `.topbar`, `.metric-card`, `.panel-card` and `.toast-message`.
- `responsive.css` still contains older generic selectors for `.app-shell`, `.topbar`, `.content-wrap` and other former Home/dashboard vocabulary.
- `mobile-tuning.css` is 78,657 bytes / 2,592 lines and mixes global input/touch/reduced-motion policy with Home shell, spotlight, calendar, notification, Library and older component selectors.
- `native-experience.css` is 9,521 bytes / 358 lines and mixes shared primitives with authenticated `.app-shell`, topbar, modal, Home entry and Library behavior.
- `adaptive-appearance.css` is 4,713 bytes / 134 lines and mixes cross-cutting power/viewport/input behavior with Home spotlight, Library and notice states.

## 2. Runtime ownership map

| Region / behavior | Current React owner | Current style owners | Target ownership for PS-08 |
|---|---|---|---|
| Authenticated scene and persistent Shell | `AuthenticatedAppShell`, `AuthenticatedShellPresentationRoot` | `native-experience.css`, Shell CSS, `theme.css` | Shell owns scene framing and persistent navigation; Home owns only its Page canvas/content |
| Journey Page wrapper and Home platform marker | `ActivePageHost` → `HomePresentationRoot` → Desktop/Mobile/Tablet root | Three platform Home CSS files currently contain only `display: contents` marker rules | Keep Journey/Page lifecycle; platform roots become real presentation seams only when a distinct layout is implemented |
| Home controller, employee context, topbar, spotlight, notices, Calendar, Activity placeholder, scanner entry/result, toast | `HomeScreen.tsx` | All four Home sheets plus global CSS | Home controller retains state/callback ownership; visual regions receive explicit Home-owned presentation boundaries |
| Module Library section and search | `HomeModuleLibrarySection.tsx` | `home.css`, `home-engine.css`, `home-redesign.css`, `home-ux.css`, `mobile-tuning.css`, `adaptive-appearance.css` | Library owns discovery geometry and search presentation; registry/readiness remain in domain owner |
| Library group/card/module composition | `ModuleLibraryEngine.tsx`, `moduleRegistry.ts` | Home chain plus adaptive/global overrides | Keep feature-owned composition; no generic universal Card conversion |
| Notification popover and notice detail | `HomeScreen.tsx` + snapshot notice hooks/rules | `home.css`, `home-ux.css`, `home-redesign.css`, `mobile-tuning.css`, `adaptive-appearance.css`, global overlay rules | Separate anchored non-modal preview from modal detail; preserve source/status/freshness and focus return |
| Calendar preview and Calendar dialog | `HomeScreen.tsx` + calendar hooks | Home chain plus mobile tuning | Home owns preview; Calendar modal remains a distinct interruption surface |
| Scanner camera entry/result | Home controller + Scanner feature component/hooks | Home UX and dedicated Scanner presentation CSS | Home owns entry/result presentation; Scanner owns camera/decoder lifecycle and capability |
| Navigation and global quick action | Shell Navigation context/registration and persistent Shell renderer | Shell Navigation, LiquidDock, native/adaptive styles; Home provides config | Shell remains the sole navigation owner; Home supplies destination/action semantics only |
| Activity | `HomeScreen.tsx` | Home styles | Preserve truthful empty/placeholder state; no fabricated activity feed |

## 3. Cascade and boundary findings

### 3.1 Home chain and selector overlap

Static selector scan confirms repeated selectors across the Home chain, including `.app-shell`, `.home-spotlight`, `.spotlight-main-content`, `.spotlight-notifications`, `.spotlight-art`, `.library-engine`, `.library-engine__group`, `.app-library-page-card`, `.search-field`, `.section-heading`, `.toast-message` and other state/component families.

Overlap is not automatically a conflict. The winning declaration depends on:
- selector specificity and selector functions;
- source/import order;
- media query and container/viewport state;
- pseudo-state and pseudo-element;
- theme, reduced-motion and power-mode state;
- dynamic classes and conditional DOM.

The four-sheet chain must be traced property-by-property before any rule is deleted or moved.

### 3.2 Home stylesheet currently leaks outside the Page boundary

`home-redesign.css` is lazy-imported by `HomeScreen.tsx`, but it contains selectors that are not fully Home-scoped:
- `:root:has(.home-presentation-root)` document background rule;
- `.retailos-scene` and `.retailos-interface` sizing/positioning;
- global `:where(.home-presentation-root) :where(button, a, input, select, [role="button"]):focus-visible` rule;
- broad `.app-shell`, `.topbar`, `.content-wrap` and modal/loading selectors.

The Home platform root is inserted by `ActivePageHost`, not by `HomeScreen`. Its Desktop/Mobile/Tablet stylesheet files currently contain only one `display: contents` marker each. Because lazy-loaded CSS remains in the document after navigation, document/global selectors require same-document route-sequence evidence; scoping a selector to a Home root does not by itself prove that it cannot affect a non-Home route if the root remains mounted during a transition.

### 3.3 Global files are mixed-owner compatibility layers

- `mobile-tuning.css` must not be wholesale moved to Home or deleted. It contains global control, touch, form, motion and other feature behavior in addition to Home rules.
- `responsive.css` is cross-feature responsive composition, not a Mobile-only stylesheet.
- `native-experience.css` owns shared native interaction/material primitives alongside authenticated Shell and Home selectors.
- `adaptive-appearance.css` owns power-conserve/reduced-motion/input policies as well as selected Home geometry and notice state.
- `theme.css` is both token authority and legacy presentation stylesheet. Token declarations and Home presentation rules must be separated only with route-wide computed-style evidence.

## 4. Flattening strategy

**Do not concatenate the four files and call it flattening. Do not add `home-v2.css` or another override layer.**

The bounded replacement strategy is:

1. Capture a baseline for Login → Home → Login in the same document, and for Home at representative Desktop/Mobile viewport states. Capture computed values and matched CSS rules for the same DOM targets.
2. Inventory every selector block in the four Home sheets and every Home-matching block in global CSS. Include grouped selectors, dynamic class modifiers, media queries, pseudo-states, keyframes and reduced-motion/power-mode rules.
3. Classify each block as Home-owned, Shell-owned, shared foundation, platform presentation, compatibility/unknown or proven-unused. Do not infer ownership from filename alone.
4. Recompose the Home presentation around its actual React regions. Remove obsolete selector groups in the same bounded migration slice when replacement coverage and regression proof exist.
5. Move only isolated Home-owned selectors out of mixed global files after same-document Login/Settings/Feature parity is captured. Keep shared policies in their canonical owner.
6. Replace the four ordered Home imports with the new explicit owner file(s) only after the replacement is complete and the exact before/after computed-style and browser regression evidence is recorded. The target is fewer active authorities, not fewer filenames.
7. Retire old files/imports in the same slice after whole-repository consumer search, test search and runtime proof. No indefinitely dual-active old/new style paths.

## 5. Protected behavior and acceptance

The Home visual migration may change component tree, layout, visual trigger placement and interaction composition, but must preserve:
- employee/session identity and the Home controller's state ownership;
- Home section navigation, search query, scroll restore and return context;
- Shell Navigation registration, destination IDs, active destination and primary action semantics;
- Module Registry IDs, readiness/availability distinctions and Journey destination contracts;
- snapshot notice source, freshness, priority and loading/empty/unavailable/error truth;
- Calendar date behavior and separate modal dismissal/focus restoration;
- notification popover vs notice-detail modal semantics;
- manual product lookup and Mobile-only camera scanner capability;
- toast/live-region feedback, focus visibility, keyboard/touch behavior and body-scroll-lock ownership;
- reduced-motion, power-conserve, safe-area, low-height and responsive behavior;
- no fabricated Activity feed, KPI, count, availability or operational status.

Required browser evidence:
- fresh Login → Home lazy CSS load → Logout → Login in one document;
- Home property-level computed-style and matched-rule capture for canvas, topbar, spotlight, notice panel, Library group/card, search, toast and overlay;
- Desktop and Mobile; narrow/short viewport; pointer and keyboard focus; reduced-motion and power-conserve;
- Library open/close, search/no-result, Calendar, notice popover/detail, manual lookup, settings navigation, feature launch/return and scroll restoration.

Physical iOS/Android acceptance is separate from Chromium emulation. Tablet remains review-required.

## 6. Source and evidence references

- `src/features/home/HomeScreen.tsx` — Home state/controller and primary region markup; four ordered Home CSS imports.
- `src/features/home/components/HomeModuleLibrarySection.tsx` — Library section/search owner.
- `src/features/home/components/ModuleLibraryEngine.tsx` — registry-backed Library composition.
- `src/platform/journey/ActivePageHost.tsx` — Journey Page wrapper and Home presentation root insertion.
- `src/platform/home/HomePresentationRoot.tsx` and platform Home roots — platform presentation seam.
- `src/main.tsx` — eager global stylesheet order.
- `docs/ai-context/CSS_01_CSS_OWNERSHIP_MIGRATION.md` — retained selector and source/import order constraints.
- `docs/ai-context/AUDIT_03B_CSS_CASCADE_OWNERSHIP.md` / `AUDIT_03C_CSS_FOUNDATION_OWNERSHIP_POLICY.md` — mixed global ownership and computed-style gates.
- `tests/browser/css-foundation-acceptance.spec.ts` — existing same-document leakage, focus, reduced-motion, power-mode and CDP matched-rule probes.
- `docs/ai-context/PS_06_PAGE_WORKFLOW_PRESENTATION.md` §D4–D6 — replacement ledger, dependency-aware migration and rollback contract.

## 7. Current disposition

- Source ownership map: **static audit complete for the Home/Page/Shell boundary and primary Home style chain**.
- Exact selector-block inventory: **partial**; full property-level mapping remains pending browser/CDP capture.
- Computed-style winner map: **captured for the Home CSS baseline; not every source declaration is proven as the winning cascade rule**.
- Runtime screenshot baseline: **captured and reviewed on the PS-08A/B implementation head; see §8**.
- Physical-device acceptance: **pending**.
- PS-08A Navigation Presentation: **implemented; exact-head CI passed**.
- PS-08B Shell Layout & Scroll Contract: **implemented; exact-head CI passed**.
- Production Home composition migration: **not included in PS-08A/B**.

Next action: PS-08C — Home composition. Continue using the recorded Home CSSOM baseline and preserve the source/cascade proof gates before retiring legacy Home selectors.


## 8. PS-08A / PS-08B implementation — 2026-12-06

**Branch:** `feat/ps-08-home-experience` · **Draft PR:** [#291](https://github.com/banjk124-hub/retailos-home/pull/291)  
**Implementation HEAD:** `d4ba776652be4a1d1b870a7ed5c8d5e4fbd451b7`  
**Exact-head CI:** RetailOS CI #2852 / run `47639263158` — **PASS**.

### PS-08A — Navigation Presentation
- Mobile Dock active state now uses a restrained semantic surface rather than the previous deforming/gloss treatment.
- Dock labels are 11px (10px at very narrow widths); the primary lookup action and its choices are smaller and use shorter, non-spring transitions.
- Desktop rail width is 84px; primary labels are 10px. Home content reserves 96px and the Desktop Shell Module Library opens from the matching 96px anchor.
- Desktop, Mobile and Tablet renderers remain separate. Destination IDs, action behavior, registrations and Journey transitions are unchanged.

### PS-08B — Shell Layout & Scroll Contract
- Authenticated Shell owns fixed-navigation bottom reservation. Home Mobile: 94px + safe area; Feature Mobile: 82px + safe area; Tablet compatibility at the bottom-dock breakpoint: 94px + safe area.
- Each Journey Page surface exposes its destination kind. The reservation is applied to that Page's own app shell, so outgoing and incoming Pages keep independent values during a transition.
- Removed duplicate Home content bottom reservations and renderer-owned Mobile/Tablet/Feature padding. Home content now has a normal 24px end gutter; the Shell owns the navigation reserve.
- Kept document scrolling and the existing fixed Shell navigation model. No new nested scroll container or Page scroll lifecycle was introduced.

### Verification and evidence
- Exact-head CI #2852 passed: local-equivalent preflight, TypeScript and production/Pages builds, Auth Worker security tests, responsive/runtime Playwright, PS-07 source contracts and isolated interactive browser checks.
- Browser evidence covers Home at Desktop 1440×900 and Mobile 390×844, responsive widths, Stocktake and Stocktake Import Feature Pages, and Tablet compatibility.
- Assertions verify Desktop rail width, Mobile Dock label size, Home's bottom reserve, Feature shortcut reserve and Tablet's bottom-dock reserve. Existing Home footer/Dock separation at maximum document scroll also passes.
- Runtime artifact: `15982962473`; bundle artifact: `15983022161`.
- Bundle comparison versus the PR base: entrypoint raw −2,159 bytes (−0.3%); total raw −2,302 bytes (−0.1%); total gzip −319 bytes (−0.0%). No material bundle growth.
- The fixed Dock/shortcuts remain viewport overlays while scrolling. The Shell reserve ensures final Page content can scroll above them; it does not make the Dock disappear while the user is viewing earlier content. Physical iOS Safari/Android Chrome safe-area and keyboard behavior remain unverified.

**Boundary:** PS-08A/B are complete on this branch. PS-08C Home composition and later Home CSS retirement are not part of this slice. PR #291 remains Draft/Open; no merge or Production deployment is authorized.


## 9. PS-08C Home composition — 2026-12-06

**Branch:** `feat/ps-08c-home-composition` · based on DEV `main` merge commit `063fbfff15ab457eb2db38b256f88934886ba938`.

### Composition changes
- Replaced the oversized decorative Spotlight with a compact operational overview: current date, snapshot-check state, priority notice count, and source-backed notice rows.
- Notice rows retain their source category, priority tone, summary and original snapshot date. Selecting a row continues through the existing `openNotice` flow.
- Calendar remains a direct action into the existing Calendar modal; the date is derived from the existing Home calendar clock.
- Module Discovery remains owned by `HomeModuleLibrarySection` / `ModuleLibraryEngine` and the existing registry. Search, group IDs, module IDs, readiness, platform availability and launch callbacks are unchanged.
- Mobile group cards remain two columns through 361–420px and switch to one column at 360px and below; card density is reduced for narrow screens.
- Activity remains an honest empty state, presented as a compact secondary row. No fabricated KPI, activity feed, snapshot freshness timestamp or operational status was introduced.

### Changed files
- `src/features/home/HomeScreen.tsx` — Home composition only; removed the now-unused Spotlight viewport hook from this screen.
- `src/styles/home-redesign.css` — updated the existing PS-07 Home presentation section in place; no new stylesheet or override file.
- `scripts/test-ui-02e-home-composition.mjs` — extended source contract checks for the new composition, preserved notice provenance, Calendar action, Library callbacks and responsive grid breakpoints.
- `tests/browser/runtime-evidence.spec.ts` — assert Home overview/Calendar visibility and the 390px two-column / 360px one-column Library breakpoints.

### Preserved boundaries
- No change to snapshot calculation/rules, module registry/readiness, search behavior, Calendar state/modal, notification popover/push setup, Scanner/camera lifecycle, Settings, Journey lifecycle/scroll restoration, persistence, offline behavior or PWA lifecycle.
- The ordered Home stylesheet imports remain unchanged. No global Home CSS flattening, broad selector migration or legacy selector retirement is claimed.
- Fixed Shell Dock remains a viewport overlay; PS-08C does not introduce nested scrolling or alter Shell scroll ownership.

### Validation status
- Source changes and contract-test updates are committed on the PS-08C branch.
- Exact-head CI run `47642510804` passed on HEAD `1781ac789043a071674668c36eaf3d5609762add`: preflight, TypeScript/production builds, Auth Worker security tests, bundle comparison, responsive/runtime Playwright, PS-07 source contracts and isolated interactive browser checks all completed successfully.
- Physical iOS Safari / Android Chrome and final Tablet acceptance remain pending; Chromium CI is not a substitute for device acceptance.
- PS-08A/B PR #291 is merged at `063fbfff15ab457eb2db38b256f88934886ba938`. Owner reports the deployment check showed no visible regression or error.


### CI failure analysis and correction — 2026-12-06
- Exact-head run `47641986450` passed preflight, TypeScript/production build, Auth Worker security tests and bundle comparison. Browser suite result: **36 passed / 2 failed**.
- Failure 1: CSSOM baseline still required removed Spotlight selectors. Updated the target inventory to `.home-overview`, `.home-overview__notices`, `.home-overview__calendar` and `.home-activity`, while retaining Library and Search targets.
- Failure 2: AUDIT-03C still required the deleted `.spotlight-art::after`. Updated the pseudo-element capture to the retained `.app-shell::before`; the Shell pseudo-element remains in source and is intentionally visually suppressed by the new Home presentation.
- Updated the CSSOM evidence source baseline to the PS-08C PR base merge commit `063fbfff15ab457eb2db38b256f88934886ba938`.
- Correction committed on the same PS-08C branch. Exact-head run `47642510804` subsequently passed in full on `1781ac789043a071674668c36eaf3d5609762add`, including the browser suite. The later documentation-only commit is validated separately by its own exact-head run.
