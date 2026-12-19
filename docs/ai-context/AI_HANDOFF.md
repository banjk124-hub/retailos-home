# Current handoff — RetailOS platform

**Repository:** `banjk124-hub/retailos-home`  
**Default branch:** `main`  
**Verified runtime baseline:** `b589434efea7dbcbd5f7303347c3936d5187a82e` (PR #391 merge; exact PR #392 base SHA).  
**Exact-baseline RetailOS CI:** [run 50361375447](https://github.com/banjk124-hub/retailos-home/actions/runs/50361375447) — SUCCESS on that exact SHA.  
**Post-#392 backup:** `recovery/backup-main-after-pr392-2026-12-19` at `37100a4f8657a81efbf77ab4b5b697bf714aacbb`.  
**Recovery/reconciliation record:** [Phase 0–1 report](./RECOVERY_PHASE_00_01_BASELINE_AND_RECONCILIATION.md).

## Platform boundaries

- RetailOS is a React, TypeScript and Vite PWA.
- Snapshot delivery, Shared Local Cache, local derived data and employee-facing workflows have separate ownership boundaries.
- Background snapshot transfer and local reconciliation must not block ordinary navigation or require employee-managed synchronization.
- Supabase authentication/session infrastructure is distinct from feature business data. Verify the live project and schema before any database action.
- Cloudflare distribution/runtime and GitHub source/CI are separate from Supabase persistence. Do not infer a Production deployment from a successful Preview or CI run.
- Shared business/domain/data/state contracts do not require identical Desktop and Mobile presentations. Presentation roots, composition, navigation rendering, interaction and motion may be independently owned where the operating context requires it.
- Tablet remains review-required; do not infer a Tablet product experience from breakpoints or touch support.

## Latest verified environment state

- Remote DEV `main` is restored to the exact base of PR #392. PR #392 remains in GitHub history; its post-merge tree is preserved on the recovery backup branch.
- RetailOS CI run 50361375447 passed on the exact restored runtime baseline. It does not certify physical iOS/Android, full accessibility or every Hamper interaction.
- Production repository, deployment and database were not modified by this recovery.
- Local developer working trees are outside this remote verification; fetch and align local `origin/main` before local execution.

## Current feature handoff — Hamper Kit

- HMP-VS-00 landing/workspace remains closed for its defined scope; its owner visual acceptance is not extended to child capability workflows.
- The restored main source includes the Display runtime baseline from PR #390 and follow-up PR #391. The Display workflow is not marked fully accepted/closed.
- Source includes Seasonal-derived Display projection, local Working State and multiple retained Working Sessions. It does not introduce authoritative Hamper commit, stock reservation/decrement, POS integration, Supabase business writes or Production behavior.
- Open ED/runtime gates include Detail, Sessions, Review and Scanner platform compositions, keyboard/focus and nested-overlay acceptance, Reduced Motion, long-content stress, interruption and physical-device acceptance.
- Session deletion authority is reconciled: VS-01B-02 §18.5 (owner refinement 2026-12-19) supersedes the earlier §6.2 no-delete sentence. Retained-session single/delete-all actions are permitted with confirmation and strict exclusion of active/interrupted checkpoints. Transaction-scope and failure-path acceptance remain open.
- PR #393 recovery work restores the Session Switcher and migrates it into a platform-owned portal surface; current implementation and verification are tracked in Phase 2E below.
- Canonical Hamper context: `docs/seasonal/hamper/README.md`; detailed status: `docs/seasonal/hamper/IMPLEMENTATION_STATUS.md`; feature ED: `docs/experience-design/features/hamper-kit/FEATURE-EXPERIENCE.md`; Display View contract: `docs/seasonal/hamper/view-specs/VS-01B-02-DISPLAY-WORKSPACE.md`; data contract: `docs/seasonal/hamper/PCR01_DATA_ARCHITECTURE.md`.

## Active recovery workstream

- Phase 0 — restore/verify remote baseline: **complete**.
- Phase 1 — reconcile ED, PCR-01, platform policy, source/spec and handoff authority: **complete at audit/documentation level**.
- Current branch: `recovery/phase0-1-ed-pcr01-reconciliation`.
- Phase 2A — source/platform forensic audit: **complete**. See [Phase 2 report](./PHASE_02_FORENSIC_PLATFORM_RUNTIME_AUDIT.md). It confirms Hamper Display still uses one shared JSX tree with width-selected CSS, identifies legacy CSS/static-test contracts, and maps modal/scroll/keyboard risks.
- Phase 2B — **controller/presentation boundary implemented; render parity and platform-switch state preservation passed**. DisplayHamperWorkspace retains state/business ownership; DisplayHamperPresentation owns the original JSX and compatibility renderer. See [Phase 2B report](./PHASE_02B_HAMPER_PRESENTATION_BOUNDARY.md).\n- Phase 2C — **Desktop, Mobile portrait/landscape view maps and ED/overlay/scroll ownership reconciliation documented**. VS-01B-02 §18.5 is recorded as the current session-deletion authority. See [Phase 2C view maps](./PHASE_02C_HAMPER_VIEW_MAPS_AND_ED_RECONCILIATION.md).\n- Phase 2D — added browser acceptance for retained-session deletion isolation, Snapshot refresh while Detail and edited Working State remain active, removed source-row continuity, and Mobile Detail/Basket geometry across portrait/short portrait/landscape. Exact-head CI [50451224882](https://github.com/banjk124-hub/retailos-home/actions/runs/50451224882) passed; 15/15 Data Platform browser tests passed. Physical-device, focus/keyboard, Reduced Motion and independent Desktop/Mobile compositions remain open.

## Execution rules

- Work on an isolated branch and open a reviewable PR; do not commit directly to `main`.
- Preserve shared platform contracts unless a source audit demonstrates a concrete dependency and a tested replacement.
- Keep historical migrations immutable. A destructive DEV-only operation must have a fail-closed guard and must never be treated as a Production migration.
- Report exact commit, test run and environment when claiming verification.
- A green build or CI does not replace business, cross-device, accessibility or physical-device acceptance.

## Design and data standards

- Apply the canonical Experience Design workflow to every new or materially changed employee experience.
- Apply PCR-01 v1.2 when data-backed content, cache validity, background processing or continuity is involved.
- Keep experience choreography and data truth as distinct responsibilities; neither is a substitute for the other.
- ED remains the complete experience discipline; feature-local systems and motion engines are allowed when justified. PCR-01 constrains data validity and continuity without owning navigation or motion.
- Consult the canonical standards in `docs/experience-design/` and `docs/ai-context/PCR_01_PROGRESSIVE_CONTENT_REVEAL.md`.

## Handoff discipline

Before continuing a workstream, verify the active branch, current PR head, exact-head CI, connected environment and any open review threads. Treat dated status notes as historical until checked against live repository/source evidence.

- Phase 2D — synthetic snapshot refresh, removed-row continuity, retained-session deletion isolation and Mobile Detail/Basket geometry passed exact-head CI [50451224882](https://github.com/banjk124-hub/retailos-home/actions/runs/50451224882), 15/15 Data Platform browser tests.
- Phase 2E.1 — **Basket platform-owned shell separation implemented**: Desktop dock and Mobile dock/sheet now have distinct composition structures while sharing the same Working Lines, calculations and callbacks. Tablet remains diagnostic. Exact-head CI [50453416500](https://github.com/banjk124-hub/retailos-home/actions/runs/50453416500) passed on `848ba2e536c9da4b435dc90e84615cd870393f5e`; 15/15 Data Platform browser tests passed. Geometry artifact [17295379810](https://github.com/banjk124-hub/retailos-home/actions/runs/50453416500/artifacts/17295379810).
- Next: Phase 2E.2 Detail composition and coupled Basket geometry; then Sessions/Review and Scanner. Accessibility, Reduced Motion and physical-device gates remain open.

## Hamper Phase 2E — platform composition and rendering architecture

- Owner direction: ED is renderer-agnostic. Select DOM/CSS, SVG/Canvas 2D, WebGL/WebGPU 3D, motion orchestration and device capability adapters per surface; multiple engines may coexist when the specification warrants them. Do not impose one engine globally or add optional 3D dependencies to the initial bundle without a concrete use case.
- Feature/domain controller remains the only business-state owner. Rendering surfaces receive typed projections/commands and own only their composition, lifecycle and visual resources. Platform changes must not reset Working State, session identity, focus or subscriptions.
- Phase 2E.1 Basket: Desktop and Mobile shell structures separated; shared Working Lines/calculation/persistence preserved.
- Phase 2E.2 Detail: Desktop side-by-side Basket rail + Detail; Mobile vertically allocated Basket rail + Detail independent of portrait/landscape CSS width. Nested Review modality preserved.
- Exact-head CI [50455597288](https://github.com/banjk124-hub/retailos-home/actions/runs/50455597288) passed on `73560a4dac123dec2e0d2d3ab0ecb5b763296824`; Data Platform browser suite 15/15 passed. Geometry artifact [17296106560](https://github.com/banjk124-hub/retailos-home/actions/runs/50455597288/artifacts/17296106560).
- Next: Session Switcher, Review/Exit composition, then Scanner surface and accessibility/device acceptance. Full physical iOS/Android acceptance and Tablet approval remain open. See [Phase 2E architecture](./PHASE_02E_PLATFORM_COMPOSITION_AND_RENDERING_ARCHITECTURE.md).

- Phase 2E.3/2E.4: Session Switcher and Review/Exit presentation boundaries are implemented on PR #393. Portal stacking is explicit; Mobile modal geometry is owned by the fixed inset backdrop with percentage-bounded dialogs, replacing stale JS viewport state and independently rounded viewport units. Exact-head CI and physical-device/accessibility acceptance are required before closure.
