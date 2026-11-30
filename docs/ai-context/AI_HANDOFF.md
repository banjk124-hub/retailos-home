# AI handoff — RetailOS

**Repository:** `banjk124-hub/retailos-home`  
**Verified main baseline:** `7e4e0d11fc3abdb5995fdde050eb407e95031197`  
**Latest merged application work:** JRN-06D integration regression, PR #256. Exact-head CI #2359 passed; main CI #2360 and Pages deployment #248 passed.  
**Current documentation workstream:** DOC-A — Documentation Integrity, Integration & Authority.  
**Working branch / PR:** `docs/doc-a-knowledge-integrity`, [PR #257](https://github.com/banjk124-hub/retailos-home/pull/257) open. Check its latest GitHub Actions run for the exact current head and validation result; intermediate runs may be cancelled as the branch advances.  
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

## DOC-A execution state

| Workstream | Outcome |
|---|---|
| DOC-A1 — Inventory | 82 tracked Markdown documents inventoried and classified |
| DOC-A2 — Authority | Authority matrix and identifier conflict handling documented |
| DOC-A3 — Knowledge preservation | Knowledge/history/proposal/experiment provenance model documented |
| DOC-A4 — Integration & routing | Canonical entry paths, cross-links and stale status references reconciled |
| DOC-A5 — Validation | Link/path, status, authority and changed-file checks recorded in DOC-A closeout |

See `DOCUMENTATION_CATALOG.md`, `DOCUMENTATION_AUTHORITY.md`, `KNOWLEDGE_PRESERVATION_MAP.md`, `IDEA_REGISTER.md` and `DOC_A_CLOSEOUT.md` for the detailed records. These documents are part of the DOC-A change set and are not merged until reviewed.

## Next workstream

After DOC-A is reviewed and merged, proceed to **SRC-A — Source & Architecture Reconciliation**. Reconcile current domain contracts against the source and tests; do not treat DOC-A's catalog classifications as source verification. Prioritize Journey/motion contract discrepancies, Scanner reconciliation after 2026-11-24, PWA release contract status, Stocktake Import authority boundaries and platform/device acceptance gaps.

## Continuity protocol

At each handoff, record: verified repository/branch/SHA; current workstream and exact checkpoint; accepted decisions; open proposals and questions; files changed; evidence and checks actually run; unverified gates; risks; and the next smallest action. Do not rely on an assistant summary when the owning repository document or live GitHub state can be checked.
