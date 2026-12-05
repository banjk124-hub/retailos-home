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
- Computed-style winner map: **pending**.
- Runtime screenshot baseline: **pending**.
- Physical-device acceptance: **pending**.
- Production Home source migration: **not included in this audit artifact**.

Next action: extend the existing browser acceptance harness with a property-level Home baseline and run it against this exact main SHA. Only then begin the first bounded Home presentation replacement slice on this branch.
