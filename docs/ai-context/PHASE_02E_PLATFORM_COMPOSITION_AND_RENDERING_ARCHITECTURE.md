# Phase 2E — Platform Composition & Rendering Architecture

**Status:** Architecture direction accepted; current Hamper Display runtime reconciled through PR #423 (see §10). This document establishes an extensible rendering strategy without forcing one UI engine or runtime onto every surface.

## 1. Owner direction

Experience Design (ED) is not synonymous with React DOM, CSS, one animation library, or one graphics engine. A RetailOS experience may combine multiple rendering technologies when the specification benefits from them. The selected technology is a per-surface implementation decision, not a platform-wide constraint.

The architecture must allow independent composition and orchestration of semantic DOM/CSS interfaces; SVG and Canvas 2D visual surfaces; WebGL/WebGPU 3D scenes; dedicated motion/timeline systems; device capability adapters and, only when justified, native bridges.

A surface may use one renderer or coordinate several. It must not force the rest of the feature to adopt that renderer.

## 2. Separation of responsibilities

| Layer | Owns | Must not own |
|---|---|---|
| Feature/domain controller | business rules, data identity, Working State, Working Session, validation, persistence, reconciliation | platform layout, animation timeline, renderer internals |
| Interaction coordinator | modal priority, keyboard/touch/pointer semantics, focus ownership, action contracts, lifecycle | duplicate business state or data calculations |
| Platform composition | Desktop/Mobile/Tablet-specific hierarchy, geometry, density, navigation and scroll ownership | independent copies of business state |
| Surface renderer | DOM, SVG, Canvas, WebGL/WebGPU or mixed visual output | source-of-truth business records |
| Motion orchestration | choreography, sequencing, cancellation, reduced-motion policy and transition lifecycle | persistence or commit semantics |
| Capability adapter | camera, barcode, vibration, share, file access, clipboard and other capability detection/fallback | pretending unsupported device APIs exist |

## 3. Rendering strategy

### 3.1 Semantic UI — default for operational controls

Use React DOM/CSS for product search, Basket, quantity, collection decisions, sessions, review, forms, dialogs, keyboard navigation and screen-reader semantics. These are precision tasks where focus, text selection, input methods and accessibility are primary.

### 3.2 2D visual surfaces

Use SVG for crisp scalable diagrams, vector ornament, path animation and data-linked illustration. Use Canvas 2D for dense visualizations, particle effects, custom transitions or large numbers of drawn objects where DOM nodes are unsuitable. Canvas/SVG must expose an accessible semantic companion for information or actions not otherwise represented in the DOM.

### 3.3 3D visual surfaces

Use WebGL/WebGPU through an isolated renderer adapter when a specific ED requirement benefits from spatial representation, for example a rotatable 3D hamper or packaging preview; spatial product arrangement; lighting/material previews; or guided assembly.

Do not use 3D merely to decorate a conventional operational screen. A 3D surface must have a clear task or experiential benefit, bounded GPU/memory use, lifecycle cleanup, loading/error states, and a 2D/static fallback.

Three.js or another engine is a candidate, not a mandatory dependency. Load the engine only for the surface that needs it; avoid adding it to the initial PWA bundle. Prefer WebGL compatibility as the broad baseline, with WebGPU as progressive enhancement where supported and measured.

### 3.4 Motion orchestration

CSS transitions and Web Animations API remain appropriate for local UI motion. A dedicated timeline/orchestration layer may be used for coordinated multi-surface sequences, 2D/3D camera transitions or complex choreography. It must support interruption, cancellation, deterministic end states, prefers-reduced-motion, and no dependency on animation completion for business correctness.

## 4. Multi-renderer composition contract

1. Feature state contract: read-only projections and typed commands; only the domain controller mutates business state.
2. Surface lifecycle contract: mount, update, suspend, resume, dispose; renderer resources must be released on route exit, overlay close and platform change.
3. Interaction contract: semantic actions such as select, inspect, add, dismiss, confirm and navigate; pointer/gesture events are translated at the surface boundary.
4. Focus/accessibility contract: DOM owns focus and announcements; visual engines expose accessible labels, descriptions and equivalent controls.
5. Motion contract: surfaces receive transition intent and reduced-motion preference, not authority to mutate application state.
6. Capability contract: runtime capability checks with explicit fallback; no assumption that camera, WebGPU, vibration or native APIs are always available.

A surface may be implemented in a separate file, module, worker or package. The number of files is determined by cohesion and lifecycle boundaries, not a one-file preference.

## 5. Performance and resilience

- Keep operational UI interactive while optional visual engines load.
- Lazy-load renderer code and large assets; do not block initial PWA startup.
- Use workers/OffscreenCanvas only where profiling demonstrates main-thread pressure and browser support is adequate.
- Bound texture, geometry, canvas and animation resources; dispose them deterministically.
- Pause or reduce rendering when a surface is hidden or the document is backgrounded.
- Prefer cached/static fallback when offline or when GPU capability is unavailable.
- Preserve snapshot-first and Working State continuity; visual-engine failure must never lose or mutate a working session.
- Measure bundle impact, long tasks, memory and frame pacing before adopting a renderer.

## 6. Platform composition rules

- Platform identity selects composition; viewport dimensions tune geometry within that composition.
- Mobile landscape remains Mobile even when its CSS width exceeds a portrait breakpoint.
- Desktop narrow windows may reflow while retaining Desktop interaction affordances.
- Tablet stays review-required until separately accepted.
- Platform switching must not remount the feature controller, reset focus/query/scroll, duplicate subscriptions or change Working Session identity.
- Shared data and business contracts do not require shared DOM structure.

## 7. Current implementation on PR #393

### 7.1 Basket — Phase 2E.1

- Desktop and Mobile now have separate Basket shell structures.
- Mobile uses an explicit dock/sheet composition with safe-area and short-height allocation.
- Shared Working Lines, calculation, collection resolution, persistence and callbacks remain single-source.
- Tablet remains diagnostic.

### 7.2 Detail — Phase 2E.2

- Detail has its own platform composition component and an explicit shared content slot.
- Desktop uses a side-by-side Basket rail and Detail content.
- Mobile uses a vertically allocated Basket rail above Detail, independent of portrait/landscape CSS width.
- Detail/Basket allocation is bounded to the available viewport; Basket panel can shrink and scroll within its allocated rail.
- Nested Review preserves modal semantics (aria-modal / aria-hidden) while Detail remains mounted.
- The selected product, quantity, add eligibility and Working State remain owned by the shared workspace controller.

### 7.3 Session Switcher and decision surfaces — Phase 2E.3/2E.4

- Session Switcher and Review/Exit surfaces have independent platform presentation boundaries. Session records, decisions, focus ownership and business state remain in the shared workspace controller.
- Retained-session resume/delete/delete-all behavior remains explicit; destructive retained-session operations are isolated from active/interrupted checkpoints.
- Session and Decision portals are layered above the Hamper Display feature overlay, with Decision above Session when nested. Focus and aria modality follow the active nested surface.
- Mobile modal geometry uses CSS dynamic viewport units (dvh) rather than cached JavaScript viewport measurements. This avoids stale dimensions after orientation/viewport changes and keeps safe-area padding inside the bounded dialog. The obsolete viewport-state hook was removed after both surfaces migrated.
- Scanner continues to use the shared scanner engine/camera lease lifecycle; physical-device and accessibility acceptance remain open.

### 7.4 Verified evidence

- Exact-head CI [50455597288](https://github.com/banjk124-hub/retailos-home/actions/runs/50455597288) passed on 73560a4dac123dec2e0d2d3ab0ecb5b763296824.
- TypeScript/build, preflight, Cloudflare Auth/Data Worker tests, responsive/runtime evidence and Data Platform browser suite passed.
- Data Platform Playwright: 15/15 passed, including Desktop and Mobile Detail/Basket composition and Mobile portrait/landscape geometry.
- Geometry artifact: [hamper-phase2b-geometry](https://github.com/banjk124-hub/retailos-home/actions/runs/50455597288/artifacts/17296106560).

## 8. Remaining implementation and acceptance sequence

1. Re-run exact-head CI after the dynamic-viewport migration; resolve runtime and contract failures rather than weakening assertions.
2. Complete Scanner composition/lifecycle acceptance, including permission denial, orientation, camera lease release and interrupted close.
3. Complete accessibility and Reduced Motion acceptance across Search, Detail, Basket, Sessions, Review/Exit and Scanner.
4. Stress-test long content, small/short viewports and retained-session failure paths; validate stacking and focus return.
5. Physical iOS Safari and Android Chrome acceptance; Tablet remains review-required.
6. Evaluate optional 2D/3D surfaces per feature specification; do not add a global engine dependency without a concrete requirement and measured value.

## 9. Non-negotiable invariants

- One business state owner; no duplicate basket/session stores.
- No renderer may silently commit, infer stock, merge ambiguous identities or change collection decisions.
- Visual and motion failure must not corrupt data or block safe exit.
- Every platform and rendering path must have explicit fallback and test coverage.
- Do not claim Tablet or physical-device support from Chromium emulation alone.

## 10. Current Hamper Display runtime — VS-01 closure update (2026-12-24)

**Current source baseline:** DEV `main` `77c7c0f0ff534b5f4af6c304c5cc93ac0feeae1a` (PR #423).  
**Exact-head CI:** [run 51351027404](https://github.com/banjk124-hub/retailos-home/actions/runs/51351027404) — SUCCESS.

The PR #393 description above is an earlier implementation checkpoint, not the latest state. The current runtime adds the following verified slices:

- **PR #420 — Search / Quick Add:** Search cards are the Detail trigger; Quick Add is an independent action; quantity changes are Basket-owned. Add-time validation reads the latest authoritative product row by row identity instead of reconciling the whole catalog before every add. Rejected stale/unavailable products may trigger background reconciliation.
- **PR #421 — Desktop Basket:** Desktop Basket uses a bounded shell; product lines own vertical scrolling; summary and Review footer remain visible. The same composition applies in the Detail context.
- **PR #422 — Collapsed state:** Search Basket remains a compact, flat, content-sized summary until explicitly expanded. Hidden panel content does not reserve layout height.
- **PR #423 — Search arena / elevation:** Desktop workspace permits Basket elevation to paint without clipping, reserves right/bottom paint gutters, and returns vertical space to Product Discovery.

Current source boundaries:
- `DisplayHamperWorkspace.tsx`: business state, add validation, Detail lifecycle and focus restoration.
- `DisplayHamperPresentation.tsx`: persistent Basket portal host and Dock/Detail outlets.
- `DisplayHamperSearchPresentation.tsx`: platform-specific Search result cards and independent Quick Add.
- `display-hamper-basket.css` and `display-hamper-workspace.css`: Desktop Basket scroll/elevation and Search workspace geometry.
- `hamper-display-phase2b.spec.ts`: seeded browser regression evidence for Search, Quick Add, Basket scrolling/controls/Review, Detail and layout geometry.

**Acceptance boundary:** exact-head Chromium CI is green. Platform emulation does not establish physical iOS Safari/Android Chrome acceptance; Tablet and comprehensive assistive-technology acceptance remain separate gates. See [VS-01 Closure](../seasonal/hamper/VS-01-CLOSURE.md) for the complete current runtime record.
