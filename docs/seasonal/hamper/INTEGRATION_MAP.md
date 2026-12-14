# Hamper Integration Map

## Cross-domain integration matrix

| Contract | Hamper consumes/produces | Authority | Boundary |
|---|---|---|---|
| ADR-045 frontend-first snapshot architecture | Consumes committed local source snapshots; performs search, pricing and workflow calculations locally; synchronizes only saved shared Hamper mutations | [ADR-045](../../ai-context/ARCHITECTURE.md#adr-045--frontend-first-snapshot-driven-and-cost-aware-data-architecture-2026-12-03) | Do not move routine catalog reads or business computation to Cloud/Supabase |
| ADR-043 Journey destination | Tết Seasonal workspace is a Seasonal destination; Hamper Builder is an inner workspace | [ADR-043](../../ai-context/ARCHITECTURE.md#adr-043--authenticated-journey-destination-and-navigation-contract-2026-11-28) | Do not add Hamper as a separate `RetailModuleId` or Module Library item unless the owner changes the product boundary |
| Journey/Shell | Receives `JourneyPageProps`, uses Journey controller and Shell navigation registration | `src/platform/journey/journeyPageRegistry.tsx`, `src/platform/shell/AuthenticatedAppShell.tsx`, `src/features/seasonal/TetSeasonalPage.tsx` | App owns auth/session and global navigation; Seasonal Page owns its workspace; Hamper does not create a second router or global Dock |
| RetailOS Data / Shared Local Cache | Consumes committed `ton-gia` through the shared dataset consumer | RetailOS Data domain tree and Shared Cache contract | Data Platform owns snapshot transfer, validation and source cache; Hamper does not read publisher files or publish snapshots |
| Seasonal Shared Derived Cache | Consumes normalized row-preserving rows and identity metadata | `docs/seasonal/SEASONAL_SHARED_DERIVED_CACHE.md`, `seasonalCatalogCache.ts` | Seasonal owns normalization and source row identity; Hamper owns its own price/search projection |
| PCR-01 | Uses valid committed Feature output and last-known-good continuity to control when product data can update | [PCR-01 v1.2](../../ai-context/PCR_01_PROGRESSIVE_CONTENT_REVEAL.md) | PCR-01 owns data/business clock, not Page navigation, visual design or motion engine |
| Experience Design / Presentation System | Supplies feature experience architecture, composition, responsive behavior and motion decisions | [ED](../../experience-design/README.md), [Experience Composition & Motion](../../experience-design/EXPERIENCE-ENGINE.md) | ED may reuse, extend, combine or create feature-local systems; no single CSS/animation engine is mandatory |
| AUTH | Supplies employee identity/session across devices and security checks for trusted data boundaries | [AUTH tree](../../retailos-auth/README.md) | Each device has its own session. AUTH is not the Hamper business permission matrix or workflow owner |
| Supabase | Stores explicit saved Hamper state, mutation idempotency and committed revision | [PERSISTENCE_SYNC.md](./PERSISTENCE_SYNC.md) | No product catalog, draft or Temporary Working Basket persistence |
| Cloudflare Snapshot Worker/R2 | Distributes versioned source snapshots to devices | ADR-045 and RetailOS Data domain | Does not store saved Hamper records or relay temporary baskets |

## Current Journey integration

- `journeyPageRegistry.tsx` explicitly resolves Seasonal destinations through `SEASONAL_PAGES`; Tết maps to `TetSeasonalPage`.
- Seasonal IDs are intentionally separate from `RetailModuleId` and the canonical Home Module Library readiness registry.
- `TetSeasonalPage.tsx` owns the Seasonal overview and inner workspace selection. Selecting the custom-Hamper workspace renders `HamperBuilder`; it is not a separate authenticated Page.
- The Seasonal Page registers its local Shell navigation using `useShellNavigationRegistration('seasonal-tet', ...)`.
- `AuthenticatedAppShell` owns persistent Shell navigation and mounts the Journey controller/Page Host. Hamper must not own global navigation or the App authentication lifecycle.

## Contract-change procedure

1. Identify the owning domain and every direct consumer before changing a contract.
2. Preserve the source-of-truth/cache ownership chain; do not let a consumer become a second publisher.
3. State the old/new contract, migration/compatibility behavior, failure mode and rollback.
4. Update this integration map and the owning domain/feature contract in the same work unit.
5. Run owner tests plus consumer contract tests; record exact CI and runtime evidence.
6. Do not promote a feature-local implementation to a shared service until a second real consumer and shared semantics are demonstrated.
