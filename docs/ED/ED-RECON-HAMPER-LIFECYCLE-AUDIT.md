# ED-RECON — Hamper Detail / Basket Lifecycle Audit

- Status: Reconnaissance complete; implementation changes intentionally not started.
- Baseline: repository default branch `main` at audit branch creation.
- Audit branch: `audit/ed-recon-hamper-lifecycle`
- Scope: Product Detail, Basket, Review, Scanner, modal close paths, platform presentation boundaries, motion ownership, and regression validation.
- Production/business logic is out of scope for this audit.

## 1. Executive findings

The current implementation has a lifecycle and transition-ownership problem, not merely a styling defect.

### P0 — Basket changes React parent when Detail opens

Evidence:
- `DisplayHamperWorkspace.tsx` constructs one `basketElement` containing `<DisplayHamperBasket />`.
- `DisplayHamperPresentation.tsx` renders it as `{!detail && basketElement}` inside `.display-hamper__body`.
- When Detail is active, the same node is instead passed into `DisplayHamperDetailPresentation` and rendered inside `.display-hamper__detail-basket-rail`.
- These are different parent positions in the React tree. The Basket is therefore removed from one subtree and inserted into another; React does not preserve the component instance across that move.

Consequences:
- Basket mount effects run again when it enters Detail context.
- `DisplayHamperBasket.tsx` has a mount-time `useLayoutEffect` that animates the entire dock from opacity 0 / translateY(14px) / scale(.985).
- Its local refs and animation state are recreated: active panel animation, previous expanded snapshot, previous line snapshot, previous total snapshot, and drag state.
- A transition can visually resemble a flash/remount, and Basket may not retain an in-flight interaction or animation when its parent changes.

This is a structural defect. Do not attempt to conceal it with CSS or another fade.

### P0 — Detail has multiple competing close coordinators

Evidence:
- `DisplayHamperPresentation.tsx` defines `requestDetailClose()`. It sets `data-detail-closing`, makes the dialog inert/hidden, captures and cancels child animations, then animates dialog and backdrop for 210ms.
- After that animation completes, it calls `closeProductDetail(true)`.
- `DisplayHamperWorkspace.tsx` implements `closeProductDetail()` and independently animates the same backdrop and dialog again (180ms / 210ms) before clearing Detail state.
- The Escape key handler in Workspace calls `closeProductDetail(true)` directly, bypassing `requestDetailClose()`.
- The Detail close button and backdrop call the Presentation-level `requestDetailClose()`.

Consequences:
- Close button/backdrop and Escape have different transition paths.
- The button/backdrop path performs a second exit animation after the first exit animation has completed.
- The two guards (`detailExitInFlightRef` and `detailClosingRef`) are separate and do not represent one shared transition state.
- An Escape or repeated trigger during the first exit can enter a competing close path.
- `data-detail-closing` is not consistently applied to the Escape path.

This is a strong code-level explanation for close-trigger-dependent flashes and inconsistent exit motion on both platforms.

### P1 — Basket geometry and interaction are coupled to Detail context class toggling

Evidence:
- Basket root class changes between `is-detail-context` and dock mode based on `detailOpen`.
- CSS changes position, flex sizing, max-height, border, radius, and mobile composition order for `.is-detail-context`.
- Mobile Detail uses a dedicated rail and `column-reverse` composition; Desktop keeps Summary followed by Panel in its own rail.
- The panel animation measures `dock.maxHeight`, summary height, and scrollHeight, then animates panel height. In Detail context, the available height calculation can be based on a different containing block and max-height rule than in workspace dock context.

Consequences:
- Changing context changes the geometry model while the same expanded state may be restored.
- If the Basket is remounted, its panel height/opacity initialization is reset and a new animation starts against the new geometry.
- A Basket rail can be visually displaced or become difficult to hit if the parent composition is not in its settled layout while the panel is measuring/animating.

The exact cause of the reported upward jump / dead click must be confirmed with browser traces and geometry snapshots after the lifecycle defect is isolated. Do not claim this is solely a CSS issue yet.

### P1 — Mobile/Desktop are named as separate entry points, but most rendering remains shared

Evidence:
- `DisplayHamperDesktopPresentation` and `DisplayHamperMobilePresentation` both call `DisplayHamperExperienceView`.
- `DisplayHamperDetailPresentation` shares one content slot and one wrapper, selecting different classes/rail order based on platform.
- Basket itself shares one component and interaction implementation; only its outer DOM differs for Mobile.
- CSS contains platform-specific rules, but several generic rules still own Detail-context geometry and motion.

Consequence:
- The platform boundary is currently a partial layout variant, not two independently testable presentation systems.
- Mobile behavior must not be inferred from Desktop or vice versa.
- A full rewrite into two independent business controllers is not justified; preserve one business state/controller and introduce explicit platform presentation adapters.

### P2 — Motion has no single ownership contract

Evidence:
- Detail close motion is authored in both Presentation and Workspace.
- Basket mount, expand/collapse, line-add, quantity, price, and total motion are authored inside Basket with Web Animations API.
- Product result and Detail data-change motion are authored in Workspace.
- Initial Detail element motion is authored in CSS keyframes.
- Sheet/backdrop layout transitions are authored in CSS.
- Closing cancels descendant animations by querying the DOM subtree, without a typed registry of which element/engine owns each animation.

Consequences:
- CSS animation, CSS transition, and Web Animations API can target overlapping properties.
- Motion may be cancelled or committed at the wrong phase.
- Data motion is mostly generic fade/translate/scale rather than semantic interpolation or state-specific transitions.
- The stock halo keyframe produces a box-like signal; it is not an adequate availability language.

## 2. Current state inventory

### Product Detail

| State | Current representation | Required invariant |
|---|---|---|
| Closed | `detail === null` | No Detail surface or stale hit target remains |
| Opening / entering | Detail rendered when product selected; CSS surface rules apply | Sheet transition owns the surface; data motion waits for settle |
| Settled | `detail !== null`, no closing marker | Detail is interactive and focus is inside |
| Disclosure expanded | Native `details[open]` affects Mobile Dense composition | Content and Basket follow the agreed Dense order |
| Review covered | `reviewOpen` and Detail becomes inert/covered | Review is top modal; Detail state remains intact |
| Closing | `data-detail-closing` only on one close path | One coordinator; lock interaction; one exit sequence |
| Unmounted | `setDetail(null)` | Only after exit completion or reduced-motion immediate completion |

### Basket

| State | Current representation | Required invariant |
|---|---|---|
| Absent | `lines.length === 0` renders null | No empty dock; no stale rail |
| Docked / collapsed | `!detail && basketElement`, `expanded=false` | Workspace dock owns geometry and hit area |
| Docked / expanded | `is-expanded`, panel height animation | Summary remains usable; panel is scrollable |
| Detail / collapsed | `detailOpen=true`, rail parent, `is-detail-context` | Same component instance and data; rail geometry is stable |
| Detail / expanded | `is-detail-context is-expanded` | Expansion follows platform-specific composition; no displacement of unrelated content |
| Dense | Mobile expanded Basket + open Detail Disclosure | Detail content precedes Basket; whole composition scrolls by explicit rule |
| Review covered | Review modal active | Basket and Detail remain unchanged behind modal |
| Returning to dock | Detail clears; Basket returns to workspace host | No remount flash; prior expanded state restored only when policy says so |

### Other overlays

- Review: nested over Detail; Detail becomes inert while review is open.
- Session switcher and exit prompt: separate modal/exit guard path.
- Scanner: topmost camera modal; Escape ownership intentionally suppresses Basket collapse while scanner is open.
- Journey exit guard: blocks navigation while Detail/review/scanner/decision overlays are active and protects Working State persistence.

## 3. Close-path matrix

| Trigger | Current path | Audit result |
|---|---|---|
| Detail close button | `requestDetailClose → closeProductDetail` | Double exit animation |
| Backdrop click | `requestDetailClose → closeProductDetail` | Double exit animation |
| Escape | Workspace modal listener → `closeProductDetail` | Different exit path; no shared closing marker |
| Add to Basket | `addToHamper → closeProductDetail(false)` | Business action + close animation; must preserve accepted feedback and not restore expanded Basket |
| Programmatic close / parent exit | Workspace state path | Must be normalized through the same coordinator |
| Repeated close trigger | Two independent refs | Race/re-entry risk |

## 4. Root-cause hypotheses and confidence

1. Basket flash on Detail open/close: **High confidence** — React parent relocation remounts Basket and replays mount animation.
2. Detail close flash: **High confidence** — two exit coordinators, including sequential double animation and divergent Escape handling.
3. Basket pushed upward / unresponsive after transition: **Medium confidence** — parent relocation plus context geometry and panel measurement race are credible; must reproduce in browser before assigning a single root cause.
4. Generic/box-like Detail motion: **High confidence** — stock halo keyframe plus generic mount keyframes and distributed animation ownership.
5. Desktop occurrence: **Not yet established** — same close coordinator is shared, so code-level risk exists; no current Desktop video/trace evidence is available.

## 5. Target architecture

### Ownership boundaries

- **Workspace Controller:** business state only (lines, quantity, price, stock, session, commit/collection state).
- **Presentation State:** selected platform, Detail lifecycle, Basket context, expanded/collapsed, Dense/Compact, modal stack.
- **Transition Coordinator:** the only owner of Detail open/close and context handoff lifecycle.
- **Basket Host:** one stable React ownership location for Basket; context changes must not move the component to a different parent.
- **Platform Adapters:** separate Mobile and Desktop composition and geometry; share typed business props, not layout assumptions.
- **Motion Registry / Tokens:** duration, easing, distance, reduced-motion policy and per-element property ownership.
- **Data Motion:** semantic transitions for price, promotion, stock, quantity, and total, only when those values actually change.

### Non-negotiable constraints

- Do not change add, quantity, pricing, stock reconciliation, collection resolution, Working State persistence, Review or Commit business semantics.
- Do not create a second Basket business controller or duplicate lines state for Mobile/Desktop.
- Do not use CSS overrides as a substitute for stable React ownership.
- Do not run two engines on the same property of the same element at the same time.
- Bottom Sheet surface transition must settle before Detail data motion begins.
- Close must be idempotent: one request, one exit sequence, one state commit, one focus restoration.
- Preserve Reduced Motion and keyboard/pointer accessibility.
- No automatic Basket expansion/collapse except where existing business interaction rules explicitly require it.

## 6. Implementation sequence

### ED-RECON-01 — Baseline and reproduction
- Record the exact main SHA and current CI status.
- Add browser instrumentation for mount/unmount, active animations, transition state, and geometry.
- Reproduce Mobile portrait, Mobile landscape, and Desktop close/open/expand paths.
- Capture traces for close button, backdrop, Escape, and Add-to-Basket close.

### ED-RECON-02 — Stable Basket ownership
- Introduce a stable Basket host rendered once within the workspace presentation shell.
- Change only the host's presentation context/slot; do not relocate the Basket component across React parents.
- Verify mount count remains constant from dock → Detail → dock.
- Verify panel state, focus, pointer events, and line data survive context handoff.

### ED-RECON-03 — Single Detail transition lifecycle
- Move all close triggers to one coordinator.
- Remove the duplicate animation from either Presentation or Workspace; only the coordinator may animate the surface.
- Track explicit states: closed, opening, open, closing.
- Ignore or safely coalesce repeated close requests.
- Commit `detail=null` only once after exit completion; reduced-motion path commits immediately.
- Restore focus exactly once.

### ED-RECON-04 — Platform presentation separation
- Keep the business controller shared.
- Separate Mobile and Desktop layout composition and validation.
- Mobile: rail, sheet, Dense/Compact and safe-area behavior.
- Desktop: workspace/detail arrangement, independent Basket geometry and interaction.
- Tablet/diagnostic platform remains review-required.

### ED-RECON-05 — Semantic motion
- Remove the stock square/halo treatment.
- Define motion tokens and property ownership.
- Surface enter/exit first; semantic data motion after sheet settle.
- Use numeric interpolation for price/total where appropriate; availability uses clear semantic state change without layout shift.
- Respect reduced motion and cancel stale animations deterministically.

### ED-RECON-06 — Regression gate
- Add lifecycle tests (mount count and transition idempotency).
- Add close-path matrix tests.
- Add Mobile and Desktop interaction tests separately.
- Add visual/geometry snapshots at stable and in-flight transition checkpoints.
- Run full CI; do not merge on partial green.

## 7. Validation matrix

| Scenario | Mobile portrait | Mobile landscape | Desktop |
|---|---:|---:|---:|
| Detail open with empty Basket | Required | Required | Required |
| Detail close button | Required | Required | Required |
| Backdrop close | Required | Required | Required |
| Escape close | Required | Required | Required |
| Detail open with Basket collapsed | Required | Required | Required |
| Detail close with Basket collapsed | Required | Required | Required |
| Detail open with Basket expanded | Required | Required | Required |
| Detail close with Basket expanded | Required | Required | Required |
| Basket click during transition | Required | Required | Required |
| Add-to-Basket and automatic close | Required | Required | Required |
| Review open/close over Detail | Required | Required | Required |
| Disclosure + Basket Dense state | Required | Required | Not applicable unless Desktop supports it |
| Rapid repeated close triggers | Required | Required | Required |
| Reduced Motion | Required | Required | Required |
| Focus restoration / keyboard / pointer | Required | Required | Required |
| Working State and line data preserved | Required | Required | Required |

## 8. Exit criteria for ED-RECON

- [ ] Baseline commit and branch recorded.
- [ ] Basket mount count remains stable across context changes.
- [ ] Every close trigger uses the same idempotent coordinator.
- [ ] No second exit animation is executed.
- [ ] Mobile and Desktop have separate composition/validation evidence.
- [ ] Basket remains visible, positioned, and interactive during/after transitions.
- [ ] Business state and Working State remain unchanged.
- [ ] All required browser tests and CI pass.

## 9. Explicitly not done in this reconnaissance commit

- No production CSS or component behavior changed.
- No business logic or Working State behavior changed.
- No motion redesign shipped.
- No claim is made that Desktop has reproduced the video defect.
- No claim is made that the Basket upward displacement is fully root-caused without browser reproduction.

This document is an audit baseline and implementation contract, not a declaration that the UI/UX defects are fixed.
