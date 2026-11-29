# AI handoff — RetailOS

**Repository:** `banjk124-hub/retailos-home`  
**Verified main baseline:** `a7d59a00d7560f0cec40055e4e670c0283561430`  
**Latest merged runtime work:** JRN-05C, PR #232.  
**Exact-head verification:** CI #2267 / run `46214500289` passed on PR head `1ad5895b76bcf6485601c48471c14447da080bc2`; Playwright 24/24.  
**Next phase:** JRN-06B — Unified Exit Confirmation (JRN-06A audit complete).  
**Current documentation branch:** `docs/jrn-06-journey-roadmap` (documentation-only).

## Owner direction and architecture invariants

- Pages own their business data, workflow state and business logic.
- System owns navigation policy/orchestration, shared exit-confirmation presentation and Page transition motion.
- A Page supplies its exit-safety decision through the existing Page/Journey contract; do not create a second dirty-state registry or Page-owned global overlay/navigation mechanism.
- New system mechanisms must replace superseded mechanisms, migrate consumers and remove duplicate active paths. One responsibility must have one authoritative owner/source of truth.
- ALLOW means immediate navigation with no overlay, artificial loading frame or avoidable async pause. CONFIRM opens the shared System confirmation. BLOCK is a distinct safety outcome and must not be converted into a discard prompt.
- Stay closes the confirmation and preserves the source Page/data/workflow. Confirm closes it and resumes the original navigation transaction exactly once.
- Keep App authentication/session ownership separate from the authenticated Page stack. JRN-06A confirmed that App-owned Logout currently bypasses Journey; JRN-06B must add the external-exit handshake while App retains session/logout ownership.
- Do not add Page Snapshot/Restore, keep-alive, router, global business store, backend or second motion framework without a separately approved contract.

## Verified Journey baseline

JRN-01 through JRN-03D core ownership/lifecycle work is merged. JRN-05B established the lifecycle contract. JRN-05C is merged in PR #232 at `a7d59a00d7560f0cec40055e4e670c0283561430`.

JRN-05C implemented:
- JourneyController prepare/transition/complete/abort transaction; committed stack remains stable until host acknowledgement.
- Page-instance-scoped Exit Guard and Shell navigation registration; outgoing ownership remains authoritative until commit.
- ActivePageHost source/target retention, lazy readiness, directional Enter/Exit, bounded completion and failure/timeout abort recovery.
- Keyed Page instance promotion; Home activation/scroll restoration deferred until commit.
- Full-motion Page handoff 260 ms; Reduced Motion opacity-only 180 ms.
- Logout remains Home-only and App-owned; no Exit Guard was added. App/CSS timing aligned to 360/180 ms.
- Exact-head CI #2267 passed, Playwright 24/24. Physical iOS Safari and Android Chrome acceptance remains unverified.

Canonical implementation report: [JRN_05C_RUNTIME_LIFECYCLE_IMPLEMENTATION.md](./JRN_05C_RUNTIME_LIFECYCLE_IMPLEMENTATION.md). The JRN-05B contract remains historical design evidence, with implementation outcomes recorded in its findings and JRN-05C report.

## Next work — JRN-06B through JRN-06E

Canonical scope: [JRN_06_SYSTEM_JOURNEY_ROADMAP.md](./JRN_06_SYSTEM_JOURNEY_ROADMAP.md).

| Phase | Work | Gate |
|---|---|---|
| JRN-06A | Source audit of JRN-03C, JRN-05B, JRN-05C and Overlay | **Complete**; report: `JRN_06A_SOURCE_AUDIT.md` |
| JRN-06B | Unified Exit Confirmation | One System overlay; immediate no-dirty path; Stay preserves source; Confirm resumes original transaction |
| JRN-06C | Journey Direction & Motion | Correct source/destination and Enter/Exit choreography, including Motion Blur |
| JRN-06D | Integration & Regression | Back, shortcut, push, pop, replace, abort, confirm and stay verified |
| JRN-06E | System Contract & Documentation | Future Pages inherit system behavior; docs/tests stay synchronized |

### JRN-06A audit targets

1. `JRN_03C_STOCKTAKE_IMPORT_PAGE.md` and its actual coordinator/guard/confirmation source.
2. `JRN_05B_PAGE_TRANSITION_LIFECYCLE_CONTRACT.md` and its findings superseded/resolved by JRN-05C.
3. `JRN_05C_RUNTIME_LIFECYCLE_IMPLEMENTATION.md`, JourneyController, ActivePageHost and Shell registration code.
4. `UI_OVERLAY_ARCHITECTURE.md` plus actual shared/feature overlay implementations and tests.
5. All navigation entry/exit paths and existing feature confirmation prompts that may duplicate the future global exit confirmation.

Classify findings Existing / Missing / Duplicate / Conflict / Unverified. Cite exact files, symbols and tests. Do not infer runtime behavior from documentation alone. Do not implement during JRN-06A.

## Documentation authority

- `IMPLEMENTATION_STATUS.md`: verified repository/implementation state.
- `ROADMAP.md`: workstream order, dependencies and completion gates.
- `EXPERIENCE_SYSTEM_SPEC.md`: canonical Journey/Shell/Page architecture.
- `JRN_06_SYSTEM_JOURNEY_ROADMAP.md`: owner-approved JRN-06 phase contract and acceptance criteria.
- `UI_OVERLAY_ARCHITECTURE.md`: existing overlay/scroll-lock architecture to audit, not assumed to be the new unified exit overlay.
- `INDEX.md`: selective documentation entry point.

Merge, deployment and production transfer remain separate approval gates. Browser CI does not certify physical devices.


### JRN-06A audit result

Read [JRN_06A_SOURCE_AUDIT.md](./JRN_06A_SOURCE_AUDIT.md) before JRN-06B implementation. The existing Journey transaction and Page-instance Guard registry are retained. The missing seam is System-owned confirmation continuation: current Guard confirm results are rejected by the controller, while Stocktake and Import call separate native window.confirm() prompts. Keep feature dirty-state ownership, operation waiters, business confirmations, PWA blockers and the shared body-scroll-lock service. App-owned Logout must enter through an external-exit handshake without moving auth/session ownership out of App. Page transition lifecycle already exists; Page-level Motion Blur does not. No runtime changes were made in JRN-06A.
