set -euo pipefail
: "${PGHOST:?PGHOST is required}"
: "${PGPASSWORD:?PGPASSWORD is required}"
export PGPORT="${PGPORT:-5432}" PGUSER="${PGUSER:-postgres}" PGDATABASE="${PGDATABASE:-postgres}"

psql -v ON_ERROR_STOP=1 <<'SQL'
create role anon nologin;
create role authenticated nologin;
create role service_role nologin bypassrls;
create schema auth;
create schema private;
create schema extensions;
create schema realtime;
grant usage on schema realtime to authenticated;
create extension if not exists pgcrypto with schema extensions;

-- Supabase Realtime test double. Production migration adds policy and trigger;
-- this fixture records private Broadcast rows inside the caller transaction.
create table realtime.messages (
  id bigint generated always as identity primary key,
  topic text not null,
  extension text not null,
  payload jsonb not null
);
alter table realtime.messages enable row level security;
create or replace function realtime.send(
  p_payload jsonb,
  p_event text,
  p_topic text,
  p_private boolean default true
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if p_private is distinct from true then
    raise exception 'Hamper Broadcast must be private';
  end if;
  insert into realtime.messages(topic, extension, payload)
  values (p_topic, 'broadcast', p_payload);
end;
$$;
create table auth.users (id uuid primary key);
create or replace function auth.uid()
returns uuid language sql stable
as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
create or replace function private.retailos_can_access_operational_data()
returns boolean language sql stable security definer set search_path=''
as $$ select current_setting('app.operational_access', true) = 'true' $$;
revoke all on function private.retailos_can_access_operational_data() from public, anon;
grant usage on schema private to authenticated;
grant execute on function private.retailos_can_access_operational_data() to authenticated;
insert into auth.users(id) values ('10000000-0000-4000-8000-000000000001');
SQL

psql -v ON_ERROR_STOP=1 -f supabase/migrations/20261231095357_hamper_r5_context_commit.sql
psql -v ON_ERROR_STOP=1 -f supabase/migrations/20261231160000_hamper_customer_review_lifecycle.sql
psql -v ON_ERROR_STOP=1 -f supabase/migrations/20270101015322_hamper_save_single_rpc_and_diagnostics.sql

psql -v ON_ERROR_STOP=1 <<'SQL'
insert into public.hamper_customers (
  id, customer_name, customer_phone, created_by, updated_by
) values (
  '20000000-0000-4000-8000-000000000001',
  'Fixture Customer', '0900000000',
  '10000000-0000-4000-8000-000000000001',
  '10000000-0000-4000-8000-000000000001'
);
select set_config('request.jwt.claim.sub', '10000000-0000-4000-8000-000000000001', false);
select set_config('app.operational_access', 'true', false);
set role authenticated;

-- Explicit no-Customer create is a standard Context with customer_id = NULL.
do $$
declare
  v_first_receipt jsonb;
begin
  v_first_receipt := public.save_hamper_context(
  '30000000-0000-4000-8000-000000000001',
  'create', null, null,
  $payload$
  {
    "customerId": null,
    "requestedHamperQuantity": 4,
    "budgetPerHamper": 250000,
    "stockEvidence": {
      "snapshotReleaseId": "release-2026-12-31",
      "snapshotDate": "2026-12-31",
      "snapshotCommitId": "snapshot-commit-1",
      "sourceSchemaVersion": "1",
      "sourceProcessorVersion": 1,
      "sourceRowSetFingerprint": "source-rows-fingerprint",
      "parserVersion": 7,
      "processedAt": "2026-12-31T05:00:00.000Z",
      "projectionFingerprint": "projection-fingerprint",
      "assessments": [
        {"rowId":"row-1","name":"Fixture Product","sourceFingerprint":"source-fingerprint-1","snapshotReleaseId":"release-2026-12-31","snapshotDate":"2026-12-31","snapshotSourceFingerprint":"source-fingerprint-1","state":"sufficient","requiredQuantity":4,"availableStock":10,"shortageQuantity":null,"acknowledged":false,"giftSetIds":["40000000-0000-4000-8000-000000000001"]}
      ]
    },
    "giftSets": [{
      "id": "40000000-0000-4000-8000-000000000001",
      "name": "Hamper 1",
      "physicalQuantity": 4,
      "budgetOverridePerHamper": null,
      "sortOrder": 0,
      "lines": [{
        "catalogRowId": "row-1",
        "sourceFingerprint": "source-fingerprint-1",
        "goldcode": "00012345",
        "barcode": "8930000000000",
        "productName": "Fixture Product",
        "quantityPerHamper": 1,
        "appliedUnitPrice": 0,
        "regularUnitPrice": null,
        "discountPercentage": null,
        "rawDisplayPrice": "0",
        "promotionNote": null,
        "pricePresentation": "single"
      }]
    }]
  }
  $payload$::jsonb
  );
  if v_first_receipt->>'revision' <> '1'
    or v_first_receipt->'context'->>'revision' <> '1'
    or jsonb_array_length(v_first_receipt->'context'->'giftSets') <> 1
    or jsonb_array_length(v_first_receipt->'context'->'giftSets'->0->'lines') <> 1 then
    raise exception 'Save RPC must return the committed Context in the same response';
  end if;
  if current_setting('application_name') not like 'retailos-hamper-save:%' then
    raise exception 'Save RPC must tag the PostgreSQL backend with its request ID';
  end if;
end;
$$;

do $$
declare
  v_result jsonb;
  v_context jsonb;
  v_list jsonb;
  v_resolved jsonb;
  v_single_entry jsonb;
begin
  v_result := public.save_hamper_context(
    '30000000-0000-4000-8000-000000000001','create',null,null,
    $payload$
    {
      "customerId": null,
      "requestedHamperQuantity": 4,
      "budgetPerHamper": 250000,
      "stockEvidence": {
        "snapshotReleaseId":"release-2026-12-31","snapshotDate":"2026-12-31",
        "snapshotCommitId":"snapshot-commit-1","sourceSchemaVersion":"1",
        "sourceProcessorVersion":1,"sourceRowSetFingerprint":"source-rows-fingerprint",
        "parserVersion":7,"processedAt":"2026-12-31T05:00:00.000Z",
        "projectionFingerprint":"projection-fingerprint",
        "assessments":[{"rowId":"row-1","name":"Fixture Product","sourceFingerprint":"source-fingerprint-1","snapshotReleaseId":"release-2026-12-31","snapshotDate":"2026-12-31","snapshotSourceFingerprint":"source-fingerprint-1","state":"sufficient","requiredQuantity":4,"availableStock":10,"shortageQuantity":null,"acknowledged":false,"giftSetIds":["40000000-0000-4000-8000-000000000001"]}]
      },
      "giftSets":[{
        "id":"40000000-0000-4000-8000-000000000001","name":"Hamper 1",
        "physicalQuantity":4,"budgetOverridePerHamper":null,"sortOrder":0,
        "lines":[{
          "catalogRowId":"row-1","sourceFingerprint":"source-fingerprint-1",
          "goldcode":"00012345","barcode":"8930000000000","productName":"Fixture Product",
          "quantityPerHamper":1,"appliedUnitPrice":0,"regularUnitPrice":null,
          "discountPercentage":null,"rawDisplayPrice":"0","promotionNote":null,"pricePresentation":"single"
        }]
      }]
    }
    $payload$::jsonb
  );
  if v_result->>'replayed' <> 'true' then raise exception 'same idempotency request was not replayed'; end if;
  v_resolved := public.get_hamper_mutation_result('30000000-0000-4000-8000-000000000001');
  if v_resolved->'context'->>'revision' <> '1'
    or jsonb_array_length(v_resolved->'context'->'giftSets') <> 1 then
    raise exception 'Mutation receipt resolution must include the current authoritative Context';
  end if;
  v_context := public.get_hamper_context((v_result->>'contextId')::uuid);
  v_single_entry := public.get_hamper_picked_context((v_result->>'contextId')::uuid);
  if v_single_entry->>'contextId' <> v_result->>'contextId'
    or v_single_entry->>'revision' <> '1'
    or v_single_entry->>'customerAssociation' <> 'none'
    or pg_catalog.jsonb_typeof(v_single_entry->'customer') <> 'null'
    or jsonb_array_length(v_single_entry->'context'->'giftSets') <> 1 then
    raise exception 'single-Context Realtime catch-up RPC must return one complete authoritative entry';
  end if;
  if v_context->>'revision' <> '1' then raise exception 'created Context revision must be 1'; end if;
  if v_context->>'customerId' is not null or v_context ? 'customer' then
    raise exception 'no-Customer Context must retain a null association and expose no Customer object';
  end if;
  if jsonb_array_length(v_context->'giftSets') <> 1
    or jsonb_array_length(v_context->'giftSets'->0->'lines') <> 1 then
    raise exception 'Context nested read-back is incomplete';
  end if;
  if (v_context->'giftSets'->0->'lines'->0->>'appliedUnitPrice')::bigint <> 0 then
    raise exception 'zero-VND valid price was not preserved';
  end if;
  v_list := public.get_hamper_picked_list();
  if jsonb_array_length(v_list->'contexts') <> 1 then
    raise exception 'Picked List read does not contain the committed Context';
  end if;
  if v_list->'contexts'->0 ? 'customerName' or v_list->'contexts'->0 ? 'customerId' then
    raise exception 'Initial Picked List projection must not expose Customer identity';
  end if;
  if v_list->'contexts'->0->>'contextId' <> v_context->>'id'
    or jsonb_array_length(v_list->'contexts'->0->'context'->'giftSets') <> 1
    or jsonb_array_length(v_list->'contexts'->0->'context'->'giftSets'->0->'lines') <> 1
    or v_list->'contexts'->0->'context'->>'customerId' is not null
    or v_list->'contexts'->0->'context' ? 'customer' then
    raise exception 'Picked List nested committed Context projection is incomplete or exposes Customer data';
  end if;
  if has_table_privilege('authenticated','public.hamper_contexts','select') then
    raise exception 'Direct authenticated table reads must remain unavailable';
  end if;
  if has_function_privilege('authenticated','private.hamper_context_json(uuid)','execute') then
    raise exception 'Private Context JSON helper must not be callable by authenticated clients';
  end if;
  if has_function_privilege('authenticated','private.save_hamper_context_impl(uuid,text,uuid,bigint,jsonb)','execute') then
    raise exception 'Private Save implementation must not be callable by authenticated clients';
  end if;
  if has_function_privilege('authenticated','private.delete_hamper_gift_set_impl(uuid,uuid,uuid,bigint)','execute') then
    raise exception 'Private Gift Set deletion implementation must not be callable by authenticated clients';
  end if;
  if not has_schema_privilege('authenticated','realtime','usage')
    or not has_table_privilege('authenticated','realtime.messages','select')
    or has_table_privilege('authenticated','realtime.messages','insert') then
    raise exception 'Realtime clients must only receive private invalidations';
  end if;
  if has_table_privilege('anon','realtime.messages','select') then
    raise exception 'Anonymous users must not read Hamper Broadcast';
  end if;
  if (select count(*) from realtime.messages where topic='retailos:hamper:store:v1') <> 1 then
    raise exception 'A committed Context create must emit exactly one store invalidation';
  end if;
  if exists (
    select 1 from realtime.messages
    where topic='retailos:hamper:store:v1'
      and (
        extension <> 'broadcast'
        or not (payload ?& array['event_type','event_id','context_id','revision'])
        or (select count(*) from pg_catalog.jsonb_object_keys(payload)) <> 4
        or payload->>'event_type' <> 'context.changed'
        or payload->>'context_id' <> v_context->>'id'
        or payload->>'revision' <> '1'
      )
  ) then
    raise exception 'Broadcast must contain exactly the four-field non-PII invalidation envelope';
  end if;
end
$$;

-- Full Context edit uses optimistic revision, preserves stable child IDs and emits one invalidation.
do $$
declare
  v_context_id uuid;
  v_context jsonb;
  v_gift_set_id uuid;
  v_line_id uuid;
  v_payload jsonb;
  v_receipt jsonb;
  v_after jsonb;
begin
  v_context := public.get_hamper_context(
    (public.get_hamper_picked_list()->'contexts'->0->>'contextId')::uuid
  );
  v_context_id := (v_context->>'id')::uuid;
  v_gift_set_id := (v_context->'giftSets'->0->>'id')::uuid;
  v_line_id := (v_context->'giftSets'->0->'lines'->0->>'id')::uuid;

  v_payload := jsonb_build_object(
    'customerId', null,
    'requestedHamperQuantity', 5,
    'budgetPerHamper', 250000,
    'stockEvidence', jsonb_build_object(
      'snapshotReleaseId','release-2026-12-31',
      'snapshotDate','2026-12-31',
      'snapshotCommitId','snapshot-commit-1',
      'sourceSchemaVersion','1',
      'sourceProcessorVersion',1,
      'sourceRowSetFingerprint','source-rows-fingerprint',
      'parserVersion',7,
      'processedAt','2026-12-31T05:00:00.000Z',
      'projectionFingerprint','projection-fingerprint',
      'assessments',jsonb_build_array(jsonb_build_object(
        'rowId','row-1','name','Fixture Product','sourceFingerprint','source-fingerprint-1',
        'snapshotReleaseId','release-2026-12-31','snapshotDate','2026-12-31',
        'snapshotSourceFingerprint','source-fingerprint-1','state','sufficient','requiredQuantity',5,
        'availableStock',10,'shortageQuantity',null,'acknowledged',false,
        'giftSetIds',jsonb_build_array(v_gift_set_id::text)
      ))
    ),
    'giftSets',jsonb_build_array(jsonb_build_object(
      'id',v_gift_set_id,'name','Hamper 1 đã sửa','physicalQuantity',5,
      'budgetOverridePerHamper',null,'sortOrder',0,
      'lines',jsonb_build_array(jsonb_build_object(
        'id',v_line_id,'catalogRowId','row-1','sourceFingerprint','source-fingerprint-1',
        'goldcode','00012345','barcode','8930000000000','productName','Fixture Product',
        'quantityPerHamper',1,'appliedUnitPrice',0,'regularUnitPrice',null,
        'discountPercentage',null,'rawDisplayPrice','0','promotionNote',null,
        'pricePresentation','single'
      ))
    ))
  );

  v_receipt := public.save_hamper_context(
    '30000000-0000-4000-8000-000000000020',
    'edit',v_context_id,1,v_payload
  );
  if v_receipt->>'operation' <> 'edit' or (v_receipt->>'revision')::bigint <> 2 then
    raise exception 'Edit must commit the next Context revision';
  end if;
  v_after := public.get_hamper_context(v_context_id);
  if (v_after->>'requestedHamperQuantity')::integer <> 5
    or (v_after->'giftSets'->0->>'physicalQuantity')::integer <> 5
    or v_after->'giftSets'->0->>'id' <> v_gift_set_id::text
    or v_after->'giftSets'->0->'lines'->0->>'id' <> v_line_id::text then
    raise exception 'Edit must persist new values and preserve Gift Set/Product Line identity';
  end if;
  if (select count(*) from realtime.messages where topic='retailos:hamper:store:v1') <> 2 then
    raise exception 'One successful aggregate edit must emit exactly one additional invalidation';
  end if;
end
$$;

-- Reusing one actor/request key with a different payload must fail without a second Context.
do $$
begin
  begin
    perform public.save_hamper_context(
      '30000000-0000-4000-8000-000000000001','create',null,null,
      '{"customerId":null,"requestedHamperQuantity":5}'::jsonb
    );
    raise exception 'expected idempotency mismatch';
  exception when sqlstate '22000' then null;
  end;
end
$$;

-- A rejected stock acknowledgement must not create a committed Context.
do $$
declare before_count bigint; after_count bigint;
begin
  select jsonb_array_length(public.get_hamper_picked_list()->'contexts') into before_count;
  begin
    perform public.save_hamper_context(
      '30000000-0000-4000-8000-000000000002','create',null,null,
      $payload$
      {
        "customerId":null,"requestedHamperQuantity":1,"budgetPerHamper":null,
        "stockEvidence":{
          "snapshotReleaseId":"r","snapshotDate":"2026-12-31",
          "snapshotCommitId":"snapshot-commit-1","sourceSchemaVersion":"1",
          "sourceProcessorVersion":1,"sourceRowSetFingerprint":"source-rows-fingerprint",
          "parserVersion":7,"processedAt":"2026-12-31T05:00:00.000Z",
          "projectionFingerprint":"projection-fingerprint","assessments":[
          {"rowId":"row-x","name":"X","sourceFingerprint":"fp","snapshotReleaseId":"r","snapshotDate":"2026-12-31","snapshotSourceFingerprint":"fp","state":"shortage","requiredQuantity":1,"availableStock":0,"shortageQuantity":1,"acknowledged":false,"giftSetIds":["40000000-0000-4000-8000-000000000002"]}
        ]},
        "giftSets":[{"id":"40000000-0000-4000-8000-000000000002","name":"Invalid","physicalQuantity":1,"lines":[{
          "catalogRowId":"row-x","sourceFingerprint":"fp","productName":"X","quantityPerHamper":1,
          "appliedUnitPrice":10,"rawDisplayPrice":"10","pricePresentation":"single"
        }]}]
      }
      $payload$::jsonb
    );
    raise exception 'expected acknowledgement rejection';
  exception when sqlstate '22023' then null;
  end;
  select jsonb_array_length(public.get_hamper_picked_list()->'contexts') into after_count;
  if after_count <> before_count then raise exception 'rejected Save created a partial Context'; end if;
end
$$;

-- Missing stock assessment array must fail closed before Context creation.
do $$
declare before_count bigint; after_count bigint;
begin
  select jsonb_array_length(public.get_hamper_picked_list()->'contexts') into before_count;
  begin
    perform public.save_hamper_context(
      '30000000-0000-4000-8000-000000000004','create',null,null,
      $payload$
      {
        "customerId":null,"requestedHamperQuantity":1,"budgetPerHamper":null,
        "stockEvidence":{
          "snapshotReleaseId":"r","snapshotDate":"2026-12-31",
          "snapshotCommitId":"snapshot-commit-1","sourceSchemaVersion":"1",
          "sourceProcessorVersion":1,"sourceRowSetFingerprint":"source-rows-fingerprint",
          "parserVersion":7,"processedAt":"2026-12-31T05:00:00.000Z",
          "projectionFingerprint":"projection-fingerprint"
        },
        "giftSets":[{"name":"Missing assessment","physicalQuantity":1,"lines":[{
          "catalogRowId":"row-x","sourceFingerprint":"fp","productName":"X","quantityPerHamper":1,
          "appliedUnitPrice":10,"rawDisplayPrice":"10","pricePresentation":"single"
        }]}]
      }
      $payload$::jsonb
    );
    raise exception 'expected missing assessment rejection';
  exception when sqlstate '22023' then null;
  end;
  select jsonb_array_length(public.get_hamper_picked_list()->'contexts') into after_count;
  if after_count <> before_count then raise exception 'missing assessment array created a Context'; end if;
end
$$;

-- A valid RPC aggregate write rolled back by its caller must not leak a Broadcast.
do $$
declare
  v_context jsonb;
  v_context_id uuid;
  v_revision bigint;
  v_payload jsonb;
  v_after_context jsonb;
  before_count bigint;
  after_count bigint;
  after_revision bigint;
begin
  select (entry.value->>'contextId')::uuid into v_context_id
  from pg_catalog.jsonb_array_elements(public.get_hamper_picked_list()->'contexts') entry(value)
  limit 1;
  v_context := public.get_hamper_context(v_context_id);
  v_revision := (v_context->>'revision')::bigint;
  v_payload := v_context - 'id' - 'revision' - 'createdAt' - 'updatedAt';
  select count(*) into before_count from realtime.messages;
  begin
    perform public.save_hamper_context(
      '30000000-0000-4000-8000-000000000030',
      'edit',
      v_context_id,
      v_revision,
      v_payload
    );
    raise exception 'ROLLBACK_BROADCAST_FIXTURE';
  exception when raise_exception then
    if sqlerrm <> 'ROLLBACK_BROADCAST_FIXTURE' then raise; end if;
  end;
  select count(*) into after_count from realtime.messages;
  v_after_context := public.get_hamper_context(v_context_id);
  after_revision := (v_after_context->>'revision')::bigint;
  if after_count <> before_count or after_revision <> v_revision then
    raise exception 'Rolled-back RPC edit leaked state or Broadcast';
  end if;
end
$$;

-- Two Gift Sets exercise immediate targeted deletion and idempotent replay.
select public.save_hamper_context(
  '30000000-0000-4000-8000-000000000010',
  'create', null, null,
  $payload$
  {
    "customerId":null,"requestedHamperQuantity":2,"budgetPerHamper":null,
    "stockEvidence":{
      "snapshotReleaseId":"release-2026-12-31","snapshotDate":"2026-12-31",
      "snapshotCommitId":"snapshot-commit-1","sourceSchemaVersion":"1",
      "sourceProcessorVersion":1,"sourceRowSetFingerprint":"source-rows-fingerprint",
      "parserVersion":7,"processedAt":"2026-12-31T05:00:00.000Z",
      "projectionFingerprint":"projection-fingerprint",
      "assessments":[{
        "rowId":"row-2","name":"Product 2","sourceFingerprint":"source-fingerprint-2",
        "snapshotReleaseId":"release-2026-12-31","snapshotDate":"2026-12-31",
        "snapshotSourceFingerprint":"source-fingerprint-2","state":"sufficient","requiredQuantity":2,
        "availableStock":20,"shortageQuantity":null,"acknowledged":false,
        "giftSetIds":["40000000-0000-4000-8000-000000000010","40000000-0000-4000-8000-000000000011"]
      }]
    },
    "giftSets":[
      {"id":"40000000-0000-4000-8000-000000000010","name":"Set A","physicalQuantity":1,
       "budgetOverridePerHamper":null,"sortOrder":0,"lines":[{
         "catalogRowId":"row-2","sourceFingerprint":"source-fingerprint-2",
         "productName":"Product 2","quantityPerHamper":1,"appliedUnitPrice":1200,
         "rawDisplayPrice":"1200","pricePresentation":"single"}]},
      {"id":"40000000-0000-4000-8000-000000000011","name":"Set B","physicalQuantity":1,
       "budgetOverridePerHamper":null,"sortOrder":1,"lines":[{
         "catalogRowId":"row-2","sourceFingerprint":"source-fingerprint-2",
         "productName":"Product 2","quantityPerHamper":1,"appliedUnitPrice":1200,
         "rawDisplayPrice":"1200","pricePresentation":"single"}]}
    ]
  }
  $payload$::jsonb
);

do $$
declare
  v_context_id uuid;
  v_revision bigint;
  v_first_set uuid;
  v_final_set uuid;
  v_result jsonb;
  v_list jsonb;
  v_events bigint;
begin
  v_list := public.get_hamper_picked_list();
  select (entry.value->>'contextId')::uuid into v_context_id
  from pg_catalog.jsonb_array_elements(v_list->'contexts') entry(value)
  where entry.value->>'contextLabel' = 'Set A';
  if v_context_id is null then raise exception 'Two-Gift-Set Context was not committed'; end if;
  select (entry.value->>'revision')::bigint into v_revision
  from pg_catalog.jsonb_array_elements(v_list->'contexts') entry(value)
  where (entry.value->>'contextId')::uuid = v_context_id;

  select (gift_set.value->>'id')::uuid into v_first_set
  from pg_catalog.jsonb_array_elements(
    (public.get_hamper_context(v_context_id))->'giftSets'
  ) as gift_set(value)
  order by (gift_set.value->>'sortOrder')::integer
  limit 1;
  select (gift_set.value->>'id')::uuid into v_final_set
  from pg_catalog.jsonb_array_elements(
    (public.get_hamper_context(v_context_id))->'giftSets'
  ) as gift_set(value)
  order by (gift_set.value->>'sortOrder')::integer desc
  limit 1;

  v_result := public.delete_hamper_gift_set(
    '30000000-0000-4000-8000-000000000011',v_context_id,v_first_set,v_revision
  );
  if v_result->>'contextDeleted' <> 'false' or (v_result->>'revision')::bigint <> v_revision+1 then
    raise exception 'Deleting one Gift Set must increment Context revision and preserve Context';
  end if;
  v_list := public.get_hamper_picked_list();
  if not exists (
    select 1 from pg_catalog.jsonb_array_elements(v_list->'contexts') entry(value)
    where (entry.value->>'contextId')::uuid = v_context_id
      and (entry.value->>'giftSetCount')::integer = 1
      and (entry.value->>'productLineCount')::integer = 1
  ) then
    raise exception 'Targeted Gift Set deletion must preserve its sibling';
  end if;
  select count(*) into v_events from realtime.messages;

  v_result := public.delete_hamper_gift_set(
    '30000000-0000-4000-8000-000000000011',v_context_id,v_first_set,v_revision
  );
  if v_result->>'replayed' <> 'true' or (select count(*) from realtime.messages) <> v_events then
    raise exception 'Delete replay must not perform a second mutation or Broadcast';
  end if;

  v_revision := (v_result->>'revision')::bigint;
  v_result := public.delete_hamper_gift_set(
    '30000000-0000-4000-8000-000000000012',v_context_id,v_final_set,v_revision
  );
  if v_result->>'contextDeleted' <> 'true'
    or exists (
      select 1 from pg_catalog.jsonb_array_elements(public.get_hamper_picked_list()->'contexts') entry(value)
      where (entry.value->>'contextId')::uuid = v_context_id
    ) then
    raise exception 'Deleting the final Gift Set must remove Context from Picked List';
  end if;
  if (select count(*) from realtime.messages) <> v_events+1 then
    raise exception 'Final Context delete must emit exactly one additional invalidation';
  end if;
end
$$;

-- Stale expected revision is rejected before any child mutation.
do $$
declare v_context_id uuid; before_lines bigint; after_lines bigint; v_list jsonb;
begin
  v_list := public.get_hamper_picked_list();
  v_context_id := (v_list->'contexts'->0->>'contextId')::uuid;
  before_lines := (v_list->'contexts'->0->>'productLineCount')::bigint;
  begin
    perform public.save_hamper_context(
      '30000000-0000-4000-8000-000000000003','edit',v_context_id,99,
      $payload$
      {
        "customerId":null,"requestedHamperQuantity":4,"budgetPerHamper":250000,
        "stockEvidence":{
           "snapshotReleaseId":"release-2026-12-31","snapshotDate":"2026-12-31",
           "snapshotCommitId":"snapshot-commit-1","sourceSchemaVersion":"1",
           "sourceProcessorVersion":1,"sourceRowSetFingerprint":"source-rows-fingerprint",
           "parserVersion":7,"processedAt":"2026-12-31T05:00:00.000Z",
           "projectionFingerprint":"projection-fingerprint","assessments":[
          {"rowId":"row-1","name":"Fixture Product","sourceFingerprint":"source-fingerprint-1","snapshotReleaseId":"release-2026-12-31","snapshotDate":"2026-12-31","snapshotSourceFingerprint":"source-fingerprint-1","state":"sufficient","requiredQuantity":4,"availableStock":10,"shortageQuantity":null,"acknowledged":false,"giftSetIds":["40000000-0000-4000-8000-000000000001"]}
        ]},
        "giftSets":[{"id":"40000000-0000-4000-8000-000000000001","name":"Changed",
          "physicalQuantity":4,"lines":[{"catalogRowId":"row-1","sourceFingerprint":"source-fingerprint-1",
          "productName":"Fixture Product","quantityPerHamper":1,"appliedUnitPrice":0,
          "rawDisplayPrice":"0","pricePresentation":"single"}]}]
      }
      $payload$::jsonb
    );
    raise exception 'expected stale revision rejection';
  exception when sqlstate '40001' then null;
  end;
  v_list := public.get_hamper_picked_list();
  select (entry.value->>'productLineCount')::bigint into after_lines
  from pg_catalog.jsonb_array_elements(v_list->'contexts') as entry(value)
  where (entry.value->>'contextId')::uuid = v_context_id;
  if after_lines <> before_lines then raise exception 'stale Save wrote Product Lines'; end if;
end
$$;

-- Optional Customer Review: Customer and Context commit in one transaction.
do $$
declare
  v_request_id uuid := '30000000-0000-4000-8000-000000000040';
  v_gift_set_id uuid := '40000000-0000-4000-8000-000000000040';
  v_receipt jsonb;
  v_replay jsonb;
  v_context jsonb;
  v_list jsonb;
  v_search jsonb;
  v_customer jsonb;
  v_payload jsonb;
  v_bad_payload jsonb;
  v_supplement_payload jsonb;
  v_targets jsonb;
  v_original_gift_set_id uuid := '40000000-0000-4000-8000-000000000040';
  v_supplement_gift_set_id uuid := '40000000-0000-4000-8000-000000000042';
  v_original_line_id uuid;
  v_customer_id uuid;
  v_context_id uuid;
  v_events_before bigint;
begin
  v_payload := jsonb_build_object(
    'customerId', null,
    'customer', jsonb_build_object(
      'customerName', 'Review Customer 40',
      'customerPhone', '0912345678'
    ),
    'requestedHamperQuantity', 1,
    'budgetPerHamper', 50000,
    'stockEvidence', jsonb_build_object(
      'snapshotReleaseId', 'release-2026-12-31',
      'snapshotDate', '2026-12-31',
      'snapshotCommitId', 'snapshot-commit-1',
      'sourceSchemaVersion', '1',
      'sourceProcessorVersion', 1,
      'sourceRowSetFingerprint', 'source-rows-fingerprint',
      'parserVersion', 7,
      'processedAt', '2026-12-31T05:00:00.000Z',
      'projectionFingerprint', 'projection-fingerprint',
      'assessments', jsonb_build_array(jsonb_build_object(
        'rowId', 'row-customer-40',
        'name', 'Customer Fixture Product',
        'sourceFingerprint', 'customer-source-fingerprint-40',
        'snapshotReleaseId', 'release-2026-12-31',
        'snapshotDate', '2026-12-31',
        'snapshotSourceFingerprint', 'customer-source-fingerprint-40',
        'state', 'sufficient',
        'requiredQuantity', 1,
        'availableStock', 5,
        'shortageQuantity', null,
        'acknowledged', false,
        'giftSetIds', jsonb_build_array(v_gift_set_id::text)
      ))
    ),
    'giftSets', jsonb_build_array(jsonb_build_object(
      'id', v_gift_set_id,
      'name', 'Customer Review Set',
      'physicalQuantity', 1,
      'budgetOverridePerHamper', null,
      'sortOrder', 0,
      'lines', jsonb_build_array(jsonb_build_object(
        'catalogRowId', 'row-customer-40',
        'sourceFingerprint', 'customer-source-fingerprint-40',
        'goldcode', '000040',
        'barcode', '8930000000040',
        'productName', 'Customer Fixture Product',
        'quantityPerHamper', 1,
        'appliedUnitPrice', 50000,
        'regularUnitPrice', null,
        'discountPercentage', null,
        'rawDisplayPrice', '50000',
        'promotionNote', null,
        'pricePresentation', 'single'
      ))
    ))
  );

  select count(*) into v_events_before
  from realtime.messages
  where topic = 'retailos:hamper:store:v1';

  v_receipt := public.save_hamper_context(
    v_request_id, 'create', null, null, v_payload
  );
  v_context_id := (v_receipt->>'contextId')::uuid;
  v_customer_id := (v_receipt->>'customerId')::uuid;

  if v_customer_id is null or v_receipt->>'replayed' <> 'false' then
    raise exception 'Customer Review Save did not return a new associated Context receipt';
  end if;
  v_context := public.get_hamper_context(v_context_id);
  if (v_context->>'customerId')::uuid <> v_customer_id then
    raise exception 'Customer identity was not linked to the committed Context';
  end if;
  v_customer := public.get_hamper_customer(v_customer_id);
  if v_customer->>'customerName' <> 'Review Customer 40'
    or v_customer->>'customerPhone' <> '0912345678' then
    raise exception 'New Customer was not persisted with the Context transaction';
  end if;
  -- Private audit rows are verified after RESET ROLE below.

  v_search := public.search_hamper_customers('0912345678');
  if jsonb_array_length(v_search->'customers') <> 1
    or (v_search->'customers'->0->>'id')::uuid <> v_customer_id then
    raise exception 'Targeted Customer phone search failed';
  end if;
  v_search := public.search_hamper_customers('Review Customer 40');
  if jsonb_array_length(v_search->'customers') <> 1 then
    raise exception 'Targeted Customer name-prefix search failed';
  end if;
  if v_customer->>'customerName' <> 'Review Customer 40'
    or v_customer->>'customerPhone' <> '0912345678' then
    raise exception 'Targeted Customer detail read failed';
  end if;
  v_targets := public.get_hamper_customer_contexts(v_customer_id);
  if jsonb_array_length(v_targets->'contexts') <> 1
    or (v_targets->'contexts'->0->>'contextId')::uuid <> v_context_id then
    raise exception 'Customer-scoped supplement candidate list failed';
  end if;

  v_list := public.get_hamper_picked_list();
  if not exists (
    select 1
    from pg_catalog.jsonb_array_elements(v_list->'contexts') entry(value)
    where (entry.value->>'contextId')::uuid = v_context_id
      and entry.value->>'customerAssociation' = 'associated'
      and not (entry.value->'context' ? 'customerId')
  ) then
    raise exception 'Picked List must expose only Customer association state, not Customer ID';
  end if;
  if not exists (
    select 1
    from pg_catalog.jsonb_array_elements(v_list->'contexts') entry(value)
    where (entry.value->>'contextId')::uuid = v_context_id
      and entry.value->'customer'->>'id' = v_customer_id::text
      and entry.value->'customer'->>'customerName' = 'Review Customer 40'
      and entry.value->'customer'->>'customerPhone' = '0912345678'
  ) then
    raise exception 'Picked List must expose the Customer name/phone to employees inside Hamper';
  end if;
  if v_list::text like '%taxId%' or v_list::text like '%companyName%' then
    raise exception 'Picked List must not expose unused company/MST fields';
  end if;
  if exists (
    select 1 from realtime.messages
    where topic = 'retailos:hamper:store:v1'
      and (payload::text like '%Review Customer 40%' or payload::text like '%0912345678%')
  ) then
    raise exception 'Realtime invalidation must never contain Customer PII';
  end if;
  if (select count(*) from realtime.messages where topic = 'retailos:hamper:store:v1')
    <> v_events_before + 1 then
    raise exception 'Customer + Context commit must emit only one Context invalidation';
  end if;

  -- The same request key replays the receipt without retaining Customer PII
  -- in the mutation ledger; only Customer-draft presence is fingerprinted.
  v_bad_payload := jsonb_set(
    jsonb_set(v_payload, '{customer,customerName}', to_jsonb('Different Retry Name'::text)),
    '{customer,customerPhone}', to_jsonb('0999999999'::text)
  );
  v_replay := public.save_hamper_context(v_request_id, 'create', null, null, v_bad_payload);
  if v_replay->>'replayed' <> 'true'
    or (v_replay->>'contextId')::uuid <> v_context_id
    or (v_replay->>'customerId')::uuid <> v_customer_id then
    raise exception 'Customer commit idempotency did not replay the original receipt';
  end if;
  v_search := public.search_hamper_customers('0912345678');
  if jsonb_array_length(v_search->'customers') <> 1
    or (v_search->'customers'->0->>'id')::uuid <> v_customer_id then
    raise exception 'Idempotent Customer retry created a duplicate Customer';
  end if;
  v_search := public.search_hamper_customers('0999999999');
  if jsonb_array_length(v_search->'customers') <> 0 then
    raise exception 'Customer retry unexpectedly changed the committed profile';
  end if;

  -- Supplement appends a new configuration and preserves every prior child ID.
  select (line.value->>'id')::uuid into v_original_line_id
  from pg_catalog.jsonb_array_elements(
    public.get_hamper_context(v_context_id)->'giftSets'->0->'lines'
  ) line(value)
  limit 1;

  v_supplement_payload := jsonb_build_object(
    'customerId', v_customer_id,
    -- Deliberately different Context-level values prove supplement cannot
    -- overwrite the existing request quantity or common budget.
    'requestedHamperQuantity', 9,
    'budgetPerHamper', 999000,
    'stockEvidence', jsonb_build_object(
      'snapshotReleaseId', 'release-2026-12-31',
      'snapshotDate', '2026-12-31',
      'snapshotCommitId', 'snapshot-commit-supplement-1',
      'sourceSchemaVersion', '1',
      'sourceProcessorVersion', 1,
      'sourceRowSetFingerprint', 'source-rows-supplement',
      'parserVersion', 7,
      'processedAt', '2026-12-31T05:10:00.000Z',
      'projectionFingerprint', 'projection-supplement',
      'assessments', jsonb_build_array(jsonb_build_object(
        'rowId', 'row-customer-supplement-40',
        'name', 'Supplement Fixture Product',
        'sourceFingerprint', 'supplement-source-fingerprint-40',
        'snapshotReleaseId', 'release-2026-12-31',
        'snapshotDate', '2026-12-31',
        'snapshotSourceFingerprint', 'supplement-source-fingerprint-40',
        'state', 'sufficient',
        'requiredQuantity', 1,
        'availableStock', 7,
        'shortageQuantity', null,
        'acknowledged', false,
        'giftSetIds', jsonb_build_array(v_supplement_gift_set_id::text)
      ))
    ),
    'giftSets', jsonb_build_array(jsonb_build_object(
      'id', v_supplement_gift_set_id,
      'name', 'Supplement Set 42',
      'physicalQuantity', 1,
      'budgetOverridePerHamper', null,
      'sortOrder', 0,
      'lines', jsonb_build_array(jsonb_build_object(
        'catalogRowId', 'row-customer-supplement-40',
        'sourceFingerprint', 'supplement-source-fingerprint-40',
        'goldcode', '000042',
        'barcode', '8930000000042',
        'productName', 'Supplement Fixture Product',
        'quantityPerHamper', 1,
        'appliedUnitPrice', 42000,
        'regularUnitPrice', null,
        'discountPercentage', null,
        'rawDisplayPrice', '42000',
        'promotionNote', null,
        'pricePresentation', 'single'
      ))
    ))
  );

  v_events_before := (select count(*) from realtime.messages where topic = 'retailos:hamper:store:v1');
  v_replay := public.save_hamper_context(
    '30000000-0000-4000-8000-000000000042',
    'supplement',
    v_context_id,
    (v_receipt->>'revision')::bigint,
    v_supplement_payload
  );
  if v_replay->>'operation' <> 'supplement'
    or (v_replay->>'contextId')::uuid <> v_context_id
    or (v_replay->>'revision')::bigint <> (v_receipt->>'revision')::bigint + 1 then
    raise exception 'Supplement did not advance the target Context revision';
  end if;
  v_context := public.get_hamper_context(v_context_id);
  if (v_context->>'requestedHamperQuantity')::integer <> 1
    or (v_context->>'budgetPerHamper')::bigint <> 50000 then
    raise exception 'Supplement must preserve the existing Context request quantity and common budget';
  end if;
  if jsonb_array_length(v_context->'stockEvidence'->'assessments') <> 2
    or v_context->'stockEvidence'->'assessments'->0->>'rowId' <> 'row-customer-40'
    or v_context->'stockEvidence'->'assessments'->1->>'rowId' <> 'row-customer-supplement-40' then
    raise exception 'Supplement must preserve prior stock assessments and append new evidence';
  end if;
  if jsonb_array_length(v_context->'giftSets') <> 2
    or (v_context->'giftSets'->0->>'id')::uuid <> v_original_gift_set_id
    or (v_context->'giftSets'->1->>'id')::uuid <> v_supplement_gift_set_id
    or (v_context->'giftSets'->0->'lines'->0->>'id')::uuid <> v_original_line_id
    or (v_context->'giftSets'->1->>'sortOrder')::integer <= (v_context->'giftSets'->0->>'sortOrder')::integer then
    raise exception 'Supplement must append a new Gift Set and preserve original Gift Set/Product Line identity';
  end if;
  if (select count(*) from realtime.messages where topic = 'retailos:hamper:store:v1') <> v_events_before+1 then
    raise exception 'One supplement transaction must emit one final-state invalidation';
  end if;
  v_replay := public.save_hamper_context(
    '30000000-0000-4000-8000-000000000042',
    'supplement',
    v_context_id,
    (v_receipt->>'revision')::bigint,
    v_supplement_payload
  );
  if v_replay->>'replayed' <> 'true'
    or jsonb_array_length(public.get_hamper_context(v_context_id)->'giftSets') <> 2 then
    raise exception 'Supplement idempotency replay duplicated a Gift Set';
  end if;

  v_replay := public.get_hamper_mutation_result(v_request_id);
  if (v_replay->>'customerId')::uuid <> v_customer_id
    or v_replay ? 'customerName' or v_replay ? 'customerPhone' then
    raise exception 'Idempotency recovery must return the PII-free Customer receipt';
  end if;

  -- A failed Context validation after Customer insertion must roll the
  -- Customer back too; no orphan profile may survive an invalid aggregate.
  v_bad_payload := jsonb_set(v_payload, '{customer,customerName}', to_jsonb('Atomic Rollback Customer'::text));
  v_bad_payload := jsonb_set(v_bad_payload, '{stockEvidence,snapshotCommitId}', to_jsonb(''::text));
  begin
    perform public.save_hamper_context(
      '30000000-0000-4000-8000-000000000041','create',null,null,v_bad_payload
    );
    raise exception 'expected invalid stock provenance rejection';
  exception when sqlstate '22023' then
    null;
  end;
  v_search := public.search_hamper_customers('Atomic Rollback Customer');
  if jsonb_array_length(v_search->'customers') <> 0 then
    raise exception 'Rejected aggregate leaked a partially created Customer';
  end if;


  -- Detach affects only the selected Context and preserves all Gift Sets/Product Lines.
  v_events_before := (select count(*) from realtime.messages where topic='retailos:hamper:store:v1');
  v_replay := public.detach_hamper_customer(
    '30000000-0000-4000-8000-000000000043',v_context_id,
    (public.get_hamper_context(v_context_id)->>'revision')::bigint
  );
  if v_replay->>'operation' <> 'detach_customer'
    or (v_replay->>'revision')::bigint <> 3
    or (public.get_hamper_context(v_context_id)->>'customerId') is not null then
    raise exception 'Detach must clear only the Customer relationship and advance Context revision';
  end if;
  if jsonb_array_length(public.get_hamper_context(v_context_id)->'giftSets') <> 2 then
    raise exception 'Detach must preserve all Hamper configurations';
  end if;
  v_list := public.get_hamper_picked_list();
  if not exists (
    select 1 from pg_catalog.jsonb_array_elements(v_list->'contexts') entry(value)
    where (entry.value->>'contextId')::uuid=v_context_id
      and entry.value->>'customerAssociation'='none'
  ) then raise exception 'Detached Context must appear as an unassociated Picked entry'; end if;
  if (select count(*) from realtime.messages where topic='retailos:hamper:store:v1') <> v_events_before+1 then
    raise exception 'Detach must emit one Context invalidation';
  end if;

  -- Reattach through a fresh Context and verify Customer deletion cascades only that Customer's data.
  v_payload := jsonb_set(v_payload,'{customerId}',to_jsonb(v_customer_id::text));
  v_payload := v_payload - 'customer';
  v_gift_set_id := '40000000-0000-4000-8000-000000000044';
  v_payload := jsonb_set(v_payload,'{giftSets,0,id}',to_jsonb(v_gift_set_id::text));
  v_payload := jsonb_set(v_payload,'{stockEvidence,assessments,0,giftSetIds,0}',to_jsonb(v_gift_set_id::text));
  v_replay := public.save_hamper_context(
    '30000000-0000-4000-8000-000000000044','create',null,null,v_payload
  );
  v_context_id := (v_replay->>'contextId')::uuid;
  v_targets := public.get_hamper_customer_delete_preview(v_customer_id);
  if (v_targets->>'contextCount')::integer <> 1
    or (v_targets->>'giftSetCount')::integer <> 1
    or (v_targets->>'productLineCount')::integer <> 1 then
    raise exception 'Customer delete preview must report the exact cascade scope';
  end if;
  v_events_before := (select count(*) from realtime.messages where topic='retailos:hamper:store:v1');
  v_replay := public.delete_hamper_customer(
    '30000000-0000-4000-8000-000000000045',v_customer_id,1,1,1
  );
  if v_replay->>'operation' <> 'delete_customer'
    or (v_replay->>'contextCount')::integer <> 1 then
    raise exception 'Customer deletion receipt does not confirm the selected cascade scope';
  end if;
  v_customer := public.get_hamper_customer(v_customer_id);
  if v_customer is not null then
    raise exception 'Customer profile must be absent after the confirmed cascade';
  end if;
  v_list := public.get_hamper_picked_list();
  if exists (
    select 1
    from pg_catalog.jsonb_array_elements(v_list->'contexts') entry(value)
    where entry.value->>'contextId' = v_context_id::text
  ) then
    raise exception 'Deleted Context must be absent from the authoritative Picked List projection';
  end if;
  v_replay := public.delete_hamper_customer(
    '30000000-0000-4000-8000-000000000045',v_customer_id,1,1,1
  );
  if v_replay->>'replayed' <> 'true' then raise exception 'Customer deletion retry must replay the same receipt'; end if;
  if (select count(*) from realtime.messages where topic='retailos:hamper:store:v1') <> v_events_before+1 then
    raise exception 'Customer cascade must invalidate the deleted Context once';
  end if;

  if has_table_privilege('authenticated','public.hamper_customers','select') then
    raise exception 'Customer PII table must remain unavailable to direct authenticated queries';
  end if;
  if has_function_privilege('anon','public.search_hamper_customers(text)','execute')
    or has_function_privilege('anon','public.get_hamper_customer(uuid)','execute')
    or has_function_privilege('anon','public.get_hamper_mutation_result(uuid)','execute')
    or has_function_privilege('anon','public.get_hamper_customer_contexts(uuid)','execute') then
    raise exception 'Customer and idempotency lookup RPCs must not be executable by anon';
  end if;
end
$$;

reset role;

-- Inspect the private audit ledger as the migration owner, never as authenticated.
do $$
begin
  if not exists (
    select 1
    from private.hamper_audit_log
    where aggregate_type = 'customer'
      and request_id = '30000000-0000-4000-8000-000000000040'
  ) then
    raise exception 'Customer creation audit was not recorded in the same transaction';
  end if;
end
$$;

do $$
declare v_index_count integer;
begin
  select count(*) into v_index_count
  from pg_catalog.pg_indexes
  where schemaname='public'
    and indexname = any(array[
      'hamper_contexts_created_by_idx',
      'hamper_contexts_updated_by_idx',
      'hamper_customers_created_by_idx',
      'hamper_customers_updated_by_idx'
    ]);
  if v_index_count <> 4 then
    raise exception 'Expected all four Employee FK support indexes; found %', v_index_count;
  end if;
end
$$;

select 'HMP-R5/R6/R7 plus Customer Review lifecycle contract tests passed.' as result;
SQL
