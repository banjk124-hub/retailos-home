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

## 3. Owner-confirmed RetailOS architecture directions — pending technical design

These entries record the owner's intended product/architecture direction. They are **not approved implementation decisions, technology selections, database schemas or synchronization contracts**.

| ID | Direction | State | Origin / rationale | Next treatment |
|---|---|---|---|---|
| IDEA-ARCH-001 | RetailOS is intended for one store. Favor a Free-first, cost-conscious architecture; keep as much business logic and computation in the frontend/device as practical. Not every dataset requires a database. | Owner-confirmed direction; technical design open | Conversation 2026-11-30 | Evaluate in a dedicated Local-first Data Architecture workstream; do not infer multi-store requirements |
| IDEA-ARCH-002 | Prefer local-first operation: the app should start from local app/data state, remain useful offline where the feature allows it, and receive cloud data in the background or on an explicit/event-driven trigger. Avoid making app entry wait for a full sync or recompute everything. | Owner-confirmed direction; technical design open | Conversation 2026-11-30; avoid an AppSheet-like sync-gated experience | Define local persistence, disposable cache, freshness/versioning, selective refresh and affected-computation invalidation |
| IDEA-ARCH-003 | Treat Cloud as selective infrastructure: it may distribute datasets to devices, provide backend capabilities, or synchronize only those data classes that need cross-device sharing/realtime. Future features may be local-only, eventual-sync or hybrid/realtime. | Owner-confirmed direction; technical design open | Conversation 2026-11-30 | Classify data by ownership, mutability, sharing and consistency needs; research conflict handling and sync modes |
| IDEA-ARCH-004 | Prototype is developed under the personal Gmail environment; accepted capabilities are promoted to the supermarket Production repository/account and deployed separately. If a feature uses backend data, its schema/configuration/migrations must be reproducibly established in Prototype and promoted to Production with environment separation. | Owner-confirmed direction; promotion design open | Conversation 2026-11-30 | Define reproducible migrations, environment configuration, secrets, seed/sample data and controlled production data onboarding |
| IDEA-ARCH-005 | Cloudflare Pages and Supabase are candidate components for the future Production architecture, not yet mandatory or exclusive choices. Maximize free tiers without coupling application architecture to one provider's free-plan limits. | Candidate technology direction; not selected | Conversation 2026-11-30 | Compare current quotas, limits, security, portability, operational cost and alternatives before selection |

## 4. Open research opportunities

These are research prompts, not accepted requirements:

| ID | Opportunity | State | Revisit trigger |
|---|---|---|---|
| IDEA-RD-001 | Evaluate context retrieval strategies that preserve continuity while avoiding loading the entire repository on every task. | Open research | HARNESS-A architecture design |
| IDEA-RD-002 | Evaluate a durable idea-capture and retrieval workflow that links conversation-originated ideas to repository decisions and workstreams. | Open research | HARNESS-A / EVOLUTION-A |
| IDEA-RD-003 | Evaluate how Skills, Knowledge and MCP/Plugins combine into reusable capability packages without duplicating project facts. | Open research | CAPABILITY-A |
| IDEA-RD-004 | Evaluate proactive research/evaluation loops for new frontend libraries, browser APIs, interaction patterns and performance techniques. | Open research | HARNESS-A / CAPABILITY-A |
| IDEA-RD-005 | Compare Local-first PWA storage and selective synchronization architectures for a single-store, multi-device environment, including offline writes, conflict policy, versioning and recovery. | Open research | After SRC-A; dedicated Local-first Data Architecture workstream |
| IDEA-RD-006 | Evaluate Cloudflare, Supabase and viable alternatives against current free-tier quotas, security, portability and Production promotion requirements. | Open research | Before introducing real Production data or selecting a backend |
| IDEA-RD-007 | Define a reproducible Prototype-to-Production promotion process for source, schema migrations, configuration, secrets and data onboarding. | Open research | Before first real backend-backed feature is promoted |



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
