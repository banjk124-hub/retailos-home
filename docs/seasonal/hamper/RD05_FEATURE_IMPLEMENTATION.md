# HMP-RD-05 — Feature Implementation

**Status:** VS-01 implementation, automated acceptance, technical-debt review and documentation closeout are complete at PR #365 head `d52f51a7f95bafb35b9eac729e8b0364a8486cce`. Exact-head CI #3920 / run `49725190942` passed. Owner closure and merge are the remaining administrative actions; VS-02 must not start until the PR is merged.
**Branch:** `hamper/rd-05-feature-implementation`
**Base:** `main` at merge commit `77000b75e514ef9d6f4f12b58fb4e53de3433c64` (PR #364).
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
- VS-01 implementation and automated acceptance completed at PR #365 head `d52f51a7f95bafb35b9eac729e8b0364a8486cce`; CI #3920 / run `49725190942`: **PASS**.
- Exact-head CI #3920 passed local-equivalent preflight, Cloudflare Auth Worker security tests, Data Worker contract tests, responsive/runtime evidence (6/6 tests) and Data Platform/IndexedDB/recovery browser suite (47/47 tests), including `hamper-vs01.spec.ts`; total browser tests in those two groups: 53 passed.
- RD-06 remains separate: physical iOS Safari/Android devices, actual camera hardware, cross-device and offline/reconnect acceptance are not claimed.
- PR #365 is ready for owner closure and merge; this workstream made no deployment, Supabase migration, Production data or schema change.


## 7. VS-01 implementation record — PR #365

**Implementation status:** VS-01 source implementation, targeted browser acceptance and exact-head CI are complete at `d52f51a7f95bafb35b9eac729e8b0364a8486cce` (CI #3920 / run `49725190942` PASS). PR #365 is ready for owner closure and merge. Physical-device acceptance remains RD-06; no deployment is included.

### 7.1 ED surface and visual-system decisions implemented

| ED discipline | VS-01 implementation |
|---|---|
| Surface architecture | Catalog landing View; Product Detail contextual inspector on desktop / bottom sheet on mobile; Add Destination decision overlay; Active Draft Inspector with a quick-switch surface. This is not the final Draft Library View; VS-02 must implement the separate full View required by ED architecture. |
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

The Catalog-first route's Draft Inspector is a bounded VS-01 working surface. It must not be represented as completion of the separate Draft Library destination in ED architecture. VS-02 owns the full Draft Library View, including inspect/rename/delete/recovery lifecycle.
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
- [x] Exact-head TypeScript and production build CI passes — CI #3920, run `49725190942`, commit `d52f51a7`.
- [x] Automated browser coverage for Catalog → Detail → Destination → Draft persistence/reload; the exact-head run reports 47/47 browser tests passed.
- [x] Authenticated browser verification of owner isolation and no remote draft mutation.
- [x] Playwright mobile/tablet/desktop viewport, keyboard/focus, Escape/interruption and reduced-motion acceptance. This is browser evidence, not physical-device certification.
- [x] Multi-tab stale-revision behavior rejects the stale write, refreshes the active Draft and keeps the newer revision.
- [x] Legacy consumer audit and Keep/Defer/Retire dispositions recorded. Actual legacy UI/store retirement remains VS-06.
- [ ] Corrupt-draft isolation/quarantine (VS-02 recovery gate; no schema change is introduced in VS-01).
- [ ] Physical iOS Safari/Android device and camera hardware acceptance (RD-06).

**Current status:** VS-01 is **closed for scope and acceptance**: implementation, browser evidence, PCR-01 boundaries, ED behavior, TD disposition and technical documentation are reconciled; exact-head CI #3920 is green. Physical iOS/Android, camera hardware, device safe-area/keyboard, cross-device and offline/reconnect acceptance remain RD-06 and do not block this browser-validated VS-01 closure. VS-02 is eligible to begin only after PR #365 is merged.
