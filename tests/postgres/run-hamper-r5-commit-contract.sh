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
create extension if not exists pgcrypto with schema extensions;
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

psql -v ON_ERROR_STOP=1 -f supabase/migrations/20261231070000_hamper_r5_context_commit.sql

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
select public.save_hamper_context(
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
        {"rowId":"row-1","sourceFingerprint":"source-fingerprint-1","snapshotReleaseId":"release-2026-12-31","snapshotDate":"2026-12-31","state":"sufficient","requiredQuantity":4,"availableStock":10,"acknowledged":false}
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
) as first_receipt \gset

do $$
declare
  v_result jsonb;
  v_context jsonb;
  v_list jsonb;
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
        "assessments":[{"rowId":"row-1","sourceFingerprint":"source-fingerprint-1","snapshotReleaseId":"release-2026-12-31","snapshotDate":"2026-12-31","state":"sufficient","requiredQuantity":4,"availableStock":10,"acknowledged":false}]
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
  v_context := public.get_hamper_context((v_result->>'contextId')::uuid);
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
        "stockEvidence":{"snapshotReleaseId":"r","snapshotDate":"2026-12-31","assessments":[
          {"rowId":"row-x","sourceFingerprint":"fp","snapshotReleaseId":"r","snapshotDate":"2026-12-31","state":"shortage","requiredQuantity":1,"acknowledged":false}
        ]},
        "giftSets":[{"name":"Invalid","physicalQuantity":1,"lines":[{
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
        "stockEvidence":{"snapshotReleaseId":"r","snapshotDate":"2026-12-31"},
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
        "stockEvidence":{"snapshotReleaseId":"release-2026-12-31","snapshotDate":"2026-12-31","assessments":[
          {"rowId":"row-1","sourceFingerprint":"source-fingerprint-1","snapshotReleaseId":"release-2026-12-31","snapshotDate":"2026-12-31","state":"sufficient","requiredQuantity":4,"acknowledged":false}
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

reset role;
select 'HMP-R5-01 aggregate, RLS, stock acknowledgement and idempotency tests passed.' as result;
SQL
