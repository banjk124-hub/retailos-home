# RetailOS Workstream Coordination & Handoff Protocol

**Owner:** Repository-wide engineering coordination  
**Scope:** Parallel platform, domain and feature workstreams across one RetailOS repository.  
**Status:** Active shared contract.

## 1. One product, multiple concurrent tracks

RetailOS is one connected product and architecture, but engineering is not restricted to one active feature at a time. Two or three or more workstreams may proceed concurrently across platforms, shared infrastructure and business features when ownership boundaries and dependencies are explicit.

Typical lanes:
- **Platform:** PWA runtime, Cloudflare Workers, Supabase schema/security, Shared Cache, scanner platform, build/deployment.
- **Domain:** AUTH, Data Platform, Journey, Scanner, Design System, Presentation System.
- **Feature:** Stocktake, Stocktake Import, Seasonal, account management and retail workflows.
- **Experience:** ED, platform-specific interaction and visual composition.

These lanes are connected, not isolated projects.

## 2. Documentation ownership

| Layer | Owns | Must not become |
|---|---|---|
| Shared Context (`docs/ai-context/`) | Whole-product facts, cross-domain decisions, navigation, repo-wide status and concurrent workstream routing | A copy of every domain specification |
| Domain tree (`docs/<domain>/`) | Domain architecture, contracts, AS-IS implementation, tests, status, history and cross-domain interfaces | A competing whole-app roadmap |
| Feature/module docs | Feature business behavior, workflows, data inputs/outputs and feature acceptance | Authority over shared platform contracts |
| Source/tests/migrations/runtime | Actual implementation and observed behavior | Implicit product intent when source is defective |
| PR/CI/deployment records | Exact change set and evidence at a commit | Permanent technical specification |

Each independently owned business capability, feature/module or platform service should have its own documentation tree when it has a distinct workflow, lifecycle, technical contract, status or downstream consumers. The tree granularity is the product capability/function, not every individual source-code function or UI component. Small helpers and components stay documented inside their owning capability tree. Start with an entry `README.md` and, as applicable, give the tree its own architecture/contract, implementation status, testing/acceptance, integration map and history; add API, data, security, operations or UX documents where that capability needs them. Shared Context indexes and coordinates these trees without copying their detailed contracts.

## 3. Shared status versus domain status

- `IMPLEMENTATION_STATUS.md` is the repository-wide verified snapshot; it summarizes major states and gates.
- `AI_HANDOFF.md` is the coordination register for multiple workstreams, not a single-task lock.
- Each domain `IMPLEMENTATION_STATUS.md` owns detailed domain status and acceptance.
- Each domain `HISTORY.md` preserves technical milestones and rationale.
- `INDEX.md` routes context; `DOCUMENTATION_AUTHORITY.md` resolves ownership.
- A domain may have multiple simultaneous workstreams. Open PR/branch state alone does not prove active work.

## 4. Required workstream record

Every active track records:

| Field | Required content |
|---|---|
| ID / name | Stable identifier, e.g. AUTH-TREE, DP-06, HMP-01 |
| Lane | Platform, domain, feature or experience |
| Objective | Concrete outcome and scope |
| Owner / executor | Contract owner and current implementer |
| Branch / PR | Exact branch, PR and head SHA |
| Base | Exact main/integration SHA and ahead/behind drift |
| Owned paths | Files/modules the track may change |
| Consumed contracts | APIs, types, schemas, events, design or lifecycle contracts |
| Produced contracts | What downstream tracks may consume |
| Dependencies | Upstream work and integration order |
| State | Active, blocked, review, parked, merged, deployed, runtime-verified |
| Evidence | Tests, CI, deployment, database and runtime evidence |
| Gaps | Unknowns, acceptance gates and risks |
| Next action | One executable next step |
| Handoff target | Receiving track/owner and needed context |

Do not mark done because code is committed or a PR is open. Separate source, tests, CI, merge, deploy, database apply and runtime verification.

## 5. Parallel execution rules

1. Establish a named baseline; record branch base SHA and do not assume `main` stayed still.
2. Declare path ownership; prefer non-overlapping paths. If tracks must edit one shared file, designate one contract owner and serialize.
3. Consume canonical contracts; do not copy or fork APIs/types/schemas into feature docs.
4. Independent work may proceed in parallel when shared contracts are unchanged.
5. Make dependency edges explicit. If Worker code requires a new DB RPC, apply the DB migration before relying on that Worker. If an API response changes, list every client/Worker consumer.
6. Merge bounded PRs in dependency order; rebase dependent branches and rerun affected contract tests after shared-contract changes.
7. Recheck base/head, changed files and CI before merge. A branch based on old main is not automatically safe.
8. Do not combine unrelated workstreams into one PR unless the dependency is real and reviewable.
9. Keep Shared Context concise; detailed implementation belongs to the owning domain.

## 6. Standard handoff package

At each workstream boundary, provide:
- What changed and why.
- Branch, head SHA, base SHA and PR.
- Changed/consumed contracts, schemas, types and invariants.
- Downstream consumers and expected impact.
- Exact tests/CI and result; deployment/database/runtime state separately.
- Known gaps, unverified cases, risks and rollback.
- One next action and exact starting point.
- What not to repeat: completed audits, accepted decisions and failed approaches.

The receiving track reads the domain entry point, verifies branch/commit and updates its own status when it changes.

## 7. Integration/release gates

Before merging shared contracts:
- Compare branch base with current `main`.
- Inspect all changed files and consumers.
- Verify compatibility or document a deliberate breaking migration.
- Run domain and cross-domain contract tests.
- Check automatic deployment triggers.
- Apply required DB/schema changes in correct environment.
- Verify deployed service and dependent consumers.
- Record Production separately; DEV success is not Production approval.

## 8. Observed parallel state — 2026-12-14

| Track | Observed state | Coordination |
|---|---|---|
| AUTH documentation/platform | PR #358 merged at `4727541`; AUTH tree is current on main. | Supporting identity/session/security infrastructure. No active AUTH code task in current handoff; do not turn it into a business workstream or feature permission matrix. |
| DP-06 Snapshot Retention | PR #337 merged 2026-12-11 | Completed; not current handoff. |
| Snapshot on-demand cache | PR #322 open/non-draft; last updated 2026-12-08; `mergeable=false`; base `8bbc6b7` | Unconfirmed/blocked until revalidated and rebased. |
| Data sample repository | PR #303 Draft; last updated 2026-12-08; base `03ce3f1` | Parked until explicitly resumed. |
| Journey/CSS legacy PRs | #233, #229 and #204 remain open with November update dates | Parked pending owner reconfirmation. |
| PS-08 | Historical branches exist; no matching open PR in current open-PR list | Revalidate purpose, head and acceptance before resuming. |


## 8.1 Current Hamper rebuild track — 2026-12-17

| Field | Current record |
|---|---|
| ID / name | HMP-RD-02/03 — Experience Architecture + PCR-01 Data Architecture and roadmap rebuild |
| Lane | Feature + Experience + Data integration |
| Objective | Establish the new three-capability Hamper Kit model and data continuity contract before runtime implementation |
| Owner / executor | Product owner defines business boundaries; implementation agent owns source audit, architecture proposal and delivery evidence |
| Branch / PR | docs/hamper-rebuild-architecture-roadmap; PR #376 merged at `ab843fd9c7a22b5ec5df8394ddda494179669ca6` |
| Base | DEV main `ab843fd9c7a22b5ec5df8394ddda494179669ca6` (PR #376 merge) |
| Owned paths | docs/seasonal/hamper/**, docs/experience-design/features/hamper-kit/**, linked Shared Context and Seasonal/Data map entries |
| Consumed contracts | ED full workflow, PCR-01 v1.2, Seasonal Derived Cache, Shared Dataset Consumer lifecycle, AUTH/session boundaries |
| Produced contracts | Three peer capability model, four-cache separation, transient Working State/commit contract, feature ED record and new HMP roadmap |
| Dependencies | HMP-RD-04 business/source/security decision closure before any runtime slice |
| State | Merged; HMP-RD-04 closed with slice-specific blockers; no Hamper runtime/schema implementation |
| Evidence | Post-merge CI #4124 / run `49998458861` passed on merge commit `ab843fd9c7a22b5ec5df8394ddda494179669ca6` |
| Gaps | Ready-made feed, pricing contract, transient recovery policy, customer privacy/scope and committed edit/archive semantics remain gated |
| Next action | HMP-RD-05: complete VS-00 prototype/owner review, then implement the approved landing View |

## 9. State vocabulary

- **Active:** owner/executor, objective, branch and next action verified.
- **Blocked:** waiting on named dependency/decision.
- **Review:** implementation ready for diff/CI/acceptance review.
- **Parked:** intentionally not advancing; preserve branch and rationale.
- **Merged:** source on main; deployment/runtime may remain.
- **DEV Deployed:** target DEV service has matching code/config.
- **Database Applied:** migration applied in named environment.
- **Runtime Verified:** actual end-to-end behavior exercised.
- **Closed:** all gates for stated scope complete.

Never infer a later state from an earlier one.


## 9. Hamper Kit RD-04 handoff — 2026-12-17 (verified merged)

| Track | State | Boundary / next action |
|---|---|---|
| HMP-RD-04 Architecture Gate | Merged in PR #376; post-merge CI #4124 / run `49998458861` SUCCESS on `ab843fd9c7a22b5ec5df8394ddda494179669ca6` | Canonical decision record: `docs/seasonal/hamper/HMP-RD-04-ARCHITECTURE-GATE.md`. VS-00 and safe non-monetary Display discovery may proceed after View Specification. Price-dependent commit, Customer PII persistence and Supabase writes remain blocked. Ready-made feed is deferred to VS-03; committed management to a separately approved scope. |

The gate record, not this coordination summary, owns the detailed decisions and exit criteria. No runtime/schema/Production work was authorized by that documentation update.


## 10. HMP-RD-05 — VS-00 active handoff (2026-12-17)

| Field | Current record |
|---|---|
| ID / name | HMP-VS-00 — Hamper Kit Workspace / Landing View Specification |
| Lane | Feature + Experience Design |
| Objective | Implement and verify the Hamper Kit landing/workspace View inside the existing Seasonal Tết Page |
| Owner / executor | Owner directs experience and business boundaries; implementation agent owns source audit, code, tests, CI and runtime evidence |
| Branch / PR | `docs/hamper-vs-00-workspace-spec`; PR #377 open |
| Base | DEV main `ab843fd9c7a22b5ec5df8394ddda494179669ca6` |
| Owned paths | `docs/seasonal/hamper/view-specs/VS-00-HAMPER-KIT-WORKSPACE.md`, Hamper roadmap/status/README, feature Experience Record and this coordination entry |
| Consumed contracts | HMP-RD-04, Business Model, PCR-01 Data Architecture, ED Workflow/Experience Engine/Engineering Tree/Quality Gates, PCR-01 v1.2, Experience System, Journey/Shell, Platform Capability Matrix |
| Produced contract | Local workspace View, navigation/focus/return behavior, three peer Spotlight readiness, Picked List data truth, visual/motion/technology proposal and acceptance matrix |
| Dependencies | Owner-directed VS-00 visual/interaction decisions recorded; real React/Shell integration and physical-device acceptance remain before slice completion; child capability slices remain governed by RD-04 blockers |
| State | Runtime implementation underway on PR #377; same-card workspace transformation, per-cluster reveals, Mobile carousel, elastic micro-interactions and compact existing Shell dock are in source; exact-head CI for the latest refinements pending |
| Evidence | CI #4163/run `50011240954` SUCCESS on intermediate head `7f85f6565e6f355dcfc3ca277dab161ff659dcce`, including preflight, TypeScript/production builds and responsive/runtime evidence. Subsequent elastic-motion and documentation refinements require a fresh exact-head CI; physical device and screen-reader acceptance remain pending |
| Gaps | Real React/Page/Shell integration; screen-reader and physical-device acceptance; final motion tuning and safe-area/keyboard/gesture validation in child workflows |
| Next action | Complete latest exact-head CI, inspect runtime evidence and record integrated DEV acceptance; then compare every owner point against VS-00/ED/PCR-01 before closing the slice |

VS-00 does not authorize capability workflows, new Journey destinations, caches, database objects, RPC/RLS, Realtime, Worker or Production changes. The detailed domain authority is [HMP-VS-00](../seasonal/hamper/view-specs/VS-00-HAMPER-KIT-WORKSPACE.md).


### VS-00 owner refinement and runtime handoff

- The live Hamper Kit entry card remains the workspace background through a continuous same-element expansion. Workspace content reveals above it while the card is still moving; no stop-and-replace sequence.
- The actual existing Shell LiquidDock contracts in place on Mobile. No feature-local dock is added.
- Capability card composition is more spacious, with compact cards, adjacent previews and controlled VFX-like lift. Header, title, ornaments, capability group and Picked List each own distinct asynchronous reveal recipes.
- Display and Customer consume Seasonal Derived Cache and recalculate their own feature projection after a committed Seasonal update. Ready-made keeps its separate upstream kit feed and uses Seasonal only for explicit product references/enrichment. The feature caches do not get created by opening VS-00.
- Runtime implementation is in PR #377; no merge or Production change has occurred.
