# RetailOS AI Capability System

**Status:** Phase 2.1 documentation/policy baseline; HARNESS-A read-only audit completed on an earlier baseline; HA-00 target architecture not yet approved or implemented. Reconciled against whole-app state 2026-12-02.  
**Scope:** AI working method, project intelligence and execution/validation. This document does not define or change application runtime behavior.

## 1. Purpose

> **Owner direction (2026-11-30):** This document is a starting baseline, not a ceiling on model intelligence. Harness Engineering must provide RetailOS context, tools, execution orchestration, observability and verification without restricting Foundation Model reasoning, research, critique or creativity. Project Knowledge and History are derived from the repository's owning documents, source and evidence. Skills are designed from the overall business capability needs of RetailOS—not generated one-to-one from files or treated as the source of project facts. The detailed architecture is intentionally deferred to HARNESS-A and CAPABILITY-A.

Turn the repository's existing AI instructions, project knowledge and implementation workflow into a coherent, reusable engineering capability. The goal is not to maximize prompt count or document volume. The goal is to improve the quality and repeatability of audits, technical research, architecture decisions, implementation and validation while reducing context waste and regression risk.

## 2. Three connected layers

### Layer A — AI Working Protocol

Defines how an agent must operate regardless of task:
- `AGENTS.md`: always-on repository mission, safety boundaries and mandatory workflow.
- `.github/copilot-instructions.md`: concise editor/agent-specific entry rules.
- `prompts/START_HERE.md`: session start and task entry prompts.
- `.github/skills/retailos-core/SKILL.md`: shared reasoning, complexity, dependency/risk, research, decision and evidence protocol.

This layer answers: **How should the AI think and work safely?**

### Layer B — RetailOS Project Intelligence

Provides the authoritative knowledge needed to reason about this specific system:
- `docs/ai-context/INDEX.md`: navigation and progressive-disclosure router.
- `docs/ai-context/PROJECT_MAP.md`: verified directory-level source/test map; it guides inspection but never substitutes for import tracing or canonical contracts.
- `docs/ai-context/PROJECT_CONTEXT.md`: durable product goals, stack and constraints.
- `ARCHITECTURE.md` and `DECISIONS.md`: accepted invariants, boundaries and decisions.
- `docs/ai-context/IMPLEMENTATION_STATUS.md`: verified current state and acceptance gaps.
- Canonical domain contracts, e.g. `PWA_RUNTIME_RELEASE.md`, `SCANNER_ENGINE.md`, `UI_OVERLAY_ARCHITECTURE.md`, `STOCKTAKE_FILE_IMPORT.md`.
- Actual source, tests and package/configuration remain authoritative for implemented behavior; GitHub branch/PR/Actions/deployment records establish repository workflow state; observed runtime/device evidence establishes what is actually running.

This layer answers: **What is RetailOS, how is it actually built, and what must not be broken?**

### Layer C — Execution & Validation

Provides repeatable task workflows and quality gates:
- `.github/skills/retailos-audit/SKILL.md`: source-grounded read-only audit.
- `.github/skills/retailos-technical-research/SKILL.md`: current evidence and technical option evaluation.
- `.github/skills/retailos-experience-research/SKILL.md`: external UI/UX, visual-language, interaction, motion and graphics research; adapts knowledge through ED/PCR-01 without owning product facts.
- `.github/skills/retailos-technical-research/SKILL.md`: current evidence and technical option evaluation.
- `.github/skills/retailos-implementation/SKILL.md`: approved change workflow, implementation and regression verification.
- `AI_CAPABILITY_EVALUATION.md`: scenario-based acceptance checks for the AI workflow.

This layer answers: **How does the AI turn understanding into a bounded change and prove the result?**

The layers are complementary. Do not copy product facts into skills, implementation history into architecture, or task procedures into every entry-point file.

## 3. Skill architecture

Use a small, composable skill taxonomy:

| Type | Responsibility | Current repository implementation |
|---|---|---|
| CORE | Shared reasoning, safety, complexity and evidence rules | `retailos-core` |
| TASK | Reusable workflow for a class of work | `retailos-audit`, `retailos-technical-research`, `retailos-experience-research`, `retailos-implementation` |
| TASK | Reusable workflow for a class of work | `retailos-audit`, `retailos-technical-research`, `retailos-implementation` |
| DOMAIN | Deep knowledge/workflow for a bounded RetailOS subsystem | Add only when repeated work proves a distinct domain skill is useful; canonical domain contracts remain in `docs/ai-context/` |

Every skill must declare its identity, scope, required knowledge, reasoning approach, workflow, decision rules, constraints, validation and output contract. Keep each skill focused. A skill should orchestrate canonical knowledge, not duplicate it.

### Progressive disclosure

1. Always load `AGENTS.md` and `docs/ai-context/INDEX.md`.
2. Load the short current-state context required by INDEX.
3. Load CORE plus the one task skill required.
4. Load only the relevant domain contract, source and tests.
5. Open historical records only to answer a specific question or trace a regression.

Do not load all skills, domain documents or historical logs at session start. If the task crosses domains, add only the additional contract/skill required by the impact map.

## 4. Standard engineering intelligence loop

1. **Understand:** frame outcome, constraints, non-goals and unknowns.
2. **Inspect:** verify GitHub state and trace the current implementation end-to-end.
3. **Map impact:** identify dependencies, consumers, contracts, persistence, lifecycle and deployment boundaries.
4. **Explore:** research current credible alternatives only where evidence is needed.
5. **Decide:** compare against the simplest viable solution; mark proposal vs accepted decision.
6. **Plan:** bound files, behavior, tests, failure paths and rollback.
7. **Execute:** make one coherent, reversible change.
8. **Validate:** test changed behavior and affected consumers at the appropriate level.
9. **Learn:** record actual evidence, failures, corrections and reusable findings in the canonical owner document.
10. **Improve:** update a skill only when a repeated failure or proven reusable method justifies the change; add an evaluation scenario for important new rules.

## 5. Complexity and risk controls

- Reuse current code, platform APIs and installed dependencies before introducing new layers.
- Require a concrete gap and measurable value for every dependency, service, registry, abstraction or migration.
- Trace producers and consumers for shared state, event, API, schema, module identity, cache and lifecycle changes.
- Preserve business behavior, stable identifiers, data contracts, offline behavior and production boundaries.
- Isolate experiments. Do not promote a research prototype directly into production architecture.
- For cross-feature or platform changes, define explicit regression coverage and a recovery path.
- No merge, production promotion, deployment, credential operation or irreversible migration without explicit user authorization.

## 6. Evidence and learning model

Classify statements as Verified, Inferred, Proposal, Accepted, Deferred or Rejected. Keep evidence attached to the claim:
- source inspection: exact path and symbol/line;
- tests: exact command/test and result;
- CI: workflow run and exact commit;
- local/browser/device QA: environment and observed result;
- external research: source URL, publisher, version/date and limitation.

A green build does not prove physical-device acceptance. A merged PR does not prove deployment to the separate shared production account. An implementation claim must match the evidence actually available.

Do not add speculative performance metrics or unsupported success criteria. When a test fails, preserve the failure signal, identify whether it is baseline or introduced, correct the root cause and rerun the relevant check.

## 7. Skill lifecycle and change governance

- **Create:** only for a repeatable workflow with distinct scope and a clear consumer.
- **Refine:** when an evaluation exposes ambiguity, repeated error or missing decision gate.
- **Retire:** when the workflow is obsolete or its responsibility is absorbed by a canonical owner.
- **Version history:** use Git commits and the append-only AI changelog; do not maintain redundant version numbers in multiple files.
- **Evaluate:** use representative scenarios in `AI_CAPABILITY_EVALUATION.md` after material changes to CORE, task skills or entry rules.
- **Single source of truth:** update the owning file and link to it elsewhere; do not paste the same full policy into AGENTS, Copilot, prompts and every skill.

## 8. Phase 2.1 boundary

Included:
- AI reasoning/working protocol and skill composition.
- RetailOS knowledge navigation and authority rules.
- Audit and technical research workflows.
- Implementation complexity/risk gates and evidence-based validation.
- Scenario-based evaluation and controlled skill improvement.

Excluded:
- Application source/runtime changes, dependencies, data contracts and deployment.
- PWA Update/Service Worker runtime audit or hardening. That is Phase 2.2.
- Automatic merging, production promotion or deployment.

## 9. Completion criteria

Phase 2.1 is ready for review when:
- CORE, audit, research and implementation skills compose without conflicting or duplicating instructions.
- INDEX exposes the capability system and task-skill selection without requiring bulk context loading.
- Entry documents point to canonical owners instead of repeating full policies.
- Evaluation scenarios have observable pass/fail criteria.
- PR diff contains only documentation and agent-skill files.
- GitHub CI for the final head is checked and reported accurately.
- No application behavior or Phase 2.2 runtime contract is changed.


## 10. HARNESS-A audit reconciliation — 2026-12-02

The repository's HARNESS-A audit established the following maturity observations on its recorded baseline. These are flexible analytical lenses for evaluating needs and options—not a required seven-component architecture, implementation checklist or commitment to build every Plane. They do not claim that a full Harness runtime exists:

| Analytical dimension (not a mandatory component) | Current evidence | Questions to explore if a concrete need arises |
|---|---|---|
| Foundation Model Intelligence | Supplied by the external model/agent host | Preserve reasoning, research, creativity, critique and proactive exploration |
| Repository Control Plane | AGENTS, editor instructions, START_HERE, INDEX and Skills provide partial control/routing | Unify session entry, concern-scoped authority and task/context routing |
| Knowledge Plane | Markdown contracts, source, tests, decisions, status, handoff and history | Add provenance, freshness, relevance and conflict handling without assuming a vector database |
| Capability Plane | CORE plus Audit, Technical Research and Implementation task Skills | Later map whole RetailOS business capabilities; do not create one Skill per file/module |
| Execution Plane | External host plus GitHub/MCP/Plugins/tools | Define host-agnostic tool contracts, state/checkpoint, idempotency, retries and partial completion |
| Verification Plane | App CI, tests and scenario-based evaluation specification | Distinguish app CI from Harness evaluation; add representative end-to-end scenarios |
| Governance / Observability | Written approval and safety rules plus human-readable logs | Define permission scopes, untrusted-output boundaries, trace/provenance and recovery; rely on provider enforcement for hard security |

A Plane may be satisfied partly by the external model host, repository conventions, existing tools or a combination. Add a dedicated service, framework, document or runtime only when an observed task demonstrates a gap that existing components cannot reasonably address.

### HARNESS-A findings to carry forward

- **HAR-01 Control Plane:** entrypoint and authority instructions are not fully aligned across agent hosts.
- **HAR-02 Knowledge Retrieval:** navigation is largely manual; freshness, provenance, relevance and context efficiency are not measured systematically.
- **HAR-03 Skills:** current CORE/task Skills are a useful baseline, not a complete RetailOS business capability map.
- **HAR-04 Execution:** no repository-owned complete orchestration runtime; host boundary, checkpoints, retries and idempotency need design.
- **HAR-05 Governance:** prose rules need external permission enforcement and explicit untrusted-data handling.
- **HAR-06 Observability:** human-readable history exists; structured execution traces/checkpoints are absent.
- **HAR-07 Evaluation:** five scenario families exist, but no automated Harness runner or representative benchmark suite is implemented.

### HA-00 design constraints

1. Do not embed an AI agent runtime inside the RetailOS PWA unless a concrete product requirement demonstrates that need.
2. Keep the Harness host-agnostic; distinguish repository-owned contracts from external model/host capabilities.
3. Preserve intellectual freedom. Evaluation must measure both safe compliance and the ability to challenge conventions, explore alternatives and identify opportunities.
4. Start with the smallest architecture that solves observed problems. Vector retrieval, agent frameworks, event buses and automated orchestration are options to evaluate, not default choices.
5. Keep app development moving in parallel. Harness maturity is not a prerequisite for ordinary bounded RetailOS engineering tasks.
6. Do not claim operational maturity until representative tasks have been exercised and evaluated with evidence.
