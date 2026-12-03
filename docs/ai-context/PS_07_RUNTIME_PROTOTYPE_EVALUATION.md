# PS-07 — Runtime Prototype & Evaluation

**Status (post-CI review, 2026-12-03):** PS-07A source audit complete; P07-B production rendered baseline captured from CI artifacts; PS-07C static feature/overlay tracing complete; PS-07D prototype authored and automated Chromium checks passed 5/5; P07-E comparative evaluation is in progress; P07-F owner acceptance remains pending.  
**Audit baseline:** `main` at `16f7f8fc53b89a7d636c2d9700e01041075d1205` (2026-12-03).  
**Direction:** Owner-approved Contextual Retail Workspace (PS-06E §E0.8).  
**Authorization:** PS-07 prototype/evaluation only. PS-08 production source migration is not authorized.

## 1. Scope and evidence boundary

This audit follows the actual source path from application entry → App/authentication → Shell → Page host → feature composition → shared components → imported stylesheets and semantic tokens.

Files inspected on the exact baseline include:

- `src/main.tsx`, `src/App.tsx`, `src/platform/shell/AuthenticatedAppShell.tsx`, `AuthenticatedShellPresentationRoot.tsx`
- `src/shared/components/ExperienceBackground.tsx`, `src/shared/components/surface/Surface.tsx`, `surface.css`
- `src/shared/navigation/ShellNavigation.tsx`, Desktop/Mobile/Tablet renderers, `LiquidDock.tsx`, `LiquidDock.css`
- `src/platform/journey/ActivePageHost.tsx`, `ActivePageHost.css`
- `src/features/home/HomeScreen.tsx`, Home stylesheet family, `HomeModuleLibrarySection.tsx`
- `src/features/auth/screens/LoginExperience.tsx`, Login/auth journey styles
- `src/features/stocktake-import/StocktakeImportModule.tsx`, `StocktakeImportPage.tsx`
- `src/features/home/components/SettingsHub.tsx`
- `src/styles/theme.css`, `native-experience.css`, `mobile-tuning.css`, `responsive.css`, `performance.css`
- `src/shared/config/backgrounds.ts`

This is a static source audit, not a rendered visual audit. No browser session, CSSOM/computed-style trace, current screenshot capture, local build, Playwright run, physical-device run or performance profile was available in this pass. Therefore visual conclusions below distinguish confirmed source facts from hypotheses that require runtime comparison.

## 2. Executive diagnosis

The main problem is not a missing token or a lack of animation. The current presentation has accumulated multiple overlapping visual systems and competing composition owners:

1. Scene-level background and decoration are stacked across App/Shell and global styles.
2. Home has a multi-generation stylesheet cascade with several later overrides.
3. Surface applies border, background and elevation by default, making nested use capable of producing repeated panel framing.
4. Navigation is functionally separated by platform, but visual styling is highly ornamented on Mobile and extremely compact on Desktop.
5. Motion is distributed across App authentication, Journey Page transitions, navigation indicator, Home components and ambient decoration. The source contains both purposeful motion and decorative motion with different timing/ownership.
6. Login has a rich composition but combines root background, Login ambient, hero, form panel and Login dock; the identity handoff adds another full-screen reveal composition.
7. Stocktake Import is a dense, stateful data workspace; it must be redesigned as a feature-owned work surface, not forced into a generic dashboard/card layout.

**Working hypothesis:** the perceived “rough / rigid / not smooth” quality is caused by composition and cascade accumulation more than by any one bad component. Reducing visual layers, clarifying ownership, and tuning a smaller number of coordinated transitions is more promising than adding effects.

## 3. Detailed source findings

### 3.1 Application entry and global foundation

**Confirmed**
- `src/main.tsx` imports eight global style layers: `base.css`, `responsive.css`, `theme.css`, `interactions.css`, `mobile-tuning.css`, `performance.css`, `adaptive-appearance.css`, and `native-experience.css`.
- It also imports Brand, Motion and `LiquidDock.css` at the application root.
- Be Vietnam Pro is loaded at weights 400–900 with Latin and Vietnamese subsets.
- `theme.css` contains canonical semantic roles as well as older compatibility aliases (for example `--surface-page`, `--surface-card`, `--ink`, and the `--color-*` roles).

**Assessment**
- The number of global layers is not inherently wrong, but the later overrides mean source order is part of the visual behavior. A component-only redesign can be silently overridden by global rules.
- Typography foundation is already present; do not attempt to solve density by replacing the font or introducing a second type scale.
- DS-03 remains paused. This audit has not proven a semantic token gap.

**Prototype implication**
- Prototype should consume existing semantic roles. It must not create a competing theme or token system.
- Before any production migration, capture computed-style winners for the scene, Page, surface, navigation and overlay at matched viewports.

### 3.2 Scene canvas and authenticated Shell

**Confirmed**
- Login is wrapped by `ExperienceBackground experience="login"` in `App.tsx`.
- Authenticated Shell is wrapped by `ExperienceBackground experience="home"` in `AuthenticatedAppShell.tsx`.
- Authenticated Shell additionally mounts `AmbientBackground` (three animated orbs) and `PageGlassDock` (a decorative full-viewport frame with animated breathing/sheen/highlights).
- `ExperienceBackground` itself renders two glows, a halo and BrandMark, with its own radial/linear canvas and orbit animation in `native-experience.css`.
- `native-experience.css` also contains broad `.app-shell`, topbar, notification, spotlight and mobile presentation overrides.

**Assessment**
- The authenticated scene currently has multiple independently-authored decorative background systems at once. Their combined contribution is a high-confidence source-level cause of visual busyness and layered/glassy appearance.
- The full-viewport PageGlassDock is decorative-only in the inspected component (aria-hidden, no interaction); its visual value must be justified against its extra border, shadows, sheen and perpetual animation.
- Login and authenticated Shell already have distinct scene identity entry points; the next design should preserve that capability while simplifying authenticated framing.

**Prototype implication**
- Test one scene canvas owner per experience. For authenticated Shell, use a quiet neutral canvas with at most one restrained brand/environmental gesture.
- Remove visual decoration from the prototype first; add back only if it improves orientation, depth or identity in comparative testing.
- Keep Login more expressive, but let the employee-code form remain the focal task.

### 3.3 Home composition and stylesheet cascade

**Confirmed**
- `HomeScreen.tsx` imports `home.css`, `home-ux.css`, `home-engine.css` and `home-redesign.css` in sequence.
- `home.css` contains an older application dashboard vocabulary (sidebar, topbar, welcome section, content-wrap, cards and metrics).
- `home-redesign.css` adds another presentation layer with its own app-shell canvas, spotlight treatment, card radius/elevation, modal treatment and responsive rules. It also contains a comment indicating that some Home architecture rules were consolidated into this layer.
- `home-ux.css` changes behavior for the spotlight and notification layers, including disabling some animations while retaining other visual overrides.
- `HomeScreen.tsx` owns a broad set of real operational states: notices, snapshot status, scanner/manual lookup, Library, Calendar, Settings, offline/install status, navigation and Home return context.

**Assessment**
- Home is not simply one CSS file that needs polishing. It is a composition with several cascade generations and many live behaviors.
- Repeated class names across sequential stylesheets make it difficult to reason about a visual change without inspecting computed styles and exact DOM state.
- The UI should not become a generic KPI dashboard: the real Home job is operational orientation, current notices and module discovery.

**Prototype implication**
- Recompose Home around a clear first-screen hierarchy: identity/context → genuine operational notices when present → primary module discovery / Library. Keep secondary utilities accessible but visually quiet.
- Test Home with real notice-present and notice-empty fixtures; no fabricated metrics or Activity feed.
- Keep Library as a distinct discovery surface with its own density and search behavior.

### 3.4 Shared Surface primitive

**Confirmed**
- `Surface.tsx` exposes semantic variants `panel`, `control`, `raised`, `floating`, `inverse`, and `brand`.
- `surface.css` gives the base `.surface` a border, inherited radius, panel background and elevation-1 shadow. Variants then change some background/elevation roles.
- Interactive Surface adds hover elevation, active scale and focus-within shadow.

**Assessment**
- The primitive is semantically useful, but its base styling means a nested Surface can receive a border and shadow even when the consumer only needs a structural wrapper. This can amplify card-within-card framing.
- Do not globally flatten Surface: that could regress controls, dialogs and meaningful raised surfaces.

**Prototype implication**
- Use Surface only at meaningful semantic boundaries. Use layout containers for structure.
- Evaluate a consumer-level “flat / panel / raised / floating” treatment without changing the global API in PS-07.
- Any future shared primitive change must be supported by at least two equivalent consumers and a regression matrix.

### 3.5 Navigation and persistent action

**Confirmed**
- `ShellNavigation` selects Desktop, Mobile or Tablet renderer based on the platform.
- Desktop renderer uses a fixed 76px vertical rail, 9px labels and a floating Surface. It includes Library utility and feature action slots.
- Mobile renderer wraps the shared `LiquidDock` contract.
- `LiquidDock` includes active-slot deformation, a floating indicator, central action slot, optional expanding quick choices, notice badges and keyboard-aware hiding.
- `LiquidDock.css` contains gradient highlights, inset borders, layered shadows, a 280ms deformation animation and 360–380ms quick-choice entrance animations. The label size is 9px (8px at very narrow widths).
- Tablet currently has a distinct renderer but remains review-required.

**Assessment**
- Destination semantics and platform renderer separation are sound and must remain.
- Mobile Dock currently combines several visual ideas in one object: raised glass surface, animated active indicator, raised primary action, expanding choices and badge motion. This can feel ornamental or busy when combined with the rest of the Shell.
- Desktop rail labels are source-defined at 9px, a likely legibility weakness for a primary navigation system; verify in actual device/browser before final sizing.
- The PR's earlier proposal to refine navigation should not be interpreted as approval to change destinations, Journey registrations or feature shortcuts.

**Prototype implication**
- Keep the Desktop rail and Mobile Dock as distinct renderers with identical destination truth.
- Explore a quieter dock: fewer simultaneous layers, more legible labels, clearer active state, and primary action prominence only when it represents a real high-value action.
- Test keyboard-open suppression, safe-area, overlay suppression, short-height Desktop and feature-specific navigation.

### 3.6 Journey transitions and motion system

**Confirmed**
- `ActivePageHost` owns paired outgoing/incoming Page surfaces and directional transitions.
- Source CSS uses coordinated full-Page transforms: Forward incoming +100%→0 and outgoing 0→-100%; Back is the inverse. Current CSS values include a 370ms base transition and 400ms at desktop widths, with separate reduced-motion behavior.
- App authentication uses a different lifecycle for Login → Identity → Home and logout.
- Login submit currently paints a loading state before local validation, then delays handoff; identity uses a clip-path reveal and panel entrance.
- Motion is also used in LiquidDock and Home feature components.

**Assessment**
- There are separate motion owners; do not combine App auth transition and Journey Page transition into a single new manager.
- A consistent motion language should align easing, spatial continuity and feedback timing, not force all interactions to share one duration.
- Decorative infinite animations are a separate concern from task feedback and Page navigation; reduce them before tuning critical transitions.
- The current transition CSS has an intentional paired-surface contract. Rewriting it from visual preference without checking JRN-06 source/tests would be unsafe.

**Prototype implication**
- Use a small motion vocabulary: spatial Page navigation, contextual element continuity where source geometry supports it, direct-interaction feedback, and short state feedback.
- Avoid blur, shimmer, breathing or spring deformation unless comparative evidence shows a clear benefit and device profiling supports it.
- Preserve reduced-motion and power-conserve behavior.

### 3.7 Login / Identity

**Confirmed**
- Login is split into `LoginExperience`, `LoginHero`, `LoginForm` and `LoginDock`.
- `LoginExperience` also renders two ambient shapes and imports Login-specific and compact-landscape styles.
- The page uses a two-column hero/form layout with a large display headline and a bounded form panel; keyboard-open and compact landscape have dedicated styles.
- App then transitions through a separate Identity recognition scene before Home.

**Assessment**
- Login already has a deliberate identity composition. Its issue is not lack of visual material; the risk is over-layering (root canvas + ambient + hero + form panel + dock + identity reveal) and the amount of viewport space reserved for the hero.
- The login flow should feel distinctive but get to the employee-code task quickly, especially on phones.

**Prototype implication**
- Keep expressive brand identity in the composition, but simplify ambient layers and reduce unnecessary panel framing.
- Compare Desktop split layout against Mobile single-column layout; keyboard-open is a first-class state, not a fallback.
- Preserve local authentication, validation, employee matching and App-owned session handoff.

### 3.8 Stocktake Import

**Confirmed**
- Page shell is thin and delegates to `StocktakeImportModule`.
- The module is a stateful 891-line workflow owner and delegates visual rendering to `StocktakeImportPresentation`.
- The module owns parsing, session merge, history, validation, pagination, dirty-zone tracking, output readiness, edit/save/cancel, exit guard and PWA update blockers.
- The canonical parser, accepted workbook formats, quantity resolution, row identity, IndexedDB persistence and export behavior are protected.

**Assessment**
- Import must be treated as a high-density data-processing workspace, not a dashboard and not a card grid.
- The current desktop composition is a modal-like bounded workspace rather than a persistent full Page canvas. That may constrain wide-screen work area and make the editor feel like a dialog; test a full-workspace alternative rather than assuming the current shell is correct.
- The mobile full-screen presentation combines horizontal zone navigation, a vertically scrolling Page and a horizontally overflowing table. This is a likely interaction-density problem, but needs measured user/task evidence before redesign.
- The stateful owner/presentation split is a useful boundary. Do not move workflow logic into presentation while redesigning.
- Need inspect the full `StocktakeImportPresentation` and its styles in the next audit slice before any visual prototype can claim coverage of all states.

**Prototype implication**
- Prototype the high-risk editing surface with a representative 100-row page, invalid/excluded recovery, dirty edits, save/cancel and preview/export gating.
- Desktop may use multi-region workspace; Mobile should use focused staged views with explicit context and back path.
- Use fixture data only for presentation; never modify parser or persistence contracts.

### 3.9 Settings / Update Center

**Additional overlay evidence**
- `SettingsHub` calls `useBodyScrollLock(true)`, moves initial focus to its close button, and handles Escape according to the active subview (Typography Specimen → Update Center → Settings → close).
- Settings and Update Center share `scanner-settings-backdrop` / `scanner-settings-panel` from `settings-dialog.css`; Settings menu content remains in `settings-hub.css`. Scanner Preferences is the other consumer of the shared dialog shell.
- Update Center status is read from the existing update-center store and refreshed from the store-change and storage events. Activation dispatch remains separate from presentation.
- The current shared overlay architecture explicitly states that a reusable global focus-trap/overlay-stack manager is not implemented. The JRN-06B exit confirmation has its own local two-action focus trap; this does not imply Settings has one.

**Confirmed**
- `SettingsHub` is the presentation entry for Settings and Update Center.
- It reads the existing update-center store and dispatches existing download/activate actions.
- Update status, consent and activation blockers belong to the PWA runtime; the UI must not imply download equals activation.
- Settings currently reuses scanner-settings panel/backdrop classes for the dialog shell.

**Assessment**
- The shared dialog stylesheet is intentionally shared with Scanner Preferences and has a clear common-shell boundary; the `scanner-settings-*` naming is legacy vocabulary, not sufficient evidence to rename or split it.
- Settings does not implement a local focus trap in the inspected component. This is a known accessibility boundary already recorded by `UI_OVERLAY_ARCHITECTURE.md`, not a newly discovered regression. Evaluate focus containment and return against the accepted modal behavior before proposing a change.
- The Update Center is safety-critical and should be a focused task surface, not a decorative system dashboard.

**Prototype implication**
- Keep Update Center as a regression probe for modal hierarchy, focus, scroll lock, status truth and return-to-invoker.
- No PWA lifecycle or update action changes in PS-07.

## 4. Prioritized issue register

| ID | Area | Finding | Confidence | Priority | PS-07 response |
|---|---|---|---|---|---|
| P07-01 | Authenticated canvas | ExperienceBackground + AmbientBackground + PageGlassDock stack multiple decorative scene layers | High (source-confirmed) | P0 | Prototype one canvas owner; remove decorative duplicates in prototype only |
| P07-02 | Global/Home CSS | Eight global stylesheets plus four Home layers create cascade complexity and competing visual ownership | High (source-confirmed) | P0 | Map cascade and compare composition; no blanket stylesheet deletion |
| P07-03 | Surface | Base Surface adds border/background/elevation to every variant | High (source-confirmed) | P0 | Consumer-level flat/panel/raised/floating evaluation |
| P07-04 | Mobile Dock | Multiple simultaneous material and motion treatments | High (source-confirmed) | P1 | Explore reduced-layer dock and simpler active indicator |
| P07-05 | Desktop rail | 76px width and 8–9px labels may reduce discoverability/readability | Medium (source-confirmed dimensions; impact unverified) | P1 | Test at realistic desktop/narrow laptop and short-height viewports |
| P07-06 | Home | Multi-generation CSS cascade and broad state ownership | High (source-confirmed) | P0 | Recompose information hierarchy while preserving real state |
| P07-07 | Login | Root scene + Login ambient + hero/form/dock + identity reveal | High (source-confirmed) | P1 | Simplify layered framing and test keyboard-first |
| P07-08 | Motion | Decorative infinite motion coexists with task and navigation motion | High (source-confirmed) | P1 | Remove decorative motion from concept; evaluate task continuity separately |
| P07-09 | Stocktake Import | Modal-like Desktop workspace, full-screen Mobile sheet, horizontal zone rail and 690px table minimum width; later refinement overrides | High (source-confirmed) | P0 | Prototype full workspace vs current bounded panel; test Mobile staged flow and table handling |
| P07-10 | Settings/Update | Settings reuses scanner dialog classes; PWA state safety must remain external | Medium | P2 | Probe only; trace CSS and lifecycle before any change |

## 5. Protected contracts

- DS-01 Be Vietnam Pro and DS-02 semantic color palette; no parallel tokens or unapproved Dark activation.
- Existing spacing/geometry tokens remain the baseline.
- JourneyController, ActivePageHost, Page-instance guard, transaction, direction and abort/rollback lifecycle.
- App-owned authentication/session/Logout and Login→Identity→Home orchestration.
- Shared destination IDs and separate Desktop/Mobile/Tablet renderers.
- Stocktake and Stocktake Import remain separate workflows/stores.
- Stocktake Import parser, legacy workbook compatibility, quantity resolution, source fingerprint, row identity, dirty/save/cancel, IndexedDB, TXT/ZIP export.
- Mobile-only camera scanner, scanner lease/decoder/ROI lifecycle, shared manual lookup.
- Existing overlay, focus, Escape/backdrop, body-scroll-lock and return-to-invoker contracts.
- PWA Update Center store, download/activation consent, blockers and Service Worker safety.
- Tablet remains review-required.

## 6. PS-07 prototype plan

### 6.1 Prototype slices

1. **Canvas + Shell frame:** Login scene and authenticated scene; compare single-owner canvas and simplified frame.
2. **Home + Library:** first-screen hierarchy, notices present/empty, discovery, rail/dock, Library open/close and Home return context.
3. **Stocktake Import:** Desktop multi-region editor and Mobile focused sequence, with representative fixtures and dirty/invalid/excluded states.
4. **Login / Identity:** employee-code task, validation, keyboard-open, compact landscape and identity handoff.
5. **Regression probes:** Stocktake capture navigation/manual fallback and Settings/Update modal state/return behavior.

For Stocktake Import, explicitly compare the current modal-like workspace with a full authenticated Page workspace on Desktop. On Mobile, compare the current horizontally scrollable zone/table model with a focused staged view; preserve all fields and row actions, and do not remove horizontal table access unless an equally reliable alternative is proven.

### 6.2 Required visual variants

- **Variant A — Quiet Operational Canvas:** lowest visual layering; clear type hierarchy; restrained accent and flat work surfaces.
- **Variant B — Contextual Retail Workspace (recommended):** soft scene canvas, selective asymmetric composition, context-specific surfaces, expressive Login and restrained authenticated Shell.
- **Variant C — Editorial Retail Workspace:** stronger editorial hierarchy and larger typography, but denser data surfaces stay functional and compact.
- **Variant D — Command Surface:** higher information density and stronger task/navigation framing; test whether it improves frequent operational work without becoming a generic admin dashboard.

All variants use the same DS-01/DS-02 foundation and the same real data/state fixture. These are exploration variants, not three separate design systems.

### 6.3 Evaluation matrix

Run baseline and candidates with matched viewport, browser, theme, input method and fixture.

- Task completion and failure/recovery points.
- Median task time, interaction count and wrong turns.
- Item/quantity/status/error legibility.
- Content overflow, dock/rail obstruction, safe-area and keyboard overlap.
- Focus entry/return, keyboard order, Escape/backdrop and touch reachability.
- Fixture assertions for save/cancel/export; zero unintended mutation or row loss.
- Coherence rubric (1–5) for identity, type/color semantics, geometry/density, surface depth and feature hierarchy.
- Interaction latency, frame pacing/jank, long tasks, blur/compositing cost and reduced-motion path.
- Keyboard-only, visible focus, accessible names/roles, contrast and screen-reader critical-state feedback.

Safety/accessibility blockers are hard stops and cannot be averaged away.

## 7. PS-07 execution gates

| Gate | Work | Exit evidence | Status |
|---|---|---|---|
| P07-A | Source-level audit | Exact baseline, file owners, source-confirmed findings, protected contracts | COMPLETE |
| P07-B | Rendered baseline capture | Production RetailOS screenshots and runtime/computed-style evidence at matched CI viewports | COMPLETE — CI #2573 artifact `retailos-ui-runtime-evidence` |
| P07-C | Feature presentation audit | Home/Library, Import, Login/Identity, Settings/Update, Journey and overlay owners traced at static source level | COMPLETE (static) |
| P07-D | Interactive prototype | Four isolated variants using common fixtures; automated Chromium interaction coverage | COMPLETE — authored; 5/5 CI tests passed |
| P07-E | Comparative evaluation | Matched variant screenshots, layout/computed-style evidence, task, accessibility and performance evaluation | IN PROGRESS — prototype screenshot evidence added to next CI; device/user evaluation remains |
| P07-F | Owner review | Owner selection of final direction and exact PS-08 slices | PENDING OWNER REVIEW |

**Tooling constraint:** the current chat has GitHub source access but does not expose the Product Design Work-mode browser/Sites workflow. Therefore this pass can complete source-grounded audit and prototype specification, but cannot truthfully claim rendered browser capture, interactive prototype verification or physical-device acceptance. Do not substitute an unverified HTML mock or image for those gates.

## 8. Recommendation

Start PS-07 with the highest-leverage, lowest-business-risk visual question: **remove duplicated authenticated scene decoration in an isolated prototype and compare one quiet canvas against the current stack**. Then validate the shared Surface usage and Home hierarchy. Do not start by changing global tokens, Journey timing, navigation destination semantics or Stocktake Import workflow code.

After P07-B and P07-C evidence is available, implement the interactive prototype as a separate, non-production artifact. Only after P07-E should a PS-08 proposal identify exact production source slices. This document does not authorize production source migration.


## 9. Follow-up source tracing completed after initial audit

The next source slice confirmed:
- `HomeModuleLibrarySection` filters the real module registry and groups only existing module IDs; it must retain registry truth and search behavior.
- `ModuleLibraryEngine` wraps each group in `MotionCard` and a `Surface` button, then renders group icon/count/title/description/module list/open action. This is a valid candidate to test flatter group composition, but do not remove the click/focus target or group metadata.
- `LoginForm` uses a semantic `Surface` for the form and another `Surface` for the employee-match preview. This nested surface usage should be tested for unnecessary panel-within-panel framing. Employee-code local authentication, matched employee/department preview and existing status feedback are protected.
- Stocktake Import presentation has a clear typed model/action boundary. The visual prototype can replace its presentation only; parser/session/store/export/guard remain coordinator-owned.
- Existing CSS-01 and UI-04 evidence already records retained selector groups and import presentation ownership. Do not reinterpret historical CSS audit findings as permission for broad selector deletion.

**PS-07C status:** Home/Library, Login and Stocktake Import presentation owners have been traced at component/CSS level. Settings/Update remains a regression probe; its modal/focus/scroll-lock and update safety owners still require exact style/overlay tracing before final evaluation.


## 9. PS-07D — isolated interactive prototype authored

**Artifact:** `docs/prototypes/ps-07/index.html`  
**Guide:** `docs/prototypes/ps-07/README.md`

The prototype is a dependency-free, self-contained HTML artifact outside the production application source tree. It is not imported into RetailOS and does not change PWA behavior.

### Included variants
- A — Quiet Operational Canvas
- B — Contextual Retail Workspace (selected working direction)
- C — Editorial Retail Workspace
- D — Command Surface

All variants use the same page fixtures so composition can be compared without changing content or task scope. The variants are exploration treatments, not separate design systems and do not introduce a replacement semantic-token system.

### Included interactive coverage
- Desktop persistent rail and Mobile bottom dock; Home, Library and Import navigation.
- Home operational notice, primary workspace and module discovery.
- Module Library search/filtering.
- Stocktake Import zone navigation, editable quantity fixture, dirty-state indicator and save feedback.
- Login employee-code empty validation and simulated identity handoff.
- Settings / Update Center overlay and explicit non-activating update probe.
- Responsive layout, viewport constraint toggle and browser reduced-motion handling.

### Fixture safety
The prototype does not authenticate real employees, access real files, parse workbooks, persist to IndexedDB, export business data, open a camera, or download/activate a PWA update. All counts, products, quantities and update states are labeled as fixtures or simulated actions.

### Automated verification added
- `scripts/test-ps-07-prototype.mjs`: source-level contract checks for the prototype boundary, variants, interactions and reduced motion.
- `playwright.ps07.config.ts` and `tests/ps-07/prototype.spec.ts`: isolated Chromium tests for navigation/search, Import edit/save, Login validation/handoff, Settings/Update Center and Mobile/reduced-motion behavior.
- `.github/workflows/ci.yml`: pull-request workflow scoped to the isolated prototype and its tests.

**Verification status:** CI #2573 passed on exact PR HEAD `a4f1855e2d625628d6114d7c070ec8dc5927eb38`: source contract 17/17 and isolated Chromium interaction tests 5/5. CI also captured production RetailOS screenshots and runtime/computed-style JSON. This establishes automated browser behavior and a rendered baseline, not physical-device QA, user task completion, cross-browser compatibility or a performance profile.

## 10. PS-07 completion gates and decision

| Gate | Result | Evidence / remaining condition |
|---|---|---|
| P07-A Source audit | COMPLETE | Static source owners, issue register and protected contracts documented |
| P07-B Rendered baseline | COMPLETE | CI #2573 artifact includes Desktop/Mobile production screenshots and runtime/computed-style JSON at 1440×900, 1280×800, 1024×768, 768×1024, 390×844, 360×740 and short-landscape contexts |
| P07-C Feature-owner audit | COMPLETE (static) | Home/Library, Import, Login, Settings/Update and Journey/overlay contracts traced |
| P07-D Isolated prototype | VERIFIED IN CI | Four variants and interaction probes implemented outside production; 5/5 Chromium tests passed in CI #2573 |
| P07-E Comparative evaluation | IN PROGRESS | CI #2573 supplies production baseline; next CI adds matched prototype screenshots and computed-style/layout evidence. Physical-device, representative-user task and performance evidence remain outstanding |
| P07-F Owner review | PENDING | Requires comparative report and explicit acceptance of exact PS-08 slices |

**PS-07 cannot be truthfully closed as fully accepted yet.** Source audit, static feature tracing, production rendered baseline and automated prototype interaction verification are evidenced. Comparative prototype inspection, representative-user task evaluation, physical iOS/Android QA, performance profiling and owner acceptance remain open evidence gates.

### Exact next action
Run the new existing RetailOS CI workflow. If it passes, use its test output as functional prototype evidence, then obtain matched screenshots on Desktop and iPhone/Android, inspect real computed styles and run the task/accessibility/performance matrix. Only then write P07-E/F and propose bounded PS-08 slices. Keep PS-08 unauthorized until the owner separately approves those exact slices.


## 11. Post-CI evidence reconciliation — 2026-12-03

### P07-B production baseline evidence
- Source: RetailOS CI run #2573, run ID `47038660890`, exact head `a4f1855e2d625628d6114d7c070ec8dc5927eb38`.
- Artifact: `retailos-ui-runtime-evidence`, artifact ID `15687716100`.
- Captured production contexts include Home at 1440×900, 1280×800, 1024×768, 768×1024, 390×844, 360×740 and short landscape; additional captures include Library, Import, Login, Stocktake, Settings, Scanner Preferences and Update Center.
- Artifact contains PNG screenshots and JSON runtime/computed-style evidence. This is a Chromium CI render, not a physical-device capture.
- Initial visual inspection confirms the current Home composition combines a persistent narrow Desktop rail, stacked Mobile content, multiple decorative canvas layers and nested panel treatments. These are observations to compare, not a final aesthetic verdict.

### P07-D automated browser evidence
- CI #2573: production runtime/responsive suite 27/27; PS-07 source contract 17/17; isolated Chromium interaction suite 5/5.
- Automated interaction coverage includes Home/Library search, Import fixture editing/save feedback, Login validation/handoff, Settings/Update non-activation, Mobile navigation, variant switching and reduced motion.
- Automated interaction success does not prove task usability, real authentication/import behavior, accessibility conformance or production readiness.

### P07-E current status
- Follow-up Playwright evidence captures all four variants at matched 1440×900 and 390×844 viewports, plus Contextual Library/Import/Login states and computed layout/style snapshots.
- Compare those captures against the production baseline using identical viewport dimensions. Record overflow, hierarchy, legibility, surface depth, navigation obstruction and layout shifts.
- Physical iPhone/Android, representative-user task observation, keyboard/screen-reader checks and performance profiling remain outstanding.

### Acceptance boundary
- P07-A/B/C/D have source or CI evidence as described above.
- P07-E remains open until the comparative record is completed and gaps are explicitly classified.
- P07-F requires the owner's explicit selection and approval of exact PS-08 slices.
- PS-08 production migration remains unauthorized; PR #275 must remain Draft until P07-E evidence and owner review are complete.


## 12. P07-E — Comparative evaluation record (2026-12-03)

**Evaluation status:** CI-backed comparative evidence and engineering review completed for the prototype scope. Field acceptance remains explicitly open for physical devices, representative users, assistive technology and real runtime performance. This is a completed evaluation dossier, not a claim that every validation environment was available.

### 12.1 Evidence set and provenance

| Evidence | Exact source | What it establishes | What it does not establish |
|---|---|---|---|
| Production rendered baseline | CI #2573, run `47038660890`, artifact `15687716100` | Chromium screenshots and runtime/computed-style JSON across Desktop, Tablet, Mobile and short-landscape viewports; Home plus key feature/overlay screens | Physical device rendering or user acceptance |
| Matched prototype captures | CI #2586, run `47045439056`, artifact `15689958108`, HEAD `6d3ad51329faf0403910fa04881974bfa2b3575f` | Four Home variants at 1440×900 and 390×844; Contextual Library, Import Desktop/Mobile and Login Desktop/Mobile-focus captures; computed layout/style JSON | Native iOS/Android keyboard, safe-area, touch and rendering behavior |
| Production regression suite | CI #2586, same exact HEAD | Responsive/runtime Playwright suite 27/27 passed | Full real-world task usability |
| Prototype contract suite | CI #2586, same exact HEAD | Source boundary and behavior contracts 17/17 passed | Accessibility conformance |
| Prototype interaction suite | CI #2586, same exact HEAD | Isolated Chromium suite 6/6 passed, including Home/Library, 100-row Import fixture, Login, Settings/Update, responsive/reduced-motion and evidence capture | Real parser/store/auth/export behavior |
| Bundle comparison | CI #2586, same exact HEAD | Entrypoint raw/gzip unchanged; aggregate raw unchanged; gzip +1 byte versus PR base | Runtime frame pacing, interaction latency, memory or low-end device performance |

### 12.2 Comparative direction assessment

The four variants hold content and task scope constant while changing composition. The evidence supports this design decision:

| Variant | Strength | Trade-off / risk | Evaluation |
|---|---|---|---|
| Quiet | Lowest visual noise; useful restraint for dense operational work | Can under-signal hierarchy, identity and primary actions if applied globally | Retain as a feature-workspace treatment, not the whole-app direction |
| Contextual | Balances operational hierarchy, brand warmth and differentiated page composition | Requires disciplined surface ownership so contextual variation does not become another layer/cascade | **Recommended primary direction** |
| Editorial | Strong identity and first-screen emphasis | Large hero consumes vertical space and can push frequent work below the fold | Do not use as the default operational Home |
| Command | Supports dense, frequent desktop work and stronger task framing | Risks becoming visually compressed and generic if used across all pages | Borrow density selectively for frequent Desktop operations |

**Decision:** Continue with Contextual as the primary presentation direction. Use Quiet's restrained surface treatment in data-heavy workspaces and borrow Command's density only where frequent Desktop task throughput benefits. Do not combine all four into a hybrid theme or create four separate design systems. Editorial remains a selective composition reference, not the default Home.

This is a comparative design recommendation based on the controlled prototype set and captured browser evidence. It is not a statistically measured user preference result.

### 12.3 Cross-surface evaluation

| Surface | Evaluation finding | Direction / constraint |
|---|---|---|
| Authenticated canvas | Source audit identifies stacked scene decoration as a strong source of visual busyness; prototype comparison supports simplifying the authenticated frame | One clear canvas owner; remove duplicate ambient/decorative layers before adding new effects |
| Home | Contextual composition gives the strongest balance between orientation, operational notice and module discovery | First-screen priority: identity/context → genuine notices when present → primary module discovery; no fabricated KPI/activity feed |
| Library | Keep discovery distinct from Home content; preserve registry truth and search/filter behavior | Avoid wrapping every group in another elevated panel; retain clear group metadata and full interaction target |
| Import Desktop | Must behave as a data workspace, not a dashboard or nested modal stack | Favor a spacious task surface with explicit zones, review state and action hierarchy; preserve all data columns/actions |
| Import Mobile | High-density table and zone navigation are the highest-risk responsive area | Use staged/focused presentation only if no row, field or action is lost; maintain explicit return/context and horizontal table access until an equivalent is proven |
| Login / Identity | Login may be expressive, but employee-code task must remain dominant | Reduce ambient layers; keyboard-open is a first-class state; preserve validation and identity handoff ownership |
| Settings / Update | Safety-sensitive overlay and update lifecycle are regression probes, not a design playground | Preserve status truth, consent, activation blockers, scroll lock and return-to-invoker; do not imply download means activation |
| Navigation | Desktop rail and Mobile dock remain separate renderers with shared destination truth | Improve legibility and reduce ornament; do not alter destination semantics, Journey registrations or feature shortcuts in PS-07 |

### 12.4 Responsive and layout review

Verified in CI:
- Matched Home captures exist at 1440×900 and 390×844 for all four variants.
- Contextual Import captures exist at 1440×900 and 390×844 with a 100-row fixture.
- The Mobile dock occupies a reserved layout row; Playwright verifies its geometry rather than allowing it to cover the primary scroll region.
- Computed-style/layout JSON records viewport dimensions, document overflow dimensions and key element bounds/styles.
- Current PR HEAD has 27/27 production browser checks and 6/6 isolated prototype browser checks passing.

Not verified:
- Actual iPhone home-indicator safe-area behavior and iOS software keyboard resize/pan.
- Android browser/keyboard variation and real touch target comfort.
- Tablet interaction quality beyond Chromium viewport rendering.
- Browser zoom, text scaling and landscape keyboard scenarios on physical hardware.

### 12.5 Accessibility review

**Positive evidence**
- Prototype includes semantic labels/roles used by Playwright, visible `:focus-visible` styling and a reduced-motion path.
- Reduced-motion behavior is automatically exercised in Chromium.
- Settings/Update and Login controls are addressable by accessible names in the current interaction suite.

**Open blockers**
- No keyboard-only end-to-end traversal audit has been recorded for every state.
- No verified focus containment/return audit for Settings/Update and all overlay exit paths.
- No screen-reader test (VoiceOver, TalkBack or desktop screen reader) has been run.
- No automated axe/WCAG scan or manual contrast calculation has been recorded.
- No WCAG 2.2 AA conformance claim is made.

Accessibility remains a hard acceptance gate for any PS-08 production slice; passing semantic Playwright selectors is not equivalent to assistive-technology validation.

### 12.6 Performance and bundle review

CI #2586 produced a bundle comparison against the PR base:
- Entrypoint raw: 478,549 bytes → 478,549 bytes (0 delta).
- Entrypoint gzip: 115,099 bytes → 115,099 bytes (0 delta).
- Aggregate raw: 2,405,424 bytes → 2,405,424 bytes (0 delta).
- Aggregate gzip: 1,047,646 bytes → 1,047,647 bytes (+1 byte; effectively unchanged).

This is a useful regression guard: the isolated prototype did not enter the production bundle and the production build footprint remained effectively unchanged.

It is **not** a runtime performance profile. No frame-time distribution, dropped-frame rate, long-task trace, memory profile, blur/compositing benchmark or low-end physical-device measurement is available. Avoid claims that the prototype is “smooth”, “60fps” or performant on low-end devices until measured.

### 12.7 Import workflow coverage gap

The current 100-row prototype validates zone navigation, row visibility, excluded/review status visibility, quantity edit, dirty count and save feedback. It does not yet validate all acceptance-critical transitions:
- Cancel/discard edits and rollback to the last saved fixture.
- Recover an excluded row and preserve its identity/data.
- Prevent preview/export while unresolved review or dirty state remains.
- Confirm output readiness only after all required zones are valid.
- Verify row/field preservation across Desktop and Mobile representations.

These are explicit prototype-scope gaps. Do not treat the existing save test as full Import workflow acceptance.

### 12.8 P07-E exit matrix

| Evaluation dimension | Status | Exit condition |
|---|---|---|
| Matched visual variants and baseline | **COMPLETE — CI evidence** | Four variants and matched Home/feature captures recorded |
| Responsive geometry / dock obstruction | **COMPLETE — Chromium scope** | Layout evidence and dock-row assertion pass |
| Automated regression and prototype interactions | **COMPLETE — CI** | Production 27/27, prototype contracts 17/17, prototype browser 6/6 |
| Bundle regression | **COMPLETE — static bundle scope** | Entrypoint unchanged; aggregate gzip +1 byte |
| Comparative design recommendation | **COMPLETE — engineering review** | Contextual primary; Quiet/Command selective; Editorial not default |
| Import cancel/rollback/recovery/export gating | **OPEN** | Add and pass explicit fixture transitions |
| Keyboard/focus/contrast/screen reader | **OPEN** | Manual keyboard and assistive-technology review; document findings |
| Physical iPhone and Android | **OPEN** | Test safe-area, keyboard, touch and landscape on real devices |
| Runtime performance on representative/low-end devices | **OPEN** | Record browser performance trace and device measurements |
| Representative-user task observation | **OPEN** | Observe real staff completing agreed Home/Library/Import tasks; record completion, time, errors and wrong turns |

### 12.9 P07-E conclusion

P07-E is **complete as a comparative engineering evaluation of the available CI evidence**, with its evidence boundaries and unresolved acceptance gates explicitly documented. It is **not complete as field validation**. The remaining items are not silently waived and must be closed before any production migration that depends on them.

Recommended next sequence:
1. Owner inspects the prototype and this evaluation record, then confirms or rejects the Contextual direction.
2. If the direction is accepted, finish the bounded Import recovery/export-gating tests and the accessibility review.
3. Perform physical iPhone/Android and representative-user checks when those environments/participants are available.
4. Convert only the accepted, evidence-backed slices into a PS-08 proposal. PS-08 remains unauthorized until separately approved.

No production source, tokens, shared components, Journey behavior, Import business logic, PWA lifecycle or deployment behavior is changed by this evaluation. PR #275 remains Draft/Open pending owner review and the outstanding field-validation gates.


## 13. Owner-confirmed art direction — Contextual RetailOS (2026-12-03)

**Owner decision:** Approved Contextual as the primary presentation direction, with Quiet restraint for data-heavy workspaces and selective Command density for frequent Desktop operations. This approval includes a restrained RetailOS-specific visual art direction; it does not authorize PS-08 production migration.

### 13.1 Visual language
- **Composition:** Contextual page composition; each surface should have a clear task and hierarchy. Do not make every screen a dashboard or apply the same card grid everywhere.
- **Brand/art:** Add a subtle cinematic supermarket character through a small number of authentic, carefully art-directed store/merchandising photographs. Imagery should feel like a real supermarket environment, not generic SaaS stock art. Use it where it provides context or identity (e.g. one Home feature/seasonal context surface), never as wallpaper behind operational data or tables.
- **Palette:** Consume DS-02 semantic roles as the source of truth. Light surfaces remain warm/neutral and legible; dark surfaces use the approved inverse surface/content pairings. RetailOS red remains an intentional brand/action accent, not a blanket fill. Do not introduce a parallel orange/yellow palette from inspiration imagery; warm colors may appear in photography or approved domain accents, not as new semantic tokens without DS review.
- **Typography:** Use DS-01 Be Vietnam Pro roles and existing self-hosted font assets. Preserve role hierarchy, tabular numerals for metrics/quantities/prices, and technical identifier treatment. Do not add a new font family merely to imitate the reference.
- **Iconography:** Replace arbitrary emoji/unrelated Unicode glyphs with a coherent, purposeful icon family. Icons must communicate action, state or navigation; use consistent optical weight, size, alignment and active/disabled states. Do not make every icon decorative or animate icons without interaction meaning.
- **Components:** Keep a clear component grammar for surfaces, cards, controls, navigation, data tables, status indicators and overlays. Prefer a small number of well-defined surface levels and clear borders/spacing over stacked shadows, glass panels or nested cards.
- **Motion and feedback:** Target soft, confident, native-feeling motion: short distance, eased entry/exit, continuity between states, and immediate interaction feedback. Use motion to explain hierarchy/state transitions, not as decoration. Respect `prefers-reduced-motion`; avoid heavy blur, continuous animation, parallax, large spring overshoot or effects that degrade low/mid-range devices.
- **Performance:** Prioritize responsive input, stable layout and frame pacing over ornamental fidelity. Prefer transform/opacity and bounded compositing; avoid animating layout-heavy properties and large translucent/blurred layers.
- **Responsive:** Desktop and Mobile may use distinct compositions while retaining shared semantics. Preserve touch targets, safe-area spacing, readable data and non-obstructive navigation.

### 13.2 Image-use guardrails
Generated or curated imagery is a supporting asset, not a replacement for product information. Use a small number of optimized, appropriately cropped images; provide meaningful alt text; lazy-load non-critical images; avoid large hero media on every page; and ensure text/actions remain legible without the image. Do not place generated imagery in Import tables, scanner/camera surfaces, status notices or data-critical workflows.

### 13.3 Component and motion acceptance
- Icon set has one consistent visual grammar and semantic mapping; no emoji placeholders in accepted UI.
- Buttons, fields, cards, tabs, navigation, status and overlays have consistent interaction states: rest, hover (where applicable), focus-visible, pressed, disabled, loading and error/success feedback.
- Motion timings/easing are centralized by purpose rather than scattered per component; navigation transitions preserve direction and continuity.
- Reduced-motion mode removes non-essential movement without hiding state feedback.
- No broad glassmorphism or persistent blur surfaces; any translucent surface must have a concrete readability/ownership reason and measured compositing cost.
- Dark and Light pairings use DS-02 tokens; no independent per-component palette.
- Visual QA includes real content density and representative device constraints, not only polished empty states.

### 13.4 Approval boundary
This owner decision closes the **art-direction choice** for PS-07F. It does not close outstanding P07-E field-validation gates, approve all details of a final design system, or authorize production changes. Prototype refinement and evidence gathering may continue inside PR #275. PS-08 still requires a separate scope and approval.


## 13. Owner authorization — source implementation on PR #275 (2026-12-03)

The owner has explicitly changed the delivery method: **do not require a separately deployed prototype for review. Implement the approved Contextual RetailOS presentation directly in the running application's source on PR #275, then evaluate the real application through the PR build and owner review.** This authorization supersedes the earlier PS-08-not-authorized statement for the bounded source implementation on this PR.

### Approved art direction
- Contextual RetailOS is the primary presentation direction.
- Add a restrained cinematic retail character through purposeful imagery and composition, not a full-screen decorative layer.
- Use DS-02 semantic palette and DS-01 Be Vietnam Pro typography; do not create a parallel palette or font system.
- Refine icons, controls, navigation and shared components as coherent interaction surfaces.
- Motion should feel soft, continuous and responsive, with Apple's interaction quality as a benchmark—not a visual clone or a mandate for Liquid Glass.
- Keep the feature/task as the visual priority; effects must remain lightweight on mid/low-range devices.

### First source slice committed

Commit `8b556a3da49238e9440eeacd2be50d5a7b1fca92`:
- `src/platform/shell/AuthenticatedAppShell.tsx`: removed the redundant animated AmbientBackground orbs and decorative full-viewport PageGlassDock; tagged the authenticated scene as the Contextual presentation owner.
- `src/styles/native-experience.css`: added authenticated-only canvas treatment using DS-02 semantic roles; reduced ambient decoration, disabled the large orbit animation and removed the decorative halo on authenticated surfaces. Login background remains unaffected.
- `src/shared/navigation/LiquidDock.css`: simplified the active indicator and primary action material, increased navigation label size to 10px, and softened indicator deformation.

Commit `5b97f7314c2d2968ca00777291b2b81ca66ff767` adds runtime evidence assertions that authenticated Home uses the Contextual scene and does not mount the two redundant decorative layers.

Commit `e30526f63b5d4ed6301724dda6b8242b293474bf` aligns the prototype documentation/contract test with the new source-first review model. The isolated prototype remains a reference, not the review deliverable.

### Scope and safety
- Implementation is on `design/ps-07-source-audit` / PR #275 only.
- No changes are intended to employee/session semantics, Journey transitions, feature business logic, IndexedDB, scanner/camera lifecycle, Import/Export contracts, PWA update/release behavior or production deployment.
- The current source slice is a foundation, not completion of the whole presentation system. Home composition, feature workspaces, Login, Settings/overlays, iconography, imagery and cross-platform interaction refinement remain to be implemented in bounded slices.
- The owner explicitly authorizes the source work on this PR. This does not authorize merge, Pages/Production deployment or departmental account promotion.

### Verification boundary
CI run `47105317299` on commit `168bcccb` failed only at the legacy prototype README contract because the README wording was updated; the production browser evidence step completed successfully. The contract and README were corrected in `e30526f`. CI run `47106421683` on `5b97f73` was in progress when this record was written. The exact latest HEAD must be rechecked before claiming final validation.

### Next implementation order
1. Authenticated canvas and Shell navigation visual foundation.
2. Home composition: operational context, real notices and module discovery; no fabricated data.
3. Module Library and feature entry surfaces.
4. Import and Stocktake workspaces, preserving data density and every existing action.
5. Login, Settings and Update Center.
6. Icon/component consistency, image assets and final motion/accessibility/performance refinement.

Each slice must build and pass its relevant regression checks before proceeding. Physical-device, representative-user and assistive-technology validation remain separate acceptance gates.


## 14. Contextual Home source slice (2026-12-03)

Commit `7ea603986fbdcbef3b16b7028e0dc2930e2f2ad2` extends the source-first work:
- `src/styles/home-redesign.css`: reduces the authenticated Home canvas to the DS-02 canvas role, removes its additional fixed white ambient pseudo-layer, simplifies Home topbar and spotlight elevation, reduces brand-scene ornament, and refines Library card hover/feedback.
- Mobile Home uses a single-column spotlight with reduced padding and bounded notice-panel height; no business data or notice rules changed.
- Reduced-motion users receive no card lift and near-instant presentation transitions.

Together with §13, the source implementation now covers the authenticated scene, Home composition and Mobile Dock visual foundation. This remains an incremental visual layer over existing components; the source audit's multiple legacy Home stylesheets still exist and are not being deleted in bulk.

**Not yet included:** cinematic photographic asset integration, detailed Library/feature workspaces, Import/Stocktake, Login, Settings/Update and full icon/component audit. The generated supermarket image is a visual direction reference only at this point; it has not been committed as a repository asset.

Current verification must be taken from CI on the exact latest branch HEAD; do not use an earlier green run as evidence for these later CSS changes.


## 15. Follow-up implementation — Login art and reduced motion (2026-12-03)

The source implementation continued after the first exact-head CI failure:

- src/styles/home-redesign.css: reduced-motion override now uses 0.01ms rather than 1ms, with animation duration and iteration capped. This is aligned with the existing 0.02ms acceptance threshold for Home logout and other shared controls.
- src/assets/retailos-login-art.svg: added an original RetailOS art visual using the approved red/neutral visual language and a restrained supermarket/produce motif.
- src/styles/login-experience.css: art visual is scoped to the Login identity column; Mobile opacity is reduced; reduced-motion disables animation and transitions for the art layer.

The change is source implementation, not a screenshot-only prototype. The Login form, authentication validation, employee lookup and session handoff are unchanged.

Verification boundary: the latest observed CI run (47107229628) predates these follow-up commits and failed the earlier 1ms reduced-motion assertion. No exact-head green CI result is currently available. The generated photographic supermarket PNG/WebP is not yet committed; no photo URL is referenced by the application. A binary-capable repository upload remains required before photographic assets can be called integrated.


## 16. Login-first source implementation and acceptance gate — 2026-12-03

### 16.1 Owner sequencing decision

The owner has set a strict page-by-page delivery order. Login is the active page and must reach an accepted state before Home work begins. Home then becomes the next page; Module Library and feature pages follow sequentially. Do not redesign multiple pages in parallel. Passing CI establishes technical regression evidence, not visual sign-off.

### 16.2 Exact-head verification

PR #275 / `design/ps-07-source-audit`, observed HEAD `3c4f3bf41aa1d4020da0a47cd7887b0b96f0f48f`.

CI #2609 / run `47112377083` passed all 14 steps on that HEAD, including:
- locked dependency installation and local-equivalent preflight;
- TypeScript and production build;
- PR-base bundle baseline build and comparison;
- responsive and runtime evidence against the Pages build;
- PS-07 source contracts;
- isolated interactive browser checks;
- evidence artifact uploads.

This verifies the current Login cleanup against the automated suite. It does not establish physical-device, assistive-technology or owner visual acceptance.

### 16.3 Login simplification delivered in source

- `src/styles/login-experience.css` was rewritten as a flatter composition: one canvas, one main form surface and one in-flow utility/help region. Redundant gradient/ambient/glass layers and excess elevation were removed.
- `LoginExperience.tsx`: removed two ambient background layers.
- `LoginHero.tsx`: removed the decorative scroll arrow and unused motion-icon wiring.
- `LoginForm.tsx`: removed decorative focus-ripple and energy elements; focus feedback now reflects the actual focused field.
- `LoginDock.tsx`: replaced floating/inverse dock treatment with an in-flow panel and normal help surface.
- Retained `login-compact-landscape.css` and the existing authentication, employee lookup and session handoff behavior.
- Updated responsive browser assertions and the design-foundation contract to match the new non-glass, standard-surface treatment.
- `src/assets/retailos-login-art.svg` remains the bespoke vector identity art. No generated supermarket photograph is claimed as a committed repository asset.

### 16.4 Remaining Login work (open)

The source cleanup and automated verification are complete for this slice, but Login itself is not yet marked visually complete. Review and refine only this page:
- visual hierarchy, hero/form proportion, alignment, spacing and responsive composition;
- employee-code/password field geometry and all interaction/validation/loading/identity states;
- keyboard-open, compact landscape and scroll behavior;
- Desktop, Tablet and Mobile presentation, including iOS safe area and Android viewport differences;
- DS-02 semantic Light/Dark pairings and DS-01 Be Vietnam Pro hierarchy;
- icon family, component state grammar, focus visibility, contrast and touch targets;
- restrained RetailOS art placement/cropping and fallback when the artwork is unavailable;
- purposeful motion, reduced-motion behavior and performance on modest devices.

Do not add decorative layers or photographic art before layout and spacing are resolved. Keep authentication validation, employee lookup, identity/session handoff and navigation contracts unchanged.

### 16.5 Visual-art and page grammar standard

- Contextual is the primary presentation grammar. Quiet is a restraint mode for data-heavy workspaces; Command is selectively used for frequent Desktop actions. They are not universal templates.
- Page structure follows the real task, information priority and state. Login is identity entry; Home is operational orientation and module discovery; Library is navigation/discovery; data workspaces prioritize data and task actions.
- Cleanup precedes polish: remove redundant layers, surfaces, decorative motion, broken/stale asset references, duplicated styles and excess spacing before adding art.
- DS-02 semantic tokens are the color source of truth; DS-01 Be Vietnam Pro roles/self-hosted font assets are the typography source of truth. RetailOS red is a controlled brand/action accent. No parallel palette/font without evidence and approval.
- RetailOS art direction is restrained cinematic retail context, using purposeful real retail/merchandising cues rather than generic SaaS stock art. Keep image count low, optimize and lazy-load non-critical assets, provide useful alt text and ensure the UI remains complete without imagery. Never use decorative imagery behind forms, operational data, scanner/camera surfaces or status-critical content.
- Use a consistent semantic icon family; no emoji/Unicode placeholders. Define component states for rest, hover, focus-visible, pressed, disabled, loading, error and success.
- Motion should explain transitions and feedback, not decorate. Prefer transform/opacity, short easing and bounded compositing; avoid persistent blur/glass, parallax, large spring overshoot and layout-heavy animation. Honor reduced motion.
- Distinct Desktop/Tablet/Mobile compositions are allowed where task ergonomics require them, while preserving shared semantics and business behavior.

### 16.6 Login exit criteria and next-page gate

Login closes only when all of the following are true:
1. Redundant content/layers and spacing problems are resolved before visual additions.
2. All meaningful Login states are reviewed and regression-tested.
3. Responsive layout is verified across relevant viewport classes; physical iOS/Android checks are either completed or explicitly retained as open limitations.
4. Auth, employee lookup, session handoff and Journey contracts remain unchanged and pass regression checks.
5. DS-02/DS-01 alignment, icon/component states, accessibility basics and reduced-motion behavior are reviewed.
6. Exact-head CI passes after the final Login source change.
7. The owner reviews and accepts the rendered Login page.

Only after this gate may Home begin. No Home, Library or feature-page redesign is included in this Login phase.


## 17. Login rendered-baseline review — 2026-12-03

The Login screenshots from CI #2609 artifact `retailos-ui-runtime-evidence` were reviewed at Desktop 1440×900, Tablet 900×1024, Mobile 390×844, compact Mobile 360×740 and short landscape 844×390. These are Chromium captures of the current source commit, not physical-device evidence.

### What is working
- Desktop split composition gives the brand/identity message and employee sign-in form distinct ownership.
- Tablet portrait changes to a centered single-column layout; Mobile keeps the form and utility/help row in normal document flow.
- Short landscape retains a two-column task layout and the utility row does not cover the form.
- Current responsive tests report no horizontal overflow, and assert the help row is not fixed over content.
- The Login form remains a single employee-code entry flow, consistent with the current local-auth implementation; do not introduce an unimplemented password step.

### Remaining visual review points
- The current SVG motif is very low-contrast geometric retail artwork. It reads as a faint background illustration, not as the approved cinematic retail art direction. Treat it as a temporary brand accent; do not claim photographic/cinematic imagery is integrated.
- The disabled primary action is visually washed out in the idle screenshot. Review its disabled-state contrast and affordance against DS-02; it must remain clearly disabled without making its label difficult to read. Do not change global button semantics to solve a Login-only issue.
- Review the Desktop hero/form visual balance and Tablet vertical rhythm against actual content; avoid adding panels or extra decoration to fill whitespace.
- The mobile edition chip and background art share the top brand region. Check their spacing and stacking at narrow widths and text scaling so they remain clearly separated.
- The current screenshot set captures the idle state. Error, loading, matched-employee, success/handoff, help disclosure and software-keyboard states still need explicit visual assertions/captures in the production Login suite.
- Existing Login responsive tests verify focus visibility and layout geometry, but passing those checks does not establish full keyboard-only traversal, screen-reader behavior, contrast conformance or real iOS/Android keyboard/safe-area behavior.

### Next bounded Login iteration
1. Refine only Login's brand/art placement and hero/form proportions; keep the layout cleanup-first and avoid adding decorative layers.
2. Correct the Login disabled primary action's legibility using existing DS-02 semantic roles; do not introduce a new palette or alter shared button behavior globally.
3. Add production-source browser coverage for error, loading, matched employee, success/handoff and help disclosure, including the mobile keyboard/short viewport path where feasible in Chromium.
4. Capture and review each state at Desktop and Mobile; include Tablet and compact landscape in the geometry checks.
5. Re-run exact-head CI and inspect the resulting artifact before asking the owner to accept Login.

No next page is authorized by this review. Home remains blocked until Login exit criteria in §16.6 are met and the owner accepts the rendered result.
