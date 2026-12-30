# HMP-R4 — Free-first Hybrid Architecture & Frontend-first Data Boundary

**Decision date:** 2026-12-30  
**Status:** Binding architecture decision for DEV implementation planning.  
**Scope:** Hamper Context aggregate, Customer association, Picked Hamper List, cross-device synchronization and the shared RetailOS free-tier portfolio.  
**Supersedes:** Earlier R4 candidate wording that left Supabase Postgres and Cloudflare D1 as equal Hamper aggregate candidates, and any Cloudflare-only interpretation.  
**Does not authorize:** Production deployment, paid plan activation, new paid resource, or applying a database migration before the R5 schema/PII acceptance gates.

## 1. Owner direction — frontend first, free first

RetailOS is an internal single-store system for approximately 60 employees. The architecture must not assume a paid plan or charge the store for normal internal operation. The combined useful capacity of Cloudflare Free and Supabase Free is the operating envelope; quota is finite and must be measured across all RetailOS modules.

**Binding rule:** If a responsibility can be performed correctly and safely on the device, keep it in the PWA. The server is not a remote execution engine for UI work. It exists for shared identity, authoritative committed data, permission enforcement, cross-device consistency and recovery.

Do not introduce a service, worker, database, queue, scheduler, realtime topic or storage copy merely because the platform offers it. No automatic upgrade or hidden paid fallback.

## 2. Provider allocation decision

| Capability | Owner | Runtime boundary |
|---|---|---|
| PWA shell / static frontend | Existing GitHub Pages | Keep current hosting; no incidental hosting migration |
| Employee authentication | Supabase Auth | Existing identity authority |
| Trusted employee profile/session gate | Existing Cloudflare `retailos-auth-dev` Worker | Keep `GET /auth/me`; profile is not a substitute for server-side authorization |
| Seasonal/catalog snapshots | Existing Cloudflare `retailos-data-dev` Worker + private R2 + SnapshotHub | Keep snapshot publishing/delivery; do not repurpose for Hamper writes |
| Unsaved Context / Gift Set Working State | Device IndexedDB | Local-only; no server draft or keystroke sync |
| Product search, price projection, stock/demand calculations, Review calculations and warnings | PWA | Compute from cached source snapshots and local Working State |
| Committed Customer + Context aggregate | Supabase Postgres | **Single authoritative write owner** |
| Atomic commit / supplement / edit / detach / delete operations | Supabase Postgres RPC | Direct authenticated RPC from PWA; database transaction + RLS/authorization |
| Cross-device invalidation | Supabase Realtime private Broadcast | Post-commit minimal invalidation only; never the business record |
| Committed Picked List / Context read | Supabase Postgres RPC | Read authoritative current projection; local cache is an unverified replica |
| Optional file/asset distribution | Existing Cloudflare R2 only where a concrete need exists | No Hamper asset duplication in this slice |

### Explicitly not selected for Hamper R4

- **Cloudflare D1:** not selected as the Context aggregate store. D1 Free has hard daily row-read/write limits and query errors after quota exhaustion. It would add a second provider-specific transaction implementation without a proven benefit for this workload.
- **A new Cloudflare Hamper Worker/BFF:** not required. PWA calls narrowly scoped Supabase RPCs using the authenticated user's JWT. This removes an extra hop, Worker quota consumption and service-secret handling.
- **Supabase Edge Functions:** not required for database-local aggregate transactions. Keep validation and transaction in Postgres RPC; do not add a second server execution layer.
- **Durable Objects, KV, Queues, Workflows, Cron:** not required for the current Hamper commit/invalidation model.
- **D1 + Supabase dual write:** prohibited for the same aggregate.

This is still a Hybrid Cloudflare + Supabase architecture: Cloudflare owns the existing edge/profile and snapshot-delivery responsibilities; Supabase owns employee identity and the committed Hamper relational data/realtime boundary. A single feature may use both providers without splitting authoritative ownership.

## 3. Frontend/server responsibility split

### 3.1 PWA owns local work

The PWA owns:
- Product discovery against the locally cached catalog snapshot.
- Barcode scan, search, sorting and display filtering.
- Price parsing/projection from source facts.
- Working Context, Gift Set composition and Product Line quantity edits.
- Per-Hamper and Context totals, budget comparison, aggregate product demand and stock evidence.
- Review issue calculation, acknowledgement state and destination-selection presentation.
- Local save/restore, retained sessions, duplicate-tab writer isolation and local conflict UI.
- Three-way reconciliation of base snapshot, employee intent and latest authoritative record after a server revision conflict.

These operations must not call the server on every keystroke, product selection, quantity change, animation or modal transition. The local Working State remains the immediate source of truth for the current editing device.

### 3.2 Server owns only shared/authoritative work

Supabase owns:
- Authenticated employee identity and active-account enforcement.
- Minimal Customer records and Customer matching/duplicate resolution.
- Committed Context aggregate and its Gift Sets/Product Lines.
- Monotonic aggregate revision and atomic commit boundary.
- Idempotency records needed to resolve duplicate/unknown Save outcomes.
- Minimal audit metadata for committed and destructive operations.
- Private post-commit invalidation delivery.

The server must not store:
- Unsaved drafts or intermediate UI state.
- Search keystrokes, scanner frames, transient Review state or local animation state.
- Repeated snapshots already available through the Cloudflare data plane.
- Client-computed temporary totals as a separate authoritative data set.

The server must still validate every command. Frontend validation improves responsiveness; it never grants authorization or replaces canonical structural/business validation at the commit boundary.

## 4. Customer and PII boundary

- Customer is an optional association on the same Context aggregate. A Context with `customer_id = NULL` is a normal no-Customer Hamper pick, not an anonymous Customer, anonymized profile or separate business workflow. No synthetic/default Customer row is created.
- Customer association is optional and may be skipped entirely. The default Review route is a no-Customer Context; no name, phone, Customer lookup or matching is required. If an employee voluntarily resolves a Customer at Review, changing Customer/destination must preserve the exact composition.
- If the employee voluntarily supplies a phone number for Customer matching, it may be used as a matching hint only. Phone is never mandatory or unique. Canonicalization, shared business/family numbers, duplicate records and collision handling must not block the no-Customer path; do not implement speculative auto-merge or auto-selection.
- **Logical field ownership:** Customer association is optional. If an employee voluntarily identifies a Customer, name and phone may be collected as optional identity attributes; company name and MST remain optional metadata. No Customer field may block Context creation, composition, Review or Save. Requested Hamper quantity belongs to the Context/request, not the permanent Customer profile. The Context carries the common per-Hamper reference budget (optional, not a hard price cap); a Gift Set may override it.
- **Validation boundary:** requested quantity, when present, is a positive integer; actual Gift Set physical quantity and Product Line quantities must be positive integers. Budget reference is non-negative and may be blank. Optional Customer fields, when supplied, must have safe format and length validation; incomplete or invalid optional identity must be clearable without blocking no-Customer operation. Exact numeric maxima, VND precision/rounding and optional field length bounds must be fixed before schema. Do not invent limits or make Customer fields mandatory.
- The previous phone-primary matching preference applies only when an employee voluntarily supplies a phone for Customer matching. It does not create a unique-phone constraint or make phone mandatory. Canonicalization, country-code policy, shared numbers, duplicates/collisions and ambiguous match handling must never block the no-Customer path.
- Do not add address, email, delivery date, deposit, payment status or other personal fields without explicit business approval.
- **Customer retention:** retain each Customer record and its approved PII until an employee explicitly invokes the authorized Customer delete operation. No automatic TTL, scheduled expiry or automatic anonymization is permitted. Deletion requires explicit scope confirmation, active-employee authorization, atomic cascade and audit. This retention rule does not authorize adding unnecessary fields or broadening employee visibility.
- Customer PII is not part of the local Working Session, IndexedDB draft, URL, analytics, Realtime payload, routine error or debug log.
- Customer lookup is a server query returning only the minimum fields needed for employee confirmation. Do not persist lookup results in the Working Session or long-lived browser cache. Clear in-memory PII on logout, user switch and session expiry.
- After commit, the local committed replica may retain opaque IDs, revision and non-PII summaries. Customer name/phone should remain memory-only unless a separate shared-device privacy decision approves encrypted/short-lived persistence.
- Customer delete and Context/Hamper deletion are explicit destructive operations with named-scope confirmation and server audit. Customer cascade delete must be one atomic database transaction. The active business model and Picked List must stop exposing the deleted Customer and its dependent Hamper data after authoritative commit; stale offline replicas must not resurrect it.

### 4.1 Unified no-Customer and Customer-associated projection

- Both cases use the same Context aggregate, Save/revision/idempotency lifecycle, authorization model and authoritative Picked List source.
- No-Customer Contexts are projected as direct Hamper entries; do not create or display a placeholder/anonymous Customer group.
- Customer-associated Contexts are grouped by Customer/pick context, showing only approved Customer fields, Pick date and Hamper count; expansion reveals the associated Hampers and Product Lines.
- The difference is a read/presentation projection, not two data models, caches, workflows or commit paths.

## 5. Employee authorization

The live DEV database currently has `employee_accounts` with RLS. Its current active-session helper, `private.retailos_can_access_operational_data()`, verifies `auth.uid()`, an active employee account, the live Auth session and `must_change_password = false`.

Use the trusted database identity/session and active employee record, not client-supplied `role`, department, position, employee code or local EmployeeSession, to authorize operations.

Owner-confirmed Hamper behavior permits all active employees to view/create/edit and perform Gỡ/Xóa operations. Therefore the initial Hamper permission policy is:
- active employee with a live session: allowed for the approved Hamper operations;
- suspended, revoked, password-change-required or unauthenticated session: denied;
- no client-side role escalation and no Owner-only restriction invented for normal Hamper operations.

Implementation requirements:
- RLS enabled on every exposed table.
- No direct client INSERT/UPDATE/DELETE on aggregate tables.
- Grant authenticated users only the narrow RPC execute permissions and safe read projections required.
- RPCs validate active session, operation type, aggregate ownership/scope, Customer relationship and expected revision.
- Owner-confirmed operation scope: every active employee with a valid live session may view/create/edit Hamper and perform the approved Gỡ Customer, Xóa Customer and Delete Hamper operations. Suspended/revoked/password-change-required/unauthenticated sessions are denied. Do not invent an Owner-only gate or trust client role/department/position.
- Destructive audit records must derive actor from the trusted session and capture operation, target Customer/Context/Hamper IDs, declared cascade scope, server timestamp, outcome and relevant before/after revision or deletion reference. Do not copy Customer PII or full payload into the audit log.
- Use `SECURITY DEFINER` only where required, with an empty/fixed `search_path`, fully qualified object names, explicit actor checks and revoked default PUBLIC execution.
- Never ship a Supabase secret/service-role key in the PWA.
- Do not reuse or remove legacy Broadcast policies until dependencies are audited. Add narrowly scoped private-topic authorization for the new Hamper topic.

## 6. Authoritative transaction contract

One Context is one aggregate and one revision. Gift Sets and Product Lines are child records. A commit never spans two authoritative databases.

### Commit command

Each explicit Save sends one complete command containing:
- command schema version;
- idempotency key generated once for this Save attempt;
- operation kind: create Context, supplement Context, or edit Context;
- target Context ID where applicable;
- expected revision for an existing Context;
- optional resolved Customer ID (never raw Customer PII);
- complete validated Context/Gift Set/Product Line payload;
- approved stock evidence/acknowledgements required by the business contract.

Actor ID is derived from `auth.uid()`, never trusted from the request body.

### Transaction invariants

1. Validate caller/session and operation permission.
2. Validate payload shape, IDs, positive quantities, money precision and allowed enum values.
3. Check idempotency key and canonical payload hash. Same key + same hash returns the original result; same key + different hash is rejected.
4. For an existing Context, compare-and-swap (CAS) the expected revision. A stale revision returns conflict before any child mutation.
5. Write parent, Customer association, Gift Sets, Product Lines, audit metadata and the new revision in one Postgres transaction.
6. Supplement appends new Gift Set configuration(s); it never merges or overwrites existing Gift Sets/Product Lines.
7. Edit replaces only the intended edited aggregate state after explicit Save; it is not supplement.
8. Detach Customer preserves Context/Gift Sets/Product Lines and commits one revision.
9. Customer cascade delete and Hamper delete execute their complete declared scope atomically.
10. Return authoritative aggregate ID, revision, commit timestamp and operation result only after transaction success.

### Idempotency and uncertain outcome

- A timeout is **unknown**, not failed and not successful.
- Keep the local composition intact.
- Resolve by reading the idempotency result using the original key. Never retry an append as a new logical operation or generate a new key for an unresolved attempt.
- If the key is absent, reread the target aggregate and compare revision/state before allowing a deliberate new Save.
- Define idempotency-ledger retention at R5 based on maximum supported offline/retry window. Do not invent a short TTL that can make a late retry append twice.

## 7. Realtime and recovery

Realtime is an invalidation hint, not durable business storage.

- Use Supabase Realtime **private Broadcast** for post-commit notifications; do not broadcast every local edit or full Postgres rows.
- Minimal event fields: event kind, opaque Context ID (when applicable), committed revision and a non-PII event identifier. No Customer name/phone, product composition or prices.
- Publish only after the authoritative transaction commits.
- Picked List uses one store-scoped subscription while the view is active; Context detail may add one Context-scoped subscription while open. Do not subscribe to every Context continuously.
- On event, coalesce bursts and reread the smallest safe authoritative scope. Ignore duplicate/stale revisions.
- On app open, foreground return, network recovery or Realtime reconnect, fetch the authoritative Picked List snapshot and atomically reconcile the local committed replica. This snapshot catch-up is the missed-event recovery mechanism; no continuous polling or event-by-event replay is required.
- If a Context is deleted or no longer visible, authoritative snapshot/read-back removes it. A stale local cache cannot recreate it because every mutation requires a valid current revision.
- Offline Picked List data must be labelled unverified. Offline mode may inspect cached non-PII information but cannot claim a new authoritative Save succeeded.

This deliberately avoids a second durable event store/outbox for the single-store workload. If future measured needs require a durable cross-provider event stream, introduce it as a separate ADR with a quantified reason.

## 8. Offline and failure behavior

| Condition | Required behavior |
|---|---|
| Offline while composing | Full local editing and calculation continue |
| Offline at explicit Save | Do not claim commit; preserve composition and show retry when online |
| Request timeout after Save | Mark outcome unknown; resolve by idempotency read-back |
| Revision conflict | Fetch latest aggregate; perform local three-way reconciliation; user resolves conflicting fields |
| Realtime quota/outage | Keep current view, mark sync delayed; catch up on open/foreground/reconnect |
| Supabase project paused/unavailable | Local composition remains usable; committed list marked stale/unverified; no false success |
| Quota exhausted | No paid auto-upgrade; stop/limit remote operations safely and preserve local work |
| Auth session invalid/revoked | Block remote operations, clear in-memory PII and require reauthentication |

## 9. Free-tier portfolio and capacity budget

Live DEV technical verification on 2026-12-30 (read-only; no Billing inspection):
- Supabase project was `ACTIVE_HEALTHY` in `ap-northeast-1`.
- Current public schema had only `employee_accounts`, `account_directory_revision` and `account_audit_log`; no Customer/Context/Hamper tables or RPCs existed.
- `supabase_realtime` published no public tables at the time of inspection.
- The account's current paid/free plan is intentionally not inspected or inferred. Published provider Free quotas are a conservative design baseline, not evidence of the account's active plan or an allowance reserved for Hamper.

Published Free-tier reference limits (verify again before rollout; quotas are shared at provider/account/organization scope):
- Supabase Free: 500 MB database-size quota per project, 2 GB fixed Postgres disk, 1 GB Storage, 5 GB egress, 50,000 MAU, 500,000 Edge Function invocations, 2 million Realtime messages/month and 200 peak Realtime connections. The 500 MB database-size quota is distinct from the 2 GB physical disk; Free disk enters read-only mode at 95% usage. Free projects pause after one week of inactivity. Hamper adds no Edge Function; all allowances must be budgeted across the organization.
- Cloudflare Workers Free: 100,000 requests/day, 10 ms CPU per invocation, 128 MB memory and 50 subrequests/request. Existing Workers must remain bounded; R4 adds no Worker.
- Cloudflare R2 Standard Free: 10 GB-month storage, 1 million Class A and 10 million Class B operations/month; internet egress is free. Existing R2 workload shares these allowances. D1 is not selected for the Hamper aggregate and is outside this quota budget.

Optimization targets:
- No network traffic for typing, product selection, local calculations or animation.
- Debounce Customer lookup and return only minimal matching fields.
- Batch all Gift Set/Product Line mutations into one Context Save.
- One post-commit Broadcast per committed operation, not per row or keystroke.
- Subscribe only while Picked List/Context views are active.
- Realtime message accounting includes one message sent plus one message per subscribed client receiving the Broadcast; the sender is not counted as a recipient unless self-send is enabled. Capacity calculations must use actual active subscribers, not total employee count by default.
- Fetch bounded Picked List projections and full Context only when opened.
- Cache source snapshots locally; do not duplicate large catalog data in Supabase.
- Measure monthly Realtime messages, peak connections, database size, egress and query latency across all RetailOS modules. Alert before 70% and 85% of Free quota where metrics are available.
- No paid upgrade path is automated. If free quota becomes insufficient, reduce/disable optional remote behavior and preserve local work; any paid plan requires separate owner approval.

## 10. Backup and restore

Supabase Free must not be treated as a paid backup/PITR service. Before real Customer PII or committed Hamper data is accepted:
- establish a scheduled encrypted logical export of the authoritative Hamper tables and required schema/migration metadata to an existing owner-controlled storage location;
- use least-privilege backup credentials, never place secrets in Git;
- keep backup data access separate from ordinary staff access;
- define retention and deletion policy for backup PII before enabling it;
- test a restore into an isolated DEV target and verify aggregate counts, revisions, Customer relationships, audit continuity and idempotency behavior;
- document RPO/RTO and the manual recovery owner.

Do not create a new paid backup product or new storage service. Existing R2/owner-controlled storage may be used only after its free quota and access isolation are verified. Backup retention is a Customer PII policy decision, not an arbitrary engineering TTL. The live Customer record is retained until explicit employee deletion; backups are encrypted, access-restricted recovery copies, not a parallel live Customer store. R4E must specify a finite backup-retention schedule and deletion propagation: after a Customer delete commits, the deletion must be represented in a protected non-PII recovery ledger or equivalent so a restore cannot silently resurrect the deleted Customer. Restores must replay/verify post-backup deletions before the restored dataset is made available. Exact backup retention duration and maximum deletion propagation window remain an owner-approved R4E decision; do not claim immediate erasure from every historical backup.

## 11. Implementation slices and exit gates

### R4A — Architecture and provider allocation
**Decision closed:** Supabase Postgres is the single Hamper committed-data owner; Cloudflare retains current Auth profile and snapshot delivery responsibilities; Supabase Realtime Broadcast is the invalidation plane. Frontend owns local work and calculations.

### R4B — Security and data contract
Complete before schema:
- keep Customer association optional and define handling/visibility only for PII voluntarily collected;
- bind explicit-delete-only Customer retention (no TTL/anonymization), minimum necessary PII fields and employee visibility; specify cascade/audit behavior and backup restore/deletion semantics;
- encode the confirmed all-active-employee operation scope, trusted active-session checks and a minimal non-PII destructive audit contract;
- no Customer name, phone or other PII field is required for any Hamper operation; the default release uses `customer_id = NULL` unless a trusted optional association is separately approved;
- quantities are positive safe integers; aggregate additions/multiplications must remain within JavaScript's exact integer range (`Number.MAX_SAFE_INTEGER`), otherwise block with an explicit validation issue;
- VND unit prices, budgets and totals are non-negative safe integers in whole đồng; fractional VND and floating-point rounding are rejected, not silently rounded. No arbitrary business cap is invented; any future operational cap requires evidence.

### R4C — Transaction proof
Before remote Save, prove the selected Postgres transaction contract in an isolated ephemeral PostgreSQL harness. The harness is test-only and must never be applied to the live Supabase DEV project or shipped as a migration.

**Transaction sequence (normative):**
1. Derive actor identity from the authenticated session; never accept actor/role/site identity from the request body. Reject inactive, revoked or password-change-required sessions before mutation.
2. Canonicalize the immutable request payload server-side and compute its hash. Claim an actor-scoped idempotency key under a unique constraint in the same transaction as the aggregate mutation.
3. If the key already exists, compare operation + target + payload hash. Exact match returns the stored committed receipt; any mismatch returns an idempotency conflict without mutation. Concurrent duplicates serialize on the unique key and converge on the same receipt.
4. For Context mutations, perform the parent revision compare-and-swap first (`expected_revision` → `expected_revision + 1`) and require exactly one row. A stale/deleted target returns conflict before any child write.
5. Apply all Gift Set/Product Line inserts, updates and deletes, optional Customer relationship changes, non-PII audit metadata and the idempotency receipt in the same transaction. Any error rolls back the parent revision and every child/audit/receipt write.
6. Customer detach preserves Context/Gift Sets/Product Lines; supplement appends new Gift Sets only; single-Hamper delete removes only its selected Gift Set/Product Lines; Customer cascade delete removes the Customer and every dependent Context in one transaction. Each destructive operation has explicit scope and authorization.
7. Emit the minimal invalidation only after the transaction's writes have succeeded; the event must become visible only if the transaction commits. No event for a rolled-back or stale operation.
8. After a network timeout, query the idempotency receipt using the same actor/key. If committed, return the stored receipt; if absent, retry the exact frozen payload with the same key. Never generate a new key merely because the response was lost.

**Required proof matrix:**
- happy-path create/update/supplement/detach/delete and exact authoritative read-back;
- same key + same payload returns the exact original receipt with no duplicate child rows;
- same key + different payload/operation/target is rejected;
- two concurrent writes with the same expected revision produce exactly one winner; loser has no child writes;
- two concurrent requests with the same idempotency key produce one committed mutation and one replay;
- injected failure after parent CAS, midway through child writes, during audit and before invalidation leaves no partial state or receipt;
- stale target, deleted target and foreign Customer supplement are rejected;
- lost response after commit is resolved by receipt read-back; lost response before commit is safely retried with the same key;
- Customer cascade and one-Hamper delete preserve the exact declared scope and sibling records.

The ephemeral harness validates PostgreSQL semantics and the proposed transaction algorithm, not production RLS/authorization. R4B security evidence and a fresh migration-level review of the existing auth helper remain separate gates. R5 may promote only the reviewed, tested contract into the DEV schema after R4 exit and explicit authorization.

### R4D — Realtime and recovery proof
- private Broadcast authorization and no-PII payload tests;
- post-commit-only emission;
- coalesced invalidation and authoritative reread;
- reconnect/foreground snapshot catch-up;
- quota/outage behavior and stale-cache labeling.

### R4E — Backup and Free-tier proof
- working encrypted export/restore drill;
- measured query/Realtime/egress capacity using a 60-employee workload model;
- validate against publicly documented Supabase Free, Workers Free and R2 Free quotas and measure actual application workload from available telemetry; no Billing API access, account-plan inspection or billing-setting change is required;
- static dependency review confirms no paid-only product/feature is required; compare measured workload with published Free quotas;

**R4 exit:** Architecture and contracts documented, provider allocation approved, all R4B–R4E evidence accepted. Only then may R5 create DEV schema/RPC/RLS/Realtime and wire the authoritative Save/Picked List. Production remains a separate approval.

## 12. Evidence and references

Live DEV database inspection (2026-12-30) confirmed current tables, RLS policies, grants, helper functions and empty Realtime publication. Existing `private.retailos_can_access_operational_data()` is SECURITY DEFINER with empty search_path and checks `auth.uid()`, active employee status, current `auth.sessions` session and completed mandatory password change. Reuse only after a fresh migration-level security review; do not assume its existence alone authorizes a new RPC.

Official quota references:
- [Supabase billing and Free quotas](https://supabase.com/docs/guides/platform/billing-on-supabase)
- [Supabase Realtime Broadcast](https://supabase.com/docs/guides/realtime/broadcast)
- [Supabase Realtime authorization](https://supabase.com/docs/guides/realtime/authorization)
- [Supabase Realtime message accounting](https://supabase.com/docs/guides/platform/manage-your-usage/realtime-messages)
- [Supabase database and disk size](https://supabase.com/docs/guides/platform/database-size)
- [Supabase database and disk size](https://supabase.com/docs/guides/platform/database-size)
- [Cloudflare Workers limits](https://developers.cloudflare.com/workers/platform/limits/)
- [Cloudflare R2 pricing and Free tier](https://developers.cloudflare.com/r2/pricing/)
- [Supabase Row Level Security](https://supabase.com/docs/guides/database/postgres/row-level-security)
- [Cloudflare Workers limits](https://developers.cloudflare.com/workers/platform/limits/)
- [Cloudflare D1 pricing](https://developers.cloudflare.com/d1/platform/pricing/)
- [Cloudflare D1 Free limit enforcement](https://developers.cloudflare.com/changelog/post/2026-09-01-d1-free-tier-limit-enforcement/)
- [Cloudflare R2 pricing](https://developers.cloudflare.com/r2/pricing/)

**No database schema, RPC, RLS policy, Realtime publication, Worker, D1 database, secret, billing setting or Production resource was changed by this R4 architecture decision.**

### R4B evidence status — 2026-12-30

**Closed from owner direction and current architecture evidence**
- One Context aggregate with optional Customer association; no-Customer pick is `customer_id = NULL`, not an anonymous/anonymized Customer.
- Customer PII is retained until explicit employee deletion; no automatic TTL or anonymization.
- Customer deletion is an explicit, confirmed, authorized atomic cascade; Picked List has one source and two presentation projections.
- All active employees with a valid live session may perform approved Hamper operations; invalid/suspended/revoked sessions are denied. Client role/profile fields are not authorization.
- Customer name/phone are optional identity attributes only when an employee chooses to associate a Customer; company/MST are optional metadata. Request quantity and per-Hamper budget belong to Context; budget is reference information, not a hard cap.

**Still open — do not mark R4B accepted yet**
- Exact PII field visibility/shared-device exposure details for optional Customer association; exact audit schema/retention and deletion evidence only for Customer records voluntarily created/linked.
- Maximum string lengths, numeric maxima, currency precision/rounding and server validation bounds. Existing business rules establish positive integer quantities and non-negative optional budget reference, but not safe maxima/precision.
- Finite encrypted-backup retention and restore-time deletion propagation. This is carried into R4E and must prevent deleted Customer data from reappearing.

**R4B acceptance evidence required:** owner-approved field/validation matrix, source-backed phone matching policy, employee/PII permission matrix, destructive audit contract and negative/positive validation test cases. No R5 schema/RPC/RLS work until these are accepted.

## 9.1 — RetailOS-wide shared quota envelope (binding amendment, 2026-12-30)

The quota subject is the **whole RetailOS application**, not Hamper. Hamper is only the first workload being modelled. Every present and future module (Inventory, Price & Cost, Promotions, Stocktake, Seasonal, reporting, identity, synchronization and later modules) consumes from the same provider-level resource pools. A module must never assume it owns the provider's full published Free allowance.

### Budget hierarchy

1. **Provider ceiling:** published quota/limit for the exact provider resource and scope (organization, project, account, bucket or daily/monthly window). This is a technical ceiling, not an operational target.
2. **Existing platform baseline:** measured usage from current RetailOS services and shared infrastructure before adding a new workload.
3. **Module allocation:** forecast and measured demand for each feature, split by operation class (read, write, auth, broadcast, storage, egress, CPU, connection and backup).
4. **Unallocated platform reserve:** capacity deliberately left available for new modules, seasonal peaks, retries, incident recovery and estimation error.
5. **Admission control:** a feature may add or expand remote work only when the consolidated platform forecast remains inside the operating envelope.

Provider quotas are not additive across modules. Module allocations are internal accounting slices of one shared pool; they do not create extra quota.

### Operating envelope

- **Planning ceiling:** target normal aggregate consumption at or below 70% of each applicable provider quota/limit, after accounting for existing services and all approved modules.
- **Warning band:** above 70%, require an owner-visible forecast and optimization plan before increasing that workload.
- **Throttle/review band:** above 85%, block non-essential growth and optional background/realtime work; prioritize authoritative business operations and recovery.
- **Hard boundary:** never design normal operation to depend on exceeding 85%; at the provider limit, fail safely, preserve local work, and do not silently upgrade or shift cost to another provider.
- **Unallocated reserve:** at least 15% remains outside module allocations; the 70–85% band is not a normal feature budget. Any exception requires measured evidence and explicit owner approval.

These percentages are RetailOS governance targets, not provider guarantees. Apply the stricter of the platform target and any provider-specific limit/behavior.

### Consolidated resource ledger

Maintain one versioned ledger for the application, with one row per provider resource and time window. Each row records: quota scope; published limit and source/date; current observed baseline; each module's forecast allocation; measured actual; forecast peak/seasonality; unallocated reserve; 70%/85% thresholds; owner; and mitigation. Do not add module allocations until their units and quota scope match.

Minimum shared resource dimensions:
- Supabase: database-size quota and physical disk separately; egress; Realtime messages and peak connections; Auth MAU; Storage; Edge Function invocations only if any module later uses them.
- Cloudflare: Workers requests/day, CPU per invocation and subrequest ceiling; R2 storage GB-month, Class A and Class B operations; egress where applicable. Existing Auth/Data Workers and SnapshotHub are part of the baseline, not free capacity for Hamper.
- Client-side resources: IndexedDB growth, device memory/CPU, cache churn and offline recovery. These are not provider quotas but still need application-wide budgets to avoid moving an unbounded cost to employee devices.

### Workload allocation and forecasting

For every module, estimate normal and peak usage from business actions, not page views alone. At minimum record:
- active employees and concurrent devices;
- operations per employee per shift/day/month;
- provider requests per operation and rows/bytes per request;
- broadcast fan-out (one sent message plus each receiving subscriber);
- average and peak payload sizes, storage growth and retention;
- retries, reconnect catch-up, background refresh and seasonal multipliers;
- read/write mix, query latency and transaction contention.

Use a common formula per resource:
`forecast = existing_baseline + Σ(module_action_volume × resource_cost_per_action) + retry/recovery_allowance`.
The forecast must be calculated for the provider's actual accounting window (daily, monthly, peak concurrent or GB-month). Where cost per action is unknown, mark it **unmeasured** and do not treat the allocation as zero.

Hamper's current local-first runtime adds no remote Save/Broadcast workload because R5 is not implemented. Do not label the current Hamper server allocation as a measured zero-cost production workload; keep the R5 demand forecast separate until remote operations exist. Existing shared Auth/Data/snapshot consumption remains in the platform baseline and must be measured before final R4E acceptance.

### Module admission and rebalancing

- New feature/module work submits an incremental demand estimate against the shared ledger.
- Reuse existing snapshots/cache and batch operations before requesting new provider resources.
- A module cannot consume another module's allocation without a consolidated reforecast.
- During seasonal peaks, prioritize authenticated access, authoritative commits and recovery; defer optional search refreshes, non-critical Broadcasts and analytics.
- Review allocations monthly and before major seasonal campaigns; compare forecast to actual and revise assumptions.
- If measured usage cannot be attributed reliably, do not claim spare headroom. Improve telemetry or use conservative upper-bound estimates first.

### R4E acceptance consequence

R4E cannot be accepted by showing that Hamper alone fits published Free quotas. It requires a whole-RetailOS inventory of shared provider resources, existing baseline measurement, workload forecasts for currently implemented modules, explicit reserve, and a 60-employee peak scenario with future-module reserve. Any unknown workload remains a named risk, not assumed spare capacity.

## R4D — Private Broadcast and recovery contract (2026-12-30 amendment)

### Topic and authorization boundary

- Use private-only Supabase Realtime channels. Disable public channel access as a rollout requirement; every client subscription sets `config.private = true`.
- Store-wide Picked List topic: `retailos:hamper:store:v1`. Optional open-Context topic: `retailos:hamper:context:<canonical-uuid>`. Subscribe only while the corresponding view is active; do not subscribe per Context in the background.
- Receive authorization is a SELECT policy on `realtime.messages`, limited to `extension = 'broadcast'`, the two exact topic patterns above, and the trusted live-employee helper after migration-level review. Invalid, revoked, suspended, password-change-required and anonymous sessions must not receive.
- No authenticated client INSERT policy/grant for Hamper invalidations. Clients cannot forge authoritative invalidations. Database-originated transaction code is the only publisher.
- Do not alter the two existing receive-only policies until their consumers and helper dependencies are reviewed. Add narrowly scoped policy names and topic predicates; no broad `USING (true)`.
- Supabase caches authorization for a channel connection. A permission change is not guaranteed to revoke an already-open subscription immediately; session/JWT expiry and reconnect must be included in revocation behavior. The event contains no PII, so stale authorization cannot disclose Customer identity or composition.

### Event envelope and commit ordering

Allowlist only:
- `schema_version`
- `event_id` (opaque UUID)
- `event_type` (e.g. `context.changed`, `context.deleted`, `picked-list.changed`)
- `context_id` (opaque UUID where applicable)
- `revision` (committed monotonic revision)

Never include Customer name/phone, product identifiers, Gift Set/Product Line contents, quantities, prices, budget, actor profile or raw request payload. Client-originated Broadcast is not used.

Database mutation and `realtime.send(..., private => true)` must execute in the same Postgres transaction, after all aggregate/child/audit/idempotency writes. The Broadcast row is therefore invisible if the transaction rolls back and visible only after commit. The event is an invalidation hint, not the committed record or a durable business outbox. Supabase documents that database-originated Broadcast rows are retained in its partitioned `realtime.messages` table for a short provider-managed period (currently three days); this retention is not an application archive or recovery source. Do not enable client `persist`/Replay for Hamper invalidations.

### Client convergence and failure behavior

- Coalesce duplicate events by `event_id`; compare revisions per Context and ignore an event whose revision is not newer than the last authoritative projection.
- On any relevant store event, reread the bounded authoritative Picked List projection; when a Context is open, reread that Context only. Never patch committed records from event payload.
- On foreground, network recovery, channel reconnect, token refresh/re-authentication or suspected message gap, perform a full authoritative Picked List catch-up and reconcile the local committed replica. Realtime is an optimization, not the correctness path.
- If Broadcast is unavailable or quota-throttled, keep the last projection labelled stale/sync delayed and preserve local composition. Retry catch-up on reconnect/foreground with bounded backoff; no continuous polling.
- Test fan-out as one message sent plus one per receiving subscriber. Budget channel joins, token refresh authorization queries, messages, peak connections and database connection pool together across the whole RetailOS application.

### R4D proof status

Added `tests/postgres/hamper-r4-realtime-policy-proof.sql` as a test-only policy-semantics fixture. It checks active-session topic filtering, anonymous/inactive denial, extension filtering, minimal non-PII envelope, client-send denial and commit-versus-rollback visibility. It does **not** run inside Supabase Realtime and is not production RLS proof. Actual Realtime channel join, private-only project setting, revocation/cache behavior, fan-out, reconnect and foreground catch-up remain R4D acceptance evidence and must be verified against an isolated Supabase environment before R4D is accepted.

Official implementation references:
- Supabase Realtime Authorization: https://supabase.com/docs/guides/realtime/authorization
- Supabase Broadcast from Database: https://supabase.com/docs/guides/realtime/broadcast
- Supabase Realtime architecture and message retention: https://supabase.com/docs/guides/realtime/architecture


## R4E — Backup/restore and whole-platform capacity proof plan

### Recovery baseline (proposed for owner acceptance)

- Backup cadence: one encrypted logical export per 24 hours; proposed RPO ≤24 hours.
- Restore objective: proposed RTO ≤4 hours for the single-store operational dataset, measured from restore initiation to validated service availability.
- Retention: proposed rolling 30-day backup window. Do not retain indefinite full copies.
- Deletion propagation: keep a separate encrypted, access-restricted, non-PII tombstone ledger containing opaque deleted aggregate IDs and server deletion timestamp/revision. Retain each tombstone until every backup that could contain the deleted record has expired, plus a 7-day restore-safety margin (37 days maximum from deletion under a 30-day backup window). Replay and verify tombstones before a restored dataset can be exposed.
- Key custody: backup encryption keys are not stored beside backup objects or in Git; production key rotation and restore access are separated from ordinary staff access.
- These are proposed service objectives, not yet owner-approved production policy. The R4 fixture uses ephemeral keys only and does not configure a live backup schedule.

### Executable fixture evidence

Added `tests/postgres/run-hamper-r4-backup-restore-proof.sh` to the isolated PostgreSQL workflow. It:
1. creates a fixture with Customer → Context cascade;
2. produces a custom-format logical dump;
3. encrypts it with OpenPGP AES-256 and verifies authenticated decrypt/byte equality;
4. commits a post-backup deletion into a separate non-PII tombstone ledger;
5. restores the pre-deletion backup into a clean database;
6. replays the tombstone ledger and asserts that deleted Customer and dependent Contexts are not resurrected.

This proves the fixture procedure only. It does not prove production key management, actual R5 schema completeness, scheduled backup execution, retention cleanup or measured RPO/RTO. Actual Hamper restore drill must be repeated after R5 creates the approved DEV schema; no migration or live export is performed in R4.

### Whole-RetailOS 60-employee capacity envelope

Use the published limits as shared ceilings. The 70% planning values below are application governance thresholds, not reserved allocations for Hamper.

| Shared resource | Published Free ceiling | RetailOS 70% planning threshold | Capacity accounting |
|---|---:|---:|---|
| Supabase DB size quota | 500 MB/project | 350 MB | All current/future relational modules |
| Supabase physical disk | 2 GB/project | 1.4 GB | Separate from DB-size quota; monitor disk/read-only behavior |
| Supabase egress | 5 GB/month | 3.5 GB/month | All reads, RPCs and Realtime egress |
| Supabase Realtime messages | 2,000,000/month | 1,400,000/month | All modules; each Broadcast send + each recipient counts |
| Supabase peak Realtime connections | 200 | 140 | Whole project, not per feature |
| Supabase Storage | 1 GB | 700 MB | All modules and shared assets |
| Supabase MAU | 50,000/month | 35,000/month | Whole organization/project accounting scope |
| Supabase Edge Function invocations | 500,000/month | 350,000/month | Shared; Hamper currently allocates none |
| Cloudflare Workers requests | 100,000/day | 70,000/day | Existing Auth/Data and any future Workers together |
| Cloudflare Workers CPU | 10 ms/invocation | Stay materially below hard per-invocation cap | Not a monthly pool; every invocation must fit |
| Cloudflare R2 Standard storage | 10 GB-month | 7 GB-month | Existing snapshots + all future assets |
| Cloudflare R2 Class A | 1,000,000/month | 700,000/month | Writes/listing operations across all modules |
| Cloudflare R2 Class B | 10,000,000/month | 7,000,000/month | Reads across all modules |

60-employee connection scenarios (before other project users/services): 60 simultaneous employee sessions ≈30% of the 200 connection ceiling; a two-session-per-employee stress case (120) ≈60%, leaving only 20 connections before the 140 planning threshold. Do not assume the full 140 is available to Hamper.

Realtime fan-out illustration: one event with 60 receiving subscribers consumes 61 messages (one send + 60 deliveries); at the 1.4M whole-app planning threshold this would support about 22.9k such events/month before other modules' usage. With five recipients, one event consumes six messages. Use measured subscriber fan-out, not total employee count, in the actual forecast.

### Current measurement gaps — do not claim spare headroom

- Cloudflare Auth/Data request totals and CPU need reliable account-level measurement; the historical partial log sample is not a complete baseline.
- Existing R2 daily snapshot reads/writes and GB-month must be measured over a representative month and a seasonal peak.
- Supabase DB size, disk, egress, Realtime connections/messages and existing Auth workload need project telemetry over a representative month.
- Hamper remote Save/Broadcast is not live; forecast it separately as a future R5 workload, not as observed zero-cost production usage.
- Inventory, Price & Cost, Promotions, Stocktake, seasonal pages and future reporting modules must each contribute demand estimates. Unknown operations remain unmeasured.
- R4E is not accepted until the consolidated ledger includes measured existing baseline, approved module forecasts, the 60-employee peak/stress scenario, reserve and a mitigation owner for each resource.


## R4B release-scope closure — no Customer PII in initial Hamper release

The first authoritative Hamper release is explicitly **no-Customer by default and no Customer-PII capable**:

- Every initial Context is valid without a Customer. No Customer name, phone, company, MST, lookup, matching, manual identity entry or Customer CRUD is exposed or required.
- The initial remote contract does not accept raw Customer PII and does not create Customer records. A future optional Customer association requires a separately approved data-source, field, visibility, retention and deletion specification; it cannot become a prerequisite for the existing no-Customer flow.
- Keep the logical Context-to-Customer relationship nullable in the domain model. Do not fabricate a Customer row or a Customer lookup source merely to populate it.
- R5 initial audit is non-PII operational metadata only: trusted actor UUID, operation code, aggregate type/opaque target ID, before/after revision, outcome, server timestamp and correlation/idempotency reference. No request body, Customer fields, product composition, price or budget is copied into audit.
- Proposed initial audit retention is 12 months, then purge by a controlled maintenance process. Audit read access is not exposed through the staff Picked List projection. If business/legal retention requirements differ, update the policy before schema acceptance.
- All active employees with a valid live session may perform the approved Hamper operations. Invalid/revoked/suspended/password-change-required sessions are denied; client role/department/position is never authority.

**R4B status: CLOSED for the initial no-Customer release scope.** Any future Customer PII or Customer CRUD feature reopens a separate privacy/security gate before implementation. This closure does not authorize a Customer table, Customer endpoint or schema migration during R4.

## 2026-12-30 — R4 evidence refresh after CI #5198

**Canonical whole-application quota ledger:** [RETAILOS-PLATFORM-CAPACITY-LEDGER.md](../../platform/RETAILOS-PLATFORM-CAPACITY-LEDGER.md). The ledger is the platform-wide source of truth for shared quota scopes, baseline measurements, module forecasts, reserve and admission thresholds. This Hamper document must not be interpreted as assigning any provider allowance to Hamper.

Read-only 24-hour telemetry was captured for 2026-12-29 15:08 UTC through 2026-12-30 15:08 UTC:
- Cloudflare Workers: estimated 2,964 combined invocations/day (Data 2,927; Auth 37) against the shared 100,000/day ceiling. Auth Worker approximate maximum sampled CPU was 9.042 ms against the 10 ms per-invocation limit, above the 8.5 ms warning threshold. This is a profiling risk; the sample is small and not a p99/guaranteed maximum.
- Cloudflare R2: 12 currently published Standard objects and 1,848,403 payload bytes; monthly GB-month and Class A/Class B operations remain unmeasured.
- Supabase: current database size 12,777,139 bytes (about 12.78 MB, 2.56% of the published 500 MB database-size quota); seven current PostgreSQL sessions and one active session are point-in-time values, not peak Realtime client counts.
- The 346 Supabase log records in the window, including eight Realtime log records, are observability records, not Realtime message, MAU, egress or storage quota units. Egress, Realtime message count, peak WebSocket clients, MAU, Storage bytes and physical disk remain unmeasured.

**Current gate status:**
- R4A — CLOSED.
- R4B — CLOSED for the initial no-Customer/no-Customer-PII release.
- R4C — isolated PostgreSQL 17 transaction/lifecycle/idempotency/concurrency proof PASSED (workflow run 52762971523); production migration/RLS authorization review remains required before R5.
- R4D — policy-semantics fixture PASSED; actual Supabase private-only setting, real channel join/authorization/revocation, fan-out and reconnect/catch-up remain unverified. No shared DEV Realtime setting was changed.
- R4E — encrypted fixture restore and deletion-tombstone replay PASSED; whole-platform capacity acceptance remains open because monthly/seasonal telemetry, module forecasts, Auth CPU profiling and owner acceptance of recovery objectives are incomplete.

The exact-head RetailOS CI #5198 (52762971515) completed SUCCESS on 17c11ff4f07f07131cf7497b577fe04ea335141b. This is CI evidence, not R4 exit acceptance or physical-device acceptance.

## 2026-12-30 — Longer-range shared capacity finding and Auth verification optimization

The canonical whole-app ledger now includes a longer-range Cloudflare query. Although the query range was 30 days, available Worker events covered only about 18.4 days (2026-12-12 through 2026-12-30); R2 event coverage was about 22 days. Do not call this a complete 30-day baseline.

- Workers estimated 36,906 invocations over available coverage; the highest daily bin was about 5,165 on 2026-12-23.
- Auth Worker is the principal Free-first risk: estimated 102 successful invocations exceeded 10 ms CPU and 239 exceeded 8.5 ms; approximate max sampled CPU was 17.308 ms. No Billing/plan inspection was performed. The present runtime's success status is not evidence of compliance with the published Free CPU baseline.
- R4E therefore requires profiling and a new representative sample after an optimization; it cannot be closed by request-volume headroom alone.

A source-only shared-service optimization was added to PR #438:
- Data Worker calls the Auth Worker's internal /auth/verify service-binding route rather than /auth/me.
- /auth/verify validates the JWT and invokes the existing authoritative retailos_is_session_live RPC, returning 204 only for a live operational session.
- That RPC checks employee status active, must_change_password = false, and session creation at/after credential_updated_at. The new route avoids the separate employee-profile query and never returns profile data to Data Worker.
- No live-session result is cached; revocation/credential freshness remains checked on each call. /auth/me remains unchanged for the PWA profile flow.
- The change is not deployed and has no measured CPU result yet. Exact-head Auth/Data tests and full CI are required before it can be accepted as source behavior.
