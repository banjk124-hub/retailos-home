# Tết — Hamper tự chọn

**Status:** P3 Seasonal Shared Derived Cache integration in progress. Existing Hamper saved-list DEV workflow remains separate. Production has not been changed.

## 1. Scope

The Tết workspace contains three destinations:

1. **Danh mục sản phẩm Tết** — spotlight only. No product data model or workflow is introduced in this phase.
2. **Hamper Kit** — spotlight only. No kit/template data model is introduced in this phase.
3. **Hamper tự chọn** — complete product-selection, pricing, saving and shared-list workflow.

The shared audience is the employee population authenticated against this RetailOS Supabase project. The project is the deployment boundary; this implementation does not introduce cross-store or cross-organization sharing.

## 2. Source data and field contract

The authenticated App runtime starts the Seasonal `ton-gia` processor. It reads only the committed Data Platform Shared Local Cache, normalizes every source row into the local Seasonal Shared Derived Cache, and reconciles by source commit identity plus processor version. Hamper consumes those normalized rows to build its independent Feature Cache and owns price interpretation, search projection, price baselines, quantity validation and Working State. It does not parse the source workbook directly or change the Data Platform schema. See [Seasonal Shared Derived Cache](./SEASONAL_SHARED_DERIVED_CACHE.md).

| TỒN GIÁ column | Feature use |
|---|---|
| NGUỒN | Product source shown in review |
| GOLDCODE | Business code and search; not a unique source-row key |
| TÊN SẢN PHẨM | Product name and search |
| BARCODE | Exact barcode search and scanner lookup |
| TỒN | Current stock validation |
| ẢNH BARCODE | Product image |
| GIÁ BÁN HIỂN THỊ | Sole price source for calculation and display |

GIÁ BÁN is not a fallback for GIÁ BÁN HIỂN THỊ. Stock is parsed as an integer from the source string; barcode and GOLDCODE remain strings so leading zeros are preserved. Every TỒN GIÁ row remains a separate catalog row. If a GOLDCODE has one row in the current snapshot, Hamper resolves it by GOLDCODE; if it has multiple rows, Hamper resolves by GOLDCODE + BARCODE. This pair is a conditional snapshot-matching rule, not a permanent key; a barcode change in a multi-row group is treated as unresolved rather than guessed.

## 3. Price rules

- A single valid price line is the applied price. No regular/original price or discount is inferred.
- When the source provides exactly one promotional line and one THƯỜNG line, the promotional amount is applied and the ordinary amount is shown as the crossed-out reference price.
- The source promotion label is preserved exactly (SPOT, THE1, CLEAR, etc.).
- Ambiguous, malformed or unsupported multi-price values are marked for review; the Feature does not fall back to column 6 or guess.
- Money is stored and calculated as integer VND. Discount percentage is presentation-only.

Verified sample cases:
- CLEAR: 19.000đ → applied 19,000đ; no inferred regular price.
- SPOT: 104.000đ / THƯỜNG: 108.000đ → applied 104,000đ; saving 4,000đ (3.7%).
- THE1: 103.500đ / THƯỜNG: 136.500đ → applied 103,500đ; saving 33,000đ (24.2%).

## 4. Workflow

1. Employee opens Tết → Hamper tự chọn.
2. Search by camera barcode scan, manual barcode, product name or GOLDCODE.
3. Review source, image, name, GOLDCODE, barcode, stock and displayed price.
4. Add product and choose quantity. Stock zero is view-only; quantity must not exceed the latest stock value available in the device's committed snapshot.
5. Add, remove or adjust multiple products. The current hamper total is recalculated locally.
6. Name the hamper and explicitly save it to the shared list.
7. Other employees can open and edit the shared hamper. Every save is one atomic mutation.

A saved hamper is a shared selection/consultation list, not a stock issue or reservation. It does not decrement or reserve inventory. A newer snapshot can make a previously saved quantity exceed current stock; the Feature warns and blocks a new save until the quantity is corrected.

## 5. Dynamic price and snapshot changes

**Accepted rule: always use the latest available committed ton-gia price and warn when it differs from the last saved price.**

- The last saved applied price, regular price, promotion label, raw source text and snapshot identity are retained as comparison evidence.
- The app-scoped consumer reconciles the latest committed `ton-gia` independently of the Hamper route. The active workspace rereads the committed Feature Cache after its local cache-updated signal; unchanged source identity and processor version skip recomputation and redundant writes.
- A price change warning identifies the product and old/new applied amounts. Current promotional/regular price details are rendered from the new snapshot.
- The quantity and the employee's unsaved Working State are never replaced by an incoming snapshot.
- If a product disappears or its latest price cannot be parsed, the line is marked unavailable/unresolved and is excluded from a trusted total; saving is blocked until the employee removes or resolves it.
- The Feature reads the cache after the event; it does not put product rows in the event payload.

## 6. Shared persistence and concurrency

Supabase is the canonical persistence for shared hamper records and their saved product-price snapshots. The browser is not trusted for authorization or revision correctness.

- public.tet_hampers stores hamper identity, status, revision and audit timestamps.
- public.tet_hamper_items stores each selected source row as an independent item with its own UUID, GOLDCODE, BARCODE, quantity, saved applied/regular prices, promotion label, raw price source and snapshot identity. Multiple rows may share a GOLDCODE; GOLDCODE is not unique within one Hamper.
- public.save_tet_hamper is the only browser mutation entry point. It checks the active RetailOS employee session, validates payload shape, commits parent and child rows in one transaction, and records an idempotency request ID.
- The public RPC is SECURITY INVOKER. Its implementation is in the non-exposed private schema and is SECURITY DEFINER with an explicit active-session check and fixed search_path.
- RLS limits reads to authenticated operational employee sessions. Browser roles have SELECT only; direct table mutations are not granted.
- Every explicit save increments one integer revision. A save based on an older revision is rejected; it never silently overwrites another employee's changes.
- On conflict, the employee can discard the local draft and reload the latest version, then reapply changes manually; or explicitly rebase and save their draft as the next revision, replacing the other employee's latest contents. There is no automatic merge.
- This is project/deployment-scoped sharing, not a cross-project organization-wide directory. The current employee_accounts schema has no site_id/store_id field, so the current DEV boundary is every active employee session in this Supabase project. If one Supabase project is shared by multiple stores, a site-level ownership field and RLS scope must be added before Production rollout.

## 7. Realtime and notification policy

- One private Realtime Broadcast topic: tet-hampers.
- The database emits one small hamper.changed message from the parent-row trigger. The message is delivered after transaction commit and contains only hamper ID, revision, action and timestamp, plus the Realtime-generated message ID.
- Supabase creates the daily realtime.messages partition window when the first WebSocket client successfully joins a channel. Until a client has connected, database sends can be dropped because no listener exists; this is a cold-start lifecycle, not a reason to create partitions manually. The Feature surfaces a degraded-connection notice and reconciles the list when it reconnects. See the [Supabase troubleshooting guidance](https://supabase.com/kb/troubleshooting/realtime-warn-sending-broadcast-message).
- No broadcast for reads, opening a hamper, typing, quantity changes in an unsaved draft or product snapshot refresh.
- A receiving client reloads the shared list and the affected saved hamper. If the current draft is dirty, it is preserved and marked as having a remote update; no remote payload overwrites it.
- Reconnect/subscription recovery performs one list reconciliation. There is no polling, Presence, push notification or second snapshot-sync mechanism in this phase.

## 8. Experience and platform behavior

- Desktop: product search/review on the left; working hamper on the right.
- Mobile: search and product review remain primary; a fixed total/cart bar opens the hamper sheet.
- Camera lookup reuses the existing RetailOS BarcodeScanner and useScannerEngine runtime. Manual barcode entry remains available on every platform.
- The product lookup key is normalized once per committed snapshot and filtering uses React deferred input state to keep typing responsive. No second Worker runtime is introduced for this Feature. If profiling on the real dataset shows snapshot parsing creates a long task, move this Feature-owned parse/index step into the established background-processing contract rather than reusing the scanner Worker.
- The Feature registers a Journey exit guard while a draft is dirty. The internal return action also requires explicit discard confirmation.
- Snapshot refresh and price recomputation are silent background work under PCR-01. Only concrete business consequences (price changed, stock insufficient, product unavailable) are surfaced.

## 9. Release gates and non-goals

- No stock reservation, inventory decrement, sales order, checkout or warehouse transaction.
- No data model for the Tết catalog spotlight or Hamper Kit spotlight.
- No Presence, push notifications, polling, per-hamper Realtime channels or whole-product-dataset broadcast.
- No Production database migration, Production deployment or cross-store sharing in this workstream.
- The Cloudflare Pages DEV preview allowlist includes this feature branch. Preview builds use the DEV Auth Worker and DEV Supabase project; the production branch and Production Cloudflare account are unchanged.
- DEV migration, CI, browser interaction, RLS and Realtime acceptance must be verified independently before this feature is considered complete.


## 10. Runtime sequence

### Product snapshot refresh

```mermaid
sequenceDiagram
  participant DP as Data Platform
  participant Cache as Shared Local Cache
  participant Feature as Hamper Feature
  participant Draft as Local Working State
  DP->>Cache: Verify and commit ton-gia snapshot
  DP-->>Consumer: retailos:shared-datasets-updated
  Consumer->>Cache: Read ton-gia only
  Cache-->>Consumer: Current product rows + source commit identity
  Consumer->>Feature: Reconcile source identity + processor version
  Feature->>Feature: Reparse price and stock
  Feature->>Draft: Recalculate display values; retain quantities and edits
  Feature-->>Draft: Surface price/stock warnings when needed
```

### Shared hamper save and notification

```mermaid
sequenceDiagram
  participant A as Employee A
  participant UIA as Hamper Feature A
  participant DB as Supabase Database
  participant RT as Private Broadcast
  participant UIB as Hamper Feature B
  participant B as Employee B
  A->>UIA: Explicitly save hamper
  UIA->>DB: save_tet_hamper(id, expectedRevision, requestId, items)
  DB->>DB: Validate employee session, idempotency and revision
  DB->>DB: Replace child rows and increment parent revision
  DB->>RT: Commit one hamper.changed signal
  RT-->>UIB: hamperId + revision + action + updatedAt
  UIB->>DB: Refresh list and affected hamper only
  DB-->>UIB: Latest saved revision and items
  UIB-->>B: Update view or preserve dirty draft and show conflict
```

The diagrams describe two separate paths: snapshot refresh changes the local product view; shared hamper save changes the canonical hamper record. Neither path transfers the full product dataset through Realtime.


## 11. Acceptance status

- [x] Tết destinations and Hamper self-select workflow implemented.
- [x] Pricing parser and stock validation covered by regression tests.
- [x] Supabase DEV migrations applied; local migration versions aligned with remote DEV history.
- [x] Authenticated rollback transaction verified: RLS read, direct-write denial, create, idempotency, revision increment/conflict and atomic item replacement.
- [x] GitHub Actions run 3194 completed successfully, including preflight, Auth/Data Worker tests, Playwright responsive/runtime evidence and IndexedDB/recovery tests.
- [x] Cloudflare Pages DEV preview deployed for `feat/tet-hamper-self-select`.
- [ ] First authenticated WebSocket channel join and live private Broadcast delivery. Supabase initializes the daily message partitions on that first successful connection.
- [ ] Employee browser acceptance using a real DEV login, including two-device conflict and price-change scenarios.
- [ ] Confirm whether the DEV/Production Supabase project is single-store or multi-store. If multi-store, add site-level ownership and RLS before Production.
- [ ] Merge and Production rollout are intentionally not performed in this workstream.
