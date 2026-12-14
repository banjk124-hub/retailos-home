# Hamper System Architecture

## Runtime

```text
Cloudflare Snapshot Worker / R2
  → Data Platform transfer + validation
  → Data Platform Shared Local Cache
  → Seasonal processor → Seasonal Shared Derived Cache
  → Hamper projection processor → Hamper Feature Cache
  → Hamper workspace / local Working State

Explicit save/archive:
Workspace → public Supabase RPC → private mutation + idempotency ledger
  → committed DB state → private Realtime Broadcast / Replay
  → other device's App-scoped local cache
```

Product catalog data does not travel through Supabase or Hamper Realtime. Saved Hamper state is the shared business payload.

## Ownership

| Layer | Source | Owns |
|---|---|---|
| Data Platform | `src/features/data/` | Snapshot discovery/download/validation, atomic Shared Cache commit and change signal |
| Seasonal | `seasonalCatalogCache.ts`, `seasonalCatalogSync.ts` | Normalize committed `ton-gia`, preserve rows, identity/fingerprint and derived-cache lifecycle |
| Hamper projection | `hamperCatalogSync.ts`, `hamperSnapshotDiff.ts`, `hamperPricing.ts` | Price/search projection, row diff and Feature Cache |
| Hamper local store | `hamperLocalStore.ts` | Catalog, employee Working State, App-scoped saved cache and mutation journal |
| Repository/sync | `hamperRepository.ts`, `hamperSync.ts` | Supabase snapshot/save/archive and private Broadcast/Replay |
| Workspace | `useHamperWorkspace.ts` | UI state, cache hydration, draft recovery, save/conflict and event handling |
| Presentation | Builder, Library, Results, Detail Sheet, Selected Products Panel | Composition and employee interaction |

## App lifecycle

When an employee session exists, `src/App.tsx` starts `startSharedDatasetEventBridge()`, `startSeasonalCatalogSync()` and `startHamperCatalogSync()`. These local consumers are not gated on Supabase availability or the Hamper route being mounted. Snapshot network runtime is separate and requires an authenticated Data API token when a Supabase client is present.

Seasonal consumes committed Shared Cache. Hamper listens for Seasonal derived-cache events, reads the Seasonal snapshot and writes its projection. The route hydrates from the Hamper Feature Cache and may request `ton-gia` reconciliation when active.

## Processing model and current boundary

Current source has domain-owned processors and per-consumer lifecycle controls. `startSharedDatasetConsumer` provides startup, invalidation, authoritative reread, per-consumer serialization/coalescing, foreground/online reconciliation and capped retry. It is not a global task scheduler.

There is no current evidence requiring an app-wide scheduler, Worker pool, priority system or resource orchestrator. Keep feature processing and execution choices scoped to the relevant workflow. A Worker or shared helper may be introduced if a concrete workload demonstrates a need; it is not a prerequisite or default.

The complete Hamper/Product Workspace business flow is pending owner re-description. Do not assume the current draft model or target flow is retained. Apply full ED and PCR-01 concurrently to the new business description; preserve the ability to create feature-specific experience, data and processing patterns where justified.
