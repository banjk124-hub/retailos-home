# RetailOS Experience System Specification

> **Reconciliation note (2026-12-13):** Navigation, Page lifecycle and Page transition statements were rechecked against `main` after PR #354. The current source includes `JourneyController`, `ActivePageHost` paired Page surfaces and CSS-driven Page choreography. This document separates that current implementation from the broader ED target contract. It does not claim that all element-level choreography, feature-local engines or physical-device motion acceptance are implemented.

**Status:** Experience architecture contract; Journey/Shell/Page transition foundations are implemented, while broader ED choreography and feature-local engine design remain design-time responsibilities for each feature.  
**Current source baseline:** main merge commit `1e1ae08935d06b0a6ea0142b075d2848ff7e0dfa` (2026-12-13).  
**Journey closeout:** JRN-01–JRN-03D core ownership/lifecycle scope merged; see `JRN_03D_A_HOME_OWNERSHIP_AUDIT.md`.  
**Scope:** application journeys, destination/page ownership, component boundaries, icon semantics, motion, feedback, lifecycle and future feature onboarding.

This is the experience-system umbrella. It does not replace business-domain contracts, platform capability policy, PWA release policy or feature-specific workflows.

## 1. Executive direction

RetailOS should have one coherent experience system, not one giant screen and not separate applications for every feature.

- One application identity, authentication/session lifecycle and shared domain/data contracts: **Single App, not multiple apps or embedded mini-apps**.
- Multiple independently owned Pages define distinct user workspaces; navigation changes the active workspace, not the application.
- The authenticated App Shell persists across Page changes. Desktop keeps a compact, persistent left Navigation Dock; Mobile uses an adaptive navigation pattern suited to limited space.
- The active Page occupies the workspace region. The Dock/navigation chrome is not owned or remounted by individual Pages.
- Home remains a first-class Page and entry point, not a container that owns other feature Pages.
- Operational workflows with independent state, persistence, substantial work surfaces or resource lifecycles are dedicated Feature Pages.
- Global quick actions remain reachable from the shell on every Page; their transient surfaces are not Home-owned merely because Home originally hosted them.
- Desktop and Mobile may compose different shells/presentations while sharing destination identity, domain operations and results. Tablet remains review-required under the platform matrix.
- Shared components are promoted only after real consumers prove equivalent semantics. Feature-owned composition remains valid.
- Motion, icons and feedback communicate state and intent; they are not decoration applied indiscriminately.
- No new backend, database, routing dependency or speculative module is implied by this workstream.

## 2. Source baseline and audit findings

### 2.1 Current implemented journey (main baseline above)

    App
    ├── no session -> LoginExperience
    └── AuthenticatedAppShell (persistent)
        ├── JourneyController
        ├── Shell navigation + Shell-owned Module Library/Feature shortcuts
        └── ActivePageHost (active Page only)
            ├── Home Page
            ├── Stocktake Page (lazy)
            └── Stocktake Import Page (lazy)

Current ownership:
- App owns authentication, employee session and authenticated handoff.
- AuthenticatedAppShell owns persistent Shell composition and renders Shell navigation outside ActivePageHost; during a Page transaction the Shell retains source/target navigation registrations and cross-fades them in place.
- JourneyController owns typed destination stack, push/pop/replace and active Exit Guard coordination.
- ActivePageHost resolves the lazy Page registry and mounts the active Page; inactive Pages unmount.
- Home owns Home workspace state and typed Module Library launch; it does not mount Stocktake or Stocktake Import.
- StocktakePage and StocktakeImportPage mount the existing feature coordinators and register owner-scoped Shell navigation.
- Shell-owned Feature shortcuts and Module Library launch through JourneyController; registry readiness remains authoritative.
- Module Library presentation is platform-specific: Desktop uses a compact group/tree flyout connected to the Dock; Mobile uses the full-height grouped workspace. Both consume the same module registry/library definitions.
- Home return context is ephemeral section/search/scroll state only. Business state remains feature-owned and recovers through each feature's persistence.
- Global Quick Actions extraction and broader shared-data contracts remain future work, not part of this implemented Journey slice.

### 2.2 Current shared foundations

- Platform-specific Home presentation roots and Desktop/Mobile/Tablet navigation renderers exist.
- A shared motion provider exposes reduced-motion preference; motion tokens/presets and wrappers exist.
- Icon sizes/stroke presets, generic Icon/MotionIcon and semantic department/Home module/library/navigation registries exist.
- Shared PWA update-safety blockers, camera lease/session and body-scroll-lock services already protect important lifecycle boundaries.
- Stocktake and Stocktake Import have separate feature coordinators and presentation components. Their business operations must remain feature-owned.

### 2.3 Remaining architecture gaps

1. Global Quick Actions are not yet extracted into a Shell-level host across all Pages.
2. Shared System Data repositories/change signals and data reconciliation contracts remain proposed; no backend/realtime/global-store decision has been made.
3. A broader Experience System contract for tokens, icon/motion semantics and cross-feature feedback remains proposed and requires scoped owner approval.
4. Overlay visual consistency is a separate UX follow-up, not a prerequisite for the completed Journey ownership/lifecycle workstream.
5. Physical-device acceptance remains separate from browser/CI evidence.

These are architecture findings, not evidence that the current two ready workflows are unusable. The owner-confirmed product scope is that Stocktake and Stocktake Import are the two operationally ready modules; other registry items may remain placeholders and must not be treated as committed feature roadmaps.

## 3. Target application architecture

### 3.1 Ownership layers

    Application Root (App)
    ├── Authentication + Employee Session
    ├── Application Lifecycle (PWA, connectivity, install state)
    └── Persistent Authenticated App Shell
        ├── Journey Controller
        │   ├── current destination identity
        │   ├── navigation history / return target
        │   ├── transition intent and direction
        │   └── safe handoff coordination
        ├── Desktop Navigation Dock / Mobile Adaptive Navigation
        ├── Active Page Host (mounts current destination only)
        │   ├── Home Page
        │   ├── Stocktake Page (lazy)
        │   └── Stocktake Import Page (lazy)
        ├── Global QuickActionHost (available from every Page)
        └── Global Feedback Host

### 3.1.1 Persistent App Shell and adaptive navigation

The authenticated App Shell is persistent infrastructure around the active Page, not a Page itself.

**Desktop**
- Keep a compact Navigation Dock fixed at the left edge throughout the authenticated experience.
- The Dock remains mounted while Home and Feature Pages change in the workspace to its right.
- It provides Home, available/ready Feature Page destinations and global quick-action entry points. Do not expose placeholder registry entries as working destinations.
- Dock width, grouping, tooltip, active state and expand/collapse behavior belong to Desktop Shell presentation, not individual Pages.

**Mobile**
- Do not squeeze the desktop Dock into the narrow viewport.
- Provide an adaptive navigation pattern that keeps Home, primary work destinations and high-value quick actions reachable with minimal steps. A compact bottom navigation plus a full navigation/quick-action sheet is a candidate pattern; exact slots and behavior must be validated against real viewport and workflow use before lock-in.
- Navigation must remain discoverable from every Page. Returning Home or switching to another ready Page must not require closing the current workflow manually unless its exit guard requires it.
- Respect safe areas, keyboard/viewport changes, touch targets and content space. Tablet behavior remains governed by the platform capability matrix.

**Shared behavior**
- Desktop Dock and Mobile Navigation are separate presentations over the same destination and action definitions; do not maintain parallel module registries or permission rules.
- App Shell owns navigation chrome, global quick-action entry points and app-level feedback surfaces. The active Page owns its workspace and feature-specific UI.
- Global quick actions (for example Quick Search, Scanner, Calendar, Notifications and Settings) may be invoked from any Page. Their host/lifecycle is shell-level; they are not authenticated Page destinations and must not be mounted under Home solely for historical reasons.
- Quick-action surfaces preserve the invoking Page context when closed. Scanner camera leases and other resources must be released on close or owner lifecycle exit.
- Authentication/Login/Identity screens do not show the authenticated Navigation Shell.

### 3.1.2 Shared Experience and local presentation ownership

RetailOS has one Experience System, not one mandatory layout.

- Global foundations define typography roles, color semantics, spacing/radius/elevation tokens, icon semantics, interaction states, accessibility and motion primitives.
- Shared components define stable reusable behavior and APIs. A Page may compose them differently, add local variants or own specialized components when its workflow requires it.
- Page-level layout, density, content hierarchy, local component composition and contextual motion may differ by workflow.
- A local Page refinement must not silently change other Pages. Shared token/component changes require consumer impact review and regression coverage.
- Do not promote a component to shared only because two screens look similar; prove equivalent semantics and lifecycle first.
- ED defines motion intent, triggers, timelines and element choreography. Shared vocabulary/accessibility constraints may be reused, but each Page/Feature may own a dedicated engine or combine technologies when required. No single engine is mandatory.

### 3.1.3 Shared System Data Flow

One App must provide a coherent data system without collapsing all state into one global store.

- **System data:** shared canonical entities and app context such as employee/permissions, store identity, product identifiers/catalog references, shared inventory facts, configuration, source versions and sync status.
- **Domain data:** workflow-owned records, rules, drafts, history and persistence remain owned by their respective business domains (for example Stocktake and Stocktake Import).
- **UI state:** selection, open panels, filters, temporary edits and presentation state remain local to the Page/component unless an explicit cross-Page contract requires otherwise.
- Pages access shared system data through platform-neutral repositories/domain services/data contracts, not by importing another Page's stores or reaching into its component state.
- Shared data changes are exposed through explicit version/change signals and consistency rules. Each Page decides how and when to reconcile its own domain state; shared updates must not overwrite dirty user work.
- Keep existing local/offline persistence and ETL/snapshot contracts. This architecture does not select a backend, database, global state library or continuous synchronization strategy.

### 3.2 Shared versus separate

| Concern | Shared or separate? | Contract |
|---|---|---|
| App identity, auth/session, employee context | Shared | One source of truth in App/auth services |
| Destination IDs and navigation semantics | Shared | Stable typed IDs; no duplicate route registry |
| Journey controller | Shared policy/state | Platform shells consume the same navigation contract |
| Authenticated App Shell | Shared lifecycle, adaptive presentation | Persists across Page changes; owns navigation chrome and global quick-action host |
| Desktop Navigation Dock / Mobile Navigation | Separate presentation, shared definitions | Dock stays fixed on Desktop; Mobile uses adaptive navigation; both resolve the same destinations/actions |
| Active Page workspace | Page-owned | Only active Page content changes during Page navigation |
| Desktop/Mobile shell composition | Separate presentation | Different layouts; no duplicated business logic |
| Home content and Home-specific actions | Home-owned | Home sections and truly Home-local overlays stay here; global quick actions are shell-level |
| Stocktake workflow | Separate Feature Page | Owns workflow state, persistence orchestration and resource lifecycle |
| Stocktake Import workflow | Separate Feature Page | Owns import/edit/history/export state and lifecycle |
| Shared system data access and canonical contracts | Shared | Repositories/domain services/change signals; no cross-Page store imports |
| Domain operations, persistence contracts, data models | Shared where genuinely common | Platform-neutral; feature/domain-owned |
| UI state | Page/component-owned | No globalizing transient presentation state without a cross-Page contract |
| Feature presentation | Separate by feature | Platform variants only when justified |
| Generic primitives | Shared only after proven reuse | Follow component governance |
| Feature-specific icon maps | Feature/domain-owned | Departments shared; Home module IDs remain Home-owned |
| Motion/accessibility vocabulary and cross-platform safety | Shared guidance where useful | Does not mandate one implementation engine or one visual language |
| Page/Feature choreography and motion engine | Feature/experience-owned by default | May use CSS, WAAPI, Motion, GSAP, SVG, Canvas, WebGL or a bounded combination |
| Shared motion engine/controller | Optional promoted capability | Only after equivalent lifecycle, semantics and consumers are demonstrated |
| Toast/announcements primitives | Shared infrastructure | Feature owns message content and timing |
| Backend/database integrations | Out of scope | Preserve current offline/local workflows |

### 3.3 Navigation mechanism

Do not introduce a router dependency by default. First define and test a small typed destination contract and a single Journey Controller. It may begin as state-driven navigation because the current scope is small. Browser Back/Forward, deep-link requirements, refresh restoration and PWA launch behavior must be tested before choosing URL/history integration or a routing library.

Never create a second route registry that duplicates the stable module/workflow IDs. A destination may reference a workflow ID, but registry metadata must not silently redefine product readiness or platform capability.

### 3.4 Page lifecycle rules

- Only the active Feature Page is mounted by default.
- Lazy-load feature code on entry; show a meaningful loading surface with destination title and accessible busy state.
- On exit, release camera streams/leases, workers, event listeners, subscriptions, timers and object URLs owned by the page.
- Persist business data through the existing feature store; do not rely on React component memory for durable work.
- If a workflow has unsaved/critical work, navigation must offer a safe decision or be blocked with a clear reason. Never silently discard.
- Restore Home scroll/search/section context when returning.
- Restore a feature's last view only if its own persistence contract explicitly supports it.
- Do not keep a hidden heavy feature mounted just to animate it.
- Transition completion must not be the sole trigger for saving data or releasing critical resources; cleanup must remain deterministic on unmount/error/logout.

### 3.5 Canonical Journey Contract (JRN-01)

The authenticated navigation model is defined in `src/platform/journey/journey.types.ts`. Stable workflow identity is owned by `src/shared/domain/retailModule.ts`; Home's `moduleRegistry.ts` re-exports the type and IDs for compatibility. It is the typed destination identity contract consumed by the implemented JourneyController and ActivePageHost; navigation is state-driven and is not a URL router.

**Ownership boundary**
- `App.tsx` remains the only owner of authentication, employee session, Login → Identity → authenticated handoff, logout and app-level PWA lifecycle.
- The authenticated Journey Controller owns only Home/Feature Page destination history, direction and return context.
- Platform shells render the same destination semantics using platform-specific composition.
- Home section navigation remains local to Home. `home`, `modules`, `activity` are Home sections/anchors, not app pages.
- Settings, Scanner, Quick Search, Calendar, Notifications and Notice detail remain global quick actions/transient surfaces, not Page destinations. Their entry points and hosting belong to the persistent App Shell, not Home.

**Persistent shell and workspace boundary**
- The authenticated App Shell persists across all authenticated destination changes. Page navigation must not remount the shell or discard its navigation state.
- Desktop has a compact persistent left Navigation Dock. It remains visible on Home and every Feature Page; only the workspace content to its right changes.
- Mobile uses an adaptive navigation presentation rather than a compressed desktop Dock. The exact mobile control arrangement remains a design/QA decision, but Home, ready Pages and global quick actions must remain quickly reachable from every Page.
- Both platform presentations resolve the same destination IDs, readiness/permission rules and global action definitions. They must not maintain separate module registries.
- The shell owns global navigation chrome and global quick-action hosting. Home owns Home sections and Home-local content, not global actions merely because they were historically rendered from Home.
- Quick actions are transient surfaces, not Page destinations. Closing one returns to the invoking Page and context. Resource-owning actions (especially Scanner) must release resources on close.
- Only the active Page workspace is mounted by default; the persistent shell is not a hidden Page and must not be torn down during transitions.

**Experience and presentation boundary**
- One global Experience System governs typography roles, semantic colors, design tokens, icon meaning, accessibility, motion vocabulary and shared component contracts.
- Each Page owns its layout, density, hierarchy, composition and workflow-specific components. Different Pages may express the same design language differently.
- A Page may introduce local components/variants and evolve them independently. Promote to shared only after real consumers demonstrate the same behavior and lifecycle.
- Changes to global tokens or shared component APIs require impact review across all consumers; Page-local styling changes must remain scoped.
- Common motion rules govern intent, accessibility and performance; local choreography can differ when it better communicates that Page's workflow.

**Shared system data boundary**
- System data is accessed through shared, platform-neutral data contracts/repositories/domain services and explicit change/version signals.
- Feature/domain data and persistence remain owned by each workflow. UI state remains local to its Page/component.
- Pages must not access another Page's internal store or component state. Cross-Page data exchange goes through shared contracts/services or explicit domain events.
- Shared system updates must not overwrite dirty domain work. Each consumer reconciles changes according to its domain rules.
- This is a logical architecture contract only; it does not select a backend, database, global store, realtime transport or replace current offline/ETL/snapshot behavior.

**Destination identity**
- `{ kind: 'home' }` identifies Home.
- `{ kind: 'feature', moduleId: RetailModuleId }` identifies a workflow by the existing business workflow ID.
- `{ kind: 'seasonal', seasonalId: 'tet' | 'mid-autumn' }` identifies an independent seasonal workspace; it is not a RetailModule and is not registered in Module Library.
- Destination keys are derived as `home`, `feature:<moduleId>` or `seasonal:<seasonalId>`. Do not derive identity from title, icon, snapshot/cache ID or display label.
- `RetailModuleId` lives in the neutral shared domain contract, not under Home or Platform. Home re-exports the contract to preserve existing imports; platform/shared layers must not depend on Home implementation folders.
- A typed feature destination does not assert that a workflow is implemented or ready. The Feature Page resolver requires both an implemented page resolver and the existing module registry's `availability === 'ready'`; `workStatus`, snapshot availability and platform availability are separate dimensions.
- A Seasonal destination requires its own explicit Page resolver and may be mounted before its business workflow is specified. Its data schema, UI/UX, lifecycle and business logic remain Seasonal-owned; do not infer or fabricate those contracts.

**Stack and navigation semantics**
- `push`: enter a different authenticated destination; forward transition.
- `pop`: return to the previous destination; backward transition.
- `replace`: replace the current authenticated destination without implying a forward/back animation. Use for controlled normalization/recovery, not ordinary navigation.
- Navigating to the current destination is a no-op; do not duplicate the same destination on the stack.
- Normal feature entry is Home → Feature Page. Feature → Feature is allowed only as an explicit future workflow and must pass the current feature's exit guard.
- Home is the fallback destination if a history entry is missing, invalid or cannot be restored.
- Authentication transitions are not pushed into the authenticated page stack. Logout clears the authenticated stack and all Home overlay state.

**Home return snapshot**
- Capture `activeSection` (`home | modules | activity`), `searchQuery`, non-negative `scrollY` and optional semantic `returnFocusKey` when leaving Home.
- Restore that context on Feature → Home; focus restoration is best-effort when the originating control still exists.
- Do not persist transient overlays, an active camera session or ephemeral component state as part of the Home snapshot.
- The snapshot is navigation context, not durable business data. Stocktake session/history and Import session/history/edit data remain owned by their existing feature stores.
- If a reload removes in-memory navigation history, use the existing persisted Home UI state and return to Home; do not attempt to reconstruct a Feature Page from an unvalidated stale stack.

**Safe-exit contract**
- A Page instance may register an Exit Guard that returns one of three distinct outcomes: `allow`, `confirm`, or `block`.
- `allow`: continue the accepted navigation request immediately; do not publish a preliminary loading state or show a confirmation surface.
- `confirm`: the Page supplies the user-facing title/message/action labels; the System suspends the original navigation transaction and opens the shared exit-confirmation dialog. Confirm resumes that same transaction after the dialog closes; Stay cancels it and preserves the source Page.
- `block` carries a resolution of `wait | stay`. `wait` means a critical async operation must finish before the guard is re-evaluated; `stay` means navigation is not permitted in the current state.
- Workflow-specific business confirmations remain feature-owned and are not replaced by the Page-exit dialog.
- PWA update blockers remain a separate but coordinated safety channel. A navigation guard must not silently unregister or bypass a feature's PWA update blocker.
- Camera lease release, worker/listener cleanup and feature persistence are lifecycle responsibilities of the feature/page; animation completion is not a cleanup guarantee.

**Browser and platform Back policy**
- JRN-01 uses an in-memory authenticated destination stack as the navigation contract. It does not add a router, URL routes, `history.pushState` or browser-history synchronization.
- The in-app Back control calls the Journey Controller's `pop` behavior. Platform-specific back-button integration and browser Back/Forward mapping require a separately tested adapter in a later phase.
- Deep links and direct Feature Page launch are not enabled by this contract. If introduced later, they must define session validation, unsupported/placeholder fallback and restore semantics before implementation.

**Transition intent**
- `push → forward`, `pop → back`, `replace → none`. The controller supplies semantic direction only; motion tokens, timing, easing and reduced-motion behavior remain in the shared motion system.
- The controller must not delay the navigation state change or business operation for animation. The page host owns enter/exit presentation after navigation has been accepted.

## 4. Journey catalog

### 4.1 Application-level journeys

| Journey | Entry | Main transition intent | Exit / next step | Required behavior |
|---|---|---|---|---|
| Cold boot, no session | App start | Login reveal | Login ready | No false authenticated flash |
| Session restore | App start with valid session | Home settle; Identity may be skipped | Home ready | Restore without replaying fake login |
| Login success | Valid login accepted | Login to Identity | Recognition | Persist once; prevent duplicate submit |
| Identity recognition | Authenticated identity | Short reveal/hold | Identity to Home | Correct employee/department; bounded hold; reduced-motion bypass |
| Home arrival | Identity completes | Home settle | Home interactive | Boot healthy only when primary surface is ready |
| Home to Feature Page | Select ready module from Home or persistent navigation | Workspace forward | Feature ready | Keep shell/Dock mounted; save Home context when applicable; lazy-load; loading/error states |
| Feature Page to another ready Page | Select destination from persistent navigation | Workspace forward | Target Page ready | Keep shell mounted; run current Page exit guard; preserve shared system context |
| Feature to Home | Dock/Home navigation or Page Back | Workspace reverse | Home restored | Keep shell mounted; restore return target and scroll/search context |
| Feature to Feature | Explicit navigation | Directional | New feature | Safe exit previous feature; no hidden resources |
| Logout | User invokes logout | Exit to Login | Session cleared | Release camera; clear session/cache per existing policy |
| Update handoff | Explicit approval at safe point | Controlled handoff | New build | Existing PWA consent/blocker/rollback remains authoritative |

### 4.2 Global quick-action journeys

| Action | Presentation | Availability and return behavior |
|---|---|---|
| Quick Search | Compact overlay or anchored search surface | Invokable from any Page; close returns to the invoking Page/context |
| Quick Scanner | Platform-appropriate camera surface | Invokable from any Page where supported; close releases camera and returns to invoking Page |
| Settings | Sheet/dialog or dedicated lightweight surface | Globally reachable; close returns to invoking Page and restores focus |
| Scanner Preferences | Nested Settings surface | Back returns to Settings, not the originating Page directly |
| Calendar | Lightweight dialog/sheet | Globally reachable; close returns to invoking Page and restores trigger focus |
| Notifications / Notice detail | Popover/list to detail overlay | Globally reachable; detail back returns to notification list when appropriate |
| Module Library | Home-owned catalog surface | Selecting a ready module navigates to Feature Page; placeholder gets honest unavailable/integration feedback |

### 4.3 Feature Page contract

Each operational page exposes:
- Stable workflow identity and page title.
- Predictable Back action and optional contextual breadcrumb on Desktop.
- Page-level status/feedback area.
- Feature-owned content region and action region.
- Loading, empty, error, offline/limited-data and success states as relevant.
- Safe-exit contract for dirty or active work.
- Explicit ownership of persistence and resource cleanup.
- Platform presentation adaptation without changing business semantics.

## 5. Component architecture

### 5.1 Shared foundation candidates

These are semantic responsibilities, not a mandate to create every component immediately.

| Component / pattern | Responsibility | Ownership rule |
|---|---|---|
| AppRoot / AuthBoundary | Auth/session and application lifecycle | App/platform root |
| JourneyController | Destination, history, transition intent and return target | Shared platform-level controller |
| PlatformShell | Navigation chrome, safe areas, page frame | Desktop/Mobile composition separate |
| PageHost | Lazy active destination and error/loading boundary | Authenticated shell |
| FeaturePageFrame | Title, Back, status and content/action slots | Shared only if real feature pages share semantics |
| GlobalQuickActionHost | Quick-action surfaces available from every Page | Authenticated App Shell; preserve invoking Page context |
| HomeOverlayHost | Home-local overlays and focus/scroll-lock coordination | Home-owned; no second scroll-lock manager |
| Button / IconButton | Action semantics, focus, disabled/busy state | Shared after contract tests |
| Icon | Consistent rendering, size and accessibility | Shared primitive |
| Status / Feedback | Inline status, toast, alert, progress and announcements | Shared primitives; feature owns messages |
| Surface / Panel | Visual surface without workflow semantics | Shared primitive |
| Dialog / Sheet | Focus, Escape, backdrop, scroll lock and focus restore | Shared only if lifecycle matches |

### 5.2 Feature-owned components

- Stocktake owns workspace, zone controls, review/history/export views, scanner overlay and operational confirmation dialogs.
- Stocktake Import owns file intake, parsing/review, conflict resolution, editable rows, output preview, history and export actions.
- Home owns Module Library and Home sections. Global Quick Search, Scanner, Calendar, Notifications and Settings entry points are exposed by the App Shell and may be invoked from any Page; their actual surface/lifecycle is not Home-owned.
- Do not split components only to reduce file length. Extract when it creates a stable responsibility, measurable performance boundary or testable contract.

### 5.3 Reuse and promotion

Follow the existing lifecycle: LOCAL → CANDIDATE → SHARED → DEPRECATED → RETIRED.

A component becomes SHARED only after at least two real consumers demonstrate equivalent semantics, state ownership, accessibility, async behavior and lifecycle. Matching visual shape is not sufficient.

## 6. Icon system

### 6.1 Semantic ownership

- Shared icon package owns generic icon rendering, sizes, stroke defaults and department icon semantics.
- Feature/domain registry owns mapping from stable business IDs to icon glyphs.
- Home owns Home sections, Module Library and Home-specific presentation. App Shell owns global navigation/action entry points.
- A new feature owns its internal action/status icon mapping unless another real consumer establishes a shared semantic contract.
- Never use an icon glyph as the only source of meaning. Important actions require visible text or an accessible label.

### 6.2 Default and state contract

| State | Default behavior | Motion rule |
|---|---|---|
| Idle | Static icon | No continuous animation |
| Hover | Small affordance on hover-capable devices | Optional subtle lift/scale |
| Pressed | Immediate tactile response | Brief scale-down; no delayed action |
| Active/selected | Clear selected treatment | Small settle/scale; persist while selected, no loop |
| Loading | Pair with real pending state | Spinner/progress only while pending |
| Success | Pair with explicit success text/status | One short confirmation pulse |
| Error | Pair with actionable error text | Avoid aggressive repeated shake |
| Disabled | Reduced emphasis and disabled semantics | No hover/press animation |
| New notification | Badge/count and accessible announcement | Optional one-shot bell cue, never continuous |

### 6.3 Icon usage rules

- Static icon is the default. Motion is opt-in and tied to a state transition.
- Use consistent semantic mapping: Home, navigation, module, scanner, search, notification, security, status and action.
- Keep size presets and stroke width centrally defined; choose size by component role.
- Icon-only controls require an accessible name, visible tooltip where appropriate and adequate hit target.
- Do not animate every icon whenever a page enters. Avoid staggered icon choreography that competes with operational data.
- Decorative icons are hidden from assistive technology; meaningful icons need a label or accompanying text.
- Consolidate direct Lucide imports only through an incremental audit; no risky global rewrite.

## 7. Motion, choreography and engine ownership

### 7.1 ED owns the experience timeline

ED defines what moves, why it moves, what triggers it, which elements participate, how the sequence unfolds and what happens when it is interrupted. The timeline is triggered by accepted navigation or interaction; it is not a data-processing queue.

- Page, Tab, View and Overlay transitions begin from their own accepted trigger and do not wait for Snapshot refresh or Feature computation.
- Component feedback begins from pointer/touch/keyboard input and the action lifecycle.
- Data-backed value/row/chart changes are coordinated with valid Feature output under PCR-01.
- The experience, interaction and data clocks may overlap but must not claim each other's completion.
- Every material transition defines enter/exit, timing, geometry, z-order, focus/hit-testing, interruption, cancellation, reverse/settle and reduced-motion behavior.
- The detailed canonical model is [ED EXPERIENCE ENGINE](../experience-design/EXPERIENCE-ENGINE.md).

### 7.2 Engine choice is plural

No single shared motion engine is mandatory. A feature may own its own choreography controller/engine, and one experience may combine:
- CSS transitions/keyframes.
- Web Animations API (WAAPI).
- Motion / React-oriented motion libraries.
- GSAP timelines.
- SVG/vector animation.
- Canvas 2D or WebGL.
- Native browser/OS APIs or specialist technologies.

Choose by the intended result, timing control, lifecycle, browser/platform support, accessibility, CPU/GPU/memory, bundle and maintainability. Multiple engines may coexist when each has bounded ownership. Do not let multiple engines write the same element/property concurrently without an explicit handoff.

Shared motion tokens and reduced-motion preference are useful foundations, not a requirement to share every engine or every choreography. A feature-local engine may later be proposed for shared promotion when real consumers prove equivalent semantics and lifecycle.

### 7.3 Current Page transition implementation versus ED target

Source-inspected on the current baseline:
- `JourneyController` owns typed destination stack, command direction, exit guards and transition transaction state.
- `ActivePageHost` retains outgoing/incoming Page surfaces, prepares the target, applies direction-specific classes, detects animation completion and handles abort/recovery.
- `ActivePageHost.css` currently implements Page travel with CSS keyframes and `transform: translate3d`; Mobile/Tablet and Desktop use distinct duration values, with a reduced-motion alternative.
- The Page transition currently uses the source-owned Journey transaction and host lifecycle. This does not prove that every Tab/View/Overlay or every component has a complete choreography map.
- The host currently has a truthful Page preparation/Suspense loading surface. This is separate from PCR's silent background Snapshot/Feature Cache processing. The desired ED contract is that Page motion is not gated on data readiness; route-code preparation and data readiness must be distinguished and verified separately.

These are current implementation observations, not a mandate that future feature-local motion must use CSS or inherit the same geometry/timing.

### 7.4 Lifecycle and performance

Every engine must handle start, completion, interruption, cancellation, cleanup and reduced motion. Do not use animation completion as the commit point for business operations, persistence, camera release or other critical resource cleanup.

Use compositor-friendly properties when suitable, but do not ban layout, SVG, Canvas or WebGL effects by default. Measure material CPU/GPU, memory, bundle and frame-pacing costs on representative devices. Keep effects bounded and protect Scanner/Camera, typing, scrolling and high-frequency operational workflows.

## 8. Feedback and interaction response system

### 8.1 Feedback hierarchy

| Situation | Correct feedback surface | Persistence |
|---|---|---|
| Field validation | Inline message adjacent to field | Until corrected/dismissed |
| Form validation | Form summary + focus first invalid field | Until corrected |
| Short successful action | Toast or inline confirmation | Brief; non-blocking |
| Long-running operation | Progress/status with stage and cancellation when safe | Until complete/cancelled |
| Recoverable failure | Inline error with retry/next action | Until resolved/dismissed |
| Critical/unsafe condition | Persistent alert/dialog with explicit decision | Until acknowledged/resolved |
| No records/data | Empty state explaining absence and next step | Stable |
| Offline/partial snapshot | Contextual status distinguishing unavailable from empty | While condition applies |
| Disabled capability | Explain why unavailable if not self-evident | Stable |
| Navigation / destination preparation | ED transition begins from the navigation trigger; a truthful target-preparation fallback may appear only while code/surface is genuinely unavailable | Does not wait for Snapshot or Feature data; preserve source context and distinguish route preparation from background data processing |

### 8.2 Interaction response sequence

For every important interactive element define its input affordance and state response: pointer hover/pressed, touch down/release/cancel, keyboard focus-visible/activation/selection, disabled, pending, success, warning, error and recovery as applicable. Specify whether the existing control morphs (icon/label/color/surface), a localized region changes, or an owned overlay is used.

Avoid appending arbitrary text into the active layout as the default status mechanism. Preserve geometry with an intentional state transition, reserved content region or appropriate overlay; use explanatory text where the user needs it. The action/business operation runs independently of animation. Never show success before the underlying operation succeeds.

### 8.3 Accessibility and input parity

- Keyboard focus remains visible and logically ordered.
- Dialog/sheet manages focus entry, Escape where appropriate, focus restoration and body scroll lock.
- Touch targets are practical on mobile; hover is never the only discoverability mechanism.
- Live regions announce asynchronous results, not every transient frame.
- Color, icon motion and animation are never the only status signal.
- Respect OS reduced-motion preferences and runtime preference changes.

## 9. Screen-by-screen specification template

Every new or materially changed screen documents:

| Field | Required definition |
|---|---|
| Page / destination ID | Stable identity; never label-based routing |
| Tab / section map | Local peer contexts, selection and state retention |
| View / mode map | Alternate representation, task lens and local back behavior |
| Overlay / surface map | Owner, trigger, stacking, modality, dismissal and return focus |
| Purpose / primary task | What the user accomplishes |
| Entry / exit triggers | Journey, tab/view selection, control, system event or external launch |
| State ownership | Local, shared session, persisted business state |
| Element inventory | Stable keys, parent owner, hierarchy, geometry and z-order |
| Component composition | Shell, Page frame, feature-owned components and local extensions |
| Interaction/state map | Pressed, focus-visible, selected, disabled, pending, success, warning and error |
| Motion/choreography map | Per-element trigger, timeline, enter/exit, timing, interruption and reduced-motion fallback |
| Engine ownership | CSS/WAAPI/Motion/GSAP/SVG/Canvas/WebGL combination and property writer |
| Feedback map | Empty, stale, partial, business warning, success, error and offline |
| Platform variants | Desktop and Mobile composition, navigation, controls and motion differences |
| Resource lifecycle | Camera, worker, listeners, timers, subscriptions, animation handles and object URLs |
| Persistence/restore | What survives navigation, reload and app update |
| Platform variants | Desktop/Mobile/Tablet policy and rationale |
| Performance budget | Initial chunk, active DOM, long tasks and target-device evidence |
| Tests | Contract, browser interaction, regression and physical acceptance where required |

Do not create detailed specifications for placeholder modules until a real workflow is approved. Record only stable identity and placeholder behavior.

## 10. Future feature onboarding

1. Define the business workflow and stable ID; do not infer it from a data snapshot ID.
2. Decide whether it is a Home quick action, Home overlay or independent Feature Page using task duration, state, persistence, navigation and resource lifecycle.
3. Define platform capability separately from engineering readiness, data availability, permission and runtime support.
4. Define destination and return contract.
5. Define feature-owned components and promote only proven shared primitives.
6. Define semantic icon mapping and accessible labels.
7. Define ED triggers/timelines and select a suitable local/shared motion engine; document ownership and platform variants.
8. Define loading/empty/error/offline/success feedback and safe-exit behavior.
9. Define persistence, PWA update blockers and resource cleanup.
10. Add tests and update canonical docs/status before implementation is complete.

## 11. Roadmap and completion criteria

| Workstream | Scope | Exit criteria | Status at audit |
|---|---|---|---|
| JRN-00 | Source audit of journeys, screens, owners, motion, icons and lifecycle | Evidence-backed baseline and risks recorded | Complete — static source audit |
| JRN-01 | Journey, persistent Shell and shared-system contract | Single-App Multi-Page; typed destinations; Desktop/Mobile Shell policy; Experience/Data boundaries | Merged in PR #211 |
| JRN-02 | Persistent Shell navigation runtime | Shell owns navigation rendering; active Page registers its navigation model; Desktop Dock/Mobile navigation no longer mounted by Home | Merged in PR #212 |
| JRN-03 | Page Host and independent workspaces | Stocktake and Stocktake Import become independent lazy Pages; Home remains an entry Page | Proposed |
| JRN-04 | Global Quick Actions | Quick Search, Scanner, Settings, Calendar and Notifications are Shell-level and usable from every Page | Proposed |
| JRN-05 | Journey restoration, safe exit and lifecycle | Return context, dirty-work protection, deterministic cleanup and PWA blocker coordination | Proposed |
| JRN-06 | Unified System Journey / Exit Confirmation / Motion | System-owned exit decision, shared confirmation and Page transition choreography | Owner-approved; JRN-06A–06C complete |
| JRN-07 | Experience System implementation | Shared typography, color, components, icons, motion and feedback with Page-level expression freedom | Proposed |
| JRN-08 | Cross-Page and cross-platform QA | Desktop Dock, Mobile reachability, quick-action return, data consistency and performance validated | Proposed |

JRN-02 is deliberately limited to persistent navigation chrome and its registration boundary. Global quick-action extraction follows JRN-03 so it can be verified against actual independent Pages rather than built speculatively while Home is the only Page.

Mandatory completion gates:
- All journeys have explicit entry, exit, return and failure behavior.
- Home is not the lifecycle owner of operational Feature Pages.
- Only the active Feature Page is mounted unless a documented exception exists.
- Business data, drafts, history and offline behavior remain intact.
- Camera/worker/listener/timer/subscription cleanup is verified.
- PWA update safety remains correct during navigation and active work.
- Desktop and Mobile have coherent presentation; Tablet remains gated by policy.
- Icons and motion communicate state; no animation-only meaning or continuous decorative motion.
- Reduced-motion, keyboard, focus, screen reader and touch behavior pass.
- Tests prove behavior; source-string assertions alone are insufficient for navigation lifecycle.
- Exact-head CI and browser evidence are recorded; physical device acceptance is a separate gate.
- Merge, deploy and production Gmail transfer remain separate explicit approvals.

## 12. Documentation authority and placement

Keep documents in docs/ai-context/ in the same repository as the code they govern. Use one canonical umbrella with linked specialist documents; do not copy the same rule into multiple files.

| Document | Authority |
|---|---|
| EXPERIENCE_SYSTEM_SPEC.md | Canonical application Journey/Shell/Page architecture, shared boundaries and onboarding; detailed ED choreography/engine selection is in `docs/experience-design/EXPERIENCE-ENGINE.md` |
| ARCHITECTURE.md | Durable architecture decisions (ADRs); record only owner-approved decisions |
| ROADMAP.md | Workstream order, status, dependencies and completion gates; no duplicate detailed specification |
| COMPONENT_AND_PATTERN_GOVERNANCE.md | Component ownership, reuse/promotion and shared API governance |
| UI_UX_COMPONENT_AUDIT.md | Historical/source-backed inventory and audit evidence; update when new audit changes facts |
| PLATFORM_CAPABILITY_MATRIX.md | Desktop/Tablet/Mobile workflow capability policy |
| PWA_RUNTIME_RELEASE.md | Release staging, consent, blockers, activation, rollback and boot health |
| Feature-specific technical documents | Business rules, persistence, import/export, scanner and feature-local contracts |

Authority rule: this specification does not override an ADR, product owner decision, platform capability matrix, PWA release contract or feature data contract. If conflict appears, stop and reconcile canonical authority before coding. Historical M0/A-series documents remain historical evidence unless explicitly promoted.

## 13. Non-goals and protected boundaries

This workstream does not activate placeholder modules, select/migrate backend or database, move the app to production/shared Gmail, add a router or animation dependency without evidence, reopen scanner stabilization without a reproducible defect, change Stocktake/Import business rules or persistence, perform a broad CSS rewrite, or claim physical-device acceptance from source inspection. It does not require all features to reuse one motion engine or one visual composition.

## 14. Audit limitations

This is a remote static source/document/test-contract review at the baseline SHA above. It did not run a local production build, Playwright, real browser profiling or physical iOS/Android devices. Motion smoothness, frame pacing, camera teardown under navigation and low-end performance remain implementation QA gates, not established facts.


---

## 15. JRN-05A source audit result

JRN-05A is complete as a documentation-only, source-backed audit at main baseline `6f3ee077e4a4b45af47b4490aa32a93ef639c59f`. The detailed journey graph, source inventory, observed timing, lifecycle boundaries, guard map and findings are maintained in [JRN_05A_APPLICATION_JOURNEY_AUDIT.md](./JRN_05A_APPLICATION_JOURNEY_AUDIT.md).

**Confirmed as-is architecture**
- App owns the authentication/session journey `login → identity → home`, existing-session restoration, logout, boot health and app-level PWA update safety.
- JourneyController owns only the authenticated Page stack, typed push/pop/replace, direction and active Page Exit Guard coordination.
- Authenticated Shell persists during Page navigation; ActivePageHost mounts only the current Page.
- Home return context remains ephemeral section/search/scroll/focus navigation state. Feature business state and persistence remain feature-owned.

**Key audit findings**
1. Home Logout calls App `handleLogout` directly and currently bypasses the active Page Exit Guard. JRN-05B must define an App-to-active-Page guard handshake without transferring auth/logout ownership into JourneyController.
2. JourneyController records semantic direction, but ActivePageHost does not coordinate Page Exit/Enter animation. Current Suspense loading is a loading state, not a Page transition.
3. Logout choreography spans App state/timer, Shell Page wrapper and CSS split between `theme.css` and `native-experience.css`. Current source uses 360 ms CSS exit and 420 ms App delay before session/cache cleanup; these are observations, not approved design tokens.
4. Login success, Identity recognition, existing-session boot and Logout are distinct journey families with different lifecycle and timing. Do not normalize them to one animation.
5. Existing-session boot enters Home directly and skips Identity recognition.

**Status:** JRN-05A complete; JRN-05B Global Entry/Exit Contract is next. No runtime implementation or universal motion duration/easing was approved by this audit.


## JRN-05B — Page Transition Lifecycle Contract

The canonical source-backed contract is `JRN_05B_PAGE_TRANSITION_LIFECYCLE_CONTRACT.md` (audited against main `63c6b8f43616ae1f477e4307cec84f914ac3bcf1`).

- `JourneyController` owns typed navigation, guard evaluation, serialization, direction and transition transaction state.
- `ActivePageHost` owns outgoing/incoming Page retention, lazy readiness, bounded visual overlap, Enter/Exit presentation and completion/abort acknowledgement.
- The outgoing Page remains authoritative until its Exit Guard allows and the host acknowledges the coordinated transition. The incoming Page is staged during overlap; its guard must not replace the outgoing guard before commit.
- Guard registrations must be destination- and instance-scoped before two Page instances can coexist.
- App retains Login/Identity/Logout ownership. Logout uses a non-navigating external-exit guard handshake; it does not become a Journey stack command.
- Reduced Motion preserves the lifecycle/guard/commit protocol and gives perceptible non-spatial feedback.
- No Page Snapshot/Restore, keep-alive, router, global business state, Shell-owned business rules or fixed global motion values are introduced by this contract.

Runtime implementation is deferred to JRN-05C. JRN-05B changes no runtime source.


## JRN-05C — Runtime Page lifecycle

Canonical implementation report: `JRN_05C_RUNTIME_LIFECYCLE_IMPLEMENTATION.md`.

- JourneyController now keeps the committed destination stack stable until ActivePageHost acknowledges completion. Dispatch acceptance and visual completion are separate outcomes.
- Exit Guards are keyed by mounted Page instance. Incoming Page guards are staged; outgoing Page guard remains authoritative until commit.
- ActivePageHost retains the source while preparing the lazy target, coordinates bounded Enter/Exit, and aborts safely on target error or readiness timeout.
- Page surfaces are keyed by instance ID so the incoming Page is promoted without a remount.
- Staged surfaces remain inert; the target becomes interactive only after commit.
- Home defers scroll restore, section sync and Home UI persistence until `isPageActive` is true, preventing an incoming Home from moving the outgoing Feature viewport or overwriting saved Home state.
- Reduced Motion retains an opacity-only 180 ms Page handoff; full-motion Page handoff is 260 ms.
- Logout remains Home-only/App-owned and does not use an Exit Guard. Its App/CSS exit timing is aligned at 360 ms full motion / 180 ms reduced motion.
- Existing Feature coordinator ownership, persistent Shell, lazy registry, HomeReturnContext, camera and PWA update blockers remain in place.

- Persistent Shell navigation intent is registered per Page instance. Outside a transition, the Shell reads the committed Page's registration; during a transition it stages the source and target registrations together without allowing the incoming Page to overwrite the source Page's active model. Aborting or unmounting either Page cannot clear the other registration.


## 16. JRN-06 — Unified System Journey, Exit Confirmation & Motion

The owner-approved phase scope and detailed acceptance criteria are canonical in [JRN_06_SYSTEM_JOURNEY_ROADMAP.md](./JRN_06_SYSTEM_JOURNEY_ROADMAP.md). This section records the durable architecture boundary:

- **Page/Feature ownership:** business data, workflow state, domain rules, persistence and workflow-specific safety knowledge.
- **System ownership:** navigation transaction, shared exit decision orchestration, confirmation presentation and Page Enter/Exit motion.
- The Page reports whether its current workflow can ALLOW exit, requires CONFIRM, or must BLOCK. These are distinct outcomes. JRN-06A must map them onto the existing JRN-05C Page-instance Exit Guard contract rather than introducing a parallel dirty-state registry.
- ALLOW must continue the same navigation request immediately, without an overlay flash, intermediate loading state or artificial asynchronous delay.
- CONFIRM suspends the original navigation intent and presents one shared System-owned overlay. Stay cancels the intent and preserves the source Page; Confirm closes the overlay and resumes the original transaction exactly once.
- BLOCK retains the source Page and communicates the actual safety constraint; it is not a discard confirmation.
- Future Pages inherit the system behavior through the shared Page/Journey contract. Page code must not implement a competing global navigation, confirmation or transition framework.
- Replacement rule: migrate every consumer to the canonical mechanism, remove the superseded active path, and retain one authoritative owner. No duplicate mechanisms or speculative compatibility layer.
- App retains authentication/session ownership. JRN-06B integrates App-owned Logout through a non-navigating external-exit handshake without making Login/Identity fake Journey destinations.

JRN-06A source audit: [JRN_06A_SOURCE_AUDIT.md](./JRN_06A_SOURCE_AUDIT.md). JRN-06B implementation: [JRN_06B_IMPLEMENTATION.md](./JRN_06B_IMPLEMENTATION.md). JRN-06C direction/motion audit and implementation: [JRN_06C_AUDIT_IMPLEMENTATION.md](./JRN_06C_AUDIT_IMPLEMENTATION.md), merged through PRs #239 and #240. Final exact-head CI run `46226135480` passed with Playwright 24/24. The Back stack order reveals the retained destination beneath the outgoing source. Back now uses a paired horizontal pan: the retained destination enters from the left while the outgoing source moves right. The incoming Page receives a 10ms timing extension over the 235ms outgoing baseline. Back has no scale, blur or opacity choreography; Forward retains its separate blur/opacity motion. JRN-06D Integration & Regression is complete via PR #256; see `JRN_06D_INTEGRATION_REGRESSION.md`. JRN-06E System Contract & Documentation is next. Physical-device and low-end frame-time acceptance remain unverified.


## 8. Canonical Page Transition contract — behavior specification

Top-level Page transitions use one shared semantic contract. Direction is derived only from the Journey command; individual Page components and platform navigation renderers do not invent local direction rules.

| Journey command | Semantic direction | Incoming Page | Outgoing Page |
|---|---|---|---|
| `push` | Forward | Enters from the right edge and settles at center | Exits fully through the left edge |
| `pop` / `popToHome` | Back | Enters from the left edge and settles at center | Exits fully through the right edge |
| `replace` | Neutral | Uses the neutral non-spatial handoff | Uses the neutral non-spatial handoff |

Directional transitions are paired and synchronized:
- Outgoing surfaces retain the full responsive duration (`340ms` mobile/tablet; `370ms` desktop). Incoming surfaces begin when the outgoing Page has travelled 50% of its width (not at 50% elapsed time), then complete over the remaining interval; total transition duration is unchanged. Forward and Back use mirrored timing.
- Both directions combine full-surface motion blur (peak 2.5px incoming / 2px outgoing) and a stronger opacity fade; blur clears at the final frame.
- Page surfaces remain at native `scale(1)` throughout the transition; only horizontal pan, opacity and bounded blur are animated. Mobile clips overlapping Page surfaces on both axes while preserving full content height.
- Forward and Back are exact spatial inverses; do not implement one side as a stationary reveal. The delayed incoming Page creates a deliberate visible gap between the two surfaces.
- Incoming Feature Pages normalize document scroll during `preparing`, before the first animation frame. Never defer this reset until after transition commit, which causes a visible end-of-motion snap. Desktop uses a slightly longer duration than mobile/tablet. Reduced Motion continues to use the neutral short handoff and must not retain spatial blur.

### Navigation trigger ownership audit

The following app-level entry points dispatch through the same JourneyController:
- Home module launch.
- Desktop Shell Module Library.
- Mobile Shell Module Library.
- Desktop/Tablet Feature Page Shell navigation back-to-Home.
- Mobile Feature shortcuts back-to-Home and module switching.
- Feature Page-owned close/Home actions.

Home sections, Settings, Scanner, Calendar, notifications and other Home-local surfaces are intra-Page navigation or overlays; they are not separate top-level Page destinations in the current registry. Login, Identity and Logout remain App-owned authentication lifecycle transitions outside the authenticated Page stack. New top-level Pages must be registered in the Page registry and use the shared JourneyController rather than introducing local Page transition state.


## JRN-06G — Page spacing and persistent Shell choreography

- Directional Forward/Back Page transitions preserve their existing total duration. The outgoing Page travels alone until it has cleared 50% of its width; the incoming Page then enters during the remaining interval. Desktop uses the same 50/50 split at its 370ms total; Mobile/Tablet use it at 340ms. Reduced Motion removes the stagger and retains the short non-spatial handoff.
- The persistent Shell remains outside the Page pan. Mobile Home Dock and Feature shortcuts are retained as source/target layers and cross-fade in the same two-half timeline. Feature-to-Feature navigation keeps the global shortcuts mounted as one stable component.
- The current ease-out curve reaches 50% horizontal travel at approximately 23.5% elapsed time (80ms of 340ms Mobile/Tablet; 87ms of 370ms Desktop). Incoming Page motion and Shell handoff use this spatially aligned point, then finish within the original total duration.
- Desktop/Tablet navigation stays fixed in its rail. When the Page-owned navigation model changes, the old and new models cross-fade in place; neither rail is translated with the Page.
- Shell navigation layers are inert during the bounded transition so no duplicate navigation action can be dispatched. The JourneyController remains the only navigation authority.
- The Mobile shortcut component no longer runs an independent mount animation; its entrance is owned by the shared Shell/Page transition timeline.
- Automated browser evidence and physical-device frame pacing remain separate acceptance gates. Do not infer real-device smoothness from CI alone.
