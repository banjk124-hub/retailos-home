# Knowledge & History Preservation Map

**Owner:** RetailOS project knowledge governance  
**Baseline:** `main` at `7e4e0d11fc3abdb5995fdde050eb407e95031197`  
**Status:** Active preservation protocol established by DOC-A

## 1. Purpose

Prevent loss of project context, verified application state, design/technical decisions, failed experiments and high-value ideas across workstreams and chat sessions.

The repository is the durable project memory. Knowledge and History are formed from the owning documents, source, tests, decisions and evidence. Conversation is a capture channel for new direction and ideas; important information from a conversation must be converted into a traceable repository record before it is treated as durable project knowledge.

## 2. Separate Knowledge, History, Ideas and Skills

| Information | Meaning | Primary home |
|---|---|---|
| Project Knowledge | What is true or contractually required for RetailOS within a defined scope | `PROJECT_CONTEXT.md`, `ARCHITECTURE.md`, domain contracts, `DECISIONS.md` |
| Implementation Evidence | What source/tests/runtime demonstrate at a particular baseline | Source, tests, CI artifacts, audit/implementation records |
| History | What happened, when, why, and what was learned | `CHANGELOG_AI.md`, `SESSION_LOG.md`, phase reports, `SCANNER_HISTORY.md`, Git/PR history |
| Ideas & Opportunities | Valuable directions not yet fully decided or implemented | `IDEA_REGISTER.md`, `TECHNOLOGY_RADAR.md`, `ROADMAP.md` |
| Experience design knowledge | External source provenance, original patterns, research methods and whole-product visual language | `docs/experience-design/knowledge/` |
| Skills | Reusable methods for recurring business capabilities and classes of work | `.github/skills/*/SKILL.md` |
| Current Continuity | Repository-wide verified snapshot, concurrent tracks and domain-specific next actions | `IMPLEMENTATION_STATUS.md`, `AI_HANDOFF.md`, `WORKSTREAM_COORDINATION.md`, domain `IMPLEMENTATION_STATUS.md` files |

A Skill may point to Knowledge and use History, but it must not duplicate them as its own fact store. Skills are designed from the total business-capability needs of RetailOS, not generated one-to-one from document filenames.

## 3. Provenance requirements

Every material item that changes project understanding should retain, where applicable:

- Origin: owner direction, document, source file/symbol, test, CI/PR, runtime/device observation or external technical source.
- Date and relevant repository baseline/version.
- Scope and assumptions.
- Knowledge state from `DOCUMENTATION_AUTHORITY.md`.
- Decision status: accepted, proposed, rejected, deferred or superseded.
- Related workstream, domain contract and validation evidence.
- Revisit condition when an idea is deferred or an assumption may change.

Do not promote an inference, external research result or untested prototype into Verified Current.

## 4. Preservation workflow

1. **Capture:** identify the new fact, decision, idea, failure or open question.
2. **Classify:** distinguish project fact, owner decision, implementation evidence, historical event, idea or reusable method.
3. **Verify:** check relevant source/document/PR/test and record uncertainty.
4. **Place:** update the owning document or Idea Register; link from INDEX/status/handoff only where useful.
5. **Connect:** preserve links to predecessor, successor, affected domain and supporting evidence.
6. **Review:** when implementation or owner direction changes, update the current owner and mark the old record Historical Verified or Superseded rather than silently deleting it.

## 5. Conversation continuity

- A conversation is not automatically a project record.
- Owner-confirmed direction that affects future work must be captured in `DECISIONS.md`, `PROJECT_CONTEXT.md`, a domain contract or `IDEA_REGISTER.md`, depending on its role.
- Unimplemented but valuable ideas must remain discoverable; do not convert every idea into a task or Skill.
- Rejected alternatives and failed experiments retain their reason and reconsideration conditions.
- `AI_HANDOFF.md` is the repository-wide coordination register for multiple concurrent workstreams, not a single-task lock or transcript. Each domain status/handoff owns detailed continuation; `WORKSTREAM_COORDINATION.md` defines how tracks share contracts and hand off.
- `SESSION_LOG.md` records concise chronological events. It does not replace technical specifications or the current handoff.
- Before closing a workstream, record completed work, exact evidence, remaining unknowns and next action. For parallel work, record branch/base, owned paths, consumers, dependencies, integration order and receiving track.

## 6. Existing preservation sources

| Source | Preserves |
|---|---|
| `DECISIONS.md` | Owner-confirmed decisions, superseded directions and rejected options |
| `ARCHITECTURE.md` | Architecture rationale, technical invariants and ADR consequences |
| Domain contracts | Current subsystem rules and protected boundaries |
| `SCANNER_HISTORY.md` | Scanner experiments, retired Worker/diagnostics work, phase history and lessons |
| JRN/AUDIT/CSS/UI phase records | Baseline-specific investigation and implementation evidence |
| `CHANGELOG_AI.md` | Chronological implementation changes |
| `SESSION_LOG.md` | Concise work/session history |
| `docs/experience-design/knowledge/` | External design source catalog, research protocol, original patterns, visual-language governance and rights/adoption records |
| `TECHNOLOGY_RADAR.md` | Technology candidates, research status and adoption decisions |
| `IDEA_REGISTER.md` | High-value ideas, opportunities and unresolved hypotheses |
| Git commits, PRs and CI | Exact historical code changes and verification records |

## 7. Loss-prevention rules

- Never delete unique historical knowledge solely because a document is old, superseded or no longer active.
- Never leave historical status text positioned or labeled as current.
- Never treat a proposal, skill instruction or old handoff as implementation evidence.
- Never compress a complex decision into a short rule if the rationale, trade-offs or failure conditions are needed to avoid repeating mistakes.
- When consolidating, record source → destination mapping and verify that all unique information has a durable home.
