# RetailOS Idea & Opportunity Register

**Purpose:** Preserve high-value owner directions, open ideas and future opportunities without turning every idea into an approved requirement or task.  
**Status:** Active register; reviewed and seeded during DOC-A on 2026-11-30.

## 1. Operating rules

- Capture an idea when it may materially influence product direction, architecture, UX, technology or future capability.
- Keep ideas separate from accepted decisions, implementation status and Skills.
- Record origin, rationale, assumptions, dependencies and reconsideration triggers.
- Do not discard a deferred or rejected idea without retaining its reason and conditions for reconsideration.
- Promote an idea to `DECISIONS.md`, a domain contract or `ROADMAP.md` only after the appropriate owner decision.
- Use `TECHNOLOGY_RADAR.md` for detailed technology option evaluations; this register tracks the opportunity and its continuity.

## 2. Owner-confirmed AI system directions

| ID | Direction | State | Origin / rationale | Next treatment |
|---|---|---|---|---|
| IDEA-AI-001 | Harness Engineering must make AI aware of RetailOS state and provide context/tools/execution orchestration; it must not constrain Foundation Model reasoning, creativity or research. | Owner-confirmed direction | Conversation 2026-11-29/30; central goal of AI Engineering System | Formal architecture in HARNESS-A |
| IDEA-AI-002 | Skills are designed from the overall business capability needs of RetailOS, not one Skill per file, library or module. | Owner-confirmed direction | Conversation 2026-11-30 | Business capability mapping and Skill taxonomy in CAPABILITY-A |
| IDEA-AI-003 | Project Knowledge and History must be derived from repository documents, source, decisions and evidence; important conversation ideas must be captured in durable documents with provenance. | Owner-confirmed direction | Conversation 2026-11-30; continuity/loss-prevention requirement | Implement preservation and retrieval architecture in DOC-A / HARNESS-A |
| IDEA-AI-004 | AI should proactively explore and propose better technologies, libraries, APIs, frameworks, UX/UI, architecture and product directions when they can improve RetailOS. | Owner-confirmed direction | Conversation 2026-11-29/30 | Research/orchestration and proactive intelligence in HARNESS-A |
| IDEA-AI-005 | Important proposals need a verification framework: problem/opportunity, alternatives, evidence, trade-offs, feasibility, validation strategy and confidence classification. | Owner-confirmed direction | Prior AI capability architecture discussion captured in the supplied history | Formalize in HARNESS-A and evaluate in EVALUATION-A |
| IDEA-AI-006 | Distinguish Constraint, Convention and Preference so conventions/preferences do not become hard restrictions through repetition. | Owner-confirmed direction | Supplied conversation history and current DOC-A direction | Govern in AGENTS, Harness and Skills |

## 3. Open research opportunities

These are research prompts, not accepted requirements:

| ID | Opportunity | State | Revisit trigger |
|---|---|---|---|
| IDEA-RD-001 | Evaluate context retrieval strategies that preserve continuity while avoiding loading the entire repository on every task. | Open research | HARNESS-A architecture design |
| IDEA-RD-002 | Evaluate a durable idea-capture and retrieval workflow that links conversation-originated ideas to repository decisions and workstreams. | Open research | HARNESS-A / EVOLUTION-A |
| IDEA-RD-003 | Evaluate how Skills, Knowledge and MCP/Plugins combine into reusable capability packages without duplicating project facts. | Open research | CAPABILITY-A |
| IDEA-RD-004 | Evaluate proactive research/evaluation loops for new frontend libraries, browser APIs, interaction patterns and performance techniques. | Open research | HARNESS-A / CAPABILITY-A |

## 4. Entry lifecycle

`Captured → Classified → Researched → Proposed → Accepted / Deferred / Rejected → Implemented (if approved) → Evaluated`

An idea may return to Research when its dependencies, technology landscape or business context changes. Reopening an idea does not automatically reverse a prior rejection; the new evidence and changed assumptions must be recorded.
