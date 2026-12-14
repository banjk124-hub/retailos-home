# Saved Hamper Persistence & Synchronization

## Scope

Only finalized/shared Hampers use this contract. Product catalog, Hamper Feature Cache and employee Working State remain local. Temporary Working Basket is local-only and must not use this persistence/Realtime path.

## Live DEV database evidence (read-only, 2026-12-14)

Supabase DEV project `vaqljqzriyhcdudpfupk` has applied Hamper migrations through `20261213100000_tet_hamper_allow_duplicate_goldcode_rows`. Relevant migrations include shared workflow, mutation boundary, revision guard, Broadcast summary, read API, mutation ledger/RLS, full snapshot sync, legacy read RPC removal, archive mutation/security boundary and duplicate-GOLDCODE allowance. AUTH migration `20261214080000` is separate.

- `public.tet_hampers`: ID, name, active/archived status, revision, actor IDs and timestamps.
- `public.tet_hamper_items`: item UUID, hamper ID, GOLDCODE, BARCODE, product name/image, quantity, applied/regular price, promotion label, raw displayed-price source and snapshot release/date.
- `private.tet_hamper_mutations`: idempotency ledger.
- Migration `20261213100000` removes uniqueness on `(hamper_id, goldcode)`; multiple independent item rows may share GOLDCODE.

Both public Hamper tables have RLS enabled. Live DEV grants show `authenticated` SELECT is allowed, but direct authenticated INSERT/UPDATE/DELETE are denied; anonymous SELECT is denied. Active operational employee SELECT policies call `private.retailos_can_access_operational_data()`; archived rows are excluded. Anonymous public RPC EXECUTE is false. Public save/archive/snapshot RPCs are SECURITY INVOKER wrappers; private mutation implementations are SECURITY DEFINER with fixed empty search path and invoked through the public boundary.

This is identity/session and data-security enforcement, not a module-level business permission matrix.

## Mutation contract

`save_tet_hamper(...)` is explicit create/update; `archive_tet_hamper(...)` is explicit soft archive. Both use expected revision and request ID; mutation ledger makes retries idempotent and rejects request IDs belonging to another actor. Parent and child item changes commit atomically. Revision conflict rejects stale writes; no silent overwrite or automatic three-way merge. Saved Hamper is not inventory reservation, stock decrement, sales order or checkout. No Cloud write occurs for typing, search, draft edits, quantity changes or Working State autosave.

## Read and recovery

Browser reads local App-scoped cache first. `get_tet_hamper_sync_snapshot()` is a full-snapshot recovery path for initial bootstrap or reconciliation after event gap/invalid payload/Replay boundary, not routine per-screen/detail read. Repository boundary: `hamperRepository.ts`.

## Broadcast and Replay

One private topic `tet-hampers`, event `hamper.changed`. Client subscribes with Replay cursor and requests up to 100 messages. Active saved-Hamper events can carry the full committed snapshot so receiver updates local detail/index without follow-up detail read. Archive events carry committed archived state/revision. Oversized/incomplete payloads set `requiresSnapshot`, causing one full-snapshot reconciliation. Revision guards reject stale/duplicate messages; dirty drafts remain local and become conflicts. No product-catalog, draft or typing Broadcast; no polling.

PR #339 records a 72-hour Replay retention assumption. Reconfirm provider-side retention before treating it as permanent.

## Runtime acceptance

Automated coverage is not authenticated two-device acceptance. Verify create/update/archive, Broadcast, Replay after reconnect, offline/reconnect, stale events, revision conflicts, local cache writes and subsequent cache-only reads on two real authenticated DEV sessions. Production was not changed.
