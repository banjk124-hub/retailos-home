# Feature Experience Record — <Feature ID>

**Status:** Draft | Proposed | Owner-approved | Implemented | Verified  
**Owner approval scope:** Not approved | Screen | Workflow | Feature | Product-wide  
**Last verified commit:** <SHA or not verified>

> Keep one feature-owned record. Use links to source, contracts, prototypes and evidence; do not duplicate their contents.

## 1. Business frame
- User/business problem:
- Primary user job:
- Desired operational outcome / success signal:
- Scope:
- Non-goals / adjacent opportunities:
- Business rules and protected contracts:

## 2. User and operating context
- User roles, expertise and task frequency/volume:
- Work environment, time pressure and operational stakes:
- Devices, input/output and interruptions:
- Connectivity, offline needs and shared-device context:
- Accessibility, localization and privacy considerations:

## 3. Current-state evidence
- Existing journey, route, source files and runtime references:
- Data sources, authority, freshness, permissions and lifecycle:
- Current steps/friction/context switching:
- Failure, conflict, interruption and recovery paths:
- Verified facts:
- Assumptions / unknowns / focused questions:

## 4. Opportunity and requirements
- Required behavior:
- Highest-value friction to remove:
- Proactive opportunities:
- Edge cases and exception paths:
- Optional follow-ups / explicitly out of scope:
- Acceptance signals:

## 5. Proposed experience model
- Recommended direction and rationale:
- End-to-end user journey:
- Information architecture / content hierarchy:
- Workflow sequence, branches and handoffs:
- Page / Tab / View / Overlay map, navigation/back semantics and state retention:
- Entry/exit triggers and return-to-context/focus behavior:
- Element inventory with stable keys, owners, geometry and layering:
- Primary interactions and action-response behavior:
- Component state/feedback matrix (pressed, focus, selected, pending, success, error, etc.):
- Per-element choreography/timeline (trigger, enter/exit, timing, interruption, reduced motion):
- Engine ownership/technology combination and element-property handoff:
- Empty/loading/partial/stale/offline/permission/conflict/error/success behavior:
- Desktop / Tablet / Mobile capability and presentation differences:

## 6. Visual, content and motion direction
- Composition, hierarchy and information density:
- Typography, color semantics, imagery, iconography, surfaces and depth:
- Content/labels/status language and realistic sample data:
- Motion/transition intent and affected states:
- Timing, interruption and reduced-motion behavior:
- Existing DS/PS/PCR/pattern foundations reused, extended or deliberately bypassed:
- Feature-specific patterns/techniques and why they fit:
- Implementation engine selection and constraints, if material:

## 7. Visual evidence and owner decisions
- Artifact type: annotated mockup | interaction map | clickable prototype | running prototype | comparison
- Artifact links and what each is intended to validate:
- Alternatives shown and material trade-offs (if any):
- Owner feedback in plain language:
- Changes made in response:
- Decision status and explicit approval scope:
- Unresolved owner decision, if any:

## 8. Feasibility and impact
- React/component/route/state ownership:
- Domain/data/API/persistence contracts:
- PCR-01 v1.2 application and any justified feature-specific interpretation:
- Last-known-good cache used at entry / first-use behavior:
- Background refresh/computation and committed change/version signal:
- Route-independent app/session-scoped Feature consumer while the screen is not mounted:
- Stable processed-input identity (dataset versions + relevant calculation/schema version) and startup reconciliation:
- Idempotency, atomic output/processed-marker commit, failure retry and last-known-good retention:
- Feature-owned datasets, calculations, Feature Cache and Working State:
- Affected outputs/regions and independent replacement behavior:
- PCR-01 continuity: silent processing, no blocking/progress UI, preserve Working State, localized reveal/update:
- Business-impact warning conditions vs internal diagnostics:
- Offline/snapshot/cache/sync implications:
- Platform/browser/device capability:
- Accessibility/localization implications:
- Performance/bundle/CPU/GPU/memory implications:
- Dependencies, migration, affected consumers and rollback:
- Risks and mitigations:

## 9. Implementation and verification
- Implemented scope and branch/commit:
- Tests/build/CI and exact results:
- Browser/viewport/platform verification:
- Physical-device verification and device details:
- Business correctness gate:
- Workflow/interaction gate:
- Visual/accessibility gate:
- Architecture/platform gate:
- Runtime/performance gate:
- Known gaps, unverified paths and follow-up work:

## 10. Change history
- Date / commit:
- Decision or feedback:
- What changed:
- Why:
- Superseded decision or compatibility note: