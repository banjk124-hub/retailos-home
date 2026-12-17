-- DEV-only one-time cleanup. The applied ledger entry is 20261217052549.
-- This guard intentionally fails closed outside the original DEV database endpoint.
do $dev_guard$
begin
  if inet_server_addr() is distinct from '2406:da14:1d62:b402:8818:5096:f8b0:4de4'::inet then
    raise exception 'DEV-only reset migration; refusing to run outside the approved DEV database endpoint.';
  end if;
end
$dev_guard$;

delete from realtime.messages where topic in ('tet-hampers', 'tet-hamper-collections');
drop function if exists public.archive_tet_hamper(uuid, bigint, uuid) cascade;
drop function if exists public.archive_tet_hamper_collection(uuid, bigint, uuid) cascade;
drop function if exists public.commit_tet_hamper_collection(uuid, bigint, uuid, jsonb) cascade;
drop function if exists public.get_tet_hamper_collection(uuid) cascade;
drop function if exists public.get_tet_hamper_collection_sync_snapshot() cascade;
drop function if exists public.get_tet_hamper_sync_snapshot() cascade;
drop function if exists public.save_tet_hamper(uuid, bigint, uuid, text, jsonb) cascade;
drop function if exists private.archive_tet_hamper_collection_impl(uuid, bigint, uuid) cascade;
drop function if exists private.archive_tet_hamper_impl(uuid, bigint, uuid) cascade;
drop function if exists private.broadcast_tet_hamper_change() cascade;
drop function if exists private.commit_tet_hamper_collection_impl(uuid, bigint, uuid, jsonb) cascade;
drop function if exists private.save_tet_hamper_impl(uuid, bigint, uuid, text, jsonb) cascade;
drop function if exists private.tet_hamper_collection_json(uuid) cascade;
drop table if exists public.tet_hamper_product_lines cascade;
drop table if exists public.tet_hamper_gift_sets cascade;
drop table if exists public.tet_hamper_items cascade;
drop table if exists private.tet_hamper_collection_mutations cascade;
drop table if exists private.tet_hamper_mutations cascade;
drop table if exists public.tet_hampers cascade;
