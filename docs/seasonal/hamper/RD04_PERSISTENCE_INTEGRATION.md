# HMP-RD-04 — Persistence & Integration

> **Lifecycle authority update (RA-03, 2026-12-17):** This document records the historical physical RD-04 implementation, including the Draft-named stores and APIs. Current domain semantics are governed by [RA-03 — Transient Working State & PCR-01 Architecture Reassessment](./RA03_TRANSIENT_WORKING_STATE_ARCHITECTURE.md). Treat persisted Draft records as compatibility storage for transient Working State, not user-managed business entities. RA-04 has now verified live DEV migration history, schema, RPC security and RLS/grants. The invalidation-only migration source is version-matched to 20261215170119; no ledger repair or reapplication was performed. The initial RA-03 implementation cutover is recorded in [RA03_IMPLEMENTATION_CUTOVER.md](./RA03_IMPLEMENTATION_CUTOVER.md). Keep physical stores and legacy APIs until the later consumer/migration retirement gate.


**Status:** RD-04 implementation merged through PR #364. Exact-head and post-merge CI evidence is recorded in this document; DEV migrations through `20261215170119` were applied and verified. RD-05 UI cutover and RD-06 two-device/physical-device acceptance remain separate phases; Production is untouched.  
**Baseline:** DEV `main` after HMP-RD-03 merge `69ebf12b378c118390e0f0f1d96be2e1c90e01fd` (2026-12-15).  
**Depends on:** [BUSINESS_DOMAIN_CONTRACT.md](./BUSINESS_DOMAIN_CONTRACT.md), [ED_EXPERIENCE_ARCHITECTURE.md](./ED_EXPERIENCE_ARCHITECTURE.md), [PCR01_DATA_ARCHITECTURE.md](./PCR01_DATA_ARCHITECTURE.md).  
**Scope:** Physical IndexedDB multi-draft storage, local schema migration, committed Collection/Gift Set/Product Line relational model, RPC transaction boundary, RLS/grants, idempotency, commit recovery, Realtime invalidation and authoritative reconciliation.  
**Non-scope:** UI/Draft Library implementation (RD-05), pricing-adjustment policy, stock reservation, POS bundle barcode, Production migration/deployment, changing the Data Platform/Seasonal catalog pipeline.

---

## 1. RD-04 decisions and constraints

RD-04 converts the RD-01/02/03 logical contract into persistence boundaries. It does not redefine business behavior.

1. A Working Draft is local to one browser/device origin and one authenticated employee. It is never sent to Supabase during autosave.
2. Every draft has a stable `draft_id`; every Gift Set has a stable `gift_set_id`; every Product Line has a stable `line_id`. GOLDCODE and BARCODE are product attributes/source identity evidence, not primary keys.
3. Local draft revision and committed Collection revision are separate clocks:
   - `local_revision` protects IndexedDB writes from stale tabs.
   - `revision` protects committed Collection writes across devices.
4. The committed relational aggregate is Collection → Gift Set → Product Line. A single RPC call replaces/updates that aggregate atomically.
5. No direct client INSERT/UPDATE/DELETE is granted on committed tables. Clients read through RLS and mutate through authenticated RPC only.
6. A successful commit is the only action that publishes a shared state change. Broadcast carries an invalidation hint, not the aggregate payload.
7. The receiving device reads the authoritative committed Collection (or a full authoritative snapshot after a cursor gap) before updating its Replicated Cache.
8. Existing Catalog LKG, Seasonal Derived Cache, Hamper Feature Cache, Shared Cache consumer lifecycle and app/session processing ownership remain intact.

## 2. Source audit — physical gaps

Verified on the merged baseline:

| Area | Existing physical model | RD-04 requirement |
|---|---|---|
| IndexedDB | Database `retailos-hamper-feature`, version 3; `working-state` keyPath `userId` stores one record per employee. | Versioned `working-drafts` store keyed by `draftId`, owner indexes, active-draft pointer and lossless migration from v3. |
| Local draft shape | One selected Hamper, name, flat product-line array and optional pending save mutation. | One nested Collection aggregate per draft, including multiple Gift Sets and Product Lines. |
| Committed parent | `public.tet_hampers` has name/status/revision/actor metadata. | Retain this physical parent table for compatibility; extend it with Collection type and Customer planning fields. |
| Committed children | `public.tet_hamper_items` is a flat list with `quantity`. | Add Gift Set and Product Line relations. Preserve old rows as the migration source and a temporary legacy read projection. |
| Identity | PR/migration `20261213100000_tet_hamper_allow_duplicate_goldcode_rows.sql` already removed GOLDCODE uniqueness. | Keep duplicate GOLDCODE rows legal. Stable UUID row IDs are the only Product Line identity. |
| Mutation | Existing private implementation + public SECURITY INVOKER wrapper, expected revision and mutation ledger. | Preserve the security boundary; add nested payload validation, payload-bound idempotency and child-graph atomicity. |
| Realtime | Existing Hamper Broadcast can contain a full snapshot. | New Collection event contains identity/revision/action only; receiver must fetch authoritative data. |

The earlier migration that removed GOLDCODE uniqueness is already on `main`. RD-04 must not reintroduce uniqueness on `(collection_id, goldcode)`, `(gift_set_id, goldcode)` or a catalog-row key.

### 2.1 Read-only DEV database verification (2026-12-15)

Inspected the DEV PROTOTYPE project `vaqljqzriyhcdudpfupk` read-only; no SQL was applied. The live migration ledger includes Hamper migrations through `20261213100000_tet_hamper_allow_duplicate_goldcode_rows`, followed by `20261214080000_employee_first_password_session_check`. Current DEV counts are one `tet_hampers` parent, three `tet_hamper_items` rows and three `private.tet_hamper_mutations` rows. Both public Hamper tables have RLS enabled. The current policies allow authenticated operational employees to SELECT active parents and their children; `authenticated` has SELECT grants only, while the mutation ledger remains in `private`. Public mutation/read wrappers are `SECURITY INVOKER`; private save/archive implementations are `SECURITY DEFINER` with an empty `search_path`. RD-04 must preserve this boundary, not broaden direct client DML. Production was not inspected or changed.


## 3. IndexedDB v4 target

### 3.1 Object stores

Keep the existing database name. Increment the IndexedDB database version from 3 to 4.

| Store | Key path | Indexes | Ownership |
|---|---|---|---|
| `catalog` | `key` | Existing | Existing Catalog LKG; unchanged. |
| `working-state` | `userId` | Existing | Legacy v3 compatibility source during migration; do not clear before the new record is verified. |
| `working-drafts` | `draftId` | `ownerUpdatedAt: [ownerId, updatedAt]`; `ownerCreatedAt: [ownerId, createdAt]` | One complete local draft aggregate per record. |
| `active-working-drafts` | `ownerId` | None required | Pointer to the currently open draft for an employee on this device. |
| `working-draft-migrations` | `ownerId` | None required | Migration outcome and recovery diagnostics for legacy records. |
| `shared-cache` | `key` | Existing | Existing committed Replicated Cache; unchanged. |
| `mutation-journal` | `key` | Existing | Existing pending archive/remote mutation recovery; extend only when the new commit intent needs a separate journal record. |

The browser origin already scopes IndexedDB to a device installation. Do not add a cloud device registry or sync draft contents between devices.

During the compatibility window, the existing v3 `saveHamperWorkingState` API mirrors its legacy single-draft write into the `legacy:<userId>` record in the new store in the same IndexedDB transaction. The old clear path removes only that legacy record and its pointer; it does not delete independent Draft IDs. Clearing is blocked for unresolved commit intents unless the existing server-commit path explicitly confirms success. This prevents the old workspace from silently making the migrated v4 copy stale before RD-05 switches the UI.

### 3.2 Draft aggregate

The record is conceptually:

```ts
type HamperWorkingDraft = {
  draftId: string;
  ownerId: string;
  schemaVersion: 1;
  localRevision: number;
  baseCollectionId: string | null;
  baseRemoteRevision: number | null;
  collection: {
    collectionType: 'display' | 'customer';
    name: string;
    customer: null | {
      customerName: string;
      customerPhone: string;
      plannedSetCount: number;
      budgetPerSet: number;
    };
    giftSets: Array<{
      giftSetId: string;
      name: string;
      setQuantity: number;
      lines: Array<{
        lineId: string;
        goldcode: string;
        barcode: string;
        catalogRowId?: string;
        quantityPerSet: number;
        savedItem?: HamperSavedItemSnapshot;
        priceBaseline?: ProductPriceBaseline;
      }>;
    }>;
  };
  commitIntent: null | {
    requestId: string;
    collectionId: string;
    expectedRemoteRevision: number;
    payloadFingerprint: string;
    createdAt: string;
    outcomeUnknown: boolean;
  };
  createdAt: string;
  updatedAt: string;
  lastOpenedAt: string;
};
```

The TypeScript representation may reuse the existing Hamper price/provenance types. It must not duplicate the catalog or make a new product source of truth. `catalogRowId` is a captured source-row reference, not a permanent Product Line key.

### 3.3 Local revision and write contract

- A newly created draft starts at `localRevision = 0`.
- A save must supply the revision it read. The IndexedDB read-write transaction compares it with the current record, increments it once and writes the complete aggregate.
- A stale tab receives an explicit local revision conflict. Do not silently last-write-wins or auto-merge two independent Gift Set edits.
- The transaction must include the read, revision check, write, and read-back verification. Do not await unrelated promises while an IndexedDB transaction is active.
- Implemented local API surface: `listHamperWorkingDrafts`, `getHamperWorkingDraft`, `getActiveHamperWorkingDraft`, `createHamperWorkingDraft`, `saveHamperWorkingDraft`, `activateHamperWorkingDraft`, `deleteHamperWorkingDraft` and `getHamperDraftMigrationStatus`.
- `saveHamperWorkingDraft` may create a commit intent, but while one exists it rejects further edits. `resolveHamperWorkingDraftCommitIntent` clears it only when request ID, Collection ID and committed revision match the persisted intent; call it only after authoritative server reconciliation and local cache commit. Delete rejects unresolved intents.
- `commitHamperWorkingDraft` is the integration coordinator: build the normalized nested payload from the saved Product Line snapshots; persist a stable request ID and local fingerprint; call the idempotent RPC; fetch the authoritative aggregate; commit Replicated Cache; resolve the local intent; then delete the Draft only when the authoritative revision still equals this commit. If another device has already advanced the Collection, the Draft is retained and returned as `superseded`.
- A retry with an unresolved intent must reproduce the same local payload fingerprint and reuses the same request ID. Transport-unknown failures keep the intent. A definitive PostgreSQL/PostgREST error releases it because the transaction did not commit. A new Collection intent uses `collectionId = null` and expected revision 0; successful resolution binds the returned server UUID.
- Switching the active pointer never deletes or overwrites another draft.
- Deleting a draft deletes only its local record and clears the active pointer only if it points to that exact draft.
- Draft list operations are owner-scoped. A draft owned by another authenticated user must not be returned, activated, overwritten or deleted.
- The UI creates a draft lazily only after Add Destination is resolved; browsing and Product Detail inspection remain read-only.

### 3.4 v3 → v4 migration

Migration runs in the IndexedDB `onupgradeneeded` transaction.

1. Create the new stores and indexes.
2. Cursor through every v3 `working-state` record; do not assume there is only one employee in the database.
3. For each valid legacy record, create exactly one draft:
   - `draftId = "legacy:" + userId` (deterministic and repeatable).
   - `ownerId = userId`.
   - `baseCollectionId/baseRemoteRevision` come from the legacy selected Hamper when present.
   - Map the legacy flat state to one Display Collection, one Gift Set with `setQuantity = 1`, and one Product Line per existing draft item.
   - Assign valid UUIDs to migrated Gift Set and Product Line IDs; the old local line key is not a server entity identity. The generated IDs are persisted once in the v4 upgrade transaction.
   - Map old item `quantity` to `quantityPerSet`; do not map it to `setQuantity`.
   - Preserve the original v3 record inside migration metadata until the new record passes read-back validation.
4. If the legacy record has a pending save mutation, preserve its request ID, expected revision and fingerprint as an unresolved commit intent. Mark outcome unknown; do not infer whether the server committed.
5. Write the active-draft pointer to the migrated record only after the new draft record has been written in the same upgrade transaction.
6. For malformed/unsupported legacy records, retain the original `working-state` row and write a `needs-recovery` migration status. Do not delete, normalize destructively or silently skip it.
7. Do not delete `working-state` during v4. Remove the legacy store only in a later version after the new app path is live and migration/read-back telemetry proves no recoverable legacy records remain.

A failed upgrade must abort atomically. The original v3 database remains usable; the app must not show an empty Draft Library as though migration succeeded.

### 3.5 Migration and acceptance cases

- Fresh install creates all stores with no phantom draft.
- Existing v3 employee record migrates to exactly one recoverable draft.
- Multiple legacy employee records each migrate independently.
- Pending legacy save becomes an unresolved commit intent and is reconciled before retry.
- Invalid legacy record remains intact and is surfaced as recovery-required.
- Reopening after upgrade does not duplicate migrated drafts.
- Two drafts belonging to one employee can be edited, saved, switched, resumed and deleted independently.
- A stale tab cannot overwrite a newer `localRevision`.
- Account switch cannot reveal the previous employee's draft list or active pointer.
- Offline save and browser restart restore the same draft aggregate.

## 4. Supabase relational model

### 4.1 Parent Collection

Retain `public.tet_hampers` as the physical parent table during the compatibility period; the application/domain calls it Pick Collection.

Add:

| Column | Type | Rule |
|---|---|---|
| `collection_type` | text | `display` or `customer`; existing rows backfill to `display`. |
| `customer_name` | text nullable | Required for Customer Collection; null for Display Collection. |
| `customer_phone` | text nullable | Required for Customer Collection; preserve a normalized/display-safe entered value. |
| `planned_set_count` | integer nullable | Positive integer for Customer Collection; null for Display Collection. |
| `budget_per_set` | bigint nullable | Non-negative VND amount for Customer Collection; null for Display Collection. |
| `schema_version` | smallint | Existing rows remain version 1 after deterministic backfill; a successful nested commit upgrades the parent to version 2. The version fence prevents stale flat clients overwriting nested data. |

Preserve current `id`, `name`, `status`, `revision`, `created_by`, `updated_by`, `created_at` and `updated_at`. Do not add unconfirmed address/email/delivery/payment fields.

### 4.2 Gift Set

New `public.tet_hamper_gift_sets`:

- `id uuid primary key` — stable Gift Set identity.
- `hamper_id uuid not null references public.tet_hampers(id) on delete cascade`.
- `name text not null`.
- `set_quantity integer not null check (set_quantity > 0)`.
- `sort_order integer not null`.
- `created_at/updated_at timestamptz not null`.

One Gift Set is one distinct composition. Repeated identical sets are represented by `set_quantity`; separate compositions are separate rows.

### 4.3 Product Line

New `public.tet_hamper_product_lines`:

- `id uuid primary key` — stable Product Line identity; never derive it from GOLDCODE/BARCODE.
- `gift_set_id uuid not null references public.tet_hamper_gift_sets(id) on delete cascade`.
- `catalog_row_id text null` — optional captured source-row identity/provenance, not a unique constraint.
- `goldcode text not null`, `barcode text not null default ''`.
- `product_name text not null`, `image_url text null`.
- `quantity_per_set integer not null check (quantity_per_set between 1 and 999)`.
- `applied_price bigint not null check (applied_price > 0)`.
- `regular_price bigint null`, `promotion_label text null`, `raw_display_price text not null`.
- `snapshot_release_id text not null`, `snapshot_date date not null`.
- `created_at/updated_at timestamptz not null`.

No uniqueness constraint is permitted on GOLDCODE, BARCODE or `catalog_row_id`. A repeated catalog row may have distinct line identity; merge behavior remains a business/UI command, not a database deduplication side effect.

### 4.4 Quantity and pricing invariants

- `quantity_per_set` belongs to Product Line.
- `set_quantity` belongs to Gift Set.
- `planned_set_count` belongs to Customer Collection.
- Actual set count = sum(Gift Set `set_quantity`); it is not written back to `planned_set_count`.
- Per-set product subtotal = sum(applied product price × quantity_per_set).
- Gift Set group total = per-set net × set_quantity.
- Collection total = sum(Gift Set group totals).

Do not add a set-level adjustment column or calculation behavior until the owner confirms adjustment types, stacking, rounding and whether adjustment is per-set or group-level. The relational model must not silently choose a discount policy.

## 5. Legacy committed-data migration

Existing `tet_hampers` and `tet_hamper_items` are already used by DEV and must not be dropped or renamed in the first nested-schema migration.

Backfill rules:

1. Existing Hamper parent becomes a Display Collection; no customer data is fabricated.
2. Create one Gift Set per legacy parent, with `set_quantity = 1`.
3. Convert every legacy `tet_hamper_items.id` into the stable Product Line ID. Preserve its GOLDCODE, BARCODE, product and price snapshot values.
4. Map legacy `quantity` to Product Line `quantity_per_set`.
5. Keep the original flat item rows as a read-only compatibility projection during transition.
6. Verify parent/child counts and per-parent price/quantity totals before switching reads.
7. A second execution of the data-conversion logic must not create duplicate Gift Sets or Product Lines; use deterministic legacy Gift Set identity or a recorded legacy mapping.
8. Do not enable nested writes until the migration verification query confirms every active and archived legacy record is represented.

The current `save_tet_hamper` legacy RPC must not be allowed to overwrite a Collection after it has been upgraded to the nested schema. It should return an explicit client-upgrade-required error for nested-version records. Keep old reads available only for the defined compatibility window; do not dual-write two authoritative representations indefinitely.

## 6. RPC and transaction contract

### 6.1 Public API boundary

Expose authenticated, `SECURITY INVOKER` wrappers in `public`; keep privileged implementations in the non-exposed `private` schema.

Proposed RPC surface:

- `commit_tet_hamper_collection(p_collection_id, p_expected_revision, p_request_id, p_payload)` — create/update one complete nested aggregate.
- `get_tet_hamper_collection(p_collection_id)` — authoritative single-Collection read for event reconciliation.
- `get_tet_hamper_collection_sync_snapshot()` — bounded full committed snapshot/bootstrap with server `asOf` cursor.
- `archive_tet_hamper_collection(p_collection_id, p_expected_revision, p_request_id)` — revisioned, idempotent archive. Existing archive behavior is reused only after adapting it to the new parent/version contract.

Exact JSON keys and SQL signatures are finalized with the implementation migration; do not maintain two overlapping public mutation APIs after cutover.

### 6.2 Commit transaction

One RPC call is one Postgres transaction. Its private implementation must:

1. Require `auth.uid()` and `private.retailos_can_access_operational_data()`; reject null/unauthorized sessions.
2. Validate `p_request_id`, expected revision, collection type, customer-field invariants, UUID identities, line/set counts, integer ranges, price provenance and payload shape before mutation.
3. Compute a deterministic payload fingerprint from normalized JSONB in the database. An idempotency key alone is insufficient if a caller accidentally reuses it with a different payload.
4. Serialize the request ID, then inspect the mutation ledger:
   - Same actor + same request ID + same fingerprint → return the original result.
   - Different actor → reject.
   - Same actor + same request ID + different fingerprint → reject as idempotency-key reuse; never replay an unrelated result.
5. Lock the parent Collection row with `FOR UPDATE` for updates; compare `revision` to `p_expected_revision`. New collections require expected revision zero.
6. Insert/update the parent and increment committed revision exactly once.
7. Upsert Gift Sets by stable IDs after verifying each ID belongs to this Collection. Delete only child IDs omitted from the complete submitted aggregate.
8. Upsert Product Lines by stable IDs after verifying each ID belongs to a Gift Set in this Collection. Delete only omitted Product Line IDs.
9. Write one mutation-ledger result containing actor, Collection, new revision, request ID and fingerprint.
10. Return the committed revision/result. Deferred post-commit trigger publishes the invalidation event only if the transaction commits.

A failure at any point rolls back the parent, every Gift Set, every Product Line, the mutation ledger and the deferred event together. Never save parent and child collections through separate client RPC calls.

### 6.3 Idempotency ledger

Use a private table keyed by `request_id` with at least:

- `request_id uuid primary key`
- `actor_user_id uuid not null`
- `collection_id uuid not null`
- `payload_fingerprint text not null`
- `revision bigint not null`
- `result jsonb not null`
- `created_at timestamptz not null`

Retain existing ledger rows for the currently deployed legacy RPC. Do not repurpose the old ledger in a way that makes old request IDs ambiguous across mutation shapes. Define bounded retention only after confirming the maximum offline/retry recovery window; premature deletion can turn a retry into a duplicate commit.

### 6.4 Commit-intent recovery

Before sending the RPC, the client durably writes a commit intent into the draft with stable `request_id`, `collection_id`, `expected_remote_revision` and `payload_fingerprint`.

- If the response is received, verify the returned identity/revision and reconcile the local committed cache.
- If the request times out or the app closes, the outcome is unknown. Retry with the exact same request ID and exact same payload fingerprint, or query the authoritative Collection and mutation result.
- Do not generate a new request ID for an uncertain attempt.
- Do not allow the payload to mutate while an unresolved commit intent is pending. Resolve the intent first; a subsequent edit is a new local revision and new commit intent.
- Clear the local intent only after authoritative confirmation and a verified local cache commit.
- The local implementation exposes `resolveHamperWorkingDraftCommitIntent`; it requires the same request ID/Collection ID and a committed revision exactly one greater than the expected revision. It also advances the local revision and rebases `baseCollectionId/baseRemoteRevision`.

## 7. RLS, grants and function security

Apply the following to every new table in exposed `public` schema:

- Enable RLS.
- Revoke default table privileges from `public`, `anon` and `authenticated`; grant only `SELECT` to `authenticated`.
- Add SELECT policies scoped to authenticated operational employees and an active parent Collection. Child rows are visible only when their parent Collection is visible.
- Do not grant client INSERT/UPDATE/DELETE on Collections, Gift Sets or Product Lines.
- Keep the mutation ledger in non-exposed `private` schema with no client table grants/policies.
- Public RPC wrappers: revoke EXECUTE from `PUBLIC` and `anon`; grant EXECUTE to `authenticated` only.
- Public wrappers are `SECURITY INVOKER`; private mutation implementations may be `SECURITY DEFINER` only when required to perform controlled writes. Such functions must set `search_path = ''`, schema-qualify every object, validate `auth.uid()` and operational access in the function body, and have EXECUTE revoked from `PUBLIC`/client roles unless called through the wrapper.
- Never authorize from user-editable `user_metadata`; use the existing trusted employee authorization function.
- Index RLS filter and join columns: parent status, Gift Set `hamper_id`, Product Line `gift_set_id`, actor and ledger request ID.
- Add SQL contract assertions for schema/backfill/grants/RLS/function security and execute authenticated transactional RPC tests for idempotency, stale revisions, archive and authoritative reads. DEV currently does not have the pgTAP extension installed.

Supabase changed the default exposure behavior for newly created tables: new public tables are no longer automatically exposed through the Data API by default. Explicit grants and RLS remain part of the contract; do not rely on dashboard defaults. See [Supabase Data API security](https://supabase.com/docs/guides/api/securing-your-api) and [RLS guide](https://supabase.com/docs/guides/database/postgres/row-level-security).

## 8. Realtime and authoritative reconciliation

### 8.1 Event contract

New post-commit event topic/event may be `tet-hamper-collections` / `collection.changed`. Payload contains only:

```json
{
  "collectionId": "uuid",
  "revision": 12,
  "action": "created | updated | archived",
  "updatedAt": "timestamp"
}
```

No customer details, Gift Set/Product Line payload or draft content is broadcast. A deferred trigger reads the final committed parent state and emits only after transaction commit. Keep Realtime authorization scoped to authenticated operational employees and the exact private topic.

### 8.2 Receiver algorithm

1. Validate event shape; treat every field as an untrusted hint.
2. Compare the hinted revision with the current Replicated Cache revision. Ignore an event that cannot be newer.
3. Fetch the authoritative Collection via the read RPC. Do not write event payload data into cache.
4. If the authoritative row is active, validate the complete nested aggregate and atomically replace that Collection's detail + summary/index entry only if its revision is not older than the cache.
5. If the authoritative row is archived/not visible, remove or mark the cached active entry only after the authoritative result confirms that state.
6. A failed read/validation/cache transaction preserves the previous Last Known Good entry and records a retryable reconciliation error.
7. Replayed/duplicate events are harmless because reconciliation is revision guarded.
8. If Replay history is missing/expired or the cursor is not trustworthy, use the full authoritative sync snapshot once; do not poll continuously.
9. Reconcile at authenticated App/session scope, not only while the Hamper route is mounted. Preserve the existing app-scoped cache/consumer lifecycle; this is a feature subscriber, not a new global scheduler.

Realtime Replay became generally available on 2026-12-11. Current Supabase documentation lists 72-hour retention and a maximum of 100 replayed messages per request; the subscriber falls back to one authoritative full snapshot when the cursor expires or the replay cap is reached. The committed database remains authoritative. See [Realtime limits](https://supabase.com/docs/guides/realtime/limits) and [Realtime Replay GA](https://supabase.com/changelog/realtime-replay-ga).

## 9. Migration and rollout order

The local and remote migrations are independent but both must be complete before RD-05 switches the UI to the nested model.

1. Review the exact DEV migration ledger and current live schema; Production remains untouched.
2. Create and apply versioned migrations through the Supabase migration-management workflow; keep the exact SQL files in `supabase/migrations/` synchronized with the DEV ledger. Do not substitute ad-hoc SQL execution or apply to Production.
3. Add parent columns and child tables; enable RLS and explicit grants in the same migration.
4. Backfill legacy parents/items deterministically; verify counts, IDs, quantity and amount invariants.
5. Add nested RPC/read/snapshot functions and new post-commit invalidation event. Preserve the old flat read path temporarily; block old flat writes against nested-version records.
6. Add IndexedDB v4 stores and lossless v3 migration; keep the v3 source record until read-back validation succeeds.
7. Add SQL/RLS/idempotency and IndexedDB migration tests. Run local database tests, advisors and exact-head CI.
8. Apply the migration to DEV only after code review and test evidence. Query the schema and representative nested records read-only to verify the result.
9. RD-05 switches repository and app/session subscriber to the new contract; old compatibility paths are removed only after consumer audit and acceptance.
10. Two-device authenticated DEV, offline/restart, unknown-commit recovery and physical-device checks belong to RD-06. Production migration requires a separate approval.

DEV migration versions `20261215163200` through `20261215170119` are applied and mirrored by version-matched SQL files in this branch. Production has not been inspected or changed.

## 10. Open decisions deliberately not hidden by schema

| Decision | RD-04 handling |
|---|---|
| Gift Set adjustment/discount types, stacking and rounding | Not represented/calculated until owner policy is confirmed. |
| Price drift acknowledgement and refresh policy | Persist source price/provenance; preserve employee intent; UI/commit rule remains open. |
| Aggregate stock warning/block behavior across repeated Gift Sets | No stock reservation or new blocking rule. |
| Multi-tab draft policy | Optimistic local revision conflict; no automatic merge. Product/UI conflict resolution belongs to RD-05. |
| Archive/history visibility and retention | Preserve current archive model; define history read/retention before permanent-delete behavior. |
| Product-row continuity across snapshot changes | Stable local `line_id`; source row identity remains provenance, not permanent identity. |
| Idempotency-ledger retention | Keep until offline/retry recovery window is established; no TTL is applied. |
| Realtime Replay retention | Use Supabase's documented 72-hour window and 100-message replay cap; if the cache cursor is older or the cap is reached, perform one authoritative full snapshot. No app-owned event history is added. |

## 11. RD-04 exit criteria

- [x] IndexedDB v4 store/index design, v3 migration, owner-scoped APIs and Playwright migration test implemented; exact-head CI remains the final automated gate.
- [x] Multiple drafts are isolated by stable draft ID and employee owner in the local store contract.
- [x] Local revision-checked writes and per-draft delete/activate/list/read APIs implemented.
- [x] Legacy v3 draft migration preserves pending mutation uncertainty and malformed source records; legacy writes are mirrored transactionally during the compatibility window.
- [x] Nested Collection/Gift Set/Product Line schema and deterministic legacy backfill applied to DEV and synchronized to versioned SQL files.
- [x] No GOLDCODE/BARCODE uniqueness constraint exists in the nested Product Line model.
- [x] Nested commit/archive/read/snapshot RPCs are atomic, revision-checked and SHA-256 payload-bound idempotent; authenticated transactional DEV tests passed and were rolled back.
- [x] RLS, grants and private function boundary verified on DEV; SQL contract assertions passed. (pgTAP is not installed in this DEV project.)
- [x] Nested Broadcast is a post-commit invalidation hint; the app-scoped receiver fetches authoritative state before cache commit.
- [x] App/session-scoped subscriber and cache reconciliation are integrated without replacing existing Shared Cache lifecycle.
- [ ] Exact-head CI passes; DEV schema, SQL contract test, transactional RPC test and Supabase advisors have been checked. Two-device/physical-device acceptance remains RD-06.
- [ ] Final CI/PR closeout and documentation handoff; Production remains untouched.

RD-04 is not complete by documentation alone. RD-05 must not begin until the required persistence/integration gates above are closed or explicitly re-scoped by the owner.


## 12. RA-04 — live DEV forensic reassessment

See [RA-04 — Live DEV Supabase Forensic Audit](./RA04_LIVE_DEV_SUPABASE_FORENSIC_AUDIT.md) for the read-only schema, migration ledger, RPC, RLS/grant, trigger, Realtime and client-source evidence captured on 2026-12-17.

**Important correction:** The live DEV migration ledger ends at `20261215170119_tet_hamper_legacy_broadcast_invalidation_only`. The DEV repository now tracks the same-purpose invalidation-only migration at `20261215170119`, matching the live ledger version and migration name. The previously mis-stamped same-purpose file at `20261215164720` was replaced in the DEV branch. The separate legacy RPC nested projection remains `20261215164314`; the archive tombstone/index cleanup is `20261215164554`. Live function source (`pg_get_functiondef`), trigger binding and function ACL were rechecked against the version-matched migration file. No live ledger repair or SQL reapplication was performed.

RA-04 closed the migration source/version reconciliation against the live DEV ledger and installed trigger function; it also verified public.account_directory_revision is RLS-enabled but inaccessible to anon/authenticated, so no client policy is needed. The historical original migration bytes are not retained by the ledger; the evidence is installed object/source and ACL parity. It did not prove nested commit usage by live data: the nested Collection mutation ledger remains empty and the only parent is archived schema-version 1. See the RA-04 audit for exact counts and limitations. The first Working Session domain/recovery/receipt/Review implementation slice is tracked separately in [RA-03 Implementation Cutover](./RA03_IMPLEMENTATION_CUTOVER.md); exact-head CI and device acceptance remain gates.

## 13. Implementation checkpoint — DEV verification (2026-12-15)

### Applied DEV migrations

| Version | Migration | Purpose |
|---|---|---|
| `20261215163200` | `tet_hamper_nested_collection_persistence` | Parent fields, Gift Set/Product Line tables, RLS/grants, deterministic legacy backfill, nested commit/archive/read/snapshot RPCs and private mutation ledger. |
| `20261215163236` | `tet_hamper_nested_legacy_compatibility_and_invalidation` | Preserve legacy v1 RPC behavior, fence legacy writes after schema v2, emit nested invalidation-only events. |
| `20261215163253` | `tet_hamper_customer_collection_constraint_hardening` | Explicit non-null Customer Collection constraints. |
| `20261215163323` | `tet_hamper_collection_mutation_actor_index` | Cover mutation-ledger actor FK. |
| `20261215163415` | `tet_hamper_collection_read_legacy_projection_compatibility` | Return nested aggregate plus flat read projection for existing cache consumers. |
| `20261215164314` | `tet_hamper_legacy_rpc_nested_projection` | Authorize the private Realtime topic, dual-write legacy v1 mutations into the nested projection and emit nested invalidation events. |
| `20261215164554` | `tet_hamper_archive_tombstone_and_index_cleanup` | Return privacy-safe archived tombstones and remove the unused Product Line GOLDCODE index. |
| `20261215164314` | `tet_hamper_legacy_rpc_nested_projection` | Authorize the private Realtime topic, dual-write legacy v1 RPC mutations into the nested projection, and emit nested invalidation events for both v1 and v2 records. |
| `20261215164554` | `tet_hamper_archive_tombstone_and_index_cleanup` | Return privacy-safe archived tombstones and remove the unused Product Line GOLDCODE index. |
| `20261215170119` | `tet_hamper_legacy_broadcast_invalidation_only` | Replace both nested and legacy Broadcast payloads with invalidation-only events. This exact version is tracked in the DEV repository; no reapplication was performed. |

### DEV data verification

- Backfill result: 1 parent Collection, 1 Gift Set, 3 Product Lines, 3 legacy flat projection rows.
- Zero Collections missing a Gift Set; zero orphan Product Lines; zero legacy rows missing a nested Product Line with the same UUID.
- Existing parent remains `schema_version = 1` until its first nested commit; backfill does not silently claim the new client has migrated. Legacy v1 RPC writes now dual-write one Gift Set and matching Product Lines, allowing the new app/session subscriber to reconcile old-client changes without changing legacy business semantics.
- Child tables have RLS enabled. `authenticated` can SELECT but cannot INSERT/UPDATE; anonymous cannot execute nested commit; authenticated can execute the public RPC wrapper. The new private Realtime topic has an explicit SELECT policy tied to the operational employee session.
- Public RPC wrappers are SECURITY INVOKER; private mutation/read implementations are SECURITY DEFINER with fixed empty search path and operational-session validation.
- No GOLDCODE uniqueness is present on Product Lines. Product Line UUID is the row identity. A DEV transaction confirmed duplicate GOLDCODE rows with distinct BARCODE/Product Line IDs survive both legacy and nested write paths.
- Supabase security advisor reports private-ledger RLS-without-policy INFO findings (the existing private ledger and new private ledger) plus the pre-existing leaked-password-protection WARN. The new actor FK index removed the unindexed-FK finding. The unused Product Line GOLDCODE index was removed; no new public direct-DML grant was introduced.

### Transactional RPC verification

A DEV-only SQL transaction used an existing active operational employee session, then rolled back all test writes. Verified:
1. Create Customer Collection with planned count 5, per-set budget, one Gift Set with `set_quantity = 2`, and one Product Line with `quantity_per_set = 3`.
2. Repeating the same request ID and payload returns the original result.
3. Reusing the request ID with a changed payload is rejected.
4. Full sync snapshot includes the committed active Collection.
5. Update increments the remote revision once; stale expected revision is rejected.
6. Archive increments revision, replay is idempotent, authoritative detail returns archived state, and active sync snapshot excludes it.
7. Nested Gift Set/Product Line values and the flat compatibility projection remain consistent.

The plain SQL contract test at `supabase/tests/hamper_nested_collection_contract.sql` also passed on DEV. Both tests were read-only after rollback; no test Collection remains.

### Remaining boundary

- PR #364 source integration is implemented; exact-head CI #3824 / run `49601832379` passed on `99095c50733ae58764be9317cc02eee424b84562` (46 browser tests passed). The PR is ready for review, not merged.
- The old Hamper workspace remains the current UI consumer. RD-05 must switch the feature to the new nested repository contract and remove the temporary legacy mirror only after all consumers are migrated.
- App-scoped Realtime subscriber is in place for nested invalidation; two-device browser and physical-device behavior remain RD-06 acceptance.
- Production schema/data have not been inspected or changed.
