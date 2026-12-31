> **Current provider decision — 2026-12-25:** Cloudflare and Supabase are both approved candidates in the shared RetailOS platform portfolio. Select each capability from actual workload fit, free-tier headroom, performance, resilience and operating complexity; do not assume Cloudflare-only or Supabase-only. Existing Supabase Auth remains an identity dependency to audit. Hamper must have one authoritative write owner per business domain and never dual-write. No Hamper provider is selected until whole-RetailOS transaction, authorization, recovery and quota proof is complete. This does not authorize provider/schema/RPC/RLS/Realtime or Production mutation.
>
> **Binding scope correction — 2026-12-25 (superseded by the later unified Customer-first correction at the end of this file):** Current release is one internal store and one custom Hamper workflow. Customer is an optional association resolved at Review, not a separate workflow. No branch/site partitioning is required. All active employees may view/create/edit and perform Gỡ/Xóa operations on the shared Picked Hamper List. Destructive actions require explicit confirmation and server-side authorization; no Owner-only Archive/Restore rule applies. Context is the Save/revision aggregate and contains one or more Hamper configurations. Stock shortage/unknown/stale requires explicit acknowledgement, not a hard confirmation block. The existing Hamper price interpretation in §2.2 remains the approved contract and must not be reopened or reinterpreted.


## 0. Unified workflow decision — 2026-12-24 (binding)

This section supersedes the older Display/Customer split in this document, including the separate Stage 1 (Display) and Stage 3 (Customer) discovery/implementation tracks.

- One Hamper tự chọn workflow; no employee-facing choice between Display and Customer.
- Customer information is optional. Skip means display-style presentation; selected/created customer means customer-style presentation.
- One Hamper Context contains one or more Hamper configurations. A display context normally has one; a customer context may have several.
- Customer identity is separate from Hamper Context identity; one customer may have multiple contexts over time.
- One Working State/Session model, one Review journey, one Context Save/revision contract, one Hamper feature cache plus a committed Picked List replica, and one Realtime invalidation mechanism.
- The frontend derives Picked List presentation from the committed context's optional customer reference. It does not infer business identity from local navigation state.
- Customer continuation restores the same context and active Hamper; adding a new Hamper must not overwrite an existing one.
- Customer identity is resolved in Review before the first Context commit. Do not create a separate Display-to-Customer conversion/copy workflow.

The specification sequence is HMP-SPEC-01 Unified Business Workflow → HMP-SPEC-02 ED/View Architecture → HMP-SPEC-03 PCR-01 Data/Cache Architecture → HMP-SPEC-04 Commit/Security Contract → HMP-SPEC-05 Integrated Implementation Plan. Owner direction for this delivery is concurrent, dependency-ordered execution: runtime, business/data specification, ED and PCR-01 progress together in vertical slices. No docs-only merge prerequisite or mandatory prototype gate. Re-audit main/source before each implementation slice. Remote persistence/schema work remains gated by R4 contracts and evidence. Production remains excluded.

# Hamper Kit — Owner Decision Reconciliation & Next Delivery Plan

**Historical decision baseline:** owner clarification in the 2026-12-18 continuation. Its earlier no-runtime wording is superseded by the current owner-approved sequence at the top of this document: merge the completed specification after exact-head CI, re-audit merged DEV `main`, then begin DEV Runtime. Database schema/RPC/RLS/Realtime/Worker and Production remain gated as stated in the current provider/security plan.
**Target:** DEV documentation and design planning only.
**VS-00 reference:** completed and owner-accepted landing/workspace experience; final DEV main baseline `efc4058eccb909e7d14da81422db65f526c292b7`, post-merge CI #4201 / run `50023878977` passed.

## 1. Binding owner decisions

| Topic | Binding decision | Implementation consequence |
|---|---|---|
| Current capability scope | Implement Display and Customer only. Ready-made remains deferred in the roadmap. | Do not design or implement Ready-made as part of VS-01/02. |
| Product data source | Display and Customer consume the existing Seasonal Derived Cache, which already consumes `ton-gia` from Shared Cache. | No ETL re-audit, alternate source, duplicate Seasonal parser or price lookup. |
| Snapshot refresh | When a new Seasonal snapshot is committed, refresh every Hamper-relevant source-derived product field, not only price. | Feature projections reconcile against the complete Seasonal input identity and update only changed rows/fields. |
| Scale | Current source is approximately 7,000 rows; expected future scale may be approximately 30,000. | One incremental architecture for both scales; avoid full redundant copies, full recalculation and unnecessary writes. |
| Display-price interpretation | Hamper owns the business interpretation of Seasonal `GIÁ BÁN HIỂN THỊ`. | Preserve raw text; parse only unambiguous simple numeric price lines; special conditions use regular price plus a staff-visible note. |
| Removal | Gỡ Customer preserves Hamper data; Xóa Customer cascades through all Hamper data; Xóa Hamper affects only the selected Hamper. | Explicit confirmation and server-side permission/atomicity; no user-facing Archive/Restore. |
| Edit committed record | Allowed for Display and Customer. | Reopen through the owning capability; edit in local Working State; commit as a new revision. |
| Picked List during edit | Keep the prior committed revision visible until the new revision commits successfully. | Working edits never mutate the committed Picked List projection. |
| Cross-device | One shared authoritative committed-record store and one shared Realtime invalidation mechanism. | Events are hints; receivers reread/compare authoritative state and reconcile by record ID, capability and revision/state. |
| Design approach | VS-00 is the quality reference for exploration, creativity and experience execution, not a reusable fixed layout template. | Each subsequent VS discovers its own journeys, views, states, interaction model and visual direction. |
| Implementation order | Specification, ED, PCR-01 and runtime proceed together in dependency-ordered vertical slices. | Do not create a docs-only prerequisite or mandatory prototype gate; runtime that is safe under the current contract proceeds alongside the specification. |

## 2. Product projection and price interpretation

### 2.1 Source ownership

The source chain is:

`Shared Cache snapshot → Seasonal consumer → Seasonal Derived Cache → Display-owned projection`
and independently
`Shared Cache snapshot → Seasonal consumer → Seasonal Derived Cache → Customer-owned projection`.

Seasonal remains responsible for source parsing, normalized product rows, source identity, freshness, LKG and atomic reconciliation. Hamper does not reread raw ETL files or rebuild the Seasonal catalog. Hamper feature processors consume only the selected fields they need and retain source provenance/identity sufficient to explain and reconcile a selected line.

A new Seasonal snapshot invalidates the affected feature projection. The feature processor compares the full committed Seasonal input identity, processes changed rows, and commits its output plus processed marker atomically. It must not overwrite employee Working State or silently replace a selected product. Preserve last-known-good output if parsing, calculation or local commit fails.

The 7k→30k scale change must not require a second architecture. Use stable row identity, incremental row-level reconciliation, selective projection, bounded work and no redundant writes. Avoid rendering the full catalog as thousands of live UI components; the eventual View should use a measured search/virtualized presentation where appropriate, selected per View during ED/prototype.

### 2.2 Hamper-owned display-price parser

Seasonal source field: `GIÁ BÁN HIỂN THỊ` (free-text, may contain multiple lines and promotion wording).

Hamper derived projection should preserve at least:
- `rawDisplayPrice`: exact source string for traceability and re-interpretation;
- `effectiveUnitPrice`: numeric unit price selected under the rules below, nullable when no safe price can be determined;
- `promotionNote`: relevant special promotion/condition text to show staff, nullable when absent;
- source snapshot/row identity and parser version.

Rules:
1. A single clear normal/regular numeric price is the fallback price. If the free-text display field has no explicit THƯỜNG line, the parser may use the Seasonal GIÁ BÁN column only when it is itself one clear numeric unit price; do not infer a unit price from conditional or descriptive text.
2. If a program-price line is a clear simple numeric unit price with no bundle, gift, quantity condition or other special condition, use that program price.
3. If a special condition or non-unit offer is present (e.g. buy-one-get-one, gift, combo, bundle/lô, buy-N, conditional offer), use the regular price and preserve the special offer as `promotionNote`. Do not calculate the value of gifts, combo economics or reconstructed promotion totals.
4. A standalone simple CLEAR numeric price may be used as the price when no special condition text changes its meaning.
5. If a value is ambiguous (for example `Combo 2 - 82k`), do not interpret the amount as a unit price; use the regular numeric price if present and retain the offer note.
6. If there is no safe numeric fallback, leave `effectiveUnitPrice` null and preserve the raw source. Do not fabricate a price.

The parser must be fixture-tested against real examples including:
- `THƯỜNG: 15.100đ`
- `CLEAR: 19.000đ`
- `SPOT: 10.900đ\nTHƯỜNG: 13.900đ`
- `THE1: 167.000đ\nTHƯỜNG: 242.000đ`
- `SPOT: 255.000đ - Mua 1 tặng 1\nTHƯỜNG: 266.700đ`
- `SPOT: combo lô 2 _35000 tặng 1 bánh mì Baguette 400g\nTHƯỜNG: 19.900đ`
- `THE1: Mua 1 tặng 1\nTHƯỜNG: 140.200đ`
- `SPOT: Combo 2 - 82k\nTHƯỜNG: 51.000đ`

Do not modify the Seasonal source parser to encode Hamper pricing policy. This is a Hamper-owned derived interpretation. Preserve the source raw text so a future parser revision can recompute without losing source evidence.

## 3. Working State, committed revisions and Picked List

### 3.1 Working State

Working State is local transient employee intent, not a Draft business entity. It is not automatically resumed on every entry. When an employee leaves meaningful unfinished work, request confirmation before saving/retaining it. Once retained, it is available as resumable work/history and the employee explicitly chooses the exact session to resume.

For Display, VS-01B-02 refines this lifecycle: normal entry opens an empty workspace; the first successful product Add creates one active local Working Session identity; multiple non-empty sessions may be retained in the same employee/device-local scope, but only one is active at a time. Before leaving Display, starting fresh or switching away from non-empty active work, the employee chooses **Giữ phiên để tiếp tục**, **Bỏ phiên đang làm** or **Ở lại**. A failed save/read-back blocks the transition. A discarded active edit must not delete or overwrite a previously retained session. The Session Switcher lists only explicitly retained non-empty sessions and never auto-resumes one. This is a local recovery mechanism, not a Draft business entity or cross-device sync. See [VS-01B-02 §6](./view-specs/VS-01B-02-DISPLAY-WORKSPACE.md) and [PCR01_DATA_ARCHITECTURE §4.1.1](./PCR01_DATA_ARCHITECTURE.md).

Catalog refreshes update the capability-owned source projection, never overwrite Working State. A selected line retains its source identity and captured provenance. If source identity disappears or changes materially, preserve the employee's selection and surface a resolution state; do not silently substitute.

### 3.2 Editing a committed Hamper

1. Employee opens a committed record from Picked List/detail.
2. System opens the same Hamper workspace for every Context; its optional Customer association controls the contextual presentation, not the workflow or runtime capability.
3. The unified Hamper workspace loads the latest authoritative Context revision and creates a local Edit Working State with `baseRevision`.
4. Employee adds/edits/removes lines locally. Picked List remains on the prior committed revision.
5. On explicit commit, server validates the expected `baseRevision`, atomically stores the new revision, and returns authoritative identity/revision.
6. Only after authoritative read-back does the local committed projection replace the prior Picked List revision and cleanup the matching Working State.
7. If the server revision differs from `baseRevision`, preserve local intent and report a revision conflict. Do not auto-merge or overwrite the newer revision without an explicit conflict-resolution design.

### 3.3 Shared Realtime and reconciliation

Use one shared Realtime mechanism for committed Hamper lifecycle changes. The event is a minimal invalidation envelope, not a record payload and never customer PII. It should identify the record, capability kind, revision/state and event/cursor metadata required by the agreed server contract.

On event:
- validate the signal's scope/shape;
- reread the authoritative record or authoritative change feed;
- compare current authoritative existence, revision and lifecycle state with the local committed cache;
- apply insert/update/detach/delete reconciliation atomically;
- ignore duplicate/stale signals;
- recover missed events using startup/foreground/reconnect authoritative snapshot catch-up; no durable cursor is required in the R4 single-store design;
- never trust the event body as the final business record.

Detach and delete must invalidate other devices. Offline clients reconcile to latest final state and remove deleted records; stale cached data must never resurrect them.

### 3.4 Detach/delete lifecycle and offline convergence

- Gỡ removes the Customer association from the selected Context/group and preserves every Hamper configuration and Product Line.
- Xóa Customer removes the Customer and all dependent Hamper business data; Xóa Hamper removes only the selected Hamper and its Product Lines.
- These are business deletions/removal operations, not Archive/Restore. No user-facing Restore window applies.
- A non-PII change-feed/tombstone marker may exist temporarily only to invalidate offline caches and prevent stale resurrection. It must not retain deleted business payload/PII and requires explicit expiry/retention.
- Realtime is not a durable queue. Devices coalesce missed changes and fetch the latest authoritative final state; if the cursor is no longer covered, fetch an authoritative snapshot.

## 4. Security and Supabase gate

One shared committed Hamper database boundary and one Realtime invalidation mechanism are intended. Before any schema/RPC/RLS/Realtime write implementation:
- verify trusted site/branch scope from server-controlled claims or membership data;
- define server-side employee permissions for Display/Customer create, read, edit, Customer detach, Customer cascade delete and Hamper delete;
- define Customer PII field necessity, access and retention independently from technical deletion-marker retention;
- validate capability kind, record ownership/scope, expected revision and payload server-side;
- keep PII out of Realtime events, broad Picked List summaries, logs and diagnostics;
- define idempotency, atomic parent/child writes, authoritative read-back and cursor/bootstrap behavior.

Do not treat client EmployeeSession, department, position or local role as authorization. Do not implement Supabase writes merely because the conceptual architecture is agreed. Technical deletion-marker retention is not a Customer-PII retention policy.

## 5. ED and PCR-01 operating standard for VS-01/VS-02

ED and PCR-01 are broad, connected disciplines, not UI-only and data-only checklists.

**ED scope:** business task and actor; journey; information architecture; Page/View/Overlay boundaries; content hierarchy; interaction grammar; visual/art direction; responsive composition; motion choreography and physics; focus and accessibility; empty/loading/stale/offline/error/conflict/success states; interruption and return; device/runtime performance; operational clarity.

**PCR-01 scope:** source truth and provenance; snapshot timing; data validity and readiness; LKG; cache ownership; incremental reconciliation; Working State isolation; derived calculations; commit/idempotency; revision; cross-device invalidation; offline recovery; snapshot catch-up; archive/restore/purge; security boundaries; resource/performance costs.

The disciplines must be designed together:
- ED decides what the employee needs to understand and do at each moment.
- PCR-01 guarantees the information and state shown are valid, timely and recoverable.
- ED must not imply an operation has completed before PCR-01 confirms it.
- PCR-01 must not expose technical sync machinery as unnecessary UI noise.
- Every significant View state has a corresponding data/state contract and test.

**VS-00 quality principle:** preserve the exploratory ambition, visual craft, interaction detail, and iterative refinement that made VS-00 successful. Do not copy its layout, motion or visual recipe mechanically. Treat it as a benchmark for design quality and willingness to explore alternatives. VS-01 and VS-02 must discover solutions appropriate to their distinct jobs.

## 6. Delivery plan and gates

### Stage 0 — Documentation reconciliation (this change)
- Record binding decisions and explicitly supersede outdated statements.
- Align README, Business Model, RD-04, PCR-01, Roadmap, Implementation Status, Seasonal cache contract and ED feature record.
- No runtime/schema change.

### Stage 1 — VS-01 Display discovery and architecture
One View/flow/state at a time:
1. Reconfirm real Display task, actor, entry/exit and operational outcome.
2. Explore product discovery and selection concepts without assuming existing layout.
3. Specify each View separately: intent, content hierarchy, layout, responsive behavior, transitions, interaction states, accessibility and failure states.
4. Define source-derived Display projection, incremental update, price parser fixtures, Working State lifecycle and selected-product continuity.
5. Produce an interactive prototype with enough real interactions to evaluate the journey, not merely static screens.
6. Review alternatives and record owner acceptance before runtime implementation.

VS-01 does not automatically inherit Customer fields or Customer's planning workflow. No stock reservation or POS bundle behavior.

### Stage 2 — VS-01 technical foundation and implementation authorization
Only after design acceptance:
- implement/test Display feature projection and incremental source reconciliation if not already justified as a prerequisite;
- validate parser fixtures and effective-price/promotion-note outputs;
- implement local Working State/recovery contracts;
- complete trusted authorization and database contract before any commit schema/RPC/RLS/Realtime write;
- then implement the accepted View(s), commit/revision lifecycle and Picked List reconciliation in separate reviewable slices.

### Stage 3 — VS-02 Customer discovery and architecture
Start after VS-01 direction and shared foundations are stable, but do not clone Display:
1. Customer is part of the unified Hamper workflow as an optional association selected at final Review; do not create a separate Customer workflow.
2. Revalidate minimal customer fields, PII visibility and retention.
3. Explore customer-specific composition, planning, review and edit journeys.
4. Specify each View/flow/state independently.
5. Define Customer-owned projection and Working State while reusing only genuinely shared source/commit primitives.
6. Produce and review an interactive prototype; obtain acceptance before Customer runtime UI.

### Stage 4 — Shared commit and lifecycle
Design and implement one authoritative committed Hamper contract supporting both capability kinds:
- atomic create/update by revision;
- idempotent requests and unknown-outcome recovery;
- one shared Realtime invalidation;
- authoritative reconciliation and snapshot catch-up on open/foreground/reconnect;
- Customer detach/delete, Hamper delete and offline deletion reconciliation;
- offline, multi-device, stale/duplicate event and concurrent revision tests.

This stage may be decomposed and partly prepared earlier only when prerequisites are closed and it does not force premature UI decisions.

### Stage 5 — Integrated ED/PCR-01 acceptance
- Full Display and Customer journey tests.
- Source refresh while composing and while editing a committed record.
- 7k and representative 30k dataset performance.
- Revision conflict, delete-during-edit, detach/delete cascade, offline reconnect and missed-event repair.
- Account/employee isolation and PII review.
- Desktop/Mobile/Tablet, physical-device, keyboard, screen-reader and Reduced Motion evidence.
- Reconcile all docs, code, tests, migrations and CI.

### Explicit stop gates

Do not:
- begin VS-02 UI before Customer discovery/prototype acceptance;
- code VS-01 UI before its prototype/ED/PCR-01 acceptance;
- create Supabase schema/RPC/RLS/Realtime writes before trusted scope and PII/permission contracts are closed;
- treat CI green as device/UX/business acceptance;
- merge or deploy to Production without separate authorization.

## 7. Required documentation alignment

The following documents must link to this decision record and remove or mark superseded any contradictory old policy:
- `README.md`
- `BUSINESS_MODEL.md`
- `HMP-RD-04-ARCHITECTURE-GATE.md`
- `PCR01_DATA_ARCHITECTURE.md`
- `ROADMAP.md`
- `IMPLEMENTATION_STATUS.md`
- `docs/seasonal/SEASONAL_SHARED_DERIVED_CACHE.md`
- `docs/retailos-data/DATA_MAP.md`
- `docs/experience-design/features/hamper-kit/FEATURE-EXPERIENCE.md`

No document should continue to state that committed records are immutable, archive/edit is deferred, restore retention is unknown, price must be derived from other ETL datasets, or VS-01 is restricted to non-monetary discovery. Price parsing is now defined as a Hamper-owned projection policy; monetary implementation still requires parser fixtures and review, but it is no longer blocked on an ETL audit.

## 8. VS-01A Display discovery — owner decisions consolidated

The detailed Display discovery record is [HMP-VS-01A — Display Business & Experience Discovery](./view-specs/VS-01A-DISPLAY-DISCOVERY.md). It is the canonical source for the Display journey, search/scan/detail/composition requirements, price and stock interpretation, collection confirmation, feedback/motion principles, open design decisions and VS-01A exit gate.

Additional binding Display decisions consolidated during VS-01A:
- Display is a physical hamper prepared for in-store display/sale.
- Manual search accepts any useful product information and returns relevance-ranked approximate matches; barcode scan resolves directly to product detail using the existing scanner engine.
- Product detail uses a Bottom Sheet with useful full product context, quantity and Add action; composition emphasizes name, applied price and quantity.
- Total is the sum of applied unit price × quantity. Packaging/accessories are ordinary manually selected items; no packaging labor fee or separate hierarchy.
- If normal and program prices are both ordinary clear numeric unit prices, apply the program price, strike the regular price and show a valid discount percentage. Special/non-unit offers use the regular price plus a promotion note; never reconstruct gift/combo unit economics.
- Stock zero blocks new picks. If a selected Working State line becomes zero after a snapshot, ask whether it was only a reference or physically collected. Reference-only is removed with localized feedback; physically collected remains.
- Commit confirms physical collection for all lines in that committed Hamper. When editing, unchanged committed lines are not reconfirmed; only newly added/changed lines require confirmation when applicable. After commit/Realtime, later source snapshots do not mutate the committed record.
- On a Working Hamper, source price changes are surfaced and applied with localized animation to price/subtotal/total. Do not create layout-shifting text alerts.
- Preserve Seasonal ED continuity while designing motion independently for each Display View and interaction.

The above does not alter the shared security, commit, revision, archive, cache ownership or no-auto-resume contracts in §§1–7. VS-01A is consolidated and awaiting owner acceptance; no runtime or Supabase write authorization is implied.

## 9. VS-01B Design Exploration — current progress

VS-01A was accepted and merged through PR #382. The first VS-01B exploration slice is [HMP-VS-01B-01 — Product Discovery & Selection](./view-specs/VS-01B-01-PRODUCT-DISCOVERY-EXPLORATION.md). It compares three materially different discovery architectures (Search-led Catalog, Persistent Discovery Workbench and Intent-first Scan & Search Dock), audits the current scanner boundary, records targeted external research and proposes a baseline for prototype testing.

This is an exploration proposal only. No visual direction, component source, dependency, scanner-engine change or runtime UI is approved. The owner must select/refine the discovery direction before the focused interactive prototype is treated as the next design artifact.


## 10. VS-01B owner direction update — Hybrid Experience

The owner directed VS-01B to include **Self-selected Hamper** as a first-class entry context alongside the existing Seasonal-origin HamperKit experience. The Seasonal-origin path must retain its Seasonal art/background continuity and context-authored interior composition. The Self-selected path should use the recognizable HamperKit-style opening/entry principle where appropriate, but must have its own considered background/art direction and internal layout; it must not be treated as a stripped-down Seasonal page.

The owner has delegated the detailed design alternatives and evaluation. Do not globally lock A — Search-led Catalog or B — Persistent Workbench. Explore combinations according to actual Desktop/Tablet/Mobile constraints, task context and content density. A and B remain interaction/composition candidates, not fixed device assignments. Preserve distinct visual authorship for the two entry contexts while reusing shared business/state contracts where appropriate.

ED and PCR-01 must jointly shape each design iteration: ED governs journey, information architecture, art direction, responsive composition, interaction, motion, focus/accessibility and meaningful states; PCR-01 constrains source truth, freshness, cache/background ownership, Working State, commit/revision, reconciliation and recovery. These are design inputs, not post-design audits.

Canonical detailed update: [VS-01B-01 Product Discovery & Selection Exploration](./view-specs/VS-01B-01-PRODUCT-DISCOVERY-EXPLORATION.md) §14. Next step is VS-01B-02, an inspectable prototype covering both entry contexts and responsive A/B combinations. Runtime remains unauthorized until the relevant ED/PCR-01 and prototype acceptance gates are met.



## 11. Owner clarification — existing Hamper Kit and Self-selected card entry

The Hamper Kit workspace UI and the Seasonal → Hamper Kit opening transition already exist. They are accepted baselines and are not to be redesigned as part of VS-01B.

The continuation is specifically to open an **existing Self-selected Hamper from the card representing that Hamper inside the existing Hamper Kit**. VS-01B should design the card affordance, card-to-Hamper transition, distinct Self-selected art/background and interior workspace, and return/context restoration. Do not invent a new launcher/card, create a duplicate Hamper, or treat opening as a new creation flow.

The existing Seasonal entry transition is a reference only. Self-selected may share transition primitives, but its interior must retain its own visual authorship and layout. ED and PCR-01 jointly govern card recognition, transition, responsive workspace, identity/state preservation, explicit resume, cache/source truth and no-mutation-on-open. See canonical [VS-01B-01 §15](./view-specs/VS-01B-01-PRODUCT-DISCOVERY-EXPLORATION.md).


## 12. Owner correction — Display Hamper opens from its existing Hamper Kit card

This correction supersedes §§10–11 wherever they imply a separate Self-selected Hamper entity or a redesign of the Hamper Kit entry. The Seasonal → Hamper Kit opening transition and Hamper Kit landing/workspace UI already exist, including the existing card representing/containing the Display Hamper.

The next experience slice is the actual **existing Hamper Kit card → existing Display Hamper → Display interior → return to the same Hamper Kit context** journey. Do not create a new card, launcher, Hamper entity or duplicate entry flow. Verify the actual card and target record in the implementation before finalizing the prototype.

Continue the VS-01 sequence inside the Display Hamper using VS-01A business rules and VS-01B discovery alternatives. Evaluate Search-led/Workbench combinations responsively; do not redesign the Hamper Kit landing UI. ED and PCR-01 jointly govern transition, Display workspace, identity/state preservation, explicit resume, source truth, commit and recovery. Canonical correction: [VS-01B-01 §16](./view-specs/VS-01B-01-PRODUCT-DISCOVERY-EXPLORATION.md). Runtime remains unauthorized pending prototype and ED/PCR-01 acceptance.


## 13. Implementation audit correction — Display Spotlight

The existing Hamper Kit `display` capability Spotlight in `HamperKitWorkspace.tsx` is still a static `article` with title/description/status and focus/scroll behavior; it does not itself open a committed Hamper record or launch the Display workflow. The source audit for VS-01B-02 also found existing Display workspace/data components in the runtime tree (including `DisplayHamperWorkspace.tsx`, `displayHamperData.ts` and the Display price parser). Therefore the correct task is to connect and reconcile the existing Spotlight with that existing workflow implementation against the accepted VS-01A/VS-01B-02 contracts—not to claim the Display runtime does not exist or recreate it from zero. No claim is made that a committed Display Hamper record already exists.

The next experience seam is the existing Display Spotlight → existing Display workflow workspace → return to the same Hamper Kit context. Do not create a new entity/card or redesign Seasonal → Hamper Kit. Normal activation begins an empty workspace; saved-session resumption remains a separate explicit action. Canonical exploration/source context: [VS-01B-01](./view-specs/VS-01B-01-PRODUCT-DISCOVERY-EXPLORATION.md) and [VS-01B-02](./view-specs/VS-01B-02-DISPLAY-WORKSPACE.md).


## 15. VS-01A closure status correction

The owner subsequently confirmed VS-01A closed after PR #382 was merged. This supersedes the pending-acceptance wording in §8 and earlier status references. The business and experience discovery requirements are accepted; detailed view design, prototype, parser fixtures and technical contracts remain downstream VS-01B/01C/01D/01E work. No runtime or database authorization is implied.

Next work is VS-01B, beginning from the existing Display capability Spotlight inside the existing Hamper Kit, as specified in [VS-01B-01 §17](./view-specs/VS-01B-01-PRODUCT-DISCOVERY-EXPLORATION.md).


## 16. Owner direction — proceed from VS-01B prototype into Display runtime implementation

On 2026-12-18 the owner directed implementation to proceed using the already agreed VS-01A business rules, VS-01B exploration, ED principles and PCR-01 data/state contracts. This supersedes the earlier planning-only / no-runtime wording for the specific existing Display Spotlight → Display workspace journey; it does not authorize unrelated feature work or waive the security and commit gates below.

Implementation must preserve the existing Hamper Kit and Seasonal entry experience, open from the existing Display Spotlight, use the Seasonal Derived Cache as the source of truth, keep a Display-owned derived projection, maintain a separate local Working State, use the shared scanner engine with a Seasonal-owned presentation, and restore the same Hamper Kit context on exit.

The first implementation slice is tracked in [PR #385](https://github.com/banjk124-hub/retailos-home/pull/385). The previous prototype PR #384 was merged into the documentation branch rather than DEV main; PR #385 is based directly on DEV main to correct that delivery gap.

Commit remains gated by trusted server-side site scope, authenticated employee permission, authoritative commit/RLS contract and required recovery/idempotency behavior. Local Working State must never be represented as a committed Hamper. No Supabase schema/RPC/RLS/Realtime write or Production change is authorized by this direction.


## 17. VS-01 pre-merge remediation record

PR #385's pre-merge remediation is tracked on the existing runtime branch. The current scope addresses the previously identified issues: bounded fuzzy search with identifier-safe ranking; strict numeric-unit price fallback; explicit discount metadata only for valid regular/program comparisons; localized price/subtotal/total refresh instead of a layout-shifting banner; and expanded parser fixtures.

This does not close the physical-device gate. Before merge, review on real iOS Safari and Android Chrome must still verify scanner/camera lifecycle, responsive composition, focus restoration, motion/reduced-motion behavior, and real-world catalog/search relevance. No commit/RLS/Supabase write or Production scope is added.


The runtime branch also extracts the Working State source-reconciliation rule into a pure unit-tested module. Fixtures cover missing source rows, source price/stock changes, stock-zero collection resolution, preservation of already-collected lines, identity ambiguity, and parser-version reprocessing when the underlying source fingerprint has not changed. Scanner contract checks protect the shared single-scan close boundary (presentation, camera lease release and session disposal). Mobile Composition is bounded to a viewport-relative work area; only the selected-line list scrolls while the total/review footer remains visible.


## 18. Owner clarification — Giỏ Hamper compact / expanded workspace

On 2026-12-18 the owner confirmed the selected Display workspace interaction direction for VS-01B-02:

- Do not split product discovery and the basket into two places/tabs. The employee remains in one continuous discovery workspace.
- After the first successful product add, reveal a compact **Giỏ Hamper** view. It inherits the current Composition's selected lines, applied-price calculation and total; it is not a second basket or independent data model.
- The compact view shows the product-line count, total units and applied total. It remains visually secondary while the employee searches and selects products.
- The same view can expand by tap/click or an upward swipe to reveal the basket detail. It collapses again by an explicit control or downward swipe. Motion and inner content choreography are delegated to ED design.
- Product Detail remains its own Bottom Sheet. If the basket is Expanded, it collapses first. The compact Giỏ Hamper remains visibly re-anchored immediately above the sheet boundary, outside the dimmed scrim and sheet content; it is inert while Detail owns focus and gestures. The two surfaces never compete.
- The empty workspace is not a saved session. A local Working Session begins only after the first successful product Add. Multiple non-empty sessions may be explicitly retained, one active at a time. Before leaving/switching from active non-empty work, the employee chooses keep, discard or stay; failure to persist/read back blocks navigation. Prior retained sessions must never be deleted or overwritten when starting fresh.
- Search, Product Detail, Giỏ Hamper and Session Switcher consume one typed Display price projection. If any line is unresolved, the UI must not claim a complete numeric total or silently price the line.
- All user-facing Display labels use **Giỏ Hamper**, not “Composition”.

The canonical interaction, platform composition, lifecycle, motion and acceptance contract is [HMP-VS-01B-02 — Display Workspace & Giỏ Hamper](./view-specs/VS-01B-02-DISPLAY-WORKSPACE.md). The companion HTML prototype is [VS-01B-02-prototype.html](./view-specs/VS-01B-02-prototype.html).

**Authorization boundary:** this decision authorizes design specification and prototype review. It does not itself authorize another runtime refactor, IndexedDB migration, Supabase write, Production change or deployment. The prototype is mock-data-only and is not evidence of persistence, scanner, commit or physical-device behavior.


## 19. Owner direction — ED audit and runtime reconciliation for VS-01B-02 — 2026-12-18

This section supersedes the prototype-only authorization wording in §18 for the existing Display runtime slice. The owner has directed that the current implementation be documented against the actual requirements so subsequent review can compare, correct and extend it without confusing source code with accepted experience.

Binding requirements:
- ED must be audited end-to-end: host/page transitions in both directions, overlay entry/exit, child reveal choreography, focus, hover, press, hold where meaningful, drag, elastic/physical response, icon and semantic-color changes, open/close and data-state transitions.
- Feedback must be local and visual. Do not inject transient toast/banner/success text or inline labels that shift or damage the UI. Persistent business information and actionable errors remain visible.
- Dock and Product Detail Bottom Sheet are opposing surfaces in one vertical composition. Expansion of one makes the other yield; Dock interaction while Detail is open must not return to product selection or dismiss/reset Detail. Desktop was reported correct; Mobile remains an explicit defect/gate until fixed and verified.
- GIÁ BÁN HIỂN THỊ is the primary price interpretation source. GIÁ BÁN is a safe regular comparator/fallback only. One valid price renders once; valid ordinary program + regular price renders program, struck regular and discount percentage; special/non-unit program renders regular plus its condition note, without invented discount economics.
- Search and Detail display positive stock as Còn hàng plus snapshot quantity, zero/negative as Hết hàng, and unknown as a distinct state.

PR #390 is the implementation comparison baseline, not blanket owner acceptance. Canonical detailed requirements and code comparison: [VS-01B-02 §17](./view-specs/VS-01B-02-DISPLAY-WORKSPACE.md), [Implementation Status §24](./IMPLEMENTATION_STATUS.md), [PCR-01 §15](./PCR01_DATA_ARCHITECTURE.md), and [Feature Experience §25](../../experience-design/features/hamper-kit/FEATURE-EXPERIENCE.md).

PR #390 CI #4329 passed on 2026-12-18. This proves the recorded automated checks only. Mobile Dock behavior, actual-source price fixtures, full ED choreography and physical iOS/Android acceptance remain open. No merge, Production deployment, Supabase write, stock reservation or commit authorization is implied.


## 20. HMP-SPEC-01 — owner decision record (2026-12-25)

The Owner has resolved seven of the nine HMP-SPEC-01 decision points. The canonical detailed contract and open boundaries are maintained in [HAMPER_SELF_SELECTED_FOUNDATION.md §12.13](./HAMPER_SELF_SELECTED_FOUNDATION.md).

**Owner-confirmed:**
1. Hamper name is system-generated by default and editable.
2. Display Context name uses the Hamper name.
3. A no-Customer Context normally has one Hamper, but the model is not locked to one.
4. Existing Customer selection allows the employee to choose an existing Context or create a new Context.
5. If the employee voluntarily supplies a phone while choosing to associate a Customer, phone is the preferred matching hint; it is optional and non-unique.
6. Customer identification is resolved at Review within the same Hamper Context; no separate Display-to-Customer conversion/copy step exists.
7. Deleting a Customer means deleting the Customer profile and all related Contexts.

**Still open:**
- Customer identification is optional. No name, phone or lookup is required for Hamper. If a future optional Customer association collects fields, keep each field optional unless the employee explicitly chooses a Customer-specific flow and the business contract justifies it; no-Customer composition/Save must always remain available.
- Numeric limits (configurations, physical quantity, product quantity) and monetary precision/rounding: decide only after auditing actual operational data.

These open items are not to be filled by implementation assumptions. Customer cascade deletion business scope is confirmed; transaction atomicity, server authorization, audit and non-PII sync-marker retention remain engineering requirements. DEV runtime, specification, ED and PCR-01 proceed together in PR #438 by vertical slice; Production remains excluded.

## Owner decision — editing an already committed Hamper (2026-12-25)

**Confirmed: Option B — edit the existing Hamper directly, with local-cache isolation.**

Operational meaning:
- Open the Hamper from Picked Hamper List into the current device's local working cache.
- Make changes locally; do not update the authoritative system record while editing.
- Only the employee's explicit Save can update the committed Hamper.
- Realtime only announces that another employee has changed the committed record; it does not carry the business payload or write data.
- If another employee saves first, notify the current employee, fetch the latest committed revision, and reconcile it with the current local edits.
- Preserve non-conflicting local work; flag overlapping or structurally incompatible changes for employee review.
- Recalculate affected Hamper/Context totals and re-check the expected revision immediately before Save. If the revision changed again, reconcile again rather than overwriting.
- No silent loss of local edits and no stale overwrite.

**Specification progress:** logical merge scopes, authoritative snapshot catch-up requirements, offline/multi-tab behavior and deletion safety are documented in PCR-01 §12. Atomic Save, idempotency, authorization, event publication, Customer deletion and uncertain-outcome requirements are documented in HMP-RD-04 §14. Remaining gates are the trusted site/permission source, Customer PII/retention decisions, actual DEV AUTH/database reconciliation and selection of a deployable event/cursor mechanism; implementation remains unauthorized.

This decision closes the business choice between copy/direct/history options. It does not close the technical contract and does not authorize runtime/backend implementation.

### Follow-through — Option B technical interpretation (2026-12-25)

Option B is an employee-facing direct-edit experience, not an in-place mutation of the committed record or Picked List cache. The Picked List remains a read-only committed projection. Opening an item creates a separate local Edit Working State with a captured base revision. Only explicit Save creates a new authoritative revision.

PCR-01 §12 now defines the binding three-way reconciliation (base/local/remote), stable identity and conflict scopes, Realtime invalidation and snapshot catch-up, offline/multi-tab behavior and deletion safety. HMP-RD-04 §13 records the supersession of the older immutable-first-release language. HMP-SPEC-04 and HMP-SPEC-05 remain required before implementation authorization.


## 30. Owner correction — current scope and quantity-aware stock gate (2026-12-25)

This is the binding scope correction for the current release and supersedes older Customer/branch planning language above where it conflicts.

- Customer is an optional association in the unified current Hamper workflow, not a separate workflow. Review resolves no-Customer/display-style Contexts when Customer information is empty and Customer-associated Contexts when a Customer is identified. See the binding correction at the end of this file.
- RetailOS Hamper serves one internal store. Do not introduce branch/site selection, branch IDs, branch-scoped data partitioning or cross-branch inventory. Keep employee authentication and operation authorization as required security controls.
- At Review/confirmation, calculate total physical demand as the sum of each product's quantity per Hamper multiplied by the number of identical Hampers in each configuration, aggregated across configurations by stable product identity.
- If any required quantity exceeds the available valid stock snapshot, show exact demand/available/shortage and block confirmation until the employee adjusts the Hamper count or composition, or refreshes/resolves the source state.
- A stock feasibility pass does not reserve or decrement inventory and does not guarantee live shelf stock.
- SPEC-05 is now the integrated delivery plan covering business calculation, PCR-01, Review UX, confirmation gate, concurrency, CI, physical-device acceptance and rollback.

The worked example and binding UI/data rules are in [HAMPER_SELF_SELECTED_FOUNDATION.md §20](./HAMPER_SELF_SELECTED_FOUNDATION.md#20-owner-scope-correction--single-store-customer-deferred-stock-aware-hamper-quantity--2026-12-25) and [ROADMAP.md §12](./ROADMAP.md#12-hmp-spec-05--integrated-implementation-plan-owner-correction-2026-12-25). This specification update authorizes the integrated DEV Runtime, ED and PCR-01 sequence in dependency-ordered vertical slices. It does not authorize Production or bypass R4 remote persistence/provider/security gates.

## 7. Current owner-confirmed scope and remaining business gate — 2026-12-25

- One internal store; no branch/site partitioning or cross-branch inventory.
- One custom Hamper workflow; the existing Display workspace is its runtime foundation, not a separate business capability.
- Customer is the generalized business model with optional identification at Review. Customer field requirements, matching, visibility, retention and persistence must be specified from the actual data audit; no-Customer Hamper creation must not require Customer information.
- Picked Hamper List is shared store-wide. All active employees may view/create/edit and perform Gỡ/Xóa operations. Destructive actions require explicit confirmation and server-side authorization; the Owner-only Archive/Restore rule is retired.
- One Context may contain multiple Hamper configurations. Context is the transaction and revision unit; Save is all-or-nothing for the Context and all child configurations/lines.
- Daily stock snapshot cadence is confirmed. Use actual snapshot publication date/release/commit identity; do not invent a fixed TTL or infer freshness from processor-ready status.
- Stock shortage/unknown/stale is acknowledgement-required, not a hard confirmation block after acknowledgement.
- Existing §2.2 price interpretation remains the approved business contract. Engineering must implement and test that contract, not reopen pricing policy.

**Archive target:** retired. The owner rejected Archive/Restore as the user-facing lifecycle. Implement distinct Customer detach, cascading Customer delete and one-Hamper delete operations.

**Technical gates (not additional business choices):** verify the DEV AUTH source for Owner/employee identity and server-side permissions; verify the atomic Context write boundary and idempotent request recovery; prove Realtime invalidation plus authoritative read-back and snapshot catch-up; and validate bounded opportunistic expiry cleanup against Supabase Free limits. These are source/architecture verification tasks, not requests to revisit the confirmed business rules.

This decision record authorizes the documentation merge and subsequent DEV Runtime sequence after green exact-head CI and merged-main re-audit. It does not authorize Production changes or bypass remote authorization/provider gates.


## Owner correction — unified Customer-first Hamper Context with optional Customer identity (2026-12-25)

This decision supersedes every conflicting 2026-12-25 statement that Customer is excluded, deferred, future-only, or not part of the current Hamper workflow. It also supersedes any interpretation that Display and Customer are two separate creation workflows.

**Binding business interpretation**

1. There is one Hamper workflow and one Context aggregate. Customer is the primary/generalized business model, but Customer identification is optional at Review; it is not a separate workflow selector or a prerequisite for composing a Hamper.
2. The employee always composes Hamper(s) in the same workspace. At Review, the system derives the presentation and association from the Customer information actually supplied/selected:
   - **No Customer identified:** Customer association is null. The Context is a normal no-Customer Context, not a no-Customer/anonymized Customer or separate Display record. The normal case is one Hamper configuration; do not create a fake Customer or require Customer data.
   - **Customer identified:** associate the Context with that Customer. The Customer Context can contain multiple Hamper configurations, because one Customer may pick multiple baskets. Present and manage the result in the Customer context.
3. The two cases are one data model, not two capabilities, caches, workflows, commit paths or Picked List systems. Use one Context → zero-or-one Customer association → one-or-more Hamper configurations → Product Lines. Customer association is nullable; the Context and Hamper identity remain valid without it.
4. The generalized model must support the more expressive Customer case (one Customer Context with multiple Hampers) without making the common no-Customer/display case cumbersome. A no-Customer Context normally contains one Hamper, but this is a UI/business default, not a schema cardinality restriction.
5. Review must not ask the employee to choose “Display” versus “Customer”. It determines the case from the resolved Customer state. If all Customer-identifying fields are empty and no existing Customer is selected, treat it as no Customer. If Customer details are partially entered or ambiguous, do not silently create/match a Customer or misclassify the data; show a clear completion/resolve path and preserve the composition.
6. Do not invent mandatory Customer fields. If prior Customer-associated records exist in the committed Picked List, audit those records and the previously selected phone-primary matching rule before defining normalization/duplicate resolution. Do not assume an external Customer master/feed: new Customer details originate from employee-entered consultation information at final Review. Define privacy, visibility, retention and persistence only for fields actually collected. An empty Customer is not a Customer record.
7. Both cases use the same explicit Context Save, revision, local Working State/Edit Working State, shared Picked Hamper List, concurrency, detach/delete and authoritative read-back contracts. Customer association and its authorized fields are included in the same atomic Context aggregate when present.
8. No Customer-specific second cache is required. Keep one Hamper feature cache boundary and the shared committed Picked List replica. Customer association and Customer presentation are projections/relationships within the unified model, not a separate writable cache or workflow.
9. Ready-made Kit remains separate and deferred. Single internal store remains the current deployment scope. Existing stock acknowledgement, price interpretation and employee/Owner permissions remain unchanged.

**Required specification reconciliation**

- Reopen Customer as an in-scope optional association and Review branch, not a deferred feature.
- Restore Customer data audit and privacy/security decisions as required specification gates only for the fields actually collected/persisted. Do not block no-Customer Hamper composition on Customer fields.
- Define how the Picked List presents no-Customer single-Hamper Contexts versus Customer-associated multi-Hamper Contexts without splitting the underlying aggregate.
- Reconcile Customer matching/selection, Context creation/continuation and the existing phone-primary decision against actual DEV data before finalizing field requirements.
- Update ED, PCR-01, RD-04 and SPEC-05 consistently. Do not initialize runtime or change schemas until the complete corrected specification and plan are approved.

This is a binding correction to the business model, not implementation authorization.

## Owner clarification — Customer intake fields and shared platform portfolio (2026-12-25)

This is the binding owner input for the next specification pass. It does not authorize runtime or infrastructure deployment.

### Customer and request data

- When the employee identifies a Customer, collect **Customer name** and **phone number** as the core identity fields. Phone remains the previously selected primary matching key, but normalization, duplicate handling and exact match policy must be specified only after the Customer intake contract is reviewed.
- **Business/company name** and **tax identification number (MST)** are optional Customer details. Do not block Customer identification when either is absent.
- **Requested Hamper quantity** and **budget** belong to the current Context/request, not to the permanent Customer profile. A Customer may place multiple requests with different quantities and budgets.
- The meaning of budget (per Hamper or total Context budget), currency precision and validation range remain open. Do not silently inherit the historical “budget per set” rule without owner confirmation.
- The normal no-Customer path remains valid: no Customer identity selected and no Customer-identifying input supplied means a nullable Customer association, not a synthetic Customer. If Customer identification is started but identity information is incomplete or ambiguous, preserve composition and require resolution before Review can classify the Context as Customer-associated.
- Do not add address, email, invoice address, delivery details or other PII merely because they appear in the sample quote workbook. They require a separate business decision and privacy review.

### Quote template boundary

The uploaded workbook “mini go! - Mẫu bảng báo giá khách hàng.xlsx” is a **visual/content reference only**. Its current sheet contains quote metadata, customer details, a goods/services table, VAT/fees/total, terms, payment information and customer confirmation. It is not a calculation specification and does not approve an export feature in the current Hamper scope. A later local quote-export feature may consume approved Customer and Context data, but its pricing, tax, discount, template mapping, numbering, validity, file-generation and local-storage rules must be specified separately. No quote calculations or export implementation are authorized now.

### Cloudflare-first platform direction

Cloudflare is the preferred primary application/backend platform, with Supabase retained only where an audited requirement justifies it. Target direction for architecture evaluation:

- **Workers**: application API and trusted server-side business/authorization boundary.
- **D1**: historical candidate only; superseded by R4. Supabase Postgres is the single committed Hamper aggregate owner; no D1 Hamper database will be created under the current allocation.
- **Durable Objects**: optional coordination/realtime channel only where per-Context serialization or live invalidation is demonstrably needed; not a second source of truth.
- **R2**: optional object storage for later server-retained exports/assets; local quote generation does not require R2.
- **KV**: configuration or disposable/non-authoritative cache only; never the transactional Customer/Context source.
- **Queues / Workflows / Cron**: add only for a concrete asynchronous or scheduled workload; do not introduce them by default.
- Preserve GitHub Pages for the existing PWA during this specification phase. Workers Static Assets may be evaluated as a later hosting choice, not an incidental migration.
- Supabase may remain for a specific existing capability (for example, identity) only after source audit. Do not duplicate authoritative Customer/Context data or maintain competing write paths across D1 and Supabase.

This is a preferred architecture direction, not a finalized schema or vendor lock-in approval. Before implementation, verify authentication source, employee identity/role enforcement, D1 transaction semantics, revision CAS, idempotency, event delivery/recovery, backup/export/restore, privacy and operational limits. Keep the one-store / approximately 60-employee workload and snapshot-first/offline-friendly client model as the sizing baseline.

Cloudflare Free is not unlimited: Workers/D1/DO/Queues have explicit daily CPU, request, row and storage limits. The design must measure actual usage, index queries, batch writes and provide a controlled upgrade path. Current reference limits: [Workers](https://developers.cloudflare.com/workers/platform/limits/), [D1 pricing](https://developers.cloudflare.com/d1/platform/pricing/), [D1 limits](https://developers.cloudflare.com/d1/platform/limits/), [Durable Objects](https://developers.cloudflare.com/durable-objects/platform/limits/), [R2 pricing](https://developers.cloudflare.com/r2/pricing/). Supabase Free/Pro comparison: [Supabase pricing](https://supabase.com/pricing/).

The documentation merge and subsequent DEV Runtime sequence are authorized after green exact-head CI and merged-main re-audit. This is not Production authorization and does not bypass provider/security gates.

## Owner correction — shared Free-tier portfolio and Context-driven orchestration (2026-12-25)

This correction established the shared platform portfolio principle. Its provider-neutral Hamper candidate language is superseded by the binding R4 allocation in `HMP-R4-FREE-FIRST-ARCHITECTURE.md`: Supabase Postgres owns the committed Hamper aggregate; Supabase private Broadcast is invalidation; existing Cloudflare Auth/Data Workers and R2/SnapshotHub retain their current responsibilities. The objective remains the combined useful capacity of Cloudflare Free and Supabase Free, with no planned paid-tier dependency.

### Platform portfolio decision

- Cloudflare and Supabase are both approved candidates in the RetailOS architecture. Select each capability by workload fit, free-tier quota, performance, reliability, developer/operational complexity and reuse across modules—not by vendor preference alone.
- Cloudflare may provide edge/API execution, static delivery, storage, background coordination or other suitable capabilities. Supabase may provide database, Auth, Realtime, Storage or other suitable capabilities, including Hamper workloads where it is the better fit.
- Hamper is not excluded from Supabase. Nor is Hamper automatically assigned wholly to Cloudflare. Its data, API, identity and realtime responsibilities may be distributed across the two providers where boundaries are explicit and operationally sound.
- Build a **RetailOS-wide capacity budget**, not a Hamper-only estimate: account for all current and planned modules, shared authentication, events, snapshots, file storage, background jobs, API traffic, database reads/writes, connections and egress.
- No paid upgrade is a planned operating assumption. Prefer architecture that stays within the combined Free tiers, uses local/offline work and bounded workloads, and degrades safely when a quota is exhausted. Do not assume Free quotas are unlimited or permanent; record quota headroom and define operator-visible degradation/recovery without automatic paid upgrade.
- Each data domain must have one authoritative write owner. Work may be split across vendors, but do not dual-write the same authoritative record to D1 and Supabase. Cross-provider calls/events must be idempotent, recoverable and non-blocking where possible.
- Do not select D1 as the authoritative Hamper database before comparing it with Supabase Postgres against aggregate transactions, revision/CAS, query patterns, backup/restore, realtime requirements and whole-RetailOS quota allocation.

### Context-driven orchestration — binding Hamper behavior

- The Local Working Context carries the employee's composition. Customer identity and destination are decided at final Review, after composition; preserve those decisions while the employee remains in Review unless explicitly changed.
- If the employee skips all Customer identification and no existing Customer is selected, the Context remains a no-Customer Context with null association. The common budget is request-level reference information and may be left blank.
- Customer selection does not happen before product composition. If the employee changes Customer or destination in Review, preserve the exact composition and recalculate only the available routing choices.
- At Review, present the relevant actions together: **create a new request/Context for this Customer** or **add the current composition to an existing eligible request/Context for the same Customer**. Show the available existing target(s) and their relevant summary so the employee can choose deliberately.
- Do not silently append to an old request merely because the Customer matches. Customer identity and request destination are separate decisions. Do not silently create a new request if the employee intended to supplement an existing one.
- If the employee changes the selected Customer or explicitly changes the destination, recalculate the available actions and show the new context choices. Otherwise preserve the current selection and do not repeat the question.
- The existing Customer may have several requests/Contexts. The Review choice must distinguish them; do not merge separate requests just because they share a Customer.
- The same composition must be preserved while the employee chooses the destination. Customer/request selection must not clear or rebuild the product composition.

### Budget semantics

Budget is normally a **per-Hamper reference**, not a hard validation cap unless the employee or an approved business rule explicitly makes it one. It is contextual planning information. It can be blank for no-Customer/display Hamper and must not be treated as a permanent Customer attribute. The employee may revise it in the current Context.

This earlier correction records business direction, not a requirement to freeze runtime. DEV runtime, ED and PCR-01 are now being advanced with the specification in the same PR #438. Production remains excluded and remote persistence remains subject to R4/R5 gates.


## Context-driven orchestration — lifecycle and runtime continuation

The latest binding routing behavior is specified in [HMP-SPEC-06](./HMP-SPEC-06-CONTEXT-LIFECYCLE-AND-RUNTIME-ALIGNMENT.md). Customer is selected at final Review after composition; preserve the exact composition when Customer or destination changes. Review offers a new Context or explicit supplement to an eligible Context for the selected Customer. Supplement does not silently merge product lines. Supplement append-as-new-configuration is confirmed. The current lifecycle uses explicit detach/delete rather than Archive/Restore. Conflict reconciliation and final-state synchronization are owner-confirmed target behavior; engineering details and provider/security gates are specified in HMP-SPEC-06 and PCR-01. Runtime source audit confirms these behaviors are not yet implemented.


## Confirmed owner decision — supplement adds a new configuration (2026-12-25)

**Decision status: CONFIRMED by the owner.** When an employee explicitly chooses to supplement an eligible existing Context, the incoming composition is appended as one or more new Hamper configurations within that Context.

Binding invariants:
1. Every existing committed Hamper configuration and its Product Lines remain unchanged by the supplement operation.
2. The incoming composition becomes a distinct new configuration (or distinct configurations where the working composition explicitly contains more than one), with its own stable identity, physical Hamper count and Product Lines.
3. Do not merge incoming Product Lines into an existing configuration, overwrite an existing configuration, or reinterpret a supplement as an edit.
4. The operation is an explicit Save against the whole Context aggregate, with authoritative eligibility and Customer checks, expected-revision/CAS, atomic persistence, idempotency and verified read-back.
5. A stale revision, changed lifecycle state, failed eligibility read or unknown Save outcome preserves the exact local composition and requires reconciliation; never redirect or retry as a second logical append.
6. Editing an existing committed configuration remains a separate Option B local Edit Working State + explicit Save flow. Any three-way merge used to reconcile concurrent edits is not supplement semantics and must not be reused to merge a new composition into an existing configuration.

This decision resolves the supplement semantics gate in HMP-SPEC-06. It does not approve implementation, schema, provider, authorization, delete permission, provider or deployment choices. Those remain governed by the full specification and owner approval gate.


## Owner-confirmed Runtime decisions — 2026-12-25

This section is the latest binding decision record and supersedes earlier open questions or proposals that conflict with it, including Archive/Restore, Customer source assumptions, selection timing, and event-by-event replay.

### Picked List presentation
- Without Customer association: show each Hamper directly in the top-level Picked List.
- With Customer association: show a compact Customer/pick group with approved Customer display fields, Pick date and Hamper count. Phone is not exposed in the list row by default; its visibility requires the R4B employee/PII matrix.
- Open the group to see individual Hampers; open a Hamper to see its Product Lines and detailed operations.
- Multiple Contexts for one Customer remain separate and distinguishable.

### Customer actions
- Gỡ Customer: remove the association from the selected Context/group and preserve all Hamper configurations, Product Lines and quantities. The Hampers become no-Customer entries.
- Xóa Customer: delete the Customer and all Hamper data belonging to that Customer. This requires an explicit confirmation naming the complete deletion scope.
- Xóa one Hamper: delete only that Hamper and its Product Lines.
- Product Line deletion/edit is a micro-edit staged until explicit Save.
- UI may use separate buttons, menus and components. Gỡ and Xóa must never be represented as the same action.

### Edit and commit boundaries
- Product-level and within-Hamper edits are local and batched. One explicit Save commits the final aggregate once.
- Top-level Customer detach, Customer cascade delete and one-Hamper delete execute immediately after their own confirmation.
- One successful authoritative transaction emits one final-state invalidation. No Realtime event for intermediate UI edits.

### Concurrent employees
- Reconcile the original base, local employee intent and latest authoritative state.
- Preserve all non-conflicting changes and recalculate dependent quantities/summaries.
- Require the employee to resolve every conflicting change using the latest authoritative data.
- Recheck the latest revision before Save.
- If the edited Customer/Context/Hamper has been deleted, block stale Commit; never recreate deleted business data from an old cache.

### Multi-device synchronization
- No continuous polling.
- A connected active Picked List receives lightweight post-commit invalidation events.
- Multiple missed events are coalesced into one reconciliation against the latest final state, not replayed action by action.
- Use the invalidation to identify the affected scope and reread it; if scope is unknown, refresh the authoritative Picked List snapshot.
- On open, foreground return, network recovery or Realtime reconnect, catch up to the authoritative latest state before showing the online Picked List. Offline cache must be labelled unverified.
- On open, foreground or reconnect, fetch the latest authoritative snapshot and reconcile atomically. No change cursor is used.

### Customer and budget
- Customer is selected/entered at final Review, not before composition. Skipping Customer is valid.
- Customer records originate from employee-entered consultation needs within Hamper; no external Customer master/feed is assumed.
- Common reference budget belongs to the Context. A Hamper configuration may override it; otherwise it inherits the Context budget. It is not a hard cap by default.

### Archive/Restore correction
Archive/Restore is not the user-facing lifecycle for the current Picked Hamper workflow. A record present in Picked List remains an existing business record. Removal is performed through explicit Gỡ or Xóa semantics above. Any temporary non-PII deletion marker is synchronization metadata only, not a restorable archived business record.

### Remaining engineering gates (not business questions)
The technical owner must source-audit and specify server-side authorization, Customer persistence/matching and PII policy, atomic aggregate writes, revision/CAS, idempotency, Broadcast authorization, snapshot catch-up, backup/restore, IndexedDB compatibility, shared-device privacy and quota recovery. R4 intentionally does not add a durable change-feed cursor or event outbox for the single-store workload.


## 2026-12-25 — Owner authorization to begin DEV Runtime implementation

The Owner explicitly authorizes moving from specification work into source-code implementation and operational Runtime work on DEV. PR #426 is merged and the exact merged main was re-audited at `a79b601440e411267402ea21d31bb331239633e7`.

Binding execution instructions:
- Create an isolated implementation branch/PR from verified DEV main; do not commit directly to main.
- Plan the exact intervention points before changing code. Classify existing components as KEEP, UPGRADE, REPLACE, REMOVE or ADD, with consumer/dependency evidence.
- Implement in bounded vertical slices. After every commit, re-review the changed source, all related callers/readers/writers, data contracts, ED, PCR-01, tests and status documents; synchronize anything affected.
- The technical implementation owner must identify hidden failure modes that ordinary device acceptance may not expose, especially transaction atomicity, concurrency, stale writes, deletion races, lost responses, duplicate/out-of-order events and multi-day offline recovery.
- No Production changes. Provider allocation and remote schema/write changes still require the technical security, transaction, backup/recovery and quota gates in HMP-SPEC-06.


## 2026-12-26 — DEV main re-audit and R1 execution status

PR #428 merged into DEV `main` at `385c0abb7311d5b71f1c0f819bfee444796463bf`; post-merge CI #4960 passed on the exact merge commit. Main re-audit confirms that the active runtime is still one flat local Basket/Working Session even though the pure Context/Gift Set calculation model now exists. R1 on `feat/hamper-r1-review-stock-ack` connects the exact-snapshot stock assessment to local Review with ephemeral per-product acknowledgement. This is not persisted Context evidence and does not enable Commit. Subsequent slices remain Context/Gift Set Working State and migration, Review Customer/destination routing, provider/transaction proof, authoritative Save/Picked List, reconciliation and lifecycle operations. No Production action.


## Owner direction — frontend-first and free-first R4 (2026-12-30)

The Owner's latest direction is binding: **use the frontend for every responsibility that can be safely and correctly completed on the device; keep server responsibilities to shared data, authoritative commit, permission enforcement and multi-device synchronization.** Normal internal RetailOS operation must stay within the useful combined Free-tier capacity; no planned paid dependency or automatic upgrade.

The recommended R4 provider allocation and technical contract are recorded in [HMP-R4-FREE-FIRST-ARCHITECTURE.md](./HMP-R4-FREE-FIRST-ARCHITECTURE.md): Supabase Postgres owns committed Hamper aggregates; Supabase Auth and private Broadcast provide identity and invalidation; existing Cloudflare Auth Worker and Data Worker/R2 keep their current roles. Do not add D1, a new Hamper Worker/BFF, Edge Functions, Durable Objects or queues without measured necessity.

This direction does not waive Customer PII/field, transaction, backup/restore or security proof. R4 must close those gates before R5 applies schema/RPC changes. All active employees retain the owner-confirmed Hamper operation scope; server authorization derives from live active employee session, never client role fields.

## R4B owner-confirmed policy — Customer retention and no-Customer Context (2026-12-30)

The following decisions are binding and supersede older “no-Customer/display-style Context” terminology:

1. Customer PII is retained until an employee explicitly deletes the Customer through the authorized destructive operation. No automatic TTL, expiry or anonymization.
2. A Hamper pick without Customer is a normal Context with a nullable Customer association. It is not an anonymous Customer, synthetic Customer or second workflow.
3. Customer-associated and no-Customer Hampers share one aggregate/lifecycle and one authoritative Picked List source. The list presents no-Customer Hampers directly and Customer-associated Contexts as expandable Customer/pick groups.
4. Customer deletion cascades to all dependent Hamper business data atomically after explicit scope confirmation and is server-authorized/audited. A restore must not resurrect a Customer deleted after the backup snapshot.
5. Phone-primary matching is only a preference when the employee voluntarily supplies a phone for Customer association. Phone is optional and non-unique; normalization, shared numbers and duplicate resolution must not block no-Customer operation.

R4B remains partially open: define PII visibility/handling only if Customer details are voluntarily supplied, audit fields for Customer deletion when applicable, and numeric/monetary limits. No Customer field is required for Hamper operation. R4E must approve finite backup retention and deletion propagation/recovery semantics.
