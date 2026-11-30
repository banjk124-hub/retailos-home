# Prompts for coding agents

## Start every session — selective context protocol

1. Read `AGENTS.md` and `docs/ai-context/INDEX.md`.
2. Read `docs/ai-context/PROJECT_CONTEXT.md` and `docs/ai-context/IMPLEMENTATION_STATUS.md` for current product constraints and verified state.
3. Use INDEX to select only the canonical topic document(s) and relevant skill. Read historical records only when tracing a specific decision or regression.
4. Verify the actual GitHub default branch, current commit, working branch, PR, CI and deployment state. Never infer current status from a prior chat or stale handoff.
5. Inspect relevant source and the focused diff. Establish what is confirmed, what is unknown, affected contracts, risks and rollback before editing.
6. Make one coherent, reviewable change on an isolated branch. Run only checks appropriate to the change; report exact commit/run and distinguish CI, local execution and physical-device QA.

Do not bulk-read all of `docs/ai-context/`, do not create duplicate context documents, and do not claim local/browser/device tests unless they were actually executed.

Before choosing a workflow, distinguish verified constraints from conventions and preferences. Use Skills as reusable methods, not as limits on research or creativity. Preserve useful ideas and historical evidence; do not treat old records as current implementation truth.

## Select the task workflow

- Always apply `.github/skills/retailos-core/SKILL.md` for reasoning, complexity, risk, dependency and evidence gates.
- Read `.github/skills/retailos-audit/SKILL.md` for a read-only audit; do not edit unless separately authorized.
- Read `.github/skills/retailos-technical-research/SKILL.md` when current external technical evidence or option comparison is required; research is a proposal, not approval to adopt.
- Read `.github/skills/retailos-implementation/SKILL.md` for an approved implementation task.
- Load only the domain documents and source/tests selected by the impact map and INDEX.

## Audit-only prompt
Perform a source-grounded audit of this repository. Do not edit files. Map module registry, Home, navigation, auth/session, data services, IndexedDB snapshots, barcode, notifications, PWA/service worker and deployment. Report concrete file/line references, verified issues versus hypotheses, risk severity, and prioritized remediation.

## Module library implementation prompt
Implement the next approved module-library slice. Use the canonical registry only after verifying it against actual module IDs and navigation. Keep data availability, UI implementation status, permissions, connectivity and operation state distinct. No fake/demo behavior. Add or update tests. Run typecheck/build and report exact commands and results. Do not deploy.

## CSS/design-system prompt
Audit stylesheet import order, duplicate selectors and responsive rules before editing. Propose tokens and a migration map. Do not add another permanent override layer unless explicitly documented as temporary with removal criteria. Validate phone/tablet/desktop and reduced-motion/accessibility states. Do not claim visual verification without browser evidence.

## Release-readiness prompt
Do not deploy. Verify build scripts, test scripts, base path, service-worker behavior and git diff. List every unverified risk and the commands the user should run. Ask for explicit approval before any push/deploy.
