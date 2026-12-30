-- Test-only approximation of the R4 private Broadcast authorization contract.
-- It does not create or modify Supabase's protected realtime schema.
CREATE ROLE authenticated NOLOGIN;
CREATE ROLE anon NOLOGIN;

CREATE SCHEMA auth;
CREATE SCHEMA private;
CREATE SCHEMA realtime;

CREATE FUNCTION auth.uid() RETURNS uuid
LANGUAGE sql STABLE
AS $$
  SELECT NULLIF(current_setting('request.jwt.claim.sub', true), '')::uuid
$$;

CREATE FUNCTION private.retailos_can_access_operational_data() RETURNS boolean
LANGUAGE sql STABLE
AS $$
  SELECT auth.uid() IS NOT NULL
     AND current_setting('app.session_live', true) = 'true'
$$;

CREATE TABLE realtime.messages (
  id bigserial PRIMARY KEY,
  topic text NOT NULL,
  extension text NOT NULL,
  payload jsonb NOT NULL
);
ALTER TABLE realtime.messages ENABLE ROW LEVEL SECURITY;

CREATE POLICY hamper_receive_private_broadcast
ON realtime.messages
FOR SELECT TO authenticated, anon
USING (
  (SELECT private.retailos_can_access_operational_data())
  AND extension = 'broadcast'
  AND (
    topic = 'retailos:hamper:store:v1'
    OR topic ~ '^retailos:hamper:context:[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
  )
);

GRANT USAGE ON SCHEMA realtime, private TO authenticated, anon;
GRANT SELECT ON realtime.messages TO authenticated, anon;
GRANT EXECUTE ON FUNCTION private.retailos_can_access_operational_data() TO authenticated, anon;

INSERT INTO realtime.messages(topic, extension, payload) VALUES
 ('retailos:hamper:store:v1','broadcast',
  '{"event_type":"context.changed","event_id":"e1","context_id":"00000000-0000-0000-0000-000000000001","revision":2}'),
 ('retailos:hamper:context:00000000-0000-0000-0000-000000000001','broadcast',
  '{"event_type":"context.changed","event_id":"e2","context_id":"00000000-0000-0000-0000-000000000001","revision":2}'),
 ('retailos:hamper:store:v1','presence',
  '{"event_type":"presence","employee":"not-for-hamper"}'),
 ('other:domain:private','broadcast',
  '{"event_type":"other.domain"}');

CREATE OR REPLACE FUNCTION public.assert_true(p_ok boolean, p_message text)
RETURNS void LANGUAGE plpgsql AS $$
BEGIN
 IF NOT p_ok THEN RAISE EXCEPTION 'ASSERTION_FAILED: %', p_message; END IF;
END $$;

-- Authenticated live employee receives only allowed private Broadcast topics.
SET ROLE authenticated;
SELECT set_config('request.jwt.claim.sub','10000000-0000-0000-0000-000000000001',false);
SELECT set_config('app.session_live','true',false);
SELECT public.assert_true((SELECT count(*)=2 FROM realtime.messages),
 'active employee can read only store/context Broadcast topics');
SELECT public.assert_true((SELECT bool_and(
  payload ? 'event_type'
  AND payload ? 'event_id'
  AND payload ? 'context_id'
  AND payload ? 'revision'
  AND jsonb_object_length(payload)=4
) FROM realtime.messages),
 'Broadcast payload contains only the minimal non-PII allowlist');
SELECT public.assert_true((SELECT count(*)=0 FROM realtime.messages WHERE extension <> 'broadcast'),
 'Presence and non-Broadcast extensions are not exposed');
RESET ROLE;

-- Invalid/revoked session receives no messages.
SET ROLE authenticated;
SELECT set_config('request.jwt.claim.sub','10000000-0000-0000-0000-000000000001',false);
SELECT set_config('app.session_live','false',false);
SELECT public.assert_true((SELECT count(*)=0 FROM realtime.messages),
 'inactive session receives no Broadcast');
RESET ROLE;

-- Anonymous caller receives no messages even if a UUID-like claim is supplied.
SET ROLE anon;
SELECT set_config('request.jwt.claim.sub','10000000-0000-0000-0000-000000000001',false);
SELECT set_config('app.session_live','true',false);
SELECT public.assert_true((SELECT count(*)=0 FROM realtime.messages),
 'anonymous role receives no Broadcast');
RESET ROLE;

-- No authenticated client INSERT policy/grant: clients cannot publish forged invalidations.
SET ROLE authenticated;
DO $$
BEGIN
 BEGIN
  INSERT INTO realtime.messages(topic,extension,payload)
  VALUES ('retailos:hamper:store:v1','broadcast','{"event_type":"forged"}');
  RAISE EXCEPTION 'expected client insert denial';
 EXCEPTION WHEN insufficient_privilege THEN
  NULL;
 END;
END $$;
RESET ROLE;

-- Database-originated Broadcast row is transactional: rollback emits nothing.
BEGIN;
INSERT INTO realtime.messages(topic,extension,payload)
VALUES ('retailos:hamper:store:v1','broadcast',
 '{"event_type":"context.changed","event_id":"rolled-back","context_id":"00000000-0000-0000-0000-000000000001","revision":3}');
ROLLBACK;
SELECT public.assert_true(NOT EXISTS(SELECT 1 FROM realtime.messages
 WHERE payload->>'event_id'='rolled-back'),
 'rolled-back transaction leaves no Broadcast row');

BEGIN;
INSERT INTO realtime.messages(topic,extension,payload)
VALUES ('retailos:hamper:store:v1','broadcast',
 '{"event_type":"context.changed","event_id":"committed","context_id":"00000000-0000-0000-0000-000000000001","revision":3}');
COMMIT;
SELECT public.assert_true(EXISTS(SELECT 1 FROM realtime.messages
 WHERE payload->>'event_id'='committed'),
 'committed transaction makes invalidation row visible');
