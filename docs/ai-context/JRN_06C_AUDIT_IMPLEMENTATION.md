# JRN-06C — Journey Direction & Motion Audit / Implementation

**Status:** Original direction/layer work complete; owner-requested full-page blur refinement in progress  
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
| Trade-off revised | The first full-surface blur implementation was removed in PR #240 to honor a blanket low-end performance rule. The product owner has now approved a bounded, transition-only full-surface blur after prioritizing motion continuity; actual device profiling remains a validation gate | Current follow-up PR |
| Existing | Replace was already semantically neutral and should not be forced into Back or Forward | `getJourneyTransitionDirection(replace) === 'none'` |
| Existing | Reduced Motion already substitutes neutral, short Page handoff animations | `@media (prefers-reduced-motion: reduce)` in `ActivePageHost.css`; MotionProvider tokens |

## 3. Final transition choreography

### Forward Push

- Incoming Page is the top layer (`z-index: 2`); outgoing source remains underneath (`z-index: 1`).
- Incoming Page enters from the right with a short transform/opacity transition.
- Outgoing Page shifts slightly left and dims.
- Full-page blur and opacity resolve together at the moving edge.

### Back Pop

- Outgoing source is promoted to the top layer (`z-index: 2`); incoming destination is beneath it (`z-index: 1`).
- Source exits decisively to the right (`30px`) while scaling down slightly and dimming, revealing the destination below.
- Destination uses a layered reveal: while the outgoing source still overlays it, the retained destination starts subtly enlarged (`scale(1.025)`), blurred (`1.6px`) and dimmed (`opacity: .82`).
- As the source fades and moves right, the destination settles through `scale(1.012)` to `scale(1)`, while sharpening and brightening. This creates a restrained raised/pressed-through impression without adding a shadow layer or extra DOM surface.
- Full-page blur is the only blur treatment; there is no edge-smear pseudo-element.

### Neutral Replace

- Direction remains `none`.
- Source and destination use the existing neutral cross-fade; no forced spatial travel or edge smear.

## 4. Final motion treatment and performance boundary

The owner-approved refinement restores a short full-surface CSS `filter: blur()` during directional Page handoff:

- Forward incoming/outgoing peaks: `1.8px` / `1.35px`.
- Back outgoing/incoming peaks: `1.8px` / `1.4px`.
- Blur and opacity animate together on the entire Page surface, not only an edge; all surfaces resolve to `blur(0)` at completion.
- Directional Page timing is `235ms` (25ms shorter than the previous 260ms); neutral Replace remains `220ms`.
- `will-change: transform, opacity, filter` is scoped to those active transition classes only.
- No `backdrop-filter`, persistent blur, animated layout geometry or app-wide interaction lock is introduced.
- Reduced Motion substitutes neutral opacity handoff keyframes and removes spatial travel/blur.

The full Page blur is a deliberate, bounded motion treatment—not a background glass layer. Camera, workers, file processing and feature services are not paused. The outgoing/incoming Page surfaces retain their existing short-lived inert behavior during transaction commit; this is not an app-wide lock. Actual frame-time and GPU profiling on low-end physical devices remains a separate acceptance gate.

## 5. Runtime files changed

- `src/platform/journey/ActivePageHost.tsx`: applies Back-specific source/target layer classes and exposes `data-journey-role` / `data-transition-direction` for diagnostics.
- `src/platform/journey/ActivePageHost.css`: corrects Back layer order; keeps target as a stationary reveal; applies transition-only full-surface blur to directional Page motion; Reduced Motion substitutes neutral handoff keyframes.

No JourneyController or destination model change was needed. The existing command-derived direction and transaction lifecycle were already sufficient.

## 6. Regression coverage

### Browser coverage

Updated `tests/browser/jrn-03d-cross-page-journey.spec.ts` to capture:

- Animation name and duration.
- Page role (`incoming` / `outgoing`).
- Semantic direction (`forward` / `back`).
- Computed z-index at animation start.
- Sampled computed filter values during active Page animations.

Assertions verify:

- Forward: incoming above outgoing.
- Back: outgoing above incoming.
- Back incoming target remains the lower reveal layer.
- Forward and Back Page surfaces produce non-zero blur samples during full-motion handoff.
- Reduced Motion still completes the Page handoff without spatial blur.

### Source/contract coverage

Updated `scripts/test-jrn-03a-controller-page-host.mjs` to enforce:

- Direction-specific layer classes.
- Back source/target z-index order.
- Back target scale rise/settle and source exit direction.
- Direction-specific Push/Pop movement and reveal scale.
- Full-page blur peaks, simultaneous opacity reduction and 235ms directional timing.
- No edge-smear pseudo-element or `backdrop-filter`.
- Reduced Motion preserves Page handoff while removing spatial blur.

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
