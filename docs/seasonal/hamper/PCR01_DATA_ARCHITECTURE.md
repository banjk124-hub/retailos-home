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
- Display multi-session coexistence and explicit recovery are owner-confirmed in §4.1.1. Customer-specific concurrent work and recovery remain separately scoped; the retention horizon for abandoned local work is not inferred by the Display decision.
- A local commit intent/receipt used for safe retry is technical recovery metadata, not a Draft business record.
- Successful authoritative commit produces the real Hamper and only then permits cleanup of the corresponding transient state.


### 4.1.1 Display — multiple local Working Sessions and explicit recovery

Owner-confirmed for HMP-VS-01B-02 on 2026-12-18; this section refines the general Working State principles above for Display only.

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

Customer session multiplicity and any Customer-PII local recovery remain outside this Display-specific decision and require their own owner/security approval.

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
| Display concurrent local sessions and recovery UX | Logical lifecycle specified in VS-01B-02 §6: one active, multiple explicitly retained non-empty sessions, keep/discard/stay, explicit resume | IndexedDB schema/migration and runtime recovery remain blocked pending implementation acceptance |
| Customer concurrent contexts and recovery UX | Open; separate from Display | Blocks Customer recovery design until VS-02 ED and owner/security review |
| Local Working State retention horizon, expiry and cleanup | Display keep/discard behavior is specified; duration/expiry and safe cleanup policy remain open. Customer PII retention is separately gated | Blocks destructive cleanup/expiry implementation; never infer an arbitrary TTL |
| Hamper applied-price interpretation | Owner-approved for Display in Owner Decisions §2.2 / VS-01A §6; Seasonal remains raw and Display must implement a typed projection | Typed projection, parser fixtures, precision/rounding and price-drift evidence remain implementation gates; authoritative commit also requires trusted security/server contract |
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

The Seasonal projection preserves `displayPriceRaw` and raw source columns; it does not itself expose a Hamper-applied-price contract. The owner-approved Hamper price interpretation is recorded in [Owner Decisions §2.2](./OWNER_DECISIONS_AND_NEXT_PLAN.md). Display must produce a versioned typed price projection from that contract. Local monetary totals are valid only when every selected line has a safe applied unit price; if any line is unresolved, withhold the complete numeric total. Authoritative price-dependent commit remains gated by the server-side commit/security contract and any remaining price precision/rounding evidence. No UI may infer price directly from raw source text.

AUTH establishes employee identity and live session, but does not provide a complete module permission matrix or a verified Hamper site/branch authorization claim. Client `EmployeeSession` fields are presentation context, not server authorization. Supabase Hamper schema/RLS/RPC/Realtime writes remain blocked until trusted scope, customer PII policy and server-side permissions are approved.

The first-release Working State is local-only and distinct from any business Draft. Customer PII persistence, expiry and at-rest protection are not specified by the current AUTH contract and must be approved before Customer recovery is implemented. See the gate for the full commit, ambiguity, stock, retry and reconciliation contracts.


## 14. Owner decision reconciliation — 2026-12-18

The binding latest data/lifecycle decisions are in [Owner Decisions & Next Plan](./OWNER_DECISIONS_AND_NEXT_PLAN.md). Seasonal Derived Cache remains the sole loose-product source; no ETL audit or alternate price dataset is required. Every new Seasonal snapshot refreshes all Hamper-relevant source-derived fields through feature-owned incremental reconciliation, without overwriting Working State. Hamper owns a versioned typed parser projection of GIÁ BÁN HIỂN THỊ: preserve raw text, price type, safe applied unit price, regular/reference price, promotion note, valid comparison/discount metadata, source identity and parser version. Only safe ordinary numeric unit prices may drive complete totals; unresolved lines prevent a complete numeric total. Use one incremental architecture for current ~7k and future ~30k rows. Display Working State uses multiple explicitly retained local sessions, one active at a time; retaining work on exit/switch requires employee confirmation, and resume always requires explicit selection. Customer-specific PII recovery remains separately gated. Committed records support capability-routed editing with baseRevision; Picked List changes only after authoritative new revision commit/read-back. One shared Realtime invalidation covers commit/update/archive/restore/purge; receivers reconcile against authority and recover missed events through cursor/snapshot bootstrap. Archive restore is 3 days from server timestamp; trusted purge follows expiry, never a client timer.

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
- This is read-only snapshot information. It does not reserve, decrement or guarantee stock at collection. Zero blocks new Add; a selected line later reconciles through the existing collection-resolution contract.

### 15.4 Data changes and feedback

- Source refresh reconciles the Display projection and Working State without replacing employee intent.
- Price, promotion note and stock changes update only affected result/detail/line/total regions.
- Feedback is causal and local. Do not replay the whole View or add layout-shifting banner/toast for routine snapshot changes.
- Transient success/failure cues do not add visible text; use local icon/state/semantic-color/controlled-motion response. Persistent business conditions and actionable data errors remain visible.
- Reduced Motion preserves state truth/readability while suppressing non-essential movement.
- Motion is a presentation response to a completed source/state transition; it never implies persistence, stock reservation or commit success.

PR #390 supplies the current implementation baseline and test evidence. It does not close actual-source fixture verification, physical-device review, Mobile Dock behavior or owner acceptance. See [VS-01B-02 §17](./view-specs/VS-01B-02-DISPLAY-WORKSPACE.md) and [Implementation Status §24](./IMPLEMENTATION_STATUS.md).
