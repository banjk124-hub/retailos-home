# Hamper — Rebuild Architecture & Delivery Plan

**Status:** Active rebuild plan; implementation must converge on this target.  
**Working branch:** `fix/ham-01-feature-cache-ham-02-working-state`  
**Current head at plan creation:** `8331a58f26f539bcd7652d21ba4fa491df0d3bb9`  
**PR:** #339 (Draft; not merged).  
**Production:** untouched.

## 1. Executive decision

Replace the current Hamper composition and data-access flow rather than patching the existing monolithic component. Retain only verified business rules and reusable platform capabilities. The new architecture must have separate ownership for product catalog, local drafts, shared saved lists, synchronization, business pricing and presentation.

## 2. Verified current implementation

### Frontend

- `HamperBuilder.tsx` is 1,022 lines and owns catalog loading, shared-list/detail Supabase queries, local Working State, auth switching, Realtime, scanner lifecycle, pricing, save/conflict handling and all presentation.
- Shared list reads are triggered on page activation, each Broadcast, channel subscription and browser `online`.
- Selected details are queried again on page activation, subscription, reconnect/online and explicit restore.
- No durable shared saved-list cache exists. HAM-01 caches only the parsed `ton-gia` catalog; HAM-02 caches only one per-user draft.
- The current screen co-locates search, shared library and selected basket. Mobile's basket sheet does not remove the multi-workspace problem.
- A newly added draft item has no initial price baseline; only a saved item has a comparison baseline.
- Product presentation is a flat metadata stack; English kickers and implementation vocabulary leak into the employee UI.
- The local store is independent of Data Platform Shared Local Cache, which is correct and must remain.

### Supabase DEV

- Project: `vaqljqzriyhcdudpfupk`, ACTIVE_HEALTHY; database Postgres 17.
- Applied migrations: `tet_hamper_shared_workflow`, `tet_hamper_mutation_function_boundary`, `tet_hamper_remove_redundant_item_index`, `tet_hamper_revision_guard`.
- Tables: `public.tet_hampers`, `public.tet_hamper_items`, `private.tet_hamper_mutations`.
- DEV currently contains one saved Hamper and three item rows. Preserve them.
- Public tables have RLS. Current SELECT policies permit active operational employees across the Supabase project.
- The private mutation ledger has RLS disabled. Inspection found no direct table privileges for `anon` or `authenticated`, but it should be hardened with a reviewed forward migration.
- Current trigger emits `hamper.changed` from the parent row after insert/update.
- Save RPC uses a SECURITY INVOKER public boundary and a private SECURITY DEFINER implementation owned by postgres with an empty search path. Preserve the restricted execute boundary and review it in security tests.
- `employee_accounts` has no `site_id` or `store_id`. The audience scope is not finalized.

### Cloudflare DEV

- Deployed `retailos-data-dev` is the snapshot distribution/control path backed by R2 and a SnapshotHub Durable Object, with an auth service binding.
- No Hamper-specific Cloudflare resource is required. Do not put saved Hamper records into R2, D1, KV or the snapshot Worker.
- Cloudflare Pages remains the app hosting/deployment path. Supabase owns shared saved Hamper persistence and its notification channel.

## 3. Target architecture

### A. Feature modules

| Module | Responsibility | Must not own |
|---|---|---|
| `hamperPricing.ts` | Parse `ton-gia`, current price/stock, product search, totals and line impact | Supabase, IndexedDB transaction lifecycle, UI |
| `hamperCatalogStore.ts` | Last-known-good parsed catalog in feature IndexedDB | Raw Data Platform snapshot transfer |
| `hamperDraftStore.ts` | Per-authenticated-user/device Working State and local baseline | Shared writes or Broadcast |
| `hamperSharedCache.ts` | Durable saved-list summaries, per-Hamper details, sync cursor and cache metadata | Business draft |
| `hamperRepository.ts` | Typed Supabase reads and explicit save/archive mutations | UI state or local draft |
| `hamperSync.ts` | One scoped private Realtime channel, Replay cursor, event dedupe and affected-record invalidation | Full-list polling or draft persistence |
| `useHamperWorkspace.ts` | Compose domain services and expose view state/actions | Direct ad-hoc Supabase query chains |
| Presentation components | Library, builder, product result/detail, selected products, sheets and dialogs | Data ownership or business calculations |

Do not create an abstraction with one consumer unless it removes a demonstrated lifecycle or testability problem. The module split is responsibility-driven, not file-count-driven.

### B. Local persistence

Use one Hamper feature IndexedDB database with distinct object stores:
- `catalog`: parsed `ton-gia` catalog and release metadata.
- `working-state`: one current unsaved draft per authenticated user/device.
- `shared-index`: saved Hamper summaries partitioned by authorized sharing scope.
- `shared-details`: saved Hamper detail snapshots partitioned by scope and Hamper ID.
- `sync-state`: last applied Replay cursor, cache schema and reconciliation metadata per scope.

The Data Platform Shared Local Cache remains the source of the raw verified snapshot. Hamper's Feature Cache remains derived data. Shared-list cache is a separate local copy of finalized shared records. Clearing one lifecycle must not clear the others.

All cache writes must be transactional, version-aware, validated and read-back verified. Preserve last-known-good data on failed refresh. Cache keys must include the server-authoritative sharing scope; do not use user ID alone for shared data or hardcode SITE=1508.

### C. Shared persistence and synchronization

- Supabase is canonical only for explicitly saved Hamper lists/items and the minimum idempotency/revision metadata required to protect those writes.
- No draft/cart/search/quantity-edit writes to Supabase.
- Explicit save calls one authoritative RPC with expected revision and idempotency request ID.
- The RPC validates and commits parent + items atomically, advances revision, and emits one private Broadcast in the same transaction.
- The saving device updates its own local shared cache from the RPC response and submitted payload. No read-after-write fetch.
- Other devices receive a small event containing `hamperId`, `revision`, `status/action`, `name` and `updatedAt`; no catalog rows, image payloads or draft content.
- Use private-channel Broadcast Replay with a locally persisted epoch-millisecond cursor. The pinned `@supabase/supabase-js 2.120.0` exceeds the documented JavaScript minimum 2.74.0. Database Broadcast messages are retained for three days and Replay returns at most 100 messages (default 25). Count callbacks with `meta.replayed`; if 100 arrive, the cursor is older than three days, or replay cannot be confirmed, reconcile the authorized list once.
- If an event revision is older/equal to the cached revision, ignore it.
- If an event advances a saved Hamper, update its summary and mark its detail stale. Fetch only that detail when needed. If it is currently open and clean, refresh the visible detail; if dirty, retain the draft and surface a conflict.
- Realtime is not a substitute for durable cache. Cache-first is the read path; Broadcast/Replay is the invalidation and change-delivery path.
- No periodic polling.

### D. Business correctness

- Current selling price is always parsed from `ton-gia` column 11.
- Store money as integer VND.
- Preserve promotion labels; unknown formats remain unresolved and block save.
- Compare every selected product against a local baseline captured when first added or loaded from a saved Hamper.
- When a new snapshot commits, recompute price and stock without mutating the draft.
- Warn only for actual price changes, missing/invalid current price, stock shortfall/unknown stock or save conflict.
- Stock zero is viewable but cannot be added with positive quantity.
- No stock reservation or deduction.
- A saved Hamper is a gift-set selection list, not an inventory transaction.

### E. Experience architecture

The saved Hamper library is a separate destination from the builder. The builder has one primary focus: product discovery and assembling the current set.

- Mobile: one task surface at a time; product detail and selected products as contextual bottom sheets; persistent compact total/action; scanner uses existing scanner runtime.
- Desktop: product discovery plus a selected-products side panel; product detail side panel; saved library is a separate destination.
- Tablet: independently evaluated.
- Product name and current selling price dominate; image and stock support decision-making; GOLDCODE/barcode/source remain secondary.
- Use Be Vietnam Pro semantic typography roles and DS-02 semantic color roles. No parallel design tokens or one-off brand palette.
- Employee-facing copy is natural Vietnamese retail language. Internal names such as cache, revision, replay, snapshot, working state and sync are diagnostics only.
- Motion is localized, subtle, interruptible and PCR-01 compliant.

## 4. Migration and technical-debt retirement

1. Keep applied migration history immutable. Add forward migrations only after the sharing scope and security model are approved.
2. Preserve DEV saved records; do not drop or truncate current tables.
3. Harden `private.tet_hamper_mutations` with RLS as defense in depth and verify the SECURITY DEFINER implementation remains the only intended access path. Review table/schema/function grants before applying.
4. Replace project-wide RLS with the owner-approved scope. Do not guess store/site IDs.
5. Update Broadcast payload to include enough summary metadata to update the local index without re-reading the full list.
6. Remove repeated `loadSharedHampers` calls from mount, Broadcast, SUBSCRIBED and `online` handlers.
7. Remove ad-hoc remote revision fetch from draft restore; compare against the local shared cache and use Replay/invalidation.
8. Remove read-after-write list/detail fetches after save.
9. Split the 1,022-line component by responsibility and replace the all-in-one screen composition.
10. Remove obsolete CSS and old component paths after import inventory and route/runtime parity are proven. No permanent compatibility wrapper or duplicate implementation remains.
11. Consolidate the HAM-01/02 implementation notes into the canonical technical contract and this ED record; delete the superseded temporary HAM-01/02 note after its relevant evidence is preserved.
12. Keep Cloudflare Data Worker, R2, SnapshotHub and Auth service unchanged unless an inspected requirement proves otherwise.

## 5. Delivery sequence and gates

| Phase | Deliverable | Exit gate |
|---|---|---|
| H0 — Baseline and ED | Source map, journey, proposed layout, state matrix, feature record | Business, data, platform and scope unknowns recorded |
| H1 — Domain separation | Pricing/baseline tests; catalog and draft stores isolated | No pricing regressions; draft survives snapshot refresh |
| H2 — Shared local cache | Durable index/details/sync cursor with schema validation | Cache-first reload/offline tests pass |
| H3 — Supabase boundary | Reviewed RLS, RPC, trigger, Broadcast Replay and migration | Security, idempotency, revision and scope tests pass |
| H4 — Experience replacement | Separate saved library, builder, product detail, selected-products sheet/panel | ED journey and responsive behavior verified |
| H5 — Integration | Feature hook/repository/sync controller, remove monolith and old CSS paths | No duplicate query paths or parallel implementations |
| H6 — Acceptance | Exact-head CI, browser, two-user/two-device, offline/reconnect | All relevant ED and PCR-01 gates pass |

## 6. Required test matrix

- First use with no shared cache: one authorized index read, durable cache commit.
- Repeat open with cache: zero full-list reads.
- Cached offline open: saved library and local draft remain available.
- Realtime event with older/equal revision: ignored.
- Realtime event with newer revision: only affected summary/detail invalidated.
- Reconnect within Replay retention: replay missed events without full-list query.
- Replay older than 72 hours or possibly truncated at 100 events: one reconciliation, then cache-first.
- Save success: one RPC, local cache updated, no read-after-write query.
- Save conflict: local draft preserved; explicit resolution only.
- Two users: local drafts isolated; shared cache follows approved scope.
- Snapshot price/stock change: recompute and show only concrete affected lines; draft unchanged.
- New unsaved item price baseline: change detected before first save.
- Mobile: list, builder, product detail, selected products and scanner are coherent and independently navigable.
- Desktop/tablet: no squeezed mobile layout or competing scroll traps.
- Auth changes, browser reload, IndexedDB error/upgrade, tab interruption and offline/online transitions.
- RLS/function execute boundary, private schema/table grants, idempotency and stale revision SQL tests.

## 7. Blockers and explicit non-actions

- Sharing scope is not finalized. Current DEV RLS is project-wide; do not treat it as the final authorization model. ETL SITE=1508 does not imply Hamper sharing scope.
- The Supabase security advisor flags RLS disabled on the private mutation ledger. Current direct table privileges for `anon` and `authenticated` are absent; harden with a reviewed forward migration.
- No Supabase DEV migration is applied by this plan.
- No Production database, Cloudflare Worker, R2 bucket, Durable Object, Pages deployment or main branch is changed.
- PR #339 remains Draft until the complete implementation and acceptance gates pass.
