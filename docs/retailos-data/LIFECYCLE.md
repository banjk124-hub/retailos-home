# RetailOS Data Lifecycle — SL-01 to SL-07

**Status:** Architecture review complete; implementation not yet accepted as complete  
**Authority:** `docs/retailos-data/`  
**Design basis:** ADR-045, PCR-01, current source audit and owner-confirmed two-sided lifecycle  
**Scope:** Cloud release notification, device Shared Cache, feature processing and feature-owned caches

This is the phase/acceptance plan for the data system. It is not a claim that the phases have shipped. Verified source facts and target behavior are kept distinct.

## Operating model

The lifecycle has three owners:

1. **Cloud Publisher / Release Control:** publishes immutable source datasets and commits the latest manifest as the durable latest-release pointer.
2. **Device Shared Cache:** checks the latest manifest through short-lived authenticated HTTP at app startup, online recovery and foreground return; downloads, verifies and commits a coherent release.
3. **Feature Processing:** each Feature owns its input selection, business calculations, recompute rules, output cache and Working State. The platform provides shared data access and change events, not a central business scheduler.

The application must not hold a permanent WebSocket or periodic polling loop solely to discover Snapshot releases. Discovery is a short-lived authenticated HTTP request. When the app is closed, immediate discovery is not possible without an optional push mechanism; the guaranteed reconciliation point is the next app startup/foreground. Web Push is not a prerequisite and is deferred until a concrete need justifies its platform and operating cost.

## SL-01 — Cloud Release Discovery & Notification

**Goal:** Cloud knows the latest committed Snapshot and makes every active/returning device able to discover it without continuous client connections.

Required:
- Commit latest-release pointer only after all required immutable objects and manifest metadata are verified.
- Expose an authenticated lightweight latest-manifest read (`GET /v1/latest`) backed by Durable Object `latestRelease`.
- Trigger discovery at app startup, network recovery (`online`) and foreground return; do not add periodic polling.
- Compare the Cloud release with local cache only after discovery; complete local cache does not suppress the Cloud check.
- Keep the request short-lived; no persistent WebSocket or Supabase Realtime subscription for Snapshot discovery.
- Web Push remains optional future work, not part of SL-01 acceptance.
- Retain the latest committed release so a device absent for several days downloads the latest required state, not every intermediate release.

Acceptance:
- Authenticated app discovers the latest committed release at startup, online recovery and foreground return without staff action.
- Discovery uses a finite HTTP request; no persistent socket, reconnect loop or periodic polling.
- Offline/closed app converges to the latest release on next startup/foreground; no immediate closed-app detection is claimed.
- Signal delivery is not mistaken for successful device synchronization.

**Baseline main before PR #324:** Durable Object stores `latestRelease`; app used persistent WebSocket/reconnect. **PR #324 change:** adds authenticated `GET /v1/latest` via Durable Object read and replaces app runtime discovery with short-lived HTTP checks at startup/online/foreground. PR #324 remains the implementation branch; exact-head CI and DEV runtime verification must be checked before claiming SL-01 accepted. WebSocket Worker compatibility routes may remain but are not used by the new app runtime.

## SL-02 — Device Sync Journal & Resumable Transfer

**Goal:** interruption resumes at the smallest safely verifiable unit.

Required:
- Persist sync journal by release and dataset: pending, downloading, verified, committed, failed; include checksum, expected size and verified checkpoint.
- Resume byte ranges only if server/object semantics and checkpoint integrity are proven. Otherwise retry only the affected dataset.
- Reuse unchanged datasets by comparing per-dataset version/checksum, not only whole-release ID.
- Keep the last-known-good Shared Cache readable during candidate transfer.
- Pause on offline/auth expiry and resume on network/auth recovery or app foreground; bounded retries, no tight loop.
- Handle newer release arrival by safely superseding or finishing the staged candidate, then converge on latest.

Acceptance:
- Force-close/network loss does not redownload already verified datasets.
- Failure in one dataset does not redownload completed unrelated datasets.
- Partial candidate data is never exposed as committed Shared Cache.

**Current evidence:** active fetch uses AbortController and release commit is transactional; no durable per-dataset/chunk download journal or range-resume implementation was demonstrated.

## SL-03 — Shared Cache Commit, Versioning & Acknowledgement

**Goal:** one trustworthy local source-of-truth for shared Snapshot datasets.

Required:
- Keep the existing IndexedDB database/store and `dataset:<id>` records unless a measured migration is justified.
- Stage new data separately; validate checksum, decompression, schema/header, dimensions and row shape before activation.
- Commit dataset records and active manifest atomically for a consistent release set; retain last-known-good on failure.
- Read back after transaction completion.
- Acknowledge release/dataset versions to Cloud only after successful commit and read-back. Notification receipt, download completion and cache commit are distinct states.
- Emit a versioned local event with changed dataset IDs and schema/version metadata.

Acceptance:
- Consumers never see a mixed or partially committed release as current.
- Cloud/device status distinguishes notified, downloading, verified, committed and acknowledged.
- Existing app features can continue reading valid old cache while new release is staged.

**Current evidence:** `moduleDataService.ts` uses the existing `retailos-module-data` IndexedDB store, `snapshots` object store and `dataset:` key prefix; shared commit uses a read-write transaction and emits `retailos:module-snapshots-updated`. Read-back verification exists in the current snapshot client. A server-side per-device acknowledgement contract was not demonstrated.

## SL-04 — Shared Cache Event & Feature Ownership

**Goal:** publish a reliable shared-data change contract while leaving business interpretation and recalculation with each Feature.

Required:
- Shared Cache exposes dataset read APIs and a versioned update event containing release ID and changed dataset IDs.
- Each Feature decides which datasets/fields it consumes, subscribes or reads at the appropriate lifecycle point, and determines whether its own outputs need recalculation.
- Each Feature owns its business formulas, processor compatibility, recompute policy, cache IDs, output persistence and Working State protection.
- The platform may provide lightweight contracts, event helpers and diagnostics; it must not impose a universal dependency registry, central business scheduler or recalculation engine.
- Adding a Feature must not require modifying a central list of all future business calculations.

Acceptance:
- A Shared Cache update is observable through a stable event/API contract.
- A Feature can update only its own affected outputs and leave unrelated Features untouched.
- Feature-specific business logic remains inside the Feature; no business computation moves into Cloud Worker.

**Current evidence:** `retailos:module-snapshots-updated` event and shared dataset read/write API exist. Feature-by-feature event subscriptions and output behavior must be source-traced; no central scheduler is required or claimed.

## SL-05 — Feature-owned Cache & Resumable Processing

**Goal:** each Feature owns its derived outputs and decides how to compute, persist, invalidate and resume them without coupling to other Features.

Required:
- A feature may own multiple caches for different purposes (e.g. display projection versus Stocktake working state); each has a stable cache ID and explicit semantics.
- Feature records enough source release/dataset version and processor/schema compatibility metadata to know whether its own output remains valid.
- Persist checkpoints only where a Feature's workload justifies resumability; do not introduce a generic job coordinator by default.
- Completed outputs remain reusable when another output owned by the same Feature fails.
- If source inputs or processor version change, the owning Feature decides which of its outputs are invalidated.
- Active employee Working State must not be treated as disposable derived cache or overwritten by Snapshot refresh.
- Use idempotent writes and explicit completion markers; presence of a partial record is not completion.

Acceptance:
- If 10 feature jobs are queued and 5 complete, restart continues at the first incomplete job.
- If one feature has 3 outputs and 2 are complete, only the incomplete output resumes.
- Old valid outputs remain available while replacements calculate, then switch atomically per output.
- Work is bounded by device capacity and does not block employee interaction.

**Current evidence:** `CachedModuleSnapshot` and feature-owned persistence exist. A platform-wide multi-output job coordinator is neither verified nor a target requirement. Audit and improve persistence within a Feature only when a concrete output requires it.

## SL-06 — Manifest Data Classes & Publication Policy

**Goal:** only datasets whose policy requires a refresh are advanced by a daily Snapshot.

Required classes:
- **Daily / scheduled Snapshot:** published when its source changes or scheduled ETL completes.
- **Stable reference / manual-only:** version advances only through explicit authorized manual publication.
- **Fixed-purpose / pinned:** remains bound to an approved workflow or calculation version until explicitly changed.
- **Feature-derived:** local output; never treated as a Cloud source dataset solely because it is persisted in IndexedDB.
- **Local working state:** employee/business workflow data with its own ownership, retention and sync policy; not part of a read-only Snapshot.

Manifest metadata should support dataset ID, data class, schema version, content version/checksum, dimensions/size, update policy, effective date where meaningful and compatibility constraints. Do not add speculative metadata that has no consumer or enforcement.

Acceptance:
- A daily release does not silently advance manual-only or pinned data.
- Manual publication is explicit, auditable and versioned.
- Existing five dataset IDs and payload formats remain backward-compatible during additive rollout.

**Current evidence:** current publisher/manifest handles five datasets and release metadata; per-dataset class, cadence, manual-only and pinned policy are not implemented. Current inventory does not prove which future datasets should be daily or manual; confirm at dataset onboarding.

## SL-07 — Performance, Deduplication & PCR-01 Acceptance

**Goal:** optimize measured device work and redundant data without weakening continuity.

Required:
- Measure compressed/uncompressed size, transfer time, IndexedDB write/read cost, CPU time, memory peak and per-feature output duplication on representative devices.
- Deduplicate/normalize shared intermediate data only when real overlap and measurable savings are established; do not force a generic data model over business-shaped outputs.
- Use bounded worker/task scheduling, priorities, backpressure and cancellation appropriate to hardware; do not assume Service Worker is a general compute runtime.
- Apply PCR-01 v1.1: all Snapshot transfer, validation, Shared Cache writes, dependency scheduling and Feature Cache computation are silent background work. No update/loading UI, sync toast/badge/banner/progress, employee acknowledgement or wait state. Keep last-known-good content available; atomically replace each completed output independently; do not reset unaffected regions or overwrite dirty/active Working State. UI warning is permitted only when a concrete business operation becomes unsafe/unavailable, and must describe the business impact rather than internal pipeline status.
- Treat low-end device performance and browser storage eviction as first-class acceptance concerns.

Acceptance:
- Snapshot refresh and feature calculations do not block scanning, navigation, input or active operations.
- Only changed dependencies cause recalculation.
- Duplicate payload/output costs are measured before selecting a normalization strategy.
- Browser/device QA is separate from CI and is not claimed without evidence.

**Current evidence:** PCR-01 defines non-blocking interaction, continuity and local-cache-first presentation. A unified measurement baseline for data transfer and feature processing is not established.

## Cross-phase invariants

- Cloud release state and device commit state are separate facts.
- Shared Cache source data and feature-owned derived/working data are separate ownership domains.
- A complete local cache can be stale; cache completeness never suppresses latest-release discovery.
- A device that was closed/offline reconciles against the durable latest manifest on startup/foreground.
- Latest release wins; obsolete intermediate releases need not all be downloaded.
- Last-known-good data remains usable until replacement is fully verified and committed.
- Verified transfer staging is retained/reused at dataset granularity when SL-02 is implemented; each completed Feature output is independently retained and reused.
- Snapshot refresh is not an application release and must not trigger app reload/build activation.
- All data lifecycle activity is silent background processing. No employee-facing update/loading/refresh UI is created for Snapshot sync or Feature Cache computation.
- PCR-01 owns presentation behavior; SL-01..SL-07 own data lifecycle correctness. The data system must comply with PCR-01 v1.1 without redefining it.
- Application Release Lifecycle is separately owned by `docs/ai-context/PWA_RUNTIME_RELEASE.md`; it updates app code/resources and may have its own explicit consent/progress/activation journey. Data Lifecycle must not reuse that journey or trigger it.
- Cross-domain compatibility is limited to version contracts: application build/processor/schema changes may invalidate affected Feature Cache outputs; a data release never stages or activates an application build.
- No broad polling, permanent WebSocket for Snapshot, central business scheduler, new database, queue, service or framework without evidence and an explicit design review.
- DEV and PROD are separate. Documentation does not authorize deployment or promotion.

## Boundary with Application Release Lifecycle

`docs/ai-context/PWA_RUNTIME_RELEASE.md` owns application shell, JS/CSS/WASM/assets, Service Worker candidate staging, user consent, activation and rollback. SL-01..SL-07 do not own or implement those mechanisms. Keep two independent release channels:

- **Application release:** user-visible release notes and explicit consent/progress/activation where required by the PWA contract.
- **Data release:** silent notification/discovery, background transfer, Shared Cache commit and feature recomputation; no employee-facing update/loading experience.

The only coupling is compatibility metadata: processor/build/schema versions can invalidate specific derived outputs. A data release must never activate the Service Worker, reload the PWA or clear application release caches; an application release must not clear business data. See PCR-01 v1.1 for the presentation contract of silent data work.

## Recommended dependency order

SL-01 and SL-03 define the Cloud-to-device release contract. SL-02 supplies transfer recovery. SL-04 and SL-05 define local consumer scheduling and output recovery. SL-06 introduces publication policy additively. SL-07 measures and optimizes the whole path.

Implement in vertical slices with contract tests; do not build all seven layers as one large rewrite.
