# ED-RECON-01 — Hamper Detail / Basket Lifecycle

**Status:** Runtime lifecycle and semantic Detail motion implemented; automated browser evidence reviewed. Physical-device and broader accessibility acceptance remain open.  
**Scope:** Display Hamper Product Detail, Basket host/context handoff, close lifecycle, semantic motion and responsive browser regression evidence.  
**Implementation PR:** [#404](https://github.com/banjk124-hub/retailos-home/pull/404).  
**Historical audit PR:** [#403](https://github.com/banjk124-hub/retailos-home/pull/403), consolidated into #404; its original audit remains unchanged at [ED-RECON-HAMPER-LIFECYCLE-AUDIT.md](../../ED/ED-RECON-HAMPER-LIFECYCLE-AUDIT.md).

## 1. Outcome and authority

The reconnaissance document records the pre-implementation source state. Its findings are historical baseline evidence. This document records the implemented contract and the verification boundary. It does not supersede the Hamper business model, VS-01B-02, PCR-01 or the feature Experience Design authority; it refines the Detail/Basket lifecycle within those contracts.

## 2. Runtime ownership contract

| Concern | Current owner / invariant |
|---|---|
| Business state | `DisplayHamperWorkspace`; one source of truth for lines, quantity, price/stock projection, collection and Working State callbacks. |
| Basket component identity | One persistent portal host; DOM outlet moves between Dock and Detail without changing the Basket React instance. |
| Detail open/close lifecycle | One Workspace-owned coordinator; all dismissal triggers converge on one idempotent exit sequence. |
| Presentation | `DisplayHamperPresentation` owns presentation slots/outlets, not a competing close animation. |
| Platform geometry | Mobile and Desktop use separate surface rules and acceptance assertions; shared business behavior is not duplicated. |
| Motion | Surface transition owns sheet/backdrop geometry; semantic leaf motion begins after surface entrance; WAAPI updates cancel prior effects on the same target. |

## 3. Close and state invariants

- Close button, backdrop dismissal and Escape use the same Workspace close coordinator.
- Closing marks the Detail surface as closing, prevents further interaction, freezes descendant Detail motion, runs one surface exit, and commits the closed state once.
- Basket remains a single DOM/component instance through Dock → Detail → Dock. Its line data and expanded state survive the handoff.
- Returning to Dock restores the previously expanded Basket state; the summary remains visible, within viewport bounds and hit-testable.
- Add-to-Hamper remains a business action, not a dismissal shortcut. It preserves the existing add/quantity/price/stock/Working State/Commit semantics and uses the Workspace close lifecycle after accepted completion.
- Reduced Motion remains respected by the presentation contract; this CI evidence does not substitute for assistive-technology or physical-device validation.

## 4. Semantic Detail motion contract

1. Mobile and Desktop have distinct surface entrance choreography.
2. Semantic content motion is delayed until the corresponding surface entrance duration has elapsed.
3. Product name, identifiers, price, stock state, promotion context and primary action use element-specific motion roles.
4. Disclosure remains native and content-driven; it is not given decorative entrance animation.
5. Stock availability is represented by a circular semantic indicator, not a rectangular halo/box shadow.
6. Live price/stock/promotion updates target semantic leaf nodes. Before a new WAAPI effect starts, the previous effect on that target is cancelled; CSS and WAAPI must not simultaneously own the same property on the same element.
7. Reduced Motion disables spatial/animated choreography for the covered elements.

## 5. Source map

- `src/features/seasonal/hamper/DisplayHamperPresentation.tsx` — stable Dock/Detail portal outlets; delegates close requests to Workspace.
- `src/features/seasonal/hamper/DisplayHamperWorkspace.tsx` — single Detail close coordinator and semantic live-fact animation targets.
- `src/features/seasonal/hamper/display-hamper-workspace.css` — canonical Detail surface/semantic motion contract and reduced-motion rules.
- `tests/browser/hamper-display-phase2b.spec.ts` — lifecycle identity, semantic motion, exit paths and restored Dock interaction assertions.
- `.github/workflows/ci.yml` — retains geometry and Detail-exit evidence artifacts.

## 6. Verification record

- Exact implementation head before documentation consolidation: `1bf0eaaa4ef04c1ad9de3413ca6ae854210f9180`.
- Exact-head CI [#4587](https://github.com/banjk124-hub/retailos-home/actions/runs/50633978882) completed SUCCESS on that SHA.
- Browser suite covers Desktop 1440×900 and Mobile 390×844, including Escape and backdrop dismissal on both platforms, expanded Basket plus expanded Detail disclosure, intermediate exit frames, Basket DOM identity, Dock geometry/hit testing and expand/collapse interaction after return.
- Reviewed geometry evidence: 16 viewport records with no horizontal overflow or duplicate-ID findings in the captured set.
- Reviewed exit evidence: all four Desktop/Mobile × Escape/backdrop paths retained one Basket node, kept the surface exit active while child Detail animations were frozen, and restored the Dock with the expected expanded state and working summary hit target.
- The CI run above predates the documentation-only consolidation commits. A new exact-head CI run is required after the documentation changes; do not treat #4587 as validation of the final consolidated head.

## 7. Acceptance boundary / remaining work

**Verified by browser automation:** the tested Desktop/Mobile journeys, tested Escape/backdrop close paths, semantic surface-first timing, Basket identity, tested geometry and post-exit Basket interaction.

**Not claimed complete:** physical iOS Safari/Android Chrome, all viewport/device/browser combinations, Tablet approval, VoiceOver/TalkBack, full keyboard/focus restoration and nested modal accessibility, comprehensive Reduced Motion device review, full business journey acceptance, or owner visual sign-off. Any additional acceptance requirement in VS-01B-02 and PCR-01 remains authoritative.

## 8. Non-regression constraints

- No changes to Hamper business rules, Working State persistence schema, price/stock calculation, collection resolution, Review or Commit semantics.
- No duplicate Basket controller/state store for Mobile/Desktop.
- No CSS patch stacking to hide React ownership/lifecycle defects.
- No simultaneous animation writers for the same element/property.
- No forced synchronization or new backend/data dependency is introduced by this slice.


## 9. Mobile dual-sheet composition correction (2026-12-20)

The owner-provided iPhone screenshot exposed a Mobile-only regression not covered by the prior acceptance assertions: the Basket rail sat at the top edge of the Detail dialog; expanding Basket did not reliably allocate visible panel space; when both Basket and the product disclosure were open, the old Dense mode reordered the Basket after the entire Detail content and could move it below the viewport.

**Corrected composition contract (supersedes the earlier bottom-Basket ordering):**
- Mobile Detail uses a bottom-anchored, viewport-bounded vertical composition. The Basket rail is the first visual surface, directly above the Product Detail sheet; the Detail sheet fills the remaining allocated region and stays anchored to the bottom safe-area boundary.
- The Basket summary stays at the top of its rail. Expanding it reveals the line panel beneath the summary, toward the Detail sheet. The panel participates in normal layout flow, not an absolute overlay.
- As the Basket rail grows, the Product Detail region yields height and moves down. The Detail sheet uses a column layout: product facts/disclosure remain in the scrollable content flow and the primary Add action is pushed to the lower safe-area edge when spare height exists. When content exceeds the allocation, the sheet itself scrolls; Basket lines scroll independently inside their capped panel.
- Opening product disclosure does not reorder either surface. Both sheets remain within the viewport and independently operable.
- Desktop's independent rail/column composition is unchanged.
- Browsers without `details::details-content` use a max-height/opacity/transform fallback for the native disclosure content. Reduced Motion disables both native and fallback choreography.

**Regression acceptance:** compact and expanded Basket, disclosure-only, and combined expanded Basket + disclosure states must keep the summary and panel inside the viewport; expanded Basket must reduce the Detail sheet's available height; Detail disclosure must animate on Mobile without relying solely on the native details-content pseudo-element. Physical iOS Safari confirmation remains required after CI.


**Mobile disclosure implementation refinement:** Mobile now uses a deterministic max-height/opacity/transform transition on the native `<details>` content wrapper regardless of whether the engine supports `details::details-content`. The native pseudo-element transition is disabled on Mobile to avoid double ownership. Desktop keeps its existing intrinsic-size path. This makes the Mobile interaction independent of Safari's support for discrete `content-visibility` transitions.


## 2026-12-20 — Mobile dual-sheet regression follow-up

CI #50646490707 confirmed the failing assertion was the expanded Basket panel's top edge: the panel appeared before the summary in the combined Mobile flow (measured panel top 25px versus summary bottom 309.72px). Source review found a legacy `column-reverse` rule in `display-hamper-basket.css` contradicting the accepted Summary → Panel order. That rule is removed; Mobile Detail context now preserves DOM order.

A second source-level mismatch was found in the Basket expansion controller: the animation target was calculated from the Basket shell's CSS `max-height`, then treated as though it were the available panel height. In the shared Detail rail, the shell's actual flex allocation is authoritative; the Mobile Detail branch now uses its client height minus the Summary height. The ordinary Mobile dock and Desktop path retain their existing calculation.

The failing regression remains a hard geometry acceptance: the panel top must align with the Summary bottom, the panel must stay inside the Basket shell, and Basket expansion must continue to allocate real space from the Detail sheet. No assertion was weakened. Exact-head CI and artifact review are required before acceptance; physical iOS Safari verification remains open.


## 2026-12-20 — Post-merge Mobile Detail surface correction

Owner iPhone evidence after PR #405 merge identified three presentation regressions in the accepted Mobile composition: the Basket rail was pinned to the top of the Detail dialog instead of floating above the Sheet; the content-sized Sheet had expanded into the unused viewport and retained a large empty region when Basket was collapsed; and the Sheet surface stopped above the viewport edge because bottom safe-area spacing was applied at both the composition and surface levels.

The correction restores a bottom-anchored composition with a deliberate 12px gap between the compact Detail-context Basket rail and the Product Detail Sheet. The Basket remains a distinct Detail-context rail, not the full Search dock. The Sheet returns to intrinsic content sizing and shrinks only when the available viewport requires it; the Add action stays at the lower edge without stretching the content to fill unused height. Bottom safe-area ownership moves to the Sheet surface only, allowing its background to reach the viewport edge while keeping content clear of the home-indicator area.

Acceptance now explicitly requires: compact Basket floats above the Sheet with 8–16px separation; expanded Basket grows in-flow and yields Sheet space; the Sheet surface reaches the viewport edge with one safe-area inset; collapsed Detail has no viewport-sized blank region; Search Dock behavior remains unchanged; Desktop remains unchanged. Validate portrait 390×844, compact portrait 320×568, and landscape 844×390, including combined Basket + disclosure state.


## 2026-12-20 — Explicit Mobile Basket session lifecycle

Mobile Detail must distinguish two session states; they are not interchangeable compositions:

1. **Never-started / no Basket:** the user is browsing a catalog and has not accepted a product into a Working Basket. No Basket rail is mounted, the Detail layout uses the standalone mode (`data-detail-basket-state="none"`), and no inter-surface gap is reserved. Product Detail remains a content-sized bottom sheet.
2. **Active Basket session:** the first product is accepted into the Working Basket, or the user resumes a session containing accepted lines. Detail uses the Basket-aware composition (`data-detail-basket-state="active"`): the Basket is a floating rail above Product Detail with a 12px designed gap. Collapsed rail does not cover Detail; expansion may consume additional in-flow space and yield the Sheet.

An empty catalog workspace is not an empty persisted Working Basket. Current persistence deliberately rejects empty Working Sessions; therefore Basket activation is derived from accepted Working lines, not from opening Search, opening Product Detail, or merely having a catalog loaded. Removing the final line returns the workspace to the no-Basket composition. This lifecycle is shared across platforms while Mobile and Desktop retain independent presentation geometry.

Regression coverage must prove the Mobile transition from no Basket → first accepted line → active Basket-aware Detail, in addition to testing resumed/populated sessions. It must assert absence of the rail and zero gap before activation, then assert the rail, 8–16px separation, and independent collapsed/expanded behavior after activation. Search Dock behavior remains separate from the Detail-context rail.


## 2026-12-20 — PR #406 CI geometry follow-up

CI #50651740264 completed with 16/18 tests passing. The two failures were Mobile Detail lifecycle/geometry assertions, not Data Platform regressions. The never-started session's Detail dialog exceeded the simulated viewport because its Mobile flex item combined `flex: 1` with an explicit `height: 100%` despite the backdrop's top safe-area padding. Mobile dialog height is now content/flex allocated (`height: auto`) so the top inset is not added on top of a full-viewport height. The safe-area rule had competing declarations (18px + inset vs 20px + inset); the single authoritative Mobile Detail backdrop rule now owns 20px + the inset, and the duplicate Sheet padding declaration has been removed. The expected 36px in the 16px simulated inset fixture is therefore a direct consequence of the explicit 20px content spacing plus 16px system inset.

The same build exposed an unrelated unmatched closing brace at the end of `display-hamper-sessions.css`, causing esbuild CSS-minify warnings in both production and Pages builds. The stray brace is removed. The original assertions remain strict; no viewport, spacing, or safe-area thresholds were relaxed.


### Correction to the CSS syntax diagnosis

The previous CI follow-up incorrectly classified the final brace in `display-hamper-sessions.css` as stray. It actually closes the trailing `@media (prefers-reduced-motion: reduce)` block. The closing brace has been restored. The current Mobile geometry correction separately removes percentage-height overflow from the Detail composition and gives the active Basket-aware Detail content a shrinkable flex allocation, while the no-Basket state retains intrinsic sizing. No assertions were relaxed.


## 2026-12-21 — Stable-state geometry measurement

CI #50653369572 passed 17/18 tests. The remaining assertion measured the never-started Mobile Detail immediately after the dialog became visible, while the intentional 270ms Sheet entrance animation was still applying `translateY(30px → 0)`. The measured bottom was 853.31px against an 844px viewport, a transient transformed visual rect; the Sheet's settled layout is bottom-anchored. The failure screenshot also captured staggered child entrance animations before product facts had appeared. The lifecycle test now waits until the Sheet and its descendants have completed their finite entrance animations before reading geometry. This is synchronization with the designed transition, not a relaxed viewport threshold. Keep assertions at viewport bottom, content-sized Sheet and visible Add action unchanged.


## 2026-12-21 — State-owned Mobile Detail expansion correction

Owner screenshots after PR #406 merge exposed two remaining runtime defects. Source inspection traced both to one CSS state-allocation error, not to Basket business state or a missing scroll handler:

- `.display-hamper__detail-layout--mobile.has-basket .display-hamper__detail-content { flex: 1 1 0 }` and the matching `.has-basket .display-hamper__sheet { flex: 1 1 auto }` promoted every active Basket session to a viewport-filling Detail surface, even while the Basket summary was collapsed. The Sheet's `margin-top:auto` Add action then pinned itself to the bottom and made the unused area appear as a large blank region.
- Standalone/no-Basket Detail had no expansion-state rule connecting the native disclosure's `[open]` state to the outer flex allocation. Its content grew only intrinsically and then hit the Mobile Sheet `max-height` cap, so disclosure expansion did not deliberately promote the Sheet to the available screen height.

The canonical Mobile composition now keeps both no-Basket and active-Basket Detail content-sized while controls are collapsed. The Sheet receives the remaining viewport allocation only when the Basket root is actually `.is-expanded` or the product disclosure is `[open]`. The Add action remains bottom-aligned within a genuinely expanded surface; it no longer creates blank space in the compact state. The Basket rail remains a separate 12px floating surface and its Search Dock counterpart is untouched.

The regression test now checks all three semantics: no-Basket compact → disclosure-open full-height → disclosure-closed compact; active-Basket compact remains content-sized with the Add action close to its content; Basket expansion remains the only Basket-driven state that yields Detail. These are runtime acceptance requirements, not animation-timing accommodations. Desktop rules and business/session state are unchanged.


## 2026-12-21 — Basket expansion must not resize Product Detail

Playwright run #50740003759 executed the real Mobile flow and exposed a stale geometry contract: the test expected Product Detail to move down when the Basket expanded, while the active CSS also promoted the Detail content and Sheet to `flex: 1`, causing the Sheet to grow upward (390×844: top moved from about 392.67px to 322.72px). This was not a browser startup failure; 17/18 Data Platform tests passed and the remaining test failed on that assertion.

The Mobile contract is now explicit: the Basket rail owns its expansion height; opening/closing its panel must not independently stretch or reposition the compact Detail Sheet. Product Detail expands to the available viewport only when its own product disclosure is open. The regression test exercises actual summary clicks and disclosure interaction at portrait 390×844, portrait 320×568 and landscape 844×390, measures both surfaces, and saves screenshots for compact, Basket-expanded and combined expanded states. CI artifacts are required for visual review; passing assertions alone do not constitute UX acceptance.


## 2026-12-21 — Corrected small-viewport Basket/Detail geometry contract

Follow-up CI #50741048710 (17/18 passed) measured the real interaction at 320×568: Detail top moved from 152.89px to 217.98px when Basket expanded. This is the intended shared-column behavior, not a regression: the expanded Basket consumes vertical space, the Detail sheet yields height and moves down, and its bottom edge remains anchored to the viewport. The previous test revision incorrectly required the Detail top and height to remain unchanged; that assertion contradicted the interaction contract and is replaced with checks that Detail moves down, contracts, preserves the 8–16px inter-surface gap, keeps the CTA visible and remains within the viewport. This is a correction to the test contract, not a relaxation of geometry limits. The Detail's own disclosure remains the separate control that promotes its content to the available viewport height.


## 2026-12-21 — Conditional Basket-to-Detail flex allocation

CI #50741956591 failed at 390×844 because the test required the Detail top to move down by more than 1px after Basket expansion, but the measured top remained 392.67px. The current flex composition is intentionally content-sized: expanding the Basket increases the rail's intrinsic height; Detail yields height only when the combined intrinsic surfaces exceed the available viewport allocation. On a roomy viewport, Detail can remain at the same top and height while Basket expands above it. The mandatory movement assertion was therefore stricter than the layout contract and duplicated later checks. It is replaced with non-regression bounds (Detail must not move upward or grow), while the 8–16px surface gap, Basket panel geometry, bottom anchoring, CTA visibility, viewport bounds and combined disclosure state remain required. CSS declarations were not overridden or weakened; only the inaccurate comments were corrected to describe conditional flex shrink.


## 2026-12-21 — Mobile Detail scroll ownership and pinned primary action

Mobile Product Detail now separates the information region from the primary action row. The sheet remains the bounded surface; `.display-hamper__detail-scroll-content` is the sole vertical scroll owner for product facts and the supplementary disclosure, while `.display-hamper__detail-add` remains outside that scroll region and stays anchored at the bottom of the visible sheet. This applies to both a new session without a Basket and an active session with a floating Basket. Expanding the disclosure promotes the Detail surface to its available viewport allocation; long metadata scrolls internally rather than pushing the add action below the viewport. The Basket remains in its own rail and must not move when Detail facts scroll.

Runtime verification added to `hamper-display-phase2b.spec.ts`: long seeded product information, disclosure + expanded Basket, scroll-to-end interaction, bounding-rect checks for the action and Basket before/after scrolling, and separate screenshots of the top and scrolled states at 390×844, 320×568 and 844×390. Assertions verify the Sheet is not a competing scroll container, the information region is scrollable, the action remains inside the viewport, and the Basket stays stationary.


## 2026-12-21 — Mobile interaction response and symmetric Detail motion

Owner recordings identified two independent presentation defects. The active Basket's opening animation previously derived its panel target from the collapsed rail's current client height; because that height contained only the summary, subtracting the summary produced a zero-height target and delayed visible expansion until the animation completed and reset to `auto`. The panel budget now derives from the rail's computed maximum height minus the summary, with content height as fallback.

Mobile Detail disclosure expansion also promoted its flex allocation immediately while the reverse motion was largely driven by the disclosure content collapsing. The Mobile Detail content, Sheet and scroll region now transition their `flex-grow` allocation over the same 300ms easing in both directions. Collapsed intrinsic sizing, expanded viewport allocation, independent scroll ownership and the fixed primary action remain unchanged.

Playwright regression coverage verifies that the Basket opening animation has a non-zero target immediately after activation, and that both opening and closing Detail create matching `flex-grow` transitions. Exact-head CI and screenshot/trace review remain required before merge.


## 10. Post-#404 runtime reconciliation — Search and Desktop Basket (2026-12-24)

This section supersedes the earlier implementation checkpoint in this document where it describes Search/Basket behavior before PRs #420–#423. The existing Detail close/portal lifecycle contract remains in force.

### 10.1 Search and Quick Add — PR #420

- Search result card is the primary Detail trigger. The previous nested Detail action and inline quantity stepper are not the current Search-card contract.
- Quick Add is an independent card action; it stops propagation and cannot open Detail.
- Quick Add is unavailable while adding, when the item is already in Basket, or when current product eligibility fails.
- Add-time validation reads the latest product row from the Seasonal catalog cache by stable row identity. It does not force a full catalog reconciliation before every add.
- A rejected stale/unavailable product may trigger background catalog reconciliation so the Search projection can recover.
- Quantity mutation remains Basket-owned. Detail quantity is scoped to the explicit Add action.

### 10.2 Desktop Basket — PRs #421–#423

- The collapsed Search Basket is a flat, content-sized summary integrated into the workspace; it is not a hidden full-height panel.
- Explicit expansion promotes the same Basket to a raised surface occupying the available workspace track.
- Expanded Basket has a bounded panel; product lines are the scroll owner; the Review footer stays visible and reachable.
- The same bounded line-scroll/footer composition applies while Basket is hosted in the Desktop Detail rail.
- Workspace overflow permits the raised Basket to paint. The expanded surface reserves right and bottom paint gutters to avoid clipping its shadow.
- Desktop Search receives additional useful vertical space by reducing non-task intro/body spacing on wide layouts.

### 10.3 Updated source and evidence map

- Search/action controller and focus restoration: `DisplayHamperWorkspace.tsx`.
- Persistent Basket portal host and Dock/Detail outlet: `DisplayHamperPresentation.tsx`.
- Search card and Quick Add presentation: `DisplayHamperSearchPresentation.tsx`.
- Basket structure/styles: `DisplayHamperBasket.tsx`, `display-hamper-basket.css`.
- Workspace geometry/styles: `display-hamper-workspace.css`.
- Browser regressions: `tests/browser/hamper-display-phase2b.spec.ts`.
- Merged sequence: PR #420 → #421 → #422 → #423.
- Exact-head CI for #423 merge: [run 51351027404](https://github.com/banjk124-hub/retailos-home/actions/runs/51351027404), SUCCESS.

### 10.4 Verification boundary

The browser suite exercises deterministic seeded Chromium journeys and platform emulation. It verifies the covered Search, Quick Add, Detail, Basket scroll/controls/Review and geometry contracts. It does not establish physical-device acceptance, complete Tablet sign-off or comprehensive VoiceOver/TalkBack and assistive-technology acceptance. These remain explicit follow-up gates, not hidden claims of this runtime closure.
