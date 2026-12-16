# HMP-RD-05 — Feature Implementation

**Status:** VS-01 (PR #365) and VS-02 (PR #366) are implemented and merged. VS-02 was squash-merged into DEV main at 91875f2cbdab50adb51941d5464221710a215b66; its pre-merge exact-head CI #3955 / run 49730590617 passed (6 responsive/runtime + 48 Data Platform browser tests). ED realization for both slices is Partial / remediation required under ED-AUDIT-01. Physical-device acceptance remains RD-06.
**Historical implementation branch:** hamper/rd-05-vs02-draft-library (PR #366; merged)
**Historical base:** main at 340ea9101aef6acde4b1360fb4cbc02600b90e6b (post-VS-01 documentation baseline). Current continuation must branch from freshly verified main.
**Scope:** Replace the legacy Hamper experience with the owner-confirmed Pick Collection / Gift Set / Product Line workflow. Every vertical slice must be designed and verified jointly through ED and PCR-01.
**Production:** No Production schema, data, deployment or rollout is authorized by this workstream.

## 1. Prerequisite closure — RD-01 through RD-04

| Phase | Required outcome | Verified state | Boundary |
|---|---|---|---|
| HMP-RD-01 — Business Domain | Owner-confirmed Display Collection / Customer Collection, Gift Set, Product Line, quantity semantics, Working Draft / Committed / Replicated state | **Closed** — canonical `BUSINESS_DOMAIN_CONTRACT.md` is merged | Business truth is fixed; do not revive superseded Working Basket / Product Explorer assumptions |
| HMP-RD-02 — ED Experience Architecture | Complete surfaces, journeys, responsive composition, interaction, visual language, motion choreography and overlap audit | **Closed** — `ED_EXPERIENCE_ARCHITECTURE.md` is merged | Architecture is the experience authority, not a requirement to preserve legacy layouts or one rendering technology |
| HMP-RD-03 — PCR-01 Data Architecture | Map each journey to source authority, readiness, Feature Cache, Working State, LKG, commit, invalidation and reconciliation | **Closed** — `PCR01_DATA_ARCHITECTURE.md` is merged | Canonical PCR-01 v1.2 remains authoritative; no new generic scheduler/orchestrator |
| HMP-RD-04 — Persistence & Integration | IndexedDB v4 multi-draft foundation, nested Supabase persistence, atomic revisioned/idempotent commit, RLS boundary, app/session invalidation and authoritative reconciliation | **Closed** — PR #364 merged; post-merge main CI #3829 passed on the merge commit | DEV migrations were applied/verified as recorded in RD04; Production was not inspected or changed |

Phase closure does **not** mean end-user acceptance is complete. Two-device, offline/reconnect, multi-tab, mobile/tablet/desktop and physical-device acceptance remain RD-06 gates.

## 2. ED + PCR-01 execution rule

Every slice must include both disciplines before code is changed:

- **ED:** business task and context; journey and destination; Page/Tab/View/Overlay choice; entry/arrival/exit/back/return; layout and information hierarchy; control semantics and states; immediate acknowledgement and business feedback; visual language; motion choreography and interruption/reverse behavior; accessibility; platform-specific composition; runtime/performance feasibility.
- **PCR-01:** authoritative input and Feature-owned projection; cache/LKG behavior; readiness and valid commit boundary; independent experience/data clocks; local Working Draft durability; no draft autosave to Supabase; explicit commit intent; revision/idempotency; invalidation versus authority; authoritative reconciliation; failure/retry/recovery.
- ED owns the full experience and may choose/combine CSS, WAAPI, Motion, GSAP, SVG, Canvas, WebGL or a feature-local engine when evidence supports it. PCR-01 does not select the rendering or motion engine.
- Shared foundations are optional resources, not a reuse quota. Local innovation is valid; promote it only when reuse is demonstrated.
- Background snapshot/Feature Cache processing remains silent. Never show technical sync/progress UI for PCR-01 background work. Only show a business warning when a concrete operation is unsafe or unavailable.
- A UI transition never waits for data readiness. A data-backed value changes only after its valid owning cache/transaction commits.
- No legacy mechanism is kept merely for convenience. Classify each path independently as Keep / Tune / Extend / Replace / Supplement / Create local / Retire, with call-site and consumer evidence. Replacements include migration, compatibility removal and test updates across the full flow.

### 2.1 Technical Debt governance — every VS

TD is a continuous work item inside each vertical slice, not a final cleanup phase.

- At VS entry, inspect affected source, existing consumers, data contract, shared primitives, CSS ownership, tests and relevant migrations. At VS exit, repeat the audit against the completed slice.
- Classify each finding as **Fix now**, **Retain with rationale**, **Defer with exit criteria**, or **Retire with consumer proof**. Record severity, affected layer (code/data/UX/test/docs), owning VS and evidence.
- Never remove a feature, state, visual treatment, interaction, compatibility path or business invariant merely to satisfy a test. First determine whether the fixture, test expectation, runtime wrapper or implementation is wrong.
- Tests derive from the approved business contract, ED journey and PCR-01 ownership. They exercise the actual entry adapter, production global CSS/font stack, viewport metadata and required provider/runtime context, then verify screen states, individual actions, feedback, motion, focus and durable data outcomes.
- Legacy-path tests remain regression evidence while legacy consumers exist. Do not count them as acceptance evidence for the replacement experience, and do not delete them until the replacement is proven and the old path has a documented retirement decision.
- A deferred TD item must have an explicit reason and measurable exit condition; “later cleanup” is not an acceptable disposition.

## 3. Baseline source findings on RD-05 branch base

Confirmed by source inspection at the exact base commit:

1. `HamperBuilder.tsx` still implements the legacy two-mode Library/Builder composition and embeds catalog, flat selected-products panel, cart sheet, Product Detail, scanner and save controls in one builder.
2. `useHamperWorkspace.ts` still owns one selected saved Hamper, one name and one flat Product Line array; its legacy account-switch and save path uses the single-record Working State.
3. `HamperLibraryView.tsx` mixes a local dirty draft affordance with the shared committed collection list. This conflicts with ED's separate Draft Library and Picked Gift Baskets destinations.
4. `hamperDraftStore.ts` already exposes owner-scoped list/read/create/save/activate/delete APIs for independent nested drafts, but the legacy UI path has not yet been migrated to make these APIs its primary Working State.
5. `hamperRepository.ts` and `hamperCommitCoordinator.ts` expose the nested Collection → Gift Set → Product Line contract and durable commit protocol.
6. `hamperCollectionSync.ts` owns app/session-scoped invalidation and authoritative reconciliation. The UI must consume its committed-cache result, not treat broadcast payloads as authoritative.
7. Legacy flat tables/RPC compatibility remains part of RD-04 migration safety. Do not delete or weaken database compatibility until source consumers, deployed DEV clients and migrations prove the old path is no longer required.

These are source findings, not permission to preserve the old experience. The old UI and single-draft workflow are migration inputs and must be retired after their consumers have moved.

## 4. Vertical-slice sequence

Slices are end-to-end capabilities, not screen-only tickets. Each slice must pass business, ED, PCR-01, persistence, accessibility and regression gates before the next dependent slice is declared complete.

### VS-01 — Catalog to first local Working Draft

**Journey:** Catalog → Product Detail → Add Destination → create/select local Working Draft and Gift Set → add Product Line → durable local save → return to the same Catalog context.

- Catalog is the default landing View and remains read-only.
- Product Detail is contextual and read-only until explicit Add.
- Add Destination appears only after explicit Add; a known active draft/Gift Set is preselected, while an unresolved target requires explicit selection or creation.
- First Add lazily creates the selected Display or Customer Collection draft and first Gift Set; no draft is created by browsing or inspecting.
- Preserve distinct catalog-row identity; repeated GOLDCODE or changed BARCODE does not silently merge unrelated rows.
- Quantity per Gift Set and Gift Set set quantity remain separate.
- Local write must be durable before motion completion; no Supabase write, realtime event or cloud draft sync occurs.
- Preserve query, scroll, selected product, destination and focus context on return.
- PCR-01 uses the existing LKG Hamper Feature Cache; catalog data refresh stays silent and cannot erase the Working Draft.

**Exit gates:** browser tests for read-only browse, lazy draft creation, destination resolution, duplicate row identity, correct quantity semantics, immediate durable save, reload/resume, offline operation and no remote mutation on autosave; desktop/mobile composition and reduced-motion behavior verified.

### VS-02 — Draft Library and multiple-draft lifecycle

List, resume, inspect, rename, delete, switch and recover multiple independent drafts. Isolate malformed/corrupt records so one damaged draft cannot block healthy drafts; preserve original data and provide an explicit recovery path. Local delete must not archive a committed Collection. Unresolved commit intent blocks destructive actions. Employee/account isolation and legacy v3 migration must remain safe.

### VS-03 — Gift Set Editor and Collection Workspace

Nested Gift Set creation, selection, rename, ordering, set quantity and Product Line add/edit/remove. Maintain a single source of truth for quantities and totals. Catalog return preserves editor context.

### VS-04 — Collection Review and explicit Commit

Customer planning fields, planned-versus-actual set count, per-set/group totals, source price provenance, unresolved lines and price/stock changes. Commit confirmation names the exact Collection. Invoke the RD-04 coordinator only after valid review; preserve draft and intent on unknown outcomes.

### VS-05 — Picked Gift Baskets and Collection Detail

Separate shared committed collections from local Drafts. Cache-first read, authoritative revision, archived tombstone, explicit edit-to-draft boundary and revision-safe update. No per-detail network read when valid replicated cache exists.

### VS-06 — Legacy retirement and cross-surface integration

Remove obsolete flat builder, single Working State mirrors, duplicate save paths, stale CSS/selectors and legacy compatibility only after call-site/consumer proof and migration gates. Validate Shell/Journey, scanner handoff, mobile dock geometry, all breakpoints and PWA lifecycle. Supabase changes are limited to evidenced requirements; no speculative schema layer.

## 5. Cross-layer completion checklist for every slice

- [x] Business contract unchanged; required Collection naming and Customer Collection fields follow the existing RD-01 contract.
- [x] ED feature record updated with the actual VS-01 journey, surfaces, states, responsive layout, motion, focus, validation feedback and platform boundaries.
- [x] PCR-01 mapping recorded: source/LKG Feature Cache → local owner-scoped Working Draft → Catalog/Detail/Destination/Inspector; explicit Add, local revision CAS, reload/recovery and independent catalog refresh.
- [x] VS-01 producers, consumers, call sites, persistence stores and relevant compatibility paths traced; no Supabase RPC/RLS/migration change was needed.
- [x] Legacy path classified with Keep/Defer/Retire reasons; no code removed merely to satisfy tests.
- [x] No new duplicate source of truth, shadow state, double autosave, parallel repository or unowned CSS/selector debt introduced; legacy evidence remains intentionally scoped.
- [x] Targeted tests, typecheck, production build, browser tests and exact-head CI #3920 pass on the final implementation/documentation head `d52f51a7f95bafb35b9eac729e8b0364a8486cce`.
- [x] Runtime claims distinguish CI/browser evidence from DEV database and physical-device acceptance; no device pass inferred.
- [x] Rollback/migration boundary documented; no schema or Production changes were made.

## 6. Current status

- Branch created from merged RD-04 main.
- RD-01..RD-04 prerequisite closure verified.
- Post-merge CI #3829 / run `49603570649`: PASS on `77000b75e514ef9d6f4f12b58fb4e53de3433c64`.
- VS-01 implementation and automated acceptance completed; PR #365 merged. Its later exact-head CI #3924 / run 49726247262: **PASS**.
- VS-01 CI #3924 and VS-02 CI #3955 are separate exact-head evidence. VS-02 CI #3955 passed responsive/runtime (6/6) and Data Platform/IndexedDB/recovery (48/48) browser tests; total 54. Do not attribute VS-02 test counts to VS-01.
- ED-AUDIT-01 is recorded in ED_AUDIT_01_FORENSIC_EXPERIENCE_AUDIT.md; VS-01/02 ED realization is Partial and remediation is required before VS-03.
- RD-06 remains separate: physical iOS Safari/Android devices, actual camera hardware, cross-device and offline/reconnect acceptance are not claimed.
- PR #365 merged at `60800ab297e3d93d5287424dc9b0b406a8820795`; this workstream made no deployment, Supabase migration, Production data or schema change.


## 7. VS-01 implementation record — PR #365

**Implementation status:** VS-01 source implementation, targeted browser acceptance and exact-head CI are complete at `6f284c1ba7e8343e39925d665c5f3682a9af321b` (CI #3924 / run `49726247262` PASS). PR #365 merged at `60800ab297e3d93d5287424dc9b0b406a8820795`. Physical-device acceptance remains RD-06; no deployment is included.

### 7.1 ED surface and visual-system decisions implemented

| ED discipline | VS-01 implementation |
|---|---|
| Surface architecture | Catalog landing View; Product Detail contextual inspector on desktop / bottom sheet on mobile; Add Destination decision overlay; bounded Active Draft Inspector. VS-02 adds the separate full Draft Library View; see §8. |
| Layout | Desktop catalog + contextual inspector two-column workbench; mobile single-column discovery with independent contextual sheets; 900px tablet viewport accepted in Playwright. Physical tablet device acceptance remains RD-06. |
| Visual language | Feature-local warm editorial gift-workbench expression, using RetailOS semantic brand red, neutral surfaces and restrained warm emphasis. No separate global theme or token namespace. |
| Color | Semantic brand, text, surface, border and status tokens; price/stock/validation states remain semantic and are not encoded by decorative color alone. |
| Typography | Existing RetailOS UI font and type roles; Vietnamese copy, hierarchy, tabular numeric values and source identifiers are differentiated by semantic role. |
| Spacing / geometry | Existing spacing and radius tokens; catalog rows prioritize image, product name, applied price and stock; detail information is grouped by decision relevance. |
| Motion | Existing MotionButton / MotionCascade / MotionSheet primitives; contextual detail presentation, localized action acknowledgement and reduced-motion CSS fallback. No data-refresh progress choreography. |
| Interaction / focus | Product inspection and pending quantity are transient; Add Destination owns the mutation decision; detail, destination and mobile Draft Inspector manage focus; closing the Draft Inspector restores focus to the originating Catalog product; validation/conflict feedback renders inside its owning surface. |
| Responsive behavior | Mobile inspector becomes a bottom sheet; desktop inspector stays in the workbench; mobile (390px), tablet (900px) and desktop (1440px) viewport compositions are Browser-verified. Physical-device geometry remains RD-06. |

The feature-local visual language is deliberately expressed through the composition and material treatment, not a new hardcoded palette or font. It remains compatible with the RetailOS brand without forcing the generic legacy builder layout.

### 7.2 PCR-01 / persistence behavior implemented

- The feature reads the existing Hamper Feature Cache (LKG) and listens for the app-scoped catalog-cache committed event.
- The app runtime remains the sole owner of `startHamperCatalogSync()`; the route does not start a duplicate processor or subscription lifecycle.
- Product Detail and pending quantity do not write to IndexedDB or Supabase.
- Explicit Add creates a nested Collection + first Gift Set + Product Line, or saves into the selected draft/Gift Set, using `hamperDraftStore` and expected local revision.
- Active Draft identity is restored from the IndexedDB active-draft pointer while Catalog remains the landing View.
- No draft autosave RPC, Supabase table mutation, Realtime broadcast, or cross-device draft sync is used.
- Price baseline is captured at the moment of Add. If current product resolution/price becomes unavailable, the UI retains the saved baseline and indicates the unresolved/current-price condition rather than silently treating the amount as zero.
- Catalog refresh is independent of the local draft transaction and does not overwrite the Working Draft.
- Same-owner auth refresh/SIGNED_IN events preserve the current Draft and open ED surface; only an actual owner transition invalidates owner-scoped state. Batched auth transitions force a fresh owner-scoped IndexedDB read.
- Collection creation requires a non-empty Collection name at both the ED command surface and local mutation boundary; validation and persistence errors stay visible inside the active dialog/inspector.

### 7.3 Source changes in PR #365

- `HamperBuilder.tsx` is now the route entry adapter for `HamperCatalogExperience`; the legacy single-draft builder is no longer mounted by the feature route.
- `HamperCatalogExperience.tsx` owns VS-01 surface composition and task interactions.
- `useHamperCatalogDrafts.ts` owns Catalog LKG consumption, authenticated owner context and local multi-draft commands.
- `hamper-vs01.css` owns feature-local composition while consuming canonical RetailOS design tokens.
- Legacy single-draft files remain in the tree after a consumer audit and documented Keep/Defer/Retire disposition. Their presence is not approval to keep their behavior in the active route. Do not delete them until migration, tests and all consumers are proven safe to retire.
- No Supabase migration, RPC, RLS, schema, Production data or deployment was changed in this PR.

### 7.3.1 Technical-debt and legacy-consumer audit

The VS-01 route replacement was audited without deleting compatibility code:

| Path | Current consumer evidence | VS-01 disposition |
|---|---|---|
| Legacy HamperBuilder composition | The active route now imports the Catalog-first adapter only. The old presentation fixture still imports legacy presentation components. | **Replaced at route boundary; retain compatibility fixture** until VS-06 retirement criteria are satisfied; VS-01 ED acceptance does not authorize deleting legacy evidence. |
| useHamperWorkspace / working-state | Legacy account-switch and draft fixtures/tests still exercise the single-draft store; hamperLocalStore remains active for Catalog and shared-cache responsibilities. | **Retain with rationale** for migration/regression. Do not remove the IndexedDB store or migration path during VS-01. |
| Legacy presentation components and CSS | tests/fixtures/hamper-presentation.tsx remains a direct legacy consumer; the active feature route no longer mounts those components. | **Defer retirement to VS-06** after fixture replacement, consumer proof and visual parity evidence. |
| tet_hamper_items and legacy RPC compatibility | Historical migrations, nested compatibility projection, SQL contract tests and legacy-client compatibility still reference the flat projection. | **Retain** until the DEV migration/client compatibility window is explicitly closed. No SQL/RLS/RPC change in VS-01. |
| App-scoped cache / Collection sync | sharedDatasetConsumer and hamperCollectionSync remain active runtime owners. Their LKG, auth lifecycle and Replay guards remain protected by regression assertions and browser tests. | **Keep**; no duplicate processor or route-scoped subscription was introduced. |

Retirement exit criteria: no production route/import consumer; replacement browser coverage for the affected business and ED contracts; migration/backfill and rollback evidence; no supported deployed client requiring the legacy RPC/projection; and removal of compatibility tests only after their replacement evidence exists. No code was deleted merely to make a test pass.

The Catalog-first route's Draft Inspector remains a bounded working surface. VS-02 now implements the separate full Draft Library View, including inspect/resume/rename/delete/recovery lifecycle; the two surfaces have distinct responsibilities.
### 7.4 VS-01 acceptance status

- [x] Catalog is the default route View.
- [x] Browse/search/scan/detail inspection does not create a draft.
- [x] Product Detail owns pending quantity per Gift Set; quantity is not persisted before explicit Add.
- [x] Add Destination identifies a new Display/Customer Collection or an existing local draft and Gift Set.
- [x] First Add creates the first Gift Set and Product Line in one draft creation operation.
- [x] Existing multi-drafts can be selected and a Gift Set destination is explicit.
- [x] Product row identity and per-line identity are retained; duplicate rows are not merged by GOLDCODE alone.
- [x] Draft writes use local revision guard and durable IndexedDB store.
- [x] Feature route does not duplicate the app-scoped catalog processor.
- [x] Draft path does not call Supabase mutation or emit Realtime.
- [x] Query and catalog View remain mounted while contextual surfaces are opened/closed.
- [x] Exact-head TypeScript and production build CI passes — VS-01 CI #3924, run `49726247262`, commit `6f284c1b`; VS-02 CI #3955, run `49730590617`, commit `2f812418`.
- [x] Automated browser coverage for Catalog → Detail → Destination → Draft persistence/reload; VS-01 exact-head CI #3924 passed 6 responsive/runtime + 47 Data Platform browser tests.
- [x] Authenticated browser verification of owner isolation and no remote draft mutation.
- [x] Playwright mobile/tablet/desktop viewport, keyboard/focus, Escape/interruption and reduced-motion acceptance. This is browser evidence, not physical-device certification.
- [x] Multi-tab stale-revision behavior rejects the stale write, refreshes the active Draft and keeps the newer revision.
- [x] Legacy consumer audit and Keep/Defer/Retire dispositions recorded. Actual legacy UI/store retirement remains VS-06.
- [ ] Corrupt-draft isolation/quarantine was outside VS-01; it is implemented and browser-verified in VS-02 (§8).
- [ ] Physical iOS Safari/Android device and camera hardware acceptance (RD-06).

**Current status:** VS-01 and VS-02 source implementation and automated browser acceptance are complete and both PRs are merged. VS-02 squash merge is `91875f2cbdab50adb51941d5464221710a215b66`; CI #3955 remains evidence for its tested pre-merge head `2f812418cc0c8fe6a448360d238654941b4353fb`. ED realization is Partial for both slices; see ED-AUDIT-01. Physical iOS/Android, camera hardware, device safe-area/keyboard, cross-device and offline/reconnect acceptance remain RD-06.


## 8. VS-02 implementation record — PR #366

**Implementation status:** Draft Library implementation and automated acceptance are complete at tested pre-merge head 2f812418cc0c8fe6a448360d238654941b4353fb (CI #3955 / run 49730590617 PASS). PR #366 is squash-merged at 91875f2cbdab50adb51941d5464221710a215b66; no Production deployment is included.

### 8.1 ED — full Draft Library destination

- A dedicated Draft Library View is reachable from the Catalog header and from the Active Draft Inspector, including when the mobile inspector sheet owns focus.
- Desktop uses a draft list + contextual inspector composition. Mobile uses a compact list followed by the selected-draft inspector; the Catalog and inspector remain distinct surfaces.
- The library exposes read-only inspect, explicit Resume, rename, confirmed local delete, empty/loading/error states and a recovery area for quarantined records.
- Rename and delete use explicit dialogs, keyboard/Escape handling, focus restoration and reduced-motion behavior. Successful delete moves focus to the library heading because the originating card no longer exists.
- “Create new” returns to Catalog and sets an explicit new-destination intent; it does not create an empty Draft. The intent survives opening/cancelling Add Destination and clears only after a successful Add, explicit switch to an existing Draft, or Resume.
- The inspector exposes a direct route to the full Library so mobile sheet occlusion does not block navigation.

### 8.2 PCR-01 — owner-scoped local lifecycle and recovery

- IndexedDB schema advances to v5. working-drafts gains an ownerId index and working-draft-quarantine stores preserved invalid records. Existing v3/v4 migration paths remain supported.
- listHamperDraftLibrary(ownerId) reads valid Drafts and quarantined summaries for only that owner. Invalid owner-attributed records are copied into quarantine and deleted from the active Draft store in the same IndexedDB transaction. If the active pointer referenced the quarantined record, that pointer is cleared in the same transaction.
- Quarantine retains the raw record and capture metadata. No TTL, silent deletion, cross-owner recovery or remote upload is introduced. Employees can export the original record and retry restore; restore succeeds only when the current schema validator accepts it and the original identity is still available.
- Rename and UI Delete use local-revision compare-and-swap. A stale operation is rejected and refreshes current state; unresolved commit intent blocks destructive operations. Delete confirmation affects only the device-local Working Draft, never a committed Pick Collection.
- lastSelectedGiftSetId and lastOpenedAt preserve per-Draft workspace context. Selection-only context updates compare the current revision without incrementing business-content revision. When Add changes a Product Line and its destination Gift Set, content and selected context are saved atomically in one Draft transaction.
- Draft autosave, rename, delete and recovery remain local-only: no Supabase mutation, Realtime broadcast, cross-device Working Draft sync or duplicate processor.

### 8.3 VS-02 acceptance evidence

- Exact final head: 2f812418cc0c8fe6a448360d238654941b4353fb.
- CI #3955 / run 49730590617: **PASS** on that exact head.
- Responsive/runtime browser group: **6/6 passed**.
- Data Platform / IndexedDB / recovery browser group: **48/48 passed**, including hamper-vs02-library.spec.ts, hamper-vs01.spec.ts, hamper-drafts.spec.ts and hamper-local-cache.spec.ts.
- Total browser tests: **54 passed**.
- Coverage includes owner isolation, corrupt-record quarantine and raw preservation, export/restore attempt, rename/delete confirmation, commit-intent destructive-action guard, stale rename/delete CAS, per-Draft selected Gift Set context, responsive Library navigation and no remote draft mutation.

### 8.4 Explicit boundaries

- VS-02 does not implement the Gift Set Editor, Collection Review/Commit, Picked Gift Baskets lifecycle or legacy retirement; those remain VS-03..VS-06.
- Physical iOS Safari/Android, camera hardware, actual safe-area/keyboard geometry, two-device acceptance and cross-device/offline-reconnect acceptance remain RD-06.
- No Supabase schema/RPC/RLS/migration, Production data, Worker change, deployment or rollout is included.


## 9. ED-AUDIT-01 continuation state — 2026-12-16

**Canonical audit:** [ED_AUDIT_01_FORENSIC_EXPERIENCE_AUDIT.md](./ED_AUDIT_01_FORENSIC_EXPERIENCE_AUDIT.md).  
**Feature ED status:** [FEATURE-EXPERIENCE.md](../../experience-design/features/hamper/FEATURE-EXPERIENCE.md) §14.

| Workstream | Implementation | ED | Acceptance / next gate |
|---|---|---|---|
| VS-01 | Merged PR #365 | Partial; remediate | Existing CI/browser evidence retained; device gates in RD-06 |
| VS-02 | Merged PR #366; squash merge SHA 91875f2cbdab50adb51941d5464221710a215b66 | Partial; remediate | Existing CI #3955 retained; device gates in RD-06 |
| ED-AUDIT-01 | Source + video-correlated forensic audit; expanded through §11 | Recorded; live runtime/device evidence still open | Findings EA-01..EA-39; evidence boundaries explicit |
| ED-RECON-02A/B | Source/video root causes recorded | Partial | Shell overlay ownership and mobile surface journey |
| ED-RECON-02C | Not started | Not started | Integrated authenticated-Shell fixture; modal/focus/scroll isolation |
| ED-RECON-02D | Not started | Not started | Scanner one-shot/manual close, camera teardown, focus and Shell return |
| ED-RECON-02E | Not started | Not started | Mobile Draft Library focused retrieval and return-position retention |
| ED-RECON-02F | Not started | Not started | Presentation test observability and outcome-based assertions |
| ED-VISUAL-03 | Not started | Not started | Task-specific art direction, surface grammar, typography, icon/component craft |
| ED-INTERACTION-04 | Not started | Not started | Pointer/touch/keyboard feedback, state morph and feedback ownership |
| ED-MOTION-05 | Not started | Not started | Element choreography, engine ownership, interruption and cleanup |
| ED-PLATFORM-06 | Not started | Not started | Desktop/Mobile/iOS/Android composition, keyboard, safe-area and gestures |
| ED-PCR-07 | Not started | Not started | PCR-01 and business-truth regression matrix |
| ED-IMPLEMENT-08 | Not started | Not started | Incremental VS-01/02 remediation branch/PR; exact-head verification |
| ED-ACCEPT-09 | Not started | Not started | Integrated browser, physical iOS/Android, accessibility and performance evidence |

### Future slice goals — preserved, not started

- **VS-03 — Gift Set Editor:** create/select/rename/order Gift Sets; set quantity; add/edit/remove Product Lines; preserve Catalog return context. Keep set_quantity, quantity_per_set, totals and line identity under one domain source of truth.
- **VS-04 — Collection Review and explicit Commit:** review customer planning fields, planned vs actual set count, per-set/group totals, price provenance, unresolved lines and price/stock changes; invoke RD-04 commit coordinator only after valid review; preserve Draft and commit intent on unknown outcome.
- **VS-05 — Picked Gift Baskets and Collection Detail:** separate shared committed Collections from local Drafts; cache-first read, authoritative revision, archive tombstone and explicit edit-to-draft boundary; revision-safe update.
- **VS-06 — Legacy retirement and cross-surface integration:** remove obsolete flat builder, single Working State mirrors, duplicate save paths, stale CSS/selectors and legacy compatibility only after consumer/call-site proof and migration/client-compatibility gates; validate Shell/Journey, scanner, Dock and PWA lifecycle.
- **RD-06 — End-to-end acceptance:** multi-draft/multi-set, pricing, offline/recovery, commit, archive, realtime, two-device and physical-device acceptance. This remains a distinct acceptance phase, not a replacement for ED remediation.

**Continuation rule:** do not start VS-03 until ED remediation and agreed VS-01/02 gates close, unless the owner explicitly changes priority. At the start of a later chat, verify current main, read ED-AUDIT-01 and resume ED-RECON-02C, then follow the §11.5 sequence. No merge or Production deployment is implied by this record.


## 6. ED remediation continuation — ED-RECON-02C (2026-12-16)

The active 02C implementation is being delivered on PR #367, which now includes application source and browser test changes in addition to the original audit documentation. The scope remains VS-01/VS-02 only.

- Hamper Page modal state now suppresses Persistent Shell Navigation through the existing `useShellNavigationOverlay` contract and acquires the shared `useBodyScrollLock` reference-counted lock.
- Draft Library child rename/delete dialogs report modal presence to the Page owner; the child retains its own dialog and business-operation state.
- The local modal focus helper now includes links/contenteditable elements, filters hidden/inert/non-rendered descendants, contains focus when it leaves the dialog and restores only a still-connected trigger.
- BarcodeScanner now contains focus and routes Escape through its existing close coordinator. The Hamper one-shot result callback no longer immediately unmounts the scanner; the parent waits for the scanner's `onClose` after presentation, camera-release and disposal milestones.
- VS-02 mobile Draft Library uses the authenticated Shell's existing top-navigation content inset; no feature-specific bottom reserve is added. Its action menu is layered above the Inspector where MotionCascade creates sibling stacking contexts.
- Added an authenticated Shell/Journey fixture and `hamper-auth-shell.spec.ts`, wired into `playwright.data.config.ts`. The fixture mounts real Shell/Journey/Page Host components and enters Tết → Hamper; isolated feature fixtures remain for domain-focused tests.

**Current verification:** CI #4013 / run `49846696334` confirmed the real Home → Tết → Hamper and Scanner paths; artifact review corrected the Draft Library journey to use `Mở thư viện bản nháp` (`fd85554`). CI #4017 / run `49847875879` then exposed and fixed the mobile Draft action-menu stacking conflict (`875d59f`). CI #4018 / run `49849128483` verified that the Draft menu, delete action, destructive dialog, Escape and focus restoration now pass; its only failure was a reversed Dock geometry assertion. The Shell Dock is top navigation, so the test now checks content top against Dock bottom (`0f1b4ce`). See ED_AUDIT-01 §§12.5–12.7 for logs, screenshots and exact evidence. A fresh exact-head CI must pass before 02C closes. 02C remains In Progress. The intermediate bottom-clearance assertion was superseded after CI #4018 artifact review confirmed the mobile Shell Dock is top navigation. The test now checks the content top against the Dock bottom at page top; see ED_AUDIT-01 §§12.7–12.8. The duplicate 82px feature reserve remains removed. Scanner UA simulation is applied before Hamper mounts, after Home/Journey boot. No schema, migration, PCR-01 business mutation boundary, Worker, deployment or Production change is part of this continuation. Physical camera and device acceptance remain distinct from Chromium CI.

## 7. ED-RECON-02C closure — 2026-12-16

ED-RECON-02C is **Closed** on PR #367 exact head `86b25f26660ebf9ad02cb3109932c1034e9e1735`. CI #4022 / run `49850802004` completed successfully: preflight, TypeScript/production build, Auth Worker, Data Worker, responsive/runtime and IndexedDB/recovery all passed. The final diff was reviewed for Shell/modal ownership, shared body lock, focus lifecycle, scanner close coordination, mobile Draft action-menu stacking and authenticated Home → Tết → Hamper browser coverage.

This closes only the Shell/Journey/modal integration gate. It does not close the full ED reconstruction, scanner physical-device acceptance, or platform/accessibility/performance gates. See ED_AUDIT-01 §13 for exact evidence. Next: 02D Scanner lifecycle acceptance/remediation, with no VS-03 expansion.
