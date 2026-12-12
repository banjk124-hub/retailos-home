# HAM-01 / HAM-02 — Hamper Feature Cache & Local Working State

**Status:** Implementation in progress on `fix/ham-01-feature-cache-ham-02-working-state`. Not merged; not a production release.
**Base:** `8a81dff0aa44800ef3fe194b5fd7585d7aa54326` (PR #338 merge).
**Scope:** Frontend-only durable storage for the Hamper product catalog and each authenticated employee's in-progress draft.

## 1. Non-negotiable ownership boundary

The Hamper feature consumes the verified `ton-gia` snapshot from Data Platform Shared Local Cache. It does not copy the raw snapshot into a second data-platform cache and does not ask Supabase to process catalog rows.

The feature owns two separate local records:

1. **HAM-01 Feature Cache:** parsed and normalized catalog derived from one `ton-gia` release. Includes release identity, snapshot date, cache timestamp, schema version and product/search fields.
2. **HAM-02 Working State:** an employee's unsaved editing session. Includes selected shared Hamper baseline, base revision, current name and item quantities. It is private to that authenticated user on that device.

Supabase remains the shared persistence boundary only for the explicitly saved Hamper list and its items. It does not receive unsaved keystrokes, quantity changes, search terms, intermediate calculations or feature-cache records.

## 2. Storage architecture

HAM-01 / HAM-02 use a dedicated IndexedDB database:

- Database: `retailos-hamper-feature`
- Database version: `1`
- Object store `catalog`, key `ton-gia`
- Object store `working-state`, key authenticated Supabase user ID

This is intentionally separate from `retailos-module-data`. No Data Platform database version, object store, dataset key, snapshot release contract or transfer lifecycle is changed.

### HAM-01 — Feature Cache

The cache stores the parsed `HamperProduct[]`, including normalized search text and parsed displayed-price values. The parser remains the source of interpretation; the cache is not a second parser.

Commit sequence:

1. Read the current feature catalog.
2. Read the active `ton-gia` record from Shared Local Cache.
3. If the release identity is unchanged, reuse the parsed feature catalog.
4. Parse the complete dataset and validate the resulting product records.
5. Replace the feature catalog in one IndexedDB transaction and read it back before success.
6. Only after a valid parse may the new catalog become active in component state.

Failure behavior:

- Missing source snapshot: retain the last-known-good feature catalog.
- Source read failure: retain the last-known-good feature catalog.
- Parser/schema failure: retain the last-known-good feature catalog.
- Feature-cache write/read-back failure: retain the prior durable record; the valid current source may be used in memory for the active session with a visible local-cache warning.
- Older snapshot date: reject the commit; never overwrite a newer catalog.
- No code path clears the catalog merely because a later read failed.

The Data Platform update event is an internal invalidation signal. HAM-01 reloads and recalculates silently; user-facing messages are reserved for concrete price/stock consequences.

### HAM-02 — Working State

One current draft is retained per authenticated employee and device. The stored record includes:

- authenticated user ID and local schema version;
- selected shared Hamper baseline, including its revision and item baseline;
- current Hamper name;
- current draft items and quantities;
- dirty state and last local update timestamp.

Writes are local IndexedDB transactions, debounced briefly to avoid cloud/network activity on every keystroke. They are never broadcast through Supabase Realtime.

Restore sequence:

1. Resolve the current authenticated user.
2. Read only that user's Working State.
3. Restore the draft without replacing it with the current shared list.
4. If editing an existing shared Hamper, fetch its latest revision.
5. If the remote revision differs from the stored base revision, mark a conflict while preserving the restored local draft.
6. Require an explicit employee choice before replacing the draft with the latest remote version or deliberately applying the local draft against a newer revision.

Clear behavior:

- Successful shared save: clear that employee's local Working State.
- Explicit discard: clear that employee's local Working State.
- Switching away from a dirty draft: require explicit confirmation; discard only the local draft, not the feature catalog.
- Another employee's state is never read or cleared by this employee's actions.

If local persistence fails, the in-memory draft remains available in the current session and the UI must disclose that it could not be saved durably on this device.

## 3. Snapshot refresh and PCR-01

A new verified snapshot can change the catalog, but must not mutate the Working State.

- Product lookup and totals are recalculated from the latest active catalog.
- Saved item baselines remain available to detect price/promotion changes.
- Stock validation is recalculated from the latest catalog.
- A generic "snapshot updated" toast is not emitted.
- Only actual price changes, stock shortfalls, missing products or unresolved price data become employee-facing warnings.
- A snapshot read/parse failure does not blank the catalog or discard a draft.

## 4. Verification matrix

| Test | Expected result |
|---|---|
| Commit valid catalog | Catalog record stored with release/date/schema metadata |
| Reject older snapshot | Existing newer catalog remains unchanged |
| Reload browser | Feature catalog remains available from IndexedDB |
| Read/parse source failure | Last-known-good catalog remains available |
| Save draft | Draft is stored locally for current user |
| Reload browser | Same user's draft is restored |
| Two employee IDs | Drafts are isolated |
| Clear employee B draft | Employee A draft remains |
| Clear Working State | Feature catalog remains intact |
| Snapshot event while dirty | Draft remains unchanged; catalog refresh is silent |
| Remote revision advanced | Draft restored; conflict surfaced; no silent overwrite |
| Supabase unavailable | Local catalog and draft remain usable; shared save unavailable |

## 5. Boundaries not claimed complete by HAM-01 / HAM-02

- Two-device Realtime acceptance remains part of the shared persistence workstream, not local cache.
- Site/store sharing scope and RLS policy remain a separate authorization decision.
- Full business-flow and visual acceptance under ED remains a separate gate.
- Device/browser quota eviction and private-browsing restrictions must be handled as local persistence failures; IndexedDB is not a substitute for server backup.
- The current implementation retains one active draft per user per device. Multi-draft history is not included.
