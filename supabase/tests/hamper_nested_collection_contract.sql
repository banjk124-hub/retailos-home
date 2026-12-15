-- Run against a disposable or DEV database after applying Hamper migrations.
-- Uses plain PostgreSQL assertions so it does not require pgTAP to be installed.
do $test$
declare
  v_legacy_count bigint;
  v_nested_count bigint;
begin
  if to_regclass('public.tet_hamper_gift_sets') is null then raise exception 'Missing Gift Set table'; end if;
  if to_regclass('public.tet_hamper_product_lines') is null then raise exception 'Missing Product Line table'; end if;
  if to_regclass('private.tet_hamper_collection_mutations') is null then raise exception 'Missing Collection mutation ledger'; end if;

  if not exists (select 1 from information_schema.columns where table_schema='public' and table_name='tet_hampers' and column_name='collection_type') then
    raise exception 'Collection type column missing';
  end if;
  if not exists (select 1 from information_schema.columns where table_schema='public' and table_name='tet_hampers' and column_name='planned_set_count') then
    raise exception 'Customer planned set count missing';
  end if;
  if not exists (select 1 from information_schema.columns where table_schema='public' and table_name='tet_hamper_product_lines' and column_name='quantity_per_set') then
    raise exception 'Product Line quantity_per_set missing';
  end if;

  select count(*) into v_legacy_count from public.tet_hamper_items;
  select count(*) into v_nested_count
  from public.tet_hamper_product_lines pl
  join public.tet_hamper_gift_sets gs on gs.id=pl.gift_set_id;
  if v_legacy_count <> v_nested_count then
    raise exception 'Legacy projection and nested Product Line counts differ: %, %',v_legacy_count,v_nested_count;
  end if;

  if exists (
    select 1 from public.tet_hampers h
    where not exists (select 1 from public.tet_hamper_gift_sets gs where gs.hamper_id=h.id)
  ) then raise exception 'A Collection is missing its deterministic legacy Gift Set'; end if;

  if exists (
    select 1 from public.tet_hamper_items i
    where not exists (
      select 1 from public.tet_hamper_product_lines pl
      where pl.id=i.id and pl.quantity_per_set=i.quantity
    )
  ) then raise exception 'Legacy Product Line identity or quantity mapping changed'; end if;

  if exists (
    select 1 from pg_indexes
    where schemaname='public' and tablename='tet_hamper_product_lines'
      and indexdef ilike '%unique%' and indexdef ilike '%goldcode%'
  ) then raise exception 'GOLDCODE uniqueness was reintroduced'; end if;

  if not (select relrowsecurity from pg_class where oid='public.tet_hamper_gift_sets'::regclass) then
    raise exception 'Gift Set RLS is not enabled';
  end if;
  if not (select relrowsecurity from pg_class where oid='public.tet_hamper_product_lines'::regclass) then
    raise exception 'Product Line RLS is not enabled';
  end if;
  if not has_table_privilege('authenticated','public.tet_hamper_gift_sets','SELECT')
     or has_table_privilege('authenticated','public.tet_hamper_gift_sets','INSERT')
     or has_table_privilege('authenticated','public.tet_hamper_product_lines','UPDATE') then
    raise exception 'Nested table grants do not match read-only client access';
  end if;

  if has_function_privilege('anon','public.commit_tet_hamper_collection(uuid,bigint,uuid,jsonb)','EXECUTE') then
    raise exception 'anon can execute nested Collection commit';
  end if;
  if not has_function_privilege('authenticated','public.commit_tet_hamper_collection(uuid,bigint,uuid,jsonb)','EXECUTE') then
    raise exception 'authenticated cannot execute nested Collection commit';
  end if;
  if (select prosecdef from pg_proc where oid='public.commit_tet_hamper_collection(uuid,bigint,uuid,jsonb)'::regprocedure) then
    raise exception 'Public commit wrapper must be SECURITY INVOKER';
  end if;
  if not (select prosecdef from pg_proc where oid='private.commit_tet_hamper_collection_impl(uuid,bigint,uuid,jsonb)'::regprocedure) then
    raise exception 'Private commit implementation must retain controlled SECURITY DEFINER boundary';
  end if;

  if position('HAMPer_CLIENT_UPGRADE_REQUIRED' in pg_get_functiondef('private.save_tet_hamper_impl(uuid,bigint,uuid,text,jsonb)'::regprocedure))=0 then
    raise exception 'Legacy save RPC is not fenced for nested Collections';
  end if;
  if position('collection.changed' in pg_get_functiondef('private.broadcast_tet_hamper_change()'::regprocedure))=0 then
    raise exception 'Nested Collection invalidation event is missing';
  end if;
  if position('tet-hamper-collections' in pg_get_functiondef('private.broadcast_tet_hamper_change()'::regprocedure))=0 then
    raise exception 'Nested Collection private topic is missing';
  end if;
  if position('customer' || chr(39) || ',null' in pg_get_functiondef('private.tet_hamper_collection_json(uuid)'::regprocedure))=0 then
    raise exception 'Archived Collection tombstone must not expose customer details';
  end if;
  if exists (
    select 1 from pg_indexes where schemaname='public' and indexname='tet_hamper_product_lines_goldcode_idx'
  ) then raise exception 'Unused Product Line GOLDCODE index remains'; end if;
  if not exists (
    select 1 from pg_policies
    where schemaname='realtime' and tablename='messages'
      and policyname='tet_hamper_collections_receive_private_broadcast'
      and cmd='SELECT'
  ) then raise exception 'Nested Collection Realtime authorization policy is missing'; end if;

  if position('Duplicate GOLDCODE' in pg_get_functiondef('private.save_tet_hamper_impl(uuid,bigint,uuid,text,jsonb)'::regprocedure))>0 then
    raise exception 'Legacy RPC must not reintroduce GOLDCODE uniqueness validation';
  end if;
  if position('tet_hamper_product_lines' in pg_get_functiondef('private.save_tet_hamper_impl(uuid,bigint,uuid,text,jsonb)'::regprocedure))=0 then
    raise exception 'Legacy v1 RPC is not dual-writing the nested compatibility projection';
  end if;
end;
$test$;
customer',null$needle$ in pg_get_functiondef('private.tet_hamper_collection_json(uuid)'::regprocedure))=0 then
    raise exception 'Archived Collection tombstone must not expose customer details';
  end if;
  if exists (
    select 1 from pg_indexes where schemaname='public' and indexname='tet_hamper_product_lines_goldcode_idx'
  ) then raise exception 'Unused Product Line GOLDCODE index remains'; end if;
  if not exists (
    select 1 from pg_policies
    where schemaname='realtime' and tablename='messages'
      and policyname='tet_hamper_collections_receive_private_broadcast'
      and cmd='SELECT'
  ) then raise exception 'Nested Collection Realtime authorization policy is missing'; end if;

  if position('Duplicate GOLDCODE' in pg_get_functiondef('private.save_tet_hamper_impl(uuid,bigint,uuid,text,jsonb)'::regprocedure))>0 then
    raise exception 'Legacy RPC must not reintroduce GOLDCODE uniqueness validation';
  end if;
  if position('tet_hamper_product_lines' in pg_get_functiondef('private.save_tet_hamper_impl(uuid,bigint,uuid,text,jsonb)'::regprocedure))=0 then
    raise exception 'Legacy v1 RPC is not dual-writing the nested compatibility projection';
  end if;
end;
$test$;
