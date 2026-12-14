# RetailOS Data Platform — System Architecture

## 1. Purpose

Data Platform delivers versioned source data from the publisher to each device, stores a verified release in the shared local cache and notifies consumers after the data is ready.

It is infrastructure, not a business-rule engine. It must not know which columns a Feature selects, which department it filters, how it joins datasets, what it calculates, how many pages consume the result or how those pages present it.

## 2. Data flow

```text
Existing ETL / source workbook
          |
          v
STEP7 Snapshot Publisher
  serialize -> validate -> gzip/hash -> upload immutable objects
          |
          v
Cloudflare Worker
  publisher/auth API + employee-authenticated delivery
          |
          +---- private R2: immutable dataset objects + manifest
          |
          +---- Durable Object SnapshotHub: latest committed release
                          |
                          v
             Device Snapshot Runtime
             authenticated WebSocket release signal + reconnect recovery
             Transfer Manager (DP-02 target)
             validate -> publish active Shared Cache
                          |
                          v
             IndexedDB Shared Cache
                          |
                 committed-data event
                          |
             +------------+-------------+
             |                          |
             v                          v
        Feature A                   Feature B
        chooses inputs              chooses inputs
        selects columns             selects columns
        filters / joins              filters / joins
        calculates outputs           calculates outputs
        owns local outputs           owns local outputs
        owns Working State           owns Working State
```

## 3. Ownership boundaries

| Layer | Owns | Does not own |
|---|---|---|
| ETL / Publisher | Source extraction, serialization, source validation and release publication | Device-side feature behavior |
| Cloudflare Worker | Auth, upload/download API, immutable object delivery and latest-release lookup | Business joins, filters, calculations or UI |
| R2 | Immutable dataset objects and manifest | Working State or feature outputs |
| Durable Object | Durable latest-release pointer and optional release signaling | Snapshot payloads or Feature processing |
| Device Data Platform | Discovery, transfer, integrity validation, Shared Cache commit, dataset read API, event and diagnostics | Feature input/field selection, formulas, feature cache or cross-feature business rules |
| Feature | Dataset/field selection, filters, joins, calculations, output persistence, Working State and presentation decisions | Ownership of all shared source payloads |
| Cross-Feature integration | Explicit contracts between participating Features/pages/representations | A universal platform-owned business dependency graph |

A Home dashboard may represent information aggregated from several specialist pages/features. Another Feature may operate independently. These relationships belong to the participating Features and their integration contracts, not to Data Platform.

## 4. Current implementation technologies

| Technology | Current responsibility |
|---|---|
| Google Apps Script STEP7 | Reads the existing workbook, validates current five-sheet payload, gzip/SHA-256 and publishes |
| Cloudflare Worker | Authenticated API and R2/DO coordination |
| Cloudflare R2 | Private immutable object storage |
| Durable Objects | Stores latest release state; sends latest-on-connect and broadcasts release signals to active WebSocket clients |
| IndexedDB | Existing shared/local persistence |
| TypeScript runtime | Discovery, download, validation, cache commit |
| CustomEvent | Existing same-app update notification |
| BroadcastChannel | Not required today; consider only if cross-tab delivery is proven necessary |

## 5. Shared Cache contract

Current implementation:
- IndexedDB database: `retailos-module-data`
- Object store: `snapshots`
- Store keyPath: `moduleId`
- Shared source records use `dataset:<datasetId>`
- Legacy module sync event: `retailos:module-snapshots-updated`.
- Shared Cache event: `retailos:shared-datasets-updated`.
- Shared Cache read/write APIs are in `src/features/data/moduleDataService.ts`.

The Shared Cache stores source payloads as opaque data records. It does not interpret business meaning. Consumers request only the dataset IDs they need. A future dataset can be introduced without changing Feature business rules in the platform, but publisher/manifest/client validation must support its schema. Current publisher/runtime still hard-code the five operational IDs and headers; this is the current release contract, not a permanent Shared Cache API limit.

Shared Cache commit reads the active versions, checks candidate freshness, writes the candidate records and reads them back inside one IndexedDB read-write transaction. A stale candidate is rejected before writes; a failed read-back aborts the transaction and preserves the previous active records.

Before adding journal/staging records, inspect keyPath compatibility and existing record readers. Do not write an unrelated record shape into the same object store without a safe discriminator and compatibility tests.

## 6. Release discovery and app lifecycle

The accepted MAIN architecture uses an authenticated app-level WebSocket while the employee session is active:
- Authenticated runtime startup establishes `/ws`; the Durable Object sends its persisted `latestRelease` immediately after connection.
- A committed release is broadcast to connected clients as a small signal; dataset payloads remain in R2.
- Client deduplicates and processes release signals. If the local cache already contains that release, payload download is skipped.
- On socket close, the client reconnects with bounded exponential backoff. The server sends the current latest release after reconnect, recovering releases missed while disconnected.
- `online` and auth-session changes may initiate recovery. Foreground return reconnects only when the socket is absent/closed; it does not issue an unconditional HTTP latest check.
- No periodic polling or Supabase Realtime subscription is used for Snapshot discovery. App closure ends the runtime; the next authenticated startup/reconnect converges to the latest release.

PR #324's HTTP `/v1/latest` replacement was reverted. Current MAIN preserves the authenticated WebSocket runtime, latest-on-connect, broadcast and reconnect recovery.

## 7. Interrupted work and silent processing

PWA execution can stop when the user closes the app or the browser reclaims the page. Data Platform must persist durable progress so the next launch can resume. Do not claim background JavaScript continues after force-close. Service Worker/Background Sync support is opportunistic and must be tested per browser; it is not the correctness foundation.

All discovery, transfer, validation, staging, commit and event work is silent. Employee pages continue using the last-known-good cache. No pipeline loading/sync/progress UI is allowed. Internal diagnostics are separate from employee experience.

## 8. Feature and presentation boundary

Each Feature decides:
- Which dataset IDs and columns it needs.
- Its filters, joins, aggregation and business rules.
- Whether it owns one or several output caches.
- When its outputs are invalidated/recomputed.
- How it coordinates with other Features/pages and how a shared representation (e.g. Home dashboard) consumes their results.
- How it preserves active/dirty Working State.

PCR-01 defines continuity of rendered content when data changes, whether from background Snapshot refresh or normal employee interaction. It governs transitions such as number count, row-level replacement and chart updates. It is not a reason to move business logic into Data Platform. Data Platform only emits reliable committed-data change signals; the Feature/Presentation layer chooses the appropriate transition.

### 8.1. Route-independent Feature Cache lifecycle

A Feature that derives operational data from Shared Cache owns a consumer that is independent of its screen/route lifecycle. While the authenticated app runtime is active, that consumer remains able to process committed source changes even when the Feature page is not mounted. The consumer belongs to the Feature domain and starts/stops with the appropriate app/session runtime boundary; Data Platform does not host Feature business calculations.

Required behavior:
- Declare the dataset inputs and relevant schema/calculation version that determine the Feature output.
- On a committed-data event, re-read the affected source datasets from Shared Cache. Treat the event as a change hint; never trust event payloads as the data source.
- Build a stable processed-input identity from all relevant input versions plus the Feature calculation/schema version. Persist that identity with the successfully committed Feature Cache output.
- Reconcile source identity against processed identity at app runtime startup/recovery. If they match, reuse the existing output without recomputation or redundant writes. If they differ, process only affected outputs.
- Commit output and processed identity atomically where the persistence model permits. Never mark inputs processed before the derived output is durably committed. Same-input retries and duplicate/out-of-order events must be idempotent.
- Preserve the last-known-good Feature Cache and previous processed identity when processing fails. Retry without exposing partial output.
- Keep business reconciliation and derived output Feature-owned. The lifecycle consumer does not become a business dependency registry, universal recalculation engine or generic Feature Cache coordinator. A separate app-wide execution-orchestration layer may schedule execution resources without owning those feature semantics.
- Use `src/features/data/sharedDatasetConsumer.ts` as the default lifecycle primitive for a Feature that consumes Shared Cache. It owns only the common mechanics: mandatory startup reconciliation, relevant committed-dataset invalidation, authoritative IndexedDB rereads, serialized/coalesced execution, foreground/online reconciliation and capped retry after processing/read failures. It does not own source identity, business transforms, Feature Cache schema, Working State or alerts.
- Each Feature supplies its exact `datasetIds` and its own `reconcile` callback. The callback compares the complete source commit identity (unique local `commitId`, with `cachedAt` fallback for legacy records) and relevant schema plus the Feature processor version, then performs only the required Feature-owned calculation and durable output commit. Reusing this lifecycle primitive is not a central scheduler or business dependency registry.
- The lifecycle starts at authenticated app/session scope, independently of Feature route mounting and independently of whether the network Snapshot runtime is currently available. It performs a low-cost local IndexedDB consistency sweep while the document is visible, in addition to startup, commit-event, online and foreground reconciliation. This recovers a missed invalidation without waiting for another release; unchanged source identity must skip business recomputation and writes. A Feature with no source record waits for a later committed-data signal/sweep; a transient read/processing failure enters capped retry while the app runtime remains active. The next app startup/foreground reconciliation remains the recovery boundary after browser suspension or force-close.
- A successful Snapshot handshake emits a Shared Cache invalidation even when all source datasets were already present and transfer checkpoints say `committed`. A Feature may have a missing/stale derived cache despite a complete source cache. This signal is safe because each Feature compares persisted source identity and skips unchanged work without rewriting its cache.
- If another tab has already committed the same derived Feature Cache, the current tab must still notify its own mounted Feature view to reread that cache. A skipped duplicate write must not become a skipped UI invalidation; cross-tab IndexedDB sharing and each tab's in-memory React state are separate concerns.

### 8.2. Feature state and presentation continuity

When the Feature page is closed, its cache consumer prepares the latest valid output for the next entry. When the page is open, the same committed output must reconcile the live Feature state and only the affected UI regions. This includes operational values, text, counts, control availability, validation, selection constraints and business alerts.

The Feature owns business-state reconciliation and preservation of Working State. PCR-01 governs how the changed content is surfaced. An active employee task must not be reset or have employee intent silently overwritten. A changed source value may make an in-progress action invalid; the Feature must expose the new truth and apply its explicit business conflict/validation rule.

Business alerts are derived from concrete operational impact and relevant task/device context, not from the mere arrival of a release. They require stable event identity/deduplication so startup reconciliation and duplicate signals do not replay an already handled alert. Internal processing errors remain diagnostics unless they make a specific operation unsafe or unavailable.


## 9. Separation from Application Release Lifecycle

`docs/ai-context/PWA_RUNTIME_RELEASE.md` owns application JS/CSS/WASM/assets, Service Worker candidate staging, consent, activation and rollback.

Snapshot/Data Platform lifecycle must not:
- Activate or reload the PWA.
- Clear application release caches.
- Reuse app update progress/consent UI.
- Clear feature Working State.

Application release must not clear Shared Cache or employee Working State. Compatibility metadata may later indicate which Feature outputs need recomputation; the owning Feature makes that decision.

## 10. Canonical implementation plan

See [LIFECYCLE.md](./LIFECYCLE.md) for DP-01..DP-06 requirements, source baseline, implementation order and acceptance criteria. [DATA_MAP.md](./DATA_MAP.md) owns the current publisher dataset inventory. [OPERATIONS.md](./OPERATIONS.md) owns deployment and runbook details.


## 11. Snapshot retention boundary

Snapshot release objects under `releases/{releaseId}/` are temporary comparison history. The Worker retains the two newest distinct committed `snapshotDate` values and protects the Durable Object's current release pointer and snapshot date. All release IDs on those dates remain. Transfer Journal cleanup follows the same policy but is scoped to the `snapshot-transfer` discriminator in the existing IndexedDB store.

Any future fixed/permanent dataset must use an explicitly separate namespace and retention policy. The scheduled cleanup never scans the whole bucket and never touches legacy module records or active Shared Cache dataset records.


## 12. Processing Orchestration boundary (owner direction 2026-12-14)

The current `sharedDatasetConsumer` is a lifecycle/invalidation primitive, not a global execution scheduler. It serializes and coalesces reconciliation within one consumer, but it does not coordinate CPU-intensive jobs across independent Features, assign foreground priority, enforce a global concurrency/resource budget or dispatch work to Web Workers.

Owner direction is to design a shared app-wide **Processing Orchestration** capability for those execution mechanics. Its candidate responsibilities are:

- Task admission and queueing with explicit priority/foreground relevance (e.g. work required by the currently opened feature can be promoted without starving background work).
- Bounded concurrency and per-device resource budgets; adapt to observed load and avoid saturating memory/CPU.
- Main Thread execution budgets and cooperative yielding for tasks that cannot or should not run in a Worker.
- Worker-capable task dispatch through a bounded Worker pool or equivalent adapter, with capability detection and a safe fallback.
- Cancellation, latest-work-wins/coalescing where semantically safe, backpressure, failure isolation, bounded retry/recovery and diagnostics.
- Fairness, lifecycle shutdown and stale-result protection so an old task cannot commit over a newer source identity.

**Non-responsibilities:** the orchestrator does not choose datasets/columns, parse domain formats, calculate prices/stock, implement feature algorithms, own Feature Cache or Working State, decide business readiness, or define UI presentation. Feature code retains its processor and exposes a narrow execution task/adapter contract. The task contract may declare priority, estimated cost, cancellation and Worker compatibility, but the Feature owns the work's meaning and commit validation.

**Boundary with `sharedDatasetConsumer`:** consumer lifecycle detects when a Feature needs reconciliation and reads authoritative committed inputs; it submits eligible compute work to the orchestrator; the Feature's processor performs its own transform and validates/commits its own output. The consumer remains responsible for invalidation/reconciliation semantics. The orchestrator is responsible only for execution resource scheduling. Do not merge these into one layer or replace one with the other.

**Status:** architecture direction accepted and source audit/design documented in [PROCESSING_ORCHESTRATION.md](./PROCESSING_ORCHESTRATION.md). Representative device profiling, final API refinement and implementation remain pending. No scheduler, Worker pool, API, new dependency or runtime behavior is claimed implemented. No mandatory Worker use: lightweight tasks may remain on Main Thread; heavy/serializable tasks may use Workers when benchmarks justify the transfer and lifecycle cost. Main Thread remains responsible for responsive interaction and rendering.
