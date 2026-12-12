create index if not exists tet_hampers_created_by_idx
  on public.tet_hampers (created_by);
create index if not exists tet_hampers_updated_by_idx
  on public.tet_hampers (updated_by);
create index if not exists tet_hamper_mutations_actor_idx
  on private.tet_hamper_mutations (actor_user_id);
create index if not exists tet_hamper_mutations_hamper_idx
  on private.tet_hamper_mutations (hamper_id);

create or replace function private.save_tet_hamper_impl(
  p_hamper_id uuid,
  p_expected_revision bigint,
  p_request_id uuid,
  p_name text,
  p_items jsonb
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_actor_id uuid;
  v_existing_actor uuid;
  v_existing_result jsonb;
  v_hamper public.tet_hampers%rowtype;
  v_result jsonb;
  v_item_count integer;
  v_distinct_count integer;
begin
  v_actor_id := (select auth.uid());
  if v_actor_id is null or not (select private.retailos_can_access_operational_data()) then
    raise exception 'Operational employee session required.'
      using errcode = '42501';
  end if;

  if p_request_id is null then
    raise exception 'A mutation request ID is required.'
      using errcode = '22023';
  end if;

  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(p_request_id::text, 0));

  select actor_user_id, result
    into v_existing_actor, v_existing_result
  from private.tet_hamper_mutations
  where request_id = p_request_id;

  if found then
    if v_existing_actor <> v_actor_id then
      raise exception 'Mutation request ID belongs to another employee.'
        using errcode = '42501';
    end if;
    return v_existing_result;
  end if;

  if p_name is null or char_length(btrim(p_name)) not between 1 and 80 then
    raise exception 'Hamper name must contain 1 to 80 characters.'
      using errcode = '22023';
  end if;

  if p_items is null or pg_catalog.jsonb_typeof(p_items) <> 'array' then
    raise exception 'Hamper items must be a JSON array.'
      using errcode = '22023';
  end if;

  v_item_count := pg_catalog.jsonb_array_length(p_items);
  if v_item_count < 1 or v_item_count > 100 then
    raise exception 'A hamper must contain between 1 and 100 product lines.'
      using errcode = '22023';
  end if;

  if exists (
    select 1
    from pg_catalog.jsonb_array_elements(p_items) as entry(value)
    where pg_catalog.jsonb_typeof(entry.value) <> 'object'
       or nullif(pg_catalog.btrim(entry.value ->> 'goldcode'), '') is null
       or nullif(pg_catalog.btrim(entry.value ->> 'product_name'), '') is null
       or nullif(pg_catalog.btrim(entry.value ->> 'raw_display_price'), '') is null
       or nullif(pg_catalog.btrim(entry.value ->> 'snapshot_release_id'), '') is null
       or coalesce((entry.value ->> 'quantity')::integer, 0) not between 1 and 999
       or coalesce((entry.value ->> 'applied_price')::bigint, 0) <= 0
       or (
         nullif(entry.value ->> 'regular_price', '') is not null
         and (entry.value ->> 'regular_price')::bigint <= (entry.value ->> 'applied_price')::bigint
       )
       or nullif(entry.value ->> 'snapshot_date', '') is null
  ) then
    raise exception 'One or more hamper product lines are invalid.'
      using errcode = '22023';
  end if;

  select pg_catalog.count(*), pg_catalog.count(distinct entry.value ->> 'goldcode')
    into v_item_count, v_distinct_count
  from pg_catalog.jsonb_array_elements(p_items) as entry(value);

  if v_item_count <> v_distinct_count then
    raise exception 'Duplicate GOLDCODE entries must be merged before saving.'
      using errcode = '22023';
  end if;

  if p_hamper_id is null then
    if coalesce(p_expected_revision, 0) <> 0 then
      raise exception 'New hamper revision must start at zero.'
        using errcode = '22023';
    end if;

    insert into public.tet_hampers (name, revision, created_by, updated_by)
    values (btrim(p_name), 1, v_actor_id, v_actor_id)
    returning * into v_hamper;
  else
    select *
      into v_hamper
    from public.tet_hampers
    where id = p_hamper_id
      and status = 'active'
    for update;

    if not found then
      raise exception 'Hamper does not exist or is no longer active.'
        using errcode = 'P0002';
    end if;

    if v_hamper.revision <> p_expected_revision then
      raise exception 'HAMPer_REVISION_CONFLICT'
        using errcode = '40001';
    end if;

    update public.tet_hampers
      set name = btrim(p_name),
          revision = revision + 1,
          updated_by = v_actor_id,
          updated_at = pg_catalog.now()
    where id = p_hamper_id
    returning * into v_hamper;
  end if;

  delete from public.tet_hamper_items
  where hamper_id = v_hamper.id;

  insert into public.tet_hamper_items (
    hamper_id, goldcode, barcode, product_name, image_url, quantity,
    applied_price, regular_price, promotion_label, raw_display_price,
    snapshot_release_id, snapshot_date
  )
  select
    v_hamper.id,
    item.goldcode,
    coalesce(item.barcode, ''),
    item.product_name,
    item.image_url,
    item.quantity,
    item.applied_price,
    item.regular_price,
    item.promotion_label,
    item.raw_display_price,
    item.snapshot_release_id,
    item.snapshot_date
  from pg_catalog.jsonb_to_recordset(p_items) as item(
    goldcode text,
    barcode text,
    product_name text,
    image_url text,
    quantity integer,
    applied_price bigint,
    regular_price bigint,
    promotion_label text,
    raw_display_price text,
    snapshot_release_id text,
    snapshot_date date
  );

  v_result := pg_catalog.jsonb_build_object(
    'id', v_hamper.id,
    'name', v_hamper.name,
    'revision', v_hamper.revision,
    'status', v_hamper.status,
    'updated_at', v_hamper.updated_at
  );

  insert into private.tet_hamper_mutations (request_id, actor_user_id, hamper_id, revision, result)
  values (p_request_id, v_actor_id, v_hamper.id, v_hamper.revision, v_result);

  return v_result;
end;
$function$;

revoke all on function private.save_tet_hamper_impl(uuid, bigint, uuid, text, jsonb) from public, anon, authenticated;
grant execute on function private.save_tet_hamper_impl(uuid, bigint, uuid, text, jsonb) to authenticated;

create or replace function public.save_tet_hamper(
  p_hamper_id uuid,
  p_expected_revision bigint,
  p_request_id uuid,
  p_name text,
  p_items jsonb
)
returns jsonb
language sql
security invoker
set search_path = ''
as $function$
  select private.save_tet_hamper_impl(
    p_hamper_id,
    p_expected_revision,
    p_request_id,
    p_name,
    p_items
  );
$function$;

revoke all on function public.save_tet_hamper(uuid, bigint, uuid, text, jsonb) from public, anon, authenticated;
grant execute on function public.save_tet_hamper(uuid, bigint, uuid, text, jsonb) to authenticated;

comment on function private.save_tet_hamper_impl(uuid, bigint, uuid, text, jsonb) is
  'Private privileged implementation. Public callers must use the invoker wrapper public.save_tet_hamper.';
