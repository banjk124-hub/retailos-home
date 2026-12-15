# HMP-RD-05 — Feature Implementation

**Status:** Active — implementation branch opened; vertical-slice execution baseline recorded.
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
- Add Destination is shown only when the target draft/Gift Set is ambiguous.
- First Add lazily creates the selected Display or Customer Collection draft and first Gift Set; no draft is created by browsing or inspecting.
- Preserve distinct catalog-row identity; repeated GOLDCODE or changed BARCODE does not silently merge unrelated rows.
- Quantity per Gift Set and Gift Set set quantity remain separate.
- Local write must be durable before motion completion; no Supabase write, realtime event or cloud draft sync occurs.
- Preserve query, scroll, selected product, destination and focus context on return.
- PCR-01 uses the existing LKG Hamper Feature Cache; catalog data refresh stays silent and cannot erase the Working Draft.

**Exit gates:** browser tests for read-only browse, lazy draft creation, destination resolution, duplicate row identity, correct quantity semantics, immediate durable save, reload/resume, offline operation and no remote mutation on autosave; desktop/mobile composition and reduced-motion behavior verified.

### VS-02 — Draft Library and multiple-draft lifecycle

List, resume, inspect, rename, delete, switch and recover multiple independent drafts. Local delete must not archive a committed Collection. Unresolved commit intent blocks destructive actions. Employee/account isolation and legacy v3 migration must remain safe.

### VS-03 — Gift Set Editor and Collection Workspace

Nested Gift Set creation, selection, rename, ordering, set quantity and Product Line add/edit/remove. Maintain a single source of truth for quantities and totals. Catalog return preserves editor context.

### VS-04 — Collection Review and explicit Commit

Customer planning fields, planned-versus-actual set count, per-set/group totals, source price provenance, unresolved lines and price/stock changes. Commit confirmation names the exact Collection. Invoke the RD-04 coordinator only after valid review; preserve draft and intent on unknown outcomes.

### VS-05 — Picked Gift Baskets and Collection Detail

Separate shared committed collections from local Drafts. Cache-first read, authoritative revision, archived tombstone, explicit edit-to-draft boundary and revision-safe update. No per-detail network read when valid replicated cache exists.

### VS-06 — Legacy retirement and cross-surface integration

Remove obsolete flat builder, single Working State mirrors, duplicate save paths, stale CSS/selectors and legacy compatibility only after call-site/consumer proof and migration gates. Validate Shell/Journey, scanner handoff, mobile dock geometry, all breakpoints and PWA lifecycle. Supabase changes are limited to evidenced requirements; no speculative schema layer.

## 5. Cross-layer completion checklist for every slice

- [ ] Business contract unchanged or explicitly amended through owner approval.
- [ ] ED feature record updated with actual journey, surfaces, states, layout, motion, accessibility and platform behavior.
- [ ] PCR-01 mapping updated: source → Feature Cache → Working State/Committed Cache → presentation, with LKG and recovery.
- [ ] Producers, consumers, call sites, persistence stores, RPCs, RLS, migrations and event contracts traced.
- [ ] Old path classified and either retained with a specific compatibility reason or removed with proof.
- [ ] No duplicate source of truth, shadow state, double autosave, parallel repository or unused CSS/selector debt.
- [ ] Targeted tests, typecheck, production build, browser tests and exact-head CI pass.
- [ ] Runtime claims distinguish CI, browser execution, DEV database verification and physical-device acceptance.
- [ ] Rollback and migration behavior documented; Production untouched unless separately authorized.

## 6. Current status

- Branch created from merged RD-04 main.
- RD-01..RD-04 prerequisite closure verified.
- Post-merge CI #3829 / run `49603570649`: PASS on `77000b75e514ef9d6f4f12b58fb4e53de3433c64`.
- VS-01 is the first implementation slice. It is not complete until code, tests and exact-head CI satisfy its exit gates.
- RD-06 acceptance remains separate and is not inferred from source presence or CI.
