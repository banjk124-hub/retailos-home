# RetailOS Roadmap — whole-application view (2026-12-02)

This is the cross-app sequencing authority. Domain documents own detailed implementation contracts and acceptance criteria; they do not independently define the entire RetailOS roadmap.

## Product and engineering principles

- RetailOS is developed as one connected supermarket operations PWA, with shared foundations and independently owned business capabilities.
- Application development and Harness Engineering proceed in parallel. Harness improves engineering quality and continuity; it must not become a long-running prerequisite that blocks useful product delivery.
- Preserve Foundation Model intelligence, research, critique, creativity and proactive alternative exploration. Harness provides context, tools, governance, execution evidence and repeatable methods—not an intellectual boundary.
- Preserve verified data, identity, persistence, lifecycle, compatibility, accessibility, offline and deployment invariants. Challenge conventions where evidence supports a better approach.
- Prefer cost-conscious, local-first behavior where it fits the workflow. Decide per dataset and business operation whether it is local-only, eventual-sync or realtime. No blanket cloud/database migration is approved.
- Desktop, Tablet and Mobile are distinct product contexts. Share business semantics and contracts where appropriate; do not force identical feature parity or presentation.
- No global visual style is selected. Explore experience-specific creative directions and validate feasibility before substantial implementation.
- Merge, deployment and departmental Production promotion remain separate approval gates.

## Current verified baseline

- `main`: `110632ce1f7e0bef6a01d4ad4a5339726542a514` (PR #264 merge).
- Latest merged application code: PR #261; PR #260/#259 also merged. PR #263 is a documentation-only repository/knowledge reconciliation.
- Latest verified application checks (`build`, `deploy`, `TypeScript and production builds`) succeeded on application-code baseline `aec4e5556c194c1fd0080ef699ef7aabeaa3de49` (2026-12-01). PR #263 then advanced main to `13e810f` with documentation-only changes; no new app build or physical-device acceptance is inferred.
- PR #258 is closed unmerged and superseded by PR #263. Do not revive or merge the stale branch.
- See `IMPLEMENTATION_STATUS.md` for app-wide verified state and `AI_HANDOFF.md` for the current continuation point.

## Whole-app workstreams

| Workstream | Current state | Next useful action |
|---|---|---|
| Product capability development | Active; should resume without waiting for Harness completion | Prioritize the next business workflow/defect with the owner; use bounded source-first branches |
| Application foundation / PWA | Existing React + TypeScript + Vite PWA, IndexedDB, Service Worker and Pages deployment | Preserve startup/offline/update/release contracts; validate relevant lifecycle changes |
| Auth and Production authorization | Existing local identity model; SRC-A identified server-authorization limitations | Design production-grade authorization before controlled Production data |
| Shell / platform presentation | SH-01 and UI-04 work merged; platform capability matrix exists | Build new experiences by task and platform context; avoid broad redesign without evidence |
| Design System | DS-00 merged; DS-01 typography implementation and self-hosted Be Vietnam Pro integration are in PR #265 | Verify exact-head CI, WOFF2 release assets, offline caching and browser/device specimen rendering; DS-02 palette remains separate |
| Journey / navigation | JRN-06A–06D merged; Pages own business/data, System owns navigation/exit/motion | JRN-06E system contract/documentation and targeted runtime QA |
| Scanner / camera | SC-00–SC-05 stabilization closed; camera capability policy documented | Reopen only on reproducible defect, measured bottleneck or new requirement |
| Stocktake core | Existing feature/persistence boundaries remain protected | Preserve independent storage and workflow semantics |
| Stocktake Import / Xuất file | PR #259–#261 merged; workbook compatibility and recoverable row editing added | Real workbook, IndexedDB history, TXT/ZIP parity and device acceptance |
| Data / snapshot / sync | Existing snapshot/cache boundary; SRC-A found gaps in sync invocation/auth | Decide cloud distribution per dataset; no universal sync assumption |
| Overlay / accessibility | Existing local overlay and scroll-lock patterns; global focus/stack behavior not unified | Targeted keyboard, focus, screen-reader and overlay lifecycle audit |
| Performance / device | CI/build evidence available; physical-device and low-end evidence separate | Measure on relevant hardware for affected workflows |
| Harness Engineering | HARNESS-A audit complete; policy/docs baseline, not an operational agent runtime | HA-00 target architecture and host boundary, while app work continues |
| Knowledge / documentation | Central status/handoff were stale relative to merged code | Complete this reconciliation and maintain one whole-app status/handoff |

## Immediate sequence

### R-01 — Repository and Knowledge reconciliation

**Status:** Completed in documentation-only PR #263; merged as `13e810f9908a7ebb05514e27869d3cf8e8d4dd07`.
- Reconciled current baseline, merged PRs and the app-wide status/handoff/roadmap/documentation router.
- Preserved domain status ownership and historical evidence boundaries.
- The merge is complete; later status changes must use the current live main baseline.

### R-02 — Resume application development
- Select the next owner-prioritized capability or reproducible defect.
- Audit the relevant source path, shared consumers and domain contracts.
- Implement a bounded vertical slice with regression coverage.
- Preserve existing formats, behavior and data compatibility; no broad refactor without demonstrated need.
- Verify exact branch/commit, CI, browser evidence and device gates.

### R-03 — Harness Engineering HA-00
- Research current agent/harness architectures and evaluate them against RetailOS needs.
- Define the boundary between Foundation Model, repository Control Plane/Knowledge/Skills, external host runtime, MCP/Plugins/tools, verification and external permission enforcement.
- Compare lightweight and advanced options; avoid premature framework/vector database adoption.
- Define a staged, host-agnostic target architecture and validation strategy.
- Do not block app development on HA-00.

### R-04 — Cross-app architecture priorities
- Production authorization and identity boundary.
- Local-first data architecture and per-dataset sync policy.
- IndexedDB transaction/race safety and data recovery.
- XLSX resource limits and low-end device behavior.
- Journey safe-exit liveness and recovery.
- Overlay/focus/accessibility consistency.
- Physical iOS/Android and low/mid-tier PWA acceptance.

These are prioritized concerns, not approved implementation mandates. Revalidate impact and scope before starting each.

### R-05 — Design System DS-00 onward
- DS-00 source audit is complete and recorded in `DS_00_DESIGN_SYSTEM_SOURCE_AUDIT.md`.
- DS-01: establish a role-based Typography System with Be Vietnam Pro as the owner-selected brand/UI anchor; distinguish display, page/section/component headings, body/description, labels/metadata/status, metrics/tables and technical identifiers. PR #265 now integrates pinned self-hosted Be Vietnam Pro WOFF2 subsets for weights 400/500/600/700/800/900 with OFL attribution; exact-head CI, payload inspection, offline caching and physical-device rendering remain acceptance gates. Secondary data/mono/campaign families remain evidence-led.
- DS-02–DS-04: establish semantic palette, typography/presentation grammar and a restrained surface/background hierarchy; retain aliases until consumers migrate safely.
- DS-05: validate Home Library card density at 360/375/390px and wider widths on Android Chrome and iOS Safari/PWA; the current `max-width: 380px` one-column rule is a source-confirmed candidate cause, not physical-device proof.
- DS-06: migrate shared semantics feature-by-feature; DS-07: implement Seasonal as a separate Home workspace after its entry/composition contract is ready.

## Governance and phase status

- Completed work remains completed at its recorded baseline; do not rewrite historical records as if tested on current main.
- Deferred work is not failed work. Reopen only with a new requirement, evidence or owner direction.
- Proposal is not approval. Architecture/provider choices, schema migrations, dependency additions, merge and deployment require the appropriate review/approval.
- A green CI run proves only the checks that actually ran. It does not prove physical devices, real workbook acceptance, data correctness outside tested fixtures or Production promotion.
- Keep one current app-wide status and one current handoff. Update domain contracts only when their actual behavior or acceptance evidence changes.

## Canonical references

- Current state and continuation: `IMPLEMENTATION_STATUS.md`, `AI_HANDOFF.md`.
- Product and durable context: `PROJECT_CONTEXT.md`, `RETAILOS_PRODUCT_SKILL.md`.
- Architecture and decisions: `ARCHITECTURE.md`, `DECISIONS.md`, `COMPONENT_AND_PATTERN_GOVERNANCE.md`.
- Platform capability: `PLATFORM_CAPABILITY_MATRIX.md`.
- Knowledge governance: `DOCUMENTATION_AUTHORITY.md`, `KNOWLEDGE_PRESERVATION_MAP.md`, `IDEA_REGISTER.md`.
- AI/Harness: `AI_CAPABILITY_SYSTEM.md`, `AI_CAPABILITY_EVALUATION.md`, repository Skills and entry instructions.
- Domain contracts: see `INDEX.md` and `DOCUMENTATION_CATALOG.md`.
