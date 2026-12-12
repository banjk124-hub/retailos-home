create or replace function private.broadcast_tet_hamper_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_item_count bigint;
  v_action text;
begin
  v_action := case when tg_op = 'INSERT' then 'created' else 'updated' end;

  select pg_catalog.count(*)
    into v_item_count
  from public.tet_hamper_items
  where hamper_id = new.id;

  perform realtime.send(
    pg_catalog.jsonb_build_object(
      'hamperId', new.id,
      'revision', new.revision,
      'action', v_action,
      'name', new.name,
      'status', new.status,
      'itemCount', v_item_count,
      'createdAt', new.created_at,
      'updatedAt', new.updated_at
    ),
    'hamper.changed',
    'tet-hampers',
    true
  );

  return null;
end;
$function$;

drop trigger if exists tet_hampers_broadcast_after_commit on public.tet_hampers;

create constraint trigger tet_hampers_broadcast_after_commit
after insert or update on public.tet_hampers
deferrable initially deferred
for each row
execute function private.broadcast_tet_hamper_change();
