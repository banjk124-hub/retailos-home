# RetailOS PWA runtime and user-approved release architecture

**Status note (2026-11-30):** The detailed release/runtime contract below is retained as the PWA release authority. The original status snapshot dated 2026-11-16 is historical and must not be used to infer the current branch, PR, deployment or runtime state. Reconcile implementation details against current source during SRC-A and verify live GitHub release/deployment state before operational action. Physical-device acceptance remains separate; no production-account/Cloudflare promotion is implied.

This remains the canonical source of truth for every future application release and deployment. Prior consent-gated runtime and CI notes below are historical implementation evidence; do not treat old branch/PR status statements as current state.

**Historical baseline:** Runtime implementation was present on branch `feat/pwa-consent-gated-release-runtime`, based on `main` after PR #119. PR #120 was closed as superseded and its documentation contract is incorporated here. CI #1126 exposed an early Vite plugin-ordering failure; `enforce: 'post'` made the final HTML available. CI #1162 then exposed a second issue: emitted chunk bytes still changed after the manifest hook (HomeScreen size mismatch). The branch now uses `generateBundle: { order: 'post', handler }` so hashes are computed after all output hooks, with a regression assertion. RetailOS CI #1184 passed on final PR head `1212b8f73b21e699bff053cfc3b8a1ee48652aa7`, including preflight, TypeScript, production/Pages builds, manifest byte/hash parity, worker runtime, platform contract, main-only production deploy guard and bundle comparison. At that historical point, PR review and physical Android/iOS/Desktop acceptance remained pending. The current status is stated at the top of this document.

## 1. Product contract

RetailOS has two independent lifecycle domains:

1. **Application Release Lifecycle:** application shell, UI/UX, components, modules, business logic, runtime libraries, workers, WASM, fonts, icons, images and every resource required to run the application.
2. **Data Lifecycle:** lookup data, snapshots, operational records, calculated/derived data, IndexedDB content and data refresh/recalculation.

A new capability, module, UI/UX behavior, runtime dependency or new mechanism that changes how data is processed is an application change. New records, refreshed snapshots, lookup results and recalculation using existing application logic are data changes.

**Data-only activity must never trigger an application release, Service Worker activation, application reload or release-cache cleanup.** Application deployment must not clear or rewrite business data.

## 1.1. Boundary with Data Lifecycle

This document owns **Application Release Lifecycle only**: application build/resources, Service Worker candidate, release notes, user consent, staging, activation and rollback.

The separate Data Lifecycle is owned by [docs/retailos-data/](../retailos-data/README.md), with SL-01–SL-07 in LIFECYCLE.md. Snapshot delivery, Shared Cache commits and Feature Cache recomputation are silent background operations. They must not display application-update prompts, download progress, activation controls or employee-facing loading/update indicators.

The two lifecycles coordinate only through compatibility metadata such as application build, processor and data schema versions. A data release must never activate/reload the PWA or clear application release caches. An application release must not clear Shared Cache or employee Working State. PCR-01 v1.1 governs the silent presentation of data work; this document's consent/progress journey applies only to application resources.

## 2. Required update experience

The required user journey is:

1. **Discover:** detect a newer build. Fetch only small release metadata; do not fetch candidate JS/CSS/WASM/media/module payload.
2. **Explain:** display current and candidate version, release title/summary, new capabilities/modules, UI/UX changes, fixes, compatibility notes, operational warnings and estimated payload size.
3. **Ask once:** user explicitly approves download or defers. Deferring keeps the active release selected and usable.
4. **Stage:** after approval, download every required application resource into isolated candidate caches. Show progress by bytes and resource count.
5. **Verify:** verify response status, exact byte size, SHA-256 and manifest completeness; read every cache write back and verify its bytes and root navigation alias before persisting the staged marker. Revalidate staged bytes from cache immediately before activation, without requiring network access. A partial/corrupt/evicted candidate cannot activate.
6. **Wait for safe handoff and explicit activation confirmation:** successful staging never activates by itself. Keep the old release active until all business blockers clear; then show a centered confirmation. Only the employee's explicit `Xác nhận cập nhật` action may send `ACTIVATE_RELEASE`. `Để sau` persists and leaves the old release active, including after restart.
7. **Boot health:** the new app reports healthy startup for its exact build ID only after the primary route has committed (login surface) or HomeScreen has mounted. The update prompt must not acknowledge boot health merely because it mounted; otherwise lazy Home failures could prematurely clear the last-known-good rollback release.
8. **Rollback:** if boot health fails, restore the last-known-good shell and matching assets. Never touch business data.

The active release remains available while a candidate is discovered, deferred, downloaded or rejected. If the download fails or connectivity is lost, only the candidate's partial caches are removed.

## 3. Release discovery and consent boundary

The browser downloads a changed Service Worker control script as part of its update mechanism. That script is control-plane code, not the application payload. For an update, its `install` event must complete without downloading the candidate runtime.

Current implementation:

- A first installation (no active Service Worker) stages its initial shell/runtime so the first installation can become offline-capable.
- An update installation detects an existing `self.registration.active` and does **not** stage the candidate payload.
- The new worker becomes waiting while the old worker continues serving the selected release.
- The active app asks the waiting worker for `GET_RELEASE_INFO`. The candidate worker fetches only `release-manifest.json?build=<BUILD_ID>`, validates it and returns the manifest.
- The UI displays the exact manifest notes and estimated size. No candidate application resource is fetched before the user selects **Tải và cập nhật**.
- Deferring is persisted per device and candidate `BUILD_ID`; it survives reload/reopen and moves the candidate to Settings → Update Center. The old release remains active. Do not redisplay the same optional candidate as a foreground modal on every launch.

Do not move precache back into the update `install` event. Do not assume that moving `skipWaiting()` or changing the React prompt alone establishes consent.

### One-time migration bridge

Devices currently running the PR #119 client do not yet understand `GET_RELEASE_INFO` or `STAGE_RELEASE`. For the first rollout only, the new worker treats that old client's explicit `SKIP_WAITING` action as consent to stage the candidate, then activates after staging. The legacy client cannot display the new release notes or byte progress because its UI predates this protocol. This is a one-time compatibility bridge; after the device has loaded this release, subsequent updates use the complete consent/release-notes/progress flow.

If a legacy-bridge download fails, the old release and its data remain intact. Since the old UI cannot display the new stage-failure message, reload the old app to re-open the update action and retry. Do not clear browser storage.

## 4. Build-bound release manifest and notes

Every application build publishes `release-manifest.json`, generated by `vite.config.ts` from the exact output bundle and `release-notes.json`. The `retailos-pwa-artifacts` plugin must use Vite's `enforce: 'post'` ordering and declare `generateBundle` as `{ order: 'post', handler }`, so it runs after Vite's HTML/build plugins and every other Rollup `generateBundle` hook has finalized emitted bytes. The manifest must be hashed from those final bundle assets, not earlier chunk source. Keep the explicit fail-closed check for the final HTML asset; never substitute source HTML or silently omit it. Regression assertions in `scripts/test-pwa-cache-policy.mjs` protect both plugin and hook ordering.

Use SemVer for the user-facing version: patch for fixes, minor for backward-compatible features/modules and major for breaking application/data contracts. Keep `package.json`, `package-lock.json` and `release-notes.json` versions identical; the build and preflight must fail on mismatch.

Manifest fields include:

- `schemaVersion`, immutable `buildId`, Vite `base`, `publishedAt`, user-facing `version`;
- `title`, `summary`, `sections`, `compatibility` and `warnings`;
- `resources[]`: relative `path`, cache class (`shell` or `assets`), exact byte `size` and SHA-256 digest.

The inventory includes:
- `index.html`, `manifest.webmanifest` and `icon.svg` as shell resources;
- all emitted Vite chunks/assets, CSS, imported images/fonts and WASM;
- all files recursively under `public/` except source maps and the three shell resources.

The ZXing `zxing_reader-*.wasm` binary is a required resource. Lazy module evaluation is allowed; lazy first-time network downloading after activation is not.

`release-notes.json` is the human-authored source for the candidate notes. Its `version` must match `package.json` and `package-lock.json`; the build-policy regression checks this. Every user-visible release must update the notes. If a change has no user-visible impact, state that explicitly rather than reusing stale feature claims.

Missing/mismatched metadata, duplicate paths, missing resources, invalid hashes or incomplete shell inventory fail closed before staging.

## 5. Candidate staging and integrity

The maintained worker source is `src/sw/service-worker.template.js`. Never edit generated `dist/sw.js` directly.

- Candidate caches are isolated by build ID: `retailos-pwa-shell-<BUILD_ID>` and `retailos-pwa-assets-<BUILD_ID>`.
- The waiting worker handles `STAGE_RELEASE` only after explicit consent.
- Resources are downloaded in sequential batches of two to cap concurrent network/body-buffer memory on low-end devices. Before starting, the worker checks `navigator.storage.estimate()` where available and requires approximately 10% headroom beyond the candidate size so the old release can remain cached. The estimate is advisory; Cache API writes remain authoritative.
- Each response must be successful and non-opaque; the worker checks exact byte length and SHA-256 before writing it to the candidate cache.
- Shell and asset resources are written only to their intended release caches. The root navigation alias is created from the verified `index.html`.
- The worker verifies every expected cache entry and writes a staged-release marker only after all resources are present.
- The active worker continues to serve only the active release while staging runs.
- On network, quota, response, size, digest or cache failure, the worker removes only the candidate shell/assets and staged marker. The active release is not changed.
- If a user closes/reloads the app while the same waiting worker is still staging, the new page joins the in-progress stage, receives current progress and does not start a duplicate download. Progress/completion/failure are broadcast to RetailOS clients.
- If the worker is terminated before staging completes, the active release remains untouched. Partial candidate caches are cleaned on the next explicit retry; the user may need to approve that retry again.
- If a user closes the app after successful staging, the staged marker survives. On the next app launch, `GET_RELEASE_INFO` reports `staged: true`; the UI restores the pending staged candidate and waits for explicit activation confirmation. It must not activate merely because the app reopened.

The manifest itself is small control-plane metadata and is fetched with a build-specific query to avoid stale HTTP cache responses. It is not part of business-data storage or the immutable runtime asset cache.

### 5.1 Delta-aware staging and network-byte accounting

Before staging, the waiting worker reads the active release's shell/assets caches and compares each candidate manifest resource by its canonical app URL, exact byte length and SHA-256 digest.

- A previous response is reusable only when it exists, is a successful non-opaque response and its bytes match both manifest size and SHA-256. Path equality alone is never sufficient.
- Verified matches are copied into the new build-specific cache without a network request. Missing, changed, unreadable or corrupt resources are fetched and verified normally.
- Resources removed from the new manifest are not copied. The new candidate cache is still complete and contains exactly the resources required by its manifest, plus the shell root alias.
- `downloadBytes` / progress `totalBytes` count only bytes fetched over the network. `reusedBytes` reports verified bytes copied from the active release; `totalReleaseBytes` reports the complete candidate footprint. Resource-count progress includes both reused and downloaded resources.
- `GET_RELEASE_INFO` returns this estimate after reading and hashing active cached resources; it still fetches only the small release manifest over the network. The Update Center labels the estimate as network download size and separately identifies reused and total release bytes.
- Storage headroom is still checked against the complete candidate size, not the delta: release-specific caches duplicate reused responses while preserving the active release for rollback. A small network delta does not imply a small temporary storage requirement.
- First install has no active release to reuse and therefore downloads the complete initial payload. If the active cache is missing or any resource fails verification, that resource is downloaded. If every resource matches, network payload download is zero; cache copy, read-back verification and explicit safe activation still occur.

### 5.2 Runtime hardening — bounded memory and byte-accurate progress

- `buildDownloadPlan()` verifies one previous-cache resource at a time and retains only manifest resource records, not an in-memory response body for every reusable resource.
- After explicit consent, staging re-reads and verifies each reusable cache entry one at a time before copying it into the candidate cache. If an entry was evicted or corrupted after discovery, it becomes a network download and its expected bytes are added to the live denominator.
- Network response bodies are read as streams. One branch writes to the candidate Cache API; the verification branch counts received payload bytes and computes SHA-256. Progress is emitted during large-resource transfer, throttled to a 256 KiB / 150 ms cadence and forced at resource boundaries. The visible download percentage is floored and capped at 99% until cache read-back verification succeeds and the worker emits RELEASE_STAGED.
- `bytesDownloaded` is received network response-body bytes; `totalBytes` is the expected payload size of resources actually fetched; `reusedBytes` counts verified cache copies; `totalReleaseBytes` is the sum of every resource in the new manifest.
- The new-release footprint includes every resource retained by the candidate build. Files removed from the old manifest are absent from the candidate and are not counted. Storage headroom remains based on the complete new-release footprint because the active release remains available for rollback.
- A resource with wrong byte length or SHA-256 is removed from the candidate cache and staging fails closed. The old active release and business-data stores remain untouched.

The release UI labels these quantities separately and shows network progress from received bytes, not only after each file completes. If all candidate resources are reused, the network denominator is zero and resource-count progress is used. If a cache entry becomes invalid after discovery, the UI updates the reused/download estimate to match the actual staging decision.

The existing boot-health contract was audited: `App.tsx` reports the login surface after its primary effect, or passes the health callback to `HomeScreen`; `HomeScreen` reports after mounting. `PwaUpdatePrompt` does not report boot health. `AppErrorBoundary` reports a matching build failure only before healthy boot. This boundary remains unchanged.

## 6. Safe handoff and explicit activation confirmation

After `RELEASE_STAGED`, the UI records the candidate as staged and waits. It must not call `ACTIVATE_RELEASE` automatically, including on app restart or when blockers clear. A separate explicit activation confirmation is required after the business-safety registry reports no blocker.

The shared `updateSafety.ts` registry supports module-owned blockers. Current integrations cover:

- **Camera platform:** the shared camera lease service blocks while a camera request is pending or any live camera lease exists. This covers Home and Stocktake scanner sessions, including permission/acquisition before the video element mounts.
- **Stocktake:** blocks while a read/write operation is busy, scanner is open, a zone confirmation is pending, or barcode/zone/entry edits remain in progress.
- **Stocktake Import:** blocks during import/save/export/history operations, active row editing, dirty zones, pending import conflict review, unsaved history or confirmation dialogs.
- **Application transitions:** blocks while login/home identity transitions or logout/data cleanup are running.
- **Module data lifecycle:** blocks while Apps Script manifest/snapshot synchronization or IndexedDB module-data cleanup is in progress; this defers activation but never couples data refresh to app release.
- **Push setup:** blocks while browser notification permission, Service Worker readiness, Push subscription or subscription registration is in progress.
- **Generic interaction guard:** tracks dirty native form fields, active text editing/contenteditable surfaces and pending file selections. Async forms call `markPwaUpdateFormSaved(form)` only after successful persistence; auto-saved fields/forms may opt out with `data-retailos-update-safe`.

Modules with non-DOM unsaved state must register a blocker and call `notifyPwaUpdateSafetyChanged()` whenever their safe/unsafe state changes. Do not rely only on DOM inspection for future modules.

The worker separately checks all same-origin clients within the RetailOS base path. Another open RetailOS tab/window blocks takeover. The UI shows the reason and retries when the current tab regains focus/visibility or a module signals that its operation is safe. Do not forcibly close another tab or silently discard its state.

Once safe and single-client, the app sends `ACTIVATE_RELEASE`; the worker confirms the staged marker and calls `skipWaiting()`. The controller change triggers one reload.

## 7. Boot health and rollback

Activation does not immediately delete the previous release.

- The worker records the previous active release before selecting the new build.
- `PwaUpdatePrompt` reports `APP_BOOT_OK` with the exact build ID after the app root mounts.
- `AppErrorBoundary` reports `APP_BOOT_FAILED` only before root health is established.
- The HTML bootstrap watchdog reports failure if healthy startup is not observed within 30 seconds.
- A matching new-build health report permits cleanup of old release caches and obsolete previous/staged markers, but retains the active-release pointer for the next update.
- A matching new-build failure selects the recorded previous release, removes the failed candidate caches and navigates the client back to the old cached shell.
- A rolled-back app reporting healthy cannot mark the failed new build healthy or delete its own caches.
- If no previous release exists, the worker reports `UPDATE_ROLLBACK_UNAVAILABLE`; never claim rollback succeeded.

Rollback protects the application release only. It must not delete, migrate or rewrite IndexedDB, authentication/session state, Stocktake history, Stocktake Import history or business snapshots.

## 8. Data lifecycle boundary

- Do not put API responses, user-specific records, lookup data, snapshots or calculated business records in immutable release asset caches.
- Do not increment `BUILD_ID` for snapshot refresh, lookup refresh or recalculation using existing application logic.
- Do not stage/activate an application release, reload the page or clear release caches for data-only updates.
- Preserve IndexedDB/local persistence, offline records, authentication/session semantics and explicit-save behavior across releases.
- A new calculation engine, processing mechanism, feature, module or schema-aware capability is an application change and must ship through the release process.
- If a release requires a data-schema migration, declare a versioned migration and compatibility/rollback plan.



### 8.1 Snapshot delivery and feature-cache lifecycle authority

The detailed business-data lifecycle is owned by [`docs/retailos-data/`](../retailos-data/README.md), especially `SYSTEM.md`, `LIFECYCLE.md`, `DATA_MAP.md` and `OPERATIONS.md`. That domain tree is authoritative for Cloud release notification, short-lived device delivery, Shared Cache commit/acknowledgement, feature dependency scheduling, derived-cache ownership, resumability and manual/stable datasets.

Keep these lifecycle domains separate:
- Application shell/runtime release: this document's consent, staging, activation and rollback rules.
- Cloud-to-device Snapshot delivery: immutable data release, notification/discovery, verification and Shared Cache acknowledgement.
- Feature processing: local dependency-driven calculations and feature-owned output caches.

A data Snapshot update must not be treated as an application release. A complete local cache may still be stale; cache completeness alone is not evidence that the Cloud has no newer release. A permanently open WebSocket is not required, but devices must discover the latest committed release through a notification or a short foreground check. See `docs/retailos-data/LIFECYCLE.md` for the verified baseline and remaining implementation gaps.

## 9. Automated regression coverage

The following scripts are part of `npm run preflight`:

- `scripts/test-pwa-cache-policy.mjs`: manifest, SHA-256 inventory, WASM presence, consent boundary, release notes/version parity, app-wide blockers and data lifecycle separation.
- `scripts/test-pwa-worker-runtime.mjs`: no payload download on update install, metadata-only discovery, consent-gated staging, progress, complete cache verification, retry cleanup, multi-window handoff, staged-resume, legacy bridge, offline rollback and first-install behavior.
- `scripts/test-pwa-platform-compatibility.mjs`: GitHub Pages base path, iOS safe areas, responsive update UI, reduced motion and inline camera compatibility.

The automated release gate passed in RetailOS CI #1184 on final PR head `1212b8f73b21e699bff053cfc3b8a1ee48652aa7`: `npm run preflight`, TypeScript, production build, GitHub Pages build, manifest byte/hash parity, worker runtime, platform contract and bundle baseline comparison. Source-contract/VM tests do not prove actual browser storage behavior or physical device acceptance.

## 10. Physical release acceptance

| Platform | Required checks |
|---|---|
| Android Chrome tab + installed PWA | First install; defer without payload download; approve and observe progress; close/reopen during staging; interrupt network; open every module offline; scanner/WASM offline; safe handoff; rollback |
| iOS Safari + Home Screen PWA | Same consent/progress/resume/offline/rollback checks; camera lease guard; safe-area prompt; no unexpected reload |
| Desktop Chrome/Edge | Fresh install, defer/approve, multiple windows, complete offline payload, storage quota pressure and rollback |
| Low-end Android | Bounded download concurrency, memory/storage pressure, background/foreground during staging, no partial activation |

Record build IDs, device model, OS, browser version, install mode, network state, payload size, consent action, progress/failure behavior, offline result and rollback outcome. CI/VM tests do not establish physical-device acceptance.

## 11. Mandatory change-control and deployment rules

For every future RetailOS code change, module addition, UI/UX change, runtime dependency, build configuration change or deployment:

1. Read this document before implementation and release/deploy work.
2. Classify the work as Application Lifecycle, Data Lifecycle or both.
3. If it adds or changes application capability/runtime resources, include them in the release manifest and update `release-notes.json`.
4. Keep the active release usable while the candidate is discovered, approved, downloaded and verified.
5. Never download the full candidate application payload before explicit user approval (first install is the initial-install exception).
6. Never activate before complete integrity verification. Download approval and activation approval are separate; only the explicit activation confirmation at a safe handoff may request `ACTIVATE_RELEASE`.
7. Preserve old-release offline operation, safe handoff, business data and last-known-good rollback.
8. Add regression coverage and run full preflight on the final PR head.
9. Verify the deployment artifact contains the exact manifest, notes and complete asset inventory for the same build.
10. Record tests, unverified paths, physical acceptance and rollback instructions. Never claim device acceptance without device evidence.
11. Restrict production GitHub Pages deployment to `main` for both push and manual `workflow_dispatch`. Never use the production Pages target to preview a feature branch; create an isolated preview target before physical QA.

This contract applies to all modules and future versions, not only scanner or PWA-specific tasks. Repository documentation is the durable source of truth; do not rely on chat history alone.


## Same-build manifest handling (regression contract)

A waiting Service Worker can occasionally report the same build ID as the page. This is a **no-update state**, not a malformed manifest.

- Validate manifest schema and required resource inventory independently of build comparison.
- If the manifest is structurally valid and its `buildId` equals the running page's `__RETAILOS_BUILD_ID__`, quietly dismiss the redundant waiting worker and clear its UI references. Do not show an error, offer a retry loop, stage resources or attempt activation.
- If the IDs differ, continue the normal release-notes, consent, staging, verification and safe-activation flow.
- A malformed manifest remains fail-closed and must never stage or activate.
- Regression coverage lives in `scripts/test-pwa-cache-policy.mjs`.


## Development builds versus production promotion

RetailOS has separate development and store-production environments. The personal development account/repository is used for iterative implementation, review, testing and validation. The store's shared account/repository and Cloudflare deployment are the production environment.

- Every application build still receives a unique build-bound `BUILD_ID` and a valid generated `release-manifest.json`. Build identity is independent of the human-facing product version.
- During development, keep `release-notes.json` concise and generic. Update the generic development note as needed while changes are being made; do not require a polished, exhaustive, staff-facing changelog for every PR, code edit or intermediate deployment.
- Do not increment `package.json` SemVer merely to make the update detector notice a new build. A new build ID is the update identity; product version is the release level.
- When the user explicitly chooses a completed version for promotion to the store's shared production repository and Cloudflare, pause iterative generic notes and prepare the complete production release notes. Cover the final included features, fixes, UI/UX changes, compatibility, warnings, staff impact and any required actions. Validate and transfer the code, version, release notes and generated manifest as one coherent production release.
- This promotion gate applies regardless of which chat/session implements the feature. For every development change, assess whether the generic note needs a small update; full release-note authoring is deferred until the explicit production-promotion decision.


## 12. Update Center, deferral and business-safe activation (current contract)

### Two separate approvals

1. **Download consent:** `Tải và cập nhật` authorizes staging the complete candidate payload. It does not authorize activation.
2. **Activation consent:** after staging/integrity verification and after all business blockers clear, the employee sees a centered confirmation and explicitly selects `Xác nhận cập nhật`. Only this action may request `ACTIVATE_RELEASE`.

### Deferral

- `Để sau` before download persists a per-device, per-BUILD_ID deferred record and must not stage candidate payload.
- `Để sau` after staging may retain the verified candidate cache, but persists the deferred state and must not activate it.
- Both states survive reload, browser close and app reopen. The same optional BUILD_ID stays in Settings → Update Center rather than repeatedly interrupting the employee.
- A newer BUILD_ID may replace the current pending candidate. Do not treat a product SemVer comparison as build identity.

### Presentation and badge

- When a business blocker is active, present a compact corner notice with expand/collapse. It must not be a blocking modal or obscure the operational surface.
- When no business blocker is active, present the centered update dialog and ask for explicit action.
- Settings → Update Center is the durable home for deferred/available/staged/error update work. The Settings dock icon badge counts pending actionable notices, not versions or build IDs.
- The badge must be derived from persisted notice state and remain consistent across reloads and same-origin tabs.

### Business safety

- Blockers cover active transactions, camera/scanner leases, dirty forms, unsaved edits, import/export, pending confirmations, app transitions, snapshot sync and persistence cleanup. Module owners must register non-DOM state and signal transitions.
- A blocker clearing only makes the update eligible to be offered; it never activates the release. The employee still confirms.
- If blocker state is unknown or a blocker throws, fail closed and keep the old release active.

### Forced-update policy boundary

A forced update must be an explicit, validated policy attached to an authorized release, never inferred from release notes or version ordering. Even a forced release cannot interrupt an active business operation; enforcement may occur only at a safe handoff under the declared policy. The current manifest/source has no authoritative force-policy publisher yet, so releases remain optional until that control plane is implemented and audited. This is a known remaining acceptance item, not an implemented capability.
