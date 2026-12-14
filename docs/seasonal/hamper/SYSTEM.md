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

## Processing model decision

Current source has two domain-owned processors and per-processor lifecycle controls. There is no universal Feature Processing Runtime or central scheduler.

HMP-06 is an evidence-gated decision, not an instruction to build a coordinator. Options remain open: independent feature-owned processors; a feature-local/group coordinator; or shared execution mechanics only if measured cross-feature contention, duplicate work, starvation or lifecycle complexity justifies it. A shared layer may own execution mechanics only; each Feature retains its business calculations, output schema, Working State and acceptance. A central business dependency engine is not authorized.

One App is one store. AUTH supplies identity/session and security, not a feature permission engine. Saved Hamper is not stock reservation, checkout, order or inventory transaction. Temporary Working Basket is local-only and must not reuse saved-Hamper Realtime. PWA release and data snapshot release remain separate.
