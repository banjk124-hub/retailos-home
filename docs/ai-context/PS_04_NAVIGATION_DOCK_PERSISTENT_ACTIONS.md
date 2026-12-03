# PS-04 — Navigation, Dock & Persistent Actions

**Status:** Source-grounded platform/navigation audit and proposed behavior/presentation contract; documentation-only. No final visual direction or runtime migration is approved by this record.
**Date:** 2026-12-03
**Repository:** `banjk124-hub/retailos-home`
**Verified source baseline:** `main` at `15310f876529ec1462b811e2acf5c89f4e5a5929` (PR #271 merge; PS-01–PS-03 integrated).
**Integrated foundations:** PS-01 Whole-App Presentation Audit; PS-02 Presentation Grammar & Geometry; PS-03 Surface, Depth & Effects.
**Related authority:** SH-01 Shell Presentation Ownership; PLATFORM_CAPABILITY_MATRIX; JRN-06 System Journey; JRN-06D Integration Regression; UI Overlay Architecture; UI-01B Shell & Navigation; JRN-03D-D2/D3 Mobile Shortcuts and Shell Module Library.
**Scope:** Navigation taxonomy, Shell destination contract, Desktop rail, Mobile dock, Tablet compatibility boundary, Home section navigation, Feature shortcuts, Module Library entry/presentation, quick actions, persistent/contextual action ownership, transition handoff, keyboard/accessibility and responsive/safe-area behavior.
**Change boundary:** Documentation/technical contract only. No application source, CSS, token values, component APIs, tests, dependencies, runtime behavior, business logic or deployment configuration changed.

## 1. Purpose and decision boundary

PS-04 clarifies how RetailOS navigation and actions are organized across Home and Feature Pages, and how the persistent Shell presents the same Journey context on Desktop and Mobile.

It is not a mandate to:
- Force Desktop and Mobile into identical navigation layouts.
- Turn every action into a dock destination.
- Add a universal center button or a global keyboard-shortcut layer.
- Convert Home's in-page sections into Journey Pages.
- Add a router or browser History API adapter.
- Move feature business actions into the Shell.
- Treat Tablet as an approved third product presentation.
- Replace the existing JourneyController, Page-instance navigation registrations, Module Library or overlay contracts.

**PS-04 is a behavior and presentation contract phase.** The concepts below establish clear ownership and testable rules while keeping room for distinct platform design directions. Substantial visual concepts remain open for owner review; source migration belongs to a later controlled implementation phase.

## 2. Source baseline and existing architecture

### 2.1 Persistent Shell and Journey ownership

The current architecture has a persistent authenticated Shell outside the active Page content:
- `AuthenticatedAppShell.tsx` composes `JourneyControllerProvider`, `ActivePageHost`, `ShellNavigationProvider` and `PersistentShellNavigation`.
- `JourneyController` owns typed Page destination commands, stack and transaction lifecycle.
- `ActivePageHost` owns Page preparation, source/target overlap, transition completion and abort/recovery.
- `ShellNavigationProvider` stores Page-instance navigation registrations and Page-owned full-screen overlay registrations.
- `PersistentShellNavigation` renders the committed Page's navigation registration and handles Shell transition handoff.

The Shell is not a second Page router. A navigation selection must continue through the Page's registered callback and the JourneyController when the intent changes Page destination.

### 2.2 Page-instance registration

Current registration consumers verified on `main`:
- Home registers owner `home` with four Home navigation items and a quick-lookup action.
- Stocktake registers `home` and `stocktake`; its active item is Stocktake and Home dispatches `popToHome`.
- Stocktake Import registers `home` and `stocktake-import`; its active item is Import and Home dispatches `popToHome`.

The registration is keyed by `JourneyPageIdentity.instanceId`. During a transition the Shell can render source/target registration layers; transition layers are inert and do not intercept Page content. On Mobile Feature → Feature, the global Feature shortcuts remain one stable Shell component while the Page changes beneath them.

This Page-instance model is a critical invariant. Do not replace it with one global mutable active-navigation config or read navigation state from an outgoing Page after commit.

### 2.3 Current platform renderer selection

`ShellNavigation` explicitly selects:
- `DesktopShellNavigation` for `desktop`.
- `MobileShellNavigation` for `mobile`.
- `TabletShellNavigation` for `tablet`.

The shared prop contract currently comes from `LiquidDockProps` (destination items, active ID, select callback, optional action, label, className and hidden). The name is historical: Desktop and Tablet renderers do not render LiquidDock itself.

### 2.4 Platform capability policy

The owner-confirmed product policy remains:
- Desktop and Mobile are the supported product contexts for shared Home/Feature workflows.
- Camera barcode scanning and Scanner Preferences are Mobile-only.
- Manual barcode lookup is shared.
- Tablet remains `review-required`; it must not be inferred from viewport width, touch capability or user-agent.

The Tablet renderer is explicitly documented in source as a temporary compatibility presentation. Its current CSS changes between a rail and a dock at 900px. That is a compatibility fallback, not an approved Tablet information architecture or a new product breakpoint decision.

## 3. Navigation and action taxonomy

Treat the following as distinct semantic roles. They may appear visually near each other, but their ownership and behavior must remain clear.

| Role | Meaning | Current examples | Canonical owner |
|---|---|---|---|
| Journey navigation | Changes the active Page or Page stack | Home → Stocktake, Feature → Home, Feature → Feature | JourneyController via Page/Shell registration |
| Persistent Shell navigation | Stable entry/return points available across a Page | Desktop rail, Home Mobile dock, Feature Mobile shortcuts | Authenticated Shell / platform renderer |
| Home section navigation | Scrolls within the Home Page; does not create a Page transaction | Home, Module section, Activity | Home + `useHomeNavigation` |
| Contextual navigation | Moves within a feature/library context without changing the global Page stack | Library group selection, category selection, Home section links | Owning feature/library presentation |
| Task shortcut | Executes a high-frequency task or opens a task surface | Mobile Feature “Trang chủ”, “Thư viện” | Shell shortcut component dispatching to Journey/Library |
| Quick action | Performs a direct task, not a destination selection | Home quick product lookup; Mobile camera scan choice | Page callback / feature capability |
| Status/notification action | Opens status or notice context | Home snapshot notifications, update notice count | Home/notification/update owners |
| Identity/session action | Changes authentication/session lifecycle | Logout | App/auth owner |
| Installation action | Requests browser/PWA installation | Install app | App/PWA owner |

A visual item in a navigation landmark must represent navigation. A direct operation should be exposed as an action control, even if a platform concept places it adjacent to the navigation surface.

## 4. Current presentation inventory

### 4.1 Home — Desktop rail

Current source behavior:
- Fixed vertical rail, 76px wide; authenticated Desktop content reserves 88px on the left.
- Home destinations: Trang chủ, Thư viện (the `modules` section), Hoạt động and Cài đặt.
- The Settings item carries the Update Center notice count.
- The `modules` item uses a Library icon/label in the Desktop renderer.
- Home's central quick lookup action is rendered as a direct action in the rail; Desktop does not receive the Mobile camera choices.
- The rail is Shell-owned presentation; Home owns active section state and callback semantics.

### 4.2 Home — Mobile dock

Current source behavior:
- Fixed bottom-centered `LiquidDock`, bounded by viewport width and safe-area insets.
- Four Home destinations share the same IDs and callbacks as the Desktop registration.
- Quick lookup occupies a computed action slot in the dock. If camera scanning is supported by both Mobile product policy and runtime detection, the action expands to manual search and camera scan choices. Otherwise manual lookup remains directly available.
- Settings receives the same update notice count.
- Dock interaction tracks active slot direction, supports ArrowLeft/ArrowRight/Home/End within dock items, and hides from accessibility/focus while an editable field is focused on a touch/mobile viewport.
- Dock action choices close on outside pointer or Escape.
- The CSS includes selected-indicator material/animation and reduced-motion/power-conserve simplification.

**Semantic review candidate:** the current quick action is nested inside the `nav` element because the whole LiquidDock is rendered as `Surface as="nav"`. This mixes destination navigation and a task action in one landmark. Treat it as a semantic/assistive-technology review candidate; do not change it without testing landmark and keyboard behavior.

### 4.3 Feature Pages — Desktop

Current Stocktake and Stocktake Import registrations expose:
- Trang chủ — dispatches `popToHome`.
- The active Feature Page destination — announces the current context.
- A Shell-owned Thư viện nghiệp vụ utility opens the compact Desktop group/tree flyout.
- No generic quick-lookup action is registered by these current Feature Page configs.

The Desktop Module Library flyout is non-modal, anchored to the Library trigger, closes on outside pointer/Escape and restores focus to the trigger. It uses the shared module registry and JourneyController to open a ready Feature destination.

### 4.4 Feature Pages — Mobile

Current Mobile Feature Pages use `FeatureMobileShortcuts` rather than the Home dock or Page registration renderer:
- Trang chủ dispatches `popToHome`.
- Thư viện opens the full-height Shell Module Library workspace.
- The same shortcut DOM remains mounted during Feature → Feature handoff.
- A full-screen Page-owned overlay can suppress persistent Shell navigation through the existing overlay registration contract.

The Mobile Feature shortcuts are task/navigation shortcuts, not a second global dock. Their current two-action composition is intentionally different from Home's four-destination dock.

### 4.5 Module Library presentation

Current library entry/presentation differs by context:
- Home has its own module section and Home-origin library presentation.
- Desktop Feature Pages use a compact group/tree flyout connected to the rail.
- Mobile Feature Pages use the full-height grouped workspace with group selection, module search, readiness state and Journey launch.

All presentations consume the same module registry/library definitions and dispatch through JourneyController. They must not create their own module-ID registry or infer availability from presentation state.

### 4.6 Tablet compatibility

The Tablet renderer currently duplicates a Desktop-like rail and a Mobile LiquidDock, selected by a 900px CSS threshold. This is retained as compatibility behavior while Tablet remains review-required. PS-04 does not design or approve a Tablet navigation model.

## 5. Source-grounded ownership map

| Concern | Current owner | PS-04 boundary |
|---|---|---|
| Auth/session, logout and PWA installation lifecycle | App / PWA services | Do not move into Shell navigation |
| Typed Page destination and stack transaction | JourneyController | Do not dispatch around it |
| Page transition and abort lifecycle | ActivePageHost | Shell must not create a competing Page transition |
| Persistent navigation composition and Page registrations | `shellNavigationContext.tsx` | Keep Page-instance registration and transition handoff |
| Platform renderer selection | `ShellNavigation.tsx` + platform roots | Platform-specific presentation remains explicit |
| Home section active state, scroll and persistence | `useHomeNavigation` | Not a router; preserve Home return context |
| Home navigation items and quick lookup action | HomeScreen registration config | Keep camera policy/runtime guard and camera lease flow |
| Feature Page navigation model | StocktakePage / StocktakeImportPage | Feature declares context; Shell renders it |
| Mobile Feature shortcuts | `FeatureMobileShortcuts` | Dispatch through Journey and existing Library |
| Desktop Feature Library flyout | `DesktopShellModuleLibrary` | Keep readiness/module registry/Journey ownership |
| Mobile Feature Library workspace | `ShellModuleLibrary` | Preserve grouped search and overlay lifecycle |
| Notice counts | Home update-notice hook / notice owner | Navigation displays a count; it does not own notice state |
| Full-screen scanner suppression | Page + Shell overlay registration | Preserve camera/overlay lifecycle and cleanup |
| Overlay dismissal/focus/scroll lock | Existing overlay/component owners | Do not add another overlay manager or body-lock service |

## 6. Findings and review candidates

Classify these as review candidates, not confirmed defects. They need runtime/computed-style and assistive-technology evidence before source changes.

### PS04-F01 — Navigation and action semantics are currently combined in the Mobile dock landmark

The LiquidDock root is a `nav`; the central quick lookup action and its expanded operation choices are descendants of that landmark. Destination selection and task execution are different semantics.

**Review:** determine whether to separate a labeled navigation group from an adjacent action group while preserving one coherent dock composition, action slot geometry and keyboard traversal. Validate screen-reader landmark output and focus order.

### PS04-F02 — Home destination identity and Home section state are partially conflated

The `modules` and `activity` IDs scroll to Home sections. Settings sets `activeNav='settings'` and opens the Settings overlay; the scroll observer's canonical section set is only Home/Modules/Activity. The same activeId prop is therefore used for both section orientation and a contextual Settings entry.

**Review:** define whether Settings is a persistent Shell action or a navigation destination, and define selected-state behavior while Settings is open/closing. Preserve the current scroll/return state and avoid adding Settings to the Home section registry.

### PS04-F03 — Home and Feature navigation use different composition contracts

Home uses four destinations plus a quick action. Feature Desktop uses Home + current Page plus Library utility. Feature Mobile uses two global shortcuts (Home/Library) and no generic current Page item or quick lookup. This may be correct task-oriented differentiation, but the semantics and parity expectations are not documented as one matrix.

**Review:** document the task model per context; do not force the same item count or center action on all Pages/platforms.

### PS04-F04 — Desktop and Mobile Library affordances are not structurally identical

Desktop Feature Library is a compact anchored flyout; Mobile Feature Library is a full-height workspace. Both share module definitions and Journey launch. This is an intentional platform-specific presentation seam, but focus, search, group selection and exit behavior should be compared against one interaction contract.

### PS04-F05 — Persistent content inset values differ by navigation surface

Home Mobile dock reserves `94px + safe-area`; Feature Mobile shortcuts reserve `82px + safe-area` through a `:has()` selector. Both surfaces have different heights and action affordances. The values may be appropriate, but no source-grounded content-overlap matrix was captured in this audit.

**Review:** validate last-row reachability, focused control visibility, keyboard-open viewport and short-height layouts; do not normalize the numbers without measurement.

### PS04-F06 — Tablet compatibility uses a viewport threshold that is not a Tablet product decision

Tablet product capability remains review-required, while the compatibility renderer switches rail/dock at 900px. This is a layout fallback, not permission to infer Tablet feature parity or settle a Tablet-specific navigation concept.

### PS04-F07 — Overlay ownership suppresses persistent navigation at provider scope

The provider tracks overlay owner Page-instance IDs, and `PersistentShellNavigation` currently suppresses rendering when the owner set is non-empty. This is consistent with full-screen scanner overlays but requires validation when source/target Pages overlap or an outgoing Page has an active overlay registration.

**Review:** verify owner lifecycle, unmount cleanup, abort and transition handoff. Do not replace the existing reference/owner tracking with a second overlay stack.

### PS04-F08 — Desktop rail has constrained vertical real estate

The Desktop rail uses fixed 76px width and 58px minimum destination rows, plus Library/action utility sections. At short viewport heights it becomes vertically scrollable. Validate long labels, notice badges, focus visibility and the final utility's reachability at short heights/zoom.

### PS04-F09 — Current dock keyboard support is local, not a global shortcut system

LiquidDock supports relative item focus navigation and the action choices support Escape/outside-pointer dismissal. No global keyboard shortcut registry is evidenced in the inspected source. Browser Back/Forward and global key bindings remain outside PS-04 unless separately approved.

## 7. Proposed navigation behavior contract

### 7.1 Destination identity

1. Stable destination IDs are semantic identifiers, not display labels or array positions.
2. Page-owned navigation registrations are keyed by Page instance identity.
3. The Shell renders the registration belonging to the committed Page; transition source/target registrations follow the Journey transition snapshot.
4. Disabled/unavailable destinations remain visibly and semantically unavailable; do not fake a successful navigation.
5. The active state reflects the current Page or current Home section, not merely the last button pressed.
6. Page changes must dispatch through JourneyController. In-page section changes remain local to the owning Page.
7. HomeReturnContext remains a bounded return context (section/search/scroll); it is not a second Page stack or business persistence store.

### 7.2 Navigation versus action

1. A destination changes location/context; an action performs an operation or opens a task surface.
2. A navigation landmark should contain navigation destinations. Task actions should have their own accessible name and semantics even when visually adjacent.
3. Quick lookup must remain directly reachable on supported platforms.
4. Camera scan remains Mobile-only and requires both product policy and runtime support; manual lookup remains shared.
5. A primary action is not automatically the center item. Its position must be justified by task frequency, reach, visual hierarchy and platform ergonomics.
6. Do not add action choices that are unavailable, duplicate, or silently degrade to a different task.

### 7.3 Back, Home and Page transitions

- Home shortcut from a Feature Page uses the existing `popToHome` command.
- One-level Page back/pop remains distinct from `popToHome`; do not collapse the two semantics.
- Feature → Feature launch uses Journey push and retains the Shell-owned shortcut handoff.
- Home section selection uses scroll/navigation behavior owned by Home and does not create a Journey transaction.
- The Shell remains fixed in its platform position during Page transitions; it must not join the Page horizontal pan.
- ALLOW/CONFIRM/BLOCK exit behavior remains governed by JRN-06; no dock shortcut may bypass the active Page Guard.
- Browser Back/Forward is not silently introduced by PS-04. JRN-06A records it as out of scope pending a separate owner decision.

### 7.4 Library behavior

- The module registry and readiness state remain the single source of truth.
- Desktop flyout and Mobile workspace may differ in layout, but must agree on module identity, availability, active Page, launch outcome and error feedback.
- Dismissal must restore focus to the invoking control when it still exists.
- Opening/closing the Library must not alter Page business state or bypass Journey.
- A launch that cannot proceed must preserve the current Page and show bounded feedback.

### 7.5 Persistent action lifecycle

Classify each action by scope before deciding its placement:
- Shell-persistent: available across multiple authenticated Pages and owned by Shell/system.
- Page-contextual: meaningful only in one Page and registered by that Page.
- Task-local: belongs inside a feature workflow and must not be promoted merely because it is frequently used.
- App-lifecycle: authentication, install/update and session controls remain App/PWA-owned.

Visibility, enabled state, notice count and action result must be derived from the actual owner. The Shell may render an action contract but must not duplicate its state or business operation.

## 8. Proposed platform concept directions — not final visual designs

### 8.1 Desktop

Explore the rail as a persistent workspace index:
- Stable primary destinations remain visually distinct from utilities and task actions.
- Home can expose section navigation; Feature Pages expose Page return/current context and a Library entry.
- The Library flyout should remain anchored to its trigger and should not compete with the active work surface.
- The rail may be compact or expanded as a concept, but any expansion must be evaluated against the existing 88px content reservation and wide/standard container geometry.
- At short heights, utility actions must remain reachable without covering Page content.
- Keyboard navigation and focus visibility are first-class; hover-only labels or interactions are insufficient.

### 8.2 Mobile

Explore the dock as a reachable, persistent task/navigation surface:
- Home dock and Feature shortcuts have different information architecture because Home and Feature Pages have different navigation needs.
- Keep safe-area, keyboard-open suppression and last-content reachability as hard constraints.
- Separate destination and operation semantics in the interaction/accessibility model even if the final visual composition remains one floating assembly.
- Evaluate thumb reach, width at 320–430px, label truncation and action-choice expansion.
- Avoid adding more destinations to the dock simply to mirror Desktop. High-frequency task actions may be contextual or in-page instead.
- Preserve camera lease handoff and full-screen scanner suppression.

### 8.3 Tablet

No new Tablet concept is selected. Maintain the temporary compatibility path and record any observed limitation. A Tablet-specific design requires an explicit owner decision and capability review before source changes.

## 9. Accessibility, interaction and responsive acceptance

### 9.1 Accessibility and keyboard
- One clearly named primary navigation landmark per visible platform presentation.
- Current destination/section announced accurately; avoid multiple simultaneous `aria-current` values in the same navigation set.
- Navigation buttons, task actions, badges and disabled states have unambiguous accessible names/state.
- Focus order follows the visual/semantic order; action choices are reachable only while expanded.
- Escape dismissal and focus restoration work for Library and dock action choices.
- Desktop rail remains usable with keyboard and browser zoom; hover is enhancement only.
- Touch targets follow PS-02 minimum target guidance; do not shrink controls to fit more destinations.
- Screen-reader landmark review must verify that task actions are not incorrectly announced as destinations.

### 9.2 Responsive and runtime matrix

| Context | Required checks |
|---|---|
| Mobile 320–374px | No horizontal overflow; labels and action choices remain reachable; safe-area and dock inset correct |
| Mobile 375–430px | Thumb reach, stable dock width, no overlap with final content or bottom controls |
| Mobile 431–699px | Dock remains bounded; no abrupt expansion or stranded spacing |
| Mobile short landscape | Navigation does not cover task controls; Library can scroll and dismiss |
| Mobile keyboard open | Dock is removed from focus/accessibility while editable control is focused; no focus trap in hidden dock |
| Desktop 1024–1439px | Rail/content reservation, flyout anchoring, standard content geometry |
| Desktop 1440px+ | Rail remains proportionate; wide workspaces retain usable content width |
| Desktop short height / zoom | Rail scroll/focus, utility reachability, Library panel viewport bounds |
| Tablet | Compatibility-only smoke test; no product acceptance implied |
| Journey transition | Shell handoff, inertness, no click interception, no duplicate active nav |
| Full-screen overlay | Navigation suppression and owner cleanup across close, abort and unmount |

### 9.3 Required browser scenarios
1. Home section selection and scroll-derived active section stay synchronized.
2. Settings opens as a Home-owned context; selected state and close behavior do not corrupt Home section/scroll return state.
3. Desktop Home rail and Mobile Home dock expose the same stable Home destination IDs and notice state.
4. Manual lookup works on Desktop and Mobile; camera choice appears only when Mobile policy and runtime both permit it.
5. Stocktake/Import Desktop rail returns Home through `popToHome` and opens the Desktop Library.
6. Stocktake/Import Mobile shortcuts return Home through `popToHome` and open the Mobile Library.
7. Feature → Feature preserves the Mobile shortcut component and does not produce duplicate nav landmarks.
8. Library group selection, search, module readiness, launch, failure feedback, Escape/outside dismissal and focus restoration remain correct.
9. Scanner overlay hides Shell navigation and releases suppression on close, abort and Page unmount.
10. Rapid repeated navigation inputs do not create duplicate Journey transactions or bypass Exit Guards.
11. Reduced Motion/power-conserve preserves state feedback without nonessential spatial/decorative movement.
12. No unintended browser History API behavior or global keyboard shortcut interception is introduced.

## 10. Implementation review candidates and decision gates

The following are candidate bounded slices after concept review; they are not authorized source changes in this phase:

| Slice | Candidate work | Required evidence before implementation |
|---|---|---|
| PS04-A | Clarify navigation/action landmark semantics | Accessibility tree, keyboard order and dock interaction regression |
| PS04-B | Formalize Home section vs Settings selected-state contract | Home state/scroll/Settings open-close tests |
| PS04-C | Unify Desktop/Mobile Library interaction outcomes without unifying layout | Existing Module Library tests and platform comparison |
| PS04-D | Validate persistent content insets and safe-area/keyboard behavior | Computed styles + viewport/short-height/keyboard browser matrix |
| PS04-E | Validate overlay owner registration during Page transition/abort | Journey transaction tests + scanner overlay lifecycle regression |
| PS04-F | Explore rail/dock visual alternatives | Owner-reviewed concepts grounded in PS-02/03; no visual lock-in |
| PS04-G | Keyboard/assistive technology and low-end runtime evaluation | Screen-reader/keyboard evidence, reduced-motion and frame/compositing profile |

No candidate slice should be implemented by broad CSS override or by introducing another navigation state owner. Prefer a small source change at the existing owner boundary with explicit consumer inventory and regression coverage.

## 11. Protected boundaries

- Preserve Page-instance navigation registration and JourneyController as the sole Page navigation authority.
- Preserve Home's scroll/search/section state and HomeReturnContext.
- Preserve stable module IDs, module registry, readiness and platform capability metadata.
- Preserve Desktop/Mobile separate presentation ownership.
- Preserve Mobile-only camera scanning and shared manual lookup policy.
- Preserve scanner camera lease, close/abort and full-screen overlay lifecycle.
- Preserve Stocktake and Stocktake Import business state, guards, persistence and operation lifecycle.
- Preserve overlay focus/body-scroll-lock ownership; do not add another overlay manager or lock service.
- Preserve JRN-06 transition direction/timing and Shell fixed-position handoff.
- Do not introduce browser History API/router, global hotkey manager, new navigation state store, new breakpoint system or Tablet capability assumptions.
- Do not convert Home section navigation into Feature Pages or make the Shell own Home business/content state.

## 12. PS-04 outcome and next phase

**Outcome:** source-grounded navigation taxonomy, current ownership inventory, platform-specific behavior contracts, review candidates, acceptance matrix and concept directions for Desktop rail, Mobile dock/Feature shortcuts, Module Library and contextual/persistent actions.

**Not delivered:** final visual design, selected center-action direction, new Tablet navigation model, source/CSS/token/component changes, automated tests, browser/device QA or deployment.

**Next proposed phase: PS-05 — Typography & Icon Composition.** Apply existing DS-01 typography roles and shared icon foundations to navigation labels, destination/action/status/module semantics, icon size/stroke/container behavior and Vietnamese label wrapping. PS-05 must not replace the current font or indiscriminately replace direct Lucide usage. Page-specific concept/prototype exploration remains open and may proceed when it is useful, without pre-empting the PS-07 evaluation/owner-approval gate for broad migration.
