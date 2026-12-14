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

## Processing model direction

Current source has two domain-owned processors and per-processor lifecycle controls. `startSharedDatasetConsumer` provides common app/session lifecycle mechanics (startup, invalidation, authoritative reread, per-consumer serialization/coalescing, foreground/online reconciliation and capped retry). It does **not** schedule CPU work across features, allocate Workers or manage a global resource budget.

Owner direction (2026-12-14): design an app-wide **Processing Orchestration** layer for execution mechanics. It may manage task admission, foreground relevance/priority, bounded concurrency, device-load/resource budgets, Main Thread scheduling/yielding, Worker dispatch, cancellation, backpressure, retry/recovery coordination and observability. It must not own feature input semantics, business calculations, transformation logic, output schemas, Feature Cache/Working State or business dependency rules. Each Feature keeps its own processor and may choose a Worker-capable or main-thread implementation through a narrow task contract. The orchestration layer is not a universal business calculation engine.

This is an architecture direction to audit and design, not a claim that the runtime already exists. HMP-06's next deliverable is a source-grounded architecture proposal and workload evidence before implementation.

One App is one store. AUTH supplies identity/session and security, not a feature permission engine. Saved Hamper is not stock reservation, checkout, order or inventory transaction. Temporary Working Basket is local-only and must not reuse saved-Hamper Realtime. PWA release and data snapshot release remain separate.
