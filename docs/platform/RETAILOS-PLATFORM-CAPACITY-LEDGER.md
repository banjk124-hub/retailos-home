# RetailOS Platform Capacity Ledger

**Snapshot:** 2026-12-30 15:08 UTC (22:08 ICT)  
**Measurement windows:** 24-hour snapshot: 2026-12-29 15:08 UTC through 2026-12-30 15:08 UTC; longer-range query window: 2026-11-30 15:08 UTC through 2026-12-30 15:08 UTC (available Worker events begin 2026-12-12, and R2 events begin 2026-12-08)  
**Status:** Shared platform baseline captured; R4E is not accepted.  
**Scope:** The whole RetailOS application, all existing modules, shared services and future modules. This is not a Hamper quota or feature allocation.

## 1. Binding ownership and accounting rule

Provider quotas are shared resource pools at their published accounting scope. RetailOS owns one consolidated budget per resource. Inventory, Price & Cost, Promotions, Stocktake, Seasonal/Hamper, identity, snapshot distribution, reporting and future modules draw from the same applicable pool. No module inherits the unused balance of a provider quota, and no module may treat another module's forecast allocation as available capacity.

Keep these concepts separate:

1. **Published provider ceiling** — hard technical limit and accounting scope.
2. **Observed platform baseline** — measured existing use by all deployed RetailOS services.
3. **Module forecast/allocation** — incremental demand for each feature and operation class.
4. **Unallocated reserve** — capacity deliberately held for future modules, seasonality, retries and recovery.

A missing measurement or forecast is **UNMEASURED**, never zero. A module allocation is an internal planning slice, not additional provider quota.

## 2. Platform-wide governance thresholds

Apply these thresholds to aggregate consumption, after adding existing baseline and every approved module forecast:

- **≤70%:** normal planning target.
- **>70% to 85%:** warning band; require owner-visible forecast and optimization plan before increasing workload.
- **>85% to provider ceiling:** throttle non-essential growth, optional background refresh, non-critical Broadcast and analytics. Preserve authentication, authoritative business commits and recovery.
- **At the hard ceiling:** fail safely, preserve local work, show stale/degraded state where relevant, and never silently upgrade or shift cost to another provider.
- Keep at least **15% unallocated platform reserve**. The 70–85% band is not an ordinary feature budget.

For per-invocation limits, apply the same percentage to the hard per-invocation ceiling: Cloudflare Workers CPU planning target ≤7 ms and warning threshold 8.5 ms against the 10 ms Free limit. A request above 8.5 ms is a performance risk even if the account-wide request count is low.

## 3. Published shared resource envelope

The figures below are published Free-tier ceilings checked on 2026-12-30. They are technical baselines, not account-plan inspection and not allocations for Hamper.

| Provider resource | Published ceiling | RetailOS 70% target | Scope / unit |
|---|---:|---:|---|
| Supabase database size | 500 MB | 350 MB | Per project |
| Supabase physical database disk | 2 GB | 1.4 GB | Per project; separate from DB-size quota |
| Supabase egress | 5 GB | 3.5 GB | Monthly, per organization shared by its projects |
| Supabase Realtime messages | 2,000,000 | 1,400,000 | Monthly, per organization; one send plus each receiving subscriber |
| Supabase peak Realtime connections | 200 | 140 | Concurrent clients per project |
| Supabase Storage | 1 GB | 700 MB | Shared monthly organization allowance |
| Supabase MAU | 50,000 | 35,000 | Monthly active users per organization |
| Supabase Edge Function invocations | 500,000 | 350,000 | Monthly per organization; only relevant if a module deploys Edge Functions |
| Cloudflare Workers requests | 100,000 | 70,000 | Per account per day, across all Workers |
| Cloudflare Workers CPU | 10 ms | 7 ms | Per invocation; not a monthly pool |
| Cloudflare Workers subrequests | 50 | 35 | Per invocation |
| Cloudflare Workers memory | 128 MB | 89.6 MB | Per isolate; not a per-invocation pool |
| Cloudflare R2 Standard storage | 10 GB-month | 7 GB-month | Account-wide Standard storage |
| Cloudflare R2 Class A operations | 1,000,000 | 700,000 | Monthly, account-wide |
| Cloudflare R2 Class B operations | 10,000,000 | 7,000,000 | Monthly, account-wide |
| Cloudflare R2 egress | Free | N/A | Published free egress; still measure delivery volume and request operations |

Provider documentation:
- Supabase: https://supabase.com/docs/guides/platform/billing-on-supabase
- Supabase Realtime message accounting: https://supabase.com/docs/guides/platform/manage-your-usage/realtime-messages
- Supabase database size: https://supabase.com/docs/guides/platform/database-size
- Cloudflare Workers limits: https://developers.cloudflare.com/workers/platform/limits/
- Cloudflare R2 pricing: https://developers.cloudflare.com/r2/pricing/

## 4. Observed baseline — 24-hour snapshot

### 4.1 Cloudflare Workers

Cloudflare Analytics SQL `events.workersInvocations` was queried for the window above. The dataset is adaptive-sampled and results are weighted using `sampleInterval`; the API reported `abr_multiplier = 1`. Treat counts as telemetry estimates, not a billing statement.

| Existing Worker | Estimated invocations | Weighted average CPU | Approx. max sampled CPU | Estimated subrequests | Response bytes |
|---|---:|---:|---:|---:|---:|
| `retailos-data-dev` | 2,927 / 24h | 0.367 ms | 5.724 ms | 53 total | 125,816 |
| `retailos-auth-dev` | 37 / 24h | 5.143 ms | 9.042 ms | 91 total | 9,856 |
| **Combined** | **2,964 / 24h** | — | — | **144 total** | **135,672** |

- Combined observed estimate is approximately **2.96%** of the 100,000 requests/day account ceiling, or 4.23% of the 70,000-request planning target. This is one 24-hour window, not a seasonal peak or 30-day baseline.
- Auth Worker approximate maximum sampled CPU is **9.042 ms**, approximately **90.4%** of the 10 ms per-invocation limit and above the 8.5 ms warning threshold. The Auth sample contains only 37 weighted invocations; this is a risk signal, not a p99 or guaranteed maximum. Profile this path and collect a representative peak sample before R4E acceptance.
- Data Worker approximate maximum sampled CPU is 5.724 ms, below the 7 ms planning target in this sample.
- Average subrequests are low, but per-invocation maximum subrequests were not established.
- Worker counts are account-wide service baseline. They are not attributable to a specific RetailOS feature because the Data Worker and SnapshotHub serve shared snapshot duties.

### 4.2 Cloudflare Workers — longer-range query (partial observed coverage)

The query used a 30-day time range, but available Worker events begin at **2026-12-12 04:45:43 UTC** and end at **2026-12-30 13:51:35 UTC** (about 18.4 days of event coverage). This is not a complete 30-day baseline.

| Existing Worker | Estimated invocations over available coverage | Weighted average CPU | Approx. max sampled CPU | Estimated subrequests | Response bytes | Approx. max subrequests/invocation |
|---|---:|---:|---:|---:|---:|---:|---:|
| retailos-data-dev | 34,406 | 0.478 ms | 9.100 ms | 3,579 total | 37,259,955 | 2 |
| retailos-auth-dev | 2,500 | 5.126 ms | 17.308 ms | 6,055 total | 728,036 | 8 |
| **Combined** | **36,906** | — | — | **9,634 total** | **37,987,991** | — | — |

- Highest observed daily bin in the available period was approximately **5,165 invocations** on 2026-12-23 (Auth 381 + Data 4,784), about 5.17% of the shared 100,000/day ceiling. This is observed traffic, not a seasonal peak or forecast for 60 employees.
- Auth Worker CPU is the material risk: the weighted sample estimates **102 successful invocations above 10 ms** and **239 above 8.5 ms**; the approximate maximum sampled value is **17.308 ms**. The usage dataset reports usageModel = standard and status = success; no Billing/plan inspection was performed, so do not infer why those invocations completed. For a Free-first design, they exceed the published 10 ms baseline and require profiling/optimization.
- The Auth CPU query includes about 2,452 successful weighted invocations; counts are estimates from adaptive-sampled telemetry, not a p99 or complete request trace.
- Successful Data Worker invocations had an approximate maximum CPU of 7.554 ms, with no weighted successes above 8.5 ms or 10 ms. The 9.100 ms overall maximum came from a responseStreamDisconnected sample; one weighted event in that status exceeded 8.5 ms. Auth successful invocations had 102 weighted estimates above 10 ms and 239 above 8.5 ms.
- Approximate maximum subrequests were 8 for Auth and 2 for Data, below the per-invocation ceiling of 50. The Workers analytics memoryUsageBytes field is not validated as the isolate-level high-water mark; do not use its values to claim compliance with the 128 MB per-isolate memory ceiling. Memory headroom remains unmeasured.
- A route-level HTTP analytics query saw 367 external /auth/me requests to the Auth Worker in the longer-range window, while Worker invocation telemetry counted more internal invocations. Data Worker service-binding calls also use the Auth Worker, so public HTTP route counts do not represent all Auth Worker work.
- To reduce avoidable shared Auth CPU/DB work without weakening session checks, the current PR adds an internal /auth/verify endpoint for Data Worker service-binding calls. It verifies the JWT and calls the existing retailos_is_session_live RPC, which checks an active employee, must_change_password = false, and session creation after credential_updated_at; it does not fetch or return the employee profile. Data Worker only needs this live-session decision. This change is source/test-only in PR #438 and is not deployed or performance-measured yet. Do not cache live-session decisions or bypass the RPC.

### 4.3 Cloudflare R2

Account-level R2 metrics at the snapshot time reported Standard storage with **12 published objects**, **1,848,403 payload bytes** and **2,785 metadata bytes** (approximately 1.85 MB payload). This is a current object-footprint snapshot, not a monthly GB-month measurement.

The 24-hour R2 operations query returned three weighted operation events. A longer-range query window had available R2 event coverage from 2026-12-08 11:55:10 UTC to 2026-12-30 11:28:15 UTC (about 22 days), with 1,366 estimated operations: 1,268 attributed to `retailos-home` and 98 with no bucket name. The event-size sum was 126,942,740 bytes; this is not stored GB-month or billable egress. The available dataset does not provide a reliable Class A/Class B monthly split. Do not infer spare monthly operation capacity from these samples.

### 4.4 Supabase

Read-only DEV telemetry at the snapshot time:

| Measurement | Observed | Interpretation |
|---|---:|---|
| Current database size | 12,777,139 bytes (about 12.78 MB) | About 2.56% of the published 500 MB database-size quota |
| Current PostgreSQL sessions | 7 | Instantaneous DB sessions only; not Realtime WebSocket clients or peak |
| Active PostgreSQL sessions | 1 | Instantaneous count only |
| Public application tables | 3 | `employee_accounts`, `account_audit_log`, `account_directory_revision`; no Hamper aggregate schema |
| Supabase Edge Functions | 0 | No current Edge Function workload in this project |

The unified logs stream contained 346 log records during the 24-hour window: Edge 137, PgBouncer 116, Auth 36, Postgres 19, workflow 18, Realtime 8, Auth audit 8 and Storage 4. **Log records are not request, message, MAU, egress or quota-unit counts.** The eight Realtime log records are not a count of Broadcast messages.

The Postgres cumulative statistics reported no usable reset timestamp (`stats_reset = NULL`); cumulative counters therefore cannot be converted into a 24-hour transaction rate. Do not use them as a daily baseline. A read-only aggregate query found **zero persisted rows in `realtime.messages` during the last 24 hours**. This means no database-persisted Realtime message rows were present in that window; it does not count ephemeral client Broadcasts, WebSocket joins or all Realtime messages and must not be treated as zero Realtime usage.

### 4.5 Measurements still missing

These remain **UNMEASURED** and cannot be assigned zero or claimed as spare capacity:

- Supabase monthly egress, Realtime message count, peak Realtime clients, MAU and Storage bytes.
- Supabase physical disk consumption (distinct from `pg_database_size`).
- Cloudflare R2 monthly GB-month and reliable monthly Class A/Class B operation counts.
- A complete 30-day and seasonal-peak service baseline. The Worker query range covered only about 18.4 days of available events; R2 covered about 22 days.
- Per-module request attribution and the future Hamper R5 remote Save/Broadcast workload.
- Device-side IndexedDB growth, storage pressure, memory and CPU budgets across the PWA.

## 5. Module demand register

| Module / shared capability | Current shared resource footprint | Incremental forecast status | Rule |
|---|---|---|---|
| Employee identity and session | Existing Auth Worker + Supabase Auth/DB | Baseline observed at Worker level; per-action forecast incomplete | Keep session checks authoritative; profile cache must not bypass revocation checks |
| Snapshot distribution / SnapshotHub | Existing Data Worker + R2 | Shared baseline observed; module attribution incomplete | Snapshot reuse, bounded reads, conditional refresh; include all modules |
| Inventory | Primarily local snapshot/PWA path | UNMEASURED as a distinct module allocation | Estimate read volume, cache footprint and any future shared writes |
| Price & Cost | Primarily local snapshot/PWA path | UNMEASURED as a distinct module allocation | Reuse published snapshots; do not duplicate remote reads |
| Promotions | Primarily local snapshot/PWA path | UNMEASURED as a distinct module allocation | Include seasonal refresh/fan-out peaks |
| Stocktake | Existing local/ETL workflow | UNMEASURED as a distinct module allocation | Forecast import volume, retries and any future remote commit |
| Seasonal modules, including Hamper | Current Hamper work remains local-first; authoritative R5 Save/Broadcast is not live | Future remote demand is pending, not zero | Forecast Context reads/writes, idempotency, Broadcast fan-out, backup growth and recovery |
| Reporting / analytics | No accepted shared allocation | UNMEASURED | Prefer bounded aggregates and avoid loading operational history to clients |
| Future modules | No allocation | Reserved from shared platform headroom | Every new module must submit incremental forecast before implementation |

No current or future module receives a dedicated 70% allowance. The 70% value is an aggregate platform target.

## 6. 60-employee concurrency and fan-out scenarios

- One WebSocket per employee: 60 concurrent clients = 30% of the published 200-client ceiling.
- Two simultaneous devices per employee: 120 clients = 60% of the hard ceiling and approximately 85.7% of the 140-client planning target. Only 20 connections remain before the planning threshold, before any other project workload.
- A Broadcast delivered to 60 subscribers costs 61 message units (one send plus 60 deliveries). At the 1.4M whole-platform planning threshold, this is approximately 22,950 such events/month before other modules consume any messages.
- A Broadcast delivered to five subscribers costs six message units.
- Use measured active subscriber fan-out and channel lifetime; do not assume all 60 employees subscribe to every topic or that all 140 planning connections belong to Hamper.

## 7. Forecast and module admission

For every resource and provider accounting window:

`forecast = existing_baseline + Σ(module_action_volume × resource_cost_per_action) + retry/recovery_allowance`

Every forecast must include:
- Normal, peak-season and 60-employee stress cases.
- Read/write/auth/Broadcast/storage/egress/CPU/connection operation mix.
- Retry, reconnect, foreground catch-up and outage recovery multipliers.
- Data retention, backup copies, tombstone ledger and restore traffic.
- A measured cost per action or a conservative upper bound. Unknown costs remain unmeasured.

New modules request incremental allocations against this ledger. A module cannot spend unused quota belonging to another module. Rebalance the whole application, not one feature in isolation. Prioritize authentication, authoritative commits and recovery during constrained periods; defer non-essential refreshes, analytics and background work.

## 8. R4E acceptance checklist

R4E remains open until all items are evidenced:

- [x] Published provider limits recorded at their correct shared accounting scopes.
- [x] 70%/85% platform thresholds and 15% reserve policy defined.
- [x] Initial 24-hour Supabase/Cloudflare telemetry snapshot captured without Billing API or account-plan inspection.
- [x] Isolated PostgreSQL encrypted backup/decrypt/restore and post-backup deletion-tombstone replay fixture passes.
- [ ] Complete the 30-day and seasonal-peak baseline; current Worker event coverage is only about 18.4 days and R2 about 22 days. Establish reliable monthly R2 operation/storage and Supabase egress/Realtime/MAU/Storage measurements.
- [ ] Re-measure Auth Worker CPU after the internal session-only verification endpoint is deployed in a separately approved DEV release; current sampled estimate includes 102 successful invocations above the published 10 ms baseline and must not be treated as Free-tier compliant.
- [ ] Complete workload forecast for each existing module and the future-module reserve, with one mitigation owner per resource.
- [ ] Owner accepts RPO ≤24h, RTO ≤4h, 30-day rolling backup retention and tombstone retention policy.
- [ ] After R5 schema creation, repeat encrypted backup/restore against the actual Hamper schema and measure RPO/RTO.

## 9. R4 boundary

This ledger does not authorize a paid upgrade, billing change, Supabase schema/RPC/RLS/Realtime setting change, Cloudflare resource mutation, or Production deployment. R4D's real Supabase Realtime private-channel integration proof remains a separate acceptance gate; the PostgreSQL policy fixture is not a substitute.

**R4E is partially evidenced, not accepted.** Published limits, a first 24-hour baseline and a test-only recovery drill are not enough to claim full-app Free-tier headroom.