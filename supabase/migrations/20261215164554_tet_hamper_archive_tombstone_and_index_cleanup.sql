drop index if exists public.tet_hamper_product_lines_goldcode_idx;

create or replace function private.tet_hamper_collection_json(p_collection_id uuid)
returns jsonb language plpgsql stable security definer set search_path=''
as $function$
declare v_actor_id uuid; v_collection public.tet_hampers%rowtype; v_result jsonb;
begin
 v_actor_id:=(select auth.uid());
 if v_actor_id is null or not (select private.retailos_can_access_operational_data()) then
  raise exception 'Operational employee session required.' using errcode='42501';
 end if;
 select * into v_collection from public.tet_hampers h where h.id=p_collection_id;
 if not found then return null; end if;
 -- Archived rows are reconciliation tombstones, not an archive-history read API.
 if v_collection.status='archived' then
  return pg_catalog.jsonb_build_object(
   'id',v_collection.id,'name',v_collection.name,'collectionType',v_collection.collection_type,
   'customer',null,'status',v_collection.status,'revision',v_collection.revision,
   'schemaVersion',v_collection.schema_version,'createdAt',v_collection.created_at,
   'updatedAt',v_collection.updated_at,'created_at',v_collection.created_at,
   'updated_at',v_collection.updated_at,'items','[]'::jsonb,'giftSets','[]'::jsonb
  );
 end if;
 select pg_catalog.jsonb_build_object(
  'id',v_collection.id,'name',v_collection.name,'collectionType',v_collection.collection_type,
  'customer',case when v_collection.collection_type='customer' then pg_catalog.jsonb_build_object(
   'customerName',v_collection.customer_name,'customerPhone',v_collection.customer_phone,
   'plannedSetCount',v_collection.planned_set_count,'budgetPerSet',v_collection.budget_per_set) else null end,
  'status',v_collection.status,'revision',v_collection.revision,'schemaVersion',v_collection.schema_version,
  'createdBy',v_collection.created_by,'updatedBy',v_collection.updated_by,
  'createdAt',v_collection.created_at,'updatedAt',v_collection.updated_at,
  'created_at',v_collection.created_at,'updated_at',v_collection.updated_at,
  'items',coalesce((select pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object(
   'id',i.id,'hamper_id',i.hamper_id,'goldcode',i.goldcode,'barcode',i.barcode,
   'product_name',i.product_name,'image_url',i.image_url,'quantity',i.quantity,
   'applied_price',i.applied_price,'regular_price',i.regular_price,'promotion_label',i.promotion_label,
   'raw_display_price',i.raw_display_price,'snapshot_release_id',i.snapshot_release_id,'snapshot_date',i.snapshot_date)
   order by i.created_at,i.id) from public.tet_hamper_items i where i.hamper_id=v_collection.id),'[]'::jsonb),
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
