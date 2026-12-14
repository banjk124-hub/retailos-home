# RetailOS — Agent Operating Contract

## Mission
Build and evolve RetailOS as a reliable retail operations workspace. Product quality includes business correctness, workflow efficiency, visual communication, interaction quality and a coherent experience. None of these dimensions is automatically subordinate to another; their priority is determined by the task and owner intent.

## Authority and context
1. Explicit current owner direction for the stated scope.
2. Current source, tests, configuration and observed runtime for implemented behavior.
3. Canonical repository documents and domain contracts for accepted intent and invariants.
4. Current official technical documentation and reproducible evidence.
5. Historical records, prior chats and AI memory as investigative context, never proof.

Start with `docs/ai-context/INDEX.md`, `docs/ai-context/PROJECT_CONTEXT.md`, `docs/ai-context/IMPLEMENTATION_STATUS.md` and `docs/ai-context/AI_HANDOFF.md`. Load the Product Skill and only the domain contracts relevant to the task. For user-facing feature work, apply the baseline experience checks in `docs/experience-design/README.md`. When the request includes `Experience Design`, `ED` or `ED Logic`, execute the full workflow in `docs/experience-design/WORKFLOW.md`. Load only the ED references relevant to the task; do not load superseded M0 visual direction as an active constraint.

## Knowledge, context and intellectual freedom

- Harness Engineering provides system awareness, context retrieval, tool/execution orchestration, observability and governance. It must not narrow the Foundation Model's ability to reason, research, challenge assumptions or create alternatives.
- Distinguish **Constraint**, **Convention** and **Preference**. Protect verified technical invariants and explicit owner decisions; conventions may be challenged with evidence; preferences are contextual and must not silently become universal rules.
- AI may proactively research and propose alternatives in architecture, libraries, APIs, frameworks, UX/UI, interaction, performance and product capability. A proposal is not an adoption decision: compare evidence, trade-offs, feasibility and validation before changing the application.
- Skills encode reusable methods for business capabilities and recurring classes of work. Do not turn project facts or historical records into Skills; derive project Knowledge and History from the owning documents, source, decisions and evidence.
- Preserve useful decisions, rejected options, experiments, failures, open questions and unimplemented ideas with provenance and status. Never discard unique knowledge without a mapped replacement and traceable disposition.
- Use `docs/ai-context/DOCUMENTATION_AUTHORITY.md` to resolve source ownership, `KNOWLEDGE_PRESERVATION_MAP.md` for provenance/continuity and `IDEA_REGISTER.md` for durable owner directions and open opportunities.

## Mandatory workflow
1. Define the user, task, context, desired outcome, scope and non-goals.
2. Verify current repository, branch, commit, working diff, relevant source, tests and CI state. If multiple workstreams run concurrently, read `docs/ai-context/WORKSTREAM_COORDINATION.md` and record branch/base, owned paths, consumed/produced contracts, dependencies and handoff.
3. Separate technical invariants, product principles, creative decisions, verified facts, assumptions and open questions.
4. For experience work, explore more than one materially different direction when the problem warrants it. Do not begin by forcing the request into existing components or tokens.
5. Present concepts/prototypes as proposals until the owner explicitly approves a direction.
6. Validate technical feasibility, browser/device compatibility, accessibility, performance and protected contracts.
7. Implement only the approved scope in bounded, reviewable changes.
8. Run relevant checks, inspect the actual rendered experience and review the final diff.
9. Update the canonical status/handoff and decision records when their owned information changes.
10. Report exact branch/commit, files, evidence, checks and unverified gaps.

## Experience Design operating workflow

- The canonical ED entry point is `docs/experience-design/README.md`; its workflow, terminology map, quality gates and feature template are the authoritative ED operating documents.
- Treat `Experience Design`, `ED` and `ED Logic` as equivalent explicit triggers for the full ED workflow. A normal user-facing feature request still receives baseline experience analysis; explicit ED triggers require full discovery, proactive design, visual evidence, meaningful owner review and runtime validation.
- Design business behavior and user experience in parallel. Do not wait for business implementation to finish before considering workflow, information architecture, interaction, visual communication or motion.
- Infer and surface relevant experience opportunities, edge cases and missing decisions proactively. The owner is not required to know design terminology or specify implementation technologies.
- Select one best-fit direction when evidence is sufficient. Do not manufacture multiple concepts; show alternatives only when materially different directions require an owner decision.
- A feature may own a distinct composition, interaction model, visual language, element choreography and motion engine. Shared brand/design foundations do not require uniform layouts, components, navigation or motion. ED may challenge existing conventions, create feature-local systems and propose useful extensions to shared foundations.
- ED's Page/Tab/View/Overlay and interaction timelines start from their triggers; they do not wait for Snapshot/Feature data readiness. PCR-01 separately governs when data-backed content is valid to reveal or replace.
- Validate against real source, data, state, architecture, platform capability and device constraints. A polished mockup is not implementation or runtime evidence.

## Experience and design governance
- No mandatory global aesthetic, design language, color palette, typography, imagery style, layout grammar, surface material, icon style or motion signature is prescribed by repository defaults.
- Minimal, Liquid Glass, editorial, skeuomorphic, industrial, photographic, typographic, data-dense, expressive and other approaches are neither mandatory nor prohibited. Choose only after understanding the experience problem.
- Existing tokens, components, CSS, motion utilities and visual patterns are implementation resources, not a design brief or a reason to constrain exploration.
- Do not assume every screen needs cards, dashboards, the same shell, the same density or the same composition.
- Do not treat decorative work as inherently low-value. Visual hierarchy, typography, imagery, material, composition and motion can carry product meaning and are first-class design decisions.
- A reference informs only the aspect explicitly requested or agreed; do not copy its product semantics or infer unrelated requirements.
- Do not mark a design owner-approved based on an AI recommendation, a passing build, a prototype or silence. Approval must be explicit and scoped.
- Approval for one screen or feature does not automatically establish a product-wide design system.
- Preserve historical concepts for traceability, but never keep superseded direction active through hidden instructions, copied prompts or stale handoffs.

### PCR-01 — cross-boundary experience and data contract

For any data-bearing or dynamic-content feature, read and apply `docs/ai-context/PCR_01_PROGRESSIVE_CONTENT_REVEAL.md` (PCR-01 v1.2). PCR-01 is the application-wide data-to-experience continuity contract; it does not define ED's complete motion/navigation system or prescribe a motion engine.

When ED or feature work touches data-bearing content, read PCR-01 together with `docs/retailos-data/README.md` and the relevant data/feature contracts. Preserve the ownership split: Data Platform delivers and commits verified data and emits reliable change signals; each Feature chooses its inputs and owns business calculations, Feature Cache and Working State; ED defines the user journey and presentation response; PCR-01 constrains continuity across these layers. Background data processing remains silent, last-known-good content remains usable, Working State is preserved, and only affected valid outputs are replaced/revealed. ED's navigation and interaction choreography runs from its own triggers and may overlap the data clock. Never add technical sync/progress UI or reuse application-release progress/consent for Snapshot refresh. Feature-local motion engines and combined technologies are allowed when ED defines bounded ownership; do not duplicate the same engine responsibility without reason. Do not claim runtime conformance without evidence.

For every Feature deriving data from Shared Cache, use `src/features/data/sharedDatasetConsumer.ts` as the default app/session-scoped lifecycle primitive unless a documented requirement prevents it. Declare exact dataset IDs and provide Feature-owned reconciliation; do not recreate bespoke event listeners, startup hooks or retry loops by default. The helper owns only invalidation, authoritative rereads, serialization/coalescing, foreground/online reconciliation and capped retry—not business logic or Feature Cache ownership. For every data-bearing Feature, its cache consumer must be independent of route mounting while the authenticated app runtime is active. Persist a stable identity for the exact source inputs and relevant calculation/schema version alongside each successfully committed Feature Cache; reconcile it on startup and committed-data signals, skip unchanged inputs, process only affected outputs, and make duplicate/retried work idempotent. The active Feature must reconcile changed business state across values, text, controls, validation, selections and actionable alerts while preserving Working State and employee intent. Business alerts require concrete operational impact and stable deduplication. These are Feature-owned contracts, not a mandate for a universal platform scheduler. The canonical detailed rules are in PCR-01 and `docs/retailos-data/SYSTEM.md`; apply them without asking the owner to restate them for each new Feature.

### Mandatory ED + PCR-01 initialization

Every new capability, feature, workflow, Page family or materially changed user-facing experience must start with ED discovery from the business description, whether or not the request explicitly says UI/UX. Read `docs/experience-design/README.md` and execute `docs/experience-design/WORKFLOW.md` at the appropriate depth. Do not wait until implementation to decide Page/Tab/View/Overlay, landing/entry/exit, forward and reverse transitions, composition, controls, interaction states, feedback, visual language or platform behavior.

Review PCR-01 in the same intake for every capability. Apply the full data/business-clock contract where data-bearing behavior exists; record why it is not applicable to a genuinely non-data slice. Do not fabricate data work or use PCR-01 to constrain ED's creative and interaction responsibilities.

When external UI/UX, component, motion, shader, visual-effect or design-system references are materially involved, load `.github/skills/retailos-experience-research/SKILL.md` and the relevant `docs/experience-design/knowledge/` records. Preserve source provenance, rights and access restrictions. Research expands the solution space; it does not mandate copying or adoption.


## Decision classes
**Technical Invariants:** verified contracts that must remain correct unless a separately approved migration changes them. Examples include auth/session semantics, stable module IDs, data truth and persistence, scanner lifecycle, import/export contracts, PWA release safety, deployment boundaries and accessibility requirements.

**Product Principles:** desired qualities such as clarity, task efficiency, trust, learnability, responsiveness, accessibility, appropriate feedback and performance. They guide evaluation but do not prescribe one visual style.

**Creative Decisions:** palette, typography, imagery, composition, layout, density, iconography, surfaces/materials, visual hierarchy, motion and animation. These are open until explored and explicitly approved for their scope.

## Non-negotiable engineering and safety
- Inspect actual consumers and lifecycle contracts before cross-feature changes.
- Do not change stable module IDs, payloads, persisted schemas, auth/session semantics, service-worker lifecycle or Vite Pages base without a migration plan and regression evidence.
- Preserve snapshot/offline truth and avoid unnecessary polling, full refetches and redundant writes.
- Do not fabricate business data, readiness, metrics, actions or success states.
- No broad CSS/component/dependency deletion based only on age, size or appearance.
- Do not add dependencies, services, migrations or architecture layers without demonstrated need and evaluation. Obtain owner approval when adoption materially changes security, licensing, bundle/runtime cost, platform support, persistence, cloud cost or long-term architecture; do not treat a local, bounded implementation choice as a request for product-wide standardization.
- Do not deploy, publish, merge, overwrite production, rotate credentials or change cloud settings without explicit owner approval.
- Do not commit secrets, credentials, personal data or production exports.
- Distinguish source inspection, automated CI, local execution, browser verification and physical-device acceptance.
- Keep user-facing copy in Vietnamese unless the feature convention requires otherwise.

## Application release lifecycle
Before changing application source, runtime dependencies, build/deploy configuration or preparing a release, read `docs/ai-context/PWA_RUNTIME_RELEASE.md`. Preserve BUILD_ID, consent-before-download, separate activation consent, safe handoff, integrity verification, rollback and production deployment boundaries. Data-only refresh must not trigger an application release. Development Pages is not a production preview target.

## Documentation ownership
Use `docs/ai-context/INDEX.md` as the navigation map. Product Skill owns product/experience workflow; ARCHITECTURE owns architecture ADRs and technical invariants; DECISIONS owns product/cross-domain decisions; domain contracts own subsystem details; component governance owns reuse contracts; ROADMAP owns future work; IMPLEMENTATION_STATUS owns the repository-wide verified snapshot; AI_HANDOFF coordinates multiple concurrent tracks; each domain tree owns detailed status and handoff. Do not create competing authorities.

## Completion report
Report objective, scope, files changed, decisions, evidence, tests actually run, untested paths, risks, rollback and next action. Never imply that a proposal is approved or that unrun checks passed.
