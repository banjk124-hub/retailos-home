create or replace function private.broadcast_tet_hamper_change()
returns trigger language plpgsql security definer set search_path=''
as $function$
declare v_action text;
begin
 v_action:=case when tg_op='INSERT' then 'created' when new.status='archived' then 'archived' else 'updated' end;
 perform realtime.send(pg_catalog.jsonb_build_object(
  'collectionId',new.id,'revision',new.revision,
  'action',case when new.status='archived' then 'archived' else v_action end,
  'updatedAt',new.updated_at
 ),'collection.changed','tet-hamper-collections',true);
 -- Older clients keep receiving their legacy event, but only as an invalidation hint.
 -- The parent trigger runs before child writes in the transaction, so never embed a snapshot.
 if new.schema_version<2 then
  perform realtime.send(pg_catalog.jsonb_build_object(
   'hamperId',new.id,'revision',new.revision,'action',v_action,'name',new.name,
   'status',new.status,'createdAt',new.created_at,'updatedAt',new.updated_at,
   'hamper',null,'requiresSnapshot',true
  ),'hamper.changed','tet-hampers',true);
 end if;
 return null;
end;
$function$;
revoke all on function private.broadcast_tet_hamper_change() from public,anon,authenticated;
