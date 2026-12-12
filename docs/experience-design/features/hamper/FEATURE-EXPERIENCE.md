# Hamper tự chọn — Feature Experience Record

**Status:** Proposed; source and data contracts inspected; owner has rejected the current multi-workspace composition and requested a full redesign.  
**Owner approval scope:** Architecture principles confirmed; detailed interaction and visual proposal remains subject to review.  
**Last verified source:** `8331a58f26f539bcd7652d21ba4fa491df0d3bb9` (PR #339, Draft).

## 1. Business frame

- **User/business problem:** Employees need to assemble, review, save and share product gift sets (Hamper) using current retail product, stock and selling-price data.
- **Primary user job:** Find products quickly by barcode scan, barcode entry, product name or GOLDCODE; review product identity, price and stock; select quantities; name and save a Hamper; reopen and revise a saved Hamper.
- **Desired outcome:** A reliable, fast, retail-native gift-set workflow that works from local snapshot data, protects unsaved work and shares only explicitly saved Hamper lists.
- **Primary users:** Authenticated store employees. The exact shared audience boundary (all project employees vs one store/site vs multiple stores) remains unresolved and must not be inferred from ETL SITE=1508.
- **Scope:** Hamper tự chọn end-to-end, including saved list, builder, local draft, shared persistence, synchronization, price/stock impact and responsive experience.
- **Non-goals:** Inventory reservation, stock deduction, order creation, cloud-hosted cart/draft, per-keystroke cloud sync, employee-facing snapshot transfer progress.

## 2. User and operating context

- Frequent touch and camera-scanner use on mobile; keyboard/mouse and denser simultaneous information on desktop.
- Employees may be interrupted, navigate away, reload, lose connectivity or resume on another device.
- Product/price/stock data comes from the committed `ton-gia` snapshot in RetailOS Shared Local Cache.
- Current catalog is available offline when a valid local Feature Cache exists.
- An unsaved draft belongs to the authenticated employee on that device. It is not shared.
- A saved Hamper is shared data; it is not a reservation and does not change stock.

## 3. Current-state evidence

- `HamperBuilder.tsx` is a 1,022-line component that owns catalog loading, local draft lifecycle, shared list reads, detail reads, Realtime, scanner state, pricing, conflict handling and the entire presentation.
- The current screen renders product search, the shared Hamper list and the active basket together. Mobile adds a bottom basket sheet, but the three workspaces remain co-located.
- The current product row exposes source, GOLDCODE, barcode, stock and price as a flat stack; the interface uses English technical kickers and revision terminology.
- The current component re-reads the shared list on workspace activation, Broadcast receipt, channel subscription and browser online events. It also reads the selected detail on several of those paths.
- The current shared list has no durable local cache. The existing IndexedDB database stores the parsed catalog and one local draft per user.
- Restoring a draft with a selected shared Hamper fetches remote revision immediately.
- Newly added draft items do not capture their initial price baseline, so a later snapshot price change can be missed at line level.
- The current DEV Supabase project contains `public.tet_hampers`, `public.tet_hamper_items` and `private.tet_hamper_mutations`; the active scope policy permits active operational employees across the project. `employee_accounts` has no store/site identifier.
- Cloudflare `retailos-data-dev` serves the Data Platform snapshot path. It is not a Hamper persistence service and has no Hamper-specific binding.

## 4. Opportunity and requirements

1. Separate the saved Hamper library from the active builder. Do not show every workspace at once.
2. Make product identity and price the dominant information; move technical identifiers and secondary metadata into a quieter, discoverable layer.
3. Treat search, product detail, basket review and scanner as contextual tasks. Use a mobile bottom sheet for detail/basket where it improves focus; use desktop side panels/split composition where the larger viewport benefits.
4. Keep a single clear primary task in each mobile view. Avoid nested workspaces and multiple competing scroll regions.
5. Restore the last-known-good catalog and shared-list cache immediately. Refresh silently and locally.
6. Keep drafts local to the current authenticated employee/device. No draft, search term or quantity edit is sent to Supabase.
7. Save a shared Hamper only on explicit confirmation. Update local shared cache from the successful save response; do not read the same record back immediately.
8. Broadcast one small committed-change signal after a successful save. Receivers update only affected cache entries.
9. Preserve dirty Working State on every remote change. A remote revision mismatch must never silently overwrite local work.
10. Show warnings only for actual business consequences: changed current price, missing/invalid price, insufficient/unknown stock or an explicit save conflict.
11. Keep scanner implementation on the existing RetailOS scanner runtime.
12. Do not introduce any stock reservation or inventory deduction.

## 5. Proposed experience model

### Primary information architecture

- **Saved Hamper library:** A dedicated destination showing saved gift sets, their product count, current total where all lines can be resolved, and last update in employee language. This is not shown beside the product search workspace.
- **Hamper builder:** A focused product discovery and assembly workspace.
- **Product detail:** Contextual view for product image, name, selling price, promotion context, available stock and quantity selection.
- **Selected products:** A dedicated review surface showing selected lines, quantities, current totals and business warnings.
- **Scanner:** Existing scanner runtime presented as a focused scan task, returning the decoded value to product search.

### Journey

1. Open Hamper tự chọn → immediately show locally cached saved list.
2. Choose an existing saved Hamper or create a new one.
3. Enter the builder → restore local draft if present; otherwise load the selected saved Hamper from local cache.
4. Search or scan a product → inspect the product result and open details when needed.
5. Add/change/remove products → update local Working State and total immediately.
6. Review the selected products → correct price/stock issues and name the set.
7. Explicitly save → server validates revision and commits the final list atomically; the device updates its own cache and clears the local draft only after local persistence succeeds.
8. Other devices receive a small change signal and update only the affected saved-list cache entry.

### Platform composition

- **Mobile:** One focused screen at a time. Saved library is a separate view. Builder prioritizes search and product results. Product detail and selected products open as contextual bottom sheets; selected-product total remains reachable through a compact bottom action bar. Scanner uses the existing full scanner presentation.
- **Desktop:** Saved library remains a separate destination. Builder may use a product discovery region and a persistent selected-products side panel. Product detail uses a side panel rather than compressing the main workspace.
- **Tablet:** Evaluate independently; do not assume it is desktop squeezed or mobile enlarged.

### Content and visual direction

- Use the approved RetailOS Be Vietnam Pro typography roles and DS-02 semantic palette; do not create a parallel type/token system.
- Follow the product direction already established for RetailOS: contextual composition, restrained treatment for data-heavy work, purposeful brand color and performant motion.
- Product name and current selling price are primary. Product image supports recognition. Stock availability is a clear operational status. GOLDCODE/barcode/source are secondary identifiers, not the headline.
- Replace English implementation kickers and technical copy with concise Vietnamese retail language.
- Never show “revision”, “cache”, “snapshot updated”, “Working State” or transfer diagnostics to employees.
- Motion is local to the changed surface; no whole-workspace reset or background-sync animation.

## 6. Data, cache and PCR-01 contract

### Ownership

- Data Platform: deliver and atomically commit verified snapshots; expose Shared Local Cache.
- Hamper feature: select `ton-gia`, parse price/stock, own parsed Feature Cache and local Working State, calculate totals and business warnings.
- Supabase: canonical persistence of explicitly saved Hamper lists/items and private change notification. No draft/cart persistence.
- Device: persistent cache of the latest known saved-list summaries and details, plus per-user draft. A cache hit is the default read path.
- Cloudflare Data Worker: continue snapshot delivery only. Do not mirror Hamper tables or create a second Hamper API/store there.

### Shared saved-list synchronization

- First use on a device with no shared-list cache: fetch the authorized saved-list index once and persist it locally.
- Subsequent entry: render the cached list immediately; do not fetch the whole list on every mount.
- Subscribe to one private Realtime topic for the authorized sharing scope.
- Use Supabase Realtime Replay (supported by the pinned `@supabase/supabase-js 2.120.0`) on the private database-Broadcast channel. Replay uses an epoch-millisecond `since` cursor, retains messages for three days and returns at most 100 messages (default 25). Count `meta.replayed` callbacks; if 100 are returned, conservatively reconcile once because the result may be truncated.
- A change event carries only the committed Hamper identity, revision, status/action and update metadata; it does not carry a draft or the full product catalog.
- Ignore an event whose revision is not newer than the local cache. For a newer event, fetch only the affected saved Hamper once when its detail is needed, update the relevant local cache entry and preserve any dirty draft.
- If the cache is absent, replay history is outside the retention window, or the replay limit may have been reached, perform one explicit reconciliation of the authorized saved-list index and persist it. This is recovery, not periodic polling.
- On successful save, update the saving device's local shared cache from the authoritative RPC response and submitted payload. Do not immediately fetch the same list/detail back from Supabase.
- Never use Supabase as the read path for data that the device already knows to be current.

### PCR-01

- Snapshot discovery, transfer, verification, Feature Cache preparation and shared-list replay remain silent background work.
- Last-known-good catalog and saved-list cache remain usable while background work runs.
- Working State is never replaced by a snapshot or remote shared-list update.
- Recompute price and stock from the newest committed `ton-gia` data; reveal only affected line-level consequences.
- The baseline for a newly added unsaved product is captured locally at selection time so later price changes can be detected before the first shared save.
- No generic “data updated” toast, technical sync indicator or whole-screen loading state.

## 7. Feasibility, security and unresolved decisions

- The current DEV project is active and has the Hamper tables/migrations applied. Production project is inactive; no Production changes are authorized or planned in this workstream.
- Current RLS grants access to all operational employees in the same project. This is not accepted as the final sharing boundary.
- **Blocking decision:** the owner has not finalized whether saved Hamper lists are shared by all project employees, by one store/site, or across multiple stores/organizations. ETL SITE=1508 is not evidence of the Hamper audience. Do not finalize production RLS or add an assumed `site_id`.
- The private mutation ledger has RLS disabled, but current privilege inspection found no direct table privileges for `anon` or `authenticated`. It remains a defense-in-depth issue to harden in a forward migration; do not apply an RLS change until function ownership/privileges and policies are reviewed.
- Existing idempotent save RPC and revision guard are protected. Keep stale writes rejected.
- Preserve existing DEV records during schema migration. Historical migrations already applied to DEV are immutable; correct them with forward migrations rather than rewriting history.
- No Hamper feature-specific Cloudflare Worker, Durable Object, KV, D1 or R2 resource is justified by current requirements.

## 8. Implementation and verification gates

- [ ] One feature-owned ED record is maintained here; no duplicate screen-by-screen docs.
- [ ] Shared list cache and per-Hamper detail cache are durable, scope-partitioned and cache-first.
- [ ] Draft and shared cache lifecycles are independent.
- [ ] Realtime Replay and affected-record refresh have no repeated full-list reads.
- [ ] Successful save updates local cache without read-after-write queries.
- [ ] Price/stock rules and newly-added-item baseline are correct.
- [ ] Saved library, builder, product detail, basket and scanner have distinct, coherent journeys.
- [ ] Mobile, tablet and desktop layouts are separately verified.
- [ ] Vietnamese microcopy and DS typography/color roles are verified.
- [ ] RLS, function grants, idempotency and optimistic concurrency are verified against the approved sharing scope.
- [ ] Automated tests and exact-head CI pass.
- [ ] Authenticated two-user/two-device acceptance passes.
- [ ] Offline/reconnect, missed Broadcast replay, stale revision, local cache failure and draft recovery pass.
- [ ] Obsolete monolithic presentation and duplicate fetch paths are removed.
- [ ] No production migration, deployment or data deletion occurs without separate explicit approval.

## 9. Change history

- 2026-12-12 — Owner rejected the current multi-workspace composition and requested a full architecture and experience rebuild. Repository, DEV Supabase and deployed DEV Data Worker inspected. This record captures the proposed target and verified gaps; detailed design remains subject to review.
