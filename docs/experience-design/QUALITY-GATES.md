# Experience Design Quality Gates

A feature is not complete because the UI looks polished, a mockup is approved or the build passes. Evaluate the gates independently. Scale test depth to risk, but report every relevant gate and its evidence.

## Gate 1 — Business and domain correctness

- [ ] Business outcome, user job, scope and non-goals are explicit.
- [ ] Rules, calculations, validation, permissions and status transitions match the owning domain contract.
- [ ] Displayed data is source-backed; freshness, completeness and uncertainty are truthful.
- [ ] Presentation does not fabricate business state or bypass domain ownership.
- [ ] Loading, empty, partial, stale, offline, conflict, permission, success and failure states are correct where relevant.
- [ ] Persistence, synchronization, audit/history, idempotency and recovery behavior remain correct.
- [ ] Protected contracts and existing consumers are unchanged or covered by an approved migration.

## Gate 2 — Task and workflow quality

- [ ] Primary task and next action are clear without requiring the user to understand internal system structure.
- [ ] The end-to-end journey is efficient; unnecessary steps, context switches and repeated entry are removed where safe.
- [ ] Frequent, repetitive, high-volume, bulk and time-sensitive operations are optimized.
- [ ] Decision points, handoffs, interruptions, resume behavior and error recovery are designed.
- [ ] Navigation, orientation, back/forward and return-to-task behavior are coherent.
- [ ] Important states and exceptions are represented—not only the happy path.
- [ ] Success/acceptance signals are observable and meaningful to the business.

## Gate 3 — Interaction and feedback quality

- [ ] Every important action has a clear affordance and an appropriate response.
- [ ] Loading, pending, success, warning, failure and disabled states are distinguishable.
- [ ] Validation is timely, specific and placed where it helps correction.
- [ ] Destructive/high-impact actions use proportionate safeguards; low-risk repetitive actions are not burdened by unnecessary confirmation.
- [ ] Undo, retry, cancel, escape and recovery are available where appropriate.
- [ ] Focus, keyboard, touch, gestures and pointer behavior are coherent for supported inputs.
- [ ] Motion is interruptible, meaningful, and does not delay feedback or trigger duplicate actions.
- [ ] Reduced-motion and no-motion alternatives preserve meaning and task completion.

## Gate 4 — Visual and content quality

- [ ] Hierarchy, grouping, density and visual emphasis match the task's priorities.
- [ ] Typography, color semantics, spacing, surfaces, imagery and iconography use existing foundations coherently.
- [ ] Feature-specific composition is deliberate; no generic card/dashboard template is imposed by default.
- [ ] Content is realistic, localized and understandable; units, dates, statuses and terminology are consistent.
- [ ] Visual artifacts include representative data density and meaningful non-happy-path states.
- [ ] Accessibility: contrast, text scaling, target size, semantic structure and screen-reader labels are addressed.

## Gate 5 — Architecture and platform feasibility

- [ ] Proposed behavior maps to actual component, route, state and domain ownership.
- [ ] Platform capability is distinguished from responsive presentation; Desktop, Tablet and Mobile are evaluated separately where relevant.
- [ ] Browser/API support, input/output devices, permissions and lifecycle are verified.
- [ ] Offline, snapshot/cache, synchronization, PWA and release contracts remain intact where relevant.
- [ ] No unnecessary dependency, service, parallel design system, duplicate component or architecture layer is introduced.
- [ ] Migration, existing consumers, rollback and regression impact are understood.

## Gate 6 — PCR-01 / data-to-experience continuity

- [ ] Canonical PCR-01 v1.1 was read and applied; it was not redefined in feature documentation.
- [ ] Last-known-good content remains usable during Snapshot refresh and feature computation.
- [ ] Background discovery, transfer, validation, Shared Cache commit and Feature Cache preparation remain silent; no employee-facing technical sync/loading/progress UI or acknowledgement is introduced.
- [ ] Data Platform emits reliable committed-data/version signals; the Feature owns its dataset selection, business calculations, derived cache and Working State.
- [ ] Feature-derived cache processing is app/session-scoped and independent of whether its route is mounted while the authenticated app runtime is active.
- [ ] The Feature persists the identity of its relevant source versions and calculation/schema version with the committed output; unchanged inputs are reused, changed inputs are processed once/idempotently, and output plus processed marker are verified before the marker advances.
- [ ] Startup, duplicate events and recovery reconcile source identity against the persisted processed identity; opening the app or screen does not cause unconditional recomputation or redundant writes.
- [ ] Active/dirty Working State is preserved; data refresh cannot overwrite in-progress employee work.
- [ ] If the Feature is open, changed business state updates all affected values, text, counts, controls, validation, selections and relevant alerts without resetting the active journey or silently rewriting employee intent.
- [ ] Business alerts are tied to concrete operational impact and relevant entity/task/device context, and are deduplicated across retries and startup reconciliation.
- [ ] Completed valid feature outputs can be replaced independently; unrelated outputs and UI regions are not reset.
- [ ] Presentation updates only affected content and does not replay the whole screen or animate merely because background work completed.
- [ ] First-use/no-cache, stale-but-usable, partial, failure, retry/resume and genuinely business-blocking cases are truthful.
- [ ] User-facing warnings are limited to concrete business impact; internal pipeline errors remain diagnostics.
- [ ] Snapshot/data lifecycle remains separate from application release consent, progress and activation.

## Gate 7 — Runtime and performance quality

- [ ] Implementation matches the approved experience and real data/state contracts.
- [ ] Key journeys, navigation, interactions, state transitions and recovery paths are exercised.
- [ ] Relevant viewports, browsers and platform variants are checked.
- [ ] Startup, input response, scrolling, animation and rendering remain acceptable on target devices.
- [ ] CPU/GPU, memory, bundle and animation costs are measured or explicitly marked as unmeasured where material.
- [ ] Expensive visual effects have a suitable lower-end/reduced-motion fallback.
- [ ] Tests/build/CI checks pass on the exact commit, or failures are reported.
- [ ] Browser verification and physical-device acceptance are reported separately.

## Gate 8 — Decision and documentation integrity

- [ ] Recommended direction and rationale are recorded.
- [ ] Alternatives are shown only when materially different product trade-offs exist.
- [ ] Owner feedback is reflected in the design; approval scope is explicit.
- [ ] Proposal, prototype, owner approval, implementation and verification statuses are not conflated.
- [ ] Feature Experience Record links the relevant source, artifacts, decisions and evidence.
- [ ] Canonical documents are updated only within their ownership; no duplicate authority is created.

## Evidence labels

Use precise labels:
- **Source-inspected** — relevant source and contracts were read.
- **Prototype-built** — an artifact exists; it may still be exploratory.
- **Owner-approved** — the owner explicitly approved a stated scope.
- **Implemented** — changes exist on the identified branch/commit.
- **Test-passed** — named automated/manual tests passed.
- **CI-passed** — CI passed for the identified commit.
- **Browser-verified** — the running browser experience was inspected.
- **Device-tested** — tested on a stated physical device/OS/browser.
- **Merged / Deployed** — the corresponding repository/release action actually occurred.

For every gate report **Pass**, **Partial**, **Not tested** or **Blocked**, with evidence and remaining gap. Never infer a pass from a source review, mockup, build or unrun test.