# AI handoff — RetailOS

**Repository:** `banjk124-hub/retailos-home`  
**Verified main baseline:** `cc0b4dcfc44db44084ea06d85238f67fabdda1f2`  
**Latest merged runtime work:** JRN-06C, PR #240 follow-up correction; direction/layer PR #239 also merged.  
**Exact-head verification:** CI run `46226135480` passed on PR head `f599047666f4d949482ba8d37fad53cb561acbaf`; Playwright 24/24.  
**Next phase:** JRN-06D — Integration & Regression.  
**Current documentation branch:** `docs/jrn-06c-closeout-final` (documentation-only).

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

## Next work — JRN-06D through JRN-06E

Canonical scope: [JRN_06_SYSTEM_JOURNEY_ROADMAP.md](./JRN_06_SYSTEM_JOURNEY_ROADMAP.md).

| Phase | Work | Gate |
|---|---|---|
| JRN-06A | Source audit of JRN-03C, JRN-05B, JRN-05C and Overlay | **Complete**; report: `JRN_06A_SOURCE_AUDIT.md` |
| JRN-06B | Unified Exit Confirmation | **Complete / merged PR #237**; System-owned dialog, same-transaction continuation, external-exit handshake; CI 24/24 |
| JRN-06C | Journey Direction & Motion | **Complete / merged PRs #239 and #240**; Back layering corrected, directional edge smear, Reduced Motion no-smear; final CI 24/24 |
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
- `UI_OVERLAY_ARCHITECTURE.md`: existing overlay/scroll-lock architecture plus the JRN-06B System-owned exit dialog integration.
- `INDEX.md`: selective documentation entry point.

Merge, deployment and production transfer remain separate approval gates. Browser CI does not certify physical devices.


### JRN-06A–JRN-06C closeout

JRN-06A audit: [JRN_06A_SOURCE_AUDIT.md](./JRN_06A_SOURCE_AUDIT.md). JRN-06B implementation: [JRN_06B_IMPLEMENTATION.md](./JRN_06B_IMPLEMENTATION.md). JRN-06C audit/implementation: [JRN_06C_AUDIT_IMPLEMENTATION.md](./JRN_06C_AUDIT_IMPLEMENTATION.md). Final JRN-06C code is merged via PR #239 (`17036f3794b331b9c829cd65346cfcc39b53d9d4`) plus PR #240 (`cc0b4dcfc44db44084ea06d85238f67fabdda1f2`). Exact-head CI run `46226135480` passed with Playwright 24/24. Forward Push keeps incoming above outgoing; Back Pop puts outgoing above incoming so the previous Page is revealed beneath it; Replace remains neutral. Motion smear is a narrow gradient pseudo-element, not a full-page filter; Reduced Motion removes it. Physical iOS Safari / Android Chrome and low-end frame-time acceptance remain unverified. **Next: JRN-06D — Integration & Regression.**
