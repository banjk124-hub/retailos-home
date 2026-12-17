# RetailOS Documentation Catalog

**Inventory baseline:** Hamper rebuild branch at `bc4da1b3bde628de13b787bfedca3d02ba7e95ba`  
**Inventory date:** 2026-12-17  
**Tracked Markdown files:** 153  
**Scope:** All tracked `.md` files in the branch tree at the baseline above. Earlier 82-file DOC-A inventory remains a historical baseline.

## Purpose and use

This catalog records each document's primary responsibility and operational classification. It is an inventory, not a replacement for the owning document. Use [DOCUMENTATION_AUTHORITY.md](./DOCUMENTATION_AUTHORITY.md) to resolve authority and [INDEX.md](./INDEX.md) to route into the relevant context. A historical file may contain valuable technical facts; its classification prevents old status or proposals from silently becoming current instructions.

## Full inventory

| Path | Primary responsibility | Classification / disposition |
|---|---|---|
| `.github/copilot-instructions.md` | Editor/agent-specific entry instructions | Current adapter; routes to AGENTS and canonical context |
| `.github/skills/retailos-audit/SKILL.md` | Read-only, source-grounded audit method | Active task Skill; workflow, not project facts |
| `.github/skills/retailos-core/SKILL.md` | Shared engineering reasoning, safety and evidence method | Active CORE Skill; workflow, not project facts |
| `.github/skills/retailos-implementation/SKILL.md` | Approved implementation and validation workflow | Active task Skill; workflow, not project facts |
| `.github/skills/retailos-technical-research/SKILL.md` | External technical research and option evaluation | Active task Skill; workflow, not project facts |
| `AGENTS.md` | Repository mission, authority, safety and mandatory operating contract | Primary always-on repository instruction |
| `README.md` | Public/project entry, setup and important limits | Project entry; not technical authority |
| `docs/ai-context/ACCEPTANCE_CHECKLIST.md` | Cross-feature implementation/release checklist | Operational checklist; verify task applicability |
| `docs/ai-context/AI_CAPABILITY_EVALUATION.md` | Existing scenario-based AI workflow evaluation | Baseline; expand in EVALUATION-A |
| `docs/ai-context/AI_CAPABILITY_SYSTEM.md` | Existing AI workflow/project intelligence/execution model | Baseline; reassess in HARNESS-A/CAPABILITY-A |
| `docs/ai-context/AI_HANDOFF.md` | Current continuation point and active workstream context | Volatile handoff; update at each workstream boundary |
| `docs/ai-context/ARCHITECTURE.md` | Architecture Decision Records and technical invariants | Technical architecture authority; ADR identifiers are unique after DOC-A |
| `docs/ai-context/AUDIT_01_RUNTIME_OWNERSHIP.md` | Runtime ownership and source architecture audit | Historical/source evidence; revalidate before reuse |
| `docs/ai-context/AUDIT_02_IMPLEMENTATION.md` | Ownership implementation and follow-up evidence | Historical implementation evidence |
| `docs/ai-context/AUDIT_02_SHARED_FEATURE_OWNERSHIP.md` | Shared/feature ownership audit | Historical source evidence; current contracts take precedence |
| `docs/ai-context/AUDIT_03B_CSS_CASCADE_OWNERSHIP.md` | CSS cascade ownership audit | Historical/source evidence; retain evidence limits |
| `docs/ai-context/AUDIT_03C_BROWSER_ACCEPTANCE_FOLLOWUP.md` | Browser acceptance evidence and CI failure triage | Historical validation evidence; device acceptance remains distinct |
| `docs/ai-context/AUDIT_03C_CSS_FOUNDATION_OWNERSHIP_POLICY.md` | CSS foundation ownership policy and source audit | Policy/evidence; reconcile with current source when changing CSS |
| `docs/ai-context/AUDIT_03E_CSS_OWNERSHIP_CLOSURE.md` | CSS ownership closure and physical-device boundary | Closure evidence; physical-device gates remain separate |
| `docs/ai-context/AUDIT_03_CSS_DESIGN_FOUNDATION.md` | CSS/design foundation audit | Historical audit evidence; not a visual-style authority |
| `docs/ai-context/AUDIT_JRN_03_PAGE_HOST.md` | Page Host and independent workspace source audit | Historical source evidence; JRN-05/JRN-06 records supersede earlier lifecycle observations |
| `docs/ai-context/CHANGELOG_AI.md` | Chronological AI engineering and repository change log | Append-only implementation history; not current status |
| `docs/ai-context/COMPONENT_AND_PATTERN_GOVERNANCE.md` | Shared component/pattern ownership and promotion rules | Current governance contract for reuse; no implementation authorization by itself |
| `docs/ai-context/CSS_01_CSS_OWNERSHIP_MIGRATION.md` | CSS ownership migration audit and bounded implementation evidence | Historical/current migration record; inspect latest closure and source |
| `docs/ai-context/DECISIONS.md` | Owner-confirmed product and cross-domain decisions | Product/cross-domain decision authority |
| `docs/ai-context/DEPRECATION_REGISTER.md` | Deprecation lifecycle, evidence and removal records | Removal governance authority; not blanket deletion permission |
| `docs/ai-context/EXPERIENCE_SYSTEM_SPEC.md` | Application Journey, Shell, Page lifecycle and source-reconciled Page transition behavior | Current architecture contract; feature-level choreography and engine strategy are owned by docs/experience-design/EXPERIENCE-ENGINE.md |
| `docs/experience-design/EXPERIENCE-ENGINE.md` | ED experience composition, Page/Tab/View/Overlay navigation, element choreography, interaction feedback and motion engine strategy | Canonical ED specification; feature-local engines and combined technologies are allowed; implementation evidence remains separate |
| `docs/ai-context/HOME_PERFORMANCE_RECONCILIATION.md` | Home performance branch reconciliation | Historical evidence; no current performance claim without fresh measurement |
| `docs/ai-context/IMPLEMENTATION_STATUS.md` | Current verified implementation, CI and acceptance state | Volatile status authority; GitHub/source must be rechecked |
| `docs/ai-context/INDEX.md` | Canonical documentation navigation and selective context router | Navigation authority; does not replace owning documents |
| `docs/ai-context/JRN_03B_STOCKTAKE_PAGE.md` | Stocktake Page extraction and ownership record | Completed implementation evidence; retain feature boundaries |
| `docs/ai-context/JRN_03C_STOCKTAKE_IMPORT_PAGE.md` | Stocktake Import Page extraction and ownership record | Completed implementation evidence; retain parser/session boundaries |
| `docs/ai-context/JRN_03D_A_HOME_OWNERSHIP_AUDIT.md` | Home ownership and Journey lifecycle closeout | Completed workstream evidence; source baseline is historical |
| `docs/ai-context/JRN_05A_APPLICATION_JOURNEY_AUDIT.md` | Application Journey source audit | Historical source audit; implementation outcomes in JRN-05C and later |
| `docs/ai-context/JRN_05B_PAGE_TRANSITION_LIFECYCLE_CONTRACT.md` | Page transition lifecycle contract | Design contract with implementation outcome recorded in JRN-05C; revalidate before reuse |
| `docs/ai-context/JRN_05C_RUNTIME_LIFECYCLE_IMPLEMENTATION.md` | Journey runtime lifecycle implementation evidence | Implementation authority for its recorded baseline; later Journey work extends it |
| `docs/ai-context/JRN_06A_SOURCE_AUDIT.md` | System Journey/exit confirmation/Overlay source audit | Completed audit evidence |
| `docs/ai-context/JRN_06B_IMPLEMENTATION.md` | System-owned exit confirmation implementation | Completed implementation evidence |
| `docs/ai-context/JRN_06C_AUDIT_IMPLEMENTATION.md` | Journey direction and motion audit/implementation | Historical phase evidence; motion contract must be reconciled against current source in SRC-A |
| `docs/ai-context/JRN_06D_INTEGRATION_REGRESSION.md` | Journey integration regression and validation | Current completed phase record; PR #256 merged |
| `docs/ai-context/JRN_06_SYSTEM_JOURNEY_ROADMAP.md` | Owner-approved JRN-06 phase sequence and acceptance contract | Current Journey roadmap; JRN-06A–06D complete, JRN-06E next |
| `docs/ai-context/PERFORMANCE_BUNDLE_PWA.md` | Bundle, code-splitting and PWA cache architecture | Technical guidance; historical P3–P4 cache policy explicitly superseded by PWA_RUNTIME_RELEASE |
| `docs/ai-context/PLATFORM_CAPABILITY_MATRIX.md` | Owner-confirmed Desktop/Tablet/Mobile capability policy | Current product capability policy; implementation state is separate |
| `docs/ai-context/PLATFORM_EXPERIENCE_ARCHITECTURE_AUDIT.md` | Pre-SH-01 platform/shell/PWA/CSS source audit | Historical audit; SH-01 and current matrix supersede old state claims |
| `docs/ai-context/PROJECT_CONTEXT.md` | Durable project facts, owner direction and product constraints | Durable context; avoid volatile PR/status duplication |
| `docs/ai-context/PROJECT_MAP.md` | Source/test directory map and inspection hints | Navigation aid only; must be verified against current tree/imports |
| `docs/ai-context/PWA_RUNTIME_RELEASE.md` | PWA update, release staging, activation and rollback contract | Canonical PWA release contract; 2026-11-16 status snapshot is historical and SRC-A must reconcile runtime |
| `docs/ai-context/RETAILOS_GOVERNANCE_INVENTORY_AUDIT.md` | BATCH 00 governance inventory and audit findings | Historical audit; not current authority or current status |
| `docs/ai-context/RETAILOS_PRODUCT_SKILL.md` | Product, experience, creative exploration and engineering workflow | Product-wide workflow authority; does not replace domain contracts or owner approval |
| `docs/ai-context/ROADMAP.md` | Project workstream sequence, dependencies and future scope | Planning authority; not implementation status |
| `docs/ai-context/SCANNER_ENGINE.md` | Canonical production Scanner specification | Scanner domain contract; last reconciled 2026-11-24, revalidate in SRC-A |
| `docs/ai-context/SCANNER_HISTORY.md` | Scanner investigations, decisions, retired prototypes and phase evidence | Historical archive; not current production instructions |
| `docs/ai-context/SESSION_LOG.md` | Chronological project/session continuity log | History only; AI_HANDOFF owns the current continuation point |
| `docs/ai-context/SH-01_SHELL_PRESENTATION_OWNERSHIP.md` | Authenticated Shell and platform presentation ownership | Completed implementation/domain evidence; physical-device acceptance remains separate |
| `docs/ai-context/STOCKTAKE_FILE_IMPORT.md` | Stocktake Import business and technical implementation contract | Canonical behavior/technical contract for the module |
| `docs/ai-context/TECHNOLOGY_RADAR.md` | Technology options, evaluation evidence and adoption status | Research/evaluation register; entries do not authorize adoption |
| `docs/ai-context/TERMINOLOGY_GLOSSARY.md` | Project terminology and status vocabulary | Terminology authority |
| `docs/ai-context/UI_COMPONENT_SPEC_TEMPLATE.md` | UI component specification template and historical design reference | Reference/template only; not an independent governing standard |
| `docs/ai-context/UI_INTERACTION_RESPONSIVENESS_AUDIT.md` | Interaction immediacy and responsiveness audit | Implementation evidence; validate baseline and physical-device gates |
| `docs/ai-context/UI_OVERLAY_ACCEPTANCE.md` | Cross-platform overlay acceptance matrix | Acceptance checklist; physical-device rows remain unverified until performed |
| `docs/ai-context/UI_OVERLAY_ARCHITECTURE.md` | Overlay, viewport, scroll-lock and exit-confirmation architecture | Current Overlay domain contract; verify source before changes |
| `docs/ai-context/UI_UX_COMPONENT_AUDIT.md` | UI/UX component inventory and ownership audit | Historical source audit; authority notice applies |
| `docs/ai-context/UI_UX_DOCUMENT_CONSOLIDATION.md` | Prior UI/UX document consolidation record | Historical change record; useful for traceability |
| `docs/ai-context/UI_UX_M0_A1_ARCHITECTURE_AUDIT.md` | M0-A1 source architecture audit | Historical source evidence; not current visual authority |
| `docs/ai-context/UI_UX_M0_A1_SCREEN_BLUEPRINTS.md` | M0-A1 screen structural blueprints | Historical design proposal; not owner-approved final visual direction |
| `docs/ai-context/UI_UX_M0_A2_DESIGN_SYSTEM_CSS_AUDIT.md` | M0-A2 design-system/CSS audit and CI evidence | Historical audit; revalidate source and do not infer current aesthetic authority |
| `docs/ai-context/UI_UX_M0_A_EXECUTION_RECORD.md` | M0-A execution and Login implementation history | Historical execution record; Figma exploration is not an acceptance gate |
| `docs/ai-context/UI_UX_M0_A_SOURCE_BASELINE_AUDIT.md` | M0-A source baseline audit | Historical source evidence; current state must be rechecked |
| `docs/ai-context/UI_UX_M0_A_STRUCTURAL_BLUEPRINT.md` | M0-A product-wide structural blueprint | Historical proposal; not a mandatory layout or visual system |
| `docs/ai-context/UI_UX_M0_GOVERNING_SPEC.md` | Withdrawn global visual direction | Superseded 2026-11-26; retained as historical evidence only |
| `docs/ai-context/UI_UX_PHASE_00_AUDIT.md` | UI/UX Phase 00 repository audit and decision closure | Historical audit; authority notice applies |
| `docs/ai-context/UI_UX_PHASE_01B_SHELL_NAVIGATION.md` | UI-01B Shell/navigation implementation record | Completed phase evidence; verify current source before reuse |
| `docs/ai-context/UI_UX_PHASE_01_FOUNDATION.md` | UI-01 design foundation implementation record | Completed/partial phase evidence; no global style authority |
| `docs/ai-context/UI_UX_PHASE_02_HOME_OWNERSHIP.md` | UI-02 Home ownership implementation record | Completed implementation evidence || `docs/ai-context/UI_UX_PHASE_03_CSS_CONSOLIDATION.md` | UI-03 CSS consolidation implementation record | Completed implementation evidence; not authorization for further broad cleanup |
| `docs/ai-context/UI_UX_PHASE_04_FEATURE_PRESENTATION.md` | UI-04 feature presentation migration record | Completed implementation evidence; physical-device acceptance remains separate |
| `docs/ai-context/UI_UX_SCREEN_BLUEPRINTS.md` | Detailed screen-level blueprints | Historical proposal/reference; not a global visual constraint |
| `docs/ai-context/UI_UX_SCREEN_MAP.md` | AS-IS screen/interaction map and TO-BE IA proposals | Historical source map and proposal; revalidate current screen behavior |
| `docs/ai-context/UI_UX_TECHNOLOGY_AUDIT.md` | Browser-native and UI technology research | Historical research; current compatibility and browser support must be rechecked |
| `docs/ai-context/modules/EXPORT_FILE.md` | Stocktake Import module status, PR history and resume procedure | Operational status/handoff only; STOCKTAKE_FILE_IMPORT.md owns the detailed contract |
| `docs/implementation/LOGIN_PHASE2_HISTORY.md` | Consolidated Login Phase 2 history snapshots | Historical archive; snapshots intentionally remain distinct |
| `prompts/START_HERE.md` | Session-start and task-entry prompt templates | Session routing; not a substitute for AGENTS or INDEX |

## Newly added after the DOC-A inventory baseline

| Path | Responsibility |
|---|---|
| `DOCUMENTATION_CATALOG.md` | Complete 82-file inventory at the verified baseline and role classification |
| `DOCUMENTATION_AUTHORITY.md` | Concern-scoped authority, conflict resolution and status vocabulary |
| `KNOWLEDGE_PRESERVATION_MAP.md` | Knowledge/History provenance, preservation and continuity model |
| `IDEA_REGISTER.md` | Durable capture of owner-confirmed directions and high-value open ideas |
| `DOC_A_CLOSEOUT.md` | DOC-A1–DOC-A5 method, changes, validation and limitations |
| `DS_00_DESIGN_SYSTEM_SOURCE_AUDIT.md` | Current-main Design System source inventory, ownership findings and DS-01 onward sequence |

| `docs/ai-context/DS_01_TYPOGRAPHY_BRAND.md` | DS-01 shared Typography/Brand source audit, implementation scope, font-candidate evaluation and acceptance gates | Merged phase record; manual offline/device evidence remains separate |
| `docs/ai-context/DS_02_SEMANTIC_COLOR_SYSTEM.md` | DS-02 semantic color source audit, selected palette, merge evidence, token contract and remaining completion gates | Merged phase record; DS-03 tracks remaining migration/runtime/visual acceptance |
| `docs/ai-context/DS_03B_RESIDUAL_COLOR_AUDIT.md` | Residual semantic-color audit and implementation history for DS-03B/03C/03D/03E | Current Design System color-migration authority; §12 records DS-03E source audit, bounded migrations, regression coverage and remaining visual/device acceptance gates |

## Presentation System additions — 2026-12-02

The following records were added after the historical inventory baseline above; they are included here without rewriting the earlier tracked-file count or baseline claim.

| Path | Primary responsibility | Classification / disposition |
|---|---|---|
| `docs/ai-context/PS_01_WHOLE_APP_PRESENTATION_AUDIT.md` | Whole-app visual presentation architecture, ownership map and source evidence | Current audit evidence at the recorded main baseline; not an approved visual direction |
| `docs/ai-context/PS_02_PRESENTATION_GRAMMAR_GEOMETRY.md` | Page hierarchy, archetypes, containers, spacing, density and responsive geometry | Proposed presentation contract; no source migration |
| `docs/ai-context/PS_03_SURFACE_DEPTH_EFFECTS.md` | Surface hierarchy, depth/elevation, compositing, overlays, decorative effects and performance guardrails | Proposed presentation contract; no source migration |
| `docs/ai-context/PS_04_NAVIGATION_DOCK_PERSISTENT_ACTIONS.md` | Navigation taxonomy, platform renderers, Dock, Module Library, quick actions, persistent/contextual ownership and behavior/accessibility acceptance | Source-grounded proposed contract; documentation-only, no runtime migration |
| `docs/ai-context/PS_05_TYPOGRAPHY_ICON_COMPOSITION.md` | Typography hierarchy and icon semantics/composition across Vietnamese retail content and operational workflows | Documentation-only audit/contract; merged into PS-04 branch, not yet integrated into main |
| `docs/ai-context/PS_06_PAGE_WORKFLOW_PRESENTATION.md` | Whole-app experience mapping, creative exploration, page blueprints, replacement/extension governance and PS-06A–E sequence | Active discovery/design workstream; PS-06A audit, PS-06B creative exploration, PS-06C five representative Page/workflow blueprints and PS-06D cross-page coherence/migration map and PS-06E owner decision package complete at documentation/design-planning level; E-01–E-04 approved; PS-07 prototype/evaluation authorized; PS-08 production migration not authorized; DS-03 remains evidence-gated; no runtime implementation |
| `docs/ai-context/PS_08_HOME_SOURCE_AUDIT.md` | Current Home React/CSS ownership map, ordered import/global cascade boundaries, flattening strategy and protected acceptance gates at DEV main `7ec7d523` | Current PS-08 source audit; static evidence only, computed-style winner map pending |
| `docs/ai-context/PS_05_TYPOGRAPHY_ICON_COMPOSITION.md` | Typography hierarchy/composition, Vietnamese retail content, numeric/identifier treatment, icon semantics, accessibility and responsive optical review | Source-grounded proposed contract; documentation-only, no source migration |

| `docs/ai-context/PS_07_RUNTIME_PROTOTYPE_EVALUATION.md` | Source audit, feature-owner tracing, isolated interactive prototype, evaluation matrix and PS-08 evidence gates | Current PS-07 workstream; source audit, baseline and four-variant prototype browser CI verified; comparative recommendation recorded; device/user/accessibility/performance acceptance pending |
| `docs/prototypes/ps-07/index.html` | Isolated four-variant interactive presentation prototype | Experimental artifact; fixtures only, not production runtime |
| `docs/prototypes/ps-07/README.md` | Prototype setup, interactions, fixture boundary and verification instructions | Prototype guide; not production documentation |


## RetailOS Data knowledge tree addition — 2026-12-09

| Path | Primary responsibility | Classification / disposition |
|---|---|---|
| `docs/retailos-data/README.md` | Entry point, document tree, reading order and current data-system evidence | Canonical domain navigation; status must be reconciled with runtime evidence |
| `docs/retailos-data/SYSTEM.md` | Cloud Snapshot, device Shared Cache and feature data lifecycle architecture | Canonical data architecture contract; separates target from verified current runtime |
| `docs/retailos-data/LIFECYCLE.md` | SL-01–SL-07 phase goals, current evidence, gaps and acceptance criteria | Canonical data lifecycle roadmap/acceptance; target, not implementation proof |
| `docs/retailos-data/DATA_MAP.md` | Source workbook, dataset/schema inventory, update classes and feature dependency/output mapping | Canonical data inventory; unknown consumers/policies remain explicitly unverified |
| `docs/retailos-data/OPERATIONS.md` | DEV infrastructure, publisher/API, IndexedDB operations, runbook and verification evidence | Operational authority; current runtime and target lifecycle are clearly separated |

## Progressive Content Reveal addition — 2026-12-08

| `docs/ai-context/PCR_01_PROGRESSIVE_CONTENT_REVEAL.md` | Application-wide progressive content readiness, reveal sequencing, data-driven visualization, non-blocking interaction, continuity, runtime and reduced-motion requirements | Baseline application experience standard; presentation contract, not proof of current runtime implementation |



## Domain tree and coordination additions — 2026-12-14

| Path | Primary responsibility | Classification / disposition |
|---|---|---|
| `docs/retailos-auth/README.md` | AUTH entry point, reading routes and protected invariants | Canonical AUTH domain entry |
| `docs/retailos-auth/SYSTEM.md` | AUTH architecture, trust boundaries and runtime flows | Canonical AUTH architecture |
| `docs/retailos-auth/IDENTITY_ACCESS.md` | Employee identity bridge, system roles and organizational attributes | Canonical identity/access contract |
| `docs/retailos-auth/SESSION_SECURITY.md` | JWT, session epoch, live-session RPCs, password and offline boundaries | Canonical session/security contract; contains open policy finding |
| `docs/retailos-auth/ACCOUNT_LIFECYCLE.md` | Owner bootstrap, provisioning, reset, suspend, activate and delete | Canonical account lifecycle |
| `docs/retailos-auth/API_CONTRACT.md` | Auth Worker endpoints, request shapes and authorization | Canonical API contract |
| `docs/retailos-auth/CLIENT_INTEGRATION.md` | PWA login, session restore, identity persistence and account UI | Canonical client integration |
| `docs/retailos-auth/DATABASE_SECURITY.md` | Supabase AUTH tables, RLS, RPCs, grants and migrations | Canonical DB/security contract; DEV evidence dated |
| `docs/retailos-auth/OPERATIONS.md` | DEV Worker config, secrets, rate limits, deployment and readiness | AUTH DEV operations; no Production authority |
| `docs/retailos-auth/TESTING_ACCEPTANCE.md` | Automated tests, CI evidence and runtime acceptance gates | AUTH validation authority |
| `docs/retailos-auth/INTEGRATION_MAP.md` | AUTH consumers and cross-domain handoff | AUTH integration authority |
| `docs/retailos-auth/IMPLEMENTATION_STATUS.md` | Current AUTH implementation, DEV deployment/database state and open findings | Volatile domain status |
| `docs/retailos-auth/HISTORY.md` | AUTH milestones, PRs, migrations and rationale | AUTH-specific history |
| `docs/ai-context/WORKSTREAM_COORDINATION.md` | Parallel workstream model, branch ownership, integration order and handoff | Shared cross-domain coordination contract |
| `docs/architecture/AUTH_SYSTEM.md` | Legacy AUTH system-summary location | Pointer to canonical AUTH tree; not independent specification |
| `docs/architecture/AUTH_PROVISIONED_ACCOUNTS.md` | Provisioned employee account model and original implementation history | Historical pointer; current contract lives in AUTH tree |
| `docs/architecture/AUTH_HARDENING_READINESS.md` | Staged AUTH hardening/readiness checkpoints | Historical record; current state lives in AUTH tree |
| `workers/retailos-auth/README.md` | Worker-local setup and operational commands | Worker operations guide; domain tree owns system/API contracts |

## Hamper Kit rebuild additions — 2026-12-17

| Path | Primary responsibility | Classification / disposition |
|---|---|---|
| `docs/seasonal/hamper/README.md` | Hamper domain entry point, authority map, boundaries and reading order | Canonical Hamper domain navigation |
| `docs/seasonal/hamper/BUSINESS_MODEL.md` | Three peer capabilities, committed Hamper lifecycle, Gift Set/Product Line semantics and complete capability discovery inventory | Current business model; inherited historical rules explicitly marked for revalidation |
| `docs/seasonal/hamper/PCR01_DATA_ARCHITECTURE.md` | Seasonal source mapping, three separate feature caches, transient Working State, commit, Supabase and cross-device reconciliation | Target data architecture; no schema/runtime implementation implied |
| `docs/seasonal/hamper/ROADMAP.md` | HMP-RD phases, architecture gate, vertical-slice sequence and acceptance | Current Hamper delivery authority |
| `docs/seasonal/hamper/IMPLEMENTATION_STATUS.md` | Verified clean-slate state, merged static entry, current architecture and open gates | Volatile Hamper status; recheck live source/CI |
| `docs/experience-design/features/hamper-kit/FEATURE-EXPERIENCE.md` | Complete Hamper Kit ED architecture: Page/View map, journeys, surface/layout, visual language, interaction and motion choreography | Canonical feature ED record; visual/runtime acceptance remains open |

## Design Intelligence knowledge addition — 2026-12-14

| Path | Responsibility | Classification |
|---|---|---|
| `docs/experience-design/knowledge/README.md` | Design Intelligence entry point, authority boundaries and research lifecycle | Current navigation/operating authority for external design knowledge |
| `docs/experience-design/knowledge/SOURCE_CATALOG.md` | External source candidates, access, license and research status | Research register; recheck volatile terms before use |
| `docs/experience-design/knowledge/RESEARCH_PROTOCOL.md` | Method for discovering, inspecting, decomposing, adapting and validating references | Workflow |
| `docs/experience-design/knowledge/PATTERN_LIBRARY.md` | Original transferable principles and context-specific observations | Research knowledge; not a component mandate |
| `docs/experience-design/knowledge/VISUAL_LANGUAGE.md` | Whole-product coherence with feature-local visual expression | Design-governance extension; complements DS/PS/ED |
| `docs/experience-design/knowledge/PROVENANCE_AND_ADOPTION.md` | Rights, source provenance, access restrictions and adoption gates | Governance reference |
| `.github/skills/retailos-experience-research/SKILL.md` | Repeatable external experience research and adaptation workflow | TASK Skill; does not own product facts or replace ED/PCR-01 |


## Classification rules

- **Current authority:** owns a clearly defined concern and can guide work within that scope.
- **Current status:** volatile state; must be reconciled against live GitHub/source before action.
- **Contract:** defines intended domain behavior or technical invariants; source/test reconciliation is required for implementation claims.
- **Workflow / Skill:** defines how to perform work; does not own project facts or restrict model intelligence.
- **Audit / evidence:** records what was observed at a specific baseline; never assume it describes current source.
- **Historical / archive:** preserves decisions, experiments and context; consult when relevant, do not treat as current instructions.
- **Proposal / research:** informs exploration; not an accepted decision or adoption authorization.

## Inventory limitations

The inventory covers tracked Markdown files at the recorded Git tree. It does not claim to inventory every non-Markdown artifact, external Figma/Canva asset, GitHub discussion, connected app record or local uncommitted file. Those sources require their own retrieval and provenance when a task depends on them.



## HMP-RD-04 architecture gate addition — 2026-12-17

| Path | Primary responsibility | Classification |
|---|---|---|
| `docs/seasonal/hamper/HMP-RD-04-ARCHITECTURE-GATE.md` | Integrated business/source/cache/identity/price/stock/commit/security/ED decisions, explicit blockers, implementation readiness and exit criteria | Current HMP-RD-04 decision authority |
