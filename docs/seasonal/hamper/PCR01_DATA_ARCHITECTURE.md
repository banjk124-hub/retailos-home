# Hamper Kit — PCR-01 Data Architecture

> **Binding owner scope — 2026-12-25 (SPEC-05):** This document's historical three-capability/cache topology below is not the current release architecture. The current release has ONE custom Hamper workflow and ONE shared Hamper data model for one internal store. Customer is not implemented or included in this release; do not create Customer entities, Customer cache, Customer fields/PII, matching, deletion or UI as dependencies. Branch/site partitioning and cross-branch inventory are out of scope. The existing Display workspace is the current runtime foundation, not a separate business workflow or a separate committed-record type. Picked Hamper List remains the committed projection; local composition/editing remains employee-scoped Working State. Ready-made is a separate deferred capability and must not be allowed to split or fork the custom Hamper workflow. This binding scope supersedes conflicting capability counts, cache tables, flow diagrams and Customer/branch gates in this document until a future owner-approved scope change.


**Status:** Target architecture documented; no Hamper runtime cache, schema, RPC or Supabase feature object is implemented.  
**PCR standard:** `docs/ai-context/PCR_01_PROGRESSIVE_CONTENT_REVEAL.md` v1.2.  
**Data Platform authority:** `docs/retailos-data/README.md`, `SYSTEM.md`, `DATA_MAP.md`, `LIFECYCLE.md`.  
**Current main baseline:** `d5851db6043f1f8f7528fda0532413ecf3bbf945`.

## 1. Architectural objective

Provide one custom Hamper workflow with one shared Hamper data model, using the existing Display workspace as its current runtime foundation. The workflow consumes the existing Seasonal normalized product projection for loose-product selection. Local transient Working State remains separate from the committed Picked Hamper List projection. Publish only explicitly confirmed Hamper records as authoritative shared records. Ready-made remains deferred and separate; Customer is outside the current release.

The architecture must preserve:
- one authoritative Seasonal normalized product projection for custom Hamper product selection;
- one custom Hamper feature/cache ownership boundary for the current workflow;
- Ready-made's distinct upstream supplied-kit source only if/when that deferred capability is separately approved;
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

The current custom Hamper workflow consumes the Seasonal derived projection, not the raw source sheet. Their implementations must bridge successful Seasonal-derived-cache changes to the relevant feature consumers and reread the authoritative local Seasonal cache. An event payload is only an invalidation hint. Do not assume the raw Shared Cache event means the derived Seasonal cache is already committed. Ready-made is different: its primary source is the as-yet-unknown upstream supplied-kit feed; it may resolve references against Seasonal products but must not treat Seasonal as the source of the supplied kit itself.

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
| Stock unknown/insufficient validation | Explicit acknowledgement required; confirmation allowed after acknowledgement | Persist evidence with committed revision and project across devices |
| Committed Hamper edit/revision | Owner-confirmed Option B; logical reconciliation contract documented in §12 | Runtime/backend remains blocked pending HMP-SPEC-04 security/atomicity approval and HMP-SPEC-05 plan |
| Archive/restore | Separate owner-confirmed lifecycle decision; not part of Option B edit | Requires its own ED/PCR-01 authorization and retention/purge contract |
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

- Aggregate concurrency boundary is the **Context**, because a Context Save may affect Customer association, multiple Hampers, their lines and Context totals. Every accepted Context mutation advances the Context revision.
- Stable Context ID, Hamper ID and Hamper Line ID are required. A line ID represents the logical line; product identity is a separate source reference. Do not use product identity as the line's edit identity.
- Scalar fields (e.g. Hamper name, quantity, Customer association) conflict when both sides changed the same field differently.
- Product Line quantity, applied-price snapshot/provenance and product source identity are separate scopes. If both sides change any one scope, compare that scope independently; price/source changes that invalidate the other side's assumptions require review even when quantity is disjoint.
- Add/remove/replace of a Hamper or line is structural. Delete-vs-edit, parent deletion, Customer reassignment/deletion, or a change that invalidates a dependent local operation is blocking.
- Ordering/reordering is not assumed to be semantically irrelevant. Until ED/business confirms whether order is meaningful, concurrent reorder against edits to the same collection is a conflict; do not silently reorder.
- Recalculate per-line totals, per-Hamper totals, extended totals and Context aggregates from the reconciled composition using the approved calculation/price contract. Persisted/displayed derived totals are not merge authorities.
- Do not merge across different Context IDs, different employee/site scopes or incompatible schema/processor versions.

### 12.4 Event, cursor and recovery contract

Realtime is a prompt to check for change, not a durable queue and not authoritative content.

- A committed mutation must have a durable authoritative revision/change position. Event publication must occur after transaction success and must be recoverable if publication is interrupted (e.g. transactional outbox or an equivalent durable change feed; exact mechanism is an implementation decision).
- Event payload is minimal: event identity, Context ID, capability kind, new revision, mutation kind and committed timestamp. No customer name/phone, product composition, prices or full business payload.
- Receiving client deduplicates event identity and compares monotonic revision. Older/equal revisions are ignored; a gap triggers authoritative Context read, not blind event application.
- On startup, foreground, reconnect and detected cursor gap, reconcile from the last durable cursor/revision. Realtime subscription alone cannot prove no event was missed.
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
- Customer deletion has the owner-confirmed aggregate business scope: Customer profile plus all related Contexts. It must be all-or-nothing from the business perspective; no client-side best-effort child loop or partial success.
- Deletion advances a durable lifecycle revision/change position and leaves sufficient tombstone/retention metadata to prevent an offline replica or stale Edit Working State from resurrecting the record.
- Any editor of the deleted Context receives a clear deleted/access-changed outcome. It may not Save a stale revision or silently recreate the Context. A separate explicit copy/new-Context action is required if business later authorizes it.
- Physical purge timing, legal retention, audit fields and recovery policy remain privacy/legal/security gates; a tombstone is not permission to retain PII indefinitely.

### 12.7 Explicitly unresolved implementation decisions

This contract does not select physical IndexedDB stores, SQL table names, RPC names, event provider, cursor storage format or retention duration. HMP-SPEC-04 must close trusted site/employee authorization, atomic revision enforcement, idempotency, transactional event publication, Customer PII access/retention, deletion audit and uncertain-outcome recovery. HMP-SPEC-05 must turn the accepted contract into implementation slices and tests. No runtime or backend changes are authorized.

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
7. Event is missed while A is offline; reconnect/startup cursor repair fetches the latest aggregate before Save.
8. A loses network after pressing Save; the same request identity is verified before any retry and no duplicate revision is created.
9. Local cache write fails after server commit; the receipt is retained and read-back/cache repair is retried without re-submitting the mutation.
10. Two tabs for the same employee edit from the same base; the second stale Save follows the same conflict path as another employee.
11. Employee account changes during local editing; the previous user's Working State is locked and cannot be submitted using the new identity.
12. A source product row changes or becomes ambiguous during reconciliation; the employee's selected line is preserved but marked unresolved under the existing product-source contract.

These are target acceptance requirements, not completed tests. HMP-SPEC-05 must map each scenario to deterministic fixtures, service tests, browser tests and multi-device/device acceptance evidence. CI passing alone cannot establish the real two-employee/device behavior.


## 13. Single-store stock-demand validation and Review consistency — 2026-12-25

### 13.1 Scope and authority

The current Hamper deployment is scoped to one internal store. Do not introduce branch/site IDs, branch partitioning, branch selection or cross-branch inventory into the current data model. Employee identity and authorization are separate concerns. Customer is deferred; no Customer entity, PII or Customer cache is required for this release.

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
- On other devices, the authoritative commit/event invalidates the prior projection; clients fetch the committed revision and render the same confirmed composition, Hamper count and stock-exception record. Realtime event is only an invalidation signal, not the full payload. Missed events are recovered through revision/cursor reconciliation.
- Two employees confirming/editing concurrently still use expected-revision compare-and-swap and idempotency. Stock acknowledgement does not bypass revision conflict handling or authorize stale overwrite.
- A newer stock snapshot after confirmation may update the **current availability view**, but must not rewrite the historical snapshot/acknowledgement evidence attached to the committed revision. Show both the confirmed evaluation and latest known availability where useful.
