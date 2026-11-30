# JRN-06 — Unified System Journey, Exit Confirmation & Motion

**Status:** JRN-06A–JRN-06D are complete on `main`. JRN-06D integration regression merged via PR #256 at `7e4e0d11fc3abdb5995fdde050eb407e95031197`; exact-head CI #2359 passed on `c865ef60c587acf7caadc929081901efe1fcb09a`, followed by main CI #2360 and Pages deployment #248 success. **Next: JRN-06E — System Contract & Documentation.**  
**Verified main baseline:** JRN-06C final low-cost motion correction merge `cc0b4dcfc44db44084ea06d85238f67fabdda1f2` (PR #240); initial direction/layer correction PR #239 merged at `17036f3794b331b9c829cd65346cfcc39b53d9d4`.  
**Exact-head CI:** run `46226135480` passed on PR head `f599047666f4d949482ba8d37fad53cb561acbaf`, including Preflight, production/Pages builds, bundle comparison and Playwright 24/24.  
**Scope:** System-level navigation exit policy, shared exit confirmation, Page transition direction/motion, cross-entry integration, and future Page onboarding contract.  
**Remaining acceptance:** physical iOS Safari / Android Chrome and low-end device frame-time profiling remain unverified.

## 1. Owner-approved architecture principle

**Pages own their data and business logic. The System owns navigation rules, exit-confirmation orchestration, and transition presentation/motion.**

- A Page/feature remains the source of truth for its business data and knows whether its current workflow has work that requires protection before exit.
- The System owns the navigation transaction, the decision flow (ALLOW, CONFIRM, BLOCK), the shared confirmation surface, and the transition lifecycle.
- A Page must not create or own a parallel system-level navigation, confirmation-overlay, or Page-transition mechanism.
- A future Page must inherit the system contract through the shared Page/Journey integration. It must not need to reimplement global confirmation, navigation orchestration, or Enter/Exit motion.
- New mechanisms must replace the old mechanism for the same responsibility. Migrate all consumers, remove the superseded path, and retain one authoritative owner/source of truth. Do not leave duplicate active paths or compatibility layers without a demonstrated requirement.

## 2. Exit decision and interaction contract

The system must distinguish three outcomes; they are not interchangeable:

| Outcome | Meaning | System behavior |
|---|---|---|
| ALLOW | No pending data/work requires confirmation | Continue the original navigation request immediately. Do not show an overlay, intermediate loading state, or artificial async/animation pause. |
| CONFIRM | The Page reports work that may be lost or requires an explicit exit decision | Suspend the same navigation transaction and show the shared System confirmation overlay. |
| BLOCK | A workflow condition makes exit unsafe or disallowed | Keep the source Page active and report the blocking condition; do not misrepresent it as a discard confirmation. |

For CONFIRM:
- The overlay is a shared System surface, visually prominent; the surrounding application is darkened by a fixed backdrop. Do not add backdrop blur/Glass effects; the JRN-06B implementation intentionally uses a solid translucent dim layer.
- **Stay/Cancel:** close the overlay with its exit/collapse motion, remain on the source Page, and preserve its data and in-progress workflow unchanged. The navigation transaction is cancelled.
- **Confirm/Leave:** close/collapse the overlay first, then continue the original navigation intent through the normal Journey transaction. Do not construct a second navigation request or lose the original target, action, or direction.
- One navigation transaction can own at most one active confirmation. Repeated taps/shortcuts must not create duplicate overlays or duplicate transactions.
- Confirmation must not create a visible loading pause when the decision is ALLOW.

JRN-06A completed the source audit. JRN-06B implemented this contract using the existing JourneyController, Page-instance Guard registry, ActivePageHost and reference-counted body-scroll-lock service; see [JRN_06B_IMPLEMENTATION.md](./JRN_06B_IMPLEMENTATION.md) for source ownership, behavior and verification.

## 3. Roadmap

| Phase | Scope | Expected result |
|---|---|---|
| **JRN-06A** | Audit JRN-03C, JRN-05B, JRN-05C and existing Overlay implementation | Evidence-backed inventory of existing, missing, duplicated and conflicting mechanisms; exact migration/replacement plan |
| **JRN-06B** | Unified Exit Confirmation | **Complete:** one System-owned confirmation dialog; immediate ALLOW path; Stay preserves source state; Confirm resumes the original transaction; App external-exit handshake |
| **JRN-06C** | Journey Direction & Motion | Direction-aware source/target stacking; Push enters from right; Pop reveals the destination beneath the outgoing source; neutral Replace cross-fades; distinct Push/Pop choreography; 235ms directional timing; full-Page blur and simultaneous opacity; no edge smear; Reduced Motion removes spatial blur |
| **JRN-06D** | Integration & Regression | Back, keyboard/shortcut, push, pop, replace, external exit, abort, confirm and stay follow the same applicable contract |
| **JRN-06E** | System Contract & Documentation | New Pages automatically inherit the system behavior; canonical contracts, onboarding rules, tests and status records stay synchronized |

Phases are sequential. JRN-06A is audit-only and must not modify runtime behavior. JRN-06B–06D implementation scope is determined by the evidence and replacement plan from JRN-06A. JRN-06E closes the system contract and documentation after integration.

## 4. Audit requirements for JRN-06A

**Result:** Complete. The source-backed findings and JRN-06B replacement plan are recorded in [JRN_06A_SOURCE_AUDIT.md](./JRN_06A_SOURCE_AUDIT.md). The audit found the JRN-05C transaction/instance Guard foundation already exists, but the System confirmation continuation is missing; Stocktake and Import currently use separate native discard prompts. No runtime changes were made.

Audit source, tests and current documentation—not only the written design. At minimum inspect:

- JRN-03C Stocktake Import Page: feature-owned Exit Guard decisions, pending operations, dirty edits, existing confirm/review overlays, waiters, cleanup and PWA update blockers.
- JRN-05B lifecycle contract: original guard/transaction/overlay boundaries and any requirements superseded by JRN-05C.
- JRN-05C runtime: JourneyController transaction phases, Page-instance Guard registry, ActivePageHost retention/commit/abort, Shell navigation registrations and current no-guard Logout boundary.
- UI_OVERLAY_ARCHITECTURE.md and actual overlay components: ownership, visual/backdrop behavior, focus/accessibility, body-scroll lock, dismissal and exit motion.
- Every navigation entry/exit path and every existing feature confirmation prompt that could overlap or duplicate the shared System confirmation.
- Existing tests and documentation for guard allow/confirm/stay/block, navigation serialization, stale acknowledgement, abort and Page lifecycle.

Classify each finding as **Existing / Missing / Duplicate / Conflict / Unverified** and cite exact source paths, symbols and tests. Do not infer implementation from documentation alone. Do not implement a second dirty-state store or overlay manager as part of the audit.

## 5. Replacement and integration rules

1. Identify the current owner and all consumers before adding or changing a mechanism.
2. Reuse the existing Page-instance Exit Guard and Journey transaction where they satisfy the contract; extend only the missing seam.
3. If a new System mechanism supersedes an old one, migrate every consumer and remove the obsolete active path in the same bounded workstream.
4. Preserve feature-owned business rules, data, persistence, resource lifecycle and workflow-specific review content. System owns orchestration and shared presentation, not feature business decisions.
5. Keep App authentication/session ownership separate from the authenticated Page stack. Any Logout/external-exit integration must be explicitly audited; do not silently move authentication ownership into JourneyController.
6. Keep BLOCK distinct from CONFIRM; a safety blocker must not be converted into a discard prompt.
7. New Page registration must inherit the shared contract by construction, with tests preventing bypasses and duplicate system mechanisms.
8. No router, global business store, Page Snapshot/Restore, keep-alive cache, backend or second motion framework is implied by this roadmap.

## 6. Completion and verification gates

- The no-confirm path has no overlay flash, artificial loading frame, avoidable asynchronous wait or navigation hitch.
- Stay leaves source Page, business data and workflow state unchanged.
- Confirm resumes exactly one original navigation transaction after the overlay exit.
- Block keeps the source Page active and reports the actual blocker.
- Every supported navigation origin uses the same applicable System contract.
- Feature-specific business prompts remain semantically correct and do not duplicate the global exit confirmation.
- Tests cover rapid repeated input, stale callbacks, abort/failure, reduced motion, keyboard/back/shortcut and cross-Page flows.
- Exact-head CI and browser QA pass. Physical iOS Safari and Android Chrome acceptance remains a separate gate; CI does not certify devices.
- Documentation, runtime, tests and Page onboarding contract agree. No superseded duplicate mechanism remains active.

## 7. Relationship to the previous draft JRN-06 label

The earlier roadmap used the draft label “JRN-06 shared System Data” for a separate, unstarted proposal. The owner-approved JRN-06A–06E sequence in this document now reserves **JRN-06** for System Journey / Exit Confirmation / Motion. Shared System Data remains a separate deferred proposal and must receive a distinct identifier during a future roadmap reconciliation; it is not part of this workstream.

## 8. Current baseline and explicit non-claims

- JRN-06B merged via PR #237 at `8ee8d4962e6d66ce1deaabfc87d9a03b09d6b71c`; exact-head CI run `46224153811` passed on PR head `ea9bee2aace46affb4cec2d23b6b4c403d3cfc51`, including Playwright 24/24.
- The shared dialog is implemented in `src/platform/journey/JourneyExitConfirmation.tsx`; the controller retains the original navigation command, target stack, source Page identity and transaction ID until resolution.
- Stocktake and Stocktake Import Page-exit native prompts are replaced. Workflow-specific business confirmations and PWA update blockers remain feature-owned/separate.
- App authentication/session/logout ownership remains in App; Logout now enters the active Page Guard through the external-exit handshake.
- No generic Overlay stack manager or second body-scroll-lock service was added. The JRN-06 dialog uses the existing reference-counted lock service and its own focus trap.
- JRN-06C direction/layer behavior is implemented: `ActivePageHost` applies Back-specific z-index layering; the outgoing source moves right to reveal the destination below; Forward keeps the incoming Page above the source; Replace remains neutral. The owner has approved restoring full-surface blur only during the short directional Page handoff (peak 1.1–1.6px); this follow-up validates the effect and updates the motion contract. Reduced Motion removes spatial blur and retains a short neutral handoff.
- No controller/router/animation-framework/lifecycle-manager changes were needed for JRN-06C; existing Journey transaction and Page overlap are reused.
- Physical iOS Safari, Android Chrome and low-end frame-time acceptance remain unverified.


## 9. JRN-06A closeout

JRN-06A–JRN-06D are complete. JRN-06D integration regression is recorded in [JRN_06D_INTEGRATION_REGRESSION.md](./JRN_06D_INTEGRATION_REGRESSION.md). See [JRN_06A_SOURCE_AUDIT.md](./JRN_06A_SOURCE_AUDIT.md), [JRN_06B_IMPLEMENTATION.md](./JRN_06B_IMPLEMENTATION.md) and [JRN_06C_AUDIT_IMPLEMENTATION.md](./JRN_06C_AUDIT_IMPLEMENTATION.md). **Next: JRN-06E — System Contract & Documentation.**