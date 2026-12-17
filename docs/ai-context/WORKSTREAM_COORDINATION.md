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


## 10. HMP-RD-05 — VS-00 closed handoff and next track (2026-12-17)

| Field | Current record |
|---|---|
| ID / name | HMP-VS-00 — Hamper Kit Workspace / Landing View |
| Lane | Feature + Experience Design |
| Objective | Deliver the truthful Hamper Kit landing/workspace View inside the existing Seasonal Tết Page |
| Branch / PR | PR #377 (workspace), PR #378 (exit/focus/tactile refinement), PR #379 (clipping/platform alignment/mobile entry stability) — all merged |
| Final baseline | DEV main `efc4058eccb909e7d14da81422db65f526c292b7`; PR #379 merge commit |
| State | **Closed for defined VS-00 scope** after owner visual acceptance and post-merge CI #4201 SUCCESS |
| Evidence | [Post-merge CI #4201 / run `50023878977`](https://github.com/banjk124-hub/retailos-home/actions/runs/50023878977); dedicated HMP-VS-00 preflight contract passed; TypeScript/production build, Cloudflare Auth/Data Worker tests, repository responsive/runtime Playwright suite (6 tests) and Data Platform IndexedDB/recovery suite (10 tests) passed |
| Gaps | Physical iOS/Android, Tablet, screen-reader and full WCAG acceptance remain RD-06/platform follow-up; CI is not evidence of those checks |
| Next action | HMP-VS-01A — audit Seasonal normalized product identity/provenance/freshness and Shared Cache lifecycle; then author ED + PCR-01 spec for non-monetary Display discovery/composition |

### Closed VS-00 contract

- Hamper Kit remains a feature-local View under Seasonal Tết; no new Journey/Shell owner.
- Same-card FLIP open/Back lifecycle; existing Shell LiquidDock contracts in place.
- Three peer capability Spotlights and Picked List readiness states remain truthful and presentation-only.
- Desktop content centered; capability cards crisp with compact focus/lift and full shadow clearance.
- Mobile carousel opens centered from layout geometry, preserves swipe momentum and has adequate card/shadow clearance.
- No business workflow, feature cache, persistent Working State, committed Hamper data, DB schema/RPC/RLS, Realtime, Worker or Production change is included.

### Next workstream — HMP-VS-01A

| Field | Planned record |
|---|---|
| Lane | Feature + Experience + Data integration |
| Objective | Deliver safe non-monetary Display Hamper product discovery and composition foundation |
| First activity | Audit Seasonal normalized product projection, stable row identity, provenance, freshness/LKG and current Shared Cache consumer lifecycle |
| Required design gate | New ED journey/surface/interaction specification plus PCR-01 source/cache/transient Working State contract before code |
| Allowed initial scope | Search/browse/filter/product detail and non-monetary selection/removal/composition, using exact authorized Seasonal row identity |
| Explicit exclusions | Price totals, applied-price validation, price-dependent commit, stock reservation, POS integration, Customer PII persistence, Supabase writes |
| Dependencies | RD-04 applied-price/promotion/rounding contract remains blocked for monetized commit; trusted site scope/server authorization and Customer PII decisions remain required for later writes/customer workflow |
| Exit | Exact-head CI, DEV browser/runtime acceptance, interruption/recovery behavior and data provenance tests before any commit-capable successor slice |

Do not start VS-01A by building a generic product picker or inventing a Hamper-owned catalog/cache. The first deliverable is the source/consumer audit and slice specification. RD-04 remains the business/security authority.
