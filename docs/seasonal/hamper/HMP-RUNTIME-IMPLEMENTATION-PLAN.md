# HMP Runtime Implementation Plan

**Status:** Execution plan opened from the verified DEV `main`; initial source scan completed, full forensic audit and implementation remain in progress.  
**Baseline:** `a79b601440e411267402ea21d31bb331239633e7` (merge of PR #426).  
**Baseline CI:** RetailOS CI run `51735476889` — SUCCESS on the exact main commit.  
**Execution branch:** `feat/hamper-context-runtime-foundation`.  
**Environment boundary:** DEV only. No Production deployment, data, schema or configuration changes.

## 1. Objective and governing decisions

Move the unified Hamper workflow from local product discovery and Review-only behavior to a safe operational workflow. Preserve the existing Display workspace as the implementation foundation; do not restore retired legacy Hamper code, stores, RPCs or migrations.

The current aggregate is:

```
Context
  ├── optional Customer association (0..1)
  ├── request-level planning data
  └── Hamper configurations (1..n)
        └── Product Lines
```

Binding behavior:
- One custom Hamper workflow; Customer is optional and resolved/retained in the Review journey, not a separate workflow or cache.
- One Context may contain multiple Hamper configurations. A supplement appends new configurations; it never merges incoming Product Lines into an existing configuration.
- Product-level micro-edits are staged and submitted by one explicit aggregate Save.
- Confirmed top-level Customer detach, Customer cascade delete and Hamper delete are separate immediate atomic operations.
- Concurrent edit reconciliation uses base/local/latest state. Preserve non-conflicting local intent, recalculate dependent values, require explicit resolution for conflicts and block stale writes to deleted targets.
- A successful transaction emits one final-state invalidation. No event per UI edit, no continuous polling and no replay of missed operation history.
- Online Picked List open/foreground/reconnect must catch up before presenting current data. Offline cache is explicitly unverified. Use scoped reconciliation only when completeness can be proven; otherwise refresh the smallest safe authoritative parent/snapshot.
- Local Working Sessions remain employee/device-scoped unfinished work and never become committed Picked List records.
- Ready-made remains deferred. No stock reservation/decrement or POS integration.

## 2. Verified initial source baseline

| Area | Verified source | Initial finding |
|---|---|---|
| Entry/workspace | `HamperKitWorkspace.tsx` | Existing Hamper Kit host mounts `DisplayHamperWorkspace`; preserve its navigation/return ownership. |
| Controller | `DisplayHamperWorkspace.tsx` | Owns catalog, flat Product Lines, local Review, Working Session, scanner and exit lifecycle. |
| Local data | `displayHamperData.ts` | IndexedDB database `retailos-hamper-display-cache`, version 2; stores catalog metadata/products, legacy working state, active checkpoint and retained sessions. |
| Projection | `displayWorkingState.ts`, `compositionModel.ts` | Seasonal-derived projection and source reconciliation exist; current persisted line shape is flat and does not model Context/configuration hierarchy. |
| Review | `reviewModel.ts`, `DisplayHamperPresentation.tsx` | Pure local validation and review presentation exist. Commit control is explicitly disabled; no authoritative Hamper Save is implemented in this path. |
| Experience | `DisplayHamperPresentation.tsx` and child presentations | Desktop/Mobile entry points exist, but both currently share a compatibility renderer for much of the surface. |
| Tests | `scripts/test-hamper-review-model.mjs`, `scripts/test-hamper-vs00-runtime-contract.mjs`, browser suites | Existing tests protect current behavior and source contracts; they must be extended/reconciled rather than bypassed. |

The current `displayHamperData.ts` imports Supabase only to resolve the authenticated user scope for local Working Sessions in the inspected path. This is not evidence of an authoritative Hamper write path or Realtime subscription.

Historical SQL migrations still exist in repository history. The DEV clean-slate reset `20261217052549` is recorded as applied and guarded to the original DEV endpoint. Historical migrations are immutable evidence, not a schema to restore. Live provider state must be re-verified before any remote mutation.

## 3. Intervention classification

| Classification | Initial disposition |
|---|---|
| KEEP | Seasonal Derived Cache as product/source authority; current price parser/provenance; existing Hamper Kit host; current Working Session isolation; existing camera lease and Shell/Journey ownership. |
| UPGRADE | Domain model from flat lines to Context/configuration/line; Review and aggregate calculations; Working Session checkpoint; IndexedDB migration/read-back; Picked List; tests and ED/PCR-01 coverage. |
| REPLACE | Only source paths proven to encode obsolete business semantics or duplicate ownership. Identify exact consumers and migrate them before removal. |
| REMOVE | No removal authorized by this initial scan. Retire obsolete paths only with consumer search, replacement proof and regression coverage. |
| ADD | Domain operations and tests missing for aggregate identity, revision, idempotency, authoritative commit, Picked List reconciliation and conflict resolution. Provider-specific implementation remains gated. |

## 4. Delivery sequence and gates

### Phase 0 — Complete forensic audit
- Re-fetch the exact branch/main commit before each implementation wave.
- Trace every Hamper source import, route/entry, IndexedDB store/version, migration, test, CSS contract, Auth boundary and data-provider object.
- Inspect the full ED feature record, Business Model, Owner Decisions, SPEC-05/06, RD-04, PCR-01, roadmap and implementation status.
- Verify actual DEV provider objects and migration ledger read-only; do not infer live state from repository history.
- Produce a source dependency map and explicit KEEP/UPGRADE/REPLACE/REMOVE/ADD disposition before modifying runtime code.

**Exit:** no unknown writer/reader or migration dependency in the proposed first vertical slice.

### Phase 1 — Domain foundation
- Introduce typed Context, Customer association, Hamper configuration and Product Line contracts.
- Define stable identities, aggregate revision, configuration count, physical Hamper count, budget inheritance/override and derived totals.
- Keep pure business calculations independent of React, IndexedDB and provider SDKs.
- Add invariant/property tests for quantity, aggregation, append-as-new-configuration, identity and overflow.

**Exit:** domain invariants are executable and independently tested; no persistence/provider mutation.

### Phase 2 — Local Working State and IndexedDB
- Evolve the existing checkpoint/session contract to preserve the complete working aggregate and source provenance.
- Plan a versioned, forward-safe migration from the actual version-2 stores; preserve legacy records until verified copy/read-back succeeds.
- Keep new-session entry separate from explicit resume.
- Test interrupted writes, blocked upgrades, multiple tabs, account switching, storage quota/eviction and old-session recovery.

**Exit:** old data remains readable or is migrated atomically; exact recoverable intent is verified.

### Phase 3 — Review and ED vertical slice
- Build Review from the domain aggregate, not directly from a flat UI array.
- Validate price provenance, identity, stock acknowledgement, aggregate quantities, configuration counts and budget rules.
- Resolve optional Customer identity and explicit new-Context versus eligible-existing-Context destination without losing composition.
- Design Desktop and Mobile compositions, focus/keyboard, overlays, reduced motion and error/unknown states together with the ED record.

**Exit:** complete local journey and truthful Review; still no remote commit until security/provider gates close.

### Phase 4 — Authoritative persistence and security
- Compare Cloudflare and Supabase against the whole RetailOS workload, trusted authentication/authorization, transaction guarantees, capacity/free-tier headroom, backup/recovery and operational failure modes.
- Select exactly one authoritative write owner. No dual-write and no client-authoritative permission checks.
- Implement aggregate atomicity, expected revision/CAS, idempotency, cascade rules, read-back and unknown-outcome recovery only after provider and security contracts are approved.

**Exit:** server-side security and transaction invariants pass integration tests.

### Phase 5 — Picked List and final-state synchronization
- Build a committed-only local projection; never mix local Working Sessions into it.
- Emit one post-commit invalidation with revision and minimal affected scope.
- Coalesce missed events to latest authoritative state; do not replay operations.
- Catch up on open/foreground/reconnect before online display; maintain a durable cursor and safe snapshot fallback.
- Preserve active Edit Working State and reconcile base/local/latest; deleted targets cannot be resurrected.

**Exit:** multi-device, multi-day offline, duplicate/out-of-order/missed event, cursor-expiry and deletion-race tests pass.

### Phase 6 — Integrated acceptance and debt closure
- Complete independent Desktop/Mobile surface composition where ED requires it.
- Run domain, persistence, transaction, synchronization, browser, accessibility and physical-device acceptance.
- Remove only proven superseded code and tests; update all canonical docs and handoff/status records.
- Record remaining known limitations explicitly; do not claim device or assistive-technology acceptance from CI alone.

## 5. Commit-level engineering protocol

Every commit must be a bounded, reviewable vertical change. Before committing:
1. State the business invariant changed and the exact source owners affected.
2. Trace imports, callers, readers/writers, data schema and tests.
3. Update Business Model/Owner Decisions only if the business rule changes; update PCR-01 for data/cache/transaction changes; update ED for journey/surface/state/motion changes; update SPEC-05/06, Roadmap and Implementation Status when delivery gates/status change.
4. Add tests that fail on the prior defect and prove the intended behavior.
5. Run targeted tests, preflight, TypeScript/build and affected browser/Data Platform suites.

After every commit:
1. Review the exact diff and commit SHA, including generated or incidental changes.
2. Re-run CI on the exact head; do not reuse an earlier green result.
3. Re-check every linked dependency and document for contradictory or stale rules.
4. Update the dependency/status map and report KEEP/UPGRADE/REPLACE/REMOVE/ADD decisions.
5. Do not merge a failing, unreviewed or partially verified commit.

No direct commits to `main`; use isolated PRs. Do not change Production. Do not add provider schema, RPC, RLS, Realtime or deployment configuration before its explicit technical gate.

## 6. Initial high-risk observations requiring full audit

- The current line/checkpoint model is flat; the target aggregate is hierarchical. A naive conversion risks losing session data and identity.
- Current Review is local-only and its Commit button is disabled. Enabling the button without an authoritative transaction would create false success.
- IndexedDB is at version 2 with a legacy single-working-state store and multi-session stores. Migration must preserve verified records and avoid deleting source data before read-back.
- Product source refresh, employee intent and active editing must remain separate; source changes cannot silently overwrite the employee's working state.
- Current presentation platform roots do not yet prove fully independent Desktop/Mobile compositions.
- Historical Hamper migrations must not be replayed. The active DEV schema and migration ledger require a read-only verification before any new provider migration.
