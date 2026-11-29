# JRN-06 — Unified System Journey, Exit Confirmation & Motion

**Status:** Owner-approved roadmap; JRN-06A source audit complete; JRN-06B not started.  
**Documentation baseline:** JRN-05C merge on main, commit a7d59a00d7560f0cec40055e4e670c0283561430 (PR #232).  
**Scope:** System-level navigation exit policy, shared exit confirmation, Page transition direction/motion, cross-entry integration, and future Page onboarding contract.  
**Runtime changes:** None in this roadmap update.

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
- The overlay is a shared System surface, visually bright and prominent; the surrounding application is darkened and softened by a backdrop.
- **Stay/Cancel:** close the overlay with its exit/collapse motion, remain on the source Page, and preserve its data and in-progress workflow unchanged. The navigation transaction is cancelled.
- **Confirm/Leave:** close/collapse the overlay first, then continue the original navigation intent through the normal Journey transaction. Do not construct a second navigation request or lose the original target, action, or direction.
- One navigation transaction can own at most one active confirmation. Repeated taps/shortcuts must not create duplicate overlays or duplicate transactions.
- Confirmation must not create a visible loading pause when the decision is ALLOW.

This contract defines the target behavior; JRN-06A must first locate and assess the existing feature confirmations and overlay implementation before JRN-06B changes runtime behavior.

## 3. Roadmap

| Phase | Scope | Expected result |
|---|---|---|
| **JRN-06A** | Audit JRN-03C, JRN-05B, JRN-05C and existing Overlay implementation | Evidence-backed inventory of existing, missing, duplicated and conflicting mechanisms; exact migration/replacement plan |
| **JRN-06B** | Unified Exit Confirmation | One System-owned confirmation overlay; immediate navigation when no dirty/pending work exists; Stay preserves source state; Confirm resumes the original transaction |
| **JRN-06C** | Journey Direction & Motion | Correct source/destination identity and direction; coherent Enter/Exit choreography, including the requested Motion Blur treatment, without unnecessary motion cost |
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

- JRN-05C is merged in PR #232 at a7d59a00d7560f0cec40055e4e670c0283561430.
- Exact-head CI #2267 (run 46214500289) passed on PR head 1ad5895b76bcf6485601c48471c14447da080bc2, including Playwright 24/24.
- Physical iOS Safari and Android Chrome acceptance remains unverified.
- JRN-06A confirmed that existing Overlay architecture does not provide shared System exit confirmation; feature confirmations remain local workflow dialogs and must not be mistaken for Page-exit confirmation.
- No JRN-06 runtime implementation is included in this document update.


## 9. JRN-06A closeout

JRN-06A completed as an audit-only phase. See [JRN_06A_SOURCE_AUDIT.md](./JRN_06A_SOURCE_AUDIT.md) for the Existing / Missing / Duplicate / Conflict / Unverified inventory and the evidence-backed JRN-06B plan. **Next: JRN-06B — Unified Exit Confirmation.**