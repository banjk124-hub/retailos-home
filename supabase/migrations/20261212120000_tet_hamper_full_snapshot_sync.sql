-- App-scoped Hamper cache bootstrap and full committed-state Broadcast payload.
-- This migration is DEV-only until separately approved for Production.

alter table public.tet_hamper_items
  add constraint tet_hamper_items_broadcast_barcode_length
  check (char_length(barcode) <= 40) not valid;

alter table public.tet_hamper_items
  add constraint tet_hamper_items_broadcast_promotion_label_length
  check (promotion_label is null or char_length(promotion_label) <= 120) not valid;

create or replace function public.get_tet_hamper_sync_snapshot()
returns jsonb
language sql
stable
security invoker
set search_path = ''
as $function$
  select pg_catalog.jsonb_build_object(
    'asOf', pg_catalog.statement_timestamp(),
    'hampers',
    coalesce(
      pg_catalog.jsonb_agg(
        pg_catalog.jsonb_build_object(
          'id', hamper.id,
          'name', hamper.name,
          'revision', hamper.revision,
          'status', hamper.status,
          'created_at', hamper.created_at,
          'updated_at', hamper.updated_at,
          'items', coalesce(item_data.items, '[]'::jsonb)
        )
        order by hamper.updated_at desc, hamper.id
      ),
      '[]'::jsonb
    )
  )
  from public.tet_hampers as hamper
  left join lateral (
    select pg_catalog.jsonb_agg(
      pg_catalog.jsonb_build_object(
        'id', item.id,
        'hamper_id', item.hamper_id,
        'goldcode', item.goldcode,
        'barcode', item.barcode,
        'product_name', item.product_name,
        'image_url', item.image_url,
        'quantity', item.quantity,
        'applied_price', item.applied_price,
        'regular_price', item.regular_price,
        'promotion_label', item.promotion_label,
        'raw_display_price', item.raw_display_price,
        'snapshot_release_id', item.snapshot_release_id,
        'snapshot_date', item.snapshot_date
      )
      order by item.created_at, item.id
    ) as items
    from public.tet_hamper_items as item
    where item.hamper_id = hamper.id
  ) as item_data on true
  where hamper.status = 'active';
$function$;

revoke all on function public.get_tet_hamper_sync_snapshot() from public, anon;
grant execute on function public.get_tet_hamper_sync_snapshot() to authenticated;

create or replace function private.broadcast_tet_hamper_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_hamper jsonb;
  v_action text;
  v_item_count integer;
begin
  v_action := case
    when tg_op = 'INSERT' then 'created'
    when new.status = 'archived' then 'archived'
    else 'updated'
  end;

  select pg_catalog.jsonb_build_object(
    'id', hamper.id,
    'name', hamper.name,
    'revision', hamper.revision,
    'status', hamper.status,
    'created_at', hamper.created_at,
    'updated_at', hamper.updated_at,
    'items',
      case
        when hamper.status = 'active' then coalesce(item_data.items, '[]'::jsonb)
        else '[]'::jsonb
      end
  )
  into v_hamper
  from public.tet_hampers as hamper
  left join lateral (
    select pg_catalog.jsonb_agg(
      pg_catalog.jsonb_build_object(
        'id', item.id,
        'hamper_id', item.hamper_id,
        'goldcode', item.goldcode,
        'barcode', item.barcode,
        'product_name', item.product_name,
        'image_url', null,
        'quantity', item.quantity,
        'applied_price', item.applied_price,
        'regular_price', item.regular_price,
        'promotion_label', item.promotion_label,
        'raw_display_price', item.raw_display_price,
        'snapshot_release_id', item.snapshot_release_id,
        'snapshot_date', item.snapshot_date
      )
      order by item.created_at, item.id
    ) as items
    from public.tet_hamper_items as item
    where item.hamper_id = hamper.id
  ) as item_data on true
  where hamper.id = new.id;

  v_item_count := coalesce(pg_catalog.jsonb_array_length(v_hamper -> 'items'), 0);

  perform realtime.send(
    pg_catalog.jsonb_build_object(
      'hamperId', new.id,
      'revision', new.revision,
      'action', v_action,
      'name', new.name,
      'status', new.status,
      'itemCount', v_item_count,
      'createdAt', new.created_at,
      'updatedAt', new.updated_at,
      'hamper', v_hamper
    ),
    'hamper.changed',
    'tet-hampers',
    true
  );

  return null;
end;
$function$;

revoke all on function private.broadcast_tet_hamper_change() from public, anon, authenticated;

comment on function public.get_tet_hamper_sync_snapshot() is
  'One-time or recovery bootstrap for a device with no valid App-scoped Hamper cache. Returns complete committed Hamper snapshots and a server-side cursor; not a routine screen read.';
comment on function private.broadcast_tet_hamper_change() is
  'Broadcasts the complete committed Hamper snapshot after the transaction commits so receiving devices can update local cache without detail read RPCs.';
