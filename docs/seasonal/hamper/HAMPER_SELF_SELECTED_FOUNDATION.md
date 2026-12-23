# Hamper tự chọn — Foundation & Business Expansion Specification

**Status:** Owner-confirmed direction, foundation specification in progress.
**Scope:** DEV specification and landing/runtime terminology alignment. This document does not authorize Supabase schema, RPC, RLS, Realtime channel, or production changes.
**Supersedes:** Conflicting three-peer-capability Landing descriptions in earlier Hamper documents. Historical decisions remain preserved as history; they are not silently deleted.

## 1. Binding capability model

Hamper Kit Landing has exactly two entries:

1. **Hamper Kit có sẵn** — supplied-kit discovery/presentation. The source feed is not connected; do not imply an operational catalog.
2. **Hamper tự chọn** — employee-led product selection and composition. This capability inherits the current Hamper trưng bày runtime as its technical foundation.

There is no separate **Hamper khách đặt** entry on Landing. Customer-order intent is a downstream business decision, not a third peer workspace. The precise Hamper types and the complete set of downstream branches are not yet approved; do not invent or hard-code them.

The old technical names `display`, `DisplayHamper*`, `displayHamperData`, CSS class prefixes and existing IndexedDB stores may remain during incremental migration. They are legacy implementation identifiers, not user-facing business taxonomy. Do not rename storage keys or migrate persisted data merely to align labels.

## 2. Local-first responsibility boundary

All interactive work and business calculations before an explicit save/share decision remain local to the device:

- Seasonal catalog lookup and local projection consumption;
- product search, barcode lookup, product detail and selection;
- quantity/composition editing;
- price interpretation and local calculations;
- Working State, Working Session recovery and Review;
- validation and preparation of the payload to be saved.

The local workspace must remain usable without making Supabase a dependency for each interaction or calculation. It consumes the existing Seasonal Derived Cache and existing Auth identity/cache. It must not introduce a second authentication system or duplicate the Seasonal ETL/catalog pipeline.

IndexedDB is local continuity storage, not an authoritative shared Hamper record. A saved Working Session is not a business commit and must not appear in the shared Picked Hamper List.

## 3. Explicit save/share boundary

Remote synchronization starts only after an employee explicitly chooses the save/share action and the client has completed local validation.

The intended sequence is:

1. Prepare a complete local business payload from the current Working State and selected downstream business context.
2. Perform explicit user confirmation.
3. Submit the payload to the authoritative remote write boundary.
4. The server validates authorization and business invariants and atomically persists the committed Hamper graph/revision.
5. The client verifies authoritative success/readback.
6. The committed record becomes eligible for the shared **Danh sách Hamper đã pick** projection.
7. Only after authoritative success, publish a lightweight Realtime invalidation signal.
8. Other devices treat the signal as a hint, retrieve authoritative state, and reconcile by record identity and revision.

Realtime is not the business payload, not the source of truth, and not a calculation engine. It must not be emitted for search, product detail, local edits, intermediate Working State or failed/uncertain commits.

The existing Supabase Auth identity/cache is reused for authenticated attribution and authorization. Supabase is deliberately kept to the minimum remote responsibility needed for shared persistence and invalidation; local UX must not become coupled to Realtime availability.

## 4. Runtime evolution

The current Hamper trưng bày runtime is retained as the starting implementation of Hamper tự chọn:

- Seasonal product projection and source identity;
- Search, Detail, Scanner, Basket and selection behavior;
- local Working State and Working Session persistence;
- current price parsing and source reconciliation;
- Review presentation;
- desktop/mobile presentation split and existing interaction choreography.

The runtime was originally shaped around a display-only workflow. Its internal state and contracts must now be generalized incrementally so the local composition is not prematurely assigned a business type.

### 4.1 Local composition vs business identity

Keep these concepts distinct:

- **Working State:** mutable local work in progress.
- **Working Session:** a recoverable local container for Working State.
- **Composition:** selected product lines and quantities, plus any future grouping/configuration data.
- **Business Context / Hamper Type:** downstream decision that gives the composition its intended business meaning.
- **Committed Hamper:** authoritative remote record created only after explicit save/share succeeds.
- **Picked List Projection:** shared read model derived from committed records only.

Do not collapse these into one object or treat a local session ID as a committed Hamper ID.

### 4.2 Review as a decision boundary

Review must evolve from a read-only basket summary into a staged business decision point. It remains local until the user explicitly saves/shares.

The expansion should be incremental:
1. Preserve the existing review of selected lines, quantity, source status and price certainty.
2. Add a separable decision stage for the business context/type once the allowed choices and rules are specified.
3. Collect only fields required by the selected context.
4. Validate the selected context and composition locally.
5. Prepare the save/share action.
6. Keep the current Working State recoverable if the user returns, cancels or a remote write fails.

No exact type list, customer fields, delivery/payment fields, stock reservation, POS behavior or other adjacent workflow is approved by this foundation document.

## 5. Data and lifecycle invariants

- Local edits never mutate the shared Picked List.
- Catalog refresh reconciles source-derived product facts but must not silently erase employee selection intent.
- Unknown/ambiguous product identity or uncertain price remains visible as a local validation issue; do not guess.
- A failed or uncertain remote write must not be shown as committed.
- Idempotency is required for retries after ambiguous network outcomes.
- Parent and child committed composition data must be atomic.
- A new revision must not replace the previous Picked List revision until the new revision is authoritatively committed and verified.
- Realtime invalidation is published only after commit success.
- Receiving devices re-read authoritative state and reject stale revisions.
- Local Working State cleanup must not delete committed records or other sessions.
- Account switching must not expose another employee's local sessions.

## 6. What is implemented vs target

| Area | Current evidence | Target |
|---|---|---|
| Landing | Three entries including customer order | Two entries: Hamper Kit có sẵn + Hamper tự chọn |
| Self-selected runtime | Existing Display runtime | Retain and generalize incrementally |
| Local product selection | Implemented against Seasonal Derived Cache | Preserve |
| Working State / Session | IndexedDB local persistence | Preserve; later generalize lifecycle without inventing Draft entity |
| Review | Local summary; Commit unavailable | Add business decision stage and explicit save/share preparation |
| Remote committed Hamper | No current DEV Hamper table/RPC evidence | Design separately after business/data contract |
| Picked List | Empty/unconnected state | Shared projection of committed records only |
| Realtime | No confirmed Hamper invalidation runtime | Post-commit invalidation only |
| Hamper types/branches | Not finalized | Specify before implementation |

## 7. Delivery sequence

1. **Landing contract:** two entries, updated labels/statuses and tests; preserve internal display runtime identifiers where safe.
2. **Runtime vocabulary and state boundary:** remove display-only assumptions from user-facing and business-facing contracts without destructive IndexedDB migration.
3. **Review decomposition:** separate composition review from business decision state; keep local-only behavior.
4. **Business branch specification:** define each approved type, actor, required fields, validation, permissions, and resulting committed record.
5. **Remote save/share contract:** define idempotent write, authorization, atomic persistence, readback, revision and invalidation.
6. **Picked List and cross-device reconciliation:** implement only after the authoritative record contract is accepted.
7. **Acceptance:** local offline interaction, recovery, explicit save boundary, commit failure, retry, multi-device invalidation and physical-device UX.

## 8. Non-goals

This foundation does not authorize:
- continuous Supabase writes or Realtime traffic for local edits;
- server-side product search, price calculation or basket calculation;
- a new auth system;
- a third Landing capability for customer orders;
- speculative Hamper type options or customer data fields;
- stock reservation/decrement, POS transactions or checkout bundle behavior;
- production database/deployment changes.
