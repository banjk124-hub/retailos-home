# Hamper Workstream History

Append-only. Current facts live in [IMPLEMENTATION_STATUS.md](./IMPLEMENTATION_STATUS.md).

## 2026-12-15 — HMP-RD-04 initial discovery checkpoint (superseded)

- HMP-RD-03 PR #363 had merged into DEV `main` at `69ebf12b378c118390e0f0f1d96be2e1c90e01fd`.
- RD-04 began on `hamper/rd-04-persistence-integration`. Initial source audit found IndexedDB v3 with one employee-keyed `working-state` and flat `tet_hampers` / `tet_hamper_items`.
- At this initial checkpoint, no RD-04 DDL or source persistence implementation had yet been applied. The implementation and DEV migration entries below supersede that initial state.


## 2026-12-15 — HMP-RD-03 PCR-01 Data Architecture

- HMP-RD-02 PR #362 merged at `4ecdefaa12c5818f5406f0c25858b90f6076b2b1`; exact-head CI #3715 / run `49401545632` passed on `530dcafe8c17f34b5aa5df23ed1ce0087260eeef`.
- Started HMP-RD-03 on `hamper/rd-03-pcr01-data-architecture`, based on the merged RD-02 `main`.
- Added [PCR01_DATA_ARCHITECTURE.md](./PCR01_DATA_ARCHITECTURE.md), mapping all RD-02 surfaces to selectors, mutation ownership, readiness, failure and recovery behavior.
- Source audit confirmed the current Working State is one employee-keyed IndexedDB record, not multiple independent drafts. Target design uses one stable local aggregate per `draft_id`, isolated by authenticated owner and device-local storage.
- Preserved the Data Platform → Seasonal Derived Cache → Hamper Feature Cache path and app/session processor lifecycle. No second catalog parser or Supabase product lookup.
- Defined durable local draft writes, commit intent/idempotency, expected revision, atomic nested aggregate commit, commit-only event and authoritative receiver reconciliation.
- Identified a trust-boundary mismatch: current receiver can apply full Broadcast snapshots directly; target treats events as invalidation hints and reconciles current committed source first. Current route-owned Realtime subscription is also a gap for app/session cache replication.
- Recorded open decisions: price drift acknowledgement, stock validation against repeated-set aggregate demand, product-row continuity, multi-tab draft edit policy, archive history and Replay retention. No assumptions were silently converted into business rules.
- Documentation-only: no source, IndexedDB schema, SQL, Supabase DEV/Production data, Worker or deployment changed. RD-04 must resolve physical persistence and integration after open decisions are closed or explicitly accepted as deferred.
- Exact-head CI and PR metadata are pending; no runtime/device acceptance is claimed.

## 2026-12-15 — HMP-RD-02 ED Experience Architecture

- HMP-RD-01 PR #361 merged at `5d9cb4abb53b11fb2b7c78f26c505edd03e2b839`; exact-head CI #3712 / run `49400347854` completed SUCCESS on `bb6089e5d7d291bc822fb3e5f6914285de13bf50`.
- Started HMP-RD-02 on branch `hamper/rd-02-ed-experience-architecture`, based on current `main` after RD-01.
- Added [ED_EXPERIENCE_ARCHITECTURE.md](./ED_EXPERIENCE_ARCHITECTURE.md): complete Catalog-first journey, Product Detail and Add Destination, independent Draft Library, Collection Workspace, Gift Set Editor, Collection Review, Picked Gift Baskets and Collection Detail.
- Specified separate Desktop/Mobile compositions, Tablet evaluation, Seasonal retail atelier visual direction, role-based typography/iconography, surface/material hierarchy, quantity semantics, staged Product Detail landing/reveal, motion physics, interruption/reduced-motion behavior and ED ↔ PCR-01 boundaries.
- Included a cross-surface action-ownership and no-occlusion audit. Explicitly separated verified source facts from proposed design and unperformed browser/physical-device checks.
- Documentation-only: no application source, CSS, tests, SQL, Supabase DEV/Production data, Worker or deployment changed.
- RD-03 remains the next dependency and must map valid data, local drafts, cache/LKG, commit and reconciliation to these exact journeys before persistence/implementation work.
- This entry does not claim browser visual or physical-device acceptance. RD-02 exact-head CI #3715 / run `49401545632` passed on `530dcafe8c17f34b5aa5df23ed1ce0087260eeef`.

## 2026-12-14 — PR #356 review

- Owner priority: after PR #357 merge, review PR #356 against new main and expand Hamper technical documentation. AUTH is supporting identity/session/security infrastructure, not the active business workstream.
- Main baseline: `47275416ae09158afda281ee58511e1ea640e7d3`, after PR #358 merge.
- PR #356 original base `badeb7e`, old head `6871d8b`; original CI #3652 passed on that old head.
- PR #339 had already merged rebuild at `3344769dea96267d861717e833581e17b1d0e01f`; HMP-01..09 cannot be described as wholly unimplemented.
- Source includes Seasonal normalized cache, Hamper projection/diff, local Working State, App-scoped saved cache, revision/idempotency mutation and private Broadcast/Replay.
- Review recorded resolver identity, quarantine, readiness and same-release commit-ordering gaps. No app source/migration changed.
- Supabase DEV Hamper ledger and live tables/RLS/RPC inspected read-only. Production untouched.
- ED/PCR-01: ED interaction/navigation timelines are independent of PCR data-validity. Shared mechanisms are options, not reuse quota; feature-local/combined mechanisms remain valid.

## 2026-12-13 — PR #339 merged

PR #339 merged at `3344769dea96267d861717e833581e17b1d0e01f`. Exact-head CI #3495 passed on `2441bbad9e6dd35dc51dd0f1b707f0a7fb0c1398`; post-merge CI #3496 passed. Automated success did not close authenticated two-device or physical-device acceptance.

## 2026-12-13 — PR #355 ED/PCR-01 contract merged

PR #355 merged at `badeb7e35cca6da619ee760c1d2940eb39392e5d`. ED supports constructive critique, feature-local experience systems and combined technologies. PCR-01 v1.2 defines data readiness/validity at UI boundary; it does not prescribe an experience engine.

## 2026-12-14 — PR #356 documentation track

PR #356 opened on `docs/hamper-program-continuity` with HMP-01..HMP-12 roadmap and Shared Context updates. Its initial baseline `badeb7e` became stale after PR #357/#358 merges. This review expands the workstream into a technical tree and reconciles source/tests/DEV evidence.

## 2026-12-14 — PR #356 merged after PR #359

- PR #359 merged into DEV `main` at `5c7761e3f0affded8a608a1575df7a292c5da931`; post-merge RetailOS CI run `49278562880` passed.
- PR #356 was reconciled with that `main` through merge commit `93484e54021ca172539efadbf72d0e464316f1f0`; the branch compare reported 0 commits behind and 23 documentation files changed.
- Final PR #356 head: `fe02e9f635dbb811c91abb50281e55c835a1484b`; exact-head CI #3689 / run `49279870909` passed.
- PR #356 merged into DEV `main` at `8c1a1101b04e3e40815865c04d85744a60fcdaf7`. Post-merge main CI run #3690 / `49280374399` was in progress at this history update.

## 2026-12-14 — PR #356 branch synchronization (pre-PR #359)

- At that point, branch `docs/hamper-program-continuity` was rebuilt on top of DEV main `47275416ae09158afda281ee58511e1ea640e7d3`, preserving the previous PR head as history. This baseline was superseded by the subsequent PR #359 integration.
- At that point, compare reported 0 commits behind and 22 documentation files changed relative to main. PR remained open; no merge performed.
- Original CI #3652 and old branch head are historical. The exact live PR head must have green CI before merge.
- PR #356 synchronized-head CI #3675 / `49245726939` passed on `aae539928eb0f08ee1408e8e9cd33191f49540f8`. A subsequent documentation follow-up adds the cross-domain integration map and must pass exact-head CI separately.
- PR #356 exact-head CI #3676 / `49246234249` passed on `fa8650bd3c646e3fe2a47a3ebd1d23b2d062ee93`. A final documentation correction then removed an obsolete cross-device Temporary Working Basket proposal from historical records; the latest PR head must pass its own CI before merge.

## 2026-12-14 — Scope correction and business-flow reset

Owner clarified that upstream ETL lineage tracing is not required. Repeated GOLDCODE values, BARCODE changes and distinct product rows are normal observed catalog patterns; do not treat them as automatic identity or quality defects. The existing draft resolver and draft model are not frozen requirements and will be reassessed only after the complete business flow is re-described.

The confirmed input-handling concern is specific to the Seasonal Tết parser, whose current all-or-nothing behavior can fail on an isolated malformed row. This does not authorize a platform-wide validation/quarantine framework. No current evidence justifies a generic app-wide Processing Orchestration, scheduler or Worker pool. Keep Shared Cache and `sharedDatasetConsumer` as existing mechanisms. Apply full ED and PCR-01 together when the owner re-describes the complete business flow.

This entry records scope correction only; it does not claim implementation, runtime validation, CI, deployment or Production rollout.

## 2026-12-15 — HMP-RD-04 persistence implementation and DEV integration

- Started/continued PR #364 on `hamper/rd-04-persistence-integration`, based on merged RD-03 main.
- Implemented IndexedDB v4 multi-draft stores, owner indexes, active pointer, migration diagnostics, v3-to-v4 conversion, UUID-safe Gift Set/Product Line identities, revision-checked writes, per-draft APIs and unresolved commit-intent protection.
- Added a transactional compatibility bridge from the legacy `saveHamperWorkingState` API into the v4 legacy Draft; legacy clear cannot erase other Draft IDs or unresolved commit outcomes.
- Added nested repository contracts for Collection/Gift Set/Product Line commit, archive, detail read and full sync snapshot.
- Added app/session-scoped `collection.changed` subscription. Event payload is an invalidation hint only; the receiver reads authoritative Collection state or a full active snapshot before committing cache.
- Applied DEV migrations `20261215163200`, `20261215163236`, `20261215163253`, `20261215163323`, `20261215163415`, `20261215164314`, `20261215164554` and `20261215170119`. DEV backfill verified one legacy parent, one Gift Set and three Product Lines with no orphan/missing rows. Flat table remains a temporary read projection; legacy writes are fenced after nested schema version 2.
- SQL contract assertions passed. Authenticated transactional DEV test passed create, idempotent replay, mismatched-payload rejection, snapshot, revision update/conflict, archive and authoritative reconciliation; all test writes were rolled back.
- Verified child RLS and read-only authenticated grants, anonymous RPC denial, public SECURITY INVOKER wrappers and private SECURITY DEFINER implementation boundary. Supabase advisor has no new unindexed foreign-key finding after actor index addition; existing private-ledger INFO and leaked-password WARN remain.
- Production was not inspected or changed. Exact-head PR CI remains open; RD-05 UI cutover and RD-06 two-device/physical-device acceptance have not been claimed.

- Follow-up DEV transaction verified the legacy RPC still accepts duplicate GOLDCODE rows, mirrors its v1 rows into one nested Gift Set, publishes the new invalidation topic, and is fenced from overwriting/archiving a schema-v2 Collection. Nested commit preserves duplicate GOLDCODE rows across separate Gift Sets. The entire test transaction was rolled back.

- Added migration `20261215164554` to return privacy-safe archive tombstones and remove an unused Product Line GOLDCODE index. A second authenticated DEV transaction verified legacy duplicate-GOLDCODE dual-write, nested multi-Gift-Set commit, legacy write/archive fencing, and that archived read/commit results omit customer and Product Line payloads. Test transaction rolled back.

- Added migration `20261215170119` to make both nested and legacy Realtime events invalidation-only. Legacy clients receive `requiresSnapshot=true`; this avoids embedding a stale pre-child-write snapshot captured by the parent trigger. DEV SQL contract assertions passed after this migration.

- Added `hamperCommitCoordinator.ts` to orchestrate Working Draft → persisted commit intent → idempotent Collection RPC → authoritative detail read → Replicated Cache → local intent resolution → safe Draft deletion. Create intents support a null Collection ID at revision zero. Unknown network outcomes keep the request ID for retry; definitive SQLSTATE/PGRST errors release the intent; superseded remote revisions retain the Draft.
- Added browser tests for successful create commit, authoritative cache update, unknown-outcome retry with the same request ID, create-intent resolution and definitive rejection recovery.

## 2026-12-15 — HMP-RD-04 persistence implementation completed for review

- Implemented IndexedDB v4 multi-draft stores, owner-scoped APIs, v3 migration, durable commit intent, local revision fencing and the legacy compatibility bridge.
- Added nested Collection / Gift Set / Product Line schema, deterministic legacy backfill, atomic commit/archive/read RPCs, payload-bound idempotency, revision checks, archive tombstones and legacy-write fencing.
- Applied DEV migrations `20261215163200` through `20261215170119`. DEV backfill, SQL contract assertions and authenticated transactional tests passed; test writes were rolled back. Production was not inspected or changed.
- Verified RLS on nested tables, authenticated SELECT-only grants and operational-employee policies, no anonymous nested-table access, SECURITY INVOKER public RPC wrappers and private SECURITY DEFINER implementation boundary.
- Added app/session-scoped Realtime invalidation subscriber. Events are hints only; receivers reconcile authoritative detail or full snapshot before publishing the local cache.
- Added commit coordinator: durable intent, idempotent RPC, authoritative read, Replicated Cache commit, intent resolution and safe local Draft cleanup. Unknown outcomes retain the same request ID.
- Fixed legacy workspace cleanup so it cannot delete an upgraded/newer multi-draft record. Legacy Working State and v4 mirror are written atomically, then verified in a fresh readonly transaction.
- Exact-head CI #3824 / run `49601832379` passed on `99095c50733ae58764be9317cc02eee424b84562`; 46 browser tests passed. PR #364 is ready for review and has not been merged.
- RD-05 remains responsible for the redesigned UI/Draft Library cutover. RD-06 remains responsible for two-device, offline and physical-device acceptance.


## 2026-12-17 — RA-04 migration and security closure; RA-03 implementation

- Read-only DEV verification confirmed the installed `private.broadcast_tet_hamper_change()` definition and its restricted ACL match the invalidation-only migration source now tracked as `20261215170119_tet_hamper_legacy_broadcast_invalidation_only.sql`. The previous same-purpose file stamped `20261215164720` was removed from the DEV source chain; no SQL was applied and the live migration ledger was not edited.
- `public.account_directory_revision` remains RLS-enabled with no client policy by design. Explicit privilege checks show anon/authenticated have no table privileges; only `service_role` and `postgres` have access. The `employee_accounts_directory_revision` trigger and its SECURITY DEFINER function are the trusted update path. Added a read-only SQL contract test to prevent accidental exposure or speculative client policy creation.
- RA-03A uses a domain-facing Working Session adapter over IndexedDB v5; physical `working-drafts`/legacy fields are compatibility storage only. No IndexedDB version change or record deletion is part of this slice.
- RA-03B/C add immutable commit payload persistence, server receipt checkpointing and conservative SQLSTATE classification. A transport/ambiguous PostgREST failure keeps the same request ID and frozen payload for reconciliation.
- RA-03D/E replace the user-managed Draft Library journey with contextual continuation/recovery and an explicit abandon action. Legacy store exports remain behind the adapter while tests/compatibility migration prove retirement safe.
- No Production account, database mutation, new Supabase schema, or remote client data change was performed. Exact-head CI is the gate for these repository changes; device and two-user acceptance remain separate.

## 2026-12-17 — RA-04 closure and first RA-03A–E implementation slice

- Closed the DEV migration version/source mismatch without altering the live migration ledger: canonical invalidation-only source is now 20261215170119_tet_hamper_legacy_broadcast_invalidation_only.sql; drifted 20261215164720 source file is removed. The exact installed private.broadcast_tet_hamper_change() body, trigger binding and restricted ACL were rechecked. The original applied SQL bytes are not retained by the migration ledger, so this is installed-object/source and ACL parity, not byte-for-byte historical artifact verification.
- Closed the public.account_directory_revision security review: RLS remains on; anon/authenticated have no direct table privileges; only trusted service_role/postgres access; employee_accounts_directory_revision trigger remains the update path. Added supabase/tests/account_directory_revision_security_contract.sql and source-contract assertions.
- RA-03A adds hamperWorkingSession.ts as the domain adapter over IndexedDB v5. It maps the legacy persisted key internally and keeps physical stores, owner isolation, CAS, migration diagnostics and quarantine unchanged.
- RA-03B/C persist immutable Commit Intent payload and server Commit Receipt before authoritative readback/cache cleanup; ambiguous PGRST/network failures reuse the same request ID and frozen payload. Added browser coverage for receipt-first recovery without a second mutation.
- RA-03D/E replace the active Draft Library flow with contextual Working Session recovery, explicit abandon and Collection Review/commit. Product Line snapshots now retain Catalog release/date and original captured price while quantity edits update only quantity. No stock reservation, stock issue or POS transaction is created.
- Supabase schema/data, RPC, RLS, grants, live migration ledger and Production were not modified. Exact-head CI and authenticated device acceptance are still pending.


## 2026-12-17 — RA-03 modal regression, exact-head CI and RA-03F UI retirement

- CI #4079 / #4081 exposed three browser failures caused by tests clicking the page Header behind an already-open Working Session modal. Runtime intentionally opens the drawer after first Add/Resume; its backdrop and focus boundary correctly block outside interaction. Preserved the modal layering contract and corrected tests to use the in-drawer continuation action.
- CI #4084 passed responsive/runtime tests and 50/51 Data Platform tests; the remaining failure was an obsolete expected conflict-message string. Updated the assertion to the current Working Session copy without changing runtime behavior.
- Exact-head CI #4085 passed on `10c45650e400b72682a69cfdd7d5abdf12544c4d`: preflight, Auth Worker, Data Worker, 6 responsive/runtime tests and 51 Data Platform browser tests.
- Exact-branch source consumer audit found no active source/test imports of `HamperDraftLibraryView.tsx`; the active route uses `HamperWorkingSessionRecoveryView.tsx`. Removed the dead Draft Library UI component. Retained `hamper-vs02.css` because the recovery view uses it.
- Retained IndexedDB v5 physical stores, `hamperDraftStore.ts` behind the Working Session adapter, migration/quarantine metadata and legacy flat RPCs. Their removal remains gated by persisted-data, call-site and deployed-client proof.
- No Supabase schema/data/RPC/RLS/grant mutation, Production access or deployment was performed. Authenticated DEV transaction, two-device/reconnect, iOS/Android and accessibility acceptance remain open.
