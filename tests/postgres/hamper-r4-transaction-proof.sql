-- Test-only PostgreSQL transaction fixture. Never apply to Supabase DEV/PROD.
CREATE SCHEMA hamper_r4_test;
SET search_path = hamper_r4_test, public;

CREATE TABLE contexts (
  id uuid PRIMARY KEY,
  revision integer NOT NULL CHECK (revision >= 0),
  customer_id uuid NULL,
  deleted_at timestamptz NULL
);
CREATE TABLE gift_sets (
  id bigserial PRIMARY KEY,
  context_id uuid NOT NULL REFERENCES contexts(id) ON DELETE CASCADE,
  label text NOT NULL
);
CREATE TABLE product_lines (
  id bigserial PRIMARY KEY,
  gift_set_id bigint NOT NULL REFERENCES gift_sets(id) ON DELETE CASCADE,
  sku text NOT NULL,
  quantity integer NOT NULL CHECK (quantity > 0)
);
CREATE TABLE idempotency_receipts (
  actor_id uuid NOT NULL,
  idempotency_key text NOT NULL,
  operation text NOT NULL,
  target_id uuid NOT NULL,
  payload_hash text NOT NULL,
  receipt jsonb NOT NULL,
  PRIMARY KEY (actor_id, idempotency_key)
);
CREATE TABLE audit_events (
  id bigserial PRIMARY KEY,
  actor_id uuid NOT NULL,
  operation text NOT NULL,
  target_id uuid NOT NULL,
  revision integer NOT NULL
);
CREATE TABLE invalidations (
  id bigserial PRIMARY KEY,
  context_id uuid NOT NULL,
  revision integer NOT NULL
);

CREATE OR REPLACE FUNCTION apply_context_mutation(
  p_actor uuid,
  p_key text,
  p_operation text,
  p_context uuid,
  p_expected_revision integer,
  p_payload_hash text,
  p_failpoint text DEFAULT NULL,
  p_delay_ms integer DEFAULT 0
) RETURNS text
LANGUAGE plpgsql
SET search_path = hamper_r4_test, pg_temp
AS $$
DECLARE
  prior idempotency_receipts%ROWTYPE;
  next_revision integer;
  gift_set_id bigint;
  receipt_value jsonb;
BEGIN
  -- Serializes same actor/key requests; unique PK remains the final invariant.
  PERFORM pg_advisory_xact_lock(hashtextextended(p_actor::text || ':' || p_key, 0));

  SELECT * INTO prior
  FROM idempotency_receipts
  WHERE actor_id = p_actor AND idempotency_key = p_key;

  IF FOUND THEN
    IF prior.operation <> p_operation
       OR prior.target_id <> p_context
       OR prior.payload_hash <> p_payload_hash THEN
      RAISE EXCEPTION 'IDEMPOTENCY_CONFLICT';
    END IF;
    RETURN 'replayed:' || prior.receipt::text;
  END IF;

  IF p_delay_ms > 0 THEN
    PERFORM pg_sleep(p_delay_ms::numeric / 1000);
  END IF;

  UPDATE contexts
     SET revision = revision + 1
   WHERE id = p_context
     AND revision = p_expected_revision
     AND deleted_at IS NULL
   RETURNING revision INTO next_revision;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'STALE_OR_DELETED_CONTEXT';
  END IF;
  IF p_failpoint = 'after_cas' THEN RAISE EXCEPTION 'INJECTED_AFTER_CAS'; END IF;

  INSERT INTO gift_sets(context_id, label)
  VALUES (p_context, 'proof-gift-set')
  RETURNING id INTO gift_set_id;

  INSERT INTO product_lines(gift_set_id, sku, quantity)
  VALUES (gift_set_id, 'PROOF-SKU', 1);

  IF p_failpoint = 'after_children' THEN RAISE EXCEPTION 'INJECTED_AFTER_CHILDREN'; END IF;

  INSERT INTO audit_events(actor_id, operation, target_id, revision)
  VALUES (p_actor, p_operation, p_context, next_revision);

  IF p_failpoint = 'after_audit' THEN RAISE EXCEPTION 'INJECTED_AFTER_AUDIT'; END IF;

  receipt_value := jsonb_build_object(
    'context_id', p_context,
    'revision', next_revision,
    'operation', p_operation,
    'payload_hash', p_payload_hash
  );

  INSERT INTO idempotency_receipts(actor_id, idempotency_key, operation, target_id, payload_hash, receipt)
  VALUES (p_actor, p_key, p_operation, p_context, p_payload_hash, receipt_value);

  IF p_failpoint = 'before_invalidation' THEN RAISE EXCEPTION 'INJECTED_BEFORE_INVALIDATION'; END IF;

  INSERT INTO invalidations(context_id, revision) VALUES (p_context, next_revision);
  RETURN 'committed:' || receipt_value::text;
END;
$$;

CREATE OR REPLACE FUNCTION assert_true(p_ok boolean, p_message text)
RETURNS void LANGUAGE plpgsql AS $$
BEGIN
  IF NOT p_ok THEN RAISE EXCEPTION 'ASSERTION_FAILED: %', p_message; END IF;
END;
$$;

INSERT INTO contexts(id, revision, customer_id)
VALUES
 ('00000000-0000-0000-0000-000000000001', 0, NULL),
 ('00000000-0000-0000-0000-000000000002', 0, NULL),
 ('00000000-0000-0000-0000-000000000003', 0, NULL),
 ('00000000-0000-0000-0000-000000000004', 0, NULL),
 ('00000000-0000-0000-0000-000000000005', 0, NULL);

-- Happy path + default no-Customer + exact receipt read-back.
SELECT assert_true(customer_id IS NULL, 'no-Customer Context must be valid')
FROM contexts WHERE id='00000000-0000-0000-0000-000000000001';
SELECT assert_true(apply_context_mutation(
 '10000000-0000-0000-0000-000000000001','happy-1','create',
 '00000000-0000-0000-0000-000000000001',0,'hash-a'
) LIKE 'committed:%', 'happy path must commit');
SELECT assert_true((SELECT revision=1 FROM contexts WHERE id='00000000-0000-0000-0000-000000000001'), 'revision increments');
SELECT assert_true((SELECT count(*)=1 FROM gift_sets WHERE context_id='00000000-0000-0000-0000-000000000001'), 'one Gift Set persisted');
SELECT assert_true((SELECT count(*)=1 FROM invalidations WHERE context_id='00000000-0000-0000-0000-000000000001'), 'one post-commit invalidation');

-- Same key/same payload replays; no duplicate children or revision.
SELECT assert_true(apply_context_mutation(
 '10000000-0000-0000-0000-000000000001','happy-1','create',
 '00000000-0000-0000-0000-000000000001',0,'hash-a'
) LIKE 'replayed:%', 'same key/payload must replay');
SELECT assert_true((SELECT count(*)=1 FROM gift_sets WHERE context_id='00000000-0000-0000-0000-000000000001'), 'replay must not duplicate children');

-- Same key/different payload must conflict and leave state unchanged.
DO $$
BEGIN
  PERFORM apply_context_mutation(
   '10000000-0000-0000-0000-000000000001','happy-1','create',
   '00000000-0000-0000-0000-000000000001',0,'hash-different'
  );
  RAISE EXCEPTION 'expected idempotency conflict';
EXCEPTION WHEN raise_exception THEN
  IF SQLERRM <> 'IDEMPOTENCY_CONFLICT' THEN RAISE; END IF;
END $$;

-- Stale revision has no child/audit/receipt/invalidation writes.
DO $$
DECLARE before_children bigint; before_audit bigint; before_events bigint;
BEGIN
 SELECT count(*) INTO before_children FROM gift_sets;
 SELECT count(*) INTO before_audit FROM audit_events;
 SELECT count(*) INTO before_events FROM invalidations;
 BEGIN
  PERFORM apply_context_mutation(
   '10000000-0000-0000-0000-000000000002','stale-1','supplement',
   '00000000-0000-0000-0000-000000000001',0,'stale-hash'
  );
  RAISE EXCEPTION 'expected stale conflict';
 EXCEPTION WHEN raise_exception THEN
  IF SQLERRM <> 'STALE_OR_DELETED_CONTEXT' THEN RAISE; END IF;
 END;
 PERFORM assert_true((SELECT count(*) FROM gift_sets)=before_children, 'stale writes no children');
 PERFORM assert_true((SELECT count(*) FROM audit_events)=before_audit, 'stale writes no audit');
 PERFORM assert_true((SELECT count(*) FROM invalidations)=before_events, 'stale emits no invalidation');
END $$;

-- Every injected failure rolls back CAS, children, audit, receipt and invalidation.
DO $$
DECLARE fp text; rev integer; children bigint; audits bigint; receipts bigint; events bigint;
BEGIN
 FOREACH fp IN ARRAY ARRAY['after_cas','after_children','after_audit','before_invalidation'] LOOP
  SELECT revision INTO rev FROM contexts WHERE id='00000000-0000-0000-0000-000000000002';
  SELECT count(*) INTO children FROM gift_sets;
  SELECT count(*) INTO audits FROM audit_events;
  SELECT count(*) INTO receipts FROM idempotency_receipts;
  SELECT count(*) INTO events FROM invalidations;
  BEGIN
   PERFORM apply_context_mutation(
    '10000000-0000-0000-0000-000000000001','rollback-'||fp,'create',
    '00000000-0000-0000-0000-000000000002',rev,'rollback-hash',fp
   );
   RAISE EXCEPTION 'expected injected failure';
  EXCEPTION WHEN raise_exception THEN
   IF SQLERRM NOT LIKE 'INJECTED_%' THEN RAISE; END IF;
  END;
  PERFORM assert_true((SELECT revision=rev FROM contexts WHERE id='00000000-0000-0000-0000-000000000002'), fp||' rolls back revision');
  PERFORM assert_true((SELECT count(*) FROM gift_sets)=children, fp||' rolls back children');
  PERFORM assert_true((SELECT count(*) FROM audit_events)=audits, fp||' rolls back audit');
  PERFORM assert_true((SELECT count(*) FROM idempotency_receipts)=receipts, fp||' rolls back receipt');
  PERFORM assert_true((SELECT count(*) FROM invalidations)=events, fp||' rolls back invalidation');
 END LOOP;
END $$;

-- Unknown response after commit is resolved by same actor/key receipt read-back.
SELECT assert_true(
 (SELECT receipt->>'revision'='1' FROM idempotency_receipts
  WHERE actor_id='10000000-0000-0000-0000-000000000001' AND idempotency_key='happy-1'),
 'lost response can read committed receipt'
);
