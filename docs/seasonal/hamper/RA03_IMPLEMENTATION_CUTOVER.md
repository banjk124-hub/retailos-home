# RA-03 Implementation Cutover — Working Session, Recovery and Commit

**Status:** RA-03A–E implementation and the RA-03F unused Draft Library UI retirement are verified by CI #4087 / run `49974715864` — SUCCESS on exact implementation HEAD `de6d2f0bf568069421872c18b6b2dbe209ff58f3`. A documentation-only reconciliation commit is current PR HEAD `135b9abe5b61bc3f01f2cbdad7f7a64d430bd5a0` and is awaiting exact-head CI. Physical IndexedDB-store/RPC/deployed-client retirement and authenticated device acceptance remain open.  
**Date:** 2026-12-17  
**Authority:** `RA03_TRANSIENT_WORKING_STATE_ARCHITECTURE.md`, PCR-01 and the Hamper Product Completion Charter.  
**Database boundary:** no Supabase migration, RPC, RLS, grant, table or data change.  
**Local storage boundary:** IndexedDB remains version 5. Existing physical stores and keys remain in place.

---

## 1. What changed

### RA-03A — domain adapter over existing IndexedDB v5

New `hamperWorkingSession.ts` is the feature-facing domain boundary. It maps the opaque physical `draftId` storage key to `workingSessionId` and exposes commands for:
- start, read, list and activate a Working Session;
- persist a checkpoint with expected local revision;
- update active Gift Set context;
- continue or explicitly abandon unconfirmed work;
- inspect and restore quarantined data;
- persist, resolve or conservatively reject Commit Intent recovery metadata.

The active catalog hook now consumes this adapter rather than importing the Draft store directly. The public hook is named `useHamperCatalogWorkingSession`. The physical store and older data field names remain as an internal compatibility implementation only. No database version increment, key migration, data deletion or TTL is part of this slice.

### RA-03B — durable recovery envelope

Existing owner isolation, CAS/local revision, active pointer, quarantine, migration diagnostics and raw-record retention are preserved. The recovery surface is now `HamperWorkingSessionRecoveryView`:
- contextual continuation/resume;
- explicit abandon of unconfirmed work;
- no rename, sort or user-managed Draft CRUD;
- quarantine inspection, export of original raw record and validated restore;
- abandon remains blocked while a Commit Intent is unresolved.

Catalog browse, search, barcode scan and Product Detail remain read-only and do not create a session. A session begins on first meaningful product-add/task mutation.

### RA-03C — immutable commit and receipt-first recovery

The physical commit intent now supports:
- exact normalized `frozenPayload`;
- SHA-256 payload fingerprint;
- stable request ID and expected remote revision;
- optional server `receipt`;
- `lastCommitReceipt` retained after successful reconciliation.

The commit sequence is:

1. Validate the complete local Collection.
2. Build the normalized nested payload from immutable Catalog/product snapshots.
3. Atomically save Commit Intent + frozen payload before network I/O.
4. Submit the nested RPC with the persisted request ID and exact payload.
5. Persist the server Commit Receipt before authoritative readback, cache write or local cleanup.
6. Fetch authoritative Collection and verify revision.
7. Commit the shared detail/summary cache.
8. Resolve the local intent and retain receipt metadata.
9. Remove the local Working Session only after the authoritative result matches the committed revision.

A restart with a stored receipt skips the mutation RPC and resumes from authoritative readback. Ambiguous transport/PostgREST failures retain the exact intent and frozen payload; only an explicit allowlist of definitive PostgreSQL SQLSTATE rejections may release an intent. If local release itself fails, the durable intent remains.

### Catalog provenance

Each new Product Line now captures a complete `savedItem` snapshot from the currently accepted Catalog release: product identity, applied/regular price, promotion label, raw display price, release ID and snapshot date. Missing release metadata or invalid price blocks creation of the line rather than inventing provenance.

Increasing a previously captured Product Line quantity preserves its original price/provenance snapshot and changes only quantity. A fresh Product Line captures the current validated Catalog snapshot. The commit payload uses the saved snapshot, not a later live Catalog lookup.

### RA-03D/E — active journey cutover

The active Catalog experience:
- replaces the Draft Library destination with contextual Working Session recovery;
- presents local unconfirmed work as “Công việc” / “Công việc chưa xác nhận”;
- has no rename action;
- keeps employee-scoped continuation and explicit abandon;
- adds Collection Review with Gift Set totals, Product Line quantities, captured/current price drift, stock advisories and an explicit commit action;
- preserves the distinction between review, local checkpoint status and authoritative commit outcome;
- keeps offline read/preparation possible while disabling network commit without connectivity;
- continues to use shared Shell overlay ownership, body scroll lock and modal focus rather than adding a second overlay manager.

The current pricing/stock display is informational only. The commit does not reserve stock, issue stock, create a POS transaction or silently apply an unapproved Gift Set discount.

---

## 2. Files changed by the implementation slice

- `src/features/seasonal/hamper/hamperWorkingSession.ts` — new domain adapter.
- `src/features/seasonal/hamper/hamperDraftStore.ts` — receipt/frozen payload recovery fields and conservative definitive-SQLSTATE release.
- `src/features/seasonal/hamper/hamperCommitCoordinator.ts` — receipt-first Working Session commit coordinator with legacy adapter entry point.
- `src/features/seasonal/hamper/useHamperCatalogDrafts.ts` — active hook converted to Working Session adapter commands (filename remains compatibility history).
- `src/features/seasonal/hamper/HamperWorkingSessionRecoveryView.tsx` — contextual continuation/recovery surface.
- `src/features/seasonal/hamper/HamperCatalogExperience.tsx` — active recovery route and Collection Review/commit UI.
- `src/features/seasonal/hamper/hamper-vs01.css` — responsive Review/commit surface.
- `tests/browser/hamper-commit-coordinator.spec.ts` — success, ambiguous retry and receipt-first recovery checks.
- `scripts/test-seasonal-tet-data.mjs` — static contracts for migration identity, Working Session adapter, snapshot provenance, no Draft Library on the active route and account-directory security.
- `supabase/tests/account_directory_revision_security_contract.sql` — read-only SQL contract assertion for the internal account revision singleton.

The old Draft storage module, physical store names and legacy flat database RPCs remain compatibility objects pending RA-03F persisted-data and deployed-client proof. `HamperDraftLibraryView.tsx` was retired after the exact-branch consumer audit confirmed it had no active source/test imports; `HamperWorkingSessionRecoveryView.tsx` is the active recovery surface and continues to use the shared `hamper-vs02.css`.

---

## 3. Required acceptance

### Repository/automated
- [x] CI #4087 passed on implementation HEAD `de6d2f0bf568069421872c18b6b2dbe209ff58f3`.
- [ ] Exact-head CI for documentation follow-up HEAD `135b9abe5b61bc3f01f2cbdad7f7a64d430bd5a0` passes.
- [x] TypeScript and production build pass in exact-head CI #4087.
- [x] Browser commit tests pass for first commit, same-request retry, receipt persisted before readback and no second mutation after receipt.
- [x] Existing IndexedDB v5 recovery, quarantine, owner isolation and local revision tests pass.
- [ ] Active route browser journey verifies Catalog → add → Working Session checkpoint → review → commit → committed cache.
- [x] No active route import or action exposes Draft Library rename/CRUD; the unused legacy component has been removed after consumer proof.
- [x] Migration filename/source manifest and account-directory security contract checks pass.

### Runtime/device
- [ ] Real authenticated DEV commit and readback in a disposable/test workspace; the existing live DEV dataset is not to be used for a test mutation.
- [ ] Restart after frozen intent but before RPC response.
- [ ] Restart after server response but before local receipt persistence.
- [ ] Restart after receipt persistence but before authoritative read.
- [ ] Restart after cache commit but before local Working Session finalization.
- [ ] Offline/reconnect and replay boundary.
- [ ] Two authenticated devices and employee account switch.
- [ ] iOS Safari, Android Chrome, keyboard/focus, VoiceOver/TalkBack and reduced-motion checks.

These runtime/device gates are not claimed by a successful TypeScript build or mocked browser contract test.

---

## 4. Remaining compatibility and retirement gates

1. Preserve IndexedDB v5 physical stores `working-state`, `working-drafts`, `active-working-drafts`, migration metadata and quarantine.
2. Do not remove legacy `save_tet_hamper`, `archive_tet_hamper`, flat `tet_hamper_items` projection or old local store exports until all active source consumers and deployed browser clients are inventoried.
3. Keep the existing shared cache, LKG, app-scoped Realtime invalidation and authoritative reconciliation sequence.
4. RA-03F consumer audit: `HamperCatalogExperience.tsx` imports `HamperWorkingSessionRecoveryView` and the Working Session adapter; no source/test consumer imports `HamperDraftLibraryView.tsx`. That dead UI file is removed. `hamper-vs02.css` remains because the recovery view imports it. `hamperDraftStore.ts` remains behind `hamperWorkingSession.ts` and is also used by migration/quarantine/recovery fixtures. The `useHamperCatalogDrafts.ts` filename remains an active compatibility filename; its hook uses the Working Session adapter. Legacy repository RPCs and flat workspace compatibility are not retired in this slice.
5. Any later IndexedDB schema migration must be forward-only, idempotent, restart-safe and preserve pending Commit Intent/Receipt and quarantined raw records.

**Conclusion:** RA-03A through the first RA-03E active journey cutover are implemented; the unused Draft Library UI component is retired after consumer proof; CI #4087 passed on implementation HEAD `de6d2f0bf568069421872c18b6b2dbe209ff58f3`; the current documentation follow-up HEAD is awaiting exact-head CI. RA-03F has retired the unreferenced Draft Library UI component only; physical IndexedDB stores, compatibility APIs and legacy RPCs remain pending persisted-data/deployed-client proof. Authenticated DEV transaction, two-device/reconnect, iOS/Android and accessibility acceptance remain open. No Supabase schema/data mutation or Production change is included.
