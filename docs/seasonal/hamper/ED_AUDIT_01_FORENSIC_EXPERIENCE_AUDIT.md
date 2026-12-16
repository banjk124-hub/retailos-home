# ED-AUDIT-01 — Hamper Forensic Experience Audit

**Audit date:** 2026-12-16  
**Repository baseline:** `main` at `91875f2cbdab50adb51941d5464221710a215b66` (post-squash merge of PR #366, as recorded in the current repository state).  
**Audit branch:** `docs/hamper-ed-audit-01-handoff`  
**Scope:** HMP-RD-05 VS-01 and VS-02 only. This is a source/documentation forensic audit and handoff record; it does not authorize a UI rewrite, business-flow change, PCR-01 change, VS-03 start, merge or deployment.  
**Evidence boundary:** repository documents and source files were inspected. No live browser session, physical device, screenshot comparison, screen-reader run, performance trace or Dock interaction was executed during this audit. Findings requiring those observations are explicitly marked unverified.

## 1. Executive determination

VS-01 and VS-02 are **implemented and merged**, and their documented automated browser/CI evidence remains valid for the exact commits tested. They are **not yet ED-closed**.

The current ED record describes the intended architecture and several implemented mechanisms, but its completion checkboxes and broad acceptance language overstate the degree of experience realization. In particular, current source confirms local implementation of shared motion primitives and responsive variants; it does not establish that every important element has a deliberate choreography, that every control has appropriate tactile feedback, or that mobile and desktop are fully distinct compositions.

The next work is a bounded **ED remediation pass across VS-01/VS-02**, not another business vertical slice. Preserve the working PCR-01/data behavior and current VS scope while correcting experience architecture, composition, state feedback, motion, overlay ownership and device evidence.

### 1.1 Three independent status dimensions

| Dimension | VS-01 | VS-02 |
|---|---|---|
| Business/source implementation | Implemented; PR #365 merged | Implemented; PR #366 squash-merged at `91875f2cbdab50adb51941d5464221710a215b66` |
| Automated acceptance | CI #3924 / run `49726247262` recorded PASS; browser coverage documented | CI #3955 / run `49730590617` recorded PASS; 6 responsive/runtime + 48 data/recovery tests documented |
| ED realization | **Partial — remediation required** | **Partial — remediation required** |
| Physical-device acceptance | Not completed; RD-06 | Not completed; RD-06 |
| Production deployment | Not claimed | Not claimed |

The previous PR #366 pre-merge state in older handoff documents is stale. The current main merge SHA is the repository status authority; do not continue to describe PR #366 as merely ready for review/merge.

## 2. Audit method and authority

Reviewed:
- Canonical ED: `docs/experience-design/README.md`, `WORKFLOW.md`, `EXPERIENCE-ENGINE.md`, `QUALITY-GATES.md`.
- Hamper ED: `docs/seasonal/hamper/ED_EXPERIENCE_ARCHITECTURE.md` and `docs/experience-design/features/hamper/FEATURE-EXPERIENCE.md`.
- PCR-01 and implementation plan: `PCR01_DATA_ARCHITECTURE.md`, `RD05_FEATURE_IMPLEMENTATION.md`, `HAMPER_WORKSTREAM_ROADMAP.md`.
- Source: `HamperCatalogExperience.tsx`, `HamperDraftLibraryView.tsx`, `hamper-vs01.css`, `hamper-vs02.css`, `HamperBuilder.tsx`, `useHamperCatalogDrafts.ts`, and `useModalFocus.ts` (where referenced by the feature).
- Shell entry: `src/App.tsx` was inspected as an entry/lifecycle source, but the full Dock/overlay host and every global stacking context have not yet been traced. HMP-12 therefore remains an explicit open audit item.

Authority rules:
- Business truth remains `BUSINESS_DOMAIN_CONTRACT.md`.
- PCR-01 remains the data/readiness/continuity authority.
- ED owns journey, surface, interaction, visual composition and motion intent.
- Journey/Shell owns global Page transition and global overlay/lifecycle responsibilities.
- DS/PS supply shared semantic foundations and shell conventions; they do not force a single feature composition.
- This audit does not promote a proposal to owner-approved design or implementation.

## 3. Findings register

Severity: **P0** = blocks safe task completion; **P1** = material experience defect or high-risk uncertainty; **P2** = quality gap; **P3** = polish/optimization. Status labels distinguish source-confirmed findings from runtime questions.

| ID | Severity | Area / affected VS | Evidence and finding | ED impact | PCR-01 impact | Required disposition |
|---|---|---|---|---|---|---|
| EA-01 | P1 | Feedback placement / VS-01, VS-02 | VS-01 renders migration warning, error and notice as document-flow blocks below the header. The same `vm.error` / `vm.notice` can also render inside the Draft Inspector under separate conditions. VS-02 renders notice/error above its workspace and recovery feedback inside the recovery section. | Can shift the workspace and duplicate the same signal in more than one owned surface; does not consistently morph/anchor feedback to the component or operation that owns it. | Keep operation outcome truthful; no changes to durability rules. | Redesign feedback ownership and stable layout. Inline text remains allowed when correction requires it; transient acknowledgement should use a stable owned region/overlay or owning-control morph. Deduplicate by operation identity. |
| EA-02 | P1 | Overlay/layer ownership / VS-01, VS-02 | Source has separate state owners for Product Detail, destination presence, mobile Draft Inspector, scanner, delete confirmation and Draft Library; VS-02 independently mounts rename/delete dialog layers. CSS includes fixed layers at VS-01 mobile detail z-index 1100, destination/delete layer 1200 and VS-02 dialog layer 1200. | Multiple surfaces can share or compete for global layer values. A complete exclusivity, priority, focus, scroll-lock, hit-testing and return-context contract is not demonstrated by source inspection alone. | Overlay state must never imply a write; only explicit Add / rename / delete operation results may change durable state. | Build a surface ownership/state-transition matrix; inspect actual portal/stacking contexts and Shell/Dock. Decide whether a feature-local coordinator or existing Journey host is the correct owner. Do not add a second global overlay manager. |
| EA-03 | P1 | Mobile workspace / VS-02 | VS-02 CSS changes the Desktop list+inspector grid into a single vertical flex column at the mobile breakpoint; the feature record describes a stacked list then inspector. | This is responsive rearrangement, not yet proof of a focused mobile retrieval journey. It can increase scroll distance and make the selected-draft context feel detached from the selected row. | No change to draft identity, owner scope, selection context or Resume semantics. | Design a mobile-first inspect/return pattern (for example, focused detail surface or inline expansion) based on task frequency and real-device behavior; preserve list position and explicit Resume. |
| EA-04 | P1 | Platform composition / VS-01, VS-02 | VS-01 uses a 760px media query and shared Product Detail component with modal/desktop mode props; VS-02 uses CSS breakpoints to reflow the same view. Browser viewport evidence exists, but physical iOS Safari/Android behavior is explicitly deferred. | Platform capability, safe-area/keyboard behavior, touch gestures, back/escape and motion interruption are not yet proven as separate platform experiences. | No effect on data ownership. Preserve draft context across platform presentation changes. | Define Desktop, iOS Safari and Android Chrome compositions/input contracts explicitly; use separate presentation components/engines where they materially improve interaction while sharing domain logic. |
| EA-05 | P1 | Element-level motion / VS-01, VS-02 | Current source uses MotionButton, MotionCascade, MotionSheet and CSS reduced-motion fallbacks. These are useful primitives, but current source/docs do not provide a complete per-element choreography inventory for each important view, nor prove that each element's trigger, origin, timeline, interruption and settled state is intentional. | Shared cascade usage can become generic screen-wide animation rather than task-specific choreography. Number/value transitions and individual text/icon/metric/button behavior are not evidenced as complete. | Data-backed values may animate only after a valid committed source/output change; navigation motion remains independent of readiness. | Create element-level inventories and timelines for each surface. Add numeric interpolation only for real value changes, with exact final value and cancellation/reduced-motion behavior. |
| EA-06 | P2 | Physical interaction / VS-01, VS-02 | MotionButton is used for many primary actions, but raw native buttons remain in product rows, draft menus, recovery actions, icon controls and dialog actions. | A shared primitive does not prove every pointer/touch/keyboard response is physically appropriate. Native controls may be valid, but must have explicit feedback and hit-target behavior. | Press/hover effects must never gate or delay the operation. | Inventory all interactive controls. Specify pointer hover, pressed, touch down/up/cancel, keyboard focus/activation, disabled reason and pending/success/error states. Use MotionButton or a local mechanism only where it improves the control; do not wrap every control mechanically. |
| EA-07 | P2 | Visual grammar / VS-01, VS-02 | Current implementation consumes semantic tokens and Surface primitives, but the two slices still rely heavily on similar bordered/rounded panels, cards, icon controls and repeated header/action structures. | Risk of a generic repeated card grammar and insufficient contrast between discovery, inspection, editing/retrieval and recovery tasks. | None, provided semantic content and state remain unchanged. | Re-compose by task grammar: Catalog discovery list, Product Detail decision surface, Add Destination decision surface, Draft Library retrieval/work queue, Draft Inspector context and Recovery preservation area. Reuse semantic tokens, not identical compositions. |
| EA-08 | P1 | Dock/workspace no-occlusion / VS-01, VS-02; HMP-12 | Roadmap records a known mobile Dock occlusion concern. This audit did not trace the full Dock host, global z-index map, visual viewport, safe-area/keyboard interaction or physical device. | Cannot declare no-occlusion or action reachability accepted. Local feature layers may interact with global Dock layers. | No direct data change. Scroll/focus must still preserve active draft state. | Keep HMP-12 separately traceable. Trace Shell/Dock and all stacking contexts, then test scroll end, open sheet, keyboard, orientation and safe-area on actual iOS/Android devices. |
| EA-09 | P2 | ED evidence integrity / VS-01, VS-02 | Feature record contains broad checked statements for shared motion, buttons, iconography and surface use, while the audit finds incomplete per-element and device evidence. Some technical status text still reports PR #366 as awaiting merge. | A checkbox can be read as full ED completion when it only means a primitive or partial implementation exists. | Preserve the correct PCR-01 acceptance claims; do not weaken or rewrite valid data behavior. | Split each discipline into Implemented / Browser-verified / Device-tested / ED-closed. Correct stale PR and CI references. |

### 3.1 Findings not yet established

The following are **not** reported as confirmed defects until runtime evidence is collected:
- Actual overlap between the Hamper surface and the global Dock at every supported viewport.
- Whether simultaneous state combinations can visibly expose two modal surfaces or leave invisible hit targets.
- Exact iOS Safari keyboard/safe-area geometry and Android back-gesture behavior.
- Frame pacing, dropped frames, CPU/GPU and memory cost of current or proposed motion.
- Screen-reader announcement order and focus behavior across all nested surfaces.
- Whether every status path duplicates in a real session; source shows separate render locations, but actual state predicates determine which are simultaneously visible.

## 4. Experience reconstruction target for VS-01 and VS-02

The audit recommends one coherent direction: **a premium, tactile retail atelier/workbench with task-specific composition grammar**. Preserve the owner-approved warm editorial intent, RetailOS semantic identity and PCR-01 behavior. Do not preserve the current component arrangement merely because it exists.

| Surface | Primary composition | Desktop | Mobile | Motion / feedback emphasis |
|---|---|---|---|---|
| Catalog | Discovery canvas; high-information continuous product list, search and source-backed price/stock hierarchy | Wide result region; contextual Product Detail inspector; no permanent basket competing for width | Full-width search/results; compact context controls; no permanently visible side panel | Arrival reveals hierarchy, not a blanket cascade; row press is immediate; search does not reset scroll; data refresh updates only changed rows after valid commit. |
| Product Detail | Focused product decision surface | Contextual inspector anchored to selected row | Purpose-built bottom sheet with landing state, progressive supporting detail and gesture/keyboard contract | Product identity and applied price lead; supporting values reveal by task priority; quantity responds physically; close reverses to exact row. |
| Add Destination | Explicit destination decision, not a generic modal form | Anchored/centered decision surface sized to selection and customer details | Short decision sheet; longer customer details may expand to a dedicated full-height form surface | Selected destination morphs locally; confirm button reflects pending only during explicit transaction; success only after durable IndexedDB result. |
| Active Draft Inspector | Current working context, separate from Draft Library | Contextual workbench rail/inspector, collapsible without losing catalog | Focused sheet or dedicated contextual surface with clear return path | Gift Set/line changes update local values; totals use exact source values and animate only when actual valid values change. |
| Draft Library | Retrieval/work queue, not a second builder dashboard | Dense list/table + contextual inspector; metadata supports scanning and action selection | List-first focused retrieval; selected detail gets a distinct view/sheet/expanded state with list position retained | Inspect is read-only; Resume is explicit; rename/delete morph their owning actions and require correct dialog semantics. |
| Recovery | Preservation and repair workspace, visually distinct from active drafts | Dedicated recovery region with provenance, reason and safe actions | Focused recovery item detail/actions; avoid action clusters that wrap ambiguously | Export/restore show operation-local pending/result; raw record remains preserved unless explicit restore succeeds. |

### 4.1 Motion and interaction specification required next

For every surface above, produce a semantic element inventory covering: title/kicker, descriptive copy, icon/art, metric/value, status, list row, control, primary action, overlay/backdrop and empty/error/recovery content.

Each material element needs:
- Stable key and owner.
- Trigger and source → target state.
- Origin/anchor, geometry, clipping and z-order.
- Timeline phase, duration/easing/spring and settle condition.
- Cancellation/reversal and interruption behavior.
- Pointer, touch, keyboard and reduced-motion response.
- Accessibility semantics and focus destination.
- Engine ownership and cleanup.

Do not animate everything. Give motion to meaningful hierarchy, spatial continuity and state change. Numeric count-up/rolling is allowed only when a real data/business value changes; it must stop on the exact committed value, never replay on a harmless rerender, and have a reduced-motion alternative.

### 4.2 Visual and interaction principles

- Distinguish surface by task, not by wrapping everything in cards.
- Use typography, whitespace, alignment, continuous rows, tonal planes and selective elevation before adding another nested panel.
- Keep operational values on stable readable surfaces; translucency is transient and optional, never blanket glass.
- Use SVG/Lucide semantic icons with consistent meaning and accessible names; no emoji as primary controls.
- Pointer, touch and keyboard feedback are distinct input states. Touch down must not wait for an animation; cancellation must return the control to rest.
- State feedback belongs to the owning element or a stable, explicitly owned region. Critical messages retain text and assistive announcement.
- No decorative effect may cover a price, stock, input, button, Dock or active work area.

## 5. PCR-01 preservation contract during ED remediation

The following behaviors are protected and must remain regression-tested:
1. Catalog consumes valid LKG Hamper Feature Cache; background cache processing remains silent.
2. Product Detail and pending quantity are transient intent; opening, inspecting or adjusting does not create or mutate a Draft.
3. Explicit Add is the local Working Draft mutation boundary.
4. IndexedDB transaction/read-back and owner/revision rules remain the source of local success truth.
5. VS-02 owner-scoped Draft listing, rename/delete CAS, quarantine preservation, export and validator-gated restore remain intact.
6. Per-Draft selected Gift Set context remains distinct from business-content revision.
7. No autosave to Supabase, Realtime mutation, cloud Draft sync or duplicate cache processor is introduced.
8. Failed refresh/write never destroys LKG or an existing Working Draft.
9. ED navigation/motion may start on accepted user action; data-backed values change only when the valid owning operation/cache result is ready.
10. No progress UI for silent PCR-01 background work.

Any proposed surface/feedback change must state whether it changes a domain mutation boundary. If it does, stop and reconcile with the domain/PCR-01 authority before implementation.

## 6. Remediation work plan — still within VS-01/VS-02

| Work item | Focus | Exit evidence | Status |
|---|---|---|---|
| ED-AUDIT-01 | Forensic audit of docs/source, discrepancy and issue register | This audit record; findings and evidence boundary recorded | **Source/documentation audit recorded; runtime audit remains open** |
| ED-RECON-02 | Reconstruct complete surface map, platform composition and overlay ownership | Approved surface/navigation/state map; Shell/Dock layer trace; no-occlusion contract | Not started |
| ED-MOTION-03 | Element-level choreography, interaction physics and engine ownership | Element inventory/timelines; interruption/reduced-motion/cleanup contract | Not started |
| ED-VISUAL-04 | Recompose visual grammar, spacing, typography, icons, surface/material and component hierarchy | Inspectable prototypes/screens at representative density and platform sizes | Not started |
| ED-PCR-05 | Reconcile every changed surface/state with PCR-01 and business truth | Data-to-UI map; protected transaction boundaries; regression matrix | Not started |
| ED-IMPLEMENT-06 | Incremental implementation in existing VS-01/02 scope | Branch/PR, focused commits, no regression, exact-head CI | Not started |
| ED-ACCEPT-07 | Browser + physical device + accessibility + performance acceptance | Browser evidence plus iOS Safari/Android Chrome, keyboard, screen-reader and performance evidence | Not started |

**Gate:** VS-03 must not begin until ED remediation and the agreed VS-01/02 acceptance gates are closed, or the owner explicitly reprioritizes the scope.

## 7. VS sequence — preserve future goals, do not start them

The following goals remain the canonical next-slice intent. This audit does not redesign or start them. Each future VS must independently run ED + PCR-01 intake before implementation.

| Slice | Goal retained | Dependency / protected boundary | Current state |
|---|---|---|---|
| VS-01 | Catalog → Product Detail → Add Destination → first owner-scoped local Working Draft, Gift Set and Product Line | LKG catalog; transient product intent; explicit durable local Add | **Implemented + merged; ED remediation open** |
| VS-02 | Draft Library; inspect/resume/switch/rename/delete; owner-scoped quarantine and recovery; per-Draft context | IndexedDB v5; local CAS; raw quarantine preservation; no remote Draft sync | **Implemented + merged; ED remediation open** |
| VS-03 | Gift Set Editor: create/select/rename/order Gift Sets, set quantity, add/edit/remove Product Lines; preserve Catalog return context | One domain source of truth for `set_quantity`, `quantity_per_set`, totals and line identity | **Planned; not started** |
| VS-04 | Collection Review and explicit Commit: customer planning fields, planned vs actual set count, per-set/group totals, price provenance, unresolved lines, price/stock changes and exact Collection confirmation | Invoke RD-04 coordinator only after valid review; preserve Draft and commit intent on unknown outcome | **Planned; not started** |
| VS-05 | Picked Gift Baskets and Collection Detail: shared committed records, cache-first read, authoritative revision, archive tombstone and explicit edit-to-draft boundary | Committed Collection is distinct from local Draft; revision-safe update; no redundant per-detail network read when cache is valid | **Planned; not started** |
| VS-06 | Legacy retirement and cross-surface integration: obsolete flat builder, single Working State mirrors, duplicate save paths, stale CSS/selectors and legacy compatibility | Consumer/call-site proof, migration/backfill/rollback evidence, deployed-client compatibility closure; Shell/Journey, scanner, Dock and PWA lifecycle regression | **Planned; not started** |
| RD-06 | Integrated acceptance: multi-draft/multi-set, pricing, offline/recovery, commit, archive, realtime, two-device and physical-device acceptance | Exact-head CI plus real runtime/device gates; no Production promotion implied | **Future acceptance phase; not started** |

## 8. Handoff / continuation protocol

At the start of a later chat:
1. Read this file first, then `RD05_FEATURE_IMPLEMENTATION.md`, `FEATURE-EXPERIENCE.md`, `ED_EXPERIENCE_ARCHITECTURE.md` and canonical ED/PCR-01.
2. Verify current `main` and open PR/branch state; do not assume the SHA in this record is still HEAD.
3. Resume at the first incomplete remediation item in §6. Do not repeat ED-AUDIT-01 unless source/main has materially changed.
4. Keep VS-01/02 scope locked until the ED remediation gate is closed.
5. Update the status table, evidence links, exact branch/head, test results and remaining blockers after each completed item.
6. Never mark ED-closed from source presence or CI alone. Report **Implemented**, **Browser-verified**, **Device-tested** and **ED-closed** independently.
7. No merge, production deploy, Supabase migration or schema change without the applicable approval.

**Next action:** ED-RECON-02 — map the full Hamper surface/navigation state machine and trace Shell/Dock/overlay stacking before changing source.
