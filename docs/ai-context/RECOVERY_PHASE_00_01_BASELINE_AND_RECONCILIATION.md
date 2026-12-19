# Recovery Phase 0–1 — Source Baseline & ED/PCR-01 Reconciliation

**Status:** Phase 0 complete; Phase 1 reconciliation complete at the documentation/architecture level. No runtime code has been changed by this audit.  
**Repository:** `banjk124-hub/retailos-home` (DEV)  
**Verified runtime baseline:** `b589434efea7dbcbd5f7303347c3936d5187a82e` — merge of PR #391, and the exact base SHA of PR #392.  
**Audit branch:** `recovery/phase0-1-ed-pcr01-reconciliation`  
**Production:** untouched.

---

## 1. Executive result

1. The remote DEV `main` ref is restored to `b589434e...`, the commit immediately before PR #392. This is not an assumption: GitHub reports PR #392's `base.sha` as the same SHA, and `main` currently points to it.
2. The post-#392 state remains preserved on `recovery/backup-main-after-pr392-2026-12-19` at `37100a4f...`. PR #392 remains in GitHub history as a merged PR; its changes are no longer in the current `main` tree.
3. The restored baseline is the PR #391 merge, not an earlier VS-00 or PR #379 baseline. The Display Hamper runtime and PR #391 changes are therefore part of the restored source.
4. The baseline's latest RetailOS CI run is successful on the exact SHA. This proves the checks that ran, not physical-device, complete ED or owner acceptance.
5. ED and PCR-01 normative documents are compatible and remain authoritative. The main gaps are between current source, view specification, platform ownership and status/handoff records—not a reason to rewrite ED or PCR-01.
6. The most important confirmed reconciliation issue is that PR #391 introduced per-session and bulk deletion while VS-01B-02 §6.2 says not to add manual delete actions in this slice. This is a source/spec divergence and must be resolved explicitly, not silently normalized.
7. No source-code fix is authorized or included in this phase. The next step is a controlled platform/presentation and runtime audit with the unresolved product decisions made visible.

## 2. Phase 0 — recovery and baseline verification

### 2.1 Remote branch state

| Ref | Verified SHA | Meaning |
|---|---|---|
| `main` | `b589434efea7dbcbd5f7303347c3936d5187a82e` | PR #391 merge; PR #392 base |
| `recovery/backup-main-after-pr392-2026-12-19` | `37100a4f8657a81efbf77ab4b5b697bf714aacbb` | State after PR #392 |
| PR #392 `base.sha` | `b589434efea7dbcbd5f7303347c3936d5187a82e` | Confirms the restoration target |

The restoration was performed by moving the remote `main` ref back to PR #392's exact base commit with an expected-SHA guard. It was a ref restoration, not a revert commit. The merged PR and its commits remain in GitHub history; the backup ref preserves the post-merge tree.

**Local checkout limitation:** this audit can verify the GitHub remote ref, but cannot inspect or reset a developer's local Windows working tree. A local checkout must fetch and align with `origin/main` separately. Do not interpret a stale local checkout as evidence that the remote ref was not restored.

### 2.2 Exact CI evidence

- Workflow: **RetailOS CI**
- Run: [50361375447](https://github.com/banjk124-hub/retailos-home/actions/runs/50361375447), run number 4357
- Head SHA: `b589434efea7dbcbd5f7303347c3936d5187a82e`
- Conclusion: **success**
- Completed checks included local-equivalent preflight, TypeScript/production builds, Cloudflare Auth Worker tests, Cloudflare Data Worker contract tests, responsive/runtime Playwright tests and Data Platform IndexedDB/recovery tests.

The commit-status endpoint has no additional status entries; the successful evidence is the Actions workflow/job itself. No claim is made that this run tested every Hamper journey, actual iOS Safari/Android Chrome, screen-reader behavior or physical hardware.

### 2.3 What PR #392 changed relative to the restored baseline

The compare from `b589434e...` to `37100a4f...` reports 22 commits and 8 changed files:

| File | Additions | Deletions | Audit relevance |
|---|---:|---:|---|
| `docs/experience-design/features/hamper-kit/FEATURE-EXPERIENCE.md` | 7 | 0 | Feature ED record |
| `docs/seasonal/hamper/IMPLEMENTATION_STATUS.md` | 17 | 0 | Status/handoff |
| `docs/seasonal/hamper/view-specs/VS-01B-02-DISPLAY-WORKSPACE.md` | 33 | 0 | Display View specification |
| `scripts/test-hamper-vs00-runtime-contract.mjs` | 8 | 2 | Static contract test |
| `src/features/seasonal/hamper/DisplayHamperWorkspace.tsx` | 69 | 90 | Display workspace runtime |
| `src/features/seasonal/hamper/display-hamper-basket.css` | 23 | 129 | Basket presentation |
| `src/features/seasonal/hamper/display-hamper-sessions.css` | 22 | 229 | Session presentation |
| `src/features/seasonal/hamper/display-hamper-workspace.css` | 17 | 17 | Workspace presentation |

Total compare statistics: 196 additions and 467 deletions. These are the changes excluded from the restored baseline. Do not reintroduce them by cherry-pick or by treating the backup branch as current source without a new review.

### 2.4 Restored baseline inventory

- Recursive Git tree query completed without truncation: 559 tracked file entries.
- The baseline includes the Display workspace, Basket, Seasonal scanner, Display data/projection and Working State modules.
- The baseline includes the PR #391 changes, including session deletion controls and the Detail/Basket reconciliation.
- It does **not** include PR #392's responsive Detail/session-dropdown changes.

---

## 3. Phase 1 — authority and document reconciliation

### 3.1 Authority order

The following hierarchy is retained:

1. Explicit current owner direction for the defined scope.
2. Current source, tests, configuration and observed runtime for implemented behavior.
3. Canonical product, experience, platform, data and domain contracts for accepted intent and invariants.
4. Official technical documentation and reproducible evidence.
5. Historical audit records, prior conversations and handoffs as investigative context only.

`AGENTS.md` and `DOCUMENTATION_AUTHORITY.md` govern how conflicts are resolved. A dated document or SHA is provenance, not proof of current behavior. A merged PR is not physical-device acceptance; green CI is evidence only for the checks it actually ran.

### 3.2 Canonical ED documents — still authoritative

| Document | Authority retained |
|---|---|
| `docs/experience-design/README.md` | ED entry point, full discipline and reading map |
| `docs/experience-design/WORKFLOW.md` | Stage 0–10 discovery, problem framing, exploration, feasibility, implementation and verification |
| `docs/experience-design/ED-ENGINEERING-TREE.md` | Discovery map across product, IA, visual/art direction, interaction, motion, rendering, data/state, platform and runtime quality |
| `docs/experience-design/EXPERIENCE-ENGINE.md` | Composition, navigation levels, choreography, motion-engine ownership and lifecycle |
| `docs/experience-design/QUALITY-GATES.md` | Independent business, workflow, interaction, visual, architecture, PCR-01 and evidence gates |

**Reconciled interpretation:** ED is the complete experience-design and experience-engineering discipline, not a CSS pass, a fixed component library or a single animation framework. CSS, TypeScript/JavaScript, WAAPI, Motion, GSAP, SVG, Canvas, WebGL/Three.js and other techniques remain available when the task warrants them. Feature-local components, visual systems and motion engines are permitted. Shared promotion is a separate evidence-based decision.

Desktop and Mobile may share business/domain/data/state contracts while independently owning presentation composition, DOM/component structure, layout, navigation rendering, interaction and motion where their operating contexts differ. A breakpoint is not a substitute for presentation ownership. No global aesthetic or technology is mandated by the ED documents.

### 3.3 Canonical PCR-01 — still authoritative

`docs/ai-context/PCR_01_PROGRESSIVE_CONTENT_REVEAL.md` is PCR-01 v1.2 and remains the application-wide data-to-experience continuity contract.

- **ED experience/interaction clock:** Page, Tab, View, Overlay and component feedback start from their own accepted triggers.
- **PCR-01 data/business clock:** data-backed content may be revealed or replaced only after valid source, validation and commit.
- The clocks may overlap; navigation and interaction must not wait for Snapshot refresh or feature computation.
- Preserve last-known-good content and employee Working State.
- Keep ordinary background transfer, parsing, validation, cache reconciliation and retry silent.
- Replace only affected valid outputs/regions; do not reset the entire Page or replay its entry transition.
- A data commit is not itself a user-facing success/acknowledgement.
- Data Platform owns verified delivery, commit and change signals. The Feature owns dataset selection, business calculations, its derived cache and Working State. ED owns the employee journey and presentation response. PCR-01 constrains continuity across those owners.

The Hamper guardrail document is principles-only; it does not replace the canonical ED/PCR-01 or the current Hamper source/domain contracts.

### 3.4 Platform policy — current authority versus historical audit

Use `docs/ai-context/PLATFORM_CAPABILITY_MATRIX.md`, `PROJECT_CONTEXT.md`, and the current platform decisions/architecture contracts for product policy. `PLATFORM_EXPERIENCE_ARCHITECTURE_AUDIT.md` explicitly identifies itself as a historical pre-SH-01 audit; it must not be treated as current source truth.

The active platform policy states:

- Shared business operation means shared domain rules, validation, data contracts and business result.
- Desktop and Mobile may independently own presentation roots, navigation rendering, information architecture, layout, density and component composition.
- A platform-only change must not leak to the other platform; a shared-contract change must be verified on both.
- Responsive rules adapt the selected platform presentation; they do not decide capability availability.
- Tablet remains **review-required**. It must not be silently inferred from a medium-width breakpoint, touch support or User-Agent.

### 3.5 Hamper-specific authority map

| Concern | Owning document/source |
|---|---|
| Three peer capabilities, employee jobs and overall Hamper experience | `docs/experience-design/features/hamper-kit/FEATURE-EXPERIENCE.md` |
| Display business rules, product/source interpretation and workflow requirements | `docs/seasonal/hamper/view-specs/VS-01A-DISPLAY-DISCOVERY.md` and owner decisions |
| Display workspace composition, Basket and Session Switcher intent | `docs/seasonal/hamper/view-specs/VS-01B-02-DISPLAY-WORKSPACE.md` |
| Hamper data/cache/Working State/commit boundaries | `docs/seasonal/hamper/PCR01_DATA_ARCHITECTURE.md` and `HMP-RD-04-ARCHITECTURE-GATE.md` |
| Current implementation and acceptance status | `docs/seasonal/hamper/IMPLEMENTATION_STATUS.md`, reverified against source and CI |
| Cross-feature ED/PCR-01 standards | Canonical ED documents and PCR-01 v1.2 |

---

## 4. Source-to-contract reconciliation findings

The following are findings on the restored `b589434e...` baseline, not on the post-#392 backup.

### 4.1 Data and Working State ownership

**Source evidence**

- `seasonalCatalogCache.ts` defines normalized Seasonal product identity, row fingerprints and row-set fingerprints; it reconciles added/changed/removed rows in an IndexedDB transaction and verifies committed metadata/rows by read-back.
- `seasonalCatalogSync.ts` reconciles the Seasonal projection and emits the Seasonal Derived Cache update event.
- `displayHamperData.ts` owns a separate Display projection with source identity/fingerprint, parser/projection versioning and read-back verification. Its integrity path preserves last-known-good data on failed validation/commit.
- The Display Working State uses separate active and retained-session stores. The IndexedDB v2 migration verifies a migrated non-empty record before removing the legacy record.
- `displayWorkingState.ts` reconciles a saved line against the latest product identity/price/stock projection while retaining the employee's line and collection intent where possible.
- `DisplayHamperWorkspace.tsx` reads the Display projection, listens for its update event, and owns the current interaction/session state.

**Reconciliation:** the code has meaningful PCR-01 building blocks and a separation between source projection and local employee work. This does not prove every PCR-01 lifecycle condition. Route-independent processing, cold-start LKG reveal, event-gap/startup reconciliation, active-screen localized update and failure recovery still require end-to-end runtime evidence against the full PCR-01 contract.

### 4.2 Desktop/Mobile presentation ownership gap

**Verified source observation**

- The Display workspace is currently one `DisplayHamperWorkspace` React component and one shared Basket component.
- The component reads `useRetailPlatform()` for scanner availability policy. The workspace presentation itself is primarily expressed through shared markup and responsive CSS.
- The workspace styles include multiple width-based groups (including 900px, 700px and 380px ranges) and repeated selector definitions across responsive sections.
- No distinct Display Desktop and Display Mobile presentation roots/components were found in the inspected Hamper source tree.

**Disposition:** this is an architecture/implementation gap against the owner-confirmed platform direction, not proof that every shared component must be duplicated. The next design must identify shared domain/use-case/state contracts and separately owned presentation compositions where the task requires them. Do not attempt to solve this solely by adding more media-query overrides.

### 4.3 Tablet scope conflict

VS-01B-02 contains a Tablet/medium-width composition section. The current platform capability matrix still marks Tablet review-required. Therefore the Tablet section is design material/proposal only until the platform policy is explicitly approved. A CSS breakpoint must not turn it into an accepted Tablet product experience.

### 4.4 Working Session deletion diverges from the View specification

- VS-01B-02 §6.2 says not to add rename, duplicate, share, archive or manual delete actions in this slice.
- PR #391's source/status record adds per-session deletion and bulk deletion of retained sessions.
- The implementation uses native `window.confirm()` for one-session and delete-all confirmation.

This is a confirmed source/spec divergence. The safety boundary that deletion targets retained sessions and does not clear active/interrupted work is recorded, but that does not resolve whether manual deletion belongs in the approved experience. Do not silently edit the spec to match code or delete the code to match the spec. Record an explicit owner decision during the next design gate. The native browser confirmation also needs ED review for visual, focus, keyboard, accessibility and platform consistency.

### 4.5 Session Switcher presentation

On the restored baseline, the Session Switcher is an overlay surface with a backdrop; its Mobile CSS adapts it into a bottom-anchored sheet. The anchored outside-click dropdown introduced by PR #392 is **not** part of the restored source.

The product contract requires explicit session choice and safe handling of active work. Whether the presentation should remain an overlay or become an anchored dropdown is a design decision to be evaluated against context, available space, dismissal, focus, keyboard/touch and Mobile/Desktop ownership—not copied mechanically from the removed PR.

### 4.6 CSS findings — candidates, not deletion instructions

Static inspection found repeated selector definitions in:
- `display-hamper-basket.css`
- `display-hamper-sessions.css`
- `display-hamper-workspace.css`

Many repeated workspace selectors occur in media-query sections and may be intentional responsive overrides. Counts alone do not establish a defect or justify deletion. The required next evidence is import/cascade tracing, matched-rule/computed-style winners and geometry/overflow captures at representative Desktop and Mobile contexts. Any consolidation must preserve intended platform behavior and remove superseded consumers rather than stacking another patch layer.

### 4.7 Test and acceptance gap

- The repository has a Hamper source-level contract script, `scripts/test-hamper-vs00-runtime-contract.mjs`. It contains many static source assertions, including Display, Basket and session contracts.
- The inspected Playwright browser suite contains general responsive/runtime and data-platform coverage, but no dedicated Hamper Display browser journey spec was found in the baseline tree.
- The baseline CI's responsive/runtime suite passing is not evidence that the Display detail/basket/session interactions were exercised end-to-end.
- Physical iOS Safari, Android Chrome, installed PWA, virtual keyboard, screen-reader and low-end device acceptance remain unverified by this audit.

**Required before closing the Display experience:** add browser-level coverage for Desktop and Mobile separately, including search/detail/add, Basket expand/collapse, detail/Basket interaction priority, session list/open/keep/discard/stay/delete policy, long content, focus/keyboard/Escape, interruption, Reduced Motion and source refresh while Working State is dirty. Physical-device checks remain a separate gate.

### 4.8 Status and handoff drift

The following records were stale or incomplete against the restored source baseline:

- `docs/ai-context/INDEX.md` still named a 2026-12-17 application baseline.
- `docs/ai-context/IMPLEMENTATION_STATUS.md` still led with the 2026-12-17 baseline and described the early Hamper clean-slate state as current.
- `docs/ai-context/AI_HANDOFF.md` still pointed to PR #379 / commit `efc4058...` and HMP-VS-01A as the next workstream.
- The Hamper domain status had a 2026-12-17 header despite later PR #390/#391 records.
- The Feature Experience Record's last verified source SHA still pointed to PR #379.
- VS-01B-02's status line referred to PR #390 and did not summarize the PR #391 follow-up.

These are status/handoff defects, not reasons to rewrite historical records. This Phase 0–1 branch updates navigation and current status metadata while retaining dated implementation history.

---

## 5. Phase 1 decisions and non-decisions

### Confirmed

- The restored source baseline is PR #391 merge `b589434e...`.
- ED and PCR-01 remain complete, separate, cooperating authorities.
- Shared domain/business/data state does not require identical Desktop/Mobile presentation.
- Desktop and Mobile presentation ownership must be independently reasoned about and regression-verified.
- Tablet remains review-required.
- Feature-local design systems, components and motion engines are allowed when bounded and justified.
- Data refresh must preserve LKG and Working State; ED navigation/interaction does not wait for the data clock.
- The PR #391 session deletion behavior is not yet reconciled with the view specification.

### Explicitly not decided or changed

- No new global design system, CSS framework, motion dependency or shared UI engine is adopted.
- No blanket CSS consolidation or deletion is approved.
- No Tablet layout is approved.
- No final choice between Session Switcher overlay and anchored dropdown is made.
- No manual-delete policy is approved by this audit.
- No business rules, price parser, stock rules, persistence schema, Supabase schema/RPC, auth, scanner lifecycle, PWA release or production setting is changed.
- No code from the post-#392 backup is reintroduced.

---

## 6. Change Impact Declaration — Phase 0–1 documentation work

**Objective:** restore a verifiable remote source baseline and reconcile the governing experience/data contracts before further implementation.

**Allowed change surface:** current-state index, repository status/handoff, Hamper implementation status metadata and this audit report.

**Runtime impact:** none. No React, TypeScript, CSS, tests, data contracts, IndexedDB schemas, service worker, deployment or backend source is modified.

**Business/data impact:** none. No business rule, calculation, stock, commit, session persistence or employee data is changed.

**Platform impact:** documentation clarifies Desktop/Mobile ownership and Tablet review status; no platform behavior is implemented.

**Regression/verification:** verify exact branch refs, source SHA, documentation links and CI on the documentation branch. CI success remains separate from runtime/device acceptance.

**Rollback:** revert the documentation-only PR or its commits. The source baseline and post-#392 backup refs remain independently recoverable.

---

## 7. Exit criteria

| Phase | Exit condition | Result |
|---|---|---|
| Phase 0 — restore and establish baseline | Exact remote main SHA, backup SHA, PR base and CI evidence verified | **Complete** |
| Phase 1 — ED/PCR-01 and authority reconciliation | Canonical standards mapped; source/spec/platform gaps and unresolved decisions recorded; stale handoffs corrected | **Complete at audit/documentation level** |
| Phase 2 — platform/presentation architecture and forensic runtime audit | Independent Desktop/Mobile ownership model, actual rendered evidence, CSS cascade and journey gaps mapped | Not started |
| Phase 3 — controlled experience design and prototype | Approved direction for each affected View/state/platform, including Session Switcher policy | Not started |
| Phase 4 — bounded implementation | Impact declaration, migration, browser tests, CI and runtime evidence per slice | Not started |

**Next controlled gate:** Phase 2. Audit the real restored Display runtime across Desktop and Mobile, establish presentation ownership and actual geometry/cascade evidence, and resolve the Session Switcher/delete-policy divergence before changing UI code.
