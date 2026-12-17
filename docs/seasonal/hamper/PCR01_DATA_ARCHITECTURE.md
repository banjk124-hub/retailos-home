# HMP-RD-03 — PCR-01 Data Architecture

> **Lifecycle authority update (RA-03, 2026-12-17):** The earlier sections below describe the historical RD-03 Draft-as-entity target and implementation baseline. For current business semantics, use [RA-03 — Transient Working State & PCR-01 Architecture Reassessment](./RA03_TRANSIENT_WORKING_STATE_ARCHITECTURE.md). Uncommitted work is transient Working State; a Working Session is only a local technical recovery envelope, not a user-managed Draft entity. Preserve valid persistence/commit/cache guarantees. Do not implement Draft Library CRUD or perform destructive store migration from this historical document alone.


**Status:** HMP-RD-03 architecture baseline merged. Canonical PCR-01 v1.2 remains authoritative; physical integration is recorded in RD-04 and feature acceptance in RD-05.  
**Depends on:** HMP-RD-01 merged at `5d9cb4abb53b11fb2b7c78f26c505edd03e2b839`; HMP-RD-02 merged at `4ecdefaa12c5818f5406f0c25858b90f6076b2b1`.  
**Reviewed baseline:** DEV `main` = `4ecdefaa12c5818f5406f0c25858b90f6076b2b1`.  
**Authority:** [BUSINESS_DOMAIN_CONTRACT.md](./BUSINESS_DOMAIN_CONTRACT.md), [ED_EXPERIENCE_ARCHITECTURE.md](./ED_EXPERIENCE_ARCHITECTURE.md), canonical [PCR-01 v1.2](../../ai-context/PCR_01_PROGRESSIVE_CONTENT_REVEAL.md), RetailOS Data Platform contract and existing Hamper source.  
**Scope:** Data ownership, readiness/validity, catalog LKG, local multi-draft Working State, pricing/stock projections, commit protocol, replicated cache and reconciliation, lifecycle, failure recovery, ED surface mapping and acceptance.  
**Non-scope:** SQL schema/migrations, RPC implementation, RLS changes, source component implementation, pricing-policy decisions not yet approved, production changes, POS bundle-code integration.

---

## 1. Purpose and architecture boundary

RD-03 translates the exact RD-02 experience into PCR-01 data contracts. It answers for every data-bearing journey:

- Which layer is authoritative?
- Which cache is read and when?
- What makes a value valid and safe to display?
- What Working State must survive?
- What may run in the background?
- What event proves a new output has committed?
- What may be written locally, remotely or broadcast?
- What happens when data is stale, missing, conflicting or unavailable?

PCR-01 v1.2 remains the application standard. This document applies it to Hamper; it does not redefine it.

**Two independent clocks remain mandatory:**
- **ED experience clock:** navigation, sheet/view arrival, focus, gesture and feedback start from their accepted user trigger.
- **PCR-01 data clock:** a data-backed value is rendered/replaced only from valid Feature output after the owning cache transaction commits.

A screen may enter before its data is ready. Existing valid data must appear immediately. A background cache commit does not itself create a user-facing update event.

### Evidence labels used below

- **Source-inspected:** directly verified in the reviewed source/docs.
- **Target contract:** required by RD-01/RD-02 or PCR-01.
- **Architecture proposal:** recommended data ownership/protocol for RD-04/RD-05.
- **Open decision:** cannot be silently resolved from existing code or owner-confirmed requirements.

---

## 2. Source audit — current implementation versus target

### 2.1 Verified current source

| Area | Current implementation | Consequence for RD-03 |
|---|---|---|
| Source catalog | Data Platform commits `ton-gia` to `retailos-module-data`; Seasonal normalizes rows; Hamper projects price/search into `retailos-hamper-feature`. | Reuse this pipeline. No Supabase product lookup and no second parser in Hamper. |
| Processing lifecycle | `src/App.tsx` starts Shared Cache bridge, Seasonal sync and Hamper catalog sync for authenticated app runtime; not gated on Hamper route. | Preserve app/session scope. Do not move derivation into the screen hook. |
| Hamper catalog | IndexedDB `catalog/ton-gia`; stores release/date/source commit/schema/processor identity and projected rows. Candidate validated before replacement; read-back is checked. | This is the Catalog LKG. Its source-ordering edge case remains open below. |
| Working State | IndexedDB `working-state`, keyPath `userId`; one record per authenticated employee. It contains one selected saved Hamper, one name and one flat line array. | It cannot represent multiple independent drafts. This is a confirmed architectural mismatch, not a styling issue. |
| Local autosave | Workspace effect writes the single Working State after a 150 ms debounce and verifies the write. | Preserve the useful IndexedDB transaction/read-back behavior, but change the ownership/key model and durability acknowledgement. |
| Saved cache | App-scoped `shared-cache` stores active summaries, per-Hamper detail and Replay cursor; revision guards protect newer cache records. | Reuse the App-scoped committed projection, adapting its payload to Collection → Gift Set → Product Line. |
| Commit | Existing RPC atomically writes one `tet_hampers` parent and flat `tet_hamper_items`; expected revision and request ID/idempotency ledger exist. | Reuse transaction/revision/idempotency principles, not the flat aggregate shape. |
| Realtime | Private `tet-hampers` topic, `hamper.changed`, Replay cursor; committed parent trigger is deferred until transaction commit. Full snapshot payload can be omitted above the payload ceiling. | Preserve commit-only event boundary and Replay. Treat payload as an invalidation hint, not final authority. |
| Workspace subscriber | Current Broadcast subscription is inside `useHamperWorkspace` and only active while the Hamper route is active. | Target committed-cache replication should be app/session-scoped so an open app can update its local projection even when the Hamper View is not mounted; no UI notification is implied. |
| Price baseline | A new line captures applied price, regular price, promotion label, raw display text and release/date. Current projection resolves against latest catalog. | Preserve baseline and current-price comparison; define explicit price-drift behavior before commit. |
| Identity | Snapshot-local row IDs/fingerprints and resolver logic exist; source row number is diagnostic, not a permanent product ID. | Keep Product Line ID stable locally; do not pretend GOLDCODE/BARCODE or source row number is a globally permanent identity. |

### 2.2 Confirmed mismatch

The current single Working State is keyed by authenticated `userId`. Starting a new Hamper or opening another saved Hamper clears/replaces that record. It cannot support:
- multiple unfinished local drafts;
- switching between drafts without destroying the previous one;
- a Collection containing multiple Gift Sets;
- independent Customer planning data;
- nested per-set and per-line quantity semantics.

The new workflow must not be implemented as another field or another mode on the existing single record. The logical ownership boundary must change to one stable local record per Working Draft.

### 2.3 Current implementation gaps to carry forward

1. **HMP-FINDING-003 — same-release cache write ordering:** current Hamper catalog commit guard rejects older snapshot dates and older timestamped releases on the same date, but does not compare monotonic source-commit ordering when release ID/date are unchanged. Different tabs can process independently. IndexedDB transaction serialization alone does not establish which source commit is newer. Add a focused interleaving test and fix the guard before claiming catalog LKG ordering is complete.
2. **Committed event trust boundary:** current client can write a full Collection/Hamper snapshot carried by Broadcast directly into local detail cache. Target contract requires event payload to be a signal; receiving devices must reconcile current authoritative state before treating it as committed cache content.
3. **Archive visibility:** current full snapshot returns active records only. Absence is sufficient to remove an entry from the active Picked list, but it does not distinguish archived from missing/not-authorized for an archive-history view. RD-04 must define the exact read contract if archived history is exposed.
4. **Replay retention:** current client treats approximately 72 hours as the Replay recovery horizon. Provider-side retention was not independently verified; keep this an operational assumption until confirmed.
5. **Current database shape:** current tables and RPC represent one flat Hamper and product rows. They do not persist collection type/customer fields, Gift Sets, Product Lines as nested entities or their separate quantities.

---

## 3. Data ownership and authoritative paths

### 3.1 Catalog / product price path

```text
Snapshot Publisher
  → Data Platform verified ton-gia commit
  → retailos-module-data (Shared Local Cache)
  → Seasonal app/session processor
  → retailos-seasonal-derived-cache
  → Hamper app/session projection processor
  → retailos-hamper-feature / catalog:ton-gia
  → Catalog + Product Detail + draft price selectors
```

Ownership:
- **Data Platform:** committed source snapshot, release identity, integrity and Shared Local Cache.
- **Seasonal:** normalization and row-preserving derived cache.
- **Hamper:** selection projection, applied-price parsing, search projection, row diff/identity metadata and price comparison.
- **Supabase:** not the product catalog path.
- **UI:** reads Feature Cache selectors; it does not parse source rows or independently calculate a second price projection.

Hamper must not trace or reimplement upstream RAW/ETL. The current 11-column TỒN GIÁ contract and column 11 `GIÁ BÁN HIỂN THỊ` remain the source price contract.

### 3.2 Working Draft path

```text
User command
  → Hamper domain command / validation
  → one Working Draft aggregate
  → IndexedDB transaction + read-back
  → local durable revision
  → affected ED surface updates
```

No cloud write, Broadcast, Replay event or Supabase mutation is allowed for:
- catalog browse/search/filter/scan-to-find;
- Product Detail inspection;
- pending Add intent before destination confirmation;
- draft create/edit/autosave/rename/switch/delete;
- Gift Set or Product Line edits;
- local calculation and review.

### 3.3 Committed Collection path

```text
Explicit Commit
  → durable local commit intent (stable request ID + payload fingerprint)
  → authenticated Supabase RPC
  → atomic Collection + Gift Sets + Product Lines + customer/pricing snapshots
  → revision increment + idempotency ledger
  → transaction commit
  → one private post-commit invalidation event
  → receiving app/session reconciles authoritative committed state
  → App-scoped Replicated Cache transaction
  → Picked list / Collection Detail selectors
```

The committed database is authoritative. The local App-scoped cache is a projection. A Broadcast payload is not a second authority.

---

## 4. PCR-01 data states and readiness model

Do not use one generic `loading` or `ready` flag for the entire Hamper workspace. Readiness is scoped to each owned data region.

| Data region | Valid / usable | Degraded but usable | Unavailable / blocked |
|---|---|---|---|
| Catalog | Valid Hamper Feature Cache whose source identity and processor/schema versions pass validation | Existing LKG remains visible while newer source/processor work fails or is pending | No valid LKG and no valid new output; browsing may show a truthful empty/unavailable state, but Add requiring a valid price is blocked |
| Product Detail | Exact catalog row is resolvable and required fields pass validation | Some optional image/stock metadata unavailable; valid name and applied price remain usable | Product identity or applied price is unresolved; do not fabricate or silently select a different row |
| Working Draft | Draft record passes schema/domain validation and its local revision is durable | Latest command is in memory but IndexedDB write is pending/failed; do not report it as safely saved | Draft record unreadable/incompatible; preserve raw record for recovery and do not overwrite it |
| Price projection | Applied price is valid integer VND with source provenance | Current source refresh failed but prior LKG is valid; show price as cached/last-known-good only where staff decision permits | No valid applied price; no commit using guessed fallback |
| Stock signal | Stock value is known from current valid catalog projection | Cached stock is old or unavailable; show unknown/stale truthfully | No stock value; never reinterpret null as zero |
| Committed index/detail | Cache entry passes schema and revision consistency | Cached entry remains usable while offline or reconciliation is unavailable | No cache and no authorized source read; show no false empty/archived claim |
| Commit | RPC success receipt and committed revision are confirmed | Network outcome is unknown; retry/reconcile using the same request ID | Definitive validation/permission/revision failure; retain draft and expose actionable correction |

**PCR-01 invariants**
- Existing valid LKG remains in place until a complete replacement commits.
- A failed parse, failed IndexedDB write or failed reconciliation cannot clear a valid cache.
- Background processing remains silent. No update toast, progress bar, sync badge, spinner or employee acknowledgement merely because source data is refreshing.
- A UI transition begins on its ED trigger; it does not wait for the catalog, draft or committed cache to become ready.
- Data-backed values only enter or replace a rendered region after the corresponding owned output has committed.
- One region can update without resetting the entire Hamper workspace or unrelated drafts.

---

## 5. Catalog LKG and Feature Cache contract

### 5.1 Identity of a valid Hamper catalog output

The persisted Feature Cache identity must include, at minimum:
- dataset ID (`ton-gia`);
- source release ID and snapshot date;
- Shared Cache commit identity / source cached-at identity;
- source schema version;
- Seasonal derived schema and processor versions;
- Hamper catalog schema and processor version;
- row count / diff metadata needed for diagnostics.

The current cache already persists most of this identity. Keep the current separation of source identity from the Hamper processor version.

### 5.2 Commit protocol

1. Read the latest committed `ton-gia` Shared Local Cache record.
2. Read and validate the current Seasonal Derived Cache.
3. Compare persisted input identity with the current source identity and processor versions.
4. If identity is unchanged, skip reprocessing and redundant cache writes; still invalidate active local consumers when a sibling tab has already committed.
5. If changed, derive Hamper output in memory/staging.
6. Validate the complete candidate (row shape, product projection, price parser output and metadata).
7. Commit the candidate in one IndexedDB transaction with a read-back check.
8. Only after successful commit emit `HAMPER_CATALOG_CACHE_UPDATED_EVENT`.
9. If processing or commit fails, retain the previous LKG and use the existing bounded retry/foreground reconciliation lifecycle.

### 5.3 Ordering guard

The source identity can change even when release ID and snapshot date are unchanged. The write guard must compare a monotonic source commit identity/order when the publisher/Data Platform provides one. Do not use lexicographic release IDs or wall-clock assumptions as a substitute for a defined order.

If the source contract cannot provide a comparable order, use a serialized latest-source reread immediately before commit and reject a candidate whose captured source identity is no longer current. The exact mechanism must be tested across two tabs. This is a focused Hamper cache correctness issue, not a reason to introduce a global scheduler.

### 5.4 Catalog consumer behavior

- App/session processor owns derivation while the authenticated App runtime is active, regardless of whether Hamper route is mounted.
- Catalog route only hydrates from Feature Cache and listens for local committed-cache invalidation.
- Route entry may request a local Shared Cache reconciliation signal; it must not itself download or parse the source.
- Catalog query, filters, scroll and Product Detail context are presentation state. A Feature Cache replacement must preserve them unless a specific changed row requires a local correction.
- A removed/unresolvable product row must not silently rebind an existing Product Line to another row.

---

## 6. Working Draft aggregate — multiple independent local drafts

### 6.1 Logical record

**Architecture proposal:** one local aggregate per `draft_id`, not one record per employee.

A Working Draft contains:

| Field group | Required content |
|---|---|
| Identity | `draft_id` stable UUID; `owner_user_id`; created/updated timestamps; local schema version |
| Lifecycle | `draft_status` (working / commit-pending / committed-receipt / needs-recovery); local revision |
| Collection | collection type (display/customer), working title, optional source committed Collection ID |
| Customer planning | name, phone, `planned_set_count`, `budget_per_set` for Customer only |
| Gift Sets | array/aggregate of stable `set_id`, name/label, `set_quantity`, Product Lines |
| Product Lines | stable `line_id`, source-row selection provenance, `quantity_per_set`, price baseline/provenance and last evaluated state |
| Commit base | optional `base_committed_revision` and committed Collection identity for edit-copy workflows |
| Commit recovery | stable request ID, expected revision, payload fingerprint and outcome state when a commit is in flight/unknown |
| Local audit | local revision and last durable write time; no server revision is invented for an uncommitted draft |

The exact IndexedDB physical store/index arrangement is deferred to RD-04. The logical guarantee is one atomic draft aggregate write (or a transaction covering all its child records) so a partially written Collection cannot be restored.

### 6.2 Index and isolation

- Local draft primary key: `draft_id`.
- Draft ownership index: `owner_user_id` plus `updated_at` for Draft Library ordering.
- IndexedDB is already origin/device-local; do not add a Cloud device registry to make drafts local.
- Draft Library queries only records owned by the currently authenticated employee.
- Signing out or switching employee does not expose the previous employee's drafts to the next employee.
- Signing back into the original employee on the same browser/device restores those local drafts.
- Another device does not receive these drafts. Cross-device draft sync is explicitly out of scope.
- Do not add TTL, auto-delete-on-logout or automatic cleanup without an owner-approved retention policy. Browser storage eviction remains an environmental risk and must not be described as guaranteed cloud backup.

### 6.3 Multiple draft behavior

- Creating a new draft allocates a new `draft_id`; it never clears another draft.
- Switching draft changes the active workspace pointer only; it does not mutate or delete either draft.
- Each draft keeps its own last edited Gift Set and last meaningful workspace context. Purely transient focus, animation and open-sheet state need not be persisted as domain data.
- Delete removes only the selected local draft after a named confirmation.
- A failed local write leaves the prior durable revision intact and marks the current in-memory command as not yet durable.
- Draft Library must distinguish durable local drafts from a draft currently requiring recovery.

### 6.4 Local write durability and ordering

The existing 150 ms debounce is a UI optimization, not a durability contract.

Target command sequence:
1. Validate a domain command against the active draft revision.
2. Produce the next immutable aggregate and increment `local_revision`.
3. Write it to IndexedDB transactionally.
4. Read back/verify identity and revision.
5. Only then mark that revision durable and allow the UI to say it is saved locally.
6. Keep ED feedback immediate; the animation must not be used as proof of persistence.

A short coalescing window may be used for low-risk text entry, but command ordering must be serialized per draft. A late older write must not overwrite a newer local revision. High-value commands such as first Add, quantity change, Gift Set create/delete and commit intent must have an explicit durability boundary.

### 6.5 Multi-tab editing

**Open implementation decision:** current IDB transactions serialize writes but do not by themselves prevent two tabs from editing the same draft from stale in-memory state.

Before RD-05, choose and test one bounded policy:
- one active editor lease per `draft_id` with a visible read-only/return-to-editor state in another tab; or
- optimistic local revision compare-and-swap, with a conflict state that preserves both the latest durable record and the stale tab's in-memory work.

Do not silently last-write-wins a whole draft aggregate. This is a feature-local coordination problem, not a platform-wide lock manager.

---

## 7. Product selection intent and Add transaction

### 7.1 Pending Add intent

Product Detail may hold a transient pending intent:
- catalog row identity/provenance at selection time;
- intended `quantity_per_set`;
- source catalog identity;
- exact destination if already selected.

This pending intent is not yet a Working Draft and is not cloud-persisted.

### 7.2 First Add with no target

When the user presses Add without a valid target:
1. ED opens Add Destination and retains the product intent.
2. User chooses Display or Customer Collection.
3. For Customer, collect and validate the four RD-01 fields.
4. User chooses an existing local draft/Gift Set or creates a new Collection and first Gift Set.
5. The first Product Line and new draft aggregate are written atomically in one local durability boundary.
6. Only after the write succeeds does the experience report Add completion; motion can run independently and must not delay input.

If the user cancels before the local transaction, no draft is created. This preserves Catalog-first/no-draft-on-inspection semantics.

### 7.3 Existing draft target

- Every Add command names both `draft_id` and `set_id`.
- No implicit “last active” destination is allowed.
- Product Detail pending quantity is `quantity_per_set`, not `set_quantity`.
- A line merge applies only to the exact selected source-row identity contract; different source rows must remain distinct.
- Product Line quantity and Gift Set quantity remain separate commands and separate persisted fields.

### 7.4 Product identity continuity

The source catalog's row IDs/fingerprints are snapshot-local evidence, not a promise of a permanent upstream product ID.

- `line_id` is the stable identity of the selected Product Line in the draft/Collection.
- Store selection-time source identity and source snapshot provenance for traceability.
- GOLDCODE/BARCODE values are business/search identifiers, not guaranteed globally unique or immutable primary keys.
- Source row number is diagnostic/order metadata, not a durable identity.
- If a future catalog cannot safely resolve a stored line, mark it unresolved and retain the selected snapshot; never silently rebind it to a merely similar row.
- HMP-01 row-resolution policy remains a separate evidence-driven decision; RD-03 does not invent a new permanent product identity.

---

## 8. Price, stock and calculation data contract

### 8.1 Product price

Current Hamper uses only valid `GIÁ BÁN HIỂN THỊ` from the Feature Cache; it does not fall back to the raw `GIÁ BÁN` field. Preserve:
- applied product price (integer VND);
- regular/reference price if present;
- promotion label and raw display-price source;
- source release/date/commit identity;
- selection-time price baseline;
- current valid applied price when recalculated.

A missing/invalid applied price is not zero and must not be guessed.

### 8.2 Price drift while a draft is open

Current source captures a baseline on first selection, compares it with the latest Feature Cache and calculates using the latest resolved catalog price. The save payload uses the current price/source snapshot.

**Target behavior:**
- Keep both baseline and current projection; do not overwrite the baseline when a new catalog arrives.
- Recompute only affected line/set/collection selectors after a valid Feature Cache commit.
- Show the real price delta in Collection Review and identify which Gift Set/line changed.
- Never silently mutate a user's composition or claim that the price used at selection is still current.

**Open business decision:** whether a changed price requires an explicit per-line or collection-level acknowledgement before commit. RD-03 recommends that Commit Confirmation explicitly surface all changed-price impacts; RD-04 must not invent an acknowledgement policy or silently hide the change. The policy needs owner confirmation before final implementation.

### 8.3 Gift Set calculation

For each Product Line:
`line_per_set_amount = current_valid_applied_price × quantity_per_set`

For each Gift Set:
`per_set_subtotal = Σ line_per_set_amount`

`per_set_net = apply_confirmed_set_adjustment(per_set_subtotal)`

`group_total = per_set_net × set_quantity`

For the Collection:
`actual_set_count = Σ set_quantity`

`collection_total = Σ group_total`

For Customer Collection, compare each Gift Set's `per_set_net` against `budget_per_set`; show `planned_set_count` independently from `actual_set_count`. Budget variance and planned/actual difference are informational unless a separate rule is confirmed. Do not auto-cap composition or force actual count to equal planned count.

No set-level discount/stacking/rounding behavior is authorized by RD-03. The calculation selector must report “not configured” rather than fabricate a discount.

### 8.4 Stock semantics — policy gap

The current source has stock-aware checks, treats unknown stock as unavailable for selection and prevents quantity above the current stock value. The owner-confirmed domain contract says a Collection does not reserve or decrement stock.

With repeated Gift Sets, demand for a product is:
`planned_product_demand = quantity_per_set × set_quantity`
summed across all Gift Sets containing that product row.

This aggregate demand should be calculated for an accurate operational signal. However, whether stock is:
- informational only;
- a warning threshold; or
- a hard Add/Commit validation limit

is an **open business decision**. RD-04 must not carry the old single-line hard limit forward without confirming how it applies to grouped quantities and offline/stale stock. No stock reservation is implied in any option.

---

## 9. ED journey → data contract matrix

| RD-02 surface / action | Data selector / input | Allowed mutation | PCR-01 readiness and failure behavior |
|---|---|---|---|
| **Catalog landing** | Hamper Feature Cache catalog + source identity | Search/filter/query only | Read valid LKG immediately; no source parse/network in route. If no LKG, truthful no-catalog state; Add is unavailable without valid price. |
| **Product Detail open** | Exact catalog row from Feature Cache | Transient pending Add intent only | Open/reveal independently of data clock. Missing optional image/stock does not invalidate a valid price; unresolved identity/price blocks Add. |
| **Quantity in Product Detail** | Pending intent + valid product row | Change pending `quantity_per_set` | Does not create a draft. Invalid/out-of-range quantity is handled by domain selector, not animation. |
| **Add Destination** | Pending intent + local Draft Library index + customer fields | Choose/create local draft and set target | Draft index read from IndexedDB. Customer fields validated before first aggregate write. Cancel creates no draft. |
| **Draft Library** | Draft records indexed by owner user | Resume/rename/delete one draft | Local only; one bad record must not hide other valid drafts. Corrupt record remains recoverable and is not overwritten. |
| **Collection Workspace** | One selected Working Draft by `draft_id` | Local draft commands | Load exact durable draft revision; switch does not clear another draft. |
| **Gift Set Editor** | Selected Gift Set + Product Lines + current catalog projection | Add/remove/change `quantity_per_set`, change `set_quantity`, rename set | Recalculate affected line/set/group/collection selectors only. Preserve unresolved lines and surface them; do not auto-rebind. |
| **Collection Review** | Full draft aggregate + current price projection + planning fields | Review; explicit return-to-edit | Totals derive from valid data only. Show planned and actual counts separately, price drift and unresolved lines. No commit if required aggregate fields/price snapshots are invalid. |
| **Commit Confirmation** | Frozen commit payload + local revision + base server revision | Create durable commit intent | User action triggers RPC; background cache refresh does not. Unknown outcome retries same request ID. |
| **Picked Gift Baskets** | App-scoped committed index | Filter/search/open only | Use cache first, including offline. Reconciliation changes cache only after authoritative source read. |
| **Collection Detail** | App-scoped committed detail + matching index revision | Read; explicit Edit/Archive commands | Detail revision must agree with committed index. Missing/stale detail triggers bounded reconciliation; do not show mismatched graph. |
| **Edit committed Collection** | Committed snapshot + base revision | Create a local Working Draft copy | Never edit shared rows in place. Preserve `base_committed_revision`; conflict does not erase local copy. |
| **Delete local Draft** | One `draft_id` | Local delete only | No RPC/event/cache invalidation. |
| **Archive committed Collection** | Collection ID + expected revision + request ID | Atomic server lifecycle mutation | Only successful archive commit emits event; receivers reconcile active index and archive status according to read contract. |

### 9.1 Presentation state is not domain data

Catalog query, filter selection, scroll position, open sheet, animation progress and focus are presentation/session state. They may be kept in route memory or a separate per-draft workspace-context record where return continuity requires it. Do not put transient UI state into the committed Collection payload.

---

## 10. Commit protocol — local intent to authoritative shared state

### 10.1 Preconditions

Before commit:
- Working Draft is durably saved at a known local revision.
- Collection type/name and required Customer fields are valid.
- At least one Gift Set exists and each persisted quantity is a positive integer.
- Each Product Line has stable line identity and sufficient selection/source provenance.
- Required applied prices are valid and integer VND; pricing policy is configured or explicitly absent.
- Any price drift is surfaced according to the owner-approved policy.
- Base committed revision is present for an edit-copy; new Collection uses expected revision zero.
- No other unresolved commit request for the same draft is in progress.

### 10.2 Durable commit intent

Before network call, persist:
- stable request UUID;
- `draft_id` and local revision being committed;
- target collection ID or create intent;
- expected server revision;
- canonical payload fingerprint;
- immutable payload snapshot for retry;
- commit attempt/outcome state.

The payload must not mutate underneath an in-flight request. A later user edit creates a newer local draft revision; it does not rewrite the in-flight payload.

### 10.3 RPC contract (RD-04 implementation requirement)

One authenticated RPC must atomically:
- validate actor/session and operational-data access;
- validate collection type and customer fields;
- validate Gift Set and Product Line structure/quantities;
- enforce expected revision for create/update;
- persist Collection metadata, customer planning, Gift Sets, Product Lines and price provenance;
- increment one Collection revision;
- write the idempotency ledger result;
- return a minimal commit receipt (Collection ID, revision, status, updated time, request ID/fingerprint).

No direct client INSERT/UPDATE/DELETE to protected business tables. Reuse the existing public wrapper/private SECURITY DEFINER boundary, fixed search path, RLS and actor checks where still appropriate.

### 10.4 Result handling

- **Confirmed success:** store receipt locally; reconcile/commit the returned authoritative Collection projection into the local Replicated Cache; mark the draft as committed receipt and then clean it up safely. Do not delete the only recoverable draft before the server outcome and local receipt are durable.
- **Network timeout / unknown outcome:** keep the exact payload and request ID; retry the same idempotency key or reconcile by request ID. Never create a second Collection because the first response was lost.
- **Definitive validation failure:** keep the draft unchanged; show the exact field/line/Gift Set requiring correction.
- **Revision conflict:** keep the local draft and its base revision; fetch current committed Collection and present a conflict/rebase decision. No automatic three-way merge or last-write-wins.
- **Permission/session failure:** keep the local draft; require a valid session before retry. Do not expose internal RLS details.
- **Cache write failure after server success:** server commit remains authoritative. Retain commit receipt and pending reconciliation state; retry cache reconciliation without resubmitting a new mutation.

---

## 11. Replicated Cache and commit-only realtime

### 11.1 Ownership

Replicated Cache is App-scoped, device-local and contains:
- committed Collection index (active status, revision, summary metadata);
- committed Collection detail (nested Gift Sets/Product Lines and saved price snapshot);
- Replay cursor / reconciliation watermark;
- local cache schema version and timestamp.

It never contains Working Drafts. A remote commit must never overwrite a local draft, even when both refer to the same committed Collection.

### 11.2 Event semantics

The private event contains enough information to identify the affected Collection and revision, but its payload is an **invalidation/change hint**. The receiver must not trust a Broadcast snapshot as the final current state because:
- a newer commit may already exist;
- a later archive may have superseded the event;
- Replay can deliver old events;
- event delivery may be duplicated or incomplete;
- a payload may be omitted due to size limits.

Realtime is emitted only after successful committed create/update/archive. No event for catalog changes, draft edits, local autosave, draft switching or Product Detail inspection.

### 11.3 Receiver reconciliation

**Architecture proposal:**
1. Receive `collection_id`, revision and event cursor.
2. Ignore a revision already covered by a newer committed cache record.
3. Mark the affected ID as requiring reconciliation; do not render event payload as authoritative.
4. Coalesce concurrent event IDs while one reconciliation is in flight.
5. Read current committed state from the authoritative Supabase read boundary. Prefer one bounded read for the affected IDs; use the existing full active snapshot RPC for bootstrap/recovery until a targeted read contract is implemented.
6. Validate the returned aggregate and compare server revision/status with local index/detail.
7. Commit index/detail/removal and cursor atomically in IndexedDB.
8. If source says archived/missing, remove from active Picked index and retain/mark history only if the authorized archive-read contract supports it.
9. If read fails, retain LKG, keep a reconciliation-needed marker and retry on reconnect/foreground/Replay recovery. Do not repeatedly poll.
10. Never mutate a Working Draft as a side effect of cache reconciliation.

One app/session-scoped Hamper subscriber owns the private topic while the authenticated App runtime is active. Route mount/unmount only affects presentation; it must not determine whether the local committed projection can receive a commit event. When the app is backgrounded or disconnected, Replay and foreground reconciliation recover missed events.

### 11.4 Bootstrap, Replay and gap recovery

- No valid cache: perform one authenticated full committed snapshot bootstrap, atomically commit the complete active index/detail and cursor.
- Valid cache: hydrate immediately; subscribe from its stored cursor.
- Duplicate/stale Replay event: no downgrade; revision guard rejects it.
- Replay boundary/overflow, malformed event, missing detail or invalid cursor: one bounded authoritative snapshot reconciliation.
- Replay horizon expired: bootstrap/reconcile once, then resume from new cursor.
- Never fetch full snapshots on every screen render or every detail open when a valid cache entry exists.
- Current `get_tet_hamper_sync_snapshot()` returns active records only. If archive history is a product requirement, RD-04 must add an authorized read path that distinguishes archived from nonexistent/not-visible records.

---

## 12. Conflict and lifecycle model

### 12.1 Three independent revision domains

Do not conflate:
1. **Catalog source identity:** source commit/release/date/schema/processor versions.
2. **Working Draft local revision:** per-draft monotonically increasing local writes.
3. **Committed Collection revision:** server-controlled revision protected by expected-revision guard.

A catalog refresh cannot increment a Collection revision. A local draft edit cannot emit a Realtime event. A remote Collection revision cannot overwrite a local draft revision.

### 12.2 Draft from an existing committed Collection

- Collection Detail is read-only by default.
- Explicit Edit creates a local Working Draft copy with source Collection ID and `base_committed_revision`.
- Local edits do not mutate Replicated Cache.
- Commit uses the base revision.
- If the source Collection is updated/archived elsewhere, preserve the draft and report a conflict.
- The owner must choose whether to rebase selected fields, replace with remote state, or save as a new Collection if that business path is later allowed. RD-03 does not auto-merge.

### 12.3 Account/session lifecycle

- App/session processors start only for an authenticated employee session as current `src/App.tsx` establishes.
- Draft reads are scoped by authenticated owner; app cache for committed Collections remains App-scoped according to current one-store-per-App access model.
- On account switch, flush or retain the previous employee's in-memory dirty command before changing the active owner context. If durability fails, block the switch rather than expose or lose data.
- Do not delete the previous employee's drafts on logout.
- On session expiry, local drafts remain readable to their owner after re-authentication; remote commit/reconciliation requires an authorized session.

### 12.4 Offline behavior

- Catalog and committed cache can be read offline when a valid local copy exists.
- Draft creation/edit/resume/delete are local operations and can remain available offline once valid catalog data is present for product selection.
- Product Add requiring price/stock evidence is blocked or limited according to the explicit price/stock policy when no valid catalog row exists; do not fabricate current values.
- Commit and archive require an authenticated online connection.
- Offline drafts remain local; no cross-device promise.
- Reconnect resumes commit-intent recovery and committed-cache reconciliation independently. Neither operation may overwrite draft content.

---

## 13. Open decisions and feasibility gates

These are explicit unresolved items, not permission to invent behavior.

| ID | Open item | Existing evidence | Required resolution before implementation |
|---|---|---|---|
| RD03-OD-01 | Price drift acknowledgement | Baseline/current price comparison exists; save currently uses current projected price. | Owner confirms whether changed prices require explicit acknowledgement at line or Collection level. |
| RD03-OD-02 | Stock rule with repeated sets | Current source blocks unknown/zero stock and quantity above stock; new domain multiplies per-set quantity by repeated set count; no stock reservation. | Confirm informational/warning/blocking behavior against aggregate demand. |
| RD03-OD-03 | Product-row continuity | Snapshot-local IDs/fingerprints exist; GOLDCODE repeats and BARCODE changes are valid observed data. | Define safe resolver behavior for retained Product Lines; no permanent ID assumption or silent rebind. |
| RD03-OD-04 | Multi-tab draft edit | IndexedDB is shared across tabs; current single record has no per-draft concurrency policy. | Choose a feature-local lease or local-revision CAS and test stale-tab recovery. |
| RD03-OD-05 | Archive history | Current snapshot returns active records only and RLS active policies hide archived records. | Decide whether Picked exposes archive history; if yes, define an authorized source read. |
| RD03-OD-06 | Replay retention | Client uses a 3-day recovery threshold; provider retention not independently verified. | Verify provider retention/configuration or define a conservative recovery watermark. |
| RD03-OD-07 | Set-level pricing | Business contract leaves adjustment types, stacking and rounding open. | Confirm pricing policy before any adjustment UI or calculation is implemented. |

### Confirmed invariants — not open

- No POS bundle barcode or checkout expansion.
- No stock reservation/decrement.
- No cross-device Working Draft sync.
- Planned set count and actual set count remain separate.
- `quantity_per_set`, `set_quantity` and `planned_set_count` remain separate.
- No product catalog read through Supabase.
- No realtime event for local draft operations.
- No generic scheduler, Worker pool, orchestration, app-wide lock manager or app-wide validation/quarantine framework. VS-02 adds a feature-local Hamper Draft quarantine/recovery path only; it is not promoted into a generic platform service.
- Duplicate GOLDCODE rows and changed BARCODE values are not automatically invalid.
- No TTL or delete-on-logout without owner decision.

---

## 14. RD-04 / RD-05 handoff and acceptance

### RD-04 — Persistence & Integration must specify

- Physical IndexedDB schema/index migration from one employee-keyed Working State to multiple `draft_id` aggregates, including preservation/migration of the existing record.
- Collection/Gift Set/Product Line server schema and nested aggregate validation.
- Atomic commit/update/archive RPC and expected-revision/idempotency behavior.
- App-scoped Replicated Cache nested index/detail representation and schema migration.
- Event contract as invalidation hint, authoritative reconciliation read, archive/missing semantics and Replay cursor behavior.
- RLS/read policy and backward-compatible rollout/rollback.
- No Production migration or rollout without separate approval.

### RD-05 — Feature implementation must prove

- Catalog-first read-only browsing; no draft creation on open/detail/quantity intent.
- First Add atomically creates or targets the intended local draft and Gift Set.
- Multiple independent drafts survive switching, route changes, reload and account switching.
- Gift Set and Product Line quantities remain independent; planned and actual set counts remain independent.
- Catalog refresh preserves drafts and only updates affected selectors.
- Price drift and unresolved row identity are surfaced without silent mutation/rebinding.
- Commit is atomic, idempotent and revision-guarded; unknown network outcome is recoverable with same request ID.
- Realtime is emitted only after commit; receiving device reconciles current authoritative state and updates cache without overwriting drafts.
- Offline/foreground/Replay recovery preserves LKG and local work.
- No surface overlap or no-occlusion regression from RD-02.

### Automated test matrix

| Group | Required cases |
|---|---|
| Catalog LKG | valid cache, first install, stale source, failed parse, failed write, same-release out-of-order commits across two tabs |
| Draft aggregate | zero/one/many drafts, per-user isolation, per-draft revision, atomic write/read-back, corrupt draft preservation |
| Draft lifecycle | create on first Add only, switch/resume/rename/delete, route reload, offline, account switch, no TTL |
| Nested model | multiple Gift Sets, multiple lines, repeated identical sets, distinct source rows, all three quantity dimensions |
| Pricing | valid/invalid applied price, promotion/reference price, source refresh, drift, missing provenance, set adjustment absent/configured |
| Stock | unknown/zero/stale stock, aggregate demand across repeated sets, policy-specific warning/block |
| Commit | create/update/archive, transaction rollback, retry same request ID, response loss, expected-revision conflict, session failure |
| Replication | commit-only event, duplicate/stale Replay, newer commit before old event, archive before event delivery, oversized event, source read failure, cache write failure |
| Isolation | remote event never overwrites local draft; app subscriber updates cache while Hamper route is unmounted |
| Recovery | restart during local write, restart during unknown commit, reconnect after missed events, expired Replay horizon |

### RD-03 exit criteria

- [x] Canonical PCR-01 v1.2 read and applied without redefining it.
- [x] Current source/cache ownership mapped.
- [x] Current single-draft mismatch proven from source.
- [x] Multi-draft logical record and lifecycle specified.
- [x] Every RD-02 surface mapped to data selectors, mutation ownership and failure behavior.
- [x] Catalog LKG and source identity protocol specified.
- [x] Commit intent, idempotency, revision and recovery contract specified.
- [x] Commit-only Realtime and authoritative reconciliation contract specified.
- [x] ED/PCR-01 clocks and silent background processing boundary preserved.
- [x] Open business/technical decisions surfaced explicitly.
- [x] RD-04 confirms physical schema/RPC/RLS and migration feasibility (closed and merged in PR #364).
- [x] RD-05 VS-01 and VS-02 implement and pass automated/browser acceptance (VS-02 CI #3955 / run `49730590617`; 6 responsive/runtime + 48 Data Platform tests, including Draft Library, quarantine, recovery and CAS coverage). Remaining RD-05 vertical slices VS-03..VS-06 are not implied complete.
- [ ] Two-device authenticated DEV and physical-device acceptance completed.

RD-03 is the data architecture baseline. RD-04 implemented the persistence/integration foundation; RD-05 VS-01 validates Catalog-to-local-Working-Draft creation and VS-02 validates the owner-scoped Draft Library lifecycle and local recovery boundary. VS-03..VS-06 and two-device/physical-device acceptance remain open; this handoff does not claim full RD-05 or end-to-end completion.
