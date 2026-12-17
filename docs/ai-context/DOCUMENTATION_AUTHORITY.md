# Documentation Authority & Conflict Resolution

**Owner:** Repository documentation governance  
**Last reconciled against DEV main:** `d5851db6043f1f8f7528fda0532413ecf3bbf945` (2026-12-17; Hamper domain tree added in this workstream)  
**Status:** Active governance map, established by DOC-A

## 1. Core rule

Authority is **concern-scoped**, not a single ranking in which one file overrides every other file. Each source owns a particular kind of truth. When sources disagree, first identify what question is being answered; do not select whichever document looks newest or most detailed.

## 2. Authority matrix

| Concern / question | Primary authority | Supporting sources | Not its authority |
|---|---|---|---|
| Repository-wide agent safety, workflow and permissions | `AGENTS.md` | Copilot instructions, Start Here, Skills | Product facts or current runtime state |
| Product principles and experience/creative workflow | `RETAILOS_PRODUCT_SKILL.md` plus explicit current owner direction | `DECISIONS.md`, `PROJECT_CONTEXT.md` | Domain implementation details |
| Owner-confirmed product/cross-domain decisions | `DECISIONS.md` | `PROJECT_CONTEXT.md`, relevant ADR/domain contracts | Detailed implementation status |
| Architecture decisions and technical invariants | `ARCHITECTURE.md` | Domain contracts, source/tests | Product styling preference or live PR status |
| Subsystem behavior and protected domain boundaries | Owning domain tree/contract (e.g. AUTH, RetailOS Data, Scanner, PWA, Journey, Stocktake Import) | Source, tests, migrations, CI and runtime evidence | Other domains or global project status |
| Feature business model, workflow, feature-owned cache/state and acceptance | Owning feature/domain contract | Feature roadmap, ED record, source/tests and runtime evidence | Shared platform contract or whole-app roadmap |
| Hamper Kit business model, three capability boundaries, feature caches, committed Hamper lifecycle and domain delivery status | docs/seasonal/hamper/README.md → BUSINESS_MODEL.md, HMP-RD-04-ARCHITECTURE-GATE.md, PCR01_DATA_ARCHITECTURE.md, ROADMAP.md, IMPLEMENTATION_STATUS.md | ED feature record, PCR-01 v1.2, RetailOS Data/AUTH contracts, source/tests/DEV evidence | Historical Hamper implementation, old Draft Library docs or global status summaries |
| RetailOS data architecture, Snapshot lifecycle, dataset policy and data operations | `docs/retailos-data/README.md` routes to `SYSTEM.md`, `LIFECYCLE.md`, `DATA_MAP.md`, `OPERATIONS.md` | ADR-045, PCR-01, source/tests and observed runtime | `docs/ai-context/` navigation/status summaries; target phases are not implementation proof |
| Complete experience workflow, composition, interaction, navigation, visual language and motion | `docs/experience-design/README.md`, `WORKFLOW.md`, `EXPERIENCE-ENGINE.md` | Product Skill, feature experience records, Design Intelligence knowledge | PCR-01 data continuity or domain business rules |
| Hamper Kit feature-specific experience architecture and element choreography | docs/experience-design/features/hamper-kit/FEATURE-EXPERIENCE.md under canonical ED standards | Hamper business model, PCR-01 data architecture, source/runtime prototype evidence | Hamper data truth or generic app navigation ownership |
| External design-source provenance, research method and original experience patterns | `docs/experience-design/knowledge/` | `retailos-experience-research` Skill, official source terms, feature records | Product fact authority, blanket license approval or dependency adoption |
| Progressive content readiness, reveal sequencing and motion presentation | `PCR_01_PROGRESSIVE_CONTENT_REVEAL.md` (PCR-01) | DS/PS contracts, owning feature/domain contracts | Proof of current runtime implementation or authorization for source changes |
| Implemented behavior | Current source, tests, configuration and observed runtime | Domain contract and implementation evidence | Product intent if source is known to be wrong |
| Current branch, commit, PR, CI and deployment | Live GitHub state | `IMPLEMENTATION_STATUS.md` | Historical audit or handoff checkpoint |
| Current project snapshot and acceptance gaps | `IMPLEMENTATION_STATUS.md`, reconciled with live evidence | `INDEX.md` | Future scope |
| Repository-wide workstream coordination and handoff routing | `AI_HANDOFF.md` + `WORKSTREAM_COORDINATION.md` | Domain `IMPLEMENTATION_STATUS.md` and active PR/CI records | Detailed domain contract or implementation truth |
| Future work and sequencing | `ROADMAP.md` and owner-approved workstream roadmaps | Decision records | Current implementation state |
| Navigation and selective context loading | `INDEX.md` | `DOCUMENTATION_CATALOG.md` | Detailed policy or implementation |
| Concurrent workstream ownership, branch coordination and handoff | `WORKSTREAM_COORDINATION.md` | `AI_HANDOFF.md`, domain status files, PR/CI evidence | Domain technical contracts or implementation truth |
| Complete document inventory | `DOCUMENTATION_CATALOG.md` | Git tree at recorded baseline | Authority over the content it catalogs |
| Knowledge/history provenance and preservation | `KNOWLEDGE_PRESERVATION_MAP.md` | Owning documents, source and evidence | Replacing domain facts |
| Durable proposed/accepted/deferred ideas | `IDEA_REGISTER.md` | Decision records, research and conversation capture | Approval to implement |
| Reusable task methods | Relevant Skill | CORE and domain contracts | Project fact store or closed-world reasoning |
| Technology options and adoption evaluation | `TECHNOLOGY_RADAR.md` plus current research | Official docs, benchmarks, compatibility evidence | Adoption authorization |
| Removal/deprecation | `DEPRECATION_REGISTER.md` | Consumer trace, tests, owning docs | Blanket permission to delete |

## 3. Constraint, Convention and Preference

- **Constraint:** a verified technical invariant, safety requirement, compatibility boundary or explicit owner decision within its stated scope. Changing it requires evidence, an explicit migration decision and validation.
- **Convention:** an established way of working that improves consistency. It can be challenged when another approach has better evidence or outcomes.
- **Preference:** a contextual product or creative choice. It is not automatically global or permanent.

Do not promote a convention or preference into a hard constraint by repeating it in multiple prompts or Skills.

## 4. Conflict-resolution protocol

1. **Name the conflict.** Record the exact claims, sources, dates and baseline. Do not silently choose one.
2. **Classify the question.** Is it about owner intent, implemented behavior, architecture, domain contract, volatile status, historical rationale or future proposal?
3. **Check provenance.** Verify source SHA, PR/CI, test, runtime/device evidence and the date/scope of each document.
4. **Apply the correct owner.** Use the matrix above. For current implementation, inspect source/tests; for current GitHub status, query GitHub; for owner direction, use explicit current owner decisions.
5. **Preserve unresolved information.** If evidence is insufficient, mark it Review Required / Unverified and carry it into SRC-A or the relevant workstream.
6. **Reconcile with a trace.** Update the owning document, link from navigation/status documents and retain the previous claim as historical evidence when it has unique value.
7. **Do not create parallel authority.** Other documents should link to the owner rather than copy its complete policy.

## 5. Knowledge state vocabulary

| State | Meaning |
|---|---|
| Verified Current | Reconciled against the current relevant baseline/evidence |
| Historical Verified | Correct for its recorded historical baseline |
| Superseded | Replaced by a newer accepted decision or implementation |
| Deprecated | No longer recommended for use; removal is separately governed |
| Experimental | Tested or explored but not accepted as production behavior |
| Failed Experiment | A failed approach with symptom, conditions and cause preserved |
| Proposed | Candidate idea or solution, not yet accepted |
| Deferred | Delayed due to a recorded dependency, priority or resource constraint |
| Unverified | Evidence is insufficient or has not been checked |
| Review Required | Potentially useful, but must be reconciled before it is relied on |

## 6. Required handling

- A document's date or commit SHA is a provenance marker, not proof that its claims are still current.
- A merged PR proves integration into a branch; it does not by itself prove deployment or physical-device acceptance.
- Green CI proves only the checks that ran on that exact commit.
- A historical audit remains valuable as evidence even when its proposed implementation is no longer current.
- A Skill describes reusable methods. It must not become the authority for RetailOS project facts.
- Harness Engineering must provide context, tools, execution and verification without constraining Foundation Model research, reasoning, critique or creativity.
