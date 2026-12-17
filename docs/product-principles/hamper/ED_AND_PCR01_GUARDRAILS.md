# Product design guardrails — experience and data continuity

**Purpose:** Preserve accepted design and data-continuity constraints for a future product design exercise. This is a principles-only reference. It is not an implementation map, current feature description, data model, schema, API contract or deployment plan.

## Experience Design guardrails

- Start from the employee's real task, business context and completion criteria; do not start by restyling the previous screen.
- Define the complete journey: entry, landing, navigation, task surfaces, back/exit behavior, interruption and return.
- Treat Page, Tab, View and Overlay as explicit experience contexts with clear ownership and transition semantics.
- Establish information hierarchy around the decision the employee must make. Product identity, price, quantity, stock, customer or operational context must be legible when relevant to the task.
- Specify interaction feedback for idle, focus, pressed, selected, disabled, pending, success, error and conflict states where applicable.
- Design Mobile, Tablet and Desktop as real operating contexts. Do not assume one layout scaled across all devices or require feature parity without a business reason.
- Motion must communicate hierarchy, causality or state change. Define triggers, timing, easing, direction, interruption, cancellation, reverse/settle and cleanup; do not add motion decoratively.
- Enter and exit transitions must be coherent in both directions. Motion must not block task completion, scanner/camera work, typing, scrolling or navigation.
- Respect keyboard interaction, focus ownership/restoration, screen-reader semantics, touch targets and reduced-motion preferences.
- Validate actual runtime geometry, occlusion, scroll, focus, state continuity and interruption behavior; screenshots alone do not prove acceptance.

## PCR-01 data continuity guardrails

- Render only data with a valid source and a successfully validated/committed output.
- Prefer last-known-good local content over blank/loading-first experiences when valid cached data exists.
- Snapshot transfer, background parsing, cache refresh, reconciliation and retry remain silent to employees during ordinary operation.
- Do not require staff to press Sync, wait for progress, acknowledge technical processing or interpret infrastructure errors.
- Keep employee-entered work and active task state separate from source refresh. A newer snapshot must not silently overwrite or discard in-progress intent.
- Commit a complete, verified output together with its processed-input identity. Never advance the processed marker before the output is durably committed and verified.
- Recompute and update only the outputs and screen regions affected by changed inputs. Avoid whole-page reset, unconditional recomputation and duplicate writes.
- If new source truth makes an active operation unsafe or unavailable, show the concrete business consequence and next action. Do not silently mutate the employee's intent.
- On processing failure, preserve the prior valid output and recover from the next valid event/startup/foreground opportunity; do not present partial output as current.
- Data arrival must not control the experience timeline. ED owns navigation and motion intent; PCR-01 owns data validity, timing and continuity.

## Separation of responsibilities

ED and PCR-01 are applied together but are not interchangeable:
- ED defines the complete employee experience, including journey, layout, interaction, feedback, accessibility and motion.
- PCR-01 governs the truthfulness and continuity of data-backed content.
- Neither standard prescribes a particular database, RPC, cloud provider, cache schema, UI component tree or feature runtime architecture.

**Future-use rule:** Re-discover the business workflow and make new architecture decisions from evidence. Use this document only as a review checklist for the experience and data-continuity properties above.
