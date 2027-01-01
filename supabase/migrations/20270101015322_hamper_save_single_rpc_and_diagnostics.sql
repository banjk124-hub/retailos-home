-- Keep the Hamper write path inside one authenticated PostgREST RPC.
-- Diagnostic logs contain request identity and bounded cardinalities only;
-- Customer PII and product payload values are deliberately excluded.

create or replace function private.log_hamper_save_request(
  p_request_id uuid,
  p_payload jsonb
)
returns void
language plpgsql
security definer
set search_path = ''
set log_min_messages = 'log'
as $function$
declare
  v_gift_sets jsonb;
  v_assessments jsonb;
  v_gift_set_count integer;
  v_line_count bigint;
  v_assessment_count integer;
  v_gift_set_ref_count bigint;
  v_payload_bytes integer;
begin
  v_gift_sets := case
    when pg_catalog.jsonb_typeof(p_payload->'giftSets') = 'array' then p_payload->'giftSets'
    else '[]'::jsonb
  end;
  v_assessments := case
    when pg_catalog.jsonb_typeof(p_payload->'stockEvidence'->'assessments') = 'array'
      then p_payload->'stockEvidence'->'assessments'
    else '[]'::jsonb
  end;
  v_gift_set_count := pg_catalog.jsonb_array_length(v_gift_sets);
  v_assessment_count := pg_catalog.jsonb_array_length(v_assessments);
  v_payload_bytes := pg_catalog.octet_length(coalesce(p_payload, '{}'::jsonb)::text);

  select coalesce(sum(
    case when pg_catalog.jsonb_typeof(gift_set.value->'lines') = 'array'
      then pg_catalog.jsonb_array_length(gift_set.value->'lines') else 0 end
  ), 0)
  into v_line_count
  from pg_catalog.jsonb_array_elements(v_gift_sets) as gift_set(value);

  select coalesce(sum(
    case when pg_catalog.jsonb_typeof(assessment.value->'giftSetIds') = 'array'
      then pg_catalog.jsonb_array_length(assessment.value->'giftSetIds') else 0 end
  ), 0)
  into v_gift_set_ref_count
  from pg_catalog.jsonb_array_elements(v_assessments) as assessment(value);

  raise log
    'retailos_hamper_save_start request_id=% payload_bytes=% gift_sets=% product_lines=% stock_assessments=% gift_set_refs=% customer_draft=%',
    p_request_id, v_payload_bytes, v_gift_set_count, v_line_count,
    v_assessment_count, v_gift_set_ref_count,
    coalesce(p_payload ? 'customer', false);
end;
$function$;

revoke all on function private.log_hamper_save_request(uuid,jsonb)
  from public, anon, authenticated;

-- This wrapper records a traceable application_name, invokes the one atomic
-- transaction, then returns its authoritative Context snapshot in the same
-- HTTP response. The private mutation ledger continues to store only the
-- minimal receipt, not a duplicate Context snapshot or Customer PII.
create or replace function public.save_hamper_context(
  p_request_id uuid,
  p_operation text,
  p_context_id uuid,
  p_expected_revision bigint,
  p_payload jsonb
)
returns jsonb
language plpgsql
security definer
set search_path = ''
set log_min_messages = 'log'
as $function$
declare
  v_started_at timestamptz := pg_catalog.clock_timestamp();
  v_receipt jsonb;
  v_context jsonb;
begin
  if auth.uid() is null or not (select private.retailos_can_access_operational_data()) then
    raise exception 'Operational employee session required.' using errcode = '42501';
  end if;
  if p_request_id is null then
    raise exception 'IDEMPOTENCY_KEY_REQUIRED' using errcode = '22023';
  end if;

  if p_request_id is not null then
    perform pg_catalog.set_config(
      'application_name',
      'retailos-hamper-save:' || p_request_id::text,
      true
    );
  end if;

  perform private.log_hamper_save_request(p_request_id, p_payload);

  v_receipt := private.save_hamper_context_impl(
    p_request_id, p_operation, p_context_id, p_expected_revision, p_payload
  );

  v_context := private.hamper_context_json(nullif(v_receipt->>'contextId', '')::uuid);

  raise log
    'retailos_hamper_save_done request_id=% operation=% context_id=% total_ms=% context_revision=%',
    p_request_id,
    p_operation,
    v_receipt->>'contextId',
    round((extract(epoch from (pg_catalog.clock_timestamp() - v_started_at)) * 1000)::numeric, 1),
    v_context->>'revision';

  return v_receipt || pg_catalog.jsonb_build_object('context', v_context);
end;
$function$;

revoke all on function public.save_hamper_context(uuid,text,uuid,bigint,jsonb)
  from public, anon, authenticated;
grant execute on function public.save_hamper_context(uuid,text,uuid,bigint,jsonb)
  to authenticated;

-- Unknown-outcome resolution is also one round trip: return the actor-scoped
-- receipt and the current authoritative Context without storing a second copy.
create or replace function public.get_hamper_mutation_result(p_request_id uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $function$
declare
  v_result jsonb;
  v_context_id uuid;
begin
  if auth.uid() is null or not (select private.retailos_can_access_operational_data()) then
    raise exception 'Operational employee session required.' using errcode = '42501';
  end if;
  if p_request_id is null then
    raise exception 'IDEMPOTENCY_KEY_REQUIRED' using errcode = '22023';
  end if;

  select m.result
  into v_result
  from private.hamper_mutations m
  where m.actor_user_id = auth.uid()
    and m.request_id = p_request_id;

  if v_result is null then
    return null;
  end if;

  v_context_id := nullif(v_result->>'contextId', '')::uuid;
  return v_result || pg_catalog.jsonb_build_object(
    'context', private.hamper_context_json(v_context_id)
  );
end;
$function$;

revoke all on function public.get_hamper_mutation_result(uuid)
  from public, anon, authenticated;
grant execute on function public.get_hamper_mutation_result(uuid)
  to authenticated;

-- A single-context read is the Realtime catch-up boundary. The event carries
-- only context_id/revision; this RPC returns the one authoritative row needed
-- to upsert or remove that item from the local Picked List replica.
create or replace function public.get_hamper_picked_context(p_context_id uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $function$
declare
  v_result jsonb;
begin
  if auth.uid() is null or not (select private.retailos_can_access_operational_data()) then
    raise exception 'Operational employee session required.' using errcode = '42501';
  end if;
  if p_context_id is null then
    raise exception 'CONTEXT_ID_REQUIRED' using errcode = '22023';
  end if;

  select pg_catalog.jsonb_build_object(
    'contextId', c.id,
    'contextLabel', (
      select gs.name
      from public.hamper_gift_sets gs
      where gs.context_id = c.id
      order by gs.sort_order, gs.created_at, gs.id
      limit 1
    ),
    'requestedHamperQuantity', c.requested_hamper_quantity,
    'budgetPerHamper', c.budget_per_hamper,
    'giftSetCount', (
      select count(*) from public.hamper_gift_sets gs where gs.context_id = c.id
    ),
    'physicalHamperCount', (
      select coalesce(sum(gs.physical_quantity),0)
      from public.hamper_gift_sets gs where gs.context_id = c.id
    ),
    'productLineCount', (
      select count(*)
      from public.hamper_product_lines pl
      join public.hamper_gift_sets gs on gs.id = pl.gift_set_id
      where gs.context_id = c.id
    ),
    'revision', c.revision,
    'createdAt', c.created_at,
    'updatedAt', c.updated_at,
    'customerAssociation', case when c.customer_id is null then 'none' else 'associated' end,
    'customer', case when cu.id is null then null else pg_catalog.jsonb_build_object(
      'id', cu.id,
      'customerName', cu.customer_name,
      'customerPhone', cu.customer_phone
    ) end,
    'context', private.hamper_context_json(c.id)
  )
  into v_result
  from public.hamper_contexts c
  left join public.hamper_customers cu on cu.id = c.customer_id
  where c.id = p_context_id;

  if v_result is null then
    raise exception 'CONTEXT_NOT_FOUND' using errcode = 'P0002';
  end if;
  return v_result;
end;
$function$;

revoke all on function public.get_hamper_picked_context(uuid)
  from public, anon, authenticated;
grant execute on function public.get_hamper_picked_context(uuid)
  to authenticated;

-- Time the exact stock/composition validation expression implicated by SQLSTATE 57014.
create or replace function private.save_hamper_context_impl(
  p_request_id uuid,
  p_operation text,
  p_context_id uuid,
  p_expected_revision bigint,
  p_payload jsonb
)
returns jsonb
language plpgsql
security definer
set search_path = ''
set log_min_messages = 'log'
as $function$
declare
  v_actor_id uuid;
  v_context public.hamper_contexts%rowtype;
  v_customer_id uuid;
  v_customer_name text;
  v_customer_phone text;
  v_payload_hash text;
  v_existing_hash text;
  v_existing_result jsonb;
  v_claimed integer;
  v_context_id uuid;
  v_before_revision bigint;
  v_after_revision bigint;
  v_gift_set jsonb;
  v_line jsonb;
  v_gift_set_id uuid;
  v_line_id uuid;
  v_gift_set_count integer;
  v_gift_set_offset integer;
  v_line_count integer;
  v_evidence jsonb;
  v_merged_evidence jsonb;
  v_result jsonb;
  v_stock_validation_started_at timestamptz;
begin
  v_actor_id := (select auth.uid());
  if v_actor_id is null or not (select private.retailos_can_access_operational_data()) then
    raise exception 'Operational employee session required.' using errcode = '42501';
  end if;
  if p_request_id is null then
    raise exception 'IDEMPOTENCY_KEY_REQUIRED' using errcode = '22023';
  end if;
  if p_operation is null or p_operation not in ('create','supplement','edit') then
    raise exception 'INVALID_CONTEXT_OPERATION' using errcode = '22023';
  end if;
  if p_payload is null or pg_catalog.jsonb_typeof(p_payload) <> 'object' then
    raise exception 'INVALID_CONTEXT_PAYLOAD' using errcode = '22023';
  end if;

  v_payload_hash := pg_catalog.encode(
    extensions.digest(
      pg_catalog.convert_to(
        pg_catalog.jsonb_build_object(
          'operation', p_operation,
          'contextId', p_context_id,
          'expectedRevision', p_expected_revision,
          -- Keep Customer PII out of the idempotency ledger. The key still binds
          -- the business payload, existing identity, and whether this command creates a Customer.
          'payload', p_payload - 'customer',
          -- The Customer draft is intentionally excluded from the ledger;
          -- only its presence is bound so no name/phone fingerprint is stored.
          'customerDraftPresent', (p_payload ? 'customer')
        )::text,
        'UTF8'
      ),
      'sha256'
    ),
    'hex'
  );

  insert into private.hamper_mutations (
    actor_user_id, request_id, operation, payload_hash
  ) values (
    v_actor_id, p_request_id, p_operation, v_payload_hash
  )
  on conflict (actor_user_id, request_id) do nothing;
  get diagnostics v_claimed = row_count;

  if v_claimed = 0 then
    select m.payload_hash, m.result
    into v_existing_hash, v_existing_result
    from private.hamper_mutations m
    where m.actor_user_id = v_actor_id and m.request_id = p_request_id
    for update;
    if v_existing_hash is distinct from v_payload_hash then
      raise exception 'IDEMPOTENCY_KEY_REUSED_WITH_DIFFERENT_PAYLOAD' using errcode = '22000';
    end if;
    if v_existing_result is null then
      raise exception 'IDEMPOTENCY_RESULT_PENDING' using errcode = '40001';
    end if;
    return v_existing_result || pg_catalog.jsonb_build_object('replayed', true);
  end if;

  v_customer_id := nullif(p_payload->>'customerId','')::uuid;
  if p_payload ? 'customer' then
    if p_operation <> 'create'
      or v_customer_id is not null
      or pg_catalog.jsonb_typeof(p_payload->'customer') is distinct from 'object'
      or (p_payload->'customer' ? 'customerName'
        and pg_catalog.jsonb_typeof(p_payload->'customer'->'customerName') not in ('string','null'))
      or (p_payload->'customer' ? 'customerPhone'
        and pg_catalog.jsonb_typeof(p_payload->'customer'->'customerPhone') not in ('string','null')) then
      raise exception 'INVALID_NEW_CUSTOMER_SHAPE' using errcode = '22023';
    end if;
    v_customer_name := nullif(btrim(p_payload->'customer'->>'customerName'), '');
    v_customer_phone := nullif(btrim(p_payload->'customer'->>'customerPhone'), '');
    if v_customer_name is null and v_customer_phone is null then
      raise exception 'CUSTOMER_IDENTITY_REQUIRED' using errcode = '22023';
    end if;
    if v_customer_name is not null and char_length(v_customer_name) > 120 then
      raise exception 'CUSTOMER_NAME_TOO_LONG' using errcode = '22023';
    end if;
    if v_customer_phone is not null and char_length(v_customer_phone) > 40 then
      raise exception 'CUSTOMER_PHONE_TOO_LONG' using errcode = '22023';
    end if;

    insert into public.hamper_customers (
      customer_name, customer_phone, created_by, updated_by
    ) values (
      v_customer_name, v_customer_phone, v_actor_id, v_actor_id
    )
    returning id into v_customer_id;

    insert into private.hamper_audit_log (
      actor_user_id, operation, aggregate_type, aggregate_id,
      before_revision, after_revision, request_id
    ) values (
      v_actor_id, 'create', 'customer', v_customer_id,
      null, 1, p_request_id
    );
  elsif v_customer_id is not null and not exists (
    select 1 from public.hamper_customers c where c.id = v_customer_id
  ) then
    raise exception 'CUSTOMER_NOT_FOUND' using errcode = 'P0002';
  end if;

  if (p_payload ? 'requestedHamperQuantity'
      and pg_catalog.jsonb_typeof(p_payload->'requestedHamperQuantity') not in ('number','null'))
    or (p_payload ? 'budgetPerHamper'
      and pg_catalog.jsonb_typeof(p_payload->'budgetPerHamper') not in ('number','null')) then
    raise exception 'INVALID_CONTEXT_NUMBER_SHAPE' using errcode = '22023';
  end if;
  if nullif(p_payload->>'requestedHamperQuantity','') is not null
    and (
      (p_payload->>'requestedHamperQuantity')::numeric <= 0
      or (p_payload->>'requestedHamperQuantity')::numeric > 2147483647
      or trunc((p_payload->>'requestedHamperQuantity')::numeric)
        <> (p_payload->>'requestedHamperQuantity')::numeric
    ) then
    raise exception 'UNSAFE_REQUESTED_HAMPER_QUANTITY' using errcode = '22023';
  end if;
  if nullif(p_payload->>'budgetPerHamper','') is not null
    and (
      (p_payload->>'budgetPerHamper')::numeric < 0
      or (p_payload->>'budgetPerHamper')::numeric > 9007199254740991
      or trunc((p_payload->>'budgetPerHamper')::numeric)
        <> (p_payload->>'budgetPerHamper')::numeric
    ) then
    raise exception 'UNSAFE_CONTEXT_BUDGET' using errcode = '22023';
  end if;

  v_evidence := p_payload->'stockEvidence';
  if pg_catalog.jsonb_typeof(v_evidence) is distinct from 'object'
    or pg_catalog.jsonb_typeof(v_evidence->'snapshotReleaseId') is distinct from 'string'
    or nullif(v_evidence->>'snapshotReleaseId','') is null
    or pg_catalog.jsonb_typeof(v_evidence->'snapshotDate') is distinct from 'string'
    or nullif(v_evidence->>'snapshotDate','') is null
    or pg_catalog.jsonb_typeof(v_evidence->'snapshotCommitId') is distinct from 'string'
    or nullif(v_evidence->>'snapshotCommitId','') is null
    or pg_catalog.jsonb_typeof(v_evidence->'sourceRowSetFingerprint') is distinct from 'string'
    or nullif(v_evidence->>'sourceRowSetFingerprint','') is null
    or pg_catalog.jsonb_typeof(v_evidence->'processedAt') is distinct from 'string'
    or nullif(v_evidence->>'processedAt','') is null
    or pg_catalog.jsonb_typeof(v_evidence->'projectionFingerprint') is distinct from 'string'
    or nullif(v_evidence->>'projectionFingerprint','') is null
    or pg_catalog.jsonb_typeof(v_evidence->'sourceProcessorVersion') is distinct from 'number'
    or pg_catalog.jsonb_typeof(v_evidence->'parserVersion') is distinct from 'number'
    or (v_evidence ? 'sourceSchemaVersion'
      and pg_catalog.jsonb_typeof(v_evidence->'sourceSchemaVersion') not in ('string','null'))
  then
    raise exception 'STOCK_EVIDENCE_REQUIRED' using errcode = '22023';
  end if;
  if (v_evidence->>'sourceProcessorVersion')::numeric <= 0
    or (v_evidence->>'sourceProcessorVersion')::numeric > 2147483647
    or trunc((v_evidence->>'sourceProcessorVersion')::numeric)
      <> (v_evidence->>'sourceProcessorVersion')::numeric
    or (v_evidence->>'parserVersion')::numeric <= 0
    or (v_evidence->>'parserVersion')::numeric > 2147483647
    or trunc((v_evidence->>'parserVersion')::numeric)
      <> (v_evidence->>'parserVersion')::numeric
  then
    raise exception 'UNSAFE_STOCK_PROVENANCE_VERSION' using errcode = '22023';
  end if;
  if pg_catalog.jsonb_typeof(v_evidence->'assessments') is distinct from 'array' then
    raise exception 'STOCK_ASSESSMENTS_MUST_BE_ARRAY' using errcode = '22023';
  end if;
  if pg_catalog.jsonb_array_length(v_evidence->'assessments') < 1 then
    raise exception 'STOCK_EVIDENCE_REQUIRED' using errcode = '22023';
  end if;
  if exists (
    select 1
    from pg_catalog.jsonb_array_elements(v_evidence->'assessments') as assessment(value)
    where pg_catalog.jsonb_typeof(assessment.value) is distinct from 'object'
      or pg_catalog.jsonb_typeof(assessment.value->'rowId') is distinct from 'string'
      or nullif(btrim(assessment.value->>'rowId'), '') is null
      or pg_catalog.jsonb_typeof(assessment.value->'name') is distinct from 'string'
      or pg_catalog.jsonb_typeof(assessment.value->'sourceFingerprint') is distinct from 'string'
      or nullif(btrim(assessment.value->>'sourceFingerprint'), '') is null
      or pg_catalog.jsonb_typeof(assessment.value->'snapshotReleaseId') is distinct from 'string'
      or assessment.value->>'snapshotReleaseId' is distinct from v_evidence->>'snapshotReleaseId'
      or pg_catalog.jsonb_typeof(assessment.value->'snapshotDate') is distinct from 'string'
      or assessment.value->>'snapshotDate' is distinct from v_evidence->>'snapshotDate'
      or pg_catalog.jsonb_typeof(assessment.value->'snapshotSourceFingerprint') not in ('string','null')
      or pg_catalog.jsonb_typeof(assessment.value->'state') is distinct from 'string'
      or assessment.value->>'state' not in ('sufficient','shortage','unknown')
      or pg_catalog.jsonb_typeof(assessment.value->'requiredQuantity') is distinct from 'number'
      or not (assessment.value ?& array['snapshotSourceFingerprint','availableStock','shortageQuantity'])
      or pg_catalog.jsonb_typeof(assessment.value->'snapshotSourceFingerprint') not in ('string','null')
      or pg_catalog.jsonb_typeof(assessment.value->'availableStock') not in ('number','null')
      or pg_catalog.jsonb_typeof(assessment.value->'shortageQuantity') not in ('number','null')
      or pg_catalog.jsonb_typeof(assessment.value->'acknowledged') is distinct from 'boolean'
      or pg_catalog.jsonb_typeof(assessment.value->'giftSetIds') is distinct from 'array'
      or exists (
        select 1
        from pg_catalog.jsonb_array_elements(assessment.value->'giftSetIds') as gift_set_id(value)
        where pg_catalog.jsonb_typeof(gift_set_id.value) is distinct from 'string'
          or nullif(btrim(gift_set_id.value #>> '{}'), '') is null
      )
  ) then
    raise exception 'INVALID_STOCK_ASSESSMENT_SHAPE' using errcode = '22023';
  end if;
  if exists (
    select 1
    from pg_catalog.jsonb_array_elements(v_evidence->'assessments') as assessment(value)
    where (
      assessment.value->>'state' in ('shortage','unknown')
      and (assessment.value->>'acknowledged')::boolean is distinct from true
    )
      or (
        assessment.value->>'state' = 'sufficient'
        and (
          (assessment.value->>'acknowledged')::boolean
          or pg_catalog.jsonb_typeof(assessment.value->'availableStock') is distinct from 'number'
          or (assessment.value->>'availableStock')::numeric < (assessment.value->>'requiredQuantity')::numeric
          or assessment.value->'shortageQuantity' is distinct from 'null'::jsonb
          or assessment.value->'snapshotSourceFingerprint'
            is distinct from assessment.value->'sourceFingerprint'
        )
      )
      or (
        assessment.value->>'state' = 'shortage'
        and (
          pg_catalog.jsonb_typeof(assessment.value->'availableStock') is distinct from 'number'
          or pg_catalog.jsonb_typeof(assessment.value->'shortageQuantity') is distinct from 'number'
          or (assessment.value->>'availableStock')::numeric < 0
          or (assessment.value->>'availableStock')::numeric >= (assessment.value->>'requiredQuantity')::numeric
          or (assessment.value->>'shortageQuantity')::numeric <= 0
          or (assessment.value->>'shortageQuantity')::numeric
            <> (assessment.value->>'requiredQuantity')::numeric - (assessment.value->>'availableStock')::numeric
          or assessment.value->'snapshotSourceFingerprint'
            is distinct from assessment.value->'sourceFingerprint'
        )
      )
      or (
        assessment.value->>'state' = 'unknown'
        and assessment.value->'shortageQuantity' is distinct from 'null'::jsonb
      )
  ) then
    raise exception 'STOCK_ASSESSMENT_STATE_DOES_NOT_MATCH_EVIDENCE' using errcode = '22023';
  end if;
  if exists (
    select assessment.value->>'rowId'
    from pg_catalog.jsonb_array_elements(v_evidence->'assessments') as assessment(value)
    group by assessment.value->>'rowId'
    having count(*) > 1
  ) then
    raise exception 'DUPLICATE_STOCK_ASSESSMENT' using errcode = '22023';
  end if;
  if pg_catalog.jsonb_typeof(p_payload->'giftSets') is distinct from 'array' then
    raise exception 'GIFT_SETS_MUST_BE_ARRAY' using errcode = '22023';
  end if;
  if pg_catalog.jsonb_array_length(p_payload->'giftSets') < 1 then
    raise exception 'GIFT_SET_REQUIRED' using errcode = '22023';
  end if;

  if exists (
    select 1
    from pg_catalog.jsonb_array_elements(p_payload->'giftSets') as gift_set(value)
    where pg_catalog.jsonb_typeof(gift_set.value) is distinct from 'object'
      or pg_catalog.jsonb_typeof(gift_set.value->'name') is distinct from 'string'
      or nullif(btrim(gift_set.value->>'name'), '') is null
      or pg_catalog.jsonb_typeof(gift_set.value->'lines') is distinct from 'array'
      or pg_catalog.jsonb_typeof(gift_set.value->'physicalQuantity') is distinct from 'number'
      or (gift_set.value ? 'budgetOverridePerHamper'
        and pg_catalog.jsonb_typeof(gift_set.value->'budgetOverridePerHamper') not in ('number','null'))
      or (gift_set.value ? 'sortOrder'
        and pg_catalog.jsonb_typeof(gift_set.value->'sortOrder') not in ('number','null'))
  ) then
    raise exception 'INVALID_GIFT_SET_SHAPE' using errcode = '22023';
  end if;

  if exists (
    select 1
    from pg_catalog.jsonb_array_elements(p_payload->'giftSets') as gift_set(value)
    where (
      nullif(gift_set.value->>'budgetOverridePerHamper','') is not null
      and (
        (gift_set.value->>'budgetOverridePerHamper')::numeric < 0
        or (gift_set.value->>'budgetOverridePerHamper')::numeric > 9007199254740991
        or trunc((gift_set.value->>'budgetOverridePerHamper')::numeric)
          <> (gift_set.value->>'budgetOverridePerHamper')::numeric
      )
    )
      or (
        nullif(gift_set.value->>'sortOrder','') is not null
        and (
          (gift_set.value->>'sortOrder')::numeric < 0
          or (gift_set.value->>'sortOrder')::numeric > 2147483647
          or trunc((gift_set.value->>'sortOrder')::numeric)
            <> (gift_set.value->>'sortOrder')::numeric
        )
      )
  ) then
    raise exception 'UNSAFE_GIFT_SET_NUMBER' using errcode = '22023';
  end if;

  if exists (
    select 1
    from pg_catalog.jsonb_array_elements(p_payload->'giftSets') as gift_set(value)
    cross join lateral pg_catalog.jsonb_array_elements(gift_set.value->'lines') as product_line(value)
    where pg_catalog.jsonb_typeof(product_line.value) is distinct from 'object'
      or pg_catalog.jsonb_typeof(product_line.value->'catalogRowId') is distinct from 'string'
      or nullif(btrim(product_line.value->>'catalogRowId'), '') is null
      or pg_catalog.jsonb_typeof(product_line.value->'sourceFingerprint') is distinct from 'string'
      or nullif(btrim(product_line.value->>'sourceFingerprint'), '') is null
      or pg_catalog.jsonb_typeof(product_line.value->'productName') is distinct from 'string'
      or nullif(btrim(product_line.value->>'productName'), '') is null
      or pg_catalog.jsonb_typeof(product_line.value->'rawDisplayPrice') is distinct from 'string'
      or (product_line.value ? 'goldcode' and pg_catalog.jsonb_typeof(product_line.value->'goldcode') is distinct from 'string')
      or (product_line.value ? 'barcode' and pg_catalog.jsonb_typeof(product_line.value->'barcode') is distinct from 'string')
      or (product_line.value ? 'promotionNote' and pg_catalog.jsonb_typeof(product_line.value->'promotionNote') not in ('string','null'))
      or pg_catalog.jsonb_typeof(product_line.value->'quantityPerHamper') is distinct from 'number'
      or pg_catalog.jsonb_typeof(product_line.value->'appliedUnitPrice') is distinct from 'number'
      or (product_line.value ? 'regularUnitPrice'
        and pg_catalog.jsonb_typeof(product_line.value->'regularUnitPrice') not in ('number','null'))
      or (product_line.value ? 'discountPercentage'
        and pg_catalog.jsonb_typeof(product_line.value->'discountPercentage') not in ('number','null'))
  ) then
    raise exception 'INVALID_PRODUCT_LINE_SHAPE' using errcode = '22023';
  end if;

  if exists (
    select 1
    from pg_catalog.jsonb_array_elements(p_payload->'giftSets') as gift_set(value)
    cross join lateral pg_catalog.jsonb_array_elements(gift_set.value->'lines') as product_line(value)
    where nullif(product_line.value->>'discountPercentage','') is not null
      and (
        (product_line.value->>'discountPercentage')::numeric < 0
        or (product_line.value->>'discountPercentage')::numeric > 100
        or (product_line.value->>'discountPercentage')::numeric
          <> round((product_line.value->>'discountPercentage')::numeric, 3)
      )
  ) then
    raise exception 'UNSAFE_DISCOUNT_PERCENTAGE' using errcode = '22023';
  end if;

  if exists (
    select 1
    from pg_catalog.jsonb_array_elements(p_payload->'giftSets') as gift_set(value)
    cross join lateral pg_catalog.jsonb_array_elements(gift_set.value->'lines') as product_line(value)
    where (gift_set.value->>'physicalQuantity')::numeric <= 0
      or (gift_set.value->>'physicalQuantity')::numeric > 2147483647
      or trunc((gift_set.value->>'physicalQuantity')::numeric) <> (gift_set.value->>'physicalQuantity')::numeric
      or (product_line.value->>'quantityPerHamper')::numeric <= 0
      or (product_line.value->>'quantityPerHamper')::numeric > 2147483647
      or trunc((product_line.value->>'quantityPerHamper')::numeric) <> (product_line.value->>'quantityPerHamper')::numeric
      or (product_line.value->>'appliedUnitPrice')::numeric < 0
      or (product_line.value->>'appliedUnitPrice')::numeric > 9007199254740991
      or trunc((product_line.value->>'appliedUnitPrice')::numeric)
        <> (product_line.value->>'appliedUnitPrice')::numeric
      or (
        nullif(product_line.value->>'regularUnitPrice','') is not null
        and (
          (product_line.value->>'regularUnitPrice')::numeric < (product_line.value->>'appliedUnitPrice')::numeric
          or (product_line.value->>'regularUnitPrice')::numeric > 9007199254740991
          or trunc((product_line.value->>'regularUnitPrice')::numeric)
            <> (product_line.value->>'regularUnitPrice')::numeric
        )
      )
  ) then
    raise exception 'UNSAFE_PRODUCT_LINE_NUMBER' using errcode = '22023';
  end if;

  if exists (
    select 1
    from pg_catalog.jsonb_array_elements(v_evidence->'assessments') as assessment(value)
    where pg_catalog.jsonb_typeof(assessment.value->'requiredQuantity') is distinct from 'number'
  ) then
    raise exception 'INVALID_STOCK_ASSESSMENT_QUANTITY' using errcode = '22023';
  end if;

  if exists (
    select 1
    from pg_catalog.jsonb_array_elements(v_evidence->'assessments') as assessment(value)
    where (assessment.value->>'requiredQuantity')::numeric <= 0
      or (assessment.value->>'requiredQuantity')::numeric > 9007199254740991
      or trunc((assessment.value->>'requiredQuantity')::numeric)
        <> (assessment.value->>'requiredQuantity')::numeric
  ) then
    raise exception 'UNSAFE_STOCK_ASSESSMENT_QUANTITY' using errcode = '22023';
  end if;

  v_stock_validation_started_at := pg_catalog.clock_timestamp();
  raise log
    'retailos_hamper_save_stage_start request_id=% stage=stock_composition_validation',
    p_request_id;

  if exists (
    with demand as (
      select
        product_line.value->>'catalogRowId' as row_id,
        min(product_line.value->>'sourceFingerprint') as source_fingerprint_min,
        max(product_line.value->>'sourceFingerprint') as source_fingerprint_max,
        sum(
          (product_line.value->>'quantityPerHamper')::numeric
          * (gift_set.value->>'physicalQuantity')::numeric
        ) as required_quantity,
        array_agg(distinct gift_set.value->>'id' order by gift_set.value->>'id') as gift_set_ids
      from pg_catalog.jsonb_array_elements(p_payload->'giftSets') as gift_set(value)
      cross join lateral pg_catalog.jsonb_array_elements(gift_set.value->'lines') as product_line(value)
      group by product_line.value->>'catalogRowId'
    ),
    assessment as (
      select
        value->>'rowId' as row_id,
        value->>'sourceFingerprint' as source_fingerprint,
        (value->>'requiredQuantity')::numeric as required_quantity,
        array(
          select gift_set_id.value #>> '{}'
          from pg_catalog.jsonb_array_elements(assessment_item.value->'giftSetIds') as gift_set_id(value)
          order by gift_set_id.value #>> '{}'
        ) as gift_set_ids
      from pg_catalog.jsonb_array_elements(v_evidence->'assessments') as assessment_item(value)
    )
    select 1
    from demand
    full outer join assessment using (row_id)
    where demand.row_id is null
      or assessment.row_id is null
      or demand.required_quantity > 9007199254740991
      or demand.source_fingerprint_min is distinct from demand.source_fingerprint_max
      or assessment.source_fingerprint is distinct from demand.source_fingerprint_min
      or assessment.required_quantity is distinct from demand.required_quantity
      or assessment.gift_set_ids is distinct from demand.gift_set_ids
  ) then
    raise log
      'retailos_hamper_save_stage_done request_id=% stage=stock_composition_validation elapsed_ms=% result=mismatch',
      p_request_id,
      round((extract(epoch from (pg_catalog.clock_timestamp() - v_stock_validation_started_at)) * 1000)::numeric, 1);
    raise exception 'STOCK_ASSESSMENT_DOES_NOT_MATCH_COMPOSITION' using errcode = '22023';
  end if;

  raise log
    'retailos_hamper_save_stage_done request_id=% stage=stock_composition_validation elapsed_ms=% result=ok',
    p_request_id,
    round((extract(epoch from (pg_catalog.clock_timestamp() - v_stock_validation_started_at)) * 1000)::numeric, 1);

  if p_operation = 'create' then
    if p_context_id is not null or p_expected_revision is not null then
      raise exception 'CREATE_MUST_NOT_TARGET_EXISTING_CONTEXT' using errcode = '22023';
    end if;
    insert into public.hamper_contexts (
      customer_id, requested_hamper_quantity, budget_per_hamper, stock_evidence, created_by, updated_by
    ) values (
      v_customer_id,
      nullif(p_payload->>'requestedHamperQuantity','')::integer,
      nullif(p_payload->>'budgetPerHamper','')::bigint,
      v_evidence,
      v_actor_id,
      v_actor_id
    )
    returning * into v_context;
    v_context_id := v_context.id;
    v_before_revision := null;
    v_after_revision := v_context.revision;
  else
    if p_context_id is null or p_expected_revision is null or p_expected_revision < 1 then
      raise exception 'CONTEXT_TARGET_AND_REVISION_REQUIRED' using errcode = '22023';
    end if;
    select * into v_context
    from public.hamper_contexts c
    where c.id = p_context_id
    for update;
    if not found then
      raise exception 'CONTEXT_NOT_FOUND' using errcode = 'P0002';
    end if;
    if v_context.revision <> p_expected_revision then
      raise exception 'STALE_CONTEXT_REVISION' using errcode = '40001';
    end if;

    if p_operation = 'supplement' then
      if v_context.customer_id is null or v_customer_id is null
        or v_context.customer_id is distinct from v_customer_id then
        raise exception 'SUPPLEMENT_CUSTOMER_MISMATCH' using errcode = '22023';
      end if;
    elsif v_customer_id is distinct from v_context.customer_id then
      raise exception 'EDIT_CANNOT_CHANGE_CUSTOMER_ASSOCIATION' using errcode = '22023';
    end if;

    v_before_revision := v_context.revision;
    if p_operation = 'supplement' then
      -- Keep prior stock assessments as historical evidence for the existing
      -- configurations, then append the assessments for the incoming Gift Sets.
      v_merged_evidence := v_evidence || pg_catalog.jsonb_build_object(
        'assessments',
        (case
          when pg_catalog.jsonb_typeof(v_context.stock_evidence->'assessments') = 'array'
            then v_context.stock_evidence->'assessments'
          else '[]'::jsonb
        end) || coalesce(v_evidence->'assessments', '[]'::jsonb)
      );
    else
      v_merged_evidence := v_evidence;
    end if;

    update public.hamper_contexts
    set requested_hamper_quantity = case
          when p_operation = 'supplement' then requested_hamper_quantity
          else nullif(p_payload->>'requestedHamperQuantity','')::integer
        end,
        budget_per_hamper = case
          when p_operation = 'supplement' then budget_per_hamper
          else nullif(p_payload->>'budgetPerHamper','')::bigint
        end,
        stock_evidence = v_merged_evidence,
        revision = revision + 1,
        updated_by = v_actor_id,
        updated_at = now()
    where id = p_context_id
    returning * into v_context;
    v_context_id := v_context.id;
    v_after_revision := v_context.revision;

    if p_operation = 'edit' then
      delete from public.hamper_gift_sets gs where gs.context_id = v_context_id;
    end if;
  end if;

  v_gift_set_count := 0;
  v_gift_set_offset := 0;
  if p_operation = 'supplement' then
    select coalesce(max(gs.sort_order) + 1, 0)
    into v_gift_set_offset
    from public.hamper_gift_sets gs
    where gs.context_id = v_context_id;
  end if;
  for v_gift_set in
    select value from pg_catalog.jsonb_array_elements(p_payload->'giftSets')
  loop
    v_gift_set_id := coalesce(nullif(v_gift_set->>'id','')::uuid, gen_random_uuid());
    insert into public.hamper_gift_sets (
      id, context_id, name, physical_quantity, budget_override_per_hamper, sort_order
    ) values (
      v_gift_set_id,
      v_context_id,
      v_gift_set->>'name',
      (v_gift_set->>'physicalQuantity')::integer,
      nullif(v_gift_set->>'budgetOverridePerHamper','')::bigint,
      coalesce(nullif(v_gift_set->>'sortOrder','')::integer, v_gift_set_count) + v_gift_set_offset
    );
    if pg_catalog.jsonb_typeof(v_gift_set->'lines') is distinct from 'array'
      or pg_catalog.jsonb_array_length(v_gift_set->'lines') < 1 then
      raise exception 'GIFT_SET_PRODUCT_LINE_REQUIRED' using errcode = '22023';
    end if;
    v_line_count := 0;
    for v_line in
      select value from pg_catalog.jsonb_array_elements(v_gift_set->'lines')
    loop
      v_line_id := coalesce(nullif(v_line->>'id','')::uuid, gen_random_uuid());
      insert into public.hamper_product_lines (
        id, gift_set_id, catalog_row_id, source_fingerprint, goldcode, barcode,
        product_name, quantity_per_hamper, applied_unit_price, regular_unit_price,
        discount_percentage, raw_display_price, promotion_note, price_presentation,
        snapshot_release_id, snapshot_date
      ) values (
        v_line_id,
        v_gift_set_id,
        v_line->>'catalogRowId',
        v_line->>'sourceFingerprint',
        coalesce(v_line->>'goldcode',''),
        coalesce(v_line->>'barcode',''),
        v_line->>'productName',
        (v_line->>'quantityPerHamper')::integer,
        (v_line->>'appliedUnitPrice')::bigint,
        nullif(v_line->>'regularUnitPrice','')::bigint,
        nullif(v_line->>'discountPercentage','')::numeric,
        v_line->>'rawDisplayPrice',
        nullif(v_line->>'promotionNote',''),
        coalesce(v_line->>'pricePresentation','single'),
        v_evidence->>'snapshotReleaseId',
        (v_evidence->>'snapshotDate')::date
      );
      v_line_count := v_line_count + 1;
    end loop;
    if v_line_count < 1 then
      raise exception 'GIFT_SET_PRODUCT_LINE_REQUIRED' using errcode = '22023';
    end if;
    v_gift_set_count := v_gift_set_count + 1;
  end loop;

  insert into private.hamper_audit_log (
    actor_user_id, operation, aggregate_type, aggregate_id,
    before_revision, after_revision, request_id
  ) values (
    v_actor_id, p_operation, 'context', v_context_id,
    v_before_revision, v_after_revision, p_request_id
  );

  v_result := pg_catalog.jsonb_build_object(
    'contextId', v_context_id,
    'revision', v_after_revision,
    'operation', p_operation,
    'requestId', p_request_id,
    'customerId', v_context.customer_id,
    'committedAt', now(),
    'replayed', false
  );
  update private.hamper_mutations
  set result = v_result
  where actor_user_id = v_actor_id and request_id = p_request_id;
  return v_result;
end;
$function$;
