# SRC-A — Source & Architecture Reconciliation

**Record type:** Source-grounded audit and open findings; not an implementation approval.  
**Audit baseline:** `main` at `b1cfa808a8c67d479d4a2227b9024cc3a6f340df` (2026-11-30).  
**Scope:** Read-only source/architecture reconciliation following DOC-A.  
**Implementation status:** No application source, dependencies, tests, deployment workflows, database or cloud settings were changed by this audit.

## 1. Executive status

The audit identified integration gaps, data-integrity risks, resource-safety concerns, lifecycle/documentation inconsistencies and governance questions. The findings remain open for separate discussion and prioritization. They must not be treated as approved requirements or silently folded into a broad refactor.

The owner has clarified the product context:
- RetailOS is currently intended for one store.
- Stocktake Import is a local/offline device workflow and does not synchronize its import history to a database.
- The longer-term direction is Free-first, local-first, frontend-heavy computation, selective Cloud usage and offline-capable operation.
- These clarifications narrow the interpretation of SRC-01 and SRC-05; they do not resolve the other SRC-A findings.

## 2. Findings

### SRC-01 — Snapshot synchronization has no application callsite

**Priority:** P1 integration gap; scope requires data-flow clarification.

- `src/features/data/moduleDataService.ts` contains `syncAuthorizedModuleData()`, manifest retrieval, access-token handling, IndexedDB caching and PWA update-blocker integration.
- Repository-wide search found the function declaration but no application callsite.
- `useHomeSnapshotNotices` and `barcodeLookup` read cached snapshots.
- App clears cached module data on logout.
- The current local-auth flow does not provide a backend access token to this synchronization function.

**Interpretation:** This is a gap only for datasets/modules that are actually intended to be cloud-distributed. It does not imply that every module or Stocktake Import needs a database or synchronization.

**Open questions:** Which datasets need Cloud distribution? What initiates refresh (startup background check, explicit refresh, event, schedule)? What authentication/authorization contract supplies access? How are versions, staleness, partial failures and cache ownership handled?

**Additional latent issue:** `requestJson` does not check whether an AbortSignal is already aborted before starting fetch. Revisit if/when the sync path is wired.

### SRC-02 — Local authentication is not production-grade authorization

**Priority:** P0 before real sensitive or access-controlled Production data.

- `localAuth.ts` authenticates against a frontend-bundled employee directory and is explicitly a local prototype.
- Session state is stored in localStorage; no server-side authentication or authorization boundary is present.
- `employeeDirectory.ts` contains a duplicate employeeCode; lookup uses `.find()`, so the first match wins.
- `sessionStore` does not persist employeeCode; Stocktake reconstructs it from name and department, which is less stable than immutable identity.

**Open questions:** What identity provider and authorization model are appropriate before real data is introduced? Which functions/data require server-enforced authorization? How should stable employee identity be represented?

### SRC-03 — Stocktake multi-step IndexedDB operations are not atomic

**Priority:** P1/P2 data-integrity risk; impact needs targeted failure tests.

- Begin/replace zone performs supersede → put new zone → log across separate transactions.
- Save entry performs entry write → log write separately.
- Export performs export write → zone status update → log → download as separate operations.
- Sequence allocation reads entries and computes the next sequence outside a write transaction, allowing a possible cross-tab race.

**Risk:** A later failure can leave earlier writes committed while the UI reports failure; retry can duplicate or partially persist work.

**Open questions:** Which operation boundaries require atomic multi-store transactions? What idempotency/recovery behavior is appropriate? Can sequence allocation be made transaction-safe with the existing store design? Prefer targeted transactions over a new persistence framework.

### SRC-04 — XLSX parser has no explicit resource bounds

**Priority:** P1/P2 resource-safety risk, especially on lower-end devices.

- Parser reads the whole file into memory, hashes it, opens ZIP content, parses worksheet XML/shared strings/styles and builds in-memory maps.
- No explicit limits were identified for input size, uncompressed ZIP size, ZIP entry count, worksheets, rows/cells or total import workload.
- Processing currently runs on the main thread.
- Existing parser tests use small generated fixtures; stress, malformed archive and ZIP-bomb-style limits were not demonstrated.

**Open questions:** What are realistic source-file sizes and shapes? Establish operational budgets from real samples before choosing limits or moving work to a Worker.

### SRC-05 — Import history and local data ownership scope

**Priority:** Reclassified after owner clarification; not a presumed defect.

- Stocktake sessions are filtered by employeeCode.
- Stocktake Import history does not store employee identity; history is device-local.
- Import history clearing and Stocktake clear-all operations affect local device data.

**Owner clarification:** The app is intended for one store, and Stocktake Import is an offline device workflow with no database synchronization.

**Current interpretation:** Device-shared Import history may be intentional. Do not add employee-scoped history or cloud synchronization by default. Confirm the intended shared-device behavior and destructive-clear UX when the Import workflow is next reviewed.

### SRC-06 — Journey Exit Guard can wait indefinitely

**Priority:** P2 lifecycle resilience.

- JourneyController awaits `waitForSafeExit()` without a timeout.
- Retry count is bounded, but an individual waiter could theoretically never resolve.
- Existing Stocktake/Import waiters resolve when busy state clears or the page unmounts; no hang was reproduced.

**Open questions:** Define visible wait state, operation-specific cancellation/recovery and safe timeout behavior. Never timeout and auto-allow if that could discard user work.

### SRC-07 — Motion contract documentation conflicts with source

**Priority:** P1 documentation/source reconciliation.

- Source behavior was observed as transform-only, without blur/opacity/stagger, with directional transitions and distinct platform timings.
- `ActivePageHost.css` comments describe synchronized same-timeline behavior.
- `EXPERIENCE_SYSTEM_SPEC.md` contains older blur/opacity/stagger descriptions.
- `JRN_06C_AUDIT_IMPLEMENTATION.md` contains conflicting statements about blur.
- Motion timing configuration is split across provider variables and CSS overrides/hardcoded values.

**Open questions:** Confirm the latest owner-approved runtime contract, then reconcile documentation and timing ownership. Do not change motion behavior merely to make old documents agree.

### SRC-08 — No shared global focus-trap/overlay stack

**Priority:** P2 accessibility/consistency review.

- Some overlays implement local focus containment; others only move focus and handle Escape.
- No reusable global focus-trap/overlay stack manager was identified.
- Existing overlay architecture acknowledges this limitation.

**Open questions:** Test keyboard and focus behavior against actual overlay interactions and WCAG expectations. Add shared infrastructure only if repeated evidence justifies it.

### SRC-09 — CI and deployment workflows are independent

**Priority:** P1 release governance.

- CI and Pages deployment are separate workflows triggered by pushes to main.
- Post-merge CI #2365 failed on `jrn-03d-d2-mobile-shortcuts.spec.ts`; the retry also failed.
- The test helper waited for `window.scrollY > 0`, force-clicked the library action and immediately waited for a Kiểm kê button. Trace/screenshot showed the Home Module Library still visible.
- Pages deployment #249 succeeded despite CI failure.
- Branch metadata reported `protected:false`; repository ruleset enforcement was not independently verified.

**Interpretation:** The failure appears consistent with a synchronization/flakiness problem, but the root cause was not conclusively established. No fix or rerun was performed in this audit.

**Open questions:** Stabilize the helper using observable UI state; decide whether Production deployment must require successful CI; verify branch/ruleset governance.

### SRC-10 — DOC-A post-merge status was stale

**Priority:** P1 documentation integrity; status correction required.

- PR #257 was merged, but several status/handoff documents still described it as open and cited an old baseline.
- Current audit baseline is `b1cfa808a8c67d479d4a2227b9024cc3a6f340df`.
- Main CI #2365 failed; Pages deployment #249 succeeded.

**Disposition:** Reconcile volatile status and handoff references against live GitHub state. Preserve the CI failure as an open baseline issue rather than hiding it.

## 3. Architecture areas not targeted for broad rewrite

The audit did not justify broad rewrites of:
- Journey Controller / ActivePageHost / Page Registry and instance-based guard lifecycle.
- Persistent Shell separation from Page transitions.
- Scanner engine/camera lease/lifecycle architecture; physical-device acceptance remains separate.
- PWA update staging, integrity verification, activation consent, multi-client protection and rollback.
- Desktop/Mobile presentation separation; Tablet remains review-required.
- HomeScreen solely because of file length.
- Separate Stocktake and Stocktake Import persistence stores.
- Separate `ModuleDataId` and `RetailModuleId` identity domains.

## 4. Open workstreams — no implementation authorization implied

1. **SRC-A-DATA:** classify cloud-distributed datasets and decide refresh/auth/cache semantics.
2. **SRC-A-STOCKTAKE:** targeted atomicity, sequence concurrency and failure recovery.
3. **SRC-A-IMPORT:** resource budgets, parser stress tests and recovery behavior.
4. **SRC-A-JOURNEY:** safe wait UX/recovery and Motion Contract reconciliation.
5. **SRC-A-OVERLAY:** evidence-based focus/keyboard review.
6. **SRC-A-CI:** Playwright synchronization and CI/deploy governance.
7. **SRC-A-DEVICE:** physical iOS Safari, Android Chrome, installed PWA, camera and low-end performance acceptance.
8. **SRC-A-CLOSEOUT:** reconcile canonical docs, decisions and evidence after owner review.

## 5. Evidence and limitations

- This is a source-level audit record, not proof that every risk has occurred in production.
- Atomicity and parser-resource findings describe source structure; occurrence and operational impact require targeted tests and representative data.
- Physical-device behavior was not certified by this audit.
- No source edits, schema changes, migrations, cloud configuration, commits to main, merges or deployments were performed as part of the audit.
- Treat every open question above as unresolved until separately discussed and explicitly accepted.
