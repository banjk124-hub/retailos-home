# Experience Design Quality Gates

A feature is not complete because its UI looks polished or its build passes. Evaluate four independent gates and report evidence for each.

## Gate 1 — Business correctness

- [ ] Business outcome and scope are explicit.
- [ ] Rules, permissions, validation and calculations match the owning domain contract.
- [ ] Data shown is source-backed and its freshness/availability is truthful.
- [ ] Loading, empty, partial, stale, offline, conflict and failure states are handled where relevant.
- [ ] Persistence, synchronization, audit/history and recovery behavior remain correct.
- [ ] No unapproved change to protected contracts.

## Gate 2 — Experience quality

- [ ] The primary task is obvious and can be completed efficiently.
- [ ] Information hierarchy and navigation fit the actual workflow.
- [ ] Frequent actions, interruptions, bulk/repetitive work and recovery are considered.
- [ ] Interactions have clear affordance, feedback and state continuity.
- [ ] Feature composition is justified by its own semantics; no forced generic template.
- [ ] Desktop, Tablet and Mobile capability/presentation are checked according to the platform matrix.
- [ ] Vietnamese content, accessibility and discoverability are considered.

## Gate 3 — Design quality

- [ ] Visual hierarchy, typography, spacing, density, color and surface use the existing design foundations coherently.
- [ ] Feature-specific visual/interaction decisions are deliberate and documented.
- [ ] Motion serves orientation, continuity, explanation or feedback—not decoration alone.
- [ ] Reduced-motion behavior preserves meaning and task completion.
- [ ] Focus, keyboard, touch targets, contrast and screen-reader semantics are addressed.
- [ ] Visual artifacts use realistic content and representative states.
- [ ] No duplicate token, component, navigation, motion or lifecycle system is introduced without an approved reason.

## Gate 4 — Runtime and engineering quality

- [ ] Implementation matches the approved experience specification.
- [ ] Real data, state ownership, error handling and lifecycle are verified.
- [ ] Relevant browser/viewport and platform paths are exercised.
- [ ] Key interaction, navigation, transition and recovery paths are tested.
- [ ] Performance is acceptable on target and lower-end devices; expensive effects have a fallback.
- [ ] Offline/PWA behavior and update/release contracts remain intact where relevant.
- [ ] Relevant tests/build/CI checks pass on the exact commit, or failures are explicitly reported.
- [ ] Browser verification and physical-device acceptance are reported separately.

## Evidence labels

Use precise labels: **Source-inspected**, **Test-passed**, **CI-passed**, **Browser-verified**, **Device-tested**, **Owner-approved**, **Implemented**, **Merged** and **Deployed**. These are not interchangeable.

For each gate, report **Pass**, **Partial**, **Not tested** or **Blocked**, with the evidence and remaining gap. Do not infer a pass from an unrun check.
