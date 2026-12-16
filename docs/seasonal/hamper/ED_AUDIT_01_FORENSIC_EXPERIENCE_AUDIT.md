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


## 9. Video-based forensic pass — iPhone recording (53 seconds)

**Evidence:** user-provided `ScreenRecording_12-16-2026 17-14-02_1.mp4`, 512 × 1112, 30 fps, 53 seconds. The recording visibly follows the Tết Seasonal Page → Hamper inner workspace flow. Screen structure and labels correspond to `TetSeasonalPage.tsx`, `HamperCatalogExperience.tsx`, `HamperDraftLibraryView.tsx` and `BarcodeScanner.tsx`. The recording does not expose a build ID, so exact binary-to-commit identity is not independently proven; the code mapping below is source-confirmed on the audited repository baseline.

### 9.1 Time-coded observations

| Video time | Visible state | Direct observation | Source mapping / implication |
|---|---|---|---|
| 00:00 | Tết landing | Hero and three workspace choices; one active Hamper entry among unavailable destinations. | Matches `TetSeasonalPage.tsx`; this is a separate Seasonal Page, not a generic Home tab. |
| 00:02–00:06 | Catalog entry and search | The catalog surface enters; search field receives focus and keyboard consumes a large part of the viewport. | Need keyboard-aware content/scroll ownership; inspect whether the active search/result remains visible as the keyboard opens. |
| 00:08–00:12 | Product Detail | A white bottom sheet shows barcode, name, price, stock warning, identifiers and quantity stepper. The persistent Tết navigation remains visible over the lower sheet region. | Product Detail is rendered as a modal dialog on mobile; Shell navigation is outside the modal and remains visible. This conflicts with modal isolation and visually reduces usable sheet space. |
| 00:12–00:16 | Catalog list | Dense product rows with barcode, name, price, promotion and stock; red circular Add actions form a strong repeated right edge. Bottom navigation overlaps the list's lower region while scrolling. | The product list's final visible/actionable region is not reliably clear of persistent navigation in the recording. Verify scroll-end inset and hit targets, not just page padding. |
| 00:18 | Draft Library | Work queue card is followed by the Draft Inspector in the same vertical document. The inspector starts below the list rather than becoming a focused selected-draft surface. | Matches VS-02 list + inspector DOM and mobile single-column reflow. This is a sequential page stack, not a compact mobile inspect/return journey. |
| 00:20–00:28 | Active Draft Inspector | A second surface titled “Bộ quà đang làm” appears as a bottom sheet over Catalog. It contains status, Gift Set selector and line controls. Persistent Tết navigation remains above its lower content. | VS-01 active-draft panel is a fixed modal sheet. Its padding accounts for safe area but not the Shell navigation footprint. |
| 00:28–00:30 | Sheet close / return | The user returns to Catalog and the page's discovery content becomes primary again. | Need inspect whether scroll position, focus and selected context restore predictably; video alone does not prove focus restoration. |
| 00:30–00:34 | Catalog and active work | Catalog, product rows, notice and Draft entry remain visible; opening the active draft sheet again repeats the bottom obstruction. | Persistent navigation is not coordinated with the active modal sheet. |
| 00:40–00:42 | Catalog return | The catalog is again visible with the persistent bottom navigation. | No explicit compact active-work return affordance is evident in the captured viewport beyond the Draft action. |
| 00:44–00:46 | Scanner | Full-screen inverse camera surface opens, but the persistent “Trang chủ / Tết” navigation remains visible at the bottom of the scanner. | Full-screen scanner is not registered as a Shell navigation-suppressing overlay by the Hamper inner workspace. This is a confirmed source-level ownership gap and a visible video defect. |
| 00:48–00:52 | Draft Library / Catalog return | Work queue and Draft Inspector appear again; later the Catalog returns while a system notification briefly covers the top header area. | System notification is OS-owned; app should not rely on that region for critical transient feedback. Re-evaluate top safe-area/header density. |

### 9.2 Confirmed root cause — Shell navigation and inner workspace overlay are different owners

This is more than an isolated z-index value:

1. `TetSeasonalPage.tsx` registers the Seasonal Page's persistent navigation with `NAV_ITEMS = Trang chủ / Tết`.
2. Hamper is an **inner workspace** mounted inside that Seasonal Page. `HamperCatalogExperience.tsx` owns local `scannerOpen`, `draftPanelOpen`, Product Detail and destination states; it does not register a new Journey Page or replace the Seasonal Page's Shell navigation model.
3. `AuthenticatedAppShell.tsx` renders `ActivePageHost` and `PersistentShellNavigation` as sibling surfaces.
4. The active Page lives inside `.journey-page-host` (`isolation: isolate`) and `.journey-page-surface` (which uses `backface-visibility: hidden`, creating a stacking context). The Page surface is the active stacking layer.
5. Mobile Shell navigation is rendered outside that Page surface in `.shell-navigation-transition-layer--mobile` with `z-index: 90`.
6. Hamper's local fixed layers specify z-index 990 (Draft backdrop), 1000 (Draft Inspector), 1100 (Product Detail) and 1200 (Add Destination), but these values are confined inside the Page stacking context. Raising them further cannot make them outrank the sibling Shell layer.
7. The existing `useShellNavigationOverlay(active)` contract suppresses persistent navigation when a Page-owned full-screen overlay is active. Home's camera scanner and Stocktake's scanner call this hook. Hamper's `scannerOpen` state does not. Thus the video’s scanner + Tết dock combination is explained by an actual missing ownership signal, not by a CSS paint-order accident alone.

**Conclusion:** the current contract knows how to suppress Shell navigation for full-screen Page overlays, but the Hamper inner workspace does not participate in it. Separately, modal bottom sheets are being presented as `aria-modal="true"` while Shell navigation remains outside and interactive. This undermines the modal boundary for Product Detail and Active Draft Inspector even when the visual overlap were corrected.

### 9.3 Confirmed root cause — sheet geometry does not budget for Shell navigation

- The mobile authenticated Shell reserves approximately 82px + safe area for Feature Pages, and 94px + safe area for Home Pages in the Page content box.
- The Active Draft Inspector is `position: fixed; bottom: 0; max-height: 86dvh`; its bottom padding includes only a local spacing value + safe-area inset.
- The mobile Product Detail sheet is `position: absolute; bottom: 0`; its detail body reserves local spacing + safe-area inset only.
- Add Destination is a fixed full-screen layer with a bottom sheet and a sticky footer; its footer reserves local spacing + safe area only.
- The Shell navigation layer is a sibling outside the Page content box and remains on top. Page-level bottom padding therefore does not automatically protect fixed/absolute overlays.
- VS-02 Draft Library inspector is a sticky in-flow column on Desktop. At mobile it becomes part of the vertically stacked document rather than a dedicated selected-draft surface; the video confirms the long list→inspector reading sequence.

**Conclusion:** current inset handling protects document flow in some cases but does not establish an overlay-safe-area contract. Each overlay must either (a) become the top modal owner and suppress/inert Shell navigation, or (b) explicitly reserve the persistent navigation zone and remain non-modal by contract. A modal dialog must not leave an unrelated persistent navigation control active behind/above it.

### 9.4 Revised severity and remediation register

| ID | Severity | Revised finding | Required correction |
|---|---|---|---|
| EA-02A | P1 | Shell navigation is rendered outside the Page stacking context. Local Hamper overlay z-index values cannot outrank the mobile Shell navigation sibling. | Define overlay policy at the actual owner boundary. Use the existing Shell suppression contract for full-screen scanner and modal overlays where appropriate; do not create a duplicate global overlay manager. |
| EA-02B | P1 | Product Detail and Active Draft Inspector declare modal semantics while persistent Shell navigation remains visible/interactive outside the modal. | Modal isolation must include Shell navigation visibility/inertness and focus scope, not only local focus management. Verify destination and destructive dialogs too. |
| EA-03A | P1 | Draft Library mobile composition is list then inspector in one long vertical page; selected-draft inspection is not a focused mobile retrieval task. | Create a mobile-first list→detail transition with explicit back-to-list, preserved list scroll/selection and a deliberate Resume action. |
| EA-08A | P1 | Persistent Tết Shell navigation overlaps Product Detail, Active Draft Inspector and full-screen Scanner in the recording. | Add a Shell/Feature overlay visibility + geometry contract and test every overlay state at scroll end, keyboard-open and safe-area conditions. |
| EA-08B | P1 | Fixed/absolute Hamper sheets budget for safe area but not for the persistent Shell navigation. | Decide per surface: suppress/inert Shell for modal tasks, or reserve a measured Shell zone for non-modal surfaces. Do not fix by arbitrary z-index escalation. |
| EA-10 | P1 | Hamper scanner opens from inner workspace without calling `useShellNavigationOverlay`; Home and Stocktake scanner owners do call it. | Wire scanner visibility to the existing Page-owned Shell overlay signal, while retaining camera close lifecycle and lease-release completion as the authoritative exit boundary. |
| EA-11 | P2 | The video shows repeated product rows with high visual density, narrow text columns and large circular Add controls; at 512px source width, labels compete with price/stock metadata. | Reassess row information hierarchy, product identity truncation, barcode prominence, price/stock grouping and action affordance at real device width; retain barcode as identity data without letting it dominate discovery. |
| EA-12 | P2 | OS notification overlays the app's top region in the final segment. | Ensure app header and primary actions respect visual safe areas; do not place critical notices or controls in the OS notification intrusion zone. |

### 9.5 What the recording cannot prove

- Exact build commit, branch or deployed environment.
- Whether all observed taps succeeded or whether any invisible hit target intercepted them.
- Focus trap correctness, VoiceOver announcement order, keyboard dismissal policy or Android back behavior.
- Exact spring/timing curves, frame pacing, decode latency, camera lifecycle or haptic output from this recording alone.
- Whether a specific product row or quantity changed durable local data; PCR-01 transaction correctness still requires browser/storage evidence.
- Desktop composition. This is an iPhone-only recording and cannot be used as desktop acceptance evidence.

### 9.6 Audit status after video

ED-AUDIT-01 is now **Video + source-correlated forensic audit**, not ED closure. The video confirms multiple P1 experience defects and exposes the Shell/Feature overlay ownership gap. It also changes the next-step order: before visual redesign or motion polish, ED-RECON-02 must resolve the navigation/overlay contract and define the task-specific mobile composition. Then ED-MOTION-03 and ED-VISUAL-04 can be completed against the corrected surface map.

**Updated immediate next action:** ED-RECON-02A — Shell/Feature overlay ownership and modal isolation; then ED-RECON-02B — mobile surface journey reconstruction for Catalog, Product Detail, Active Draft Inspector and Draft Library. No feature source change is authorized by this audit update alone.


---

## 10. Expanded ED forensic pass — visual language, component craft, motion and platform

**Purpose:** Extend the first source/video pass across the complete ED discipline. This section does not replace §3–§9; it adds findings from the actual VS-01/02 implementation and identifies where source inspection cannot substitute for rendered/device evidence.

### 10.1 Evidence boundary and files inspected

Additional source inspected on the audit branch:
- `src/features/seasonal/hamper/HamperCatalogExperience.tsx` — 493 lines.
- `src/features/seasonal/hamper/HamperDraftLibraryView.tsx` — 342 lines.
- `src/features/seasonal/hamper/hamper-vs01.css` — 262 lines.
- `src/features/seasonal/hamper/hamper-vs02.css` — 450 lines.
- `src/features/seasonal/hamper/useHamperCatalogDrafts.ts` — 483 lines.
- `src/features/seasonal/hamper/useModalFocus.ts` — 60 lines.
- Shared primitives: `Surface.tsx`, `surface.css`, `MotionButton.tsx`, `MotionCascade.tsx`, `MotionSheet.tsx`, `motion.css`, motion tokens/presets and `Icon.tsx`.
- Shell ownership: `TetSeasonalPage.tsx` and `src/platform/shell/AuthenticatedAppShell.tsx`.

This is a source-correlated assessment. The supplied iPhone video remains the only direct rendered evidence in this audit. It does not prove exact binary-to-commit identity. No fresh live browser, desktop, Android, VoiceOver/TalkBack, performance or frame trace was performed in this pass.

### 10.2 Visual language and surface findings

| ID | Severity | Finding and evidence | Required disposition |
|---|---|---|---|
| EA-13 | P1 | **The declared visual direction is not demonstrated as a fully realized visual system.** VS-01 defines local aliases for panel/canvas/line/soft/accent, while VS-02 defines a second alias set for paper/canvas/soft/line. Both largely resolve to the same global semantic surfaces. The source contains tonal panels, borders, radii and elevation, but no complete component-to-surface grammar proving how Catalog, product identity, draft work queue, inspector, recovery and decision surfaces should differ in material, depth, density and visual hierarchy. The video shows a plain white Product Detail sheet and dense list rows, but cannot establish every desktop visual defect. | Produce a per-task visual language and surface grammar, not a color-token pass. Define material/edge/depth/contrast/geometry and component composition per surface. Compare rendered VS-01 and VS-02 at representative states. |
| EA-14 | P1 | **Component craft is uneven and frequently falls back to raw native controls.** Hamper uses `MotionButton` for some primary actions, but many controls are native `button` elements: product open, icon actions, stepper, search clear, destination tabs, draft actions, overflow menu, recovery actions and dialog controls. Native controls are not inherently wrong; the defect is that there is no demonstrated shared craft/state contract ensuring their visual, tactile and accessibility quality is equivalent. Several are styled only with local background/border/cursor rules. | Inventory every control and choose the right family deliberately. Build or adapt component-local treatment where semantics demand it. Verify hover, press, focus, selected, disabled, pending and outcome states individually. Do not mechanically wrap every native button in one component. |
| EA-15 | P1 | **The motion primitives do not prove element-level choreography.** `MotionCascade` adds phase/step data attributes; shared CSS animates direct children with one short vertical settle and fixed nth-child delays. `MotionSheet` applies a generic sheet entrance/exit. This provides reusable motion behavior but does not specify independent timing, spatial origin, state morph, semantic emphasis or interruption for each meaningful text, icon, price, stock value, action and status element. The VS-01 catalog uses a cascade around the workspace, not a full choreography map. | Create an element-level motion inventory for each VS-01/02 view and overlay. Every meaningful element gets a deliberate animate/morph/static decision. Define nested timeline ownership, interruption, reverse, focus/hit-test handoff and settle. |
| EA-16 | P1 | **MotionButton's existence is being mistaken for complete physical feedback.** The wrapper forwards `motionState` and `motionPhase` as data attributes, but feature call sites generally rely on defaults (`idle` and `press`). Shared CSS provides a short transform/box-shadow transition and Surface's generic active scale. That does not establish the soft, elastic contact response, release/settling, accepted/pending/result morph or consistent treatment across raw buttons. | Define physical interaction per control class and input modality. Immediate contact response must be distinct from async operation state. Implement owning-element state morphs only where they communicate a real state. |
| EA-17 | P2 | **Surface abstraction is semantic but visually shallow by itself.** `Surface` exposes six variants (`panel`, `control`, `raised`, `floating`, `inverse`, `brand`) and a generic interactive flag. Its CSS mainly maps those variants to fill, border/elevation and generic hover/active. It is a useful base primitive, not proof of a designed card, inspector, work queue item, recovery object or product row. Reusing it without additional composition can flatten different information roles into similar shells. | Retain Surface as a low-level semantic foundation where useful. Design higher-level feature surfaces with distinct geometry, hierarchy, content composition and local material treatment. Do not add variants without a demonstrated semantic role. |
| EA-18 | P2 | **Icon consistency is not equivalent to icon craftsmanship.** The feature imports Lucide symbols directly and the shared `Icon` wrapper normalizes size/stroke and accessibility label. This does not establish optical alignment, icon-to-label relationship, per-state transitions, silhouette balance, or whether an icon is the correct metaphor for the action. The Tết page also uses its own Lucide set. | Audit each icon in context: semantic metaphor, optical scale, stroke/fill, baseline, visual weight, hit target, state variants and motion. Use bespoke SVG or a different asset/rendering path when the generic icon is insufficient. |
| EA-19 | P2 | **Repeated card/panel grammar is not yet justified by task.** VS-01 uses raised product and draft cards, while VS-02 uses raised draft cards, panel empty/loading states, bordered inspector and repeated bordered Gift Set sections. Some repetition is appropriate, but no evidence demonstrates that each use was selected for its task rather than inherited from available primitives. | Recompose by task grammar: discovery, retrieval/work queue, focused inspection, recovery and decision. Use lists, editorial rows, grouped ledgers, split workspaces, anchored controls or other patterns where stronger. |
| EA-20 | P1 | **The mobile Draft Library does not change its interaction grammar.** Source keeps the list and selected inspector in the same document and CSS changes the desktop grid into a vertical flow. The video confirms the list followed by the inspector. Selection is not a focused mobile detail transition. | Mobile: focused selected-draft surface with explicit back-to-list, preserved list scroll/selection and an intentional Resume action. Desktop may retain list + contextual inspector when it improves retrieval. |

### 10.3 Motion, state and interaction findings

| ID | Severity | Finding and evidence | Required disposition |
|---|---|---|---|
| EA-21 | P1 | **Feedback placement remains document-flow driven.** VS-01 renders migration warning, error and notice after the header when the relevant sheet/panel is not active, then conditionally moves the same error/notice into the inspector or destination surface. VS-02 places notice/error before the main layout; recovery feedback appears inside recovery content. These conditions can move the workspace and change feedback location according to which panel is open. | Define a feedback ownership map by operation and severity. Reserve stable layout space only for persistent, task-relevant status; use anchored local feedback, an owned toast/overlay or morphing control for transient acknowledgement. Keep actionable validation beside the field. Prevent duplicate presentation of one operation result. |
| EA-22 | P1 | **The shared motion system is primarily CSS preset-driven and lacks a demonstrated feature timeline controller.** Motion tokens and presets are present, but the feature does not show a Hamper-specific controller coordinating Catalog→Detail, Detail→Destination, Draft Library→Draft Inspector, Scanner entry/exit and nested component state. | Choose the appropriate controller/engine per transition. A typed TS/JS timeline/state machine, WAAPI, Motion, GSAP or a hybrid is permitted. Explicitly assign one owner per animated property and surface. |
| EA-23 | P2 | **Data-state and visual-state ownership are not yet integrated as a complete component contract.** Surface can receive arbitrary attributes through props, and MotionButton has a limited motion-state union, but the source does not demonstrate a uniform mapping from durable local mutation result to the owning control's saved/success/error/recovery presentation. | Define action lifecycle contracts and map actual domain result to the owning component. Keep pending distinct from success; unknown outcomes remain unknown. Never make animation completion the persistence signal. |
| EA-24 | P2 | **Generic cascade timing can create arbitrary delays and incomplete coverage.** The shared cascade applies a common entrance to direct children and explicit stagger delays only through a limited set of child positions. It is not content-aware and does not define element semantics or nested ownership. | Avoid using one cascade as a substitute for screen choreography. Use explicit keyed timelines or component-level transitions for important content; static elements remain static by design. |
| EA-25 | P2 | **Reduced-motion support exists but needs end-to-end verification.** Shared motion CSS and Hamper styles include `prefers-reduced-motion` handling. Source presence alone does not prove all motion engines, gestures, Canvas/WebGL loops or state morphs will respect the setting. | Centralize the effective motion preference for every engine and test the complete interaction path with OS Reduce Motion enabled. Preserve state meaning and immediate feedback. |

### 10.4 Platform, responsive and accessibility findings

| ID | Severity | Finding and evidence | Required disposition |
|---|---|---|---|
| EA-26 | P1 | **Hamper's platform differentiation is predominantly viewport-width based.** `HamperCatalogExperience` uses `matchMedia('(max-width: 760px)')`; VS-01/02 CSS uses width breakpoints. This can produce responsive geometry but does not itself distinguish iOS Safari, Android browser, pointer/keyboard, touch, hardware back, safe-area/keyboard behavior or platform-specific gesture expectations. | Build a capability/input/platform matrix. Share business capability, not necessarily view composition or gesture model. Add platform-specific implementations only where verified behavior justifies them. |
| EA-27 | P1 | **Modal isolation is local, not complete at the application boundary.** `useModalFocus` captures and restores focus and traps a subset of focusable elements inside a dialog. It does not itself inert the Shell sibling, suppress Shell navigation, coordinate nested overlay priority or prove scroll locking. The video and Shell source confirm that persistent navigation can remain outside/above modal surfaces. | Define one explicit modal ownership contract spanning Page and Shell: visibility/inertness, focus scope, scroll lock, Escape/back, stacking, hit testing, safe area and return context. Reuse the existing Shell suppression signal rather than introducing a duplicate manager. |
| EA-28 | P2 | **The current focusable-element query is narrow.** `useModalFocus` queries buttons, inputs, selects, textareas and tabindex elements; anchors and contenteditable controls are not included by the selector. | Audit actual dialog descendants and use a robust focus-management primitive/contract that handles all supported focusable types, disabled/hidden elements, nested dialogs and platform keyboard behavior. Test keyboard and screen reader, not only source logic. |
| EA-29 | P2 | **Hit-target and small-control quality requires device verification.** VS-01 stepper buttons are 30×30 CSS px; VS-02 inspector close is 34×34 and overflow menu 38×38. Larger touch targets or deliberate adjacent hit areas may be needed on mobile. | Measure actual interactive target boxes and spacing on physical devices; distinguish visible glyph size from hit-target size. Do not claim conformance from CSS dimensions alone. |
| EA-30 | P2 | **Keyboard and scroll ownership under mobile input is not proven.** The video shows search focus and the iOS keyboard consuming substantial viewport height. Current evidence does not establish that the active result, detail sheet, sticky footer or focused field remains reachable under keyboard/visual viewport changes. | Test keyboard-open, keyboard-close, scroll-to-end, orientation and safe-area states on iOS and Android. Define which region owns scrolling and focus restoration. |

### 10.5 Cross-branch implications and required reconstruction

These findings overlap; fixing one branch in isolation can create a new defect elsewhere:

- Changing the Catalog row to a more expressive card affects density, search-result scan speed, hit targets, motion and mobile keyboard visibility.
- Changing Product Detail from a sheet to another surface affects Shell ownership, back semantics, focus restoration, shared-element continuity, safe-area geometry and scanner handoff.
- Changing Draft Library to a focused mobile detail affects selection state, list scroll retention, Resume semantics, keyboard/back behavior and animation lifecycle.
- Changing feedback from inline notices to morphing controls affects accessibility announcements, persistence truth, error recovery and layout stability.
- Introducing GSAP/Motion/WAAPI/Canvas/WebGL without property ownership and cleanup can conflict with existing CSS animations and React unmount behavior.

Therefore ED remediation must be designed as a coordinated feature experience, not a series of unrelated CSS tickets.

### 10.6 External technical research — verified official references

The following sources were inspected to expand the implementation solution space. They are technical evidence, not automatic adoption decisions:

- MDN, [Using the Web Animations API](https://developer.mozilla.org/en-US/docs/Web/API/Web_Animations_API/Using_the_Web_Animations_API): WAAPI exposes playback control such as cancel/reverse and supports explicit style commitment; indefinite filling animations can retain resources and complicate style precedence.
- Motion, [React layout animations](https://motion.dev/docs/react-layout-animations): layout and shared-element transitions can be expressed with `layout` / `layoutId`; scrollable/fixed containers require explicit handling, and scale-based layout animation can distort child content.
- Motion, [React gestures](https://motion.dev/docs/react-gestures): hover, tap, pan, drag, focus and in-view are separate input/gesture affordances and can be mapped to distinct visual responses.
- GSAP, [gsap.context()](https://gsap.com/docs/v3/GSAP/gsap.context/): context scoping and `revert()` support deterministic cleanup of animations and ScrollTriggers in component lifecycles.
- web.dev, [High-performance CSS animations](https://web.dev/articles/animations-guide): evaluate rendering-pipeline impact; transform/opacity often stay on the compositing stage, while layer promotion and `will-change` should not be applied indiscriminately.
- W3C WAI, [WCAG 2.3.3 Animation from Interactions](https://www.w3.org/WAI/WCAG22/Understanding/animation-from-interactions): non-essential interaction-triggered motion should be disableable; reduced-motion preference is a key mechanism.
- MDN, [prefers-reduced-motion](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/At-rules/@media/prefers-reduced-motion): platform settings can request removal, reduction or replacement of non-essential motion.
- Three.js, [Cleanup](https://threejs.org/manual/pages/cleanup.html) and [Disposing objects](https://threejs.org/manual/pages/how-to-dispose-of-objects.html): geometries, materials and textures require explicit resource disposal; GPU resources cannot be assumed to be garbage-collected like ordinary JS objects.
- Airbnb Lottie Web, [Usage](https://github.com/airbnb/lottie-web/wiki/Usage): the player exposes playback controls/events and an explicit `destroy()` lifecycle; motion assets still need payload, renderer, interaction and cleanup evaluation.
- MDN, [Optimizing Canvas](https://developer.mozilla.org/en-US/docs/Web/API/Canvas_API/Tutorial/Optimizing_canvas): offscreen prerendering, layered canvases, batching and avoiding repeated expensive drawing are relevant when Canvas is justified.
- MDN, [OffscreenCanvas](https://developer.mozilla.org/en-US/docs/Web/API/OffscreenCanvas): rendering can run in a worker context, but support and transfer/lifecycle constraints must be checked for the actual target browser.
- MDN, [WebGL best practices](https://developer.mozilla.org/en-US/docs/Web/API/WebGL_API/WebGL_best_practices): budget GPU memory, handle context loss and delete resources deliberately; WebGL capability does not imply unlimited device capacity.
- MDN, [View Transition API](https://developer.mozilla.org/en-US/docs/Web/API/View_Transition_API): browser-native view transitions are a distinct snapshot-based mechanism; they require deliberate focus/reading-position handling and progressive fallback. Chrome's [same-document transition guidance](https://developer.chrome.com/docs/modern-web-guidance/guides/ui-behaviors/same-document-transitions) explicitly calls out temporary-name cleanup, reduced motion and focus routing.

Research implications:
1. No single engine should own all Hamper motion by default.
2. A hybrid approach is valid only with explicit property ownership, timeline boundaries and cleanup.
3. Rich visual effects must be progressive enhancements; core task flow must remain usable without GPU effects.
4. Accessibility and lifecycle are design requirements, not post-implementation patches.
5. The correct next step is to prototype high-risk transitions and surfaces against the actual RetailOS shell and target devices before selecting dependencies.

### 10.7 Revised ED remediation work map

The previous narrow next-step wording in §9.6 is superseded by this coordinated work map:

1. **ED-RECON-02 — Comprehensive experience reconstruction:** complete inventory of VS-01/02 journeys, views, surfaces, components, content, state and platform variants; resolve Shell/modal ownership and mobile task flow as sub-workstreams, not as the entire audit.
2. **ED-VISUAL-03 — Visual language & surface reconstruction:** art direction, surface grammar, typography, color, icon craft, component families, composition grammars and density.
3. **ED-INTERACTION-04 — Interaction & component craft:** pointer/touch/keyboard, physical feedback, control affordances, state morphs, validation and feedback ownership.
4. **ED-MOTION-05 — Motion & rendering engineering:** per-element choreography, engine selection, TS/JS controllers where needed, interruption, cleanup, reduced motion and performance.
5. **ED-PLATFORM-06 — Journey & platform reconstruction:** Shell/Feature overlay ownership, modal isolation, Desktop/Mobile composition, iOS/Android capability differences and keyboard/safe-area behavior.
6. **ED-PCR-07 — Experience/data reconciliation:** verify every visual state against Working Draft, owner scope, LKG, persistence, CAS, recovery and truthful operation outcomes.
7. **ED-IMPLEMENT-08 — Incremental VS-01/02 remediation:** implement approved work in reversible vertical slices; no VS-03 expansion.
8. **ED-ACCEPT-09 — Integrated acceptance:** visual/browser inspection, responsive and platform tests, physical iOS/Android, accessibility, performance and regression.

**Current disposition:** source inspection has exposed additional P1/P2 gaps; this is a deeper audit update, not a declaration that every surface has been inspected in a live runtime or that ED remediation is complete. The next audit increment must continue with exact component/screen inventories and rendered evidence. No source implementation, merge or deployment is authorized by this documentation pass.


---

## 11. ED forensic continuation — test observability, modal contract and scanner handoff

This pass inspected the feature browser fixtures, the exact Playwright assertions, shared overlay contracts and the scanner component/lifecycle bridge. It narrows what the existing automated evidence can and cannot establish.

### 11.1 Test architecture and evidence coverage

| ID | Severity | Finding and evidence | Required disposition |
|---|---|---|---|
| EA-31 | P1 | **VS-01/02 browser fixtures bypass the authenticated Shell.** `tests/fixtures/hamper-vs01.tsx` mounts `HamperBuilder` directly under `MotionProvider` / `MotionBoundary`; it does not mount `AuthenticatedAppShell`, `ShellNavigationProvider`, `PersistentShellNavigation`, Tết Page or the Journey host. Both VS-01 and VS-02 specs use this fixture. Consequently, these tests cannot detect the observed Shell dock overlap, Shell overlay suppression omission, Page stacking-context boundary or actual modal isolation against persistent navigation. | Add a small integrated authenticated-Shell browser fixture or a full-app Playwright path for the critical overlay journeys. Assert navigation is absent/inert, focus is contained, background cannot be interacted with, scroll is locked, and the correct navigation returns after close. Keep the isolated fixture for fast feature/domain tests. |
| EA-32 | P2 | **Some presentation assertions test implementation fingerprints, not the experience contract.** VS-01 asserts that a breakpoint string, named keyframe, color-mix support rule and line-warning selector exist, and that mobile workspace display is `block`. It also captures screenshots and does test reduced-motion duration and some focus restoration. The presence of a keyframe does not prove the intended elements animate correctly, timing/order is correct, or motion is interrupted safely. | Retain useful structural checks but add outcome assertions: rendered geometry/occlusion, target hit testing, focus and scroll restoration, transition phase/timing, reduced-motion alternative, and stable state after interruption. Use visual regression with stable fixture data and inspect the captured screenshots rather than treating their creation as acceptance. |
| EA-33 | P1 | **VS-02 mobile acceptance currently confirms a stacked list/inspector, not a focused mobile retrieval journey.** The spec expects `.hamper-vs02__layout` to become `display:flex`, selected card `aria-pressed=true`, inspector name visible and no horizontal overflow. This exactly validates the current vertical document composition; it does not assert a selected-draft route/surface, back-to-list action, preserved list scroll, keyboard behavior or focus transfer. | Replace the mobile acceptance target with a task-level journey: select → focused detail → Resume or explicit back → return to same list position/selection. Verify desktop keeps the contextual inspector where useful. |
| EA-34 | P2 | **The Shell contract regression test is source-text based and does not include Hamper as a required overlay owner.** `scripts/test-shell-navigation-contract.mjs` asserts the generic Shell hook and Home/Stocktake scanner integrations, but the checked source assertions do not require Hamper's `scannerOpen` to register with the hook. This leaves the exact omission found in the feature source undetected. | Add a Hamper-specific assertion only after the chosen scanner/overlay lifecycle contract is implemented. Prefer an integration behavior test over a string-only assertion. |

### 11.2 Shared modal and scroll-lock contracts

| ID | Severity | Finding and evidence | Required disposition |
|---|---|---|---|
| EA-35 | P1 | **Hamper modal surfaces do not participate in the documented shared body scroll-lock service.** The repository already has `useBodyScrollLock(active)` backed by reference-counted `acquireBodyScrollLock`; `UI_OVERLAY_ARCHITECTURE.md` says modal/backdrop layouts must use this shared service and must not implement independent overflow snapshots. The inspected Hamper experience, `useModalFocus`, Draft Library and `BarcodeScanner` do not import/call this hook. | Assign scroll-lock ownership to the top modal/full-screen owner and acquire/release through the existing shared service. Coordinate nested dialogs so the reference count remains valid. Test iOS body scroll and position restoration on a physical device. |
| EA-36 | P1 | **Scanner declares modal semantics without a complete modal interaction contract.** `BarcodeScanner` renders `role="dialog"`, `aria-modal="true"` and a labelled heading, but does not use the Hamper focus helper or another focus-scope primitive. Source inspection shows no explicit initial focus, Tab containment or focus restoration in the component. It also lacks Shell suppression and shared body scroll lock. | Treat scanner as a full-screen modal surface: register Shell suppression, acquire body lock, establish focus scope and initial focus, restore focus to the scanner trigger, and coordinate Escape/Back only with the scanner's existing close gate and camera lease lifecycle. Do not bypass camera teardown to satisfy a visual transition. |
| EA-37 | P2 | **The local modal focus helper is a minimal trap, not a complete reusable focus-scope implementation.** It selects buttons, inputs, selects, textareas and tabindex elements; it does not include anchors or contenteditable elements, nor filter all hidden/inert descendants. It captures the active element, focuses the first match and traps Tab at the endpoints. It is useful for current simple dialogs but its name/usage must not be mistaken for full application modal isolation. | Either constrain and document this helper for the exact simple dialog descendants, or adopt/extend a verified focus-scope primitive for richer dialogs. Keep Shell inertness, scroll lock and stacking as separate ownership concerns. |

### 11.3 Scanner entry, result and exit lifecycle

| ID | Severity | Finding and evidence | Required disposition |
|---|---|---|---|
| EA-38 | P1 — verify in runtime | **The one-shot scanner result path appears to unmount before its presentation exit milestone.** In `BarcodeScanner`, the single-result wrapper sets `isClosing=true` and calls the feature's `onDetected`. Hamper's caller immediately executes `setScannerOpen(false)` in that callback. The scanner's `finishClose` / `tryCompleteClose` path expects a presentation animation event plus camera lease release and disposal milestones before calling `onClose`; immediate parent unmount can prevent that presentation event. The scanner hook does invoke asynchronous `session.close()` during effect cleanup, so this is not evidence that the camera is necessarily leaked; it is evidence that the intended coordinated exit callback/animation may be bypassed. | Verify with a real one-shot scan and lifecycle logs. Keep the scanner mounted until its own close coordinator reports completion, then let the feature clear `scannerOpen`. Confirm camera lease release, session disposal, focus return and Shell navigation restoration. Preserve the existing scanner lifecycle contract. |
| EA-39 | P2 | **Scanner trigger focus return is not explicitly owned by Hamper.** Product Detail captures and restores its trigger, and the Draft panel has a return-focus path. The scanner-open path shown in Hamper does not retain the scanner button as a focus-return target. | Capture the invoking trigger when opening scanner and restore it only after the scanner exit/camera teardown gate has completed and the trigger remains connected. |

### 11.4 Important evidence distinction

The following are now source-confirmed:
- Hamper browser fixtures mount the feature in isolation and omit the authenticated Shell/Journey navigation layer.
- VS-01 presentation checks include CSS rule presence and screenshots, while also having meaningful reduced-motion and focus assertions.
- VS-02 mobile test explicitly validates the vertical list-plus-inspector composition.
- The shared body scroll-lock service exists and is documented as the modal lock coordinator; the inspected Hamper surfaces and BarcodeScanner do not call its hook.
- BarcodeScanner has an explicit multi-milestone close coordinator, while the Hamper single-result callback immediately clears the parent's scanner-open state.

The following remain runtime-unverified:
- Whether the one-shot scan path visibly skips its exit animation on all target browsers.
- Whether camera teardown always completes safely during the immediate unmount path.
- Actual background scroll, focus escape, touch hit testing and screen-reader behavior with the full Shell mounted.
- iOS Safari and Android Chrome behavior under keyboard, safe area, orientation and browser lifecycle changes.

### 11.5 Updated next verification sequence

1. **ED-RECON-02C — Integrated Shell fixture and modal contract:** reproduce scanner, Product Detail, Draft Inspector, Destination and destructive dialog inside the real authenticated Shell.
2. **ED-RECON-02D — Scanner close/focus/scroll lifecycle:** trace one-shot result, manual close, interrupted close, page hide/show, camera lease release, focus restoration and Shell return.
3. **ED-RECON-02E — Draft Library mobile retrieval:** prototype focused mobile detail and back-to-list retention; do not accept vertical stacking as the final experience merely because it has no horizontal overflow.
4. **ED-RECON-02F — Presentation test quality:** convert key assertions from CSS fingerprints into observable task, geometry, accessibility and motion outcomes.
5. Continue ED-VISUAL-03, ED-INTERACTION-04, ED-MOTION-05, ED-PLATFORM-06 and ED-PCR-07 as the coordinated reconstruction defined in §10.7.

**Current disposition:** this pass extends the forensic evidence; it does not authorize source changes. VS-01/02 remain implementation-complete but ED-partial. No scanner fix, modal refactor, VS-03 work, merge or deployment was performed.


---

## 12. ED-RECON-02C — integrated Shell and modal remediation checkpoint

**Execution branch:** `docs/hamper-ed-audit-01-handoff` (PR #367).  
**Scope:** VS-01/VS-02 experience remediation only. No business schema, migration, PCR-01 mutation boundary, Worker, deployment or VS-03 work.

### 12.1 Source changes now present in this PR

| Area | Change | Contract preserved |
|---|---|---|
| Hamper overlay owner | `HamperCatalogExperience` now registers blocking overlay state through `useShellNavigationOverlay` and acquires `useBodyScrollLock` for scanner, destination, destructive confirmation, mobile Product Detail/Draft Inspector and Draft Library child dialogs. | Existing Shell owner registry and reference-counted body-lock service remain the only shared owners; no parallel overlay manager. |
| Draft Library child dialogs | `HamperDraftLibraryView` reports rename/delete modal presence to the Hamper Page owner. | The Library retains ownership of its dialog state and callbacks; the parent only coordinates Shell visibility and scroll lock. |
| Focus scope | `useModalFocus` now includes links/contenteditable controls, excludes hidden/inert/aria-hidden/non-rendered descendants, handles focus leaving the dialog, and restores only a still-connected trigger. | Existing local feature focus helper remains local; no global focus manager introduced. |
| Scanner focus and exit | `BarcodeScanner` now captures/restores invoking focus, contains Tab, routes Escape through the existing close coordinator and stays mounted until its own close milestones complete. Hamper no longer clears `scannerOpen` in the immediate one-shot detection callback; it waits for scanner `onClose`. | Camera lease, session disposal and scanner close coordinator remain authoritative; no decoder/camera engine rewrite. |
| Mobile Draft Library geometry | VS-02 mobile bottom reserve now accounts for the fixed mobile Shell Dock plus safe area. | Existing Dock remains Shell-owned; no duplicate navigation or content mutation. |

### 12.2 Integrated fixture and test coverage added

- Added `tests/fixtures/hamper-auth-shell.html` and `hamper-auth-shell.tsx`. The fixture mounts the real `ShellNavigationProvider`, `JourneyControllerProvider`, `AuthenticatedShellPresentationRoot`, `ActivePageHost`, `PersistentShellNavigation`, Journey registry and actual Tết → Hamper entry path. It keeps the existing isolated VS-01/VS-02 fixture for fast domain tests.
- Added `tests/browser/hamper-auth-shell.spec.ts` to the Data Platform Playwright configuration.
- Browser scenarios now exercise: authenticated Home → Tết → Hamper entry; Product Detail modal; Add Destination modal; Escape/exit; Shell suppression/restoration; body scroll lock/release; focus containment/restoration; Draft Library destructive dialog; mobile inspector-to-Dock clearance; scanner full-screen Shell suppression and focus presence.
- The existing VS-01/VS-02 suites remain in place; this integration fixture supplements rather than replaces them.

### 12.3 Verification state and evidence boundary

- First exact-head CI attempt `49808399659` failed during preflight because `scripts/test-seasonal-tet-data.mjs` still asserted the old source string `previousFocus?.focus()`. The implementation now guards `previousFocus?.isConnected`; the source assertion was updated to verify that connected-trigger contract instead of the obsolete implementation fingerprint.
- A subsequent exact-head CI run `49808628225` was started after the assertion correction. Its result must be read from the exact current PR head before 02C is marked closed.
- No local shell, browser or physical-device execution was available during this source-edit pass. Do not claim Playwright scenarios passed until the CI job and its artifacts are inspected.
- The scanner integration test uses an iPhone user-agent override in Chromium to exercise the feature's device gate; it is not a physical camera test. Camera permission/hardware, iOS Safari and Android Chrome still belong to runtime/device acceptance.
- No camera leak is inferred from the prior source risk; this change preserves the existing multi-milestone close coordinator and removes the premature parent unmount.

### 12.4 02C closure criteria

02C is not closed until all of the following are true:
1. Exact-head preflight and TypeScript/production build pass.
2. Full required RetailOS CI passes, including the new authenticated Shell Playwright suite and existing Data Platform/browser suites.
3. CI artifacts/logs are reviewed; failures are fixed at their owner and the full workflow reruns on the updated PR head.
4. The PR diff is reviewed for accidental business/PCR-01/dependency/migration/deployment changes.
5. Remaining physical camera, iOS/Android, screen-reader and performance checks are explicitly handed to the appropriate later acceptance gate; they must not be falsely marked as browser-complete.

**Current status:** source remediation and integration coverage are committed to PR #367; exact-head CI is pending verification. 02C remains **In Progress**, not Closed. Continue within 02C until its gates close; do not start 02D/VS-03 by assumption.


### 12.5 Exact-head CI diagnosis and fixture correction — 2026-12-16

The next exact-head run is now known and must replace the older pending-only note above:

- CI run **#4005 / 49835001434**, head `7d2bb7daa7cc57ddb0646f26554730f400e56670`, completed **FAIL**. Preflight, TypeScript/production build, Auth Worker, Data Worker and responsive/runtime checks passed. Data Platform passed **48/50**.
- Failure 1: the new authenticated-shell test used `getByRole('button', { name: /Bản nháp/ })`, which matched both the active Draft count control and the “Bản nháp có sẵn” tab. This is an ambiguous test locator, not evidence of a business defect. The test now targets the exact accessible name `Bản nháp có sẵn`.
- Failure 2: the scanner test did not reach the Tết page heading. Review showed that the fixture injected a synthetic Journey button outside the real Home experience and used `click({ force: true })`; this bypassed real hit-testing and did not validate the actual employee entry path. The fixture now removes that synthetic control and the test clicks the real Home `SeasonalLaunchers` Tết button with normal Playwright hit-testing. The `force` option is removed.
- The scanner test now applies its iPhone user-agent identity only after the authenticated Home/Journey has mounted. The device-capability simulation therefore cannot affect application boot. This remains a Chromium simulation, not physical iOS acceptance.
- Corrections are committed as `06e159c99639dd64076b74b4eb89e7546df18982` (real Home entry and exact locator), followed by `25e0274ba77dbad423958323fe335e00182516ed` (remove synthetic fixture navigation trigger). The ED scope-lock addendum is committed as `486cd2f769e85d2a11583c38dcb3fc12c7258878`.
- CI run **#4006 / 49844688786** was started on the source-correction head `25e0274ba77dbad423958323fe335e00182516ed`; it is not evidence for the later documentation head and must not be used to close the current PR. The latest documentation head must complete the full workflow independently.

**Interpretation:** the earlier synthetic-trigger test was not a valid proof of the actual Home → Tết entry path. The revised test now exercises the real launcher and normal hit testing. Only a passing exact-head run can establish that the current integration path works. Do not claim the Dock issue is fixed until the actual geometry/hit-testing assertions pass.

**Current status:** 02C remains **In Progress**. Run #4005 is failed; run #4006 is a prior-head verification attempt; the latest PR head still requires its own full CI and artifact review.


**Follow-up source review and no-debt correction:** the Shell Page already reserves the mobile Feature Dock area through `.app-shell.has-shell-navigation`. The additional 82px added inside `.hamper-vs02` duplicated that owner and was removed in commit `694fec8199b26b071984dfb02d633b633b5928b4`. The integration assertion now scrolls the actual document to its end and measures the inspector against the fixed Dock, rather than relying on `scrollIntoViewIfNeeded`; this is committed in `4999dd96f46c27e64c7273bb1507432dc41b19a6`. Source review also confirmed `isScannerSupportedDevice()` is evaluated during Hamper render, so the iPhone identity is now applied after Home/Tết is mounted but **before** Hamper mounts, in commit `15a6d5731995a7e2e055ba8d2928ad3f23f55f54`. These changes remove duplicate spacing and ensure the device-capability test actually exercises the intended branch.


### 12.6 Browser artifact review and corrected Draft Library journey — 2026-12-16

CI #4013 / run `49846696334` on head `4890c18349bb799e0e64ba0f3b550901529f77d7` completed **FAIL** at **49/50 Data Platform tests**. Preflight, Auth Worker, Data Worker, responsive/runtime evidence and the Scanner Shell/focus test passed. The remaining authenticated-shell test failed when it attempted to click `Bản nháp có sẵn`.

The run artifact `retailos-ui-runtime-evidence` (artifact ID `17022092651`) was downloaded and inspected. Its failure screenshot shows the **Active Draft Inspector**, not the Draft Library. In that state, the real navigation action is `Mở thư viện bản nháp`; `Bản nháp có sẵn` belongs to the Add Destination choice surface and was being matched while that previous sheet was exiting. The locator was therefore resolving to a transient, soon-to-be-detached button. This is a wrong-journey test action, not a reason to change the product UI or add a timeout/force click.

**Correction:** the test now clicks the actual Active Draft Inspector action `Mở thư viện bản nháp`, asserts the VS-02 surface is visible, then locates the created Draft card. Commit: `fd85554046cb2113beb7317339fed6b063c9b219`. A fresh exact-head CI run is required; no result is inferred from the prior run.

The same artifact provides the first systematic rendered evidence for the ED audit. Screenshots include:
- `hamper-vs01-mobile-catalog.png`: empty Catalog state with a large unused content field and generic artwork fallback.
- `hamper-vs01-mobile-product-detail.png`: Product Detail opens as a near-full-height mobile sheet, with a large neutral image placeholder and a simple identity/price/stock/quantity/action stack.
- `hamper-vs01-mobile-add-destination.png` and `hamper-vs01-mobile-existing-destination.png`: Add Destination is a second sheet layered over Product Detail; existing Draft destinations are presented as nested cards.
- `hamper-vs01-mobile-draft-inspector.png`: success notice is inserted into the active Draft flow and shifts the work surface; the current Draft context is visually separate from the Catalog.
- `hamper-vs02-mobile-library.png`: success and recovery notices precede and push down the Work Queue; the mobile view is a long list-first composition.
- `hamper-vs01-desktop-inspector.png`: a full-width conflict notice pushes the desktop Catalog down; Catalog and Product Detail inspector use a two-column layout.
- `hamper-vs02-desktop-library-inspector.png`: desktop Draft Library uses a list plus right inspector, with repeated card grammar and Recovery below.
- `hamper-vs01-mobile-reduced-motion.png`: static reduced-motion capture only.

These images are **static browser captures**, not proof of animation timing, interaction physics, physical iOS/Android behavior or accessibility acceptance. They establish current composition and layout facts that ED reconstruction must address. The screenshots are from the existing VS-01/VS-02 implementation at the run's source head; the subsequent test-only correction does not change these surfaces.

**Current disposition:** real Home → Tết → Hamper, scanner overlay and responsive/runtime checks pass on the tested head. The authenticated Draft Library path has been corrected in source test code and remains unverified until the next exact-head CI completes. 02C remains In Progress.


### 12.7 Mobile Draft menu stacking and Shell Dock geometry — 2026-12-16

CI #4017 / run `49847875879` exposed a real mobile interaction defect: after the Draft Library opened, the selected Draft's action menu was painted below the Inspector stacking context. Trace evidence showed the Inspector intercepting pointer events over the menu. `MotionCascade` applies transforms to its direct columns, creating independent stacking contexts. The feature-local correction raises the mobile list column above the Inspector column and keeps the Inspector below it; no global z-index or overlay manager was added.

CI #4018 / run `49849128483` confirms that correction: the test opened the Draft menu, found the delete action visible, clicked it, opened the destructive confirmation, verified focus, pressed Escape and verified focus restoration. The remaining failure was the final Dock assertion, which compared the Inspector's bottom to the Dock's top.

Artifact `retailos-ui-runtime-evidence` (ID `17023508662`) shows that the mobile Shell Dock is a **top navigation bar**, not a bottom Dock. The page content begins below it; the screenshot also shows the Draft action menu correctly painted above the Inspector. The old geometry assertion was therefore measuring the wrong edges. It has been replaced with a top-edge contract: after scrolling to page top, the VS-02 content column must begin at or below the Shell Dock's bottom edge. Commit: `0f1b4cedcd97f6d6b9adf30093b6522ec698801c`.

**Current disposition:** preflight, Auth Worker, Data Worker and responsive/runtime passed in #4018. The Draft action-menu interaction and modal focus path passed. The only remaining failure was the incorrect top/bottom geometry assertion, now corrected. A new exact-head CI is required; 02C remains In Progress until it passes and its artifacts are reviewed.

### 12.8 Current Shell Dock geometry reconciliation — 2026-12-16

The supplied earlier mobile recording (summarized in §3 and §9) shows a bottom-navigation composition. The authenticated Shell/Journey browser fixture in CI #4013 and #4018 renders the current mobile Shell Dock as a **top navigation bar**. These are different captured compositions/versions and must not be collapsed into one geometry assumption.

For the current PR #367 source and authenticated fixture:
- Shell navigation occupies the top edge; the page content begins below it.
- The authenticated Shell Page owns the top content inset. Hamper does not add an extra 82px bottom reserve.
- VS-02 mobile is a vertically stacked list and Inspector. The list action menu must paint above the Inspector when its dropdown crosses the column boundary; the feature-local stacking order now handles this.
- The browser geometry assertion checks the Hamper VS-02 main column top against the liquid-dock bottom at page top. It does not compare Inspector bottom against Dock top.
- The original bottom-navigation observation remains valid as historical evidence for the supplied recording, but is not the current authenticated Shell layout contract.

This reconciliation supersedes the intermediate bottom-clearance experiment described in §12.5. No application padding was added to satisfy a mistaken test assumption. The exact-head CI on the current documentation head remains the closure gate.


## 13. ED-RECON-02C closure — exact-head CI #4022 (2026-12-16)

**Closed.** CI #4022 / run `49850802004` completed with conclusion **success** on exact PR head `86b25f26660ebf9ad02cb3109932c1034e9e1735`. All required job steps completed successfully: local-equivalent preflight, TypeScript/production build, Cloudflare Auth Worker security tests, Cloudflare Data Worker contract tests, Playwright Chromium installation, responsive/runtime evidence tests and Data Platform IndexedDB/recovery runtime tests.

The final source diff was reviewed for the 02C changes:
- Shell modal suppression and shared body-scroll lock are owned by the existing Shell/body-lock contracts.
- Product Detail focus restoration is gated on the detail presence lifecycle.
- Draft Library child dialogs report modal ownership to the Page.
- Scanner remains mounted until its close coordinator completes; the Hamper one-shot callback no longer unmounts it immediately on detection.
- Scanner focus containment and Escape route through the current close callback.
- VS-02 mobile list action menu is painted above its Inspector stacking context without a global z-index layer.
- Authenticated browser coverage enters through the real Home → Tết → Hamper route and verifies modal, Draft Library and scanner behavior.
- No duplicate feature Dock reserve, schema/migration, PCR-01 mutation boundary, Worker or Production change was introduced.

**Evidence boundary:** the CI run is a complete pass for the required Chromium/worker/build gates. It does not establish physical camera behavior, physical iOS Safari/Android Chrome, screen-reader acceptance, or measured low/mid-range device performance. Those remain explicit downstream acceptance gates.

**Disposition:** 02C is closed. PR #367 is ready to merge after this closure record passes exact-head CI. The next in-scope phase is 02D — Scanner lifecycle acceptance/remediation, still limited to existing VS-01/VS-02 surfaces. Do not start VS-03.
