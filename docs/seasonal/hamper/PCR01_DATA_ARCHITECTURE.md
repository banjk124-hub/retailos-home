# Hamper Kit — PCR-01 Data Architecture

**Status:** Target architecture documented; no Hamper runtime cache, schema, RPC or Supabase feature object is implemented.  
**PCR standard:** `docs/ai-context/PCR_01_PROGRESSIVE_CONTENT_REVEAL.md` v1.2.  
**Data Platform authority:** `docs/retailos-data/README.md`, `SYSTEM.md`, `DATA_MAP.md`, `LIFECYCLE.md`.  
**Current main baseline:** `d5851db6043f1f8f7528fda0532413ecf3bbf945`.

## 1. Architectural objective

Provide three independently owned Hamper capabilities with separate feature caches and local transient Working State. Display and Customer consume the existing Seasonal normalized product projection for loose-product selection. Ready-made consumes a separate upstream supplied-kit feed and may resolve validated references to Seasonal products where applicable. Publish only confirmed Display/Customer Hampers as authoritative shared records.

The architecture must preserve:
- one authoritative Seasonal normalized product projection for Display/Customer loose-product selection and validated kit references;
- a distinct upstream supplied-kit source for Ready-made, once its contract is available;
- three separate feature cache/processing boundaries;
- transient uncommitted work distinct from committed business records;
- one committed-record replica for the picked list;
- authoritative Supabase commit and post-commit cross-device invalidation/reconciliation;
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

Display and Customer consume the Seasonal derived projection, not the raw source sheet. Their implementations must bridge successful Seasonal-derived-cache changes to the relevant feature consumers and reread the authoritative local Seasonal cache. An event payload is only an invalidation hint. Do not assume the raw Shared Cache event means the derived Seasonal cache is already committed. Ready-made is different: its primary source is the as-yet-unknown upstream supplied-kit feed; it may resolve references against Seasonal products but must not treat Seasonal as the source of the supplied kit itself.

## 3. Target data flow

```text
Upstream supplied-kit feed                 Publisher / Snapshot release
          |                                          |
          v                                          v
Ready-made Kit Cache                    Data Platform Shared Local Cache
  supplied kits + version                  dataset:ton-gia
  + validated Seasonal refs                          |
          |                                          v
          |                                Existing Seasonal processor
          |                                          |
          |                                Seasonal Shared Derived Cache
          |                                  retailos-seasonal-derived-cache
          |                                          |
          |                              +-----------+-----------+
          |                              |                       |
          |                              v                       v
          |                      Display Hamper Cache   Customer Hamper Cache
          |                       transient work         transient work
          |                       + feature output       + feature output
          |                              |                       |
          |                              v                       v
          |                       Explicit commit         Explicit commit
          |                              |                       |
          |                              +-----------+-----------+
          |                                          |
          |                                          v
          |                               Supabase authoritative
          |                               committed Hamper records
          |                                          |
          |                                 post-commit invalidation
          |                                          |
          +------------------------------------------+
                                                     |
                                                     v
                                           Picked Hamper List Cache
                                           (committed replica only)
                                                     |
                                                     v
                                           Danh sách Hamper đã pick
```

The ready-made feed is a separate upstream dependency not yet identified. Its source may later be a versioned Snapshot dataset or another authorized feed. Do not assume a dataset ID, supplier API or schema. If it becomes a Snapshot dataset, the publisher, manifest, Worker and client schema-validation contract must be extended together; the current operational publisher/runtime has a five-dataset hard-coded contract.

## 4. Cache ownership and separation

The three feature caches are mandatory and independent. Display and Customer depend on the Seasonal normalized product projection; Ready-made depends on its own upstream supplied-kit feed and optionally validated Seasonal product references. The picked-list replica is a fourth, separate read cache.

| Cache | Owner | Contains | Must not contain |
|---|---|---|---|
| Ready-made Kit Cache | Ready-made capability | Supplied kit records, upstream version/identity, validated kit-to-Seasonal product references and local presentation projection | Employee-created display/customer Working State; committed picked-list authority |
| Display Hamper Cache | Display capability | Display feature projection, source-derived values, transient local Working State and its recovery metadata in separate logical namespaces | Customer identity/planning data; ready-made catalog; remote authority |
| Customer Hamper Cache | Customer capability | Customer feature projection, customer planning context, transient local Working State and recovery metadata in separate logical namespaces | Display-only working data; ready-made catalog; remote authority |
| Picked Hamper List Cache | Shared picked-list read model | Verified committed Display/Customer records, record revisions, sync cursor and tombstone/archive projection if approved | Transient Working State; ready-made catalog; uncommitted intent |

"Separate cache" means separate ownership, schema/version, processed-input identity, invalidation and failure boundary. It does not automatically require four separate IndexedDB databases. Physical database/store boundaries are decided after storage/lifecycle audit and measured isolation needs. Do not reuse retired Hamper IndexedDB database/store names or migration paths without a fresh compatibility review.

### 4.1 Working State is not a Draft entity

- Local uncommitted work is transient and device-local.
- It has no shared business identity, Draft Library or remote Realtime lifecycle.
- Its persistence/recovery envelope is a technical mechanism, not a user-managed business object.
- Whether multiple transient work contexts can coexist, how an interrupted context is resumed and how long abandoned work is retained remain open.
- A local commit intent/receipt used for safe retry is technical recovery metadata, not a Draft business record.
- Successful authoritative commit produces the real Hamper and only then permits cleanup of the corresponding transient state.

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

### 5.2 Per-feature identities

- Ready-made: upstream kit-feed identity/version **plus** the Seasonal product-cache identity used for enrichment.
- Display: Seasonal product-cache identity **plus** Display calculation/schema version.
- Customer: Seasonal product-cache identity **plus** Customer calculation/schema version and the relevant customer-planning schema version.
- Picked list: authoritative Supabase record revision and a server-side sync cursor/version; it is not keyed to Seasonal product snapshot identity.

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
- Insufficient/unknown stock validation policy remains owner-decision-gated; no implied hard block.

### 7.3 Price

The current Seasonal derived row has `displayPriceRaw`, while raw `GIÁ BÁN` remains in `sourceColumns[5]`. It does not expose a normalized applied price, regular price, promotion type/provenance, effective period or currency/rounding contract.

Therefore:
- Do not parse a monetary value by guessing locale/separators.
- Do not infer promotion or applied price from column names.
- Do not calculate line/set/customer totals until a validated price contract exists.
- Audit `thay-doi-gia` and the current pricing source path before selecting a price source.
- Preserve the raw source value and source identity for traceability.
- Keep Customer budget per set as an independent planning value, not a price override.

Gift Set adjustment/discount types, stacking, rounding, price drift and commit acknowledgement remain unresolved. These must be closed before pricing-dependent commit behavior is implemented.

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
- include capability kind (Display or Customer), authorized branch/site scope, source snapshot provenance, Gift Set/Product Line composition and required customer fields;
- validate the actor/session and payload on the server;
- atomically persist the committed parent and complete child composition;
- enforce expected revision for an update to an existing record;
- return an authoritative record identity/revision and a receipt bound to the request/payload identity;
- tolerate retry after timeout/ambiguous gateway response without duplicate creation;
- read back the authoritative record and verify its revision/content before reporting success;
- commit the local replicated cache before deleting the corresponding transient Working State;
- emit the post-commit invalidation only after authoritative commit.

Exact SQL schema, RPC shape, RLS policies, grants and Realtime mechanism are not defined here. They require a fresh DEV security/schema design after the architecture gate. No old Hamper table/RPC is assumed to exist.

### 8.3 Cross-device reconciliation

- Supabase is authoritative for committed Display/Customer Hamper records.
- Realtime carries a small invalidation/identity/revision signal, not the full Hamper payload or customer PII.
- Receiving devices fetch/read the authoritative record under their authenticated scope.
- Reject stale/duplicate revisions; reconcile by stable record identity and revision.
- Bootstrap a new device from an authoritative committed snapshot/cursor.
- Detect cursor gaps/replay expiry and recover from an authoritative snapshot.
- Update the picked-list cache atomically and verify the committed result.
- Keep offline LKG list content usable; do not claim remote commit while offline.
- Do not use full-data polling or keep an unnecessary persistent connection alive.

The exact Realtime channel type, replay window and cursor contract are implementation decisions gated by Supabase security/operational audit.

## 9. Picked-list read model

The picked-list cache is a read-only local replica of committed records whose kind is Display or Customer.

It should support:
- stable record ID and capability kind;
- display title/summary and relevant committed metadata;
- record revision and updated/committed timestamps;
- source provenance needed for traceability;
- sync cursor/replay checkpoint;
- archive/tombstone projection only after archive semantics are approved.

It must not:
- include uncommitted local work;
- include ready-made catalog entries by default;
- become a second write authority;
- expose customer phone in broad list summaries;
- treat a Realtime message as the complete record;
- overwrite a newer revision with a stale replay.

Customer data access, site/branch scope, role/employee authorization and customer PII visibility must be confirmed against the existing AUTH/session contract before schema/RLS work.

## 10. Failure, recovery and privacy

| Condition | Required data behavior |
|---|---|
| Seasonal source unavailable | Keep LKG; do not fabricate current catalog data |
| Seasonal processing fails | Keep prior derived cache and processed identity |
| Feature calculation fails | Keep feature LKG and prior processed identity |
| App/tab closes during work | Preserve only according to the approved transient recovery policy |
| Account switches | Never expose one employee's transient/customer context to another |
| Commit response is ambiguous | Keep frozen intent/request ID; reconcile before retry or cleanup |
| Server rejects validation | Preserve local Working State and show the actionable business reason |
| Realtime signal is missed | Startup/foreground/cursor-gap reconciliation recovers authoritative state |
| Local committed cache write fails | Do not claim fully reconciled success; retain receipt/intent and retry read-back/cache |
| Storage quota/corruption | Preserve recoverable records where possible; quarantine/diagnose; never silently erase committed state |

Customer name/phone and any additional approved customer data require minimal collection, authorized access, safe local scoping and no PII in Realtime invalidation payloads or diagnostic logs.

## 11. Required decisions before implementation

| Decision | Current state | Gate |
|---|---|---|
| Upstream ready-made kit feed, owner, schema and version policy | Unknown | Blocks ready-made data integration |
| Customer field set | Historical owner-confirmed fields: name, phone, planned count, budget/set; revalidate | Blocks customer schema/UI finalization |
| Number of concurrent transient work contexts and recovery UX | Open | Blocks transient recovery/library behavior |
| Retention, expiry, account-switch and cleanup policy | Open | Blocks destructive cleanup behavior |
| Price source, applied-price/promotion provenance, currency/rounding | Not present in current Seasonal normalized contract | Blocks price-dependent totals/commit |
| Gift Set adjustment/discount policy | Open | Blocks adjustment UI/calculation |
| Ambiguous product identity resolution | Open; safe default is commit-blocking | Blocks ambiguous Product Line commit |
| Stock unknown/insufficient validation | Informational baseline; policy open | Blocks hard stock validation |
| Committed Hamper edit/revision/archive/restore | Open | Blocks those management actions |
| Branch/site authorization scope and customer-data visibility | Must be reconciled with AUTH and actual store scope | Blocks Supabase/RLS implementation |
| Ready-made kit use inside customer/display flow | Not confirmed | No cross-flow action until confirmed |

Do not ask the owner to choose a library, cache engine, database object name or motion API. Those are engineering decisions after the business/data contract is clear. Ask only for a business decision that cannot be safely inferred.

## 12. PCR-01 acceptance criteria for Hamper

- Each capability has its own feature cache, schema/version and processing identity. Display/Customer also record Seasonal input identity; Ready-made records its upstream feed identity and any referenced Seasonal projection identity.
- Picked-list committed replica is separate from all three feature caches.
- Seasonal cache remains the normalized projection for loose products and referenced Seasonal items; Ready-made supplied-kit records retain their distinct upstream source. No duplicate Seasonal parser or Supabase product lookup.
- Feature consumers reconcile independent of route mounting and skip unchanged inputs.
- LKG remains usable during refresh/recompute/failure.
- Feature output and processed identity commit atomically and are verified by read-back.
- Source refresh never overwrites employee Working State or silently rewrites selected products.
- No user-managed Draft entity/library or cloud sync of transient work exists.
- Only explicit authoritative Display/Customer commit creates shared Hamper state.
- Realtime is post-commit invalidation; receivers read authoritative record/revision.
- Retry is idempotent; ambiguous outcomes cannot create duplicate Hamper records.
- Picked list contains only committed Display/Customer records and recovers missed events.
- No generic background sync/progress/loading UI is shown.
- Customer PII is scoped, minimized and absent from invalidation payloads/diagnostics.
- Offline, account-switch, multi-tab, interrupted commit, cursor-gap and two-device cases are tested.
- No schema, RPC, migration, Realtime channel or Production change is treated as approved by this architecture document alone.


## 13. Integrated architecture gate and implementation blockers

The binding decision and readiness matrix is [HMP-RD-04 Architecture Gate](./HMP-RD-04-ARCHITECTURE-GATE.md).

The source audit confirms that the Seasonal projection preserves `displayPriceRaw` and raw source columns but does not expose a validated applied-price/promotion contract. Therefore price-dependent totals and commit remain blocked; no Hamper implementation may infer applied price from a display string or raw source cell.

AUTH establishes employee identity and live session, but does not provide a complete module permission matrix or a verified Hamper site/branch authorization claim. Client `EmployeeSession` fields are presentation context, not server authorization. Supabase Hamper schema/RLS/RPC/Realtime writes remain blocked until trusted scope, customer PII policy and server-side permissions are approved.

The first-release Working State is local-only and distinct from any business Draft. Customer PII persistence, expiry and at-rest protection are not specified by the current AUTH contract and must be approved before Customer recovery is implemented. See the gate for the full commit, ambiguity, stock, retry and reconciliation contracts.


## 14. Owner decision reconciliation — 2026-12-18

The binding latest data/lifecycle decisions are in [Owner Decisions & Next Plan](./OWNER_DECISIONS_AND_NEXT_PLAN.md). Seasonal Derived Cache remains the sole loose-product source; no ETL audit or alternate price dataset is required. Every new Seasonal snapshot refreshes all Hamper-relevant source-derived fields through feature-owned incremental reconciliation, without overwriting Working State. Hamper owns a versioned parser projection of GIÁ BÁN HIỂN THỊ: preserve raw text, effective unit price and promotion note; clear simple numeric program prices may be applied, while combo/gift/conditional offers use regular price and retain a staff-visible note. Use one incremental architecture for current ~7k and future ~30k rows. Working State is retained on exit only after confirmation and resumed only by explicit selection. Committed records support capability-routed editing with baseRevision; Picked List changes only after authoritative new revision commit/read-back. One shared Realtime invalidation covers commit/update/archive/restore/purge; receivers reconcile against authority and recover missed events through cursor/snapshot bootstrap. Archive restore is 3 days from server timestamp; trusted purge follows expiry, never a client timer.

## VS-01A Display-specific PCR-01 contract

See [HMP-VS-01A Display Discovery](./view-specs/VS-01A-DISPLAY-DISCOVERY.md) §§6–8 and §14 for the owner-confirmed applied-price projection, source refresh behavior, stock-zero collection decision, Working State isolation and commit boundary.

Implementation implications:
- Display consumes Seasonal Derived Cache from `ton-gia`; no raw ETL read or alternate price dataset.
- Reconcile every Display-relevant source-derived field incrementally; never overwrite employee Working State.
- Keep raw display-price text, applied unit price, regular/reference price, promotion note and valid discount presentation separate.
- Before commit, a changed price is surfaced and recalculates the working total; stock-zero for a selected line requires employee collection resolution.
- Commit confirms physical collection. After commit/Realtime, source snapshots do not mutate committed content. During committed-record editing, unchanged lines retain their prior collection confirmation; only new/changed lines are reconfirmed when applicable.
- These are data/business contracts, not authorization to implement a cache, runtime UI or Supabase writes.
