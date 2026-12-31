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


-- Lifecycle scope proof: optional association, detach, foreign supplement rejection,
-- single-Gift-Set deletion and Customer cascade. All rows are fixture-only.
CREATE TABLE customers (
  id uuid PRIMARY KEY,
  display_label text NOT NULL
);
ALTER TABLE contexts
  ADD CONSTRAINT contexts_customer_fk
  FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE CASCADE;

INSERT INTO customers(id, display_label)
VALUES
 ('20000000-0000-0000-0000-000000000001','fixture-customer-a'),
 ('20000000-0000-0000-0000-000000000002','fixture-customer-b');

INSERT INTO contexts(id, revision, customer_id)
VALUES
 ('00000000-0000-0000-0000-000000000006',0,'20000000-0000-0000-0000-000000000001'),
 ('00000000-0000-0000-0000-000000000007',0,'20000000-0000-0000-0000-000000000001'),
 ('00000000-0000-0000-0000-000000000008',0,'20000000-0000-0000-0000-000000000001');

INSERT INTO gift_sets(context_id,label)
VALUES
 ('00000000-0000-0000-0000-000000000006','detach-keep-a'),
 ('00000000-0000-0000-0000-000000000006','detach-keep-b'),
 ('00000000-0000-0000-0000-000000000007','cascade-a'),
 ('00000000-0000-0000-0000-000000000008','cascade-b');

INSERT INTO product_lines(gift_set_id,sku,quantity)
SELECT id, 'LIFECYCLE-SKU', 1 FROM gift_sets
WHERE context_id IN (
 '00000000-0000-0000-0000-000000000006',
 '00000000-0000-0000-0000-000000000007',
 '00000000-0000-0000-0000-000000000008'
);

-- Foreign Customer supplement must be rejected before any child mutation.
CREATE OR REPLACE FUNCTION assert_supplement_customer(p_context uuid, p_customer uuid)
RETURNS void LANGUAGE plpgsql
SET search_path = hamper_r4_test, pg_temp
AS $function$
DECLARE current_customer uuid;
BEGIN
 SELECT customer_id INTO current_customer FROM contexts WHERE id=p_context AND deleted_at IS NULL;
 IF NOT FOUND OR current_customer IS DISTINCT FROM p_customer THEN
   RAISE EXCEPTION 'FOREIGN_CUSTOMER_SUPPLEMENT';
 END IF;
END $function$;

DO $block$
DECLARE before_children bigint;
BEGIN
 SELECT count(*) INTO before_children FROM gift_sets;
 BEGIN
  PERFORM assert_supplement_customer(
   '00000000-0000-0000-0000-000000000007',
   '20000000-0000-0000-0000-000000000002'
  );
  RAISE EXCEPTION 'expected foreign Customer rejection';
 EXCEPTION WHEN raise_exception THEN
  IF SQLERRM <> 'FOREIGN_CUSTOMER_SUPPLEMENT' THEN RAISE; END IF;
 END;
 PERFORM assert_true((SELECT revision=0 FROM contexts WHERE id='00000000-0000-0000-0000-000000000007'),
   'foreign Customer supplement leaves revision unchanged');
 PERFORM assert_true((SELECT count(*)=before_children FROM gift_sets),
   'foreign Customer supplement leaves children unchanged');
END $block$;

-- Detach increments Context revision but preserves every Gift Set/Product Line.
UPDATE contexts SET customer_id=NULL, revision=revision+1
WHERE id='00000000-0000-0000-0000-000000000006' AND revision=0;
SELECT assert_true((SELECT customer_id IS NULL AND revision=1 FROM contexts
 WHERE id='00000000-0000-0000-0000-000000000006'),'detach clears association and increments revision');
SELECT assert_true((SELECT count(*)=2 FROM gift_sets
 WHERE context_id='00000000-0000-0000-0000-000000000006'),'detach preserves Gift Sets');
SELECT assert_true((SELECT count(*)=2 FROM product_lines pl JOIN gift_sets gs ON gs.id=pl.gift_set_id
 WHERE gs.context_id='00000000-0000-0000-0000-000000000006'),'detach preserves Product Lines');

-- Delete exactly one Gift Set; sibling and its Product Line remain.
DO $$
DECLARE selected_id bigint; sibling_id bigint;
BEGIN
 SELECT min(id), max(id) INTO selected_id, sibling_id FROM gift_sets
 WHERE context_id='00000000-0000-0000-0000-000000000006';
 DELETE FROM gift_sets WHERE id=selected_id;
 UPDATE contexts SET revision=revision+1
 WHERE id='00000000-0000-0000-0000-000000000006' AND revision=1;
 PERFORM assert_true((SELECT count(*)=1 FROM gift_sets
  WHERE context_id='00000000-0000-0000-0000-000000000006'),'single delete preserves sibling');
 PERFORM assert_true(EXISTS(SELECT 1 FROM gift_sets WHERE id=sibling_id),'sibling identity remains');
 PERFORM assert_true((SELECT count(*)=1 FROM product_lines pl JOIN gift_sets gs ON gs.id=pl.gift_set_id
  WHERE gs.context_id='00000000-0000-0000-0000-000000000006'),'sibling Product Line remains');
END $$;

-- Customer cascade removes only that Customer's dependent Contexts and children.
DELETE FROM customers WHERE id='20000000-0000-0000-0000-000000000001';
SELECT assert_true(NOT EXISTS(SELECT 1 FROM contexts
 WHERE id IN ('00000000-0000-0000-0000-000000000007','00000000-0000-0000-0000-000000000008')),
 'Customer cascade removes dependent Contexts');
SELECT assert_true(NOT EXISTS(SELECT 1 FROM gift_sets
 WHERE context_id IN ('00000000-0000-0000-0000-000000000007','00000000-0000-0000-0000-000000000008')),
 'Customer cascade removes dependent Gift Sets');
SELECT assert_true(EXISTS(SELECT 1 FROM customers
 WHERE id='20000000-0000-0000-0000-000000000002'),'unrelated Customer remains');

-- Deleted target is rejected without child writes.
UPDATE contexts SET deleted_at=clock_timestamp()
WHERE id='00000000-0000-0000-0000-000000000005';
DO $$
DECLARE before_children bigint;
BEGIN
 SELECT count(*) INTO before_children FROM gift_sets;
 BEGIN
  PERFORM apply_context_mutation(
   '10000000-0000-0000-0000-000000000001','deleted-target','create',
   '00000000-0000-0000-0000-000000000005',0,'deleted-hash'
  );
  RAISE EXCEPTION 'expected deleted target conflict';
 EXCEPTION WHEN raise_exception THEN
  IF SQLERRM <> 'STALE_OR_DELETED_CONTEXT' THEN RAISE; END IF;
 END;
 PERFORM assert_true((SELECT count(*)=before_children FROM gift_sets),
   'deleted target has no child writes');
END $$;
