# Hamper DEV main re-audit — 2026-12-26

**Verified baseline:** `385c0abb7311d5b71f1c0f819bfee444796463bf` — PR #428 merge.  
**Post-merge CI:** #4960 / `51861712666` — SUCCESS on the exact baseline.  
**Scope:** DEV only. No Production data, schema, secrets or deployment changes.

## 1. Executive finding

PR #428 delivered a pure Context stock assessment model and source-aware product-demand projection. It did not deliver the full Context workflow or Review acknowledgement UI. The correct direction is to preserve the proven Discovery/Detail/Basket/Scanner/Working Session foundation, bring it under the owner-confirmed Context aggregate in vertical slices, and retire flat/superseded semantics only after all consumers have migrated.

At the exact post-merge main baseline:
- Runtime owns one flat `DisplayWorkingLine[]`, one active local Working Session, one Basket and IndexedDB `retailos-hamper-display-cache` v2.
- `contextReviewModel.ts` calculates multiple Gift Set projections, physical Hamper counts, per-Hamper demand, cross-set aggregation, budget inheritance/override and safe arithmetic.
- Active runtime still adapts the single Basket through `buildSingleGiftSetWorkingDraftReview`; pure multi-Gift-Set calculations are not a persisted/editor runtime.
- `contextStockReviewModel.ts` evaluates exact-snapshot stock exceptions but main did not connect it to Review.
- Commit remains disabled; no authoritative Context write, committed Picked List replica or business multi-device sync exists in the active Hamper runtime.

## 2. Verified source inventory

| Concern | Verified main source | AS-IS | Disposition |
|---|---|---|---|
| Landing/navigation | Hamper Kit workspace and Journey host | Existing Seasonal return path and host | KEEP; no new global destination/controller |
| Seasonal source | Seasonal Derived Cache → `displayHamperData.ts` | Stable row identity, fingerprint, stock/price projection, release metadata | KEEP as sole product/stock authority |
| Discovery/Detail | `DisplayHamperWorkspace.tsx` and child presentations | Search, Quick Add, Product Detail, scanner-to-Detail and Add | KEEP; preserve Add-time source re-resolution |
| Basket/transient state | `DisplayHamperBasket.tsx`, `displayHamperData.ts` | One flat line collection; one active checkpoint and retained sessions | UPGRADE to Context/Gift Set ownership |
| Local persistence | `retailos-hamper-display-cache`, IndexedDB v2 | Catalog projection, flat active checkpoint, retained sessions | UPGRADE with explicit versioned loss-safe migration; do not mutate v2 shape in place |
| Review calculations | `contextReviewModel.ts` | Multi-Gift-Set calculations and cross-set demand exist as pure functions | KEEP and connect to runtime; later remove compatibility adapter after consumer migration |
| Stock assessment | `contextStockReviewModel.ts` | Exact snapshot/fingerprint/release/date/demand acknowledgement-key model | R1 UPGRADE: connect to Review; immutable Save evidence remains future work |
| Price | `displayPriceParser.ts` | Hamper-owned interpretation of Seasonal display-price field | KEEP; extend tests rather than create another parser |
| Detail/Basket choreography | ED-RECON-01, existing CSS and browser evidence | Existing geometry, focus, modal and motion behavior | KEEP passing behavior; refactor only with measured parity |
| Scanner | Shared scanner engine, camera lease and feature presentation | Camera lifecycle and barcode-to-Detail path | KEEP; no divergent scanner Add path |
| Commit/Picked List | Active source scan | Commit disabled; no authoritative Context Save or committed Picked List replica | ADD in later gated slices |
| Business sync | Active source/doc audit | Catalog invalidation exists; no committed Context event/cursor protocol | ADD later; do not reuse catalog invalidation as business sync |

## 3. Binding business invariants

1. One custom workflow and one aggregate: Context → zero-or-one Customer → one-or-more Hamper configurations → Product Lines.
2. Anonymous Context is valid. Customer identity and request destination are separate Review decisions; Customer equality never silently selects a destination.
3. Supplement appends new distinct Hamper configurations; it never merges incoming lines into an existing configuration. Editing a committed configuration is a separate local Edit Working State.
4. Product Line quantity is per physical Hamper. Required demand is the sum of per-Hamper line quantity × physical Hamper count, grouped by stable Seasonal rowId.
5. Stock is evidence, not an Add gate. Search, Quick Add and Detail Add share the same identity/eligibility contract; selection-time stock is provenance only.
6. Review compares aggregate demand against one exact Seasonal release/date and matching source fingerprints. Sufficient needs no acknowledgement; shortage and identified unknown require explicit per-product acknowledgement; missing snapshot and non-attributable identity remain blocking.
7. Stock acknowledgement is not stock reservation, decrement, physical collection, purchase order or fulfilment guarantee.
8. Future authoritative Save persists immutable stock evidence: stable product identity, per-Hamper quantity, physical Hamper count, aggregate demand, exact snapshot/time, available or unknown reason, shortage, acknowledgement actor/time and committed revision.
9. Micro-edits batch into one explicit aggregate Save. Confirmed top-level detach/delete operations remain distinct immediate authorized atomic operations.
10. One final-state invalidation follows successful aggregate commit. Events carry revision/scope hints, not business truth. Receivers fetch authoritative data; no continuous polling.
11. Working/Edit State is isolated from committed Picked List projection and from another employee's uncommitted work.
12. No dual-write. Cloudflare and Supabase are both approved candidates in the shared RetailOS platform portfolio; neither is preselected as the Hamper business writer. Compare whole-RetailOS Free headroom, authorization, transaction, recovery and operating ownership before remote implementation.

## 4. KEEP / UPGRADE / REPLACE / ADD / DEFER

### KEEP
- Seasonal Derived Cache and its stable identity/fingerprint/LKG semantics.
- Existing Hamper Kit host, navigation, Search, Detail, Add, Basket, Scanner and local Working Session where they satisfy the business contract.
- Shared camera lease, Journey exit ownership and passing modal/geometry/focus behavior.
- Hamper-owned display-price parser and price provenance.

### UPGRADE
- Flat Working State into Context-owned composition with stable Gift Set IDs, physical counts and per-Hamper Product Lines.
- Single-Gift-Set Review compatibility adapter into live multi-Gift-Set Context projection.
- IndexedDB v2 through a versioned, recoverable migration, verified read-back and multi-tab writer ownership.
- Pure stock model into Review UI (R1), then immutable authoritative Save evidence (R5).
- Shared Desktop/Mobile compatibility renderer into separate platform compositions only where the owner-approved ED view map and measured evidence require it.

### REPLACE
- The one-Gift-Set compatibility adapter only after all runtime consumers and tests move to Context-owned state.
- Conflicting active docs that describe Display and Customer as separate workflows/caches/commit paths, three peer landing spotlights, Archive/Restore as business lifecycle, or Supabase as an already-selected Hamper write authority.
- Any consumer that treats `stockAtSelection` or legacy `collectionState` as current snapshot feasibility; migrate all readers/writers/tests before removing those semantics.

### ADD
- Review-time Customer resolution and explicit new/supplement destination routing while preserving composition and IDs.
- Context/Gift Set Working State and loss-safe persistence migration.
- Single authoritative Save with server authorization, expected revision/CAS, idempotency, atomic aggregate write, verified read-back and unknown-outcome recovery.
- Committed Picked List projection and final-state event/cursor reconciliation.
- Three-way base/local/latest conflict resolution and distinct detach/delete lifecycle operations.
- Physical iOS/Android/desktop, keyboard, scanner, offline and concurrency acceptance.

### DEFER
- Ready-made supplied-kit feed until upstream source, identity, versioning and rights are known.
- Customer PII persistence until exact fields, matching, access and retention are proven.
- Remote schema/API/Worker/D1/Durable Object/RPC/RLS/Realtime mutation until provider and transaction proof is approved.
- Production migration/deployment until a separate explicit owner gate.

## 5. Dependency-ordered runtime slices

| Slice | Operational outcome | ED + PCR-01 synchronization | Acceptance gate |
|---|---|---|---|
| R1 — Review stock exceptions | Review shows exact snapshot states and per-product acknowledgement | View hierarchy, states, copy, focus/motion + exact snapshot/cache/key contract | Exact-head CI, snapshot rollover, changed demand/source/stock, missing/duplicate identity |
| R2 — Context/Gift Set Working State | Multiple configurations in one Context with physical counts and Product Lines | Composition editor, navigation and interaction + versioned persistence/migration and writer ownership | Round-trip, reload/resume, migration no-loss, multi-tab isolation |
| R3 — Review routing | Optional Customer identity and explicit new/supplement destination | Disclosure/routing/confirmation states + privacy and eligible Context read contract | Partial/ambiguous Customer, destination change preserving composition, stale/missing Context |
| R4 — Provider/transaction proof | One authoritative write owner selected | Save pending/conflict/unknown states + whole-RetailOS cost/provider, auth, CAS, idempotency, backup/restore | Technical and owner approval; no dual-write |
| R5 — Authoritative Save + Picked List | Verified aggregate commit appears on initiating device | Success/uncertain/failure states + atomic transaction, stock evidence, cache read-back | Idempotency, stale revision, unknown outcome, read-back and quota tests |
| R6 — Multi-device reconciliation | Devices converge on latest final committed revision | Scoped feedback/conflict surfaces + invalidation envelope, durable cursor, catch-up, fallback snapshot | Two-device/multi-tab, missed event, reconnect, offline and deletion race |
| R7 — Lifecycle operations | Gỡ Customer, Xóa Customer cascade and Delete Hamper are distinct | Proportional confirmations and result feedback + authorization/scope/tombstone policy | Cascade scope, sibling preservation, stale-client and recovery tests |
| R8 — Operational acceptance | Real device task completion | Final ED craft and accessibility audit + PCR-01 continuity/recovery audit | iOS Safari, Android Chrome, desktop, reduced motion, keyboard, scanner, offline, low/medium device |
| R9 — Production readiness | Controlled release and rollback | Deployment/communications experience + quota, monitoring, backup/restore, migration and ownership | Separate explicit Owner authorization |

## 6. Whole-RetailOS Free-tier and smoothness constraints

- Keep product discovery and composition local-first. No network reads on each keystroke, hover, quantity micro-edit or Detail open.
- One authoritative write per committed Context. Never dual-write D1 and Supabase.
- No continuous polling. Emit one compact post-commit invalidation; coalesce notifications and read the latest revision.
- Catch up on Picked List open, foreground and reconnect before presenting online data. Offline list is explicitly unverified.
- Use indexed point reads, bounded pagination, batch writes, compact cursors and targeted Context/Hamper reads. If revision/cursor completeness cannot be proven, fetch the smallest complete parent snapshot.
- Do not add Durable Objects, Queues, Workflows, Cron or KV as default dependencies. Add each only for a measured use case and after checking whole-RetailOS quota headroom.
- Versioned local migration: backup/export, transform, read-back verify, preserve old data until verification and retain rollback.
- No success UI before verified authoritative outcome. A timeout reuses the same idempotency identity; it never creates a second append.
- Use PCR-01 LKG and background reconciliation; do not block employee input while source-derived visual facts update.
- Animation is subordinate to task latency and reduced motion; animate changed values/surfaces, not the entire workspace after each update.

## 7. Current R1 implementation record

R1 source changes are on `feat/hamper-r1-review-stock-ack`; exact-head CI and source review are pending. The runtime uses the ready Display projection of one exact Seasonal release/date, never selection-time stock. Review shows per-product assessment states; shortage and identified unknown may be acknowledged locally; missing snapshot and non-attributable/duplicate identity cannot. Evidence changes clear acknowledgement. Commit remains disabled because no authoritative Save exists. No IndexedDB version, provider schema, RPC, Realtime or Production resource is changed.
