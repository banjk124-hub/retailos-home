create policy tet_hamper_collections_receive_private_broadcast
on realtime.messages for select to authenticated
using (
  extension = 'broadcast'
  and realtime.topic() = 'tet-hamper-collections'
  and (select private.retailos_can_access_operational_data())
);

create or replace function private.save_tet_hamper_impl(
  p_hamper_id uuid,p_expected_revision bigint,p_request_id uuid,p_name text,p_items jsonb
)
returns jsonb language plpgsql security definer set search_path=''
as $function$
declare
 v_actor_id uuid; v_existing_actor uuid; v_existing_result jsonb; v_hamper public.tet_hampers%rowtype;
 v_result jsonb; v_item_count integer; v_legacy_gift_set_id uuid;
begin
 v_actor_id:=(select auth.uid());
 if v_actor_id is null or not (select private.retailos_can_access_operational_data()) then
  raise exception 'Operational employee session required.' using errcode='42501';
 end if;
 if p_request_id is null or p_expected_revision is null or p_expected_revision<0 then
  raise exception 'A mutation request ID and non-negative expected revision are required.' using errcode='22023';
 end if;
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(p_request_id::text,0));
 select actor_user_id,result into v_existing_actor,v_existing_result from private.tet_hamper_mutations where request_id=p_request_id;
 if found then
  if v_existing_actor<>v_actor_id then raise exception 'Mutation request ID belongs to another employee.' using errcode='42501'; end if;
  return v_existing_result;
 end if;
 if p_name is null or char_length(btrim(p_name)) not between 1 and 80 then
  raise exception 'Hamper name must contain 1 to 80 characters.' using errcode='22023';
 end if;
 if p_items is null or pg_catalog.jsonb_typeof(p_items)<>'array' then
  raise exception 'Hamper items must be a JSON array.' using errcode='22023';
 end if;
 v_item_count:=pg_catalog.jsonb_array_length(p_items);
 if v_item_count<1 or v_item_count>100 then
  raise exception 'A hamper must contain between 1 and 100 product lines.' using errcode='22023';
 end if;
 if exists(select 1 from pg_catalog.jsonb_array_elements(p_items) as entry(value)
  where pg_catalog.jsonb_typeof(entry.value)<>'object'
   or nullif(pg_catalog.btrim(entry.value->>'goldcode'),'') is null
   or nullif(pg_catalog.btrim(entry.value->>'product_name'),'') is null
   or nullif(pg_catalog.btrim(entry.value->>'raw_display_price'),'') is null
   or nullif(pg_catalog.btrim(entry.value->>'snapshot_release_id'),'') is null
   or coalesce((entry.value->>'quantity')::integer,0) not between 1 and 999
   or coalesce((entry.value->>'applied_price')::bigint,0)<=0
   or (nullif(entry.value->>'regular_price','') is not null and (entry.value->>'regular_price')::bigint<=(entry.value->>'applied_price')::bigint)
   or nullif(entry.value->>'snapshot_date','') is null) then
  raise exception 'One or more hamper product lines are invalid.' using errcode='22023';
 end if;

 if p_hamper_id is null then
  if p_expected_revision<>0 then raise exception 'New hamper revision must start at zero.' using errcode='22023'; end if;
  insert into public.tet_hampers(name,revision,created_by,updated_by)
  values(btrim(p_name),1,v_actor_id,v_actor_id) returning * into v_hamper;
 else
  select * into v_hamper from public.tet_hampers where id=p_hamper_id and status='active' for update;
  if not found then raise exception 'Hamper does not exist or is no longer active.' using errcode='P0002'; end if;
  if v_hamper.schema_version>=2 then raise exception 'HAMPer_CLIENT_UPGRADE_REQUIRED' using errcode='55000'; end if;
  if v_hamper.revision<>p_expected_revision then raise exception 'HAMPer_REVISION_CONFLICT' using errcode='40001'; end if;
  update public.tet_hampers set name=btrim(p_name),revision=revision+1,updated_by=v_actor_id,updated_at=pg_catalog.now()
  where id=p_hamper_id returning * into v_hamper;
 end if;

 delete from public.tet_hamper_items where hamper_id=v_hamper.id;
 insert into public.tet_hamper_items(hamper_id,goldcode,barcode,product_name,image_url,quantity,applied_price,regular_price,
  promotion_label,raw_display_price,snapshot_release_id,snapshot_date)
 select v_hamper.id,item.goldcode,coalesce(item.barcode,''),item.product_name,item.image_url,item.quantity,item.applied_price,
  item.regular_price,item.promotion_label,item.raw_display_price,item.snapshot_release_id,item.snapshot_date
 from pg_catalog.jsonb_to_recordset(p_items) as item(
  goldcode text,barcode text,product_name text,image_url text,quantity integer,applied_price bigint,regular_price bigint,
  promotion_label text,raw_display_price text,snapshot_release_id text,snapshot_date date
 );

 -- Legacy v1 clients remain writable during the cutover, but their flat writes are
 -- mirrored into the nested read model so app-scoped v2 consumers can reconcile them.
 v_legacy_gift_set_id:=md5('retailos-hamper-legacy-gift-set:'||v_hamper.id::text)::uuid;
 insert into public.tet_hamper_gift_sets(id,hamper_id,name,set_quantity,sort_order,created_at,updated_at)
 values(v_legacy_gift_set_id,v_hamper.id,'Gift Set 1',1,0,v_hamper.created_at,pg_catalog.now())
 on conflict(id) do update set name='Gift Set 1',set_quantity=1,sort_order=0,updated_at=pg_catalog.now();
 delete from public.tet_hamper_product_lines where gift_set_id=v_legacy_gift_set_id;
 insert into public.tet_hamper_product_lines
  (id,gift_set_id,goldcode,barcode,product_name,image_url,quantity_per_set,applied_price,regular_price,
   promotion_label,raw_display_price,snapshot_release_id,snapshot_date,created_at,updated_at)
 select i.id,v_legacy_gift_set_id,i.goldcode,i.barcode,i.product_name,i.image_url,i.quantity,i.applied_price,i.regular_price,
  i.promotion_label,i.raw_display_price,i.snapshot_release_id,i.snapshot_date,i.created_at,i.created_at
 from public.tet_hamper_items i where i.hamper_id=v_hamper.id;

 v_result:=pg_catalog.jsonb_build_object('id',v_hamper.id,'name',v_hamper.name,'revision',v_hamper.revision,
  'status',v_hamper.status,'updated_at',v_hamper.updated_at);
 insert into private.tet_hamper_mutations(request_id,actor_user_id,hamper_id,revision,result)
 values(p_request_id,v_actor_id,v_hamper.id,v_hamper.revision,v_result);
 return v_result;
end;
$function$;
revoke all on function private.save_tet_hamper_impl(uuid,bigint,uuid,text,jsonb) from public,anon,authenticated;
grant execute on function private.save_tet_hamper_impl(uuid,bigint,uuid,text,jsonb) to authenticated;

create or replace function private.broadcast_tet_hamper_change()
returns trigger language plpgsql security definer set search_path=''
as $function$
declare v_hamper jsonb; v_action text; v_item_count integer; v_requires_snapshot boolean:=false;
begin
 v_action:=case when tg_op='INSERT' then 'created' when new.status='archived' then 'archived' else 'updated' end;
 perform realtime.send(pg_catalog.jsonb_build_object(
  'collectionId',new.id,'revision',new.revision,
  'action',case when new.status='archived' then 'archived' else v_action end,
  'updatedAt',new.updated_at
 ),'collection.changed','tet-hamper-collections',true);
 if new.schema_version>=2 then return null; end if;

 select pg_catalog.jsonb_build_object(
  'id',hamper.id,'name',hamper.name,'revision',hamper.revision,'status',hamper.status,
  'created_at',hamper.created_at,'updated_at',hamper.updated_at,
  'items',case when hamper.status='active' then coalesce(item_data.items,'[]'::jsonb) else '[]'::jsonb end
 ) into v_hamper
 from public.tet_hampers hamper
 left join lateral (
  select pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object(
   'id',item.id,'hamper_id',item.hamper_id,'goldcode',item.goldcode,'barcode',item.barcode,
   'product_name',item.product_name,'image_url',null,'quantity',item.quantity,'applied_price',item.applied_price,
   'regular_price',item.regular_price,'promotion_label',item.promotion_label,'raw_display_price',item.raw_display_price,
   'snapshot_release_id',item.snapshot_release_id,'snapshot_date',item.snapshot_date
  ) order by item.created_at,item.id) as items
  from public.tet_hamper_items item where item.hamper_id=hamper.id
 ) item_data on true where hamper.id=new.id;
 v_item_count:=coalesce(pg_catalog.jsonb_array_length(v_hamper->'items'),0);
 if v_hamper is not null and pg_catalog.octet_length(v_hamper::text)>180*1024 then
  v_hamper:=null; v_requires_snapshot:=true;
 end if;
 perform realtime.send(pg_catalog.jsonb_build_object(
  'hamperId',new.id,'revision',new.revision,'action',v_action,'name',new.name,'status',new.status,
  'itemCount',v_item_count,'createdAt',new.created_at,'updatedAt',new.updated_at,
  'hamper',v_hamper,'requiresSnapshot',v_requires_snapshot
 ),'hamper.changed','tet-hampers',true);
 return null;
end;
$function$;
revoke all on function private.broadcast_tet_hamper_change() from public,anon,authenticated;
