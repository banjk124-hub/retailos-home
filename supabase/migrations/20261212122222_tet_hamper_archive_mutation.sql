-- Soft-delete a committed Hamper. Archive is revisioned and idempotent;
-- the existing deferred trigger publishes the archived state after commit.

create or replace function public.archive_tet_hamper(
  p_hamper_id uuid,
  p_expected_revision bigint,
  p_request_id uuid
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
begin
  v_actor_id := (select auth.uid());
  if v_actor_id is null or not (select private.retailos_can_access_operational_data()) then
    raise exception 'Operational employee session required.'
      using errcode = '42501';
  end if;

  if p_hamper_id is null or p_request_id is null then
    raise exception 'Hamper ID and mutation request ID are required.'
      using errcode = '22023';
  end if;

  if p_expected_revision is null or p_expected_revision < 1 then
    raise exception 'A positive expected revision is required.'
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

  select *
    into v_hamper
  from public.tet_hampers
  where id = p_hamper_id
    and status = 'active'
  for update;

  if not found then
    raise exception 'Hamper does not exist or is already archived.'
      using errcode = 'P0002';
  end if;

  if v_hamper.revision <> p_expected_revision then
    raise exception 'HAMPer_REVISION_CONFLICT'
      using errcode = '40001';
  end if;

  update public.tet_hampers
    set status = 'archived',
        revision = revision + 1,
        updated_by = v_actor_id,
        updated_at = pg_catalog.now()
  where id = p_hamper_id
  returning * into v_hamper;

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

revoke all on function public.archive_tet_hamper(uuid, bigint, uuid) from public, anon;
grant execute on function public.archive_tet_hamper(uuid, bigint, uuid) to authenticated;

comment on function public.archive_tet_hamper(uuid, bigint, uuid) is
  'Soft-archives a committed Hamper with expected-revision conflict protection, idempotent request ID and deferred Realtime notification.';
