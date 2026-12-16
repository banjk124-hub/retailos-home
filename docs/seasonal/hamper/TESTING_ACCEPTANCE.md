# Hamper Testing & Acceptance

Relevant automated files: `tests/browser/hamper-local-cache.spec.ts`, `tests/browser/hamper-account-switch.spec.ts`, `tests/browser/hamper-presentation.spec.ts`, `tests/browser/hamper-drafts.spec.ts`, `tests/browser/hamper-vs01.spec.ts`, `tests/browser/hamper-vs02-library.spec.ts`, `scripts/test-seasonal-tet-data.mjs`, `scripts/test-tet-hamper-pricing.mjs`.

The local-cache suite covers older catalog rejection/LKG, employee draft persistence/isolation, independent cache lifecycles, App-scoped saved cache, revision guard, legacy cache migration, full snapshot bootstrap, archive removal, IndexedDB abort/account-switch recovery, multi-tab stale revision behavior, duplicate GOLDCODE rows, pending mutation recovery, malformed shared-cache repair, Seasonal first install/retry/same-release new commit, row-level diff, identity multiplicity transitions, processor-version changes and metadata-only updates.

Coverage does not prove every contract. Pricing script asserts the single-row resolver behavior in HMP-FINDING-001. Seasonal parser row-quarantine acceptance remains open; it is distinct from Hamper Working Draft quarantine/recovery, which is covered by VS-02. No explicit same-release/date stale source-commit interleaving test exists.

## CI evidence

| Run | Commit | Result |
|---|---|---|
| PR #339 exact-head #3495 / `48978982905` | `2441bbad9e6dd35dc51dd0f1b707f0a7fb0c1398` | PASS; preflight, Auth/Data Worker, Pages browser and Data Platform/Hamper runtime tests |
| PR #339 post-merge #3496 / `48979490858` | `3344769dea96267d861717e833581e17b1d0e01f` | PASS |
| PR #356 original docs #3652 / `49125782167` | `6871d8be30ffbb0d71bac80d75f186e126478174` | PASS on old branch head only; historical evidence |
| Main after PR #358 #3672 / `49242124114` | `47275416ae09158afda281ee58511e1ea640e7d3` | PASS; historical main baseline |
| Main after PR #359 / `49278562880` | `5c7761e3f0affded8a608a1575df7a292c5da931` | PASS; historical main baseline before PR #356 |
| PR #356 reconciled head #3687 / `49279637448` | `c7534d340a047af047d1e98c4689058dfd7828e0` | Superseded before completion by later documentation edits; not used as merge evidence |
| PR #356 synchronized head #3675 / `49245726939` | `aae539928eb0f08ee1408e8e9cd33191f49540f8` | PASS; pre-integration-map documentation head |
| PR #356 integration-map head #3676 / `49246234249` | `fa8650bd3c646e3fe2a47a3ebd1d23b2d062ee93` | PASS; pre-final historical-text correction. Always require green CI on the latest live PR head before merge. |
| PR #356 synchronized-head CI #3675 / `49245726939` | `aae539928eb0f08ee1408e8e9cd33191f49540f8` | PASS; TypeScript/build, preflight, Auth/Data Worker tests, responsive/runtime evidence and Data Platform recovery tests. The later integration-map follow-up requires its own exact-head CI. |

| Run | Commit | Result |
|---|---|---|
| PR #356 final exact-head #3689 / `49279870909` | `fe02e9f635dbb811c91abb50281e55c835a1484b` | PASS; preflight, Auth/Data Worker, responsive/runtime evidence and Data Platform IndexedDB/recovery tests |
| PR #356 post-merge main #3690 / `49280374399` | `8c1a1101b04e3e40815865c04d85744a60fcdaf7` | IN PROGRESS at this handoff snapshot |
| PR #366 implementation exact-head #3955 / `49730590617` | `2f812418cc0c8fe6a448360d238654941b4353fb` | PASS; 6 responsive/runtime + 48 Data Platform browser tests (54 total), including VS-02 Draft Library and recovery acceptance |
| PR #366 final technical-doc head #3956 / `49731315744` | `983e93c3a6268bf89875bfa76a6e09512a90e3ca` | PASS; exact-head CI after ED/PCR-01/README/RD05 documentation reconciliation |
| PR #366 final Testing & Acceptance head #3957 / `49731824731` | `b83503f23a52bc6f782a94a5d74f9146477fd7ad` | PASS; exact-head CI after Draft Library acceptance and Seasonal parser boundary clarification |


## HMP-RD-05 VS-02 — local Draft Library acceptance

- `hamper-vs02-library.spec.ts` verifies the full owner-scoped Draft Library, read-only inspect, explicit Resume, rename/delete confirmation, commit-intent destructive-action guard, corrupt-record quarantine, raw export, compatible restore attempt and mobile layout.
- `hamper-drafts.spec.ts` verifies v3 migration, owner isolation, raw quarantine preservation, stale rename/delete CAS and per-Draft Gift Set context revision semantics.
- `hamper-local-cache.spec.ts` uses the current IndexedDB v5 schema. VS-02 does not add an app-wide quarantine framework or alter Seasonal parser quarantine semantics.
- Exact code acceptance is CI #3955 / run `49730590617`; final technical-document reconciliation is CI #3956 / run `49731315744`. Physical-device/two-device acceptance remains RD-06.

## DEV database verification

Read-only inspection on 2026-12-14 confirmed Hamper migrations through `20261213100000`, both public Hamper tables with RLS, active operational employee SELECT policies, anonymous SELECT/RPC denial, public wrapper/private implementation security modes and duplicate GOLDCODE item rows allowed after uniqueness migration.

This is database-state verification, not authenticated browser/two-device acceptance. Production was not queried or changed.

## Required runtime acceptance

- [ ] Fresh install: Snapshot, Seasonal projection and Hamper projection become available in order.
- [ ] Warm start: LKG is immediately usable; unchanged identity avoids redundant work.
- [ ] Same release/date with changed source commit reconciles only affected output.
- [ ] Stale same-release source commit cannot overwrite newer Feature Cache across tabs.
- [ ] Ambiguous row transitions require re-selection when continuity cannot be proven.
- [ ] Isolated malformed rows in the Seasonal projection/parser are quarantined; structural failure rejects the dataset and preserves LKG. This is a separate parser acceptance gate, not the feature-local Hamper Draft quarantine implemented by VS-02.
- [ ] Processing/stale/failed readiness gates control lookup, selection and save.
- [ ] Dirty Working State survives refresh, navigation, reload and account switch.
- [ ] Temporary Working Basket remains local-only and converts without losing selections/quantities.
- [ ] Saved Hamper create/update/archive works across two authenticated DEV devices.
- [ ] Broadcast/Replay, offline/reconnect, stale events and revision conflicts work.
- [ ] Subsequent saved-Hamper reads use local cache; no per-detail network read.
- [ ] Price/promotion/stock changes are surfaced; stock is not reserved/decremented.
- [ ] Mobile, Tablet and Desktop are independently usable.
- [ ] Dock does not obscure actionable content; test iOS Safari and Android Chrome.
- [ ] Keyboard, focus, reduced motion, screen reader and accessibility checks pass.

Do not mark complete from source presence alone. Record exact commit, tests, CI, database environment, runtime device/session evidence, untested paths and risks. DEV and Production are separate gates.
