# JRN-06C — Journey Direction & Motion Audit / Implementation

**Status:** Complete; runtime changes merged to `main`  
**Audit baseline:** JRN-06B merge `8ee8d4962e6d66ce1deaabfc87d9a03b09d6b71c`  
**Direction/layer PR:** #239 — merged at `17036f3794b331b9c829cd65346cfcc39b53d9d4`  
**Low-cost motion correction PR:** #240 — merged at `cc0b4dcfc44db44084ea06d85238f67fabdda1f2`  
**Final exact-head CI:** run `46226135480` on `f599047666f4d949482ba8d37fad53cb561acbaf` — SUCCESS; Preflight, TypeScript/production/Pages builds, bundle comparison and Playwright 24/24.  
**Physical-device status:** iOS Safari, Android Chrome and low-end device frame-time profiling remain unverified.

## 1. Audit scope and architecture preserved

Audited the live JRN-06B main baseline, not only the written motion roadmap:

- `src/platform/journey/journey.types.ts`
- `src/platform/journey/journeyController.ts`
- `src/platform/journey/ActivePageHost.tsx`
- `src/platform/journey/ActivePageHost.css`
- `src/shared/motion/MotionProvider.tsx`
- `src/shared/motion/motion.config.ts`
- `tests/browser/jrn-03d-cross-page-journey.spec.ts`
- `scripts/test-jrn-03a-controller-page-host.mjs`
- `scripts/test-jrn-03a-controller-runtime.mjs`
- `EXPERIENCE_SYSTEM_SPEC.md`

The implementation preserves the existing architecture:

- JourneyController remains the owner of typed destination stack, transaction identity and semantic direction.
- ActivePageHost remains the owner of lazy Page preparation, source/target overlap, Enter/Exit animation, completion and abort/recovery.
- Pages continue to own business state and resource cleanup.
- MotionProvider remains the shared source of Reduced Motion preference and duration tokens.
- No router, second animation framework, Page-specific transition policy, new lifecycle manager, Page Snapshot/Restore or keep-alive cache was added.

## 2. Evidence-backed findings

| Classification | Finding | Evidence |
|---|---|---|
| Existing | Navigation commands already encode semantic intent: Push = forward; Pop/PopToHome = back; Replace = neutral | `getJourneyTransitionDirection()` in `journey.types.ts` |
| Existing | Journey transaction already carries source/target destination keys, Page instance IDs, direction and prepare/transition phases | `JourneyTransition` in `journeyController.ts` |
| Existing | ActivePageHost mounts source and incoming target concurrently and waits for both Page surfaces to complete before committing | `PageSurface`, `markTransitionReady`, `handleAnimationEnd`, `completeTransition` in `ActivePageHost.tsx` |
| Conflict | Forward and Back used the same z-index order: incoming always above outgoing. This is correct for Push but wrong for Pop, because the outgoing Page must move away above the destination to reveal it underneath | `journey-page-surface--outgoing/incoming` in the pre-JRN-06C `ActivePageHost.css` |
| Missing | No Motion Blur or motion-smear treatment existed; Page motion was opacity + translate only | Existing `journey-page-enter/exit-*` keyframes |
| Conflict | The first implementation used a full-surface CSS blur filter. It passed CI but conflicted with the canonical performance rule to avoid blur/full-screen filters on low-end devices | Corrected by PR #240 before final closeout |
| Existing | Replace was already semantically neutral and should not be forced into Back or Forward | `getJourneyTransitionDirection(replace) === 'none'` |
| Existing | Reduced Motion already substitutes neutral, short Page handoff animations | `@media (prefers-reduced-motion: reduce)` in `ActivePageHost.css`; MotionProvider tokens |

## 3. Final transition choreography

### Forward Push

- Incoming Page is the top layer (`z-index: 2`); outgoing source remains underneath (`z-index: 1`).
- Incoming Page enters from the right with a short transform/opacity transition.
- Outgoing Page shifts slightly left and dims.
- A narrow edge-only smear appears at the moving edge.

### Back Pop

- Outgoing source is promoted to the top layer (`z-index: 2`); incoming destination is beneath it (`z-index: 1`).
- Source exits to the right, revealing the destination below.
- Destination does not slide in from the left; it remains a stable reveal with a subtle opacity/scale settle.
- A narrow edge-only smear appears on the trailing edge of the outgoing source.

### Neutral Replace

- Direction remains `none`.
- Source and destination use the existing neutral cross-fade; no forced spatial travel or edge smear.

## 4. Final motion treatment and performance boundary

The final implementation does **not** use pixel blur, `filter: blur()`, `backdrop-filter`, a full-screen filter or animated layout geometry.

Instead, a directional edge-smear cue is rendered using a CSS `::after` pseudo-element:

- Width is bounded to `clamp(24px, 4vw, 52px)`.
- Uses a directional linear gradient and opacity-only animation.
- Forward motion places the streak at the right edge; Back source exit places it at the left edge.
- The pseudo-element has `pointer-events: none` and does not alter Page layout.
- Reduced Motion removes the decorative smear entirely while preserving the existing short neutral Page handoff.

This is a lightweight Motion Blur-inspired visual treatment, not a pixel-level blur filter. It honors the Experience System rule to avoid full-page blur/filter work on low-end devices. Actual frame-time and GPU profiling on low-end physical devices remains a separate acceptance gate.

## 5. Runtime files changed

- `src/platform/journey/ActivePageHost.tsx`: applies Back-specific source/target layer classes and exposes `data-journey-role` / `data-transition-direction` for diagnostics.
- `src/platform/journey/ActivePageHost.css`: corrects Back layer order; keeps target as a stationary reveal; adds bounded edge-smear pseudo-element; removes all full-surface blur filters; disables smear under Reduced Motion.

No JourneyController or destination model change was needed. The existing command-derived direction and transaction lifecycle were already sufficient.

## 6. Regression coverage

### Browser coverage

Updated `tests/browser/jrn-03d-cross-page-journey.spec.ts` to capture:

- Animation name and duration.
- Page role (`incoming` / `outgoing`).
- Semantic direction (`forward` / `back`).
- Computed z-index at animation start.
- Pseudo-element identity for directional smear animations.

Assertions verify:

- Forward: incoming above outgoing.
- Back: outgoing above incoming.
- Back incoming target remains the lower reveal layer.
- Forward and Back edge-smear animations originate from `::after`.
- Reduced Motion still completes the Page handoff without decorative smear.

### Source/contract coverage

Updated `scripts/test-jrn-03a-controller-page-host.mjs` to enforce:

- Direction-specific layer classes.
- Back source/target z-index order.
- Back target settle and source exit direction.
- Bounded edge-smear width.
- No `filter: blur()` or `backdrop-filter` in Page transition styles.
- Reduced Motion preserves Page handoff while disabling only the decorative smear.

### Final exact-head CI

Final corrected PR #240 head: `f599047666f4d949482ba8d37fad53cb561acbaf`  
CI run: `46226135480` — SUCCESS

- Preflight: PASS
- TypeScript / production and Pages builds: PASS
- PR-base bundle comparison: PASS
- Playwright responsive/runtime evidence: 24/24 PASS
- Artifacts uploaded: `retailos-bundle-analysis`, `retailos-ui-runtime-evidence`

The initial JRN-06C direction/layer PR #239 also passed CI 24/24. The follow-up PR #240 removed the full-surface blur after comparing against the canonical low-end performance rule; its first preflight run caught an overly broad source assertion, which was narrowed to distinguish Page motion from decorative pseudo-element motion. The corrected final head passed all checks.

## 7. Explicit remaining gates

- Physical iOS Safari and Android Chrome validation of touch behavior, viewport/safe-area behavior and Page overlap remains outstanding.
- Low-end Android/Desktop frame-time, GPU compositing and memory profiling remains outstanding; CI Chromium success is not device performance certification.
- Post-merge GitHub Pages deployment is not independently verified by this closeout.
- JRN-06D remains responsible for broader Back/keyboard/shortcut/push/pop/replace/external-exit/abort/confirm/stay integration regression.

**Next:** JRN-06D — Integration & Regression.
