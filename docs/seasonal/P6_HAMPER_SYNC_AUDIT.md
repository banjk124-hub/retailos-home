# P6 — Hamper Snapshot Sync Audit

**Status:** Source audit completed against `main`; targeted regression coverage is included in CI #3625. Authenticated real-device acceptance remains open.
**Baseline:** `main` at `5ef640534480a273990917f4eb1e434994893e17` (P4 merge PR #352).
**CI:** RetailOS CI run #3625 — SUCCESS, including local-equivalent preflight and the Data Platform IndexedDB/recovery runtime suite.
**Scope:** Snapshot-derived product catalog synchronization only. This is not the employee temporary-basket multi-device synchronization workstream.

## 1. Question being closed

The reported failure was that Hamper continued to use the TỒN GIÁ catalog from snapshot day 11 after day 13 had been committed. The audit follows the full source-to-workspace path and checks whether a newer committed source can be detected, normalized, projected, persisted and reflected in an active Hamper workspace without destroying last-known-good data or employee edits.

## 2. Current source path

```text
Snapshot release
  → Data Platform Shared Local Cache (authoritative committed source)
  → app/session-scoped Shared Dataset Consumer
  → Seasonal Shared Derived Cache (normalized, row-preserving rows)
  → Hamper Feature Cache (price/search projection)
  → active Hamper workspace (re-read committed Feature Cache)
```

Responsibilities are deliberately separated:

- **Data Platform** verifies and commits source datasets, then emits committed-dataset invalidation signals. It does not parse Hamper pricing or own Hamper calculations.
- **Seasonal processor** normalizes the shared `ton-gia` rows, preserves source-row multiplicity and reconciles its own derived IndexedDB cache.
- **Hamper** consumes normalized Seasonal rows, interprets `GIÁ BÁN HIỂN THỊ`, derives stock/price/search data and owns its Feature Cache.
- **Hamper Working State** remains a separate employee-scoped local record. Snapshot refresh does not replace the employee's draft, quantities or intent.
- **Supabase Realtime** is not part of the product snapshot refresh path. It remains reserved for committed saved-Hamper mutations.

The authenticated App runtime starts both Seasonal and Hamper consumers independently of whether the Hamper route is mounted. The Hamper route requests a local `ton-gia` reconciliation when it becomes active.

## 3. Findings

| Boundary | Source finding | Result |
|---|---|---|
| Source identity | Seasonal compares release ID, snapshot date, Shared Cache `cachedAt` and `commitId` (legacy fallback), source schema and processor version. | Same release/date with a new source commit is treated as new input. |
| Missed invalidation | Shared Dataset Consumer rereads authoritative IndexedDB on startup, committed-data events, explicit feature-entry requests, visibility/pageshow and online recovery. | Event loss does not permanently strand a stale Feature Cache; no periodic polling is used. |
| Source normalization | Seasonal parser preserves every non-empty source row and all 11 original cells. | Duplicate GOLDCODE rows are not dropped or merged. |
| Row identity | A single current GOLDCODE row uses GOLDCODE; multiple rows require a unique GOLDCODE + BARCODE pair. Collisions remain explicitly ambiguous. | No arbitrary row selection when source identity is insufficient. |
| Derived commit | Seasonal uses row-level fingerprints, atomic IndexedDB reconciliation, metadata/read-back validation and row-set fingerprint verification. | Invalid or partial derived output is not returned as a valid catalog. |
| Hamper projection | Hamper compares Seasonal source identity and its own processor version before rebuilding its price/search projection. | Unchanged inputs skip redundant Feature Cache writes; changed source commits rebuild the projection. |
| Failure handling | Seasonal and Hamper retain last-known-good Feature Cache on parse/storage failure and retry through bounded lifecycle policies. | A failed refresh does not replace valid prior data. |
| Active view | Hamper emits a feature-cache-updated invalidation after a valid projection commit; the active workspace rereads the committed local Feature Cache. | Presentation is driven by committed local state, not raw event payloads. |
| Employee draft | Catalog, Working State and committed shared-Hamper cache have independent persistence paths. | Catalog refresh does not act as a draft synchronization or replacement operation. |

## 4. Historical cause and correction trail

The earlier code path had two relevant failure modes:

1. The source parser rejected duplicate GOLDCODE groups. This was a material failure mode for a source contract that preserves independent rows; the current Seasonal parser now preserves those rows and classifies identity by current multiplicity. P0/P1/P2 changes were merged in PRs #347, #348 and #349. The exact day-13 source file has not yet been compared in this audit, so this finding must not be read as proof that duplicate rows caused the specific incident.
2. A Feature Cache could remain stale when its consumer was tied to a mounted route or when a source replacement was missed without a new release event. PRs #343–#346 moved reconciliation to the authenticated App runtime, added persisted source commit identity and lifecycle-driven recovery, and removed periodic polling. PR #350 added the shared Seasonal Derived Cache. PR #352 added Home diagnostics/status ownership.

These corrections explain the code-level risks and their current mitigations. They do **not**, by themselves, prove which condition caused the specific day-11/day-13 incident on a particular device. That requires the exact two source snapshots and the affected device's local source/processor metadata.

## 5. Regression coverage present on main

The following tests are included in `playwright.data.config.ts` and run by `npm run test:data-platform`:

- **HAM-10** — existing Shared Cache bootstrap and same-release/same-date source commit replacement; verifies that a changed source commit updates the Hamper Feature Cache and unchanged identity skips a redundant write.
- **HAM-11** — malformed source parse followed by bounded retry and recovery when valid source data becomes available.
- **HAM-12** — first snapshot initializes a catalog on an empty local install.
- **HAM-13** — sibling tabs observe a committed Feature Cache update and refresh the active workspace.
- **HAM-14** — eventless Shared Cache replacement is recovered by explicit feature-entry reconciliation without polling.
- **SEASONAL-01** — duplicate row preservation, conditional identity, incremental insert/update/delete, idempotency and cache-integrity recovery.

CI #3625 completed successfully. Its Data Platform IndexedDB/recovery runtime job passed, and its preflight passed the Seasonal source/runtime contract checks. This is CI evidence, not proof of authenticated two-device or physical-device acceptance.

## 6. Boundaries and non-goals

- P6 does not add a Cloudflare, R2, Supabase table, RPC or Realtime channel for snapshot catalog refresh.
- P6 does not introduce a central Feature scheduler or periodic polling.
- P6 does not synchronize an uncommitted temporary basket between devices. Working State remains employee-scoped and local to the device in the current implementation.
- If temporary-basket synchronization is implemented later, its audience must be limited to the same authenticated employee; it must not reuse the store-wide finalized-Hamper Broadcast audience.
- Snapshot processing is app/session-runtime work. A browser does not guarantee JavaScript execution after the PWA is fully closed or force-stopped; the durable transfer/reconciliation path catches up on the next authenticated app start.

## 7. Remaining acceptance gates

1. Reproduce the reported incident using the exact day-11 and day-13 `ton-gia` snapshots; compare row counts, duplicate groups, release/date, source `commitId`/`cachedAt`, schema version and Seasonal/Hamper processor metadata.
2. On an authenticated DEV device, confirm the local Shared Cache contains day 13, Seasonal metadata advances to that source commit, and Hamper Feature Cache advances to the same source identity.
3. Verify the active workspace updates price/stock consequences while preserving an edited draft and its quantities.
4. Verify offline → online and app background → foreground recovery on a real device.
5. Verify a second device receives the same committed snapshot through its own local snapshot pipeline; this is distinct from synchronizing a temporary basket.
6. Record mobile, tablet and desktop experience acceptance separately under ED/PCR-01. CI/source inspection is not physical-device evidence.

## 8. P6 verdict

**Source architecture and regression coverage: PASS.** No additional code change is justified by the source audit alone; the relevant mechanisms and regression tests already exist on `main`.

**Incident-level and real-device acceptance: OPEN.** Do not mark the day-11/day-13 incident operationally closed until the exact snapshots and affected-device metadata are compared and the real-device checks above are recorded.
