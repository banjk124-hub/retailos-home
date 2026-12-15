alter table public.tet_hampers
  add column collection_type text not null default 'display',
  add column customer_name text,
  add column customer_phone text,
  add column planned_set_count integer,
  add column budget_per_set bigint,
  add column schema_version smallint not null default 1,
  add constraint tet_hampers_collection_type_check check (collection_type in ('display', 'customer')),
  add constraint tet_hampers_schema_version_check check (schema_version in (1, 2)),
  add constraint tet_hampers_customer_fields_check check (
    (collection_type = 'display' and customer_name is null and customer_phone is null and planned_set_count is null and budget_per_set is null)
    or (collection_type = 'customer' and char_length(btrim(customer_name)) between 1 and 120
      and char_length(btrim(customer_phone)) between 1 and 40 and planned_set_count > 0 and budget_per_set >= 0)
  );

create table public.tet_hamper_gift_sets (
  id uuid primary key default gen_random_uuid(),
  hamper_id uuid not null references public.tet_hampers(id) on delete cascade,
  name text not null check (char_length(btrim(name)) between 1 and 80),
  set_quantity integer not null check (set_quantity > 0),
  sort_order integer not null default 0 check (sort_order >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index tet_hamper_gift_sets_hamper_sort_idx on public.tet_hamper_gift_sets (hamper_id, sort_order, id);

create table public.tet_hamper_product_lines (
  id uuid primary key default gen_random_uuid(),
  gift_set_id uuid not null references public.tet_hamper_gift_sets(id) on delete cascade,
  catalog_row_id text,
  catalog_identity_mode text check (catalog_identity_mode is null or catalog_identity_mode in ('goldcode','goldcode-barcode','legacy-barcode')),
  goldcode text not null check (char_length(btrim(goldcode)) between 1 and 40),
  barcode text not null default '',
  product_name text not null check (char_length(btrim(product_name)) between 1 and 240),
  image_url text check (image_url is null or image_url ~ '^https?://'),
  quantity_per_set integer not null check (quantity_per_set between 1 and 999),
  applied_price bigint not null check (applied_price > 0),
  regular_price bigint,
  promotion_label text,
  raw_display_price text not null check (char_length(raw_display_price) between 1 and 500),
  snapshot_release_id text not null check (char_length(btrim(snapshot_release_id)) between 1 and 160),
  snapshot_date date not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint tet_hamper_product_lines_regular_price_check check (regular_price is null or regular_price > applied_price)
);
create index tet_hamper_product_lines_gift_set_idx on public.tet_hamper_product_lines (gift_set_id, created_at, id);
create index tet_hamper_product_lines_goldcode_idx on public.tet_hamper_product_lines (goldcode);

alter table public.tet_hamper_gift_sets enable row level security;
alter table public.tet_hamper_product_lines enable row level security;
revoke all on table public.tet_hamper_gift_sets, public.tet_hamper_product_lines from public, anon, authenticated;
grant select on table public.tet_hamper_gift_sets, public.tet_hamper_product_lines to authenticated;

create policy tet_hamper_gift_sets_read_operational_employees on public.tet_hamper_gift_sets
for select to authenticated using (
  (select private.retailos_can_access_operational_data())
  and exists (select 1 from public.tet_hampers h where h.id = hamper_id and h.status = 'active')
);
create policy tet_hamper_product_lines_read_operational_employees on public.tet_hamper_product_lines
for select to authenticated using (
  (select private.retailos_can_access_operational_data())
  and exists (
    select 1 from public.tet_hamper_gift_sets gs
    join public.tet_hampers h on h.id = gs.hamper_id
    where gs.id = gift_set_id and h.status = 'active'
  )
);

create table private.tet_hamper_collection_mutations (
  request_id uuid primary key,
  actor_user_id uuid not null references auth.users(id),
  collection_id uuid not null references public.tet_hampers(id) on delete cascade,
  payload_fingerprint text not null check (payload_fingerprint ~ '^[0-9a-f]{64}$'),
  revision bigint not null check (revision > 0),
  result jsonb not null check (jsonb_typeof(result) = 'object'),
  created_at timestamptz not null default now()
);
create index tet_hamper_collection_mutations_collection_idx on private.tet_hamper_collection_mutations (collection_id, revision);
alter table private.tet_hamper_collection_mutations enable row level security;
revoke all on table private.tet_hamper_collection_mutations from public, anon, authenticated;
grant all on table private.tet_hamper_collection_mutations to service_role;

insert into public.tet_hamper_gift_sets (id,hamper_id,name,set_quantity,sort_order,created_at,updated_at)
select md5('retailos-hamper-legacy-gift-set:' || h.id::text)::uuid,h.id,'Gift Set 1',1,0,h.created_at,h.updated_at
from public.tet_hampers h
on conflict (id) do update set hamper_id=excluded.hamper_id,name=excluded.name,set_quantity=1,sort_order=0,updated_at=excluded.updated_at;

insert into public.tet_hamper_product_lines
(id,gift_set_id,goldcode,barcode,product_name,image_url,quantity_per_set,applied_price,regular_price,promotion_label,raw_display_price,snapshot_release_id,snapshot_date,created_at,updated_at)
select i.id,md5('retailos-hamper-legacy-gift-set:' || i.hamper_id::text)::uuid,i.goldcode,i.barcode,i.product_name,i.image_url,
i.quantity,i.applied_price,i.regular_price,i.promotion_label,i.raw_display_price,i.snapshot_release_id,i.snapshot_date,i.created_at,i.created_at
from public.tet_hamper_items i
on conflict (id) do update set gift_set_id=excluded.gift_set_id,goldcode=excluded.goldcode,barcode=excluded.barcode,
product_name=excluded.product_name,image_url=excluded.image_url,quantity_per_set=excluded.quantity_per_set,
applied_price=excluded.applied_price,regular_price=excluded.regular_price,promotion_label=excluded.promotion_label,
raw_display_price=excluded.raw_display_price,snapshot_release_id=excluded.snapshot_release_id,
snapshot_date=excluded.snapshot_date,updated_at=excluded.updated_at;

do $$
declare v_legacy bigint; v_nested bigint;
begin
  select count(*) into v_legacy from public.tet_hamper_items;
  select count(*) into v_nested from public.tet_hamper_product_lines pl join public.tet_hamper_gift_sets gs on gs.id=pl.gift_set_id;
  if v_legacy <> v_nested then raise exception 'Hamper nested backfill mismatch: legacy %, nested %',v_legacy,v_nested; end if;
end;
$$;

create or replace function private.tet_hamper_collection_json(p_collection_id uuid)
returns jsonb language plpgsql stable security definer set search_path=''
as $function$
declare v_actor_id uuid; v_collection public.tet_hampers%rowtype; v_result jsonb;
begin
  v_actor_id := (select auth.uid());
  if v_actor_id is null or not (select private.retailos_can_access_operational_data()) then
    raise exception 'Operational employee session required.' using errcode='42501';
  end if;
  select * into v_collection from public.tet_hampers h where h.id=p_collection_id;
  if not found then return null; end if;
  select pg_catalog.jsonb_build_object(
    'id',v_collection.id,'name',v_collection.name,'collectionType',v_collection.collection_type,
    'customer',case when v_collection.collection_type='customer' then pg_catalog.jsonb_build_object(
      'customerName',v_collection.customer_name,'customerPhone',v_collection.customer_phone,
      'plannedSetCount',v_collection.planned_set_count,'budgetPerSet',v_collection.budget_per_set) else null end,
    'status',v_collection.status,'revision',v_collection.revision,'schemaVersion',v_collection.schema_version,
    'createdBy',v_collection.created_by,'updatedBy',v_collection.updated_by,
    'createdAt',v_collection.created_at,'updatedAt',v_collection.updated_at,
    'giftSets',coalesce((select pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object(
      'giftSetId',gs.id,'name',gs.name,'setQuantity',gs.set_quantity,'sortOrder',gs.sort_order,
      'createdAt',gs.created_at,'updatedAt',gs.updated_at,
      'lines',coalesce((select pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object(
        'lineId',pl.id,'catalogRowId',pl.catalog_row_id,'catalogIdentityMode',pl.catalog_identity_mode,
        'goldcode',pl.goldcode,'barcode',pl.barcode,'productName',pl.product_name,'imageUrl',pl.image_url,
        'quantityPerSet',pl.quantity_per_set,'appliedPrice',pl.applied_price,'regularPrice',pl.regular_price,
        'promotionLabel',pl.promotion_label,'rawDisplayPrice',pl.raw_display_price,
        'snapshotReleaseId',pl.snapshot_release_id,'snapshotDate',pl.snapshot_date,
        'createdAt',pl.created_at,'updatedAt',pl.updated_at) order by pl.created_at,pl.id)
        from public.tet_hamper_product_lines pl where pl.gift_set_id=gs.id),'[]'::jsonb))
      order by gs.sort_order,gs.created_at,gs.id) from public.tet_hamper_gift_sets gs where gs.hamper_id=v_collection.id),'[]'::jsonb)
  ) into v_result;
  return v_result;
end;
$function$;
revoke all on function private.tet_hamper_collection_json(uuid) from public,anon,authenticated;
grant execute on function private.tet_hamper_collection_json(uuid) to authenticated;

create or replace function public.get_tet_hamper_collection(p_collection_id uuid)
returns jsonb language sql stable security invoker set search_path=''
as $function$ select private.tet_hamper_collection_json(p_collection_id); $function$;
revoke all on function public.get_tet_hamper_collection(uuid) from public,anon,authenticated;
grant execute on function public.get_tet_hamper_collection(uuid) to authenticated;

create or replace function public.get_tet_hamper_collection_sync_snapshot()
returns jsonb language plpgsql stable security invoker set search_path=''
as $function$
declare v_actor_id uuid; v_result jsonb;
begin
  v_actor_id := (select auth.uid());
  if v_actor_id is null or not (select private.retailos_can_access_operational_data()) then
    raise exception 'Operational employee session required.' using errcode='42501';
  end if;
  select pg_catalog.jsonb_build_object('asOf',pg_catalog.statement_timestamp(),
    'collections',coalesce(pg_catalog.jsonb_agg(private.tet_hamper_collection_json(h.id) order by h.updated_at desc,h.id),'[]'::jsonb))
  into v_result from public.tet_hampers h where h.status='active';
  return v_result;
end;
$function$;
revoke all on function public.get_tet_hamper_collection_sync_snapshot() from public,anon,authenticated;
grant execute on function public.get_tet_hamper_collection_sync_snapshot() to authenticated;

create or replace function private.commit_tet_hamper_collection_impl(
 p_collection_id uuid,p_expected_revision bigint,p_request_id uuid,p_payload jsonb
)
returns jsonb language plpgsql security definer set search_path=''
as $function$
declare
 v_actor_id uuid; v_fingerprint text; v_existing_actor uuid; v_existing_fingerprint text; v_existing_result jsonb;
 v_collection public.tet_hampers%rowtype; v_collection_type text; v_name text; v_customer jsonb; v_gift_sets jsonb;
 v_set jsonb; v_line jsonb; v_set_id uuid; v_line_id uuid; v_set_count integer; v_line_count integer:=0;
 v_distinct_set_count integer; v_distinct_line_count integer; v_sort_order integer;
begin
 v_actor_id := (select auth.uid());
 if v_actor_id is null or not (select private.retailos_can_access_operational_data()) then
  raise exception 'Operational employee session required.' using errcode='42501';
 end if;
 if p_request_id is null or p_expected_revision is null or p_expected_revision<0 or p_payload is null or pg_catalog.jsonb_typeof(p_payload)<>'object' then
  raise exception 'Collection commit envelope is invalid.' using errcode='22023';
 end if;
 if pg_catalog.octet_length(p_payload::text)>1048576 then raise exception 'Collection payload exceeds 1 MiB.' using errcode='22023'; end if;
 v_fingerprint:=pg_catalog.encode(extensions.digest(pg_catalog.convert_to(pg_catalog.jsonb_build_object(
  'collectionId',p_collection_id,'expectedRevision',p_expected_revision,'payload',p_payload)::text,'UTF8'),'sha256'),'hex');
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('hamper-collection:'||p_request_id::text,0));
 select actor_user_id,payload_fingerprint,result into v_existing_actor,v_existing_fingerprint,v_existing_result
 from private.tet_hamper_collection_mutations where request_id=p_request_id;
 if found then
  if v_existing_actor<>v_actor_id then raise exception 'Mutation request ID belongs to another employee.' using errcode='42501'; end if;
  if v_existing_fingerprint<>v_fingerprint then raise exception 'HAMPer_IDEMPOTENCY_KEY_REUSED_WITH_DIFFERENT_PAYLOAD' using errcode='22023'; end if;
  return v_existing_result;
 end if;

 v_collection_type:=p_payload->>'collectionType'; v_name:=p_payload->>'name';
 v_customer:=p_payload->'customer'; v_gift_sets:=p_payload->'giftSets';
 if v_collection_type not in ('display','customer') or v_name is null or char_length(btrim(v_name)) not between 1 and 80
   or v_gift_sets is null or pg_catalog.jsonb_typeof(v_gift_sets)<>'array' or pg_catalog.jsonb_array_length(v_gift_sets)<1 then
  raise exception 'Collection fields or Gift Sets are invalid.' using errcode='22023';
 end if;
 if v_collection_type='display' then
  if v_customer is not null and v_customer<>'null'::jsonb then raise exception 'Display Collection cannot contain customer fields.' using errcode='22023'; end if;
 else
  if v_customer is null or pg_catalog.jsonb_typeof(v_customer)<>'object'
   or char_length(btrim(v_customer->>'customerName')) not between 1 and 120
   or char_length(btrim(v_customer->>'customerPhone')) not between 1 and 40
   or coalesce((v_customer->>'plannedSetCount')::integer,0)<1
   or coalesce((v_customer->>'budgetPerSet')::bigint,-1)<0 then
   raise exception 'Customer Collection fields are invalid.' using errcode='22023';
  end if;
 end if;

 select count(*),count(distinct value->>'giftSetId') into v_set_count,v_distinct_set_count
 from pg_catalog.jsonb_array_elements(v_gift_sets) as x(value);
 if v_set_count<>v_distinct_set_count then raise exception 'Duplicate Gift Set IDs in Collection payload.' using errcode='22023'; end if;
 select count(*),count(distinct line.value->>'lineId') into v_line_count,v_distinct_line_count
 from pg_catalog.jsonb_array_elements(v_gift_sets) as s(value)
 cross join lateral pg_catalog.jsonb_array_elements(case when pg_catalog.jsonb_typeof(s.value->'lines')='array' then s.value->'lines' else '[]'::jsonb end) as line(value);
 if v_line_count<1 or v_line_count<>v_distinct_line_count then
  raise exception 'Collection must contain unique Product Line IDs and at least one Product Line.' using errcode='22023';
 end if;

 if exists(select 1 from pg_catalog.jsonb_array_elements(v_gift_sets) s(value)
  where pg_catalog.jsonb_typeof(s.value)<>'object'
   or coalesce(s.value->>'giftSetId','') !~* '^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$'
   or char_length(btrim(s.value->>'name')) not between 1 and 80
   or coalesce((s.value->>'setQuantity')::integer,0)<1
   or pg_catalog.jsonb_typeof(s.value->'lines')<>'array'
   or pg_catalog.jsonb_array_length(s.value->'lines')<1) then
  raise exception 'Gift Set payload is invalid.' using errcode='22023';
 end if;
 if exists(select 1 from pg_catalog.jsonb_array_elements(v_gift_sets) s(value)
  cross join lateral pg_catalog.jsonb_array_elements(s.value->'lines') l(value)
  where pg_catalog.jsonb_typeof(l.value)<>'object'
   or coalesce(l.value->>'lineId','') !~* '^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$'
   or char_length(btrim(l.value->>'goldcode')) not between 1 and 40
   or char_length(coalesce(l.value->>'barcode',''))>80
   or char_length(btrim(l.value->>'productName')) not between 1 and 240
   or coalesce((l.value->>'quantityPerSet')::integer,0) not between 1 and 999
   or coalesce((l.value->>'appliedPrice')::bigint,0)<=0
   or (nullif(l.value->>'regularPrice','') is not null and (l.value->>'regularPrice')::bigint<=(l.value->>'appliedPrice')::bigint)
   or char_length(btrim(l.value->>'rawDisplayPrice')) not between 1 and 500
   or char_length(btrim(l.value->>'snapshotReleaseId')) not between 1 and 160
   or nullif(l.value->>'snapshotDate','') is null
   or (nullif(l.value->>'imageUrl','') is not null and (l.value->>'imageUrl') !~ '^https?://')
   or (nullif(l.value->>'catalogIdentityMode','') is not null and l.value->>'catalogIdentityMode' not in ('goldcode','goldcode-barcode','legacy-barcode'))) then
  raise exception 'Product Line payload is invalid.' using errcode='22023';
 end if;

 if p_collection_id is null then
  if p_expected_revision<>0 then raise exception 'New Collection expected revision must be zero.' using errcode='22023'; end if;
  insert into public.tet_hampers(name,status,revision,created_by,updated_by,collection_type,customer_name,customer_phone,planned_set_count,budget_per_set,schema_version)
  values(btrim(v_name),'active',1,v_actor_id,v_actor_id,v_collection_type,
   case when v_collection_type='customer' then btrim(v_customer->>'customerName') end,
   case when v_collection_type='customer' then btrim(v_customer->>'customerPhone') end,
   case when v_collection_type='customer' then (v_customer->>'plannedSetCount')::integer end,
   case when v_collection_type='customer' then (v_customer->>'budgetPerSet')::bigint end,2)
  returning * into v_collection;
 else
  select * into v_collection from public.tet_hampers h where h.id=p_collection_id and h.status='active' for update;
  if not found then raise exception 'Collection does not exist or is no longer active.' using errcode='P0002'; end if;
  if v_collection.revision<>p_expected_revision then raise exception 'HAMPer_REVISION_CONFLICT' using errcode='40001'; end if;
  update public.tet_hampers set name=btrim(v_name),collection_type=v_collection_type,
   customer_name=case when v_collection_type='customer' then btrim(v_customer->>'customerName') end,
   customer_phone=case when v_collection_type='customer' then btrim(v_customer->>'customerPhone') end,
   planned_set_count=case when v_collection_type='customer' then (v_customer->>'plannedSetCount')::integer end,
   budget_per_set=case when v_collection_type='customer' then (v_customer->>'budgetPerSet')::bigint end,
   schema_version=2,revision=revision+1,updated_by=v_actor_id,updated_at=pg_catalog.now()
  where id=p_collection_id returning * into v_collection;
 end if;

 if exists(select 1 from pg_catalog.jsonb_array_elements(v_gift_sets) s(value)
  join public.tet_hamper_gift_sets existing on existing.id=(s.value->>'giftSetId')::uuid
  where existing.hamper_id<>v_collection.id) then
  raise exception 'Gift Set ID belongs to another Collection.' using errcode='42501';
 end if;
 if exists(select 1 from pg_catalog.jsonb_array_elements(v_gift_sets) s(value)
  cross join lateral pg_catalog.jsonb_array_elements(s.value->'lines') l(value)
  join public.tet_hamper_product_lines existing on existing.id=(l.value->>'lineId')::uuid
  join public.tet_hamper_gift_sets existing_set on existing_set.id=existing.gift_set_id
  where existing_set.hamper_id<>v_collection.id) then
  raise exception 'Product Line ID belongs to another Collection.' using errcode='42501';
 end if;

 for v_set in select value from pg_catalog.jsonb_array_elements(v_gift_sets) loop
  v_set_id:=(v_set->>'giftSetId')::uuid; v_sort_order:=coalesce((v_set->>'sortOrder')::integer,0);
  insert into public.tet_hamper_gift_sets(id,hamper_id,name,set_quantity,sort_order,created_at,updated_at)
  values(v_set_id,v_collection.id,btrim(v_set->>'name'),(v_set->>'setQuantity')::integer,v_sort_order,pg_catalog.now(),pg_catalog.now())
  on conflict(id) do update set name=excluded.name,set_quantity=excluded.set_quantity,sort_order=excluded.sort_order,updated_at=pg_catalog.now();
  for v_line in select value from pg_catalog.jsonb_array_elements(v_set->'lines') loop
   v_line_id:=(v_line->>'lineId')::uuid;
   insert into public.tet_hamper_product_lines(id,gift_set_id,catalog_row_id,catalog_identity_mode,goldcode,barcode,product_name,image_url,
    quantity_per_set,applied_price,regular_price,promotion_label,raw_display_price,snapshot_release_id,snapshot_date,created_at,updated_at)
   values(v_line_id,v_set_id,nullif(v_line->>'catalogRowId',''),nullif(v_line->>'catalogIdentityMode',''),btrim(v_line->>'goldcode'),
    coalesce(v_line->>'barcode',''),btrim(v_line->>'productName'),nullif(v_line->>'imageUrl',''),(v_line->>'quantityPerSet')::integer,
    (v_line->>'appliedPrice')::bigint,nullif(v_line->>'regularPrice','')::bigint,nullif(v_line->>'promotionLabel',''),
    btrim(v_line->>'rawDisplayPrice'),btrim(v_line->>'snapshotReleaseId'),(v_line->>'snapshotDate')::date,pg_catalog.now(),pg_catalog.now())
   on conflict(id) do update set gift_set_id=excluded.gift_set_id,catalog_row_id=excluded.catalog_row_id,
    catalog_identity_mode=excluded.catalog_identity_mode,goldcode=excluded.goldcode,barcode=excluded.barcode,
    product_name=excluded.product_name,image_url=excluded.image_url,quantity_per_set=excluded.quantity_per_set,
    applied_price=excluded.applied_price,regular_price=excluded.regular_price,promotion_label=excluded.promotion_label,
    raw_display_price=excluded.raw_display_price,snapshot_release_id=excluded.snapshot_release_id,snapshot_date=excluded.snapshot_date,updated_at=pg_catalog.now();
  end loop;
 end loop;

 delete from public.tet_hamper_product_lines pl using public.tet_hamper_gift_sets gs
 where gs.id=pl.gift_set_id and gs.hamper_id=v_collection.id
 and not exists(select 1 from pg_catalog.jsonb_array_elements(v_gift_sets) s(value)
  cross join lateral pg_catalog.jsonb_array_elements(s.value->'lines') l(value) where (l.value->>'lineId')::uuid=pl.id);
 delete from public.tet_hamper_gift_sets gs where gs.hamper_id=v_collection.id
 and not exists(select 1 from pg_catalog.jsonb_array_elements(v_gift_sets) s(value) where (s.value->>'giftSetId')::uuid=gs.id);

 delete from public.tet_hamper_items where hamper_id=v_collection.id;
 insert into public.tet_hamper_items(id,hamper_id,goldcode,barcode,product_name,image_url,quantity,applied_price,regular_price,promotion_label,raw_display_price,snapshot_release_id,snapshot_date,created_at)
 select pl.id,v_collection.id,pl.goldcode,pl.barcode,pl.product_name,pl.image_url,pl.quantity_per_set,pl.applied_price,pl.regular_price,
  pl.promotion_label,pl.raw_display_price,pl.snapshot_release_id,pl.snapshot_date,pl.created_at
 from public.tet_hamper_product_lines pl join public.tet_hamper_gift_sets gs on gs.id=pl.gift_set_id where gs.hamper_id=v_collection.id;

 v_existing_result:=private.tet_hamper_collection_json(v_collection.id);
 insert into private.tet_hamper_collection_mutations(request_id,actor_user_id,collection_id,payload_fingerprint,revision,result)
 values(p_request_id,v_actor_id,v_collection.id,v_fingerprint,v_collection.revision,v_existing_result);
 return v_existing_result;
end;
$function$;
revoke all on function private.commit_tet_hamper_collection_impl(uuid,bigint,uuid,jsonb) from public,anon,authenticated;
grant execute on function private.commit_tet_hamper_collection_impl(uuid,bigint,uuid,jsonb) to authenticated;

create or replace function public.commit_tet_hamper_collection(p_collection_id uuid,p_expected_revision bigint,p_request_id uuid,p_payload jsonb)
returns jsonb language sql security invoker set search_path=''
as $function$ select private.commit_tet_hamper_collection_impl(p_collection_id,p_expected_revision,p_request_id,p_payload); $function$;
revoke all on function public.commit_tet_hamper_collection(uuid,bigint,uuid,jsonb) from public,anon,authenticated;
grant execute on function public.commit_tet_hamper_collection(uuid,bigint,uuid,jsonb) to authenticated;

create or replace function private.archive_tet_hamper_collection_impl(p_collection_id uuid,p_expected_revision bigint,p_request_id uuid)
returns jsonb language plpgsql security definer set search_path=''
as $function$
declare v_actor_id uuid; v_fingerprint text; v_existing_actor uuid; v_existing_fingerprint text; v_existing_result jsonb;
 v_collection public.tet_hampers%rowtype; v_payload jsonb; v_result jsonb;
begin
 v_actor_id:=(select auth.uid());
 if v_actor_id is null or not (select private.retailos_can_access_operational_data()) then raise exception 'Operational employee session required.' using errcode='42501'; end if;
 if p_collection_id is null or p_expected_revision is null or p_expected_revision<1 or p_request_id is null then
  raise exception 'Collection archive envelope is invalid.' using errcode='22023';
 end if;
 v_payload:=pg_catalog.jsonb_build_object('action','archive','collectionId',p_collection_id,'expectedRevision',p_expected_revision);
 v_fingerprint:=pg_catalog.encode(extensions.digest(pg_catalog.convert_to(v_payload::text,'UTF8'),'sha256'),'hex');
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('hamper-collection:'||p_request_id::text,0));
 select actor_user_id,payload_fingerprint,result into v_existing_actor,v_existing_fingerprint,v_existing_result
 from private.tet_hamper_collection_mutations where request_id=p_request_id;
 if found then
  if v_existing_actor<>v_actor_id then raise exception 'Mutation request ID belongs to another employee.' using errcode='42501'; end if;
  if v_existing_fingerprint<>v_fingerprint then raise exception 'HAMPer_IDEMPOTENCY_KEY_REUSED_WITH_DIFFERENT_PAYLOAD' using errcode='22023'; end if;
  return v_existing_result;
 end if;
 select * into v_collection from public.tet_hampers where id=p_collection_id and status='active' for update;
 if not found then raise exception 'Collection does not exist or is no longer active.' using errcode='P0002'; end if;
 if v_collection.revision<>p_expected_revision then raise exception 'HAMPer_REVISION_CONFLICT' using errcode='40001'; end if;
 update public.tet_hampers set status='archived',schema_version=2,revision=revision+1,updated_by=v_actor_id,updated_at=pg_catalog.now()
 where id=p_collection_id returning * into v_collection;
 v_result:=private.tet_hamper_collection_json(v_collection.id);
 insert into private.tet_hamper_collection_mutations(request_id,actor_user_id,collection_id,payload_fingerprint,revision,result)
 values(p_request_id,v_actor_id,v_collection.id,v_fingerprint,v_collection.revision,v_result);
 return v_result;
end;
$function$;
revoke all on function private.archive_tet_hamper_collection_impl(uuid,bigint,uuid) from public,anon,authenticated;
grant execute on function private.archive_tet_hamper_collection_impl(uuid,bigint,uuid) to authenticated;

create or replace function public.archive_tet_hamper_collection(p_collection_id uuid,p_expected_revision bigint,p_request_id uuid)
returns jsonb language sql security invoker set search_path=''
as $function$ select private.archive_tet_hamper_collection_impl(p_collection_id,p_expected_revision,p_request_id); $function$;
revoke all on function public.archive_tet_hamper_collection(uuid,bigint,uuid) from public,anon,authenticated;
grant execute on function public.archive_tet_hamper_collection(uuid,bigint,uuid) to authenticated;

-- Temporary compatibility projection: the flat table is kept in sync by nested commits.
-- The legacy save/archive implementations are fenced for schema_version 2 in the follow-up migration.


-- Transitional fail-closed replacement; the immediately following migration restores
-- the legacy implementation with a schema_version guard for version-1 records.
create or replace function private.save_tet_hamper_impl(
  p_hamper_id uuid,p_expected_revision bigint,p_request_id uuid,p_name text,p_items jsonb
)
returns jsonb language plpgsql security definer set search_path=''
as $function$
declare v_actor_id uuid; v_hamper public.tet_hampers%rowtype;
begin
  v_actor_id:=(select auth.uid());
  if v_actor_id is null or not (select private.retailos_can_access_operational_data()) then
    raise exception 'Operational employee session required.' using errcode='42501';
  end if;
  if p_request_id is null or p_expected_revision is null or p_expected_revision<0 then
    raise exception 'A mutation request ID and non-negative expected revision are required.' using errcode='22023';
  end if;
  if p_hamper_id is not null then
    select * into v_hamper from public.tet_hampers where id=p_hamper_id and status='active' for update;
    if not found then raise exception 'Hamper does not exist or is no longer active.' using errcode='P0002'; end if;
    if v_hamper.schema_version>=2 then raise exception 'HAMPer_CLIENT_UPGRADE_REQUIRED' using errcode='55000'; end if;
  end if;
  raise exception 'HAMPer_LEGACY_WRITE_DISABLED_DURING_NESTED_CUTOVER' using errcode='55000';
end;
$function$;
