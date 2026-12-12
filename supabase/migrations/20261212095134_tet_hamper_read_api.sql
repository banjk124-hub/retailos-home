create or replace function public.list_tet_hampers()
returns table (
  id uuid,
  name text,
  revision bigint,
  status text,
  created_at timestamptz,
  updated_at timestamptz,
  item_count bigint
)
language sql
stable
security invoker
set search_path = ''
as $function$
  select
    h.id,
    h.name,
    h.revision,
    h.status,
    h.created_at,
    h.updated_at,
    pg_catalog.count(i.id)::bigint as item_count
  from public.tet_hampers h
  left join public.tet_hamper_items i on i.hamper_id = h.id
  where h.status = 'active'
  group by h.id, h.name, h.revision, h.status, h.created_at, h.updated_at
  order by h.updated_at desc;
$function$;

create or replace function public.get_tet_hamper_detail(p_hamper_id uuid)
returns jsonb
language sql
stable
security invoker
set search_path = ''
as $function$
  select pg_catalog.jsonb_build_object(
    'id', h.id,
    'name', h.name,
    'revision', h.revision,
    'status', h.status,
    'created_at', h.created_at,
    'updated_at', h.updated_at,
    'items', coalesce(
      pg_catalog.jsonb_agg(
        pg_catalog.jsonb_build_object(
          'id', i.id,
          'hamper_id', i.hamper_id,
          'goldcode', i.goldcode,
          'barcode', i.barcode,
          'product_name', i.product_name,
          'image_url', i.image_url,
          'quantity', i.quantity,
          'applied_price', i.applied_price,
          'regular_price', i.regular_price,
          'promotion_label', i.promotion_label,
          'raw_display_price', i.raw_display_price,
          'snapshot_release_id', i.snapshot_release_id,
          'snapshot_date', i.snapshot_date
        ) order by i.id
      ) filter (where i.id is not null),
      '[]'::jsonb
    )
  )
  from public.tet_hampers h
  left join public.tet_hamper_items i on i.hamper_id = h.id
  where h.id = p_hamper_id
    and h.status = 'active'
  group by h.id;
$function$;

revoke all on function public.list_tet_hampers() from public, anon;
revoke all on function public.get_tet_hamper_detail(uuid) from public, anon;
grant execute on function public.list_tet_hampers() to authenticated;
grant execute on function public.get_tet_hamper_detail(uuid) to authenticated;
