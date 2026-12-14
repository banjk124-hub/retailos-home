# RetailOS Processing Orchestration — Source Audit and Architecture Design

**Status:** Owner-directed architecture proposal; source audit completed at the documented baseline, implementation pending.
**Baseline inspected:** DEV main 06a81ae51d498cf66e0bae4f4a4d5f82dfb98507.
**Scope:** App-wide scheduling of CPU/memory execution work across current and future Features. This is not a business processor, data dependency engine, Snapshot transfer manager or UI state manager.

## 1. Problem and design intent

RetailOS currently has multiple independent features and app/session background consumers. As the number of features and simultaneous workflows grows, independent processors can compete for the same device CPU, memory and Main Thread. The target is one shared execution-mechanics layer that protects responsiveness and fairly allocates resources.

The orchestrator must decide **when, where and under what resource budget a task executes**. It must not decide **what the task means or how its business calculation works**.

## 2. Source audit — current baseline

| Area | Current source/evidence | Verified state |
|---|---|---|
| Shared Cache consumer lifecycle | src/features/data/sharedDatasetConsumer.ts | Common lifecycle helper: startup, relevant invalidation, authoritative IndexedDB reread, per-consumer serialization/coalescing, foreground/online/pageshow reconciliation and capped retry. No global queue, cross-feature priority or resource budget. |
| Snapshot release processing | src/features/data/snapshotReleaseRuntime.ts | Release-level processing is serialized and pending releases are drained after the active operation. This protects the release pipeline; it is not a general Feature task scheduler. |
| Seasonal processing | src/features/seasonal/data/seasonalCatalogSync.ts, seasonalCatalogCache.ts | Seasonal parses/normalizes rows and reconciles its own IndexedDB-derived cache in its Feature-owned consumer callback. Parsing/fingerprinting loops execute in the page runtime. |
| Hamper processing | src/features/seasonal/hamper/hamperCatalogSync.ts, hamperSnapshotDiff.ts, hamperLocalStore.ts | Hamper performs a synchronous row diff/projection and then commits its own Feature Cache. Its lifecycle/retry is separate from Seasonal. |
| Stocktake Import | src/features/stocktake-import/services/stocktakeImportParser.ts | Reads local XLSX via File.arrayBuffer(), dynamically imports JSZip, computes SHA-256 and parses OOXML in the browser. The feature owns conflict, merge and persistence semantics. Worker suitability has not been benchmarked. |
| Export | src/features/data/exportFormats.ts, feature export actions | JSZip/PptxGenJS are dynamically imported on export paths. Lazy loading reduces initial bundle cost but does not by itself move CPU work off Main Thread. |
| Scanner | docs/ai-context/SCANNER_ENGINE.md §16 | Production ZXing-C++ WASM decode/image preparation run on Main Thread. A previous Worker prototype was removed for insufficient production integration/transport/device parity evidence. Scanner has a latency-critical, separately governed runtime; do not migrate it automatically. |
| Browser Worker usage | Source search for dedicated new Worker(...) construction | No app-owned dedicated Web Worker runtime was found in the inspected source search. Service Worker, Cloudflare Worker and browser Worker are distinct technologies and must not be conflated. |
| Idle scheduling | Source search for requestIdleCallback / scheduler.postTask | No confirmed production usage found. Do not assume these APIs are available consistently across supported browsers. |

### Findings

- **ORCH-F01 — no shared execution scheduler:** app-level feature consumers exist, but scheduling is per consumer. There is no app-wide task queue, priority model or cross-feature concurrency budget.
- **ORCH-F02 — CPU work remains on Main Thread:** Seasonal parsing/fingerprinting and Hamper diff are synchronous in their reconciliation callbacks. Stocktake Import performs browser-side OOXML parsing. Scanner decode/image preparation is Main Thread and has a separate hard latency contract.
- **ORCH-F03 — lifecycle helper is not an execution scheduler:** sharedDatasetConsumer owns invalidation and lifecycle mechanics, not Worker dispatch or CPU allocation. Keep this distinction.
- **ORCH-F04 — lazy import is not off-thread execution:** JSZip/PptxGenJS chunk splitting improves startup/bundle behavior but does not guarantee non-blocking computation after the action begins.
- **ORCH-F05 — no workload baseline yet:** repository source proves execution location and ownership but does not quantify task duration, long tasks, memory peaks, queue contention or device-specific impact. A scheduler policy cannot be finalized from source inspection alone.

## 3. Responsibility boundary

### Orchestrator owns

- Task admission and bounded queueing.
- Priority and foreground relevance.
- Fairness/aging to prevent background starvation.
- Bounded concurrency and device resource budgets.
- Main Thread execution budget and cooperative-yield scheduling for work that remains on the page thread.
- Worker pool/adapter lifecycle for Worker-compatible tasks.
- Task cancellation, backpressure and safe coalescing of superseded work.
- Failure isolation, bounded retry/recovery mechanics and queue/execution diagnostics.
- Task lifecycle and app/session shutdown behavior.

### Feature owns

- Dataset and input selection.
- Input validation semantics and quarantine reasons.
- Business rules, parsing meaning, calculations and projection.
- Feature Cache schema, source/processor identity and commit validation.
- Working State and business conflict resolution.
- Action-specific readiness and user-facing response.

The task descriptor may declare execution hints (owner, task key, priority, foreground affinity, estimated cost/memory, cancellation signal, Worker compatibility and safe coalescing key). Those are scheduling metadata, not a declaration of business semantics. A Feature may bypass the orchestrator for a proven latency-critical path or use its own mechanism when a documented constraint justifies it; shared scheduling is the default capability, not a mandate to move every instruction into a Worker.

## 4. Relationship to existing systems

~~~text
Shared Cache / local source commit
          |
          v
Feature lifecycle consumer
  - startup / invalidation / reread
  - source identity comparison
  - decide whether Feature work is needed
          |
          v
Feature-owned task submission
  - task key / priority / resource hints
          |
          v
App Processing Orchestrator
  - queue / priority / fairness
  - concurrency and device budget
  - Main Thread slice OR Worker adapter
          |
          v
Feature-owned processor
  - transform / business calculation
  - validate result against current source identity
  - atomic Feature Cache commit
          |
          v
Feature event / PCR-01 / ED presentation
~~~

**Important:** sharedDatasetConsumer remains responsible for invalidation and reconciliation lifecycle. The orchestrator schedules compute work after the Feature determines it is needed. The Feature remains responsible for stale-result validation and commit. These are separate layers and must not be collapsed.

## 5. Proposed execution model

### 5.1 Task classes

Use a small number of scheduling classes rather than feature-specific hard-coded queues:

1. **Foreground-critical:** required to make the currently opened feature's requested operation usable. Highest priority, but still subject to a small time/resource budget.
2. **Foreground-supporting:** work that improves the currently open view but is not required for immediate interaction.
3. **Background-maintenance:** app/session cache preparation, diagnostics compaction and non-urgent derived work.
4. **Opportunistic:** precomputation or low-priority work that can wait until device conditions are favorable.

A Feature supplies the class/affinity; the orchestrator may promote or defer within policy based on current app visibility and measured load. Foreground priority must not starve other work indefinitely; use queue aging/fairness.

### 5.2 Main Thread policy

- Keep React rendering, input, navigation, camera presentation and other latency-sensitive interactions responsive.
- Lightweight work may execute on Main Thread when measured cost is below a documented budget.
- Larger work that remains on Main Thread must be chunked and cooperatively yield between slices. Do not rely on one long synchronous callback and then add a spinner.
- Scheduling APIs are adapters, not assumptions. Prefer a portable baseline and feature-detect optional scheduler.postTask, isInputPending or idle callbacks only after browser support and measured benefit are established.
- Do not use microtask-only yielding as a responsiveness strategy: a continuous microtask chain can starve rendering/input tasks.
- Keep worker message handlers short; return progress only to internal orchestration/diagnostics, not technical progress UI for employees.

### 5.3 Worker policy

- Use dedicated Web Workers for CPU-heavy tasks that can be isolated from DOM/UI state and expressed through serializable input/output messages.
- Use transferable ArrayBuffer/ImageBitmap where appropriate to avoid expensive copies; define ownership and disposal explicitly.
- Bound Worker count and in-flight memory; never create one Worker per row/task.
- Use task IDs, source identity, processor version, cancellation and stale-result checks in the message protocol.
- Worker failure/unsupported capability falls back only where the Main Thread implementation is safe within a cooperative budget. If no safe fallback exists, the Feature must report its task as unavailable/degraded without corrupting last-known-good state.
- Do not move IndexedDB commit ownership or business conflict decisions into a generic worker runtime by default. Worker computes; Feature validates and commits.
- Scanner is excluded from automatic migration until a separate scanner-specific benchmark and architecture decision reopens its Worker contract.

### 5.4 Load-aware dispatch

Use observable hints, not fictitious precise CPU telemetry:

- navigator.hardwareConcurrency and navigator.deviceMemory when supported, treated as coarse hints only.
- Current visibility/foreground Feature and queue depth.
- Measured task duration, cancellation rate, Worker startup/transfer overhead and Main Thread long-task observations where supported.
- Memory estimates declared by tasks and actual high-water marks observed in tests/dev diagnostics.
- User input latency / render responsiveness measured through browser performance instrumentation.

Start with conservative static caps and priority classes. Add adaptive policies only when representative device measurements prove they improve latency without starvation or excessive Worker memory. Do not make correctness depend on deviceMemory, Long Tasks API or experimental scheduling APIs.

## 6. Proposed contract shape (conceptual, not source API)

~~~ts
type ProcessingTask = {
  taskId: string;
  owner: string;
  key: string;
  priority: 'foreground-critical' | 'foreground-supporting' | 'background-maintenance' | 'opportunistic';
  estimatedCost?: 'small' | 'medium' | 'large';
  estimatedMemoryBytes?: number;
  execution: 'main-thread' | 'worker-preferred' | 'worker-required';
  coalesceKey?: string;
  inputIdentity: string;
  runMainThread?: (context: TaskContext) => Promise<unknown>;
  workerJob?: { type: string; payload: unknown };
  validateAndCommit: (result: unknown, inputIdentity: string) => Promise<void>;
};
~~~

This is an illustrative boundary only. The final API must be derived from actual task inventory and serialization constraints. In particular, callbacks are not transferable to Workers; the adapter must use a registered message protocol for Worker jobs. The Feature owns validation/commit, and the orchestrator must reject cancelled or superseded results before allowing the Feature callback to commit.

## 7. Required audit and design validation before implementation

1. Inventory app/session background tasks, user-triggered CPU tasks and current serialization/coalescing guards.
2. Measure representative tasks on mid-range and low-end supported devices: duration, p50/p95, long tasks, input delay, memory and Worker transfer overhead.
3. Identify task payload size, structured-clone cost, transferable candidates and whether computation can be split from IndexedDB/DOM access.
4. Establish baseline task classes and priority/fairness policy.
5. Select the smallest viable architecture: one app-scoped orchestrator service plus worker adapter(s), not a generic distributed job system.
6. Define cancellation, supersession, app/session shutdown, Worker crash and fallback behavior.
7. Add deterministic unit tests for ordering/fairness/bounds/cancellation and browser tests for Main Thread responsiveness and Worker recovery.
8. Re-evaluate each Feature individually; do not move every processor at once.

## 8. Acceptance criteria

- A foreground task can be promoted without duplicating the same work already queued.
- Background work yields to foreground work but cannot starve indefinitely.
- Global concurrency and in-flight memory remain within tested caps.
- A long CPU task cannot monopolize Main Thread without yielding or Worker dispatch.
- A Worker crash/cancelled/stale result cannot overwrite a newer Feature Cache.
- App/session stop cancels or safely detaches queued/running work.
- Worker unsupported/failed paths preserve correctness and last-known-good.
- Existing sharedDatasetConsumer semantics and Snapshot transfer/release contracts remain intact.
- Scanner, PWA Service Worker and Cloudflare Worker contracts remain untouched unless separately reviewed.
- CI, representative browser benchmarks and physical-device acceptance are reported separately.

## 9. Decision gates

This document is a design proposal, not implementation authorization for all consumers. First implement the generic orchestration contract and a bounded pilot with one measured CPU-heavy Feature processor. Keep the processor's business behavior unchanged. Expand only after exact-head CI, browser responsiveness tests and device evidence show a net benefit.
