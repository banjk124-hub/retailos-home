# Hamper Kit — PCR-01 Data Architecture

> **Binding owner scope — 2026-12-25 (superseded by the unified Customer-first correction at the end of this document):** One internal store, one custom Hamper workflow, one Context model and one Hamper feature cache. Customer is an optional Context association resolved at Review; it is not a separate workflow/cache. No-Customer Contexts remain valid. Customer fields, matching and PII persistence remain subject to data/privacy audit. Branch/site partitioning and cross-branch inventory are out of scope. The existing Display workspace is the current runtime foundation, not a separate business workflow or a separate committed-record type. Picked Hamper List remains the committed projection; local composition/editing remains employee-scoped Working State. Ready-made is a separate deferred capability and must not be allowed to split or fork the custom Hamper workflow. This binding scope supersedes conflicting capability counts, cache tables, flow diagrams and Customer/branch gates in this document until a future owner-approved scope change.


**Status:** PR #443 source now connects authoritative Context persistence, the committed Picked List projection/cache, Customer lifecycle, private Realtime invalidation, reconnect/foreground catch-up and revision-based Edit reconciliation. This is source/CI evidence only until exact-head CI, live DEV migration/runtime and physical-device acceptance are verified.  
**PCR standard:** `docs/ai-context/PCR_01_PROGRESSIVE_CONTENT_REVEAL.md` v1.2.  
**Data Platform authority:** `docs/retailos-data/README.md`, `SYSTEM.md`, `DATA_MAP.md`, `LIFECYCLE.md`.  
**Verified DEV main after PR #428:** `385c0abb7311d5b71f1c0f819bfee444796463bf`; exact post-merge CI #4960 (`51861712666`) passed.

## 1. Architectural objective

Provide one custom Hamper workflow with one shared Hamper data model, using the existing Display workspace as its current runtime foundation. The workflow consumes the existing Seasonal normalized product projection for loose-product selection. Local transient Working State remains separate from the committed Picked Hamper List projection. Publish only explicitly confirmed Hamper records as authoritative shared records. Ready-made remains deferred and separate. Customer association belongs to the same Context lifecycle; the current runtime exposes only the safe no-Customer route until an authoritative Customer/Context read and privacy contract is implemented.

The architecture must preserve:
- one authoritative Seasonal normalized product projection for custom Hamper product selection;
- one custom Hamper feature/cache ownership boundary for the current workflow;
- Ready-made's distinct upstream supplied-kit source only if/when that deferred capability is separately approved;
- transient uncommitted work distinct from committed business records;
- one committed-record replica for the picked list;
- one authoritative provider commit and post-commit cross-device invalidation/reconciliation. The R4 binding allocation is Supabase Postgres as the single committed Customer/Context aggregate owner, Supabase private Broadcast for post-commit invalidation, and existing Cloudflare Auth/Data Workers + R2/SnapshotHub for their current profile/snapshot responsibilities. Cloudflare and Supabase may both participate, but each domain has one authoritative writer and no dual-write;
- PCR-01 LKG, idempotency, silent background processing and localized content updates.

This document defines logical contracts, not SQL table names, IndexedDB store names, RPC names, API endpoints or an approved migration.

## 2. Verified source contracts (AS-IS)

### 2.1 Seasonal product source

The current RetailOS publisher includes dataset `ton-gia` from the `TỒN GIÁ` sheet with 11 ordered columns:

`NGUỒN, GOLDCODE, TÊN SẢN PHẨM, BARCODE, TỒN, GIÁ BÁN, NGÀY CẬP NHẬT, THÔNG TIN, ẢNH BARCODE, BANNER, GIÁ BÁN HIỂN THỊ`.

The existing Seasonal processor:
- reads the committed `ton-gia` Shared Cache dataset;
- normalizes it into `retailos-seasonal-derived-cache`;
- stores metadata in `dataset-meta` and normalized rows in `product-rows`;
- preserves all 11 source cells in `sourceColumns`;
- retains row-level identity and ambiguity rather than deduplicating;
- records release/date, source commit identity, schema and processor versions;
- atomically reconciles changed rows and metadata, with read-back verification;
- retains last-known-good output when parsing/commit fails.

Current normalized product row fields include:
- `rowId`, `sourceRowNumber`, `sourceColumns`;
- `source`, `goldcode`, `name`, `barcode`;
- `stockRaw`, parsed integer `stock` or null;
- `imageUrl`, `displayPriceRaw`;
- `identityMode`, `identityAmbiguous`, `fingerprint`.

The current `displayPriceRaw` is a raw value. `GIÁ BÁN` and other source fields are retained in `sourceColumns`; they are not yet a complete normalized applied-price/promotion contract. Do not create a duplicate parser or alternate lookup for the Seasonal `ton-gia` projection. Ready-made will require its own feed adapter/parser once the upstream contract is known; it must not be invented before then.

### 2.2 Existing lifecycle primitives

- `startSharedDatasetConsumer` provides app/session-scoped startup, Shared Cache invalidation, authoritative reread, serialized/coalesced reconciliation, foreground/online/pageshow recovery and bounded retry.
- `startSeasonalCatalogSync` uses that primitive for the existing Seasonal `ton-gia` processor.
- The Seasonal derived cache emits `retailos:seasonal-derived-cache-updated` after a successful derived-cache reconciliation.
- Feature processing remains Feature-owned. Do not add a central business dependency registry, universal recalculation engine, scheduler or Feature Cache coordinator.

The current custom Hamper workflow consumes the Seasonal derived projection, not the raw source sheet. Their implementations must bridge successful Seasonal-derived-cache changes to the relevant feature consumers and reread the authoritative local Seasonal cache. An event payload is only an invalidation hint. Do not assume the raw Shared Cache event means the derived Seasonal cache is already committed. Ready-made is different: its primary source is the as-yet-unknown upstream supplied-kit feed; it may resolve references against Seasonal products but must not treat Seasonal as the source of the supplied kit itself.

## 3. Target data flow

```text
Publisher / Snapshot release
          |
          v
Data Platform Shared Local Cache
          | dataset: ton-gia
          v
Existing Seasonal processor
          |
          v
Seasonal Shared Derived Cache
(retailos-seasonal-derived-cache)
          |
          v
Single custom Hamper feature boundary
  - source-derived product projection
  - employee-scoped Working State
  - separate local Edit Working State
          |
          | explicit Save of the whole Context
          v
Authoritative committed Context aggregate
(Context + Hamper configurations + Product Lines)
          |
          | post-commit invalidation only
          v
Picked Hamper List Cache
(verified committed Contexts + revisions + last authoritative refresh time)
          |
          v
Shared Picked Hamper List on all authorized employee devices

Future / deferred only:
Upstream supplied-kit feed -> Ready-made Kit Cache
(no current custom Hamper or Picked List dependency)
```

The current release has one custom Hamper workflow and one feature-owned local cache boundary. The existing Display workspace is its runtime foundation, not a separate business capability. Ready-made remains deferred until its upstream feed is identified and separately approved. Do not infer a dataset ID, supplier API or schema. If the future feed becomes a Snapshot dataset, publisher, manifest, Worker and client schema-validation changes require a separate scope approval.

## 4. Cache ownership and separation

The current release has one custom Hamper feature cache boundary and one separate Picked Hamper List read replica. Logical namespaces within the feature boundary may separate catalog projection, transient Working State and Edit Working State; this does not require separate physical IndexedDB databases. Ready-made is a deferred capability with its own future feed/cache boundary. There is no Customer cache in the current release.

| Cache / logical boundary | Owner | Contains | Must not contain |
|---|---|---|---|
| Hamper feature cache | Hamper tự chọn | Seasonal-derived product projection, source identity, employee/device-scoped transient Working State and separate Edit Working State | Authoritative committed records; other employees' uncommitted work; Ready-made catalog |
| Picked Hamper List Cache | Shared committed read model | Verified authoritative Context aggregates, all Hamper configurations/Product Lines, Context revision and last authoritative refresh time; deletion is reconciled from the next authoritative snapshot | Transient Working State, uncommitted intent, Ready-made catalog |
| Ready-made Kit Cache (deferred) | Future Ready-made capability | Supplied-kit feed and its version/provenance, only after upstream contract approval | Current Hamper Working State or committed Picked List authority |

A logical cache boundary defines ownership, schema/version, processed-input identity, invalidation and failure isolation. It does not mandate one IndexedDB database per boundary. Physical database/store/key design must follow a current storage audit and owner-approved migration plan. Do not reuse retired Hamper IndexedDB names or migration paths without compatibility review.

### 4.1 Working State is not a Draft entity

- Local uncommitted work is transient and device-local.
- It has no shared business identity, Draft Library or remote Realtime lifecycle.
- Its persistence/recovery envelope is a technical mechanism, not a user-managed business object.
- Multiple local Working Sessions and explicit recovery follow §4.1.1 in the existing workspace. This is employee/device-local continuity, not a shared or committed business record.
- A local commit intent/receipt used for safe retry is technical recovery metadata, not a Draft business record.
- Successful authoritative commit produces the real Hamper and only then permits cleanup of the corresponding transient state.


### 4.1.1 Existing Display workspace — Hamper Working Sessions and explicit recovery

Owner-confirmed for the existing Display workspace on 2026-12-18; this behavior remains the local Working Session foundation for the unified Hamper workflow and does not create a separate Display business capability.

- A normal Display entry opens an empty workspace. Mounting the View does not allocate a durable session identity.
- The first successful product Add creates the active local Working Session identity. This remains uncommitted employee intent, not a Hamper/Draft business entity.
- Only one Display Working Session is active in the workspace at a time. Multiple non-empty sessions may coexist in the same authorized employee/device-local scope.
- A non-empty active session is not silently retained when the employee leaves Display, returns to Hamper Kit, starts fresh or switches to another saved session. The employee explicitly chooses keep, discard or stay.
- Keep persists and verifies the current session before navigation/switch; failure blocks the transition and leaves current work available in place. Only explicitly retained non-empty sessions appear in Session Switcher.
- Discard affects only the current active work. It must not delete or overwrite any other previously retained session. Stay cancels the transition.
- A saved session is restored only by explicit employee selection. Display entry never auto-resumes one.
- Removing the last line returns that session to the empty-workspace state and removes it from the recoverable-session list under the agreed persistence contract.
- A legacy non-empty user-scoped Working State, if present at migration time, is preserved as one recoverable session after verified idempotent migration. Empty legacy records are not promoted into sessions.
- This is a logical lifecycle contract, not an approved IndexedDB database/store/key design. Exact schema/version/keying, atomic migration and retention horizon remain implementation gates. No Supabase Working State sync, cross-device session or Realtime channel is implied.

Customer-specific session and PII recovery are outside the current release and must not be implemented as dependencies.

## 5. Feature input and processed identity

### 5.1 Seasonal input identity

Each consumer reads the Seasonal cache metadata and uses a stable identity containing:
- source dataset ID (`ton-gia`);
- release ID and snapshot date;
- exact Shared Cache source commit ID (legacy cachedAt fallback only where required);
- source schema version;
- Seasonal derived-cache schema and processor version;
- Hamper feature cache schema and feature calculation/processor version.

Do not use only snapshot date or release label as identity. A same-date release with a different commit identity must be detected.

### 5.2 Current feature identities

- Custom Hamper: Seasonal product-cache identity **plus** Hamper projection/calculation schema version. The identity is retained with the source-derived projection and any Working State that depends on it.
- Picked list: authoritative Context revision and last successful snapshot refresh time; it is not keyed to the Seasonal product snapshot identity.
- Ready-made: future upstream kit-feed identity/version plus any explicitly mapped Seasonal product-cache identity used for enrichment. This is deferred and has no current-release dependency.

No Customer-specific processor, cache identity or schema version is part of the current release.

A changed source invalidates only affected outputs. An unchanged complete identity must reuse the current Feature Cache without recalculation or redundant writes.

## 6. Reconciliation lifecycle (PCR-01)

Each capability owns an app/session-scoped consumer independent of whether its View is mounted.

1. Reconcile on authenticated app/session startup.
2. Receive relevant committed source/derived-cache invalidation signals.
3. Re-read the authoritative Seasonal derived cache; never trust event payload data.
4. Compare the complete current input identity with the identity persisted alongside the Feature Cache.
5. If unchanged, do no business recomputation or redundant write.
6. If changed, compute only affected feature output in the background.
7. Validate the complete candidate output.
8. Commit output and processed-input identity atomically; verify by read-back.
9. Notify the active View to reread its feature-owned state; do not mutate DOM directly.
10. Preserve LKG and the prior processed marker on failure; retry through the feature-owned recoverable policy.
11. Reconcile on foreground/pageshow/online/startup to recover missed local invalidations; do not poll Cloud/API.

Use the existing lifecycle primitive where compatible. The derived-cache event bridge must not race by reading Seasonal output before the Seasonal transaction completes. If an event is missed, startup/foreground local reconciliation repairs it. No app-wide scheduler or new universal cache manager is justified.

### 6.1 Source change while employee is working

- Keep employee-entered Working State separate from source-derived cache output.
- Do not silently delete or replace a selected Product Line when a source row changes.
- Retain the source snapshot identity captured by the Working State.
- Reconcile current availability/price/identity as a separate current-source view.
- Apply an explicit business rule when the new source makes the operation unsafe; do not mutate the employee's intent.
- If a source row becomes ambiguous/unavailable, preserve the captured reference and require an explicit resolution before a commit that depends on it.

## 7. Product identity, stock and price integrity

### 7.1 Product identity

- Preserve Seasonal `rowId` and its source identity mode.
- Never merge rows solely because GOLDCODE matches.
- Preserve barcode as text; do not strip leading zeros or infer barcode semantics.
- Treat `identityAmbiguous=true` as an explicit ambiguity, not a unique product.
- The exact resolution policy for ambiguous rows is a commit gate; default safe behavior is to block ambiguous identity from a committed Product Line until resolved.

### 7.2 Stock

- Current Seasonal `stock` is a parsed integer or null from a snapshot.
- It is not a live reservation/availability service.
- Display it with snapshot context where useful.
- Do not reserve, issue or decrement stock.
- Owner policy is explicit: insufficient/unknown stock requires acknowledgement but does not block Hamper confirmation; ambiguous identity and invalid composition remain hard blockers.

### 7.3 Price

The current Seasonal derived row has `displayPriceRaw`, while raw `GIÁ BÁN` remains in `sourceColumns[5]`. Seasonal does not own the Hamper-applied-price interpretation. The owner-approved Hamper parser contract is in [Owner Decisions §2.2](./OWNER_DECISIONS_AND_NEXT_PLAN.md) and VS-01A §6; Display applies it in a versioned, feature-owned projection.

Therefore:
- Preserve the raw display-price text and source identity for traceability and parser reprocessing.
- Use a clear numeric program price only when it is an ordinary unit price with no special/non-unit condition; compare against a valid regular unit price only when both are comparable.
- A clear regular numeric price is the safe fallback; the Seasonal `GIÁ BÁN` value may be used only when it is itself one unambiguous numeric unit price.
- Use a standalone numeric CLEAR only when its unit-price meaning is unambiguous.
- For gift, BOGO, combo, bundle/lô or other conditional/non-unit offers, use the safe regular price where available and preserve the offer as a note. Never infer gift value, bundle economics or discount percentage.
- If no safe applied unit price exists, leave the line unresolved. Do not treat null as zero or expose a partial sum as the complete Hamper total.
- The UI consumes the typed Display projection; it must not re-parse raw source strings or infer price status from labels.
- Keep Customer budget per set as an independent planning value, not a price override.

The business interpretation is owner-confirmed; remaining implementation evidence includes typed projection/provenance, parser fixtures, valid unit-price comparison, precision/rounding behavior and price-drift reconciliation before authoritative price-dependent commit. No alternate price dataset or duplicate Seasonal parser is introduced.

## 8. Transient work, commit and authoritative shared state

### 8.1 Local work lifecycle

```text
No active work
  -> employee begins an actual task
  -> transient local Working State
  -> composition / validation / review
  -> explicit employee confirmation
  -> durable frozen commit intent + request identity
  -> authoritative Supabase transaction
       -> confirmed success + receipt
       -> authoritative read-back
       -> local committed-record cache commit
       -> safe transient-state cleanup
       -> post-commit Realtime invalidation
       -> other devices authoritative reconciliation
       OR
       -> unknown outcome: retain intent and reconcile same request identity
       -> definitive rejection: preserve Working State and show actionable business reason
```

No cloud write or Realtime event is emitted for transient work. A successful local Working State checkpoint is not a committed Hamper.

### 8.2 Commit contract

A commit operation must:
- freeze a canonical payload and stable idempotency/request ID before network I/O;
- include stable Context identity, expected Context revision, source snapshot provenance, every Hamper configuration and Product Line, and revision-bound stock-acknowledgement evidence where applicable; no Customer fields or branch/site scope are part of this release;
- validate the actor/session and payload on the server;
- atomically persist the complete Context aggregate: Context metadata, all Hamper configurations, all Product Lines and any required stock-exception evidence; partial parent/child success is forbidden;
- enforce expected revision for an update to an existing record;
- return an authoritative record identity/revision and a receipt bound to the request/payload identity;
- tolerate retry after timeout/ambiguous gateway response without duplicate creation;
- read back the authoritative record and verify its revision/content before reporting success;
- commit the local replicated cache before deleting the corresponding transient Working State;
- emit the post-commit invalidation only after authoritative commit.

Exact SQL schema, RPC shape, RLS policies, grants and Realtime mechanism are not defined here. They require a fresh DEV security/schema design after the architecture gate. No old Hamper table/RPC is assumed to exist.

### 8.3 Cross-device reconciliation

- Supabase is the intended authority for committed single-store Context aggregates. The physical backend contract remains unimplemented and approval-gated.
- Realtime carries a small invalidation/identity/revision signal, not the full Hamper payload or customer PII.
- Receiving devices fetch/read the authoritative record under their authenticated scope.
- Reject stale/duplicate revisions; reconcile by stable record identity and revision.
- Bootstrap a new device from an authoritative committed snapshot.
- On reconnect/foreground, fetch the latest authoritative snapshot; no durable event cursor or replay log is required.
- Update the picked-list cache atomically and verify the committed result.
- Keep offline LKG list content usable; do not claim remote commit while offline.
- Do not use full-data polling or keep an unnecessary persistent connection alive.

Superseded by R4: use private Supabase Broadcast for live invalidation and authoritative snapshot catch-up on open/foreground/reconnect. Do not add a durable cursor, replay log or outbox for the current single-store workload.

## 9. Picked-list read model

The Picked Hamper List cache is a read-only local replica of verified committed Context aggregates from the one custom Hamper workflow.

It should support:
- stable Context ID and its committed revision;
- display title/summary and relevant committed metadata;
- Context revision and updated/committed timestamps;
- source provenance needed for traceability;
- last successful authoritative refresh timestamp;
- delete/tombstone projection only under the owner-confirmed detach/delete and offline invalidation contract.

It must not:
- include uncommitted local work;
- include ready-made catalog entries by default;
- become a second write authority;
- expose employee-private or unapproved personal data in broad list summaries;
- treat a Realtime message as the complete record;
- overwrite a newer revision with a stale replay.

Current release authorization is single-store employee authentication plus server-enforced operation permissions. The actual trusted Owner/employee source and server-side enforcement must be verified against DEV AUTH before schema/RLS work. Customer access/PII and branch/site partitioning are not current-release dependencies.

## 10. Failure, recovery and privacy

| Condition | Required data behavior |
|---|---|
| Seasonal source unavailable | Keep LKG; do not fabricate current catalog data |
| Seasonal processing fails | Keep prior derived cache and processed identity |
| Feature calculation fails | Keep feature LKG and prior processed identity |
| App/tab closes during work | Preserve only according to the approved transient recovery policy |
| Account switches | Never expose one employee's transient Working State to another; lock prior-identity work on account change |
| Commit response is ambiguous | Keep frozen intent/request ID; reconcile before retry or cleanup |
| Server rejects validation | Preserve local Working State and show the actionable business reason |
| Realtime signal is missed | Open/foreground/reconnect snapshot catch-up recovers authoritative state |
| Local committed cache write fails | Do not claim fully reconciled success; retain receipt/intent and retry read-back/cache |
| Storage quota/corruption | Preserve recoverable records where possible; quarantine/diagnose; never silently erase committed state |

The current release has no Customer fields or PII. Realtime payloads must remain minimal and contain no composition, product, price or employee-private data beyond the actor metadata explicitly approved for audit.

## 11. Required decisions before implementation

| Decision | Current state | Gate |
|---|---|---|
| Upstream ready-made kit feed, owner, schema and version policy | Unknown | Blocks ready-made data integration |
| Customer association | Optional relationship on the unified Context | No separate Customer workflow/cache; field persistence and matching follow approved data/privacy contract |
| Display concurrent local sessions and recovery UX | Logical lifecycle specified in VS-01B-02 §6: one active, multiple explicitly retained non-empty sessions, keep/discard/stay, explicit resume | IndexedDB schema/migration and runtime recovery remain blocked pending implementation acceptance |

| Local Working State retention horizon, expiry and cleanup | Existing keep/discard/recovery behavior is specified; exact local retention and safe cleanup remain implementation gates | No arbitrary TTL; cleanup must preserve recoverable work |
| Hamper applied-price interpretation | Owner-approved for Display in Owner Decisions §2.2 / VS-01A §6; Seasonal remains raw and Display must implement a typed projection | Typed projection, parser fixtures, precision/rounding and price-drift evidence remain implementation gates; authoritative commit also requires trusted security/server contract |
| Gift Set adjustment/discount policy | Open | Blocks adjustment UI/calculation |
| Ambiguous product identity resolution | Open; safe default is commit-blocking | Blocks ambiguous Product Line commit |
| Stock unknown/insufficient validation | Explicit acknowledgement required; confirmation allowed after acknowledgement | Persist evidence with committed revision and project across devices |
| Committed Hamper edit/revision | Owner-confirmed Option B; logical reconciliation contract documented in §12 | Runtime/backend remains blocked pending HMP-SPEC-04 security/atomicity approval and HMP-SPEC-05 plan |
| Customer detach / Customer cascade delete / Hamper delete | Owner-confirmed business operations, distinct from micro-edit Save | Requires atomic authorization and snapshot reconciliation; no separate tombstone/cursor store in R4 |
| Trusted employee/Owner authorization | Single-store boundary is confirmed; actual AUTH role source and server-side operation enforcement must be verified | Blocks authoritative writes until verified; no branch/site claim required |
| Ready-made kit use inside customer/display flow | Not confirmed | No cross-flow action until confirmed |

Do not ask the owner to choose a library, cache engine, database object name or motion API. Those are engineering decisions after the business/data contract is clear. Ask only for a business decision that cannot be safely inferred.

## 12. PCR-01 acceptance criteria for Hamper

- One custom Hamper feature cache boundary records the Seasonal input identity and Hamper projection/schema version; Picked List is a separate committed Context replica. Ready-made has a separate future feed/cache boundary only if approved.
- Picked-list committed replica is separate from the single custom Hamper feature cache.
- Seasonal cache remains the normalized projection for loose products and referenced Seasonal items; Ready-made supplied-kit records retain their distinct upstream source. No duplicate Seasonal parser or Supabase product lookup.
- Feature consumers reconcile independent of route mounting and skip unchanged inputs.
- LKG remains usable during refresh/recompute/failure.
- Feature output and processed identity commit atomically and are verified by read-back.
- Source refresh never overwrites employee Working State or silently rewrites selected products.
- No user-managed Draft entity/library or cloud sync of transient work exists.
- Only explicit authoritative Save of the complete Context creates/updates shared Hamper state.
- Realtime is post-commit invalidation; receivers read authoritative record/revision.
- Retry is idempotent; ambiguous outcomes cannot create duplicate Hamper records.
- Picked List contains only fully committed and read-back-verified Context aggregates and recovers missed events.
- No generic background sync/progress/loading UI is shown.
- Customer name/phone may be entered at final Review when the employee needs a Customer association; do not persist Customer PII in Working State or Realtime payloads. Customer persistence/matching must be source-audited.
- Offline, account-switch, multi-tab, interrupted commit, snapshot catch-up and two-device cases are tested.
- No schema, RPC, migration, Realtime channel or Production change is treated as approved by this architecture document alone.


## 13. Integrated architecture gate and implementation blockers

The binding decision and readiness matrix is [HMP-RD-04 Architecture Gate](./HMP-RD-04-ARCHITECTURE-GATE.md).

The Seasonal projection preserves `displayPriceRaw` and raw source columns; it does not itself expose a Hamper-applied-price contract. The owner-approved Hamper price interpretation is recorded in [Owner Decisions §2.2](./OWNER_DECISIONS_AND_NEXT_PLAN.md). Display must produce a versioned typed price projection from that contract. Local monetary totals are valid only when every selected line has a safe applied unit price; if any line is unresolved, withhold the complete numeric total. Authoritative price-dependent commit remains gated by the server-side commit/security contract and any remaining price precision/rounding evidence. No UI may infer price directly from raw source text.

AUTH establishes employee identity and live session, but does not provide a complete module permission matrix or a verified Hamper site/branch authorization claim. Client `EmployeeSession` fields are presentation context, not server authorization. Supabase Hamper schema/RLS/RPC/Realtime writes remain blocked until trusted scope, customer PII policy and server-side permissions are approved.

The first-release Working State is local-only and distinct from any business Draft. It is scoped to the authenticated employee/device and is not synchronized across devices. Customer is an optional association selected at final Review; no external Customer master is assumed. Local persistence of Customer identifiers across session recovery remains a privacy/retention engineering gate. See the gate for the current commit, ambiguity, stock, retry and reconciliation contracts.


## 14. Owner decision reconciliation — 2026-12-18

The current binding scope and lifecycle decisions are recorded in [HMP-RD-04 §14–16](./HMP-RD-04-ARCHITECTURE-GATE.md), [HMP-SPEC-05](./HMP-SPEC-05-INTEGRATED-IMPLEMENTATION-PLAN.md) and [Owner Decisions & Next Plan](./OWNER_DECISIONS_AND_NEXT_PLAN.md). The release has one custom Hamper workflow for one internal store, optional Customer association at Review, one feature cache and no branch/site partition. The existing Display workspace remains the runtime foundation. One Context is the transaction/revision aggregate; it contains one or more Hamper configurations and Product Lines. The feature cache owns employee-scoped Working State and a separate local Edit Working State; Picked List is only a verified committed Context replica. The existing Hamper-owned GIÁ BÁN HIỂN THỊ interpretation remains the approved price contract; do not create a second parser or reopen its business semantics. Daily stock publication is the owner-confirmed cadence; use actual snapshot date/release/commit identity and do not invent a fixed TTL. Stock shortage/unknown requires acknowledgement but does not block confirmation after acknowledgement. Archive/Restore is superseded by explicit Customer detach, Customer cascade delete and one-Hamper delete. No user-facing Restore window applies. Runtime, ED and PCR-01 proceed together in dependency-ordered vertical slices; no documentation-only prerequisite or prototype gate. Remote backend writes remain gated by the R4 contracts and explicit R5 authorization.

## VS-01A Display-specific PCR-01 contract

See [HMP-VS-01A Display Discovery](./view-specs/VS-01A-DISPLAY-DISCOVERY.md) §§6–8 and §14 for the owner-confirmed applied-price projection, source refresh behavior, stock-zero collection decision, Working State isolation and commit boundary.

Implementation implications:
- Display consumes Seasonal Derived Cache from `ton-gia`; no raw ETL read or alternate price dataset.
- Reconcile every Display-relevant source-derived field incrementally; never overwrite employee Working State.
- Keep raw display-price text, applied unit price, regular/reference price, promotion note and valid discount presentation separate.
- Before commit, a changed price is surfaced and recalculates the working total; stock-zero for a selected line requires employee collection resolution.
- Commit confirms physical collection. After commit/Realtime, source snapshots do not mutate committed content. During committed-record editing, unchanged lines retain their prior collection confirmation; only new/changed lines are reconfirmed when applicable.
- These are data/business contracts, not authorization to implement a cache, runtime UI or Supabase writes.


## 15. Display runtime reconciliation — price source, stock display and motion/data feedback — 2026-12-18

This section binds PCR-01 data truth to the owner-requested VS-01B-02 presentation requirements and current PR #390 implementation.

### 15.1 Source-field ownership and price projection

- Seasonal Derived Cache remains the sole product source; Display does not read raw ETL files or invent an alternate product-price source.
- **GIÁ BÁN HIỂN THỊ** is the primary source for price interpretation. Its raw value is retained in the source projection as displayPriceRaw.
- **GIÁ BÁN** is a separate regular-price input exposed to the Display adapter as regularPriceRaw; it may be used as comparator/fallback only when it is a clear standalone numeric unit price.
- Display owns the versioned parser and typed projection. Preserve raw text, parser version, effective unit price, regular/reference price, presentation kind, discount metadata and promotion note.
- Presentation never parses source strings and never calculates a separate price rule.

Current implementation uses DISPLAY_PRICE_PARSER_VERSION = 7 in displayPriceParser.ts. The adapter calls parseDisplayPrice(row.displayPriceRaw, regularPriceRaw); the regular field is read separately from the normalized source row. The typed projection preserves explicit source program tags alongside price semantics and is then used by Search, Detail, Working Session lines, Basket and Review.

### 15.2 Binding display semantics

| Source condition | Projection / UI behavior |
|---|---|
| One valid regular or standalone numeric price | One displayed price; do not duplicate a second price |
| One ordinary program numeric price, no valid regular comparator | One displayed price |
| Valid ordinary program numeric price + valid lower-comparable regular price | Program price is effective; regular price is reference/struck; percentage only from valid numeric unit prices |
| Special/non-unit/conditional program | Safe regular unit price remains effective; special source wording is preserved as promotion note; no invented discount or unit economics |
| Ambiguous/multiple program values | No arbitrary amount selection; retain source condition and use only safe regular fallback, otherwise unresolved |
| No safe numeric unit price | Effective price is null; line unresolved; no complete numeric total |

A numeric total is complete only if every selected line has a safe applied unit price. An unresolved line is never treated as zero. This applies to Search, Detail, Basket, Review and retained Working Sessions.

### 15.3 Stock snapshot presentation

- Positive snapshot quantity: **Còn hàng · [quantity]**.
- Zero or negative quantity: **Hết hàng**; never expose bare 0 as employee-facing availability.
- Null/unknown source quantity remains **Tồn chưa rõ** (or equivalent unknown state), never silently available or out of stock.
- Search Result and Product Detail use the same source snapshot and semantic state.
- This is read-only snapshot information. It does not reserve, decrement or guarantee stock at collection. Zero/negative/unknown is an availability exception, not an Add prohibition: an employee may select planned demand. Review requires explicit acknowledgement of shortage/unknown before Commit; unresolved identity/source rows still block selection.

### 15.4 Data changes and feedback

- Source refresh reconciles the Display projection and Working State without replacing employee intent.
- Price, promotion note and stock changes update only affected result/detail/line/total regions.
- Feedback is causal and local. Do not replay the whole View or add layout-shifting banner/toast for routine snapshot changes.
- Transient success/failure cues do not add visible text; use local icon/state/semantic-color/controlled-motion response. Persistent business conditions and actionable data errors remain visible.
- Reduced Motion preserves state truth/readability while suppressing non-essential movement.
- Motion is a presentation response to a completed source/state transition; it never implies persistence, stock reservation or commit success.

PR #390 supplies the current implementation baseline and test evidence. It does not close actual-source fixture verification, physical-device review, Mobile Dock behavior or owner acceptance. See [VS-01B-02 §17](./view-specs/VS-01B-02-DISPLAY-WORKSPACE.md) and [Implementation Status §24](./IMPLEMENTATION_STATUS.md).

## 12. Owner-confirmed committed Hamper edit — PCR-01 reconciliation contract

**Decision authority:** Owner selected direct editing (Option B) on 2026-12-25. “Direct” describes the employee experience (open the existing Picked Hamper and edit it), not an in-place write to the committed record. The employee edits a separate local Working State based on a verified committed revision. The committed Picked List projection remains read-only and unchanged until a new revision is authoritatively committed and read back.

### 12.1 Three separate data objects

1. **Committed authoritative Context:** server-owned record and current monotonic revision. Only accepted Save/Commit changes it.
2. **Picked List replica:** read-only local projection of the last verified committed revision. It is never the editing buffer and never receives uncommitted values.
3. **Edit Working State:** local, employee-scoped working copy containing the target Context ID, captured base revision, base snapshot/reference, local composition, dirty-scope metadata and recovery/submission state. It is not a shared Draft entity and is not Realtime-synchronized.

Opening an existing Picked item creates/opens an Edit Working State from the latest verified committed snapshot. It does not mutate the Picked List row. The previous committed projection remains available while the employee edits, reconciles or abandons the work.

### 12.2 Three-way reconciliation model

Use three inputs:
- **Base (B):** exact committed snapshot/revision from which this edit began, or the last base accepted by a completed reconciliation.
- **Local (L):** employee's current Working State.
- **Remote (R):** latest authoritative committed snapshot fetched after a change notification or stale-revision rejection.

Compare changes from B to L and B to R by stable field/child identity. Never merge by array index, display label, product name or GOLDCODE alone.

| Local change | Remote change | Required result |
|---|---|---|
| No change | Changed | Accept remote value into working state |
| Changed | No change | Preserve local value |
| Both changed to same normalized value | Same change | Treat as converged; no conflict |
| Both changed same field/scope to different values | Different change | Explicit conflict; employee resolves |
| Local changes one stable line; remote changes another stable line | Disjoint | Merge, then recalculate affected totals |
| One side deletes a line while the other edits that line | Delete vs edit | Conflict; never silently resurrect or discard |
| Both add distinct stable line IDs | Independent additions | Merge if all invariants hold |
| Same stable ID added with different content | Identity collision | Block and require resolution |
| Parent/Context deleted remotely | Any local edit | Mark edit invalid/deleted; preserve local work for inspection/export only if permitted; never recreate by stale Save |

After a successful merge, the new Remote snapshot becomes the new base and the merged result remains the employee's local Working State. Preserve provenance of unresolved conflicts and the employee's selected resolution. A conflict is not resolved merely because the UI hid its warning.

### 12.3 Conflict scope and invariants

- Aggregate concurrency boundary is the **Context**, because one Save may affect multiple Hamper configurations, their Product Lines, stock-acknowledgement evidence and Context totals. Every accepted Context mutation advances the Context revision.
- Stable Context ID, Hamper ID and Hamper Line ID are required. A line ID represents the logical line; product identity is a separate source reference. Do not use product identity as the line's edit identity.
- Scalar fields (e.g. Hamper name or configured Hamper count) conflict when both sides changed the same field differently.
- Product Line quantity, applied-price snapshot/provenance and product source identity are separate scopes. If both sides change any one scope, compare that scope independently; price/source changes that invalidate the other side's assumptions require review even when quantity is disjoint.
- Add/remove/replace of a Hamper configuration or Product Line is structural. Delete-vs-edit, Context/Customer/Hamper deletion or a change that invalidates a dependent local operation is blocking.
- Ordering/reordering is not assumed to be semantically irrelevant. Until ED/business confirms whether order is meaningful, concurrent reorder against edits to the same collection is a conflict; do not silently reorder.
- Recalculate per-line totals, per-Hamper totals, extended totals and Context aggregates from the reconciled composition using the approved calculation/price contract. Persisted/displayed derived totals are not merge authorities.
- Do not merge across different Context IDs, different employee/site scopes or incompatible schema/processor versions.

### 12.4 Realtime invalidation and snapshot recovery contract

Realtime is a prompt to check for change, not a durable queue and not authoritative content.

- A committed mutation has an authoritative aggregate revision. A database-triggered private Broadcast is emitted after commit. R4 does not add a separate durable outbox/change-feed table; missed notifications are recovered by an authoritative snapshot read on open/foreground/reconnect.
- Event payload is minimal: event identity, Context ID, capability kind, new revision, mutation kind and committed timestamp. No customer name/phone, product composition, prices or full business payload.
- Receiving client deduplicates/coalesces invalidations and compares the returned authoritative revision. It never applies event payload as business data.
- On startup, foreground and reconnect, fetch the latest authoritative Picked List snapshot and reconcile atomically. Realtime subscription alone cannot prove no event was missed; no durable cursor is used.
- If a Context read is unauthorized, deleted or unavailable, do not retain it as current/verified. Show the correct access/deleted/stale state without exposing data from another scope.
- Update the committed Picked List replica atomically only after authoritative read-back validates identity, revision and content. Preserve the prior LKG replica if the read/cache transaction fails and mark it stale.
- For an active Edit Working State, do not replace the screen or local data when an event arrives. Fetch R, run three-way reconciliation and notify the employee. The employee's local intent remains available through interruption/reload according to the approved local retention policy.

### 12.5 Save, offline and multi-tab behavior

- Local editing and local checkpointing may continue offline. A new authoritative Save cannot be reported as successful while offline; the UI must distinguish “local changes saved on this device” from “Hamper updated for everyone”.
- On reconnect, refresh the target Context before Save. If the base revision is stale, reconcile before enabling final confirmation.
- The final Save carries expected/base revision and one idempotency key bound to the immutable submission snapshot. A server-side atomic compare-and-swap is mandatory.
- If another employee commits after the client read but before Save, server rejects the stale revision and returns a conflict outcome; client fetches R and repeats reconciliation. Client-side preflight alone is insufficient.
- If the request outcome is unknown, retain the frozen request identity/payload and query that same request. Never mint a new key for blind retry.
- Two tabs/devices for the same employee are separate local editors. They follow the same revision contract; local tab state is not assumed shared or mutually exclusive. A stale tab must reconcile.
- If the user changes account or loses authorization, lock the Working State from the new identity. Never submit it under another employee's credentials.

### 12.6 Deletion and tombstone safety

- A committed Context deletion is a distinct authorized mutation with its own expected revision, idempotency and audit contract.
- Customer deletion is an owner-confirmed current business operation: it deletes the Customer and all Hamper data belonging to that Customer after explicit employee confirmation. The authoritative transaction must be atomic, revision-checked, idempotent and server-authorized; offline replicas must not resurrect the deleted aggregate.
- Deletion is committed atomically and audited. The next authoritative snapshot removes the deleted record from local replicas; stale Edit Working State cannot recreate it because Save requires the current target and expected revision.
- Any editor of the deleted Context receives a clear deleted/access-changed outcome. It may not Save a stale revision or silently recreate the Context. A separate explicit copy/new-Context action is required if business later authorizes it.
- Physical purge timing, legal retention, audit fields and recovery policy remain privacy/legal/security gates; a tombstone is not permission to retain PII indefinitely.

### 12.7 Explicitly unresolved implementation decisions

The physical schema and RPC contract are defined by the R4 architecture record and finalized at R5. The server must enforce active employee authorization, atomic Context revision, idempotency, post-commit private Broadcast and uncertain-outcome read-back. No durable cursor, outbox or tombstone store is required for the current single-store workload; authoritative snapshot catch-up is the recovery mechanism. Customer field/PII policy remains a pre-schema gate. HMP-SPEC-05 and HMP-RUNTIME-IMPLEMENTATION-PLAN define implementation slices.

### 12.8 Employee-visible states and acceptance scenarios

The ED must represent these states distinctly; do not collapse them into one spinner or generic “syncing” badge:

| State | Employee-visible meaning | Allowed action |
|---|---|---|
| Clean | Local edit base matches latest verified committed revision; no local changes | Edit or exit |
| Editing | Local changes exist only on this device | Continue editing, Review, Save, or discard with confirmation |
| Remote update detected | Another employee has saved a newer revision | Continue reading current screen; reconciliation starts without replacing local work |
| Reconciling | Latest authoritative revision is being fetched and compared | Editing may be temporarily paused only for affected scopes; do not allow Save |
| Conflict needs review | Same-scope or structural conflict remains | Resolve each conflict; Save remains blocked |
| Ready to save | Reconciled working copy is based on latest verified revision and has no unresolved conflict | Explicit Save |
| Saving | Frozen submission is in flight | Prevent duplicate confirmation; retain request identity |
| Outcome unknown | Request may have committed but confirmation is unavailable | Verify same request; do not create a second request |
| Saved and verified | New revision is confirmed by authoritative read-back | Return/update Picked List projection |
| Deleted/access changed | Target was deleted or is no longer readable/writable | Block Save; preserve safe local work for explanation/recovery, never resurrect |

Notification must identify that another employee updated the Hamper/Context and whether reconciliation is complete or employee action is required. Do not expose the other employee's private data beyond the minimum actor label permitted by the employee directory/privacy contract. The active screen, scroll/focus position and local edits remain intact.

Minimum acceptance scenarios:
1. Two employees open the same revision; A saves a quantity change; B receives the event, retains unrelated local name change, accepts the remote quantity and can save a new revision.
2. A and B change the same quantity differently; the later Save is rejected as stale, B sees a conflict and must explicitly choose/re-enter a value before retry.
3. A changes Hamper 1 while B changes a line in Hamper 2; disjoint changes merge and all affected totals are recalculated exactly once.
4. A edits a line while B deletes that same line; conflict is explicit and neither silent resurrection nor silent data loss occurs.
5. B deletes the Context or Customer aggregate while A edits; A is notified, Save is blocked and stale state cannot recreate the record.
6. Event arrives twice or out of order; the committed projection never regresses.
7. Event is missed while A is offline; reconnect/startup authoritative snapshot catch-up fetches the latest aggregate before Save.
8. A loses network after pressing Save; the same request identity is verified before any retry and no duplicate revision is created.
9. Local cache write fails after server commit; the receipt is retained and read-back/cache repair is retried without re-submitting the mutation.
10. Two tabs for the same employee edit from the same base; the second stale Save follows the same conflict path as another employee.
11. Employee account changes during local editing; the previous user's Working State is locked and cannot be submitted using the new identity.
12. A source product row changes or becomes ambiguous during reconciliation; the employee's selected line is preserved but marked unresolved under the existing product-source contract.

These are target acceptance requirements, not completed tests. HMP-SPEC-05 must map each scenario to deterministic fixtures, service tests, browser tests and multi-device/device acceptance evidence. CI passing alone cannot establish the real two-employee/device behavior.


## 13. Single-store stock-demand validation and Review consistency — 2026-12-25

### 13.1 Scope and authority

The current Hamper deployment is scoped to one internal store. Do not introduce branch/site IDs, branch partitioning, branch selection or cross-branch inventory into the current data model. Employee identity and authorization are separate concerns. Customer is an optional association on the unified Context; a Context without Customer has a null Customer association and remains fully valid. Do not create a second Customer feature cache or separate commit path. Customer field persistence and matching remain gated by the data/privacy audit.

### 13.2 Source facts and derived demand

- Stock is sourced from the existing Seasonal Derived Cache projection; do not create a parallel stock source.
- Preserve stable source product identity and the exact snapshot/release/commit identity and freshness metadata used for the Review decision.
- For each Context, aggregate product demand across all Hamper configurations:
  `requiredQty(productId) = Σ(configuration.lineQty(productId) × configuration.hamperCount)`.
- `shortageQty = max(0, requiredQty - availableSnapshotQty)`.
- The aggregation key is the stable source product identity, not product name, barcode text alone, display label or array position.
- Derived demand is recalculated from the current composition and count. It is never stored as an independently editable source of truth.
- Do not multiply an already-extended demand value a second time. Monetary totals and inventory demand remain separate projections.

### 13.3 Snapshot validity and revalidation

- Missing, malformed, negative or stale-beyond-approved-policy stock is unresolved, not available and not zero by inference.
- The freshness threshold must be grounded in the actual Seasonal snapshot contract and operational cadence; do not invent a duration in SPEC.
- A stock/source refresh invalidates prior feasibility results for affected product identities. Recompute without overwriting employee edits.
- Review computes continuously/local-first; final confirmation performs a last validation against the latest valid local snapshot available to the client.
- The check is a snapshot feasibility check only. It does not lock/reserve stock, decrement inventory or guarantee no other store activity consumes stock after the snapshot.
- In edit mode, preserve prior collection confirmation for unchanged committed lines; validate new/changed demand and any quantity increase according to the collection contract. A changed Hamper count must re-evaluate aggregate physical demand.

### 13.4 UI state contract

Expose one of these Context-level states:
- `available`: all required quantities are covered by valid stock snapshots.
- `shortage`: one or more product identities have insufficient stock.
- `unknown`: one or more required product identities have missing, malformed or stale stock evidence.

Each affected product row must expose required quantity, available snapshot quantity, shortage (when calculable), source freshness and a clear resolution path. Shortage and unknown stock are **acknowledgement-required exceptions, not confirmation blockers**. The employee may confirm the selected composition/count after explicitly acknowledging the exception. Invalid or ambiguous product identity, malformed composition and failed price/business validation remain blockers. Keep the local Working State and composition intact while the employee reviews the exception.

### 13.5 Acceptance invariants

- One Hamper A×1/B×2/C×3, four Hampers: demand A=4, B=8, C=12.
- B snapshot=3 means shortage=5; explicit acknowledgement is required, after which the employee may confirm.
- Across multiple configurations, demand for the same stable product identity is summed before comparison.
- Same label but different product IDs are not combined.
- Exact availability boundary needs no shortage acknowledgement; any positive shortage requires explicit acknowledgement but does not block confirmation.
- Snapshot change between Review and confirmation triggers recomputation.
- Quantity changes update stock demand and monetary totals independently.
- No stale derived demand, silent quantity clamping, reservation or decrement is permitted.


## 12.9 Stock exception acknowledgement and cross-device contract — owner correction 2026-12-25

- A known stock shortage does not stop the Hamper confirmation workflow. It changes the confirmation from a normal confirmation to an **exception-aware confirmation** requiring an explicit employee acknowledgement.
- Unknown/stale/unusable stock is not classified as sufficient. It is displayed as availability unknown and also requires explicit acknowledgement before confirmation. An unresolved/ambiguous product identity or invalid line composition remains a hard data-integrity blocker because the system cannot safely attribute demand.
- Confirmation must persist an immutable stock-evaluation record or equivalent revision-bound evidence: stable product identity, per-Hamper quantity, configured Hamper count, aggregate required quantity, evaluated snapshot identity/time, available quantity or unknown reason, shortage quantity when calculable, acknowledgement actor/time and the committed Hamper revision. Do not store only a transient UI boolean.
- The confirmation record is a statement of selected demand and acknowledged stock exception. It is **not** a stock reservation, inventory decrement, purchase order, supplier request or guarantee of physical availability.
- If employees intend to order missing goods later, the confirmed shortage must remain visible from the committed Picked Hamper List on every device. A later replenishment workflow may resolve/annotate the shortage; do not imply that a purchase-order workflow already exists.
- On other devices, the authoritative commit/event invalidates the prior projection; clients fetch the latest authoritative snapshot and render the same confirmed composition, Hamper count and stock-exception record. Realtime event is only an invalidation signal, not the full payload.
- Two employees confirming/editing concurrently still use expected-revision compare-and-swap and idempotency. Stock acknowledgement does not bypass revision conflict handling or authorize stale overwrite.
- A newer stock snapshot after confirmation may update the **current availability view**, but must not rewrite the historical snapshot/acknowledgement evidence attached to the committed revision. Show both the confirmed evaluation and latest known availability where useful.


## Owner correction — unified Customer-first Hamper Context with optional Customer identity (2026-12-25)

This decision supersedes every conflicting 2026-12-25 statement that Customer is excluded, deferred, future-only, or not part of the current Hamper workflow. It also supersedes any interpretation that Display and Customer are two separate creation workflows.

**Binding business interpretation**

1. There is one Hamper workflow and one Context aggregate. Customer is the primary/generalized business model, but Customer identification is optional at Review; it is not a separate workflow selector or a prerequisite for composing a Hamper.
2. The employee always composes Hamper(s) in the same workspace. At Review, the system derives the presentation and association from the Customer information actually supplied/selected:
   - **No Customer identified:** Customer fields remain empty/null. The Context is a valid no-Customer/display-style Hamper record. The normal case is one Hamper configuration; do not create a fake Customer or require Customer data.
   - **Customer identified:** associate the Context with that Customer. The Customer Context can contain multiple Hamper configurations, because one Customer may pick multiple baskets. Present and manage the result in the Customer context.
3. The two cases are one data model, not two capabilities, caches, workflows, commit paths or Picked List systems. Use one Context → zero-or-one Customer association → one-or-more Hamper configurations → Product Lines. Customer association is nullable; the Context and Hamper identity remain valid without it.
4. The generalized model must support the more expressive Customer case (one Customer Context with multiple Hampers) without making the common no-Customer/display case cumbersome. A no-Customer Context normally contains one Hamper, but this is a UI/business default, not a schema cardinality restriction.
5. Review must not ask the employee to choose “Display” versus “Customer”. It determines the case from the resolved Customer state. If all Customer-identifying fields are empty and no existing Customer is selected, treat it as no Customer. If Customer details are partially entered or ambiguous, do not silently create/match a Customer or misclassify the data; show a clear completion/resolve path and preserve the composition.
6. No Customer information is required. The default Context has no Customer association. Do not create a Customer record from empty or partial input, and do not build lookup/matching as a dependency. If a future release voluntarily supports Customer association, its PII fields and privacy rules must be separately approved; no external Customer master/feed is assumed.
7. Both cases use the same explicit Context Save, revision, local Working State/Edit Working State, shared Picked Hamper List, concurrency, Customer detach/delete and authoritative read-back contracts. Customer association and its authorized fields are included in the same atomic Context aggregate when present.
8. No Customer-specific second cache is required. Keep one Hamper feature cache boundary and the shared committed Picked List replica. Customer association and Customer presentation are projections/relationships within the unified model, not a separate writable cache or workflow.
9. Ready-made Kit remains separate and deferred. Single internal store remains the current deployment scope. Existing stock acknowledgement, price interpretation and employee/Owner permissions remain unchanged.

**Required specification reconciliation**

- Reopen Customer as an in-scope optional association and Review branch, not a deferred feature.
- Define privacy, visibility, retention and audit only for Customer PII voluntarily collected or persisted. No-Customer Hamper composition and Save must not depend on Customer data.
- Define how the Picked List presents no-Customer single-Hamper Contexts versus Customer-associated multi-Hamper Contexts without splitting the underlying aggregate.
- Keep Customer matching/selection out of the current no-Customer delivery path. If a future owner-approved optional Customer source is introduced, audit that source before defining matching rules.
- Update ED, PCR-01, RD-04 and SPEC-05 consistently. Do not initialize runtime or change schemas until the complete corrected specification and plan are approved.

This is a binding correction to the business model, not implementation authorization.

## Customer intake ownership and initial provider hypothesis (2026-12-25; superseded by Hybrid owner correction below)

This section records the current owner input as a logical data contract only. It does not define or authorize physical SQL/IndexedDB schema changes.

### Data ownership boundary

| Data | Logical owner | Persistence meaning |
|---|---|---|
| Customer name | Customer profile | Optional identity attribute only when the employee chooses to associate a Customer; never required for Context/Save |
| Phone number | Customer profile | Optional matching hint when voluntarily supplied; never required or unique; normalization/duplicate handling cannot block no-Customer flow |
| Business/company name | Customer profile | Optional |
| MST | Customer profile | Optional; validate format only after business/jurisdiction rules are specified |
| Requested Hamper quantity | Context/request | Per-request planning value; not a permanent Customer attribute |
| Budget | Context/request | Per-request planning value; per-Hamper vs total-Context basis remains unresolved |
| Hamper configuration quantity | Hamper configuration | Actual number of identical physical Hampers represented by that configuration |
| Product Lines | Hamper configuration | Selected product identity and composition quantities |

Do not collapse requested quantity into the sum of configured physical quantities: preserve the distinction between planning target and actual composition where both are needed. Do not assume the historical “budget per set” semantics. Customer association remains nullable; no Customer row is created for a Context without Customer.

### Review resolution

- Empty Customer identity inputs and no selected existing Customer resolve to a Context without Customer.
- Customer identification is optional. No name, phone or lookup is required for any Context. If an employee voluntarily starts identifying a Customer but the identity is partial or ambiguous, keep the composition intact and let the employee clear the optional identity and continue as no-Customer; never auto-attach an uncertain Customer.
- Existing Customer lookup by phone must be audited for canonicalization, country code, formatting, duplicate records, shared business phone numbers, and collision handling before the matching contract is finalized.
- Optional company name and MST enrich the Customer profile but do not determine whether the Context is Customer-associated.
- Customer fields are included in the same atomic Context commit only when the association is resolved and the employee is authorized to persist them.

### Initial Cloudflare-first hypothesis (superseded)

Historical initial hypothesis (superseded by R4 on 2026-12-30): Workers/D1 as a candidate aggregate store and provider not preselected. Current binding allocation is Supabase Postgres as the sole committed Hamper aggregate owner, with existing Cloudflare Auth and snapshot Workers retained. See HMP-R4-FREE-FIRST-ARCHITECTURE.md.

Durable Objects are an optional coordination/event-delivery component, not a parallel database. Use them only if the required live cross-device behavior cannot be met acceptably with a simpler event/cursor mechanism. KV is non-authoritative configuration/cache only. R2 is for object files or retained artifacts when required; it is not needed merely to generate a quote locally. Queues, Workflows and Cron are workload-driven additions, not default dependencies.

Supabase is part of the shared platform portfolio alongside Cloudflare. Evaluate Supabase Postgres/Auth/Realtime/Storage and Cloudflare Workers/D1/DO/R2/KV by function. Define one source of truth for each authoritative business data domain; avoid dual-authoritative writes.

### Quota and resilience implications

**Current Hamper allocation — R4A closed:** Supabase Postgres is the single committed aggregate owner. D1 is not selected for Hamper, so D1 row-read/write quotas are not part of this feature's capacity model. Design against published Supabase Free, Cloudflare Workers Free and R2 Free quotas; use bounded queries, compact projections, batched Context commits, minimal post-commit Broadcast and measured workload. Do not require Billing API access or introduce a paid-only dependency.

Reference: [Workers limits](https://developers.cloudflare.com/workers/platform/limits/), [D1 pricing](https://developers.cloudflare.com/d1/platform/pricing/), [D1 limits](https://developers.cloudflare.com/d1/platform/limits/), [Durable Objects limits](https://developers.cloudflare.com/durable-objects/platform/limits/), [Supabase pricing](https://supabase.com/pricing/).

No schema, migration, API, Worker, Realtime or Supabase implementation is authorized.

## Owner correction — provider portfolio and Context orchestration (2026-12-25)

This correction supersedes the earlier Cloudflare-primary/Supabase-conditional-only interpretation.

### Provider allocation

Cloudflare and Supabase remain a shared RetailOS platform portfolio. The earlier open provider comparison is superseded for Hamper by R4A: Supabase Postgres owns the committed Hamper aggregate; Supabase private Broadcast is invalidation-only; existing Cloudflare Auth/Data Workers and R2/SnapshotHub retain their current roles. Continue evaluating other providers for other domains, with one authoritative owner per domain and no planned paid dependency.

A domain may use one provider while another domain uses the other. Each authoritative data domain has exactly one write owner. Cross-provider event delivery is an integration boundary, not a second source of truth. Avoid synchronous cross-vendor fan-out in the critical commit path unless necessary. Require idempotency, retry/recovery and observable degradation when a provider quota is exhausted.

The historical D1-vs-Postgres selection gate below is superseded by R4A. R4C must now prove the selected Postgres transaction contract:
- Context aggregate atomicity and revision compare-and-swap under concurrent saves.
- Query/index patterns and expected reads/writes at whole-RetailOS scale.
- Realtime invalidation, reconnect and missed-event recovery.
- Auth identity mapping and server-side employee/Owner authorization.
- Backup/restore, export, retention and data portability.
- Free quota headroom after allocating capacity to all existing and planned modules.

### Context-driven request routing

Logical model:
- Customer profile: identity and optional company/MST.
- Customer association: nullable; selected/entered at final Review after composition, then retained within that Review flow unless explicitly changed.
- Request destination: new Context/request or an existing eligible Context belonging to the selected Customer.
- Hamper configurations and Product Lines: composition being reviewed and committed to the chosen destination.

Customer selection occurs at final Review, not before product composition. Review shows the employee both relevant routes—new Context or supplement an eligible existing Context for that Customer—and the available eligible targets. Changing Customer/destination preserves the exact composition. Customer equality alone never authorizes automatic append/merge.

The common reference budget belongs to the Context/request. A Hamper configuration may override it; configurations without an override inherit the Context value. It is not a Customer profile field or a hard price cap by default, and may be blank.

No physical schema, API, cache, Worker, D1, Supabase or Realtime implementation is authorized.


## Owner-confirmed Context supplement data contract — 2026-12-25

**Decision status: CONFIRMED by the owner.** When an employee explicitly chooses to supplement an eligible existing Context, the incoming composition is appended as one or more new Hamper configurations within that Context.

Binding invariants:
1. Every existing committed Hamper configuration and its Product Lines remain unchanged by the supplement operation.
2. The incoming composition becomes a distinct new configuration (or distinct configurations where the working composition explicitly contains more than one), with its own stable identity, physical Hamper count and Product Lines.
3. Do not merge incoming Product Lines into an existing configuration, overwrite an existing configuration, or reinterpret a supplement as an edit.
4. The operation is an explicit Save against the whole Context aggregate, with authoritative eligibility and Customer checks, expected-revision/CAS, atomic persistence, idempotency and verified read-back.
5. A stale revision, changed lifecycle state, failed eligibility read or unknown Save outcome preserves the exact local composition and requires reconciliation; never redirect or retry as a second logical append.
6. Editing an existing committed configuration remains a separate Option B local Edit Working State + explicit Save flow. Any three-way merge used to reconcile concurrent edits is not supplement semantics and must not be reused to merge a new composition into an existing configuration.

This decision resolves the supplement semantics gate in HMP-SPEC-06. It does not approve implementation, schema, provider, authorization, delete authorization, provider or deployment choices. Those remain governed by the full specification and owner approval gate.


## Owner-confirmed Picked List cache and final-state synchronization contract — 2026-12-25

This section defines the target and current source contract for the unified Hamper workflow. The PR #443 implementation exists in source; source does not by itself assert that the live DEV schema, Realtime settings or physical devices have been accepted.

### Cache ownership and display hierarchy
- Keep one Hamper feature cache boundary and one committed Picked Hamper List projection. Do not split no-Customer and Customer-associated records into separate caches or commit paths.
- Keep committed projection separate from local Composition, Working Session and Edit Working State. Remote reconciliation must never overwrite uncommitted local intent.
- No-Customer records are projected as direct Hamper entries. Customer-associated Contexts are projected as Customer/pick groups showing name, phone, Pick date and Hamper count; group expansion reveals Hampers, then Product Lines.
- Multiple Contexts for the same Customer remain separate request aggregates.

### Commit granularity
- Micro-edits to Product Lines or a Hamper are staged in local Edit Working State. One explicit Save submits one final aggregate mutation. No remote write or Realtime event is generated for intermediate UI changes.
- Customer detach, cascading Customer delete and one-Hamper delete are separate top-level transactions executed immediately after confirmation.
- Every mutation is atomic at its defined aggregate boundary, revision-checked and idempotent. Customer deletion must atomically remove the Customer and all dependent committed Hamper data. Hamper deletion must not affect sibling Hampers. Detach removes only the selected Customer relationship and preserves dependent Hamper content.
- A successful operation emits invalidation only after its transaction commits; failed/rolled-back writes emit no success event. A Context-level mutation invalidates that Context. A Customer cascade invalidates each affected Context through the same trigger; receivers coalesce these hints and reconcile to the latest snapshot.

### Event envelope and receiver behavior
The event is a small invalidation envelope, not a business payload. It carries only event kind, opaque Context ID and committed revision; never Customer phone, MST or Product Line business payload.

Receivers:
1. deduplicate event identity and ignore revisions already applied;
2. compare the event's Context ID/revision to the local committed projection;
3. obtain the latest authoritative state for the affected scope;
4. coalesce multiple notifications and reconcile to the newest state rather than replaying intermediate event history;
5. reread the affected authoritative Context; refresh the Picked List snapshot when event scope is unknown;
6. otherwise refresh the smallest parent aggregate needed for correctness, falling back to a full Picked List snapshot only when necessary;
7. commit the authoritative projection and its refresh timestamp atomically in local storage before presenting it as synchronized.

### No-polling and catch-up triggers
Do not poll continuously. Use Realtime invalidation while the app is active and connected. Perform one authoritative catch-up when the Picked List is opened, the app returns to foreground, connectivity returns or the Realtime connection is re-established after a gap.

When online, finish the required catch-up before presenting Picked List. Never paint a stale cached list and then visibly replace it with a different current list. When offline, cache may be shown only with an explicit unverified/offline state.

Do not persist a durable event cursor or change-feed watermark. Realtime is best-effort invalidation; on app open, foreground return or reconnect, fetch the latest authoritative snapshot and atomically reconcile. Multiple missed events collapse into the latest authoritative state; no event history is replayed.

### Concurrent edit reconciliation
If the affected Context is also open in a local Edit Working State, do not mutate that buffer directly. Compare base state, local intent and authoritative latest state:
- retain non-conflicting changes;
- recalculate dependent quantities/totals/summaries;
- require employee resolution for conflicting changes using the latest state;
- recheck the latest revision immediately before Save.

If the Context, Customer or Hamper target was deleted, invalidate the stale target and block Commit. An old Working State must never resurrect a deleted business record.

### Deletion and synchronization markers
Business deletion removes the Customer/Context/Hamper/Product Line payload from the active authoritative model and Picked List. A durable tombstone or event-history ledger is not required: Realtime is only a best-effort invalidation hint, and the next authoritative Picked List snapshot atomically replaces the local committed projection, removing records that no longer exist. A stale editor receives a missing Context or stale-revision rejection and must not recreate the deleted record through its old Edit command. Deletion receipts/audit remain transaction metadata, not a recoverable business copy.

### Recovery and verification requirements
Tests must prove:
- one event after one successful final Commit, none for intermediate local edits or failed transactions;
- multiple missed events coalesce to the latest state;
- no continuous polling;
- open/foreground/reconnect catch-up completes before online Picked List display;
- multi-day offline recovery by fetching the latest authoritative snapshot after reconnect;
- incremental update changes only the correct subtree;
- uncertain event scope triggers a safe parent/full snapshot refresh;
- active Edit Working State is preserved and reconciled rather than overwritten;
- deleted targets cannot be recreated by stale local data.


## Working Session resume and checkpoint integrity — owner-confirmed direction

Entering Hamper tự chọn normally creates a new Working Session. A previously retained unfinished session is resumed only through the existing session/resume area and only after the employee explicitly chooses it. Do not auto-resume an old session over a new entry.

Upgrade the current session checkpoint so it restores the exact recoverable work state, not merely a flat Product Line array:
- composition/configuration structure and stable local identities;
- selected Product Lines and quantities;
- source release/row identity and captured provenance;
- source/stock/price resolution states and employee acknowledgements where applicable;
- the current workflow step and only those navigation details that are deliberately included in the checkpoint contract.

The implementation audit must identify which current UI state (search/filter, selected product, detail/basket state, scroll/focus) is persisted today. Do not claim exact restoration for fields not stored and tested. On resume, reconcile source-derived data against the latest Seasonal projection, but never silently replace or discard employee intent. If source identity is missing, changed or ambiguous, restore the session and present a resolution state.

A Working Session is still local unfinished work, not a committed Context, not a Customer record and not a shared Picked List entry. Session recovery must remain isolated from committed Picked List synchronization and from Realtime events.


## Runtime binding — Context / Gift Set Review Projection (2026-12-25)

The first executable Context Review slice is implemented in src/features/seasonal/hamper/contextReviewModel.ts and consumed by DisplayHamperWorkspace / DisplayHamperPresentation.

- HamperWorkingContextDraft is a local Review projection, not an authoritative committed Context. It intentionally contains no Customer or destination fields.
- A Gift Set represents one distinct composition. physicalQuantity is the number of identical physical Hampers represented by that Gift Set.
- Product Line quantity is per physical Hamper. Required demand for product p is the sum of physicalQuantity × perHamperQuantity(p) across Gift Sets.
- Gift Set compositions remain distinct. Only product demand aggregates by stable Seasonal rowId; conflicting Goldcode/Barcode identity is blocking.
- Context budget is inherited by a Gift Set unless that Gift Set has a valid per-Hamper override. Budget overage policy is not inferred by this projection.
- Requested Hamper quantity and configured physical quantity are separate. Variance is exposed as information, not treated as a blocking error.
- Context total and product-unit total are extended by physical quantity. Per-Hamper totals remain visible alongside extended Gift Set totals.
- The current UI adapter maps the existing flat Working Basket to one draft Gift Set with physical quantity 1. Multi-Gift-Set persistence/editor and stock assessment are subsequent slices; this commit does not claim those features complete.
- Review remains local-only. Commit is disabled; no database schema, RPC, Worker or remote data write is introduced.


## Runtime binding — stock is not Add eligibility (2026-12-25)

- Search Quick Add and Product Detail Add accept a product when the exact Seasonal source row exists and its identity is unambiguous. The current stock value does not decide whether planned demand may be recorded.
- Stock > 0 is displayed as available; stock <= 0 is displayed as out of stock; null/unusable stock is displayed as unknown. Zero, negative and unknown stock remain selectable planned demand.
- Add re-resolves the exact source row at action time and stores the latest selection-time source facts. This does not assert that stock is available or physically collected.
- Ambiguous identity or a missing/unresolvable source row remains a hard Add blocker.
- Stock shortage/unknown acknowledgement is a separate final-Review requirement. It must be bound to the exact evaluated snapshot and committed revision; this Add correction does not implement or bypass that acknowledgement.
- Runtime acceptance: known zero, negative and unknown stock can be added from Search; zero/unknown can be added from Detail; ambiguous identity remains disabled; a stale positive result whose source becomes zero before click is accepted with stockAtSelection=0 from the latest source row.


## 10. Context stock assessment and Review acknowledgement contract — 2026-12-25

The local Context/Gift Set domain review aggregates product demand by stable Seasonal `rowId`. For each product:

`requiredQuantity = Σ(physicalQuantity × perHamperLineQuantity)`

Evaluate that demand against one exact verified Display projection of a committed Seasonal snapshot. The assessment identity must bind the complete available Display provenance:
- stable Seasonal `rowId` and current source fingerprint;
- source release ID and snapshot date;
- source commit ID and optional schema version;
- source processor version and source row-set fingerprint;
- Display parser version and projection processing timestamp;
- projected row count and Display projection fingerprint;
- aggregate required quantity, observed stock value and evaluated state.

Stock states:
- `sufficient`: valid non-negative integer stock is at least the required quantity; no acknowledgement is required.
- `shortage`: valid stock is lower than required quantity, including zero; show the shortage quantity and require explicit employee acknowledgement in final Review.
- `unknown`: no matching source row, source fingerprint mismatch, null/malformed/negative stock, or otherwise unusable stock; require explicit acknowledgement only when the exact snapshot identity is available.
- `not-attributable`: product identity/source is unresolved or conflicted, or aggregate demand is invalid; this remains blocking and cannot be bypassed by a stock acknowledgement.

Acknowledgement is valid only for the exact assessment key. Any change to any bound provenance field, source identity/fingerprint, observed stock, or aggregate required quantity creates a different key and invalidates the previous acknowledgement. A snapshot with incomplete provenance or a row-count mismatch is not an acknowledgeable snapshot. If no exact verified snapshot is available, the client cannot acknowledge an unknown value because there is no authoritative evidence boundary to bind it to.

Selection-time `stockAtSelection` remains provenance only and is never used for current Review availability. This model does not reserve/decrement stock and does not imply inventory commitment.

**Implementation boundary:** `contextStockReviewModel.ts` implements the pure assessment/key contract. It is not yet connected to Review UI, Working Context persistence or remote Save. The acknowledgement state must remain local to the active Review until an approved authoritative Save contract defines its persisted representation. No provider schema/RPC/Realtime or Production change is implied.


## R1 runtime realization — Review stock exceptions (2026-12-26)

- Review demand is derived from the active composition projection, never stored as a separately editable inventory fact.
- The comparison source is the ready, verified Display projection. The stock snapshot carries the complete available `DisplayCatalogMeta` identity: release/date, source commit/schema/processor, source row-set fingerprint, parser version, processedAt, rowCount and projection fingerprint, alongside each row's `rowId`, source fingerprint and parsed stock. `stockAtSelection` is provenance only and is not read for current feasibility.
- Sufficient stock needs no acknowledgement. Shortage and identified unknown stock require a per-product explicit acknowledgement. Missing snapshot, invalid demand, unresolved/conflicted identity and duplicate source `rowId` remain unacknowledgeable.
- Assessment keys bind stable row identity and current fingerprint, the complete Display snapshot provenance, aggregate required quantity, observed stock and state. A provenance-only refresh under the same visible release/date therefore invalidates the prior acknowledgement.
- The checkbox is transient Review state only. It is not saved as Context evidence and cannot enable Commit. The future authoritative Save must store immutable evaluation evidence, acknowledgement actor/time and committed revision under §12.9.
- R1 retires the active zero-stock physical-collection prompt and no longer writes or consults `collectionState` as a business fact. The optional legacy field remains readable for older IndexedDB sessions and is stripped during Working Line reconciliation; no IndexedDB version change or destructive migration is performed. R1 does not add a business provider/API/schema, reserve/decrement stock or implement multi-Gift-Set persistence.


## R2 runtime binding — Context-owned Working State and IndexedDB v3

This section supersedes earlier runtime notes that describe a flat-only Basket adapter or multi-Gift-Set persistence as still absent.

- The local aggregate is `DisplayContextWorkingState`, containing stable Context identity, active Gift Set identity, request-level quantity/budget and one-or-more independently identified Gift Sets. Each Gift Set owns its physical Hamper quantity, optional per-Hamper budget override and Product Lines.
- `DisplayHamperWorkspace` remains the single state owner. Product Discovery, scanner, Detail Add and Basket mutations target the selected Gift Set; Basket remains a projection of that Gift Set, while Context Review and stock demand aggregate all Gift Sets.
- IndexedDB v3 stores the Context envelope in both active Working State and retained Working Session records. The v2 migration promotes legacy flat records to one Context/one Gift Set, preserves the original flat `lines` compatibility projection, and verifies migrated records by read-back inside the atomic version-change transaction. Empty records are not promoted into retained sessions.
- Session Switcher remains the only resume surface. New entry does not auto-resume; retained sessions are resumed only by explicit employee selection. Resume restores Context/Gift Set identities, Product Lines, quantities, active Gift Set and per-Gift-Set planning values, then reconciles source facts without discarding employee intent.
- Active Working State uses a single-writer lease in the existing user-scoped active record. Resume acquires that lease before exposing restored work as editable. A foreign writer is denied while the lease is live or malformed; takeover is allowed only after a valid expiry. The write and read-back occur in one IndexedDB read-write transaction, so simultaneous takeover attempts serialize and only one writer can acquire the expired record. If an active tab loses ownership, it stops automatic retries and must not silently acquire a later expiry. Discard may clear only a checkpoint that still belongs to the current session and writer.
- The active checkpoint and retained-session store remain device-local. This is not a committed Context, Customer record, shared Picked List entry or Realtime payload. No remote business write is implied.
- Automated R2 coverage now includes v2 active/retained migration, Context/Gift Set round-trip, explicit multi-Gift-Set resume, live/malformed/expired lease behavior and concurrent takeover. Exact-head CI remains the acceptance authority for this branch head.


## R2 acceptance and R3A Review routing binding — 2026-12-30

### R2 — accepted on exact-head CI

- Context/Gift Set is the single local Working State aggregate. The existing IndexedDB v3 active and retained-session stores remain the only persistence owner.
- v2 active/retained records migrate to Context envelopes with read-back verification in the version-change transaction.
- Active writer lease rules: only a valid expired lease can be taken over; resume acquires the lease before restoring editable state; a losing tab stops automatic retries; discard cannot clear a foreign checkpoint.
- Exact-head RetailOS CI #5076 passed on `cf454b28463ff00e8bfc302c51416d35aecfb354`, including preflight, TypeScript/production build, Hamper browser and Data Platform IndexedDB/recovery suites. Physical iOS/Android acceptance remains separate.

### R3A — Review routing model and no-Customer Context runtime

The Review routing decision is a transient state machine separate from `DisplayContextWorkingState`:

| State | Meaning | Destination behavior |
|---|---|---|
| `no-Customer` | No Customer identity was entered or selected | Explicit new no-Customer Context |
| `unresolved: partial` | Customer identity fields are incomplete | Block route resolution; preserve composition |
| `unresolved: ambiguous` | Identity cannot be safely resolved | Block route resolution; preserve composition |
| `unresolved: lookup-unavailable` | Trusted Customer lookup is unavailable | Block Customer route; never silently fall back to no-Customer |
| `resolved(customerId)` | Opaque identity was resolved by a trusted source | Employee must explicitly choose new Context or eligible supplement |

- Customer identity and destination are separate dimensions. Selecting/changing/clearing Customer clears the previous destination; it never auto-selects an existing Context.
- Supplement requires an eligible target Context, matching Customer ID and a valid expected revision. The complete incoming composition is appended as new Gift Set configuration(s); no existing Gift Set/Product Line is overwritten.
- Routing state contains opaque IDs and revision metadata only. Customer name, phone, company name and MST are not part of the Working State model, IndexedDB checkpoint, or Realtime payload.
- The Review UI now explicitly renders the valid no-Customer/new-Context route when Customer identity is absent. This does not create a placeholder Customer and does not enable Commit.
- Customer lookup and matching are intentionally not implemented: no Customer information is required for current Hamper use, and DEV has no authoritative Customer store/read contract. Do not add an IndexedDB Customer cache, fabricate lookup results or block no-Customer Save on lookup availability.
- No provider schema, Worker, D1, Supabase, remote Save, Picked List or Production mutation is part of R3A.


## R4 provider portfolio and authoritative write boundary — live DEV audit 2026-12-30

### Current ownership observed

- Supabase DEV is the current employee identity/profile source. The live public schema contains employee account, account-directory revision and account audit tables only; there is no current Customer/Context/Hamper table or authoritative Hamper RPC. The applied clean-slate migration removed the previous experimental Hamper schema. Historical migrations must not be replayed as a shortcut.
- Cloudflare DEV has `retailos-auth-dev` and `retailos-data-dev`, but zero D1 databases. The Data Worker is already the R2 + SnapshotHub snapshot plane and must remain separate from Hamper business operations.
- The Auth Worker exposes internal `GET /auth/me` via service binding. It verifies a live employee session and returns the employee profile. A future Hamper API must use that trusted profile and enforce a server-side operation permission matrix; client-provided role/department/position is not authorization.

### Binding provider allocation — R4A (2026-12-30)

- PWA owns local product discovery, calculation, composition, Review, Working State and local conflict presentation.
- Supabase Postgres is the single authoritative owner for committed Customer/Context/Hamper aggregate data and executes atomic operations through narrowly scoped authenticated RPCs.
- Supabase private Broadcast is the post-commit invalidation plane; clients reread authoritative state and recover missed events through open/foreground/reconnect snapshot catch-up.
- Existing Cloudflare Auth Worker retains trusted employee profile/session verification. Existing Cloudflare Data Worker + R2/SnapshotHub retain snapshot distribution. They are not repurposed as a second Hamper aggregate writer.
- Cloudflare D1 is not selected for the Hamper aggregate. No new Hamper Worker/BFF, Edge Function, Durable Object, Queue, KV or extra database is introduced without measured necessity.
- Cloudflare and Supabase may both participate in one feature, but ownership is explicit and no synchronous dual-write is permitted.

### Transaction and synchronization contract to prove

- For Supabase Postgres: one atomic transaction/RPC boundary; RLS/grants and server-side role checks; expected-revision CAS; idempotency ledger; conflict/no-child-write behavior; and idempotency-key read-back after uncertain outcomes.
- D1 transaction proof is not part of the selected Hamper path. Do not create a D1 database or implement a parallel D1 transaction model for this aggregate.
- For the selected Supabase Postgres store: one aggregate revision and one authoritative commit; a duplicate idempotency key cannot append twice; stale revision cannot mutate children; unknown outcomes are resolved by idempotency-key read-back, not a new logical operation.
- Realtime is post-commit invalidation only. Event payload contains opaque aggregate ID/revision and approved metadata, not Customer PII or full composition. Clients reread authoritative state; reconnect/foreground snapshot catch-up recovers missed events.
- If Cloudflare and Supabase both participate in a feature, specify which one stores the aggregate, which one executes the API, which one emits/consumes invalidations and how failure/retry is recovered. No synchronous dual-write of the same aggregate.

### Approval gates

R4A provider allocation is closed: Supabase Postgres owns the committed Hamper aggregate; Supabase private Broadcast carries post-commit invalidation; existing Cloudflare Auth/Data Workers and R2/SnapshotHub retain their current roles. Published Free-tier limits are the planning baseline; compare measured usage with those limits without requiring Billing API access or account-plan inspection. R4B optional Customer PII handling/visibility, R4C Postgres transaction proof, R4D Broadcast/recovery proof and R4E backup/restore/capacity remain in progress. No schema/RPC/RLS/Realtime/Worker changes before R4 exit and explicit R5 authorization.

## R2 writer identity hardening — duplicated browser tabs (2026-12-30)

- `sessionStorage` is retained for same-tab reload continuity, but it is not a unique tab identity: browser Duplicate Tab may clone its contents.
- Runtime now claims an origin-wide exclusive Web Lock named by the stored writer ID before it may persist or resume a Working Session. A duplicated tab that inherits an already-owned ID must claim a fresh writer ID; it cannot share the active writer lease.
- Same-tab reload releases the document lock on unload and reacquires the same stored ID in the new document. The existing IndexedDB active-checkpoint lease remains the final persistence guard; Web Locks prevent cloned identity, IndexedDB lease prevents concurrent checkpoint takeover.
- Browsers without Web Locks use a fresh writer ID per document. This is fail-closed for ownership but does not promise instant same-tab reload continuity; a prior checkpoint may need to expire or be recovered through the existing explicit recovery flow.
- Browser acceptance must exercise two pages in the same browser context, copy the first page's sessionStorage writer ID into the second page, and prove the second page receives a different ID while the first keeps ownership. Also retain same-tab reload and two-tab IndexedDB lease race tests.


## 2026-12-30 — R2/R3A exact-head acceptance and R4 next slice

- Exact head `99e5fe19cb199423cf43a9841dbe09331363f913`, RetailOS CI #5106 / run `52688338802`: SUCCESS. Hamper browser suite: 42 passed; Data Platform IndexedDB/recovery and responsive/runtime suites passed. R2 automated acceptance is closed; physical-device acceptance remains separate.
- R3A no-Customer Review routing and PII-free routing state are implemented. Customer lookup, matching and eligible Context retrieval remain intentionally unavailable until an authoritative read contract exists.
- R4 must compare hybrid capability allocation by function: employee identity/profile, trusted API/authorization, Customer+Context aggregate transaction, post-commit invalidation, snapshot distribution, object assets, audit and operational recovery. Each aggregate has one authoritative writer; cross-provider API execution and invalidation are allowed, synchronous dual-write is not.
- Before remote Context code, prove active-employee operation permissions, expected-revision CAS, idempotency and unknown-outcome read-back, post-commit invalidation/catch-up, backup/export/restore and Free-quota headroom. Customer name/phone lookup is not a dependency and no PII is required. No provider schema, Worker, D1 database, binding, secret or Production resource is created by this specification step.


### R3A routing invariant hardening — 2026-12-30

- A `resolved` Customer state must carry a non-empty opaque Customer ID. An empty/whitespace ID cannot arm either a new-Customer Context route or a supplement route.
- Added a regression test for an empty resolved Customer ID. This closes a model-level gap without adding PII, lookup behavior or persistence.


## R4 binding data boundary — frontend-first / free-first (2026-12-30)

The detailed provider and transaction contract is [HMP-R4-FREE-FIRST-ARCHITECTURE.md](./HMP-R4-FREE-FIRST-ARCHITECTURE.md). This section supersedes earlier candidate wording that left D1 and Supabase Postgres as equal Hamper aggregate owners.

- **Authoritative committed owner:** Supabase Postgres, one Context aggregate and one monotonic revision. No D1/Supabase dual write.
- **Frontend owns:** product discovery over cached snapshots, price projection, stock/demand calculations, composition, Review, local validation, Working State, retained sessions and local three-way conflict resolution.
- **Server owns only shared truth:** employee/session authorization, Customer identity/matching, committed Context/Gift Set/Product Line records, revision/CAS, idempotency, audit and post-commit invalidation.
- PWA calls narrowly scoped Supabase RPCs using the employee's authenticated JWT. No service-role key in the client, no extra Hamper Worker/BFF, no Edge Function, D1, Durable Object, Queue or KV by default.
- Supabase Realtime private Broadcast is a minimal post-commit invalidation hint. The receiver rereads the authoritative projection; app open/foreground/reconnect performs snapshot catch-up. No continuous polling and no PII in events.
- Unsaved drafts remain device-local. Offline composition/calculation remains available; an offline Save is not accepted as a remote commit and must preserve the exact draft.
- R4 does not yet authorize schema deployment. No Customer name, phone, lookup or matching is required; the default Context has a null Customer association. Optional Customer PII visibility/retention/backup policy remains applicable only if a voluntary Customer association is later implemented. Numeric rules are whole-VND safe integers and positive safe-integer quantities; no arbitrary operational cap is invented.
- Capacity is budgeted across all RetailOS modules. No paid upgrade or hidden paid fallback is permitted.

## R4B binding correction — Customer retention and Picked List read projection (2026-12-30)

This correction supersedes earlier “no-Customer Context/no-Customer Hamper” terminology where it implies anonymization or a Customer subtype.

- The committed Context aggregate has an optional Customer association. Null association means the employee picked Hamper without a Customer; no Customer row is created and no separate cache, workflow or commit path exists.
- Customer PII remains in the authoritative Customer domain until explicit employee deletion. No automatic TTL or anonymization. Customer delete is an authorized atomic cascade with audit; replicas reconcile the authoritative deletion and stale clients cannot resurrect it.
- Picked List is one authoritative projection: no-Customer Contexts appear as direct Hamper entries; Customer-associated Contexts appear as expandable Customer/pick groups with approved fields, Pick date and Hamper count. This is presentation-only differentiation.
- Do not persist Customer PII in Working State, IndexedDB, URLs, analytics, Realtime or routine logs. Lookup results are minimal and memory-only, cleared on logout, account switch and session expiry.
- Phone-primary matching is not a unique-phone constraint or proof that phone is mandatory. Normalization, shared numbers, duplicate collisions and match resolution remain gated on actual data/intake evidence.
- Backup copies require encryption and restricted access. R4E must define finite retention and replay/verify post-backup deletions before restore publication; a tombstone must not retain deleted PII.

R4B is not fully closed until optional Customer PII visibility/handling (only if a future voluntary Customer association stores PII) and non-PII destructive audit retention are evidenced. Numeric contract is now fixed: quantities and VND amounts use exact safe integers, with overflow/fractional values rejected. No Customer field, name, phone or lookup is required for Hamper operation. No schema/RPC/RLS changes are authorized by this amendment.


## R4 quota governance amendment — shared RetailOS platform envelope (2026-12-30)

Hamper is not assigned the published provider quota. Supabase organization/project resources and Cloudflare account/Workers/R2 resources are shared by the whole RetailOS application, including future modules whose demand is not yet known.

- Maintain one consolidated resource ledger with provider scope, published ceiling/source/date, existing measured baseline, module forecasts and actuals, seasonal peak, reserve, 70%/85% thresholds, owner and mitigation.
- Normal aggregate planning target is at or below 70% of each provider resource limit. Above 70% requires an owner-visible forecast and optimization plan; above 85% throttles non-essential growth/background work. At least 15% remains unallocated as platform reserve. Provider limits remain hard ceilings, not spending targets.
- Forecast each resource in its actual accounting window using action volume × resource cost per action, plus existing baseline and retry/recovery allowance. Unknown costs are unmeasured, never zero.
- Existing Cloudflare Auth/Data Workers, SnapshotHub and R2 consumption count against the shared baseline. Supabase DB size and physical disk, egress, Realtime messages and peak connections are tracked as separate dimensions. Client IndexedDB/device resources are also budgeted at app level.
- New modules request incremental allocations and trigger consolidated reforecasting. No module may assume unused quota belongs to it. No automatic paid upgrade or hidden paid fallback.
- R4E must evaluate the whole RetailOS workload and a 60-employee peak scenario with reserve for future modules; a Hamper-only calculation cannot satisfy capacity acceptance.


### R4D private Broadcast contract amendment

- Hamper uses private-only Broadcast topics: `retailos:hamper:store:v1` and `retailos:hamper:context:<canonical-uuid>`. Client subscriptions are view-scoped; clients do not publish invalidations.
- Receive policy is SELECT-only, limited to Broadcast extension, exact topic patterns and a trusted live-employee session check. No broad policy and no client INSERT grant.
- Event payload is an allowlist of schema version, event ID/type, opaque Context ID and committed revision only. No PII, Product Line, Gift Set, quantity, price, budget or actor profile.
- Database mutation and `realtime.send(..., private => true)` are in the same transaction after aggregate, children, audit and idempotency writes. Rollback must produce no event. Database Broadcast rows have provider-managed short retention (currently three days); they are not the business archive and Hamper must not use client Replay/persist.
- Client events only invalidate. Coalesce duplicates, compare revisions and reread authoritative projections. Reconnect/foreground/network recovery performs a full Picked List catch-up; Broadcast outage leaves stale labeling and local Working State intact.
- Test-only RLS semantics fixture added; it does not substitute for actual Supabase Realtime join/revocation/fan-out/reconnect tests. R4D remains unaccepted until those platform-specific tests pass.


### R4E backup and capacity planning amendment

- Proposed recovery objectives for owner acceptance: daily encrypted logical backup, RPO ≤24h, RTO ≤4h, 30-day rolling backup retention, and a non-PII deletion tombstone ledger retained until all backups containing the deleted record expire plus a 7-day safety margin (37 days maximum from deletion under the proposed 30-day window).
- An isolated PostgreSQL fixture script now exercises encrypted export/decrypt, clean restore and post-backup deletion replay. It is not a live Supabase backup and does not validate production key custody or actual Hamper schema.
- Whole-RetailOS resource ceilings and 70% planning thresholds are recorded per Supabase and Cloudflare resource. The 60-employee connection scenarios and Realtime fan-out calculation are planning examples only.
- R4E remains open until existing shared usage is measured, every current module and future reserve has a demand estimate, the owner accepts recovery objectives/retention, and actual R5 schema backup/restore is repeated after schema creation.


### R4B closure — initial release contains no Customer PII

The first R5 Hamper release is no-Customer and does not accept or persist Customer PII. No Customer lookup, matching, manual identity entry or Customer CRUD is included. The Context-to-Customer relationship remains nullable as a domain extension, but no synthetic Customer or untrusted source is introduced. Future optional Customer association must pass a separate privacy/source/visibility/retention/deletion gate.

Initial audit is non-PII operational metadata only: trusted actor UUID, operation, opaque aggregate target, before/after revision, outcome, server timestamp and correlation/idempotency reference. No payload or Customer/product/price/budget fields. Proposed retention is 12 months with controlled purge; staff Picked List does not expose audit rows. R4B is closed for this initial scope; future Customer PII reopens the gate.

## 2026-12-30 — Whole-RetailOS capacity and R4 evidence

The canonical quota ledger is docs/platform/RETAILOS-PLATFORM-CAPACITY-LEDGER.md. Supabase project/org and Cloudflare account/Workers/R2 resource ceilings are shared by every RetailOS module and future module; Hamper does not receive a standalone allowance. PCR-01 forecasts must use the common provider resource unit and accounting window, add existing platform baseline and retry/recovery allowance, and preserve at least 15% unallocated platform reserve. Unknown demand remains unmeasured, not zero.

The first read-only 24-hour snapshot recorded 2,964 estimated Cloudflare Worker invocations, a 9.042 ms approximate maximum sampled Auth Worker CPU value against a 10 ms hard limit, 12 published R2 objects / 1,848,403 payload bytes, and 12,777,139 bytes of Supabase database size. It is insufficient to establish monthly or seasonal headroom. Supabase egress, Realtime messages, peak clients, MAU, Storage bytes and physical disk, plus R2 GB-month and Class A/Class B operations, remain unmeasured.

CI #5198 and the isolated PostgreSQL R4 proof passed on 17c11ff4f07f07131cf7497b577fe04ea335141b. R4D actual Supabase Realtime integration and R4E complete platform capacity acceptance remain open. No provider schema, Realtime setting or Production change is implied.

## 2026-12-30 — Auth/Data service-binding verification and capacity risk

The Data Worker requires only a live operational employee-session decision; it does not use the employee profile or role. Its service binding now targets the Auth Worker's internal /auth/verify endpoint, which validates the JWT and calls the existing retailos_is_session_live RPC. The RPC remains authoritative for active employee status, must_change_password=false and credential_updated_at freshness. No session decision is cached, and browser /auth/me continues to return the profile. This removes a redundant profile projection read from the shared Auth path without changing the authorization boundary.

Longer-range telemetry found an approximate 17.308 ms Auth Worker CPU maximum and 102 weighted successful invocations above the published 10 ms Free baseline. The query window contained only about 18.4 days of Worker event coverage. The endpoint change is not deployed or performance-measured; R4E remains open until a post-optimization sample demonstrates safe CPU headroom and the complete platform forecast is accepted.


## 17. 2026-12-31 — R5-01 committed Picked List replica and Save-intent recovery

The first runtime slice connects the existing Display Review and the existing Picked List output. It preserves the authority boundary: Postgres owns committed Context aggregates; the PWA Working Session owns unsaved employee intent; Picked List cache contains only authoritative aggregates successfully read and validated from the server.

### Local cache ownership

- The existing Hamper feature IndexedDB is upgraded to schema v5. picked-contexts stores the account-scoped verified committed projection under (userId, contextId). pending-commits stores one unresolved, immutable Save intent under (userId, sessionId).
- picked-contexts is replaced as one IndexedDB read/write transaction after the authoritative RPC response has passed shape and aggregate validation. The cache records the local verification timestamp and aggregate count; the transaction reads its rows back before completion. An empty server result is a valid verified empty list, distinct from the absence of a prior verified cache.
- If server refresh fails, a prior cache is eligible for display only when its metadata and all records validate. The UI labels it as the last verified copy and displays its verification time. An unverified cache is not promoted to committed data. Cache freshness is not represented as a fixed TTL; open/foreground/online refresh is attempted and failed refresh remains visible.
- Local Working State and retained Working Sessions are not read by the Picked List gateway and cannot leak into the committed output. The cache is scoped to the authenticated employee account to prevent account crossover on a shared device.

### Save intent and uncertain outcome

- Before the first remote mutation, persist the exact requestId and frozen payload to pending-commits and verify the local read-back. An unresolved intent cannot be overwritten by a different request in the same Working Session.
- After a network-ambiguous result, Review recovers the same intent and resends only the same idempotency key/payload. It does not regenerate from changed Working State. A terminal, known rejection can clear the intent only after the local cleanup succeeds; otherwise the system remains fail-closed.
- After receipt validation and full authoritative aggregate read-back, the employee explicitly finishes. Only then may the matching active checkpoint and pending intent be cleared, followed by return to the existing Hamper Kit workspace and a Picked List refresh.

### Scope limits

This initial projection is no-Customer and no-PII. Broadcast invalidation and authoritative catch-up across devices remain the R6 slice; the current foreground/online refresh is not Realtime. Edit Working State, supplement, detach, deletion/tombstone and Customer lifecycle are not implied by the initial create flow. The migration remains source-only until the live DEV migration gate is separately accepted; Production is excluded.

## 18. 2026-12-31 — Edit, deletion, private invalidation and authoritative catch-up

### Authority and Working State

- Committed Context remains the sole authoritative aggregate in Postgres. Edit opens it into local Working State with Context ID, base revision and a non-PII base snapshot. No intermediate Edit operation is written to the server.
- Edit sends the full aggregate and exact expected revision. PostgreSQL locks the parent Context, checks the revision and updates the child projection in one transaction. Stable Gift Set and Product Line IDs are sent for retained children; new children receive new IDs.
- On stale revision, the server rejects the write. The client obtains the latest Context and performs a three-way comparison against the original base. Non-overlapping field changes merge automatically. Same-field divergence and delete-versus-edit require an explicit employee choice. Choices remain local until a subsequent explicit Save.
- An unresolved Save or Delete keeps its original idempotency key and frozen request. If a later commit supersedes a successful earlier request before read-back, the earlier receipt remains proof of that request and the client refreshes to the latest aggregate.

### Delete semantics

- Product Line removal inside Edit is staged locally and saved as part of the complete Context aggregate.
- A Gift Set can be deleted from committed Picked List only after explicit confirmation. The delete RPC is idempotent and revision-guarded. Sibling Gift Sets are preserved; deleting the final Gift Set removes the parent Context. The database audit log records the action without Customer PII.

### Realtime contract

- Context INSERT/UPDATE/DELETE produces a transactional private Broadcast with exactly event_type, event_id, context_id and revision. No Product Line, price, quantity, Customer or employee PII is broadcast.
- Topic is retailos:hamper:store:v1. Receiver authorization is SELECT RLS on realtime.messages for active operational employees and the exact topic. The client is not granted INSERT.
- Events are invalidation hints only. The receiver fetches the complete authoritative Picked List/Context through RPC and atomically replaces its local committed projection. Duplicate/out-of-order event IDs and revisions are ignored.
- Catch-up runs after subscription, online recovery, foreground return and invalidation. When server access fails, only a previously verified cache may be displayed, with verification time and offline/stale status visible.

### Post-merge environment gates

The additive migration currently exists only on the DEV PR branch. After merge, apply it only to linked DEV Supabase, review SQL privileges/advisors, and disable Supabase Realtime Allow public access to channels before live private-channel verification. No Production operation is included.
## Owner correction — fresh Customer selection and separate order lifecycle (2026-12-31)

- A new Hamper pick always creates a new Context/order. Selecting an existing Customer reuses only the Customer identity; it never selects, merges into or appends to a previous Context.
- Previous Customer orders are not retrieved or shown in fresh Review. A saved order is edited only by opening that exact Picked Hamper List entry, restoring its base revision into Edit Working State, and explicitly saving changes to the same order.
- Picked Hamper List must preserve independent entries for repeated picks belonging to the same Customer. Do not group or collapse orders by Customer.
- Customer is optional. No Customer selection creates an unassociated order without creating an empty Customer profile.
- Customer PII stays transient in Review and out of Working State/Picked List cache. The approved pending-save persistence exception is opaque Customer UUID scoped by authenticated user and session only.

### PCR-01 list presentation and refresh behavior

- Read the last verified local Picked List first and show it immediately. Refresh authoritative data in the background without replacing a visible good copy while waiting.
- Realtime, foreground and reconnect invalidation only trigger a silent refresh; do not surface event transport or generic syncing banners.
- If refresh fails, preserve the last verified list and show a short human message that the displayed list is the latest verified copy and could not be checked for newer changes.
- Display the last verification time when the cached copy is being shown. Do not expose raw server/database errors or cache implementation vocabulary to employees.
