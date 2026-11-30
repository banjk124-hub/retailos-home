# AI handoff — RetailOS

**Repository:** `banjk124-hub/retailos-home`  
**Verified main baseline:** `b1cfa808a8c67d479d4a2227b9024cc3a6f340df`  
**Latest merged documentation work:** DOC-A, PR #257, merged. Current audit baseline is `b1cfa808a8c67d479d4a2227b9024cc3a6f340df`; main CI #2365 failed in `jrn-03d-d2-mobile-shortcuts.spec.ts`, while Pages deployment #249 succeeded. These are separate workflow results.  
**Current workstream:** HARNESS-A — Harness Engineering architecture, with SRC-A findings preserved as open follow-up work.  
**Latest documentation PR:** [PR #257](https://github.com/banjk124-hub/retailos-home/pull/257) merged. A new documentation-only continuation branch is being prepared for review.  
**Application source/dependencies/tests:** unchanged by DOC-A.

## Owner direction and architecture invariants

- Understand RetailOS from current repository state, domain contracts, source and evidence; do not infer implementation truth from stale summaries.
- Harness Engineering supplies system awareness, context retrieval, tool/execution orchestration, observability and governance. It must not constrain Foundation Model reasoning, research, critique or creativity.
- Distinguish Constraint, Convention and Preference. Protect verified invariants and explicit owner decisions; challenge conventions with evidence; treat preferences as contextual.
- Skills are designed from RetailOS's overall business capability needs. Knowledge and History are derived from owning documents, source, decisions and evidence; Skills are reusable methods, not project fact stores.
- Preserve historical decisions, failed experiments, rejected alternatives, open questions and unimplemented ideas with provenance and status. Never discard unique knowledge without an explicit replacement and traceable disposition.
- Research and propose better technologies, libraries, APIs, frameworks, UX/UI patterns and architectures when relevant. A proposal is not approval to adopt or deploy.
- No source, dependency, branch-protection, merge or deployment changes are authorized by this documentation-only workstream.

## Current verified application state

- `main` is at `7e4e0d11fc3abdb5995fdde050eb407e95031197`.
- PR #256 is merged; exact-head CI #2359 passed on `c865ef60c587acf7caadc929081901efe1fcb09a`.
- Main CI #2360 and Pages deployment #248 passed on the current main SHA.
- GitHub branch metadata reports `main` as `protected: false`; repository ruleset enforcement was not independently verified. Record the governance question for separate review; do not change it in DOC-A.
- Physical iOS Safari / Android Chrome / low-end device acceptance remains separate and is not certified by Chromium CI.

## DOC-A closeout state

| Workstream | Outcome |
|---|---|
| DOC-A1 — Inventory | 82 tracked Markdown documents inventoried and classified |
| DOC-A2 — Authority | Authority matrix and identifier conflict handling documented |
| DOC-A3 — Knowledge preservation | Knowledge/history/proposal/experiment provenance model documented |
| DOC-A4 — Integration & routing | Canonical entry paths, cross-links and stale status references reconciled |
| DOC-A5 — Validation | Link/path, status, authority and changed-file checks recorded in DOC-A closeout |

See `DOCUMENTATION_CATALOG.md`, `DOCUMENTATION_AUTHORITY.md`, `KNOWLEDGE_PRESERVATION_MAP.md`, `IDEA_REGISTER.md` and `DOC_A_CLOSEOUT.md` for the detailed records. These documents were included in merged PR #257. Post-merge volatile status still requires ongoing reconciliation against live GitHub state.

## Next workstream

- **HARNESS-A is the primary next focus.** Formalize the Harness Engineering architecture, preserving Foundation Model reasoning, research, creativity and critical challenge. Define context retrieval, tools, orchestration, execution boundaries, observability, verification, governance and evolution.
- **SRC-A audit is complete as a read-only investigation, not as remediation.** Findings SRC-01–SRC-10 and their open questions are recorded in SRC_A_SOURCE_ARCHITECTURE_RECONCILIATION.md. They remain open for owner discussion and bounded plans; no source fix is authorized by the audit.
- **Local-first / Free-first architecture is deferred.** Owner-confirmed directions and research questions are in IDEA_REGISTER.md; do not select a database, synchronization contract or Cloud provider as part of HARNESS-A.

## Continuity protocol

At each handoff, record: verified repository/branch/SHA; current workstream and exact checkpoint; accepted decisions; open proposals and questions; files changed; evidence and checks actually run; unverified gates; risks; and the next smallest action. Do not rely on an assistant summary when the owning repository document or live GitHub state can be checked.


## Owner clarification — architecture directions deferred for later discussion (2026-11-30)

RetailOS is intended for one store. The owner wants a Free-first, local-first, offline-capable PWA with most business processing on the frontend/device. Not every dataset needs a database. Cloud may distribute selected data to devices and support only the cross-device or realtime workflows that require it. App startup must not wait for a full sync or recompute all data; update local data selectively and recalculate only affected outputs. Future modules may be local-only, eventual-sync or hybrid/realtime. Prototype is developed under a personal Gmail environment; accepted capabilities are promoted to a separate supermarket Production repository/account and deployment. Cloudflare Pages and Supabase are candidates, not selected architecture. All technical choices remain deferred to a dedicated Local-first Data Architecture workstream.

Stocktake Import remains an offline, device-local workflow with no database synchronization. Its history must not be forced into a cloud sync model. SRC-A finding SRC-05 is therefore not presumed to be a per-employee isolation defect; see the source audit record for the revised interpretation.

## SRC-A continuity

The source audit record is SRC_A_SOURCE_ARCHITECTURE_RECONCILIATION.md. It preserves SRC-01 through SRC-10, evidence limits and open workstreams. No application source, tests, dependencies, database, Cloud settings, merge or deployment changes were made as part of this documentation continuation.
