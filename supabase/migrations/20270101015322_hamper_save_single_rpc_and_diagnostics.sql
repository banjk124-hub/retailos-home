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
as $function$
declare
  v_started_at timestamptz := pg_catalog.clock_timestamp();
  v_receipt jsonb;
  v_context jsonb;
begin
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
    'retailos_hamper_save_done request_id=% total_ms=% context_revision=%',
    p_request_id,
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
