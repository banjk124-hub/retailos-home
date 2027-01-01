# Hamper Save & Realtime Runtime Architecture

Status: implementation target for DEV; device acceptance is still required.

## 1. Actual request topology

### Save

`PWA (supabase-js, authenticated JWT)`
→ `Supabase PostgREST /rpc/save_hamper_context`
→ `public.save_hamper_context` (SECURITY DEFINER boundary)
→ `private.save_hamper_context_impl`
→ one PostgreSQL transaction:
- validate actor and command;
- claim actor-scoped idempotency key;
- validate stock evidence and composition;
- lock the target Context/revision for Edit or Supplement;
- write Customer (when requested), Context, Gift Sets, Product Lines and audit row;
- insert a private Realtime Broadcast message through the Context trigger;
- return receipt and authoritative Context snapshot.

The Save request is direct to the Supabase project API. Neither Cloudflare Worker is on this request path. The PWA does not call a Hamper-specific Cloudflare Worker and does not use D1 for Hamper transactions.

The new wrapper returns `receipt + context` in the same RPC response. The private idempotency ledger continues to store only the minimal receipt; it does not duplicate the Context snapshot or store Customer PII. A Customer profile read-back is retained only for a replayed request that creates a Customer, because Customer PII is deliberately excluded from the idempotency payload hash.

## 2. Realtime topology

`PostgreSQL Context INSERT/UPDATE/DELETE trigger`
→ `realtime.send(..., 'retailos:hamper:store:v1', true)`
→ transactional row in `realtime.messages`
→ Supabase Realtime logical replication / Broadcast
→ authenticated private WebSocket channel
→ PWA receives only `event_type, event_id, context_id, revision`
→ `get_hamper_picked_context(context_id)`
→ one authoritative Context entry is upserted/removed in IndexedDB and React state.

The trigger is an AFTER ROW trigger, not a PostgreSQL deferred AFTER COMMIT trigger. Its Broadcast row is written inside the same transaction. Realtime logical replication can publish that row only after the transaction commits, so clients must not observe an uncommitted Context. The trigger name `hamper_context_invalidation_after_commit` is historical naming; it must not be interpreted as a separate post-commit worker.

The live DEV definition of `realtime.send(jsonb,text,text,boolean)` has its own `EXCEPTION WHEN OTHERS` handler: it logs `WarnSendingBroadcastMessage` and does not rethrow ordinary Broadcast insert failures. Therefore a missing daily message partition or ordinary Broadcast insert error is not expected to roll back the Hamper business transaction. `QUERY_CANCELED` and assertion failures are not covered by PL/pgSQL `OTHERS`, but there is no evidence of either on the current Realtime path.

The same live function also injects a top-level `id` into the Broadcast payload when the caller does not provide one. The previous PWA parser required exactly four keys (`context_id,event_id,event_type,revision`) and therefore rejected Supabase's valid five-key envelope as malformed. The parser now accepts the Supabase-injected `id` (and the four-key legacy shape), while rejecting any other unexpected field. A contract test exercises both shapes.

The client channel and database send both use `private: true`, and DEV has a `SELECT` RLS policy on `realtime.messages` restricted to active operational employees and the exact Hamper topic. The Dashboard-level Realtime setting `Allow public access` must also be disabled to enforce private-only channels globally. That tenant toggle is not exposed by the database introspection available here, so it remains a pre-production Dashboard verification item; the per-channel flag and RLS policy alone do not prove the global toggle is off.

Events are invalidation pointers, not business data. Clients never patch prices, quantities or Customer fields from the event payload. Normal updates fetch only the changed Context; closing the Display overlay no longer triggers a redundant full-list request. On initial subscription, reconnect, foreground resume, malformed event, failed single-Context fetch, or explicit lifecycle recovery, the client performs a full `get_hamper_picked_list` catch-up to close missed-event gaps.

## 3. Cloudflare responsibilities

DEV account currently has two Workers:

- `retailos-auth-dev`: identity/session/authentication support.
- `retailos-data-dev`: snapshot/data distribution, including the R2/SnapshotHub path.

The Hamper Save and Hamper Realtime paths are Supabase-native. Do not insert a Worker proxy between PWA and Supabase RPC merely to claim lower latency; that adds another hop and does not remove PostgreSQL execution time.

Cloudflare Hyperdrive is not currently required for this browser-to-PostgREST design. It is relevant only if a future Cloudflare Worker itself opens direct PostgreSQL connections. It would then provide connection pooling/connection reuse, not make a slow SQL expression fast. Any future Worker must not become a second write authority beside the Supabase RPC.

Worker logs/traces are currently disabled in the inspected DEV Worker configurations. This limits diagnostics for Auth/Data Worker paths, but it does not explain Hamper Save latency because those Workers are not on the Save path. Enabling Worker observability should be a separate cost/privacy decision.

The DEV Realtime service logs show the `supabase_realtime_messages_publication` / `supabase_realtime_messages_replication_slot` WAL stream and daily `realtime.messages` partitions. No `WarnSendingBroadcastMessage` warning was found. The topic currently has zero persisted Hamper messages, which is consistent with the absence of a successful Context mutation; this is infrastructure evidence, not proof of an end-to-end device delivery.

## 4. Supabase configuration observed in DEV

- PostgreSQL project region: `ap-northeast-1` (Tokyo).
- Realtime service region observed in its service topology: `ap-southeast-1` (Singapore).
- PostgREST connection pool maximum observed: 10.
- Database `statement_timeout`: 120 seconds.
- `authenticator` and `authenticated` role `statement_timeout`: 8 seconds.
- `authenticator` role `lock_timeout`: 8 seconds.
- `log_lock_waits`: enabled.
- `log_min_duration_statement`: disabled (`-1`).

The role-level 8-second timeout is the effective ceiling for authenticated RPC work. Do not increase it to hide a slow operation. A normal small Hamper Save must complete well below that limit.

The observed PostgreSQL error was SQLSTATE `57014` in the stock/composition validation expression inside `private.save_hamper_context_impl`. This identifies the statement being cancelled; it does not by itself prove lock contention. The representative 8-Gift-Set / 64-Product-Line validation plan completed in approximately 6.4 ms, so that synthetic probe is not a reproduction of the failed device payload.

## 5. Diagnostics added to the Save boundary

The Save wrapper now:
- sets transaction-local `application_name = retailos-hamper-save:<requestId>`;
- emits a preflight log containing request ID, payload byte length, Gift Set count, Product Line count, stock-assessment count, Gift Set reference count and whether a Customer draft is present;
- emits a start/done pair around the exact stock/composition validation expression implicated by SQLSTATE `57014`, with its elapsed milliseconds and outcome;
- emits a completion log with database-side total milliseconds and resulting revision;
- emits bounded `RAISE WARNING` diagnostic events because the linked Supabase role cannot set function-local `log_min_messages`; the messages contain request IDs and cardinalities only, never Customer PII or product payload values;
- never logs Customer name/phone, product names, barcodes, prices or payload contents.

Client telemetry records RPC round-trip milliseconds, optional replay-only Customer verification milliseconds, total milliseconds, operation, request ID and row counts. This separates browser/network time from database-side time.

During a controlled Save reproduction, inspect the live PostgreSQL backend with:

```sql
select
  a.pid, a.application_name, a.state, a.wait_event_type, a.wait_event,
  pg_catalog.pg_blocking_pids(a.pid) as blocking_pids,
  round(extract(epoch from now() - a.query_start) * 1000, 1) as query_ms,
  round(extract(epoch from now() - a.xact_start) * 1000, 1) as transaction_ms,
  left(a.query, 500) as query
from pg_stat_activity a
where a.application_name like 'retailos-hamper-save:%';
```

Interpretation:
- `wait_event_type = 'Lock'`: inspect `pg_blocking_pids(pid)` and the blocker transaction.
- `state = 'active'` with no lock wait and increasing `query_ms`: SQL/CPU/query-plan or payload-cardinality problem.
- no matching backend while the browser waits: investigate PostgREST pool queue, gateway/network and client request lifecycle.
- database completion fast but browser RPC slow: investigate network path/region and API gateway, not the SQL transaction.

## 6. Latency acceptance (targets, not yet measured)

Measure at least 30 successful Save operations and 30 two-device invalidations on the deployed DEV build, over representative Wi-Fi and mobile networks. Report p50/p95, not a single best-case sample.

Initial acceptance targets:
- database transaction: p95 below 100 ms for the normal Hamper composition envelope;
- Save RPC round-trip from Vietnam: p95 below 500 ms on a stable network;
- Broadcast callback after commit: p95 below 500 ms;
- authoritative second-device convergence: p95 below 1 second.

Any operation taking seconds is a failure to investigate, not an acceptable timeout budget. Do not claim zero latency; network transport and device rendering are measurable, non-zero stages.

## 7. Rollout order

1. Merge code and migration only after exact-head CI and PostgreSQL contract tests pass.
2. Apply the migration to DEV and deploy the DEV PWA.
3. Run one real Save from iPhone while sampling the tagged PostgreSQL backend and collecting the matching preflight/error/completion logs.
4. Run two-device create/edit/supplement/delete tests; verify commit → Broadcast → one-Context fetch → IndexedDB/UI convergence.
5. Test offline/reconnect and missed-event catch-up.
6. Only after DEV acceptance, plan the separate production migration and deployment.

No production Cloudflare or Supabase settings are changed by this implementation.
