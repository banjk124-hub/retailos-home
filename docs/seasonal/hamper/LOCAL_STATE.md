# Hamper Local State, Cache & Lifecycle

## Independent layers

| Layer | Database | Owner | Purpose |
|---|---|---|---|
| Data Platform Shared Local Cache | `retailos-module-data` | Data Platform | Verified source snapshots |
| Seasonal Shared Derived Cache | `retailos-seasonal-derived-cache` | Seasonal | Normalized row-preserving `ton-gia` |
| Hamper Feature Cache | `retailos-hamper-feature` | Hamper | Price/search projection |
| Working State | `retailos-hamper-feature` | Hamper/employee | Unsaved local draft |
| Saved Hamper cache | `retailos-hamper-feature` | Hamper/App | Local copy of committed Hampers |

Hamper IndexedDB currently uses database version `3`, stores `catalog`, `working-state`, `shared-cache`, `mutation-journal`; catalog key `ton-gia`; Working State key authenticated `userId`; shared-cache scope `app`; catalog processor version `5`; shared-cache schema version `2`.

## Working State versus Temporary Working Basket

Current Working State stores user ID, selected saved Hamper (if editing), name, draft lines/quantities, row identity, price baseline and pending mutation when recovering a save. It is local IndexedDB state, autosaved with a short debounce and read-back verification. Draft typing, product add/remove and quantity changes do not call Supabase.

Temporary Working Basket is a separate owner-confirmed concept: local-only, no Cloud persistence and no cross-device sync. Current source does not model it as an independent state/lifecycle. Do not treat the existing edit draft as proof the standalone basket is complete.

## Saved Hamper cache

The App-scoped `shared-cache` stores summaries, detail snapshots and last event cursor. Cache hit is the normal library/detail read path. Full server snapshot is for initial bootstrap or explicit reconciliation/recovery, not per render/detail. Committed events update local index/detail; revision checks reject stale updates. Dirty Working State is preserved and marked conflicted rather than overwritten.

## Last-known-good and concurrency

Seasonal/Hamper commits validate candidates before replacement; IndexedDB writes use transactions and read-back. Older snapshot dates and older same-day releases are rejected. Failed parse/storage retains last-known-good. Same source/schema/processor identity skips redundant writes. Per-tab guards coalesce work within one tab; separate tabs can execute independently.

**Open:** Hamper Feature Cache freshness guard does not compare monotonic source-commit ordering when release ID and snapshot date are unchanged. See HMP-FINDING-003 in [IMPLEMENTATION_STATUS.md](./IMPLEMENTATION_STATUS.md).

## Offline and account lifecycle

Cached catalog and saved-Hamper library can be read locally when available. New saved-Hamper mutations require online authenticated session. Working State survives route/reload when local storage is available. Account switch attempts to persist the prior user's dirty draft before restoring the next account; failure blocks switching and retains an in-memory recovery slot. General retention/expiry policy is not established. Do not add TTL or delete-on-logout without owner decision.
