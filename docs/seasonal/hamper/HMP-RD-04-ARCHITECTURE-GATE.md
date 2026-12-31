# HMP-RD-04 — Integrated Architecture Gate & Decision Record

> **Binding owner scope — 2026-12-25 (superseded by §16):** Current scope is one internal store and one custom Hamper workflow with optional Customer association resolved at Review. Customer is not a separate capability, cache or commit path. No branch/site partitioning or cross-branch inventory is required. Employee authentication and server-enforced operation authorization remain required. Ready-made remains a separate deferred capability. HMP-SPEC-05 is the current integrated delivery plan and controls current scope where older sections conflict.


**Status:** Integrated business/data/ED/runtime gate. DEV runtime is authorized to proceed in parallel with specification, ED and PCR-01 through dependency-ordered vertical slices; each slice must remain inside its approved boundary. R4 remote security/transaction/recovery proof and R5 schema authorization remain separate gates.  
**Source audit baseline:** PR #438 head is queried live for current implementation evidence; historical baseline SHAs below are point-in-time records only.  
**Scope:** Business boundary, source truth, feature cache lifecycle, transient Working State, product identity, price/stock, commit/reconciliation, employee/customer access, UI/runtime architecture, implementation readiness and R4 provider/security/recovery alignment.  
**Protected boundary:** No Production changes. No Supabase schema/RPC/RLS/Realtime publication, new Worker/D1/resource, secret or billing change before R4 exit and explicit R5 authorization.

## 0. Gate outcome

HMP-RD-04 is not a blanket approval to implement every capability. It closes the architecture shape and separates work into safe, independently deliverable slices.

| Area | Gate result | Consequence |
|---|---|---|
| One custom Hamper workflow + Picked List boundary | **CLOSED for current release** | Existing Display workspace is the runtime foundation; one shared Hamper model and committed Picked List projection |
| Seasonal product source and consumer lifecycle | **CLOSED** | Consume existing Seasonal projection; no second parser |
| Custom Hamper cache/Working State + picked-list replica | **CLOSED as logical boundary** | One current custom workflow; transient local state remains separate from committed projection |
| Product row identity and ambiguity | **CLOSED** | Exact row identity required; ambiguous rows cannot be committed |
| Stock semantics | **CLOSED** | Informational snapshot only; no reservation/decrement |
| Ready-made feed | **DEFERRED — external dependency** | VS-03 blocked; VS-00/VS-01/VS-02 architecture unaffected |
| Applied price/promotion interpretation | **PARTIALLY CLOSED** | Owner-approved Display price interpretation and local total formula are defined in Owner Decisions §2.2 / VS-01A §6. Typed projection, unresolved-line behavior and price precision/rounding evidence remain implementation gates; authoritative commit remains security/commit-gated |
| Customer association | **IN CURRENT WORKFLOW — OPTIONAL AT REVIEW** | No-Customer Context remains valid; Customer-associated Context may contain multiple Hampers; field/PII contract remains gated |
| Branch/site partitioning | **NOT REQUIRED — single internal store** | No branch selector, branch partition or cross-branch inventory; employee identity and operation authorization still required |
| Concurrent Working State and retention | **PARTIALLY CLOSED — Display lifecycle specified** | Display supports one active session with multiple explicitly retained local sessions; keep/discard/stay and explicit resume are defined. IndexedDB migration/schema and retention horizon remain implementation gates; Customer PII-specific recovery remains security-gated |
| Committed edit | **OWNER-CONFIRMED — Option B, local Edit Working State** | New revision only on explicit Save; details in PCR-01 §12; implementation remains security/plan-gated |
| Customer detach / Customer cascade delete / Hamper delete | **OWNER-CONFIRMED OPERATIONS** | Distinct operations with different data scope; see HMP-SPEC-06 and §14.6 |
| Ready-made-to-custom copy | **CLOSED: disabled** | No cross-capability copy action |
| ED / implementation technology policy | **CLOSED as a decision framework** | Per-View composition and technology selected by evidence, not one mandated UI stack |

**Release implication:** VS-00 can proceed after its own detailed ED specification and shell integration checks. Product browsing in VS-01 may proceed against the verified Seasonal projection. The custom Hamper commit path remains gated by the SPEC-04 atomic persistence, trusted employee authorization and price/stock contracts; Customer PII is not a current-release dependency. VS-03 remains blocked on upstream feed. This is an honest partial gate, not permission to bypass unresolved contracts.

## 1. Canonical business model decisions

### 1.1 Capability boundaries

1. **Hamper tự chọn** is the one current custom-composition workflow for one internal store. The existing Display workspace is its runtime foundation, not a separate business capability. It owns one feature cache boundary and employee-scoped local Working State.
2. **Hamper Kit có sẵn** is a separate deferred read/presentation capability for upstream-supplied kits. It requires an identified and approved feed before data integration; it is not part of the current custom workflow or Picked List.
3. **Picked Hamper List** is a shared read model containing only fully committed and read-back-verified Context aggregates from Hamper tự chọn. It never reads uncommitted Working State.

Current Landing has two entries, but only Hamper tự chọn is in the current delivery scope. Ready-made remains deferred.

### 1.2 Lifecycle vocabulary

- **Working State:** uncommitted local employee intent. It is not a business entity, has no user-facing Draft ID and is not cloud-shared.
- **Commit Request:** an explicit employee-initiated attempt to create an authoritative committed record.
- **Committed Hamper:** a server-authoritative record created only after successful validation and atomic commit.
- **Reconciled Projection:** a local verified read model of committed records, including the picked-list projection.

An IndexedDB write is not a commit. A button animation is not a commit. A Realtime event is not the record itself.

### 1.3 Customer and Gift Set baseline

Historical PR #369 records Customer planning fields as name, phone, planned set count and budget per set. Treat these as **provisional inherited fields**, not mandatory input requirements or approved schema. Customer identification is optional; no-Customer composition and Save remain fully available. Do not add address, email, delivery date, deposit, payment or other fields by inference.

Gift Set/Product Line semantics remain the working composition baseline:
- one Gift Set represents one distinct composition;
- identical physical sets share one Gift Set with a set quantity;
- Product Line quantity-per-set is distinct from Gift Set set quantity;
- Customer planned set count is distinct from actual composed set count;
- planned/actual variance is an operational signal, not automatically a validation error.

Names, reorder, duplicate, adjustments and discount controls are not assumed. Discover them from actual staff tasks before adding them.

## 2. Source and identity contract (verified AS-IS)

### 2.1 Product source

For loose-product selection in the current Hamper tự chọn workflow, the approved product source is the existing Seasonal normalized projection derived from Shared Local Cache dataset `ton-gia`. Ready-made supplied-kit records have a separate future upstream source/feed; Seasonal is only a reference/enrichment source where a supplied kit explicitly maps to Seasonal products. Verified implementation paths:
- `src/features/seasonal/data/seasonalCatalogCache.ts`
- `src/features/seasonal/data/seasonalCatalogSync.ts`
- `src/features/data/sharedDatasetConsumer.ts`

The projection preserves the 11 original source columns and provides `rowId`, `sourceRowNumber`, `sourceColumns`, `goldcode`, `barcode`, `stockRaw`, parsed `stock`, `imageUrl`, `displayPriceRaw`, `identityMode`, `identityAmbiguous` and `fingerprint`. Seasonal owns parsing, source identity, atomic row reconciliation, metadata and LKG.

Hamper must:
- The custom Hamper workflow consumes the committed Seasonal derived cache, not raw Shared Cache rows;
- Ready-made consumes its own validated upstream feed and may resolve explicit product references against the Seasonal derived cache;
- treat events as invalidation hints and reread the authoritative local IndexedDB projection;
- do not duplicate the Seasonal `ton-gia` parser or create an alternate lookup for loose products; Ready-made may own a feed adapter/parser once its upstream contract is supplied, and must not invent that contract;
- do not add a central processing coordinator;
- own its own feature interpretation, processor, cache, Working State and processed-input identity;
- invalidate/recompute only the capability output affected by a changed Seasonal input.

The existing `startSharedDatasetConsumer` is a lifecycle/invalidation primitive, not a universal scheduler or business-rule engine. Use it where it fits; do not build a generic Hamper-wide coordinator merely to reduce code.

### 2.2 Product identity

- The selected product identity is the exact Seasonal `rowId` plus the source/processor identity that produced it; retain `fingerprint` and relevant source provenance in the working/committed line.
- Never identify a Product Line by GOLDCODE alone when the Seasonal row is ambiguous.
- `identityAmbiguous=true` is a hard selection/commit blocker until a user-resolvable source identity rule exists. Do not merge duplicate rows, guess a barcode, or choose the first row.
- A unique row may use the Seasonal identity mode already assigned by the source processor. Hamper does not redefine it.
- If a later source revision changes or removes a selected row, preserve the employee's intent and mark that line stale/unresolved. Do not silently substitute a new row or erase the selection.
- Re-resolution must show the old selection and candidate source rows, require an explicit employee decision, and retain an audit/provenance link. If no safe candidate exists, block commit for that line.

### 2.3 Source freshness and LKG

- The custom Hamper feature stores the Seasonal input identity it consumed (release, snapshot date, source commit identity, schema version and Seasonal processor version). Ready-made stores its future upstream feed identity/version and, when it resolves Seasonal references, the relevant Seasonal projection identity.
- Same identity skips unnecessary processing; changed identity triggers only the owning capability's reconciliation.
- Preserve the last-known-good capability cache if parsing, validation, computation or IndexedDB commit fails.
- Do not publish a processed-input identity before the corresponding output is durably committed and verified.
- A source refresh must never overwrite transient employee intent.
- Distinguish source unavailable, source stale/LKG, source refreshing and source invalid; do not collapse them into one spinner or generic sync state.

## 3. Cache and Working State boundaries

### 3.1 Logical ownership

| Store boundary | Owner | Contents | Authority |
|---|---|---|---|
| Seasonal Shared Derived Cache | Seasonal | Normalized product rows + source metadata | Authoritative local product projection |
| Hamper feature cache | Hamper tự chọn | Seasonal-derived projection, employee-scoped Working State and separate Edit Working State | Feature-owned local state; not committed authority |
| Picked Hamper List Cache | Shared read model | Verified committed Context aggregates, Context revisions and sync position | Read replica only |
| Ready-made Kit Cache (deferred) | Future Ready-made capability | Validated upstream feed and version/provenance, only after separate approval | Not a current-release dependency |

The current release has one custom Hamper feature cache boundary plus a separate committed Picked List replica. Logical namespaces may separate source projection, Working State and Edit Working State; this does not require separate physical IndexedDB databases. Ready-made remains deferred.

### 3.2 Working State lifecycle

The lifecycle is capability-owned and local-only:
1. No Working State is created merely by opening a Spotlight or browsing the catalog.
2. Create the transient context on the first meaningful mutating action (e.g. adding a product or entering customer planning data).
3. Persist changes locally after a successful state transition; do not wait for cloud sync.
4. The current Hamper workspace has one active Working Session per authenticated employee/device at a time. Multiple non-empty local Working Sessions may be explicitly retained and coexist for that employee/device scope; this is a recoverable-work list, not multiple simultaneously active compositions or a Draft Library. One Working Context may contain multiple Hamper configurations.
5. **Workspace re-entry:** open an empty workspace and do not auto-resume any retained session. The employee explicitly selects a retained session. Before leaving/switching from active non-empty work, ask keep, discard or stay. Do not expose Draft CRUD, rename/archive or business-entity management actions.
6. Switching capability does not delete another capability's Working State.
7. A failed or uncertain commit freezes the exact intent/request identity and requires reconciliation before another commit attempt.
8. After authoritative commit and verified local committed read-back, remove the corresponding transient state. If local cleanup fails, mark it for idempotent cleanup; never delete the committed record.
9. Explicit discard requires a deliberate confirmation when meaningful work exists. A simple Back/close gesture must not silently discard it.

**Concurrency boundary:** one active Hamper Working Session per employee/device at a time, with multiple explicitly retained sessions available for later selection. A single Working Context may contain multiple Hamper configurations. This does not permit parallel active compositions, cloud-shared Working State or a Draft Library.

### 3.3 Recovery, retention and account switch

- Working State is device-local and scoped by authenticated Supabase user ID, capability and the local browser/device storage boundary. Do not scope by display name, employee code alone, department or a client-supplied role.
- Display normal entry opens an empty workspace; retained sessions are shown only in the explicit Session Switcher and loaded only after employee selection. Never auto-resume. Any separately designed interrupted-work recovery must also require an explicit employee choice.
- A different account must never see or resume another account's Working State.
- On account switch/logout, lock the prior account's transient state from the new session; do not automatically copy it to the new identity. Cleanup follows the approved local retention policy.
- Customer name/phone may be collected at final Review when the employee chooses a Customer association. Do not persist Customer PII in transient Working State or Realtime payloads. Browser storage is not a secure vault; IndexedDB namespacing is isolation hygiene, not encryption or authorization.
- Browser storage is not a secure vault. IndexedDB namespacing is isolation hygiene, not encryption or authorization.

## 4. Pricing, promotion and monetary calculations

### 4.1 Verified source limitation

Current Seasonal projection exposes `displayPriceRaw`; source `GIÁ BÁN` and other cells remain in `sourceColumns`. It does not itself expose the Hamper-applied-price interpretation. The owner-approved Display parser contract lives in Owner Decisions §2.2 / VS-01A §6 and must be implemented as a Hamper-owned typed projection; this source limitation does not reopen the approved business interpretation.

### 4.2 Binding decision

- Never let the UI infer applied price by parsing raw display text or source columns independently.
- Use the owner-approved Hamper-owned parser rules in Owner Decisions §2.2: clear ordinary numeric program price when valid/comparable; safe regular numeric fallback; standalone clear numeric CLEAR only when its unit meaning is unambiguous; special/non-unit offers use safe regular price with a note; otherwise unresolved.
- Preserve raw text, typed price kind, safe applied unit price, regular/reference price, promotion note, source row/snapshot provenance and parser version in the feature projection.
- Do not infer promotion from `THAY ĐỔI GIÁ` or join datasets without a verified source contract; do not double-apply a promotion.
- Local totals use `Σ(applied unit price × quantity)` only when every selected line has a safe applied unit price. If any line is unresolved, withhold the complete numeric total and surface the unresolved line; do not treat null as zero or show a partial sum as complete.
- Preserve raw source provenance for traceability. Only valid ordinary numeric unit prices may be compared for strike-through/discount percentage; special offers never generate invented unit economics or discount value.

### 4.3 Required closure evidence

Before accepting the price-dependent implementation, the owning feature must document and test:
1. typed parser output and exact raw/source provenance;
2. precedence for regular, ordinary program, CLEAR and special/non-unit offers;
3. the parser's safe fallback and unresolved behavior;
4. valid unit-price comparison and discount eligibility;
5. currency/number representation and quantity multiplication/rounding at line and Hamper levels;
6. price drift after selection and the localized employee resolution behavior;
7. unknown, malformed and conflicting price behavior;
8. fixture-backed parser tests using representative source rows.

The business interpretation and local total formula are owner-confirmed; the source Seasonal row remains raw, so the feature parser/projection and its evidence are still required. Authoritative commit remains blocked by trusted scope, permissions, atomic/idempotent server contract and any outstanding price precision/rounding gate. Do not invent a second source or UI-side parser.

## 5. Stock and operational meaning

- Stock is a snapshot/informational value, not a reservation or guarantee.
- Hamper never reserves, issues, decrements or otherwise mutates stock.
- Unknown/unparseable stock is shown as unknown, not zero.
- Negative stock is shown as a real source condition, not clamped to zero.
- A changed stock snapshot may update the visible source context but must not silently remove a selected product.
- No hard stock threshold blocks commit in the first release unless the owner explicitly defines a rule and the source can support it.
- UI wording must avoid “available/held/reserved” claims that imply a stock guarantee. Use a timestamp/source-aware stock context.

## 6. Commit and authoritative record contract

### 6.1 Commit preconditions

A commit is permitted only when:
- authenticated server session is valid;
- trusted site/branch scope and write permission are established server-side;
- every Product Line resolves to one non-ambiguous Seasonal identity;
- all required business fields are valid;
- required price contract is available for any price-dependent behavior;
- source freshness policy is satisfied or employee explicitly resolves a stale-source warning where permitted;
- expected revision is valid for any update; committed Hamper edits use atomic expected-revision enforcement (see §13).

### 6.2 Atomic and idempotent behavior

The eventual server contract must:
- accept an idempotency/request key generated once for the user's explicit confirmation and reused for retries of that same intent;
- validate authenticated user, site scope, capability kind and payload on the server;
- atomically persist parent record and all child Gift Sets/Product Lines;
- reject duplicate request keys with the original outcome/record identity, not create duplicates;
- return authoritative record ID, revision and committed timestamp;
- support authoritative read-back before the client announces success;
- emit a minimal post-commit invalidation only after the database transaction succeeds;
- never trust a client-side “committed” flag or IndexedDB record as authority.

### 6.3 Ambiguous outcome

If the request times out or the connection drops after sending:
1. retain the exact frozen payload and idempotency key locally;
2. mark the UI as **Outcome unknown / verifying**, not failed and not successful;
3. query/reconcile by the same request identity;
4. if the record exists, read it back and complete local reconciliation;
5. if the server confirms no commit, allow retry with the same key;
6. if outcome cannot be determined, keep the context frozen and explain why; never create a new key for a blind retry.

### 6.4 Committed-record lifecycle

Committed records are not edited in place by local cache mutation. Owner-confirmed Option B permits opening an existing Picked Hamper into a separate local Edit Working State and creating a new authoritative revision only after explicit Save. Customer detach and destructive delete are separate operations and are not implied by this edit decision. See §13 for the binding supersession and PCR-01 §12 for reconciliation.

## 7. Supabase, Realtime and cross-device authority

- Supabase is the intended authoritative store for committed Context aggregates only; it is not the Seasonal catalog store and not a Working State sync service.
- Do not create feature tables, RPCs, RLS or Realtime channels until trusted employee/Owner permissions, atomic Context payload and exact security contracts are verified and approved. No branch/site partition or Customer PII policy is required for this release.
- AUTH currently establishes identity/session validity and account lifecycle; it does not by itself prove the Owner/employee Hamper permission matrix. `EmployeeSession`, department, position and local role are not server authorization.
- The current release has one internal store and no site/branch partition. The data service must still verify the authenticated employee and the requested operation from a trusted server-side source; never trust a role or permission supplied only by the browser.
- Realtime carries only record identity, capability kind, revision and minimal invalidation metadata; no customer name/phone or full composition payload.
- Receiving devices fetch/read the authoritative record under server-enforced scope. They do not trust the event body as content.
- Reconcile by stable record ID + monotonic revision/cursor; reject stale/duplicate replay. Recover missed events on startup/foreground and cursor gaps by authoritative read/snapshot.
- The Picked List cache is updated only after validated read-back; it remains read-only and contains fully committed Context aggregates only.
- No generic polling loop, cloud copy of Working State or permanent connection solely to synchronize transient edits.

## 8. UI and Experience Architecture decisions for implementation

### 8.1 Page/View boundaries

- Retain the existing Seasonal Tết Journey destination and the single Hamper Kit Page.
- Keep the two Landing entries: Hamper Kit có sẵn (deferred) and Hamper tự chọn (current custom workflow). Do not present Display and Customer as separate peer workflows.
- Keep the picked list below them as a committed-output section.
- Hamper tự chọn opens the existing Display workspace as its runtime foundation. A View may be a route-level page, nested full-screen workspace, side panel, bottom sheet or another composition only after its task, information density, navigation and device behavior are evaluated. Ready-made remains deferred.
- Do not force every workflow into a modal or a single generic page. Do not create a competing global Journey controller or duplicate the app destination registry.
- Use full-screen task workspace when the user needs sustained product discovery/composition and must preserve context. Use a sheet for short, bounded decisions; side panel for inspect/compare on wide layouts; dialog for consequential confirmation; popover for small contextual choices. These are selection heuristics, not mandatory components.
- Product detail can be an inline expansion, side panel, sheet or dedicated View depending on device and task continuity. The design must preserve the exact catalog query/filter/sort/scroll/focus context when returning.

### 8.2 Per-View specification required before its slice

For every Page/View/Overlay, record:
- job-to-be-done, entry trigger, exit/back behavior, parent/child navigation and focus restoration;
- information architecture, content hierarchy and exact visible fields;
- desktop/mobile/tablet composition and breakpoint rationale based on available viewport/platform capabilities;
- component inventory and ownership; use platform components where they fit, feature-local components where the experience benefits;
- surface/material recipe: background, elevation, border, opacity, blur, shadow, clipping, stacking and scroll ownership;
- visual specification: color roles/values or token references, typography family/scale/weight/line-height, spacing, radius, icon geometry and numeric alignment;
- all data/interaction states and transitions, including loading, empty, stale/LKG, refreshing, disabled, selected, pending, error, conflict, offline and recovery;
- input semantics: touch, pointer, keyboard, focus, Escape, swipe/drag and gesture handoff;
- motion choreography per element: trigger, origin/destination, property ownership, duration range, easing, stagger order, interruption, cancellation, reverse/settle, cleanup and Reduced Motion alternative;
- responsive behavior with on-screen keyboard, safe areas, orientation and scroll restoration;
- performance budget and physical-device risks;
- acceptance evidence: interaction prototype, browser tests and device/runtime review as applicable.

A View is not implementation-ready if it only has a screenshot, a generic “use card/sheet” note or a list of design principles. It needs enough behavior and measurements to implement without guessing, while preserving a documented exploration space for better solutions.

### 8.3 Technology selection and creative latitude

No single CSS file, component library, animation library or surface technology is mandated for all Hamper UI.

Select the smallest effective combination per effect:
- CSS modules/scoped styles or feature-local styles for layout, responsive rules, states and simple transitions;
- CSS custom properties/design tokens for shared semantic values, without forcing every feature visual into one global token set;
- SVG for bespoke iconography, diagrams, masks and controlled vector motion;
- Web Animations API for imperative, interruptible element timelines where appropriate;
- Motion for React or GSAP when coordinated layout/shared-element/gesture choreography materially benefits from them;
- native HTML dialog/popover and browser primitives where their focus, modality and lifecycle behavior meet the design;
- Canvas/WebGL only when a demonstrated visual/interaction need justifies their rendering and accessibility cost.

These are candidates, not a dependency approval list. Before adding a dependency, compare current installed stack, bundle cost, accessibility, interruption/cleanup semantics, mobile frame pacing, reduced-motion support and maintainability. Do not reimplement a platform capability merely for visual novelty. Do not reject a specialized technology merely to preserve a simplistic “one stack” rule.

### 8.4 Motion and state truth

- Input feedback is immediate and must not wait for route/content animation.
- Motion expresses spatial/interaction continuity, never business success or data readiness.
- Assign one owner to each animated property at a time; avoid competing CSS/JS writers.
- Every nontrivial animation must define interruption, cancellation, reverse/settle, unmount cleanup and Reduced Motion behavior.
- Data can arrive during a transition; update in place only when identity and layout remain stable, otherwise settle then reveal the changed content.
- Background reconciliation never replays the Page entrance or creates fake success feedback.
- Use measured device performance, not desktop-only impression, to decide blur, parallax, spring and stagger intensity.

## 9. Capability-by-capability implementation readiness

| Capability | Can proceed | Must remain blocked |
|---|---|---|
| Landing / VS-00 | Page shell, peer Spotlights, picked-list empty/readiness state, local navigation, responsive prototype | Real committed records until authorized data service exists; fabricated data |
| Ready-made / VS-03 | Contract discovery and static truthful not-connected state | Feed parser, cache schema, real kit list/detail, copy actions |
| Hamper tự chọn | Seasonal browse/search/filter, Product Detail, approved typed price projection, local totals, quantity-aware Review and employee-scoped Working State | Authoritative commit until trusted employee authorization and atomic Context Save/security contract are approved; ambiguous product identity; invalid composition; any stock reservation |
| Ready-made (deferred) | Upstream feed discovery only | Feed integration, catalog cache and runtime until the feed contract is approved |
| Picked list | Layout and empty/loading/LKG states; read-model contract | Supabase source, real cross-device records until security and server contract approved |
| Management / VS-04 | Edit/revision plus owner-confirmed detach/delete behavior | Runtime UI and APIs remain gated by authorization and transaction design |

## 10. Required owner decisions (only decisions that cannot be safely inferred)

The engineering team must not ask the owner to choose framework, component library, SQL object names, cache engine or animation API. Those are engineering choices supported by evidence.

The business deletion semantics are owner-confirmed in HMP-SPEC-06. Remaining decisions in this gate are technical: server-side authorization for each operation, atomic cascade behavior, idempotency, cursor/tombstone retention and recovery.

The approved Hamper price interpretation in Owner Decisions §2.2 is not reopened here. Engineering must implement and test that existing contract; any source example not covered by it must be surfaced rather than interpreted by guesswork. Stock shortage/unknown acknowledgement, single-store scope and employee permissions are already owner-confirmed. No silent inference.

## 11. Exit criteria and validation plan

### Architecture Gate exit
- One custom Hamper workflow and shared Picked List match current owner scope.
- Seasonal source and row identity are source-traced; no duplicate parser or invented price.
- One custom Hamper feature cache, separate employee Working State and committed Context replica are explicit.
- Product ambiguity, daily snapshot identity, stock acknowledgement and source-refresh behavior are explicit.
- Context-level atomic Save, idempotency, authoritative read-back and uncertain-outcome handling are explicit.
- Trusted employee/Owner authorization is enforced server-side; no client identity is treated as permission.
- Customer is an optional association within the unified Context and is in current business scope. Branch/site partitioning and cross-branch data segmentation are excluded from the single-store release.
- Ready-made feed remains a separate deferred scope.
- ED has per-View specification requirements and a technology-selection framework that preserves creative latitude.
- Roadmap maps each blocker to the affected slice and acceptance evidence.

### Validation required during implementation (not falsely claimed as completed here)
- parser/identity fixtures: unique GOLDCODE, duplicate GOLDCODE with unique pairs, repeated/blank barcode ambiguity, source row removal/change;
- cache tests: unchanged input skip, changed input partial reconciliation, LKG on processor failure, no Working State overwrite;
- lifecycle tests: reload, offline, account switch, two tabs, commit timeout, retry same idempotency key, duplicate event, stale revision;
- security tests: cross-account read/write, site mismatch, unauthorized role, PII in list/event/log, invalid/expired session;
- UI tests: full Journey, focus restoration, keyboard, touch, Reduced Motion, responsive layout, on-screen keyboard and physical device;
- exact-head CI plus DEV runtime/database evidence; Production remains separately authorized.

## 12. Decision log

| ID | Decision | Status |
|---|---|---|
| HMP-ADR-001 | One custom Hamper workflow, optional Customer association and shared committed Picked List; Ready-made deferred | Closed |
| HMP-ADR-002 | Working State is transient local intent, not Draft business entity | Closed |
| HMP-ADR-003 | Seasonal normalized projection is the only product source | Closed |
| HMP-ADR-004 | One Hamper feature cache, one committed Picked List projection, and employee-local Working State/Session isolation; Ready-made remains deferred | Closed |
| HMP-ADR-005 | Exact row identity; ambiguous identity blocks commit | Closed |
| HMP-ADR-006 | Stock is informational; no reservation/decrement | Closed |
| HMP-ADR-007 | Owner-approved Display applied-price interpretation; typed projection and safe local totals | Business meaning closed for Display; typed projection/fixtures/rounding remain implementation evidence; authoritative commit remains security-gated |
| HMP-ADR-008 | Ready-made feed deferred to VS-03 | Closed as sequencing decision |
| HMP-ADR-009 | Optional Customer PII entered at final Review | In scope when Customer is selected; committed persistence/access/retention and local-session isolation remain technical privacy gates |
| HMP-ADR-010 | Trusted site/module authorization required server-side | Open dependency |
| HMP-ADR-011 | Committed Hamper edit via local Edit Working State and explicit revision; Customer detach, Customer cascade delete and one-Hamper delete | Business semantics confirmed; server permission/atomicity/recovery remain technical gates |
| HMP-ADR-012 | Ready-made cross-use disabled | Closed |
| HMP-ADR-013 | Per-View technology chosen by ED/runtime evidence; no single-stack mandate | Closed |
| HMP-ADR-014 | One unified Hamper Working Session model for no-Customer and Customer-associated Contexts | Normal entry starts a new session; retained sessions resume only by explicit employee choice; checkpoint recovery must be upgraded and verified |
| HMP-ADR-015 | Exact transient retention/expiry | Open pending privacy/owner decision |

**Final gate statement (read with the 2026-12-18 owner-decision supersession below):** the Display applied-price business interpretation is owner-confirmed. Display may implement a typed price projection and local totals only when every selected line has a safe applied unit price; unresolved lines prevent a complete numeric total. Parser evidence, price precision/rounding and drift behavior remain implementation gates. Customer name/phone may be committed when the employee chooses a Customer at final Review. Local Working State must not persist Customer PII; committed PII access/retention and server permissions remain technical gates. Remote writes remain gated by trusted scope and server contracts.

## 10. Owner decision supersession — 2026-12-18

Use [Owner Decisions & Next Plan](./OWNER_DECISIONS_AND_NEXT_PLAN.md) and HMP-SPEC-05 as the current binding owner decision records. Older Display/Customer capability splits, Customer PII gates, branch/site authorization and immutability assumptions are historical and superseded. The current custom workflow is Hamper tự chọn, using the existing Display workspace as its runtime foundation. Context is the transaction/revision aggregate; Save is explicit and all-or-nothing. The approved Hamper-owned price interpretation remains in force and must not be reopened. Daily stock publication identity is used for Review; shortage/unknown requires acknowledgement but does not block confirmation after acknowledgement. All active employees may view/create/edit and perform Gỡ/Xóa operations on shared Picked Hamper data. Destructive actions require explicit confirmation and server-side authorization; do not inherit the retired Owner-only Archive/Restore rule. Gỡ and Xóa are distinct business operations. Realtime is a final-state invalidation hint; receivers coalesce missed events and reconcile record existence and revision against authoritative storage.


## 11. Display runtime implementation authorization — owner supersession — 2026-12-18

The final gate statement in §10 that every VS must wait for prototype acceptance before any runtime UI is too broad for the current Display slice and is superseded by the owner's explicit implementation direction recorded in [Owner Decisions §16 and §19](./OWNER_DECISIONS_AND_NEXT_PLAN.md). The existing Display Spotlight → Display workspace runtime implementation is authorized and is tracked in PR #390.

This does not waive RD-04 security or authoritative commit gates. Remote schema/RPC/RLS/Realtime writes remain gated by trusted employee authorization, atomic Context Save, idempotency, read-back, recovery and provider allocation. Stock reservation/decrement and Production deployment remain out of scope. Customer is an optional association in the current unified workflow; branch/site partitioning remains out of scope.

The current Display price parser and local totals may be implemented from the owner-approved GIÁ BÁN HIỂN THỊ interpretation when every line has a safe applied unit price. This does not authorize an authoritative price-dependent commit or any inferred price economics. Current implementation comparison and open ED/mobile/device gates are recorded in [VS-01B-02 §17](./view-specs/VS-01B-02-DISPLAY-WORKSPACE.md) and [Implementation Status §24](./IMPLEMENTATION_STATUS.md).

## 13. Owner-confirmed committed editing supersession — 2026-12-25

This section supersedes older RD-04 statements that first-release committed records are immutable, that updates are deferred, or that the Picked Hamper List itself is the only local representation. The owner has confirmed direct editing (Option B) of an existing Picked Hamper, with strict local-cache isolation.

### 13.1 Binding interpretation

- Picked Hamper List remains a read-only projection of the last verified committed revision.
- Opening a row creates/opens a separate local Edit Working State based on the latest verified Context revision. The employee experience is direct editing of that existing Hamper; the committed record is not mutated in place.
- Only explicit Save may update the authoritative record. Save creates a new Context revision after server validation, atomic expected-revision check, idempotent persistence and authoritative read-back.
- The previous committed Picked List projection remains visible until the new revision is confirmed.
- Realtime is notification/invalidation only. It does not transport business payload or synchronize local edits.
- Concurrent changes use three-way reconciliation (base/local/remote) by stable field and child IDs. Disjoint changes may merge; same-scope divergent changes and structural dependencies require employee resolution.
- A stale revision must be rejected atomically at the authoritative persistence boundary. Client-only revision checks are not sufficient.
- Offline local work may be retained, but offline is never represented as a shared Save success. Reconnect requires authoritative refresh/reconciliation before Save.

### 13.2 Superseded and still-open decisions

Superseded:
- “Committed records are immutable in the initial Display/Customer slices.”
- “Updates are deferred in first release.”
- “Committed edit/revision is deferred as a separate capability” insofar as it blocks the owner-confirmed edit path.
- Any wording that suggests editing the Picked List replica itself.

Still open/gated:
- Trusted site/branch scope and employee/module authorization.
- Customer field requirements, PII access, local retention and lawful deletion/purge.
- Exact conflict scopes, durable cursor/replay and cache representation (specified logically in PCR-01; implementation details remain open).
- Atomic server-side expected-revision and idempotency enforcement.
- Customer deletion aggregate transaction, audit and tombstone/retention contract.
- UI/ED states for conflict, stale, deleted, offline and recovery.

This owner decision does not authorize runtime, IndexedDB, Supabase schema/RPC/RLS/Realtime, Worker, merge, deployment or Production changes.

## 14. HMP-SPEC-04 — Quy tắc lưu, phân quyền và phối hợp nhiều nhân viên

Phần này mô tả hệ thống phải hành xử thế nào khi nhân viên lưu mới, chỉnh sửa, lưu trữ hoặc khôi phục Hamper. Đây là yêu cầu nghiệp vụ và an toàn dữ liệu; chưa chọn cách triển khai cụ thể trong Supabase.

### 14.1 Phạm vi và quyền thao tác

- Chỉ có **một cửa hàng nội bộ** trong phạm vi hiện tại. Không có phân chia dữ liệu theo chi nhánh, quầy, bộ phận hoặc địa điểm.
- Picked Hamper List là danh sách chung. Mọi nhân viên đã đăng nhập và còn hiệu lực đều được xem danh sách và xem nội dung Hamper đã lưu.
- Mọi nhân viên được tạo Hamper mới và chỉnh sửa Hamper đã lưu.
- All active employees may perform Gỡ Customer, Xóa Customer and Xóa Hamper on shared Picked Hamper data. Destructive actions require explicit confirmation and server-side authorization. No Owner-only Archive/Restore rule applies.
- Người tạo/người chỉnh sửa và thời điểm thao tác được lưu để truy vết; các thông tin này không tạo ra quyền sở hữu riêng hay giới hạn người khác xem/chỉnh sửa.
- Hệ thống phải kiểm tra quyền tại nơi lưu dữ liệu, dựa trên phiên đăng nhập và quyền đã xác thực. Không được tin vào tên, mã nhân viên, vai trò hoặc nút chức năng do trình duyệt tự gửi lên.
- Khi tài khoản không còn hiệu lực hoặc không đủ quyền, thao tác phải bị từ chối và không được thay đổi dữ liệu.

### 14.2 Khi nhân viên bấm Lưu

- Chỉ thao tác **Lưu/Xác nhận** rõ ràng của nhân viên mới gửi yêu cầu thay đổi dữ liệu chung. Việc nhập liệu, tự lưu vào máy, mở màn hình hoặc nhận thông báo không phải là lưu dữ liệu chung.
- **Context là đơn vị lưu và đơn vị tăng phiên bản.** Một Context có thể chứa nhiều cấu hình Hamper; không được tự tách mỗi cấu hình thành một giao dịch hoặc một revision độc lập.
- Mỗi lần xác nhận phải gắn với đúng Context, revision nền mà nhân viên đang sửa, một mã yêu cầu duy nhất và nội dung yêu cầu đã được cố định trước khi gửi.
- Hệ thống kiểm tra quyền, dữ liệu và revision hiện tại tại nơi lưu dữ liệu. Với cập nhật, revision nền phải khớp revision authoritative ngay tại thời điểm ghi.
- Một lần lưu phải ghi toàn bộ Context, tất cả cấu hình Hamper và toàn bộ Product Line liên quan, cùng bằng chứng xác nhận ngoại lệ tồn kho nếu có, như **một giao dịch nguyên tử**. Hoặc toàn bộ thành công, hoặc không phần nào được ghi.
- Nếu lưu thành công, Context revision tăng đúng một lần, bất kể Context chứa bao nhiêu cấu hình Hamper.
- Chỉ sau khi đọc lại và xác minh đúng toàn bộ Context cùng revision vừa lưu, thiết bị mới được báo **Đã lưu** và cập nhật Picked Hamper List.
- Nếu mất kết nối hoặc không rõ yêu cầu đã thành công hay chưa, phải tra cứu chính mã yêu cầu với nội dung đã cố định trước khi thử lại. Không tạo request key mới cho cùng một ý định Save.

### 14.3 Hai nhân viên cùng chỉnh sửa một Context

Ví dụ A và B cùng mở một Context ở revision 5; Context có thể chứa một hoặc nhiều cấu hình Hamper:

1. A chỉnh sửa một hoặc nhiều cấu hình và bấm Lưu.
2. Hệ thống kiểm tra revision 5, ghi toàn bộ Context và các dữ liệu con trong một giao dịch, sau đó tạo revision 6.
3. Chỉ sau khi revision 6 được xác nhận, hệ thống mới phát thông báo thay đổi đến các thiết bị khác.
4. Nếu B vẫn đang chỉnh sửa từ revision 5, màn hình B phải giữ nguyên toàn bộ nội dung chưa lưu và hiện thông báo có bản mới.
5. Hệ thống lấy Context revision 6 và đối chiếu ba phần: bản B đã mở ban đầu, phần B đang sửa và bản mới do A lưu.
6. Nếu A và B sửa các trường/dòng độc lập, hệ thống có thể ghép phần không xung đột nhưng phải giữ chỉnh sửa của B ở trạng thái chưa lưu.
7. Nếu hai người sửa cùng trường, cùng Product Line hoặc các cấu trúc có quan hệ phụ thuộc, hệ thống đánh dấu đúng phạm vi xung đột và yêu cầu B quyết định; không tự chọn bản thắng.
8. Sau khi ghép hoặc giải quyết xung đột, hệ thống tính lại các thông tin phụ thuộc ở cả cấu hình và toàn Context: số lượng, thành tiền, nhu cầu hàng và trạng thái xác nhận thiếu hàng.
9. B phải chủ động bấm Lưu lần nữa trên revision mới. Nếu revision đã thay đổi thêm, quy trình đối chiếu được lặp lại.

**Ranh giới quan trọng:** Hamper configuration là thành phần bên trong Context; Context mới là đơn vị giao dịch và revision. Picked Hamper List chỉ nhận toàn bộ Context sau khi Save và authoritative read-back thành công.

**Bảo vệ khi thông báo đến chậm:** ngay cả khi thiết bị B chưa nhận được Realtime, nơi lưu dữ liệu vẫn phải kiểm tra phiên bản hiện tại trong cùng thao tác ghi. Nếu B gửi bản dựa trên phiên bản 5 sau khi A đã lưu phiên bản 6, hệ thống từ chối ghi, giữ nguyên nội dung B và yêu cầu lấy bản mới để đối chiếu. Không được dùng kiểu “người lưu sau ghi đè người lưu trước”.

**Không làm gián đoạn công việc:** nhận thông báo không được tự đóng màn hình, xóa nội dung đang nhập, tự lưu thay nhân viên hoặc âm thầm thay thế toàn bộ bản B đang làm.

### 14.4 Thông báo thay đổi và khôi phục khi bỏ lỡ

- Thông báo chỉ được phát sau khi một thay đổi đã được lưu thành công.
- Thông báo mang thông tin tối thiểu để thiết bị biết Hamper nào đã đổi, phiên bản mới là gì và loại thay đổi; không gửi toàn bộ nội dung Hamper trong thông báo.
- Thiết bị nhận thông báo phải tự lấy bản chính thức mới nhất theo quyền của tài khoản đó.
- Thông báo trùng hoặc đến sai thứ tự không được làm dữ liệu quay về phiên bản cũ.
- Nếu thông báo bị lỡ, thiết bị phải kiểm tra lại khi mở/đưa màn hình về trước, kết nối mạng trở lại và trước khi lưu.
- Không cần giữ một lịch sử sự kiện dài chỉ để phục vụ Realtime. Chỉ giữ thông tin phiên bản và dấu mốc tối thiểu cần thiết để phát hiện thay đổi và sửa trạng thái khi thiết bị bỏ lỡ thông báo.
- Nếu không thể lấy bản mới do mất mạng, thiết bị giữ nội dung đang làm và đánh dấu chưa thể đối chiếu; không tuyên bố dữ liệu đã đồng bộ.

### 14.5 Kết quả lưu và cách xử lý lỗi

Hệ thống phải phân biệt rõ các trường hợp:

- **Đã lưu và kiểm tra lại thành công:** cập nhật bản chung và Picked Hamper List; chỉ dọn Working State tương ứng sau khi xác minh.
- **Bản đang sửa đã cũ:** không ghi dữ liệu; giữ nội dung nhân viên, lấy bản mới và đối chiếu.
- **Dữ liệu không hợp lệ hoặc không đủ quyền:** từ chối; giữ nội dung để nhân viên sửa hoặc báo Owner.
- **Mất kết nối trước khi biết kết quả:** giữ nguyên mã yêu cầu và nội dung đã gửi; kiểm tra kết quả của yêu cầu đó trước khi thử lại.
- **Đã lưu trên máy chủ nhưng thiết bị chưa cập nhật được:** không gửi thêm lần lưu mới; giữ thông tin xác nhận, thử lấy lại bản chính thức và cập nhật cache sau.
- **Không thể lấy dữ liệu mới:** giữ bản cũ như dữ liệu tham khảo, đánh dấu chưa cập nhật; không coi nó là phiên bản mới nhất.

### 14.6 Gỡ Customer, Xóa Customer và Xóa Hamper

- **Gỡ Customer:** remove the Customer association from the selected Context/group. Preserve all Hamper configurations, Product Lines and quantities; the Hampers become no-Customer entries.
- **Xóa Customer:** delete the Customer and every Hamper Context/configuration/Product Line belonging to that Customer. This is a cascade and requires explicit confirmation showing its full scope.
- **Xóa Hamper:** delete only the selected Hamper and its Product Lines. Sibling Hampers and Customer data remain.
- Product Line removal is a micro-edit, staged locally until the employee explicitly Saves.
- Customer detach, Customer cascade delete and one-Hamper delete are separate immediate transactions after confirmation. Each must be atomic, idempotent, permission-checked and revision-safe.
- Business deletion removes the record from the authoritative active model and Picked List. No user-facing Archive/Restore or 3-day restore window applies.
- A short-lived non-PII deletion marker/change-feed entry may be retained only if needed to invalidate offline caches and prevent stale resurrection. It is synchronization metadata, not an archived record, must not retain deleted Customer/Hamper payload or PII, and needs an explicit retention/expiry policy.
- Physical storage reclamation may not occur immediately after a logical delete. Do not promise instant quota reduction; verify provider-specific behavior during the provider/capacity design.

### 14.7 Các kiểm tra bắt buộc

| Tình huống | Kết quả bắt buộc |
|---|---|
| Tài khoản hết hiệu lực | Từ chối; không thay đổi dữ liệu |
| Nhân viên xem danh sách chung | Được xem nếu tài khoản hợp lệ |
| Nhân viên tạo/chỉnh sửa | Được phép nếu dữ liệu hợp lệ |
| Nhân viên Gỡ Customer | Allowed for active employees; preserves Hamper data |
| Nhân viên Xóa Customer | Allowed for active employees after explicit cascade confirmation and server-side authorization |
| Nhân viên Xóa Hamper | Allowed for active employees after confirmation; deletes only selected Hamper and its Product Lines |
| Hai người sửa hai phần độc lập | Giữ cả hai phần; yêu cầu người lưu sau xác nhận lại |
| Hai người sửa cùng một phần | Báo xung đột; không tự ghi đè |
| B lưu sau khi A đã lưu nhưng chưa nhận thông báo | Kiểm tra phiên bản tại nơi lưu và từ chối bản cũ |
| Thông báo trùng/sai thứ tự | Không lùi phiên bản hoặc nhân đôi thay đổi |
| Mất thông báo | Kiểm tra lại và lấy phiên bản chính thức mới nhất |
| Lỗi mạng sau khi gửi Lưu | Tra cứu cùng mã yêu cầu; không tạo lần lưu trùng |
| Customer/Hamper bị xóa khi nhân viên khác đang sửa | Invalidate target; block stale Commit and prevent resurrection |
| Gỡ Customer | Preserve all Hamper/Product Line data and reproject as no-Customer |
| Xóa Customer | Cascade all dependent Hamper data atomically after confirmation |
| Xóa một Hamper | Remove only selected Hamper and its Product Lines |
| Offline device returns after deletion | Reconcile latest state and remove deleted data; stale cache cannot recreate it |

### 14.8 Ranh giới phê duyệt

Đã chốt ở cấp nghiệp vụ: một cửa hàng, danh sách chung, nhân viên được xem/tạo/sửa; Gỡ và Xóa là hai thao tác khác nhau; Xóa Customer cascade toàn bộ Hamper thuộc Customer đó; micro-edit được gom vào một lần Lưu; thao tác cấp tổng thể thực hiện ngay sau xác nhận; xung đột được giải quyết trên trạng thái mới nhất.

Phần kỹ thuật còn phải kiểm chứng trước khi triển khai:
- Đối chiếu phiên đăng nhập và vai trò Owner/employee trong DEV AUTH với kiểm tra quyền thực tế tại máy chủ.
- Xác minh nơi lưu dữ liệu có thể ghi toàn bộ Hamper và tăng phiên bản trong một thao tác nguyên tử.
- Chọn cách phát thông báo và cách kiểm tra lại khi bỏ lỡ, ưu tiên cơ chế sẵn có và ít dữ liệu phụ.
- Xác minh cách dọn dữ liệu hết hạn phù hợp giới hạn gói Supabase Free, không tạo tác vụ nền hoặc bảng phụ không cần thiết.
- Kiểm thử hai nhân viên, mạng chập chờn, thông báo trễ, thao tác lưu đồng thời, Customer detach/delete, Hamper delete, multi-employee conflict, offline reconnect and recovery after failure.

Runtime delivery follows the merged-main execution gate in HMP-SPEC-05: finish documentation alignment, obtain green CI on the exact PR head, merge the DEV documentation PR, re-audit merged main, then implement on verified main. Production remains excluded.

## 15. Historical scope correction — Customer excluded (superseded 2026-12-25)

- Hamper is used within one internal store. Branch/site partitioning, branch selectors, cross-branch inventory and branch-level tenancy are out of scope.
- Trusted employee authentication and operation-level authorization remain required for protected writes. They must not be expanded into an invented branch authorization model.
- This Customer-exclusion statement is superseded by the binding unified Customer-first correction in §16. Customer is an optional association in the current Context model; no-Customer composition remains valid.
- Customer data audit, field requirements, matching, visibility, retention and persistence must be reconciled in the current specification. Do not implement deletion/cascade until its exact business and security contract is approved.
- HMP-SPEC-04 should define single-store employee authorization, atomic expected-revision enforcement, idempotency, audit of Hamper mutations, authoritative read-back and event recovery only.
- Stock feasibility is a client/domain rule based on the latest valid Seasonal stock snapshot; it is not a server-side stock reservation contract. The authoritative Hamper commit must not claim that stock is locked or decremented.
- No physical database, RLS, RPC or event implementation is selected or authorized by this scope correction.


## 15. Stock shortage acknowledgement — owner correction 2026-12-25

This section supersedes any older sentence that treats insufficient/unknown stock as a hard Hamper confirmation block or leaves first-release stock policy informational-only without an acknowledgement contract.

- Known shortage: show required, available snapshot quantity and shortage; require explicit employee acknowledgement; allow Hamper confirmation after acknowledgement.
- Unknown/stale/unusable stock: show availability as unknown, never as sufficient; require explicit acknowledgement before confirmation.
- Invalid/ambiguous product identity, invalid quantity/composition and unrelated hard business/security validation failures remain blockers.
- The authoritative commit persists the stock evaluation and acknowledgement as evidence bound to the exact committed Hamper revision. Evidence includes stable product identity, per-Hamper quantity, Hamper count, aggregate required, snapshot identity/time, available quantity or unknown reason, shortage when calculable, acknowledging employee and timestamp.
- The Picked Hamper List projection distributes the committed exception evidence to every device. Realtime signals invalidation; clients fetch the authoritative revision. Durable cursor/revision repair covers missed events.
- Acknowledgement records demand and awareness only. It does not reserve/decrement inventory, issue a purchase order, request supplier replenishment or guarantee physical availability.
- A newer snapshot may change current availability but must not rewrite the historical snapshot evidence for the committed revision.
- Concurrent commits continue to use expected-revision compare-and-swap, idempotency and conflict reconciliation. Stock acknowledgement is not a concurrency override.
- UI must distinguish ordinary confirmation, confirmation with stock exception acknowledgement and blocked invalid data. The employee must understand the consequence before committing.

**Gate consequence:** S3 is an acknowledgement gate, not a stock-sufficiency gate. S4 persistence must atomically store Hamper revision and acknowledgement evidence. S5 cross-device projection/event tests must prove every device eventually shows the same committed shortage record. No stock reservation or replenishment integration is included unless separately specified and approved.


## Owner correction — unified Customer-first Hamper Context with optional Customer identity (2026-12-25)

This decision supersedes every conflicting 2026-12-25 statement that Customer is excluded, deferred, future-only, or not part of the current Hamper workflow. It also supersedes any interpretation that Display and Customer are two separate creation workflows.

**Binding business interpretation**

1. There is one Hamper workflow and one Context aggregate. Customer is the primary/generalized business model, but Customer identification is optional at Review; it is not a separate workflow selector or a prerequisite for composing a Hamper.
2. The employee always composes Hamper(s) in the same workspace. At Review, the system derives the presentation and association from the Customer information actually supplied/selected:
   - **No Customer identified:** Customer fields remain empty/null. The Context is a valid no-Customer/display-style Hamper record. The normal case is one Hamper configuration; do not create a fake Customer or require Customer data.
   - **Customer identified:** associate the Context with that Customer. The Customer Context can contain multiple Hamper configurations, because one Customer may pick multiple baskets. Present and manage the result in the Customer context.
3. The two cases are one data model, not two capabilities, caches, workflows, commit paths or Picked List systems. Use one Context → zero-or-one Customer association → one-or-more Hamper configurations → Product Lines. Customer association is nullable; the Context and Hamper identity remain valid without it.
4. The generalized model must support the more expressive Customer case (one Customer Context with multiple Hampers) without making the common no-Customer/display case cumbersome. A no-Customer Context normally contains one Hamper, but this is a UI/business default, not a schema cardinality restriction.
5. Review must not ask the employee to choose “Display” versus “Customer”. It determines the case from the resolved Customer state. If all Customer-identifying fields are empty and no existing Customer is selected, treat it as no Customer. If Customer details are partially entered or ambiguous, do not silently create/match a Customer or misclassify the data; show a clear completion/resolve path and preserve the composition.
6. Do not invent mandatory Customer fields. If prior Customer-associated records exist in the committed Picked List, audit those records and the previously selected phone-primary matching rule before defining normalization/duplicate resolution. Do not assume an external Customer master/feed: new Customer details originate from employee-entered consultation information at final Review. Define privacy, visibility, retention and persistence only for fields actually collected. An empty Customer is not a Customer record.
7. Both no-Customer and Customer-associated Contexts use the same explicit Context Save, revision, local Working State/Edit Working State, shared Picked Hamper List, concurrency, detach/delete and authoritative read-back contracts. Customer association and its authorized fields are included in the same atomic Context aggregate when present.
8. No Customer-specific second cache is required. Keep one Hamper feature cache boundary and the shared committed Picked List replica. Customer association and Customer presentation are projections/relationships within the unified model, not a separate writable cache or workflow.
9. Ready-made Kit remains separate and deferred. Single internal store remains the current deployment scope. Existing stock acknowledgement, price interpretation and employee/Owner permissions remain unchanged.

**Required specification reconciliation**

- Reopen Customer as an in-scope optional association and Review branch, not a deferred feature.
- Define privacy, visibility, retention and security only for Customer data voluntarily collected or persisted; do not assume an external Customer source or make Customer input a prerequisite for Hamper composition/Save.
- Define how the Picked List presents no-Customer single-Hamper Contexts versus Customer-associated multi-Hamper Contexts without splitting the underlying aggregate.
- Reconcile Customer matching/selection, Context creation/continuation and the existing phone-primary decision against actual DEV data before finalizing field requirements.
- Update ED, PCR-01, RD-04 and SPEC-05 consistently. Do not initialize runtime or change schemas until the complete corrected specification and plan are approved.

This is a binding correction to the business model, not implementation authorization.

## Gate — Customer intake and Cloudflare-first infrastructure (2026-12-25)

### Customer data gate

The owner has supplied the initial intake fields:
- Customer profile: name and phone (core fields); company name and MST (optional).
- Context/request: requested Hamper quantity and budget.
- No-Customer Context remains valid when no Customer is identified.

Before schema or UI implementation, resolve:
1. Whether budget is per Hamper or for the whole Context.
2. Whether requested quantity is a planning target distinct from actual configured Hamper quantities (recommended: yes).
3. Phone canonicalization, duplicate matching, shared phone and collision resolution.
4. Whether a Customer can be created only at first successful Context commit or needs a separate profile-save lifecycle.
5. Which employees may view/edit Customer PII, audit visibility, retention, correction and deletion.
6. MST format/validation and whether company name/MST are merely profile metadata or needed for a later quote workflow.
7. The quote workbook is a later local-export reference only; address, email, invoice data, VAT, payment terms and quote calculations are not current Customer requirements.

### Cloudflare-first infrastructure gate

Preferred target: Workers API + D1 authoritative relational store. Durable Objects may provide coordination/event delivery only if required. R2 is optional for retained files; KV is non-authoritative; Queues/Workflows/Cron are introduced only for proven asynchronous/scheduled jobs. Existing PWA hosting remains unchanged during specification.

Required proof before implementation:
- D1 atomic aggregate write and expected-revision compare-and-swap under concurrent employee saves.
- Idempotent commit/retry and uncertain-outcome recovery.
- Durable event/cursor recovery or equivalent invalidation mechanism without treating event payload as authoritative.
- Authentication and role enforcement against the actual DEV identity source; do not assume Cloudflare Access or Supabase Auth is already the chosen identity provider.
- Backup, restore, export, retention, monitoring, quota alarms and controlled paid-tier path.
- One authoritative write path per data domain; no dual-write between D1 and Supabase.
- Load model for approximately 60 employees, with bounded queries and offline-first client projections.

Supabase remains conditional: retain only an existing or required capability after auditing it. The free tier's smaller DB/egress/storage and inactivity pause behavior must be compared against the actual operational requirement; it is not automatically the primary database.

No infrastructure provisioning, schema migration, runtime code, Supabase mutation or Production change is authorized by this gate.

## Owner correction — multi-provider Free-tier architecture and Context routing (2026-12-25)

The target is a **shared Cloudflare + Supabase Free-tier portfolio** for all RetailOS modules, not a Cloudflare-only backend. Hamper may use either provider for suitable capabilities. Do not preselect D1 as Hamper's authority or treat Supabase as excluded/merely conditional.

Architecture gate requirements:
1. Build a RetailOS-wide capability and quota matrix across Cloudflare and Supabase, including current and planned modules—not a Hamper-only workload.
2. Allocate API execution, relational data, Auth, Realtime, object storage, cache and background work according to measured fit and Free-tier limits.
3. No planned paid upgrade. Track headroom, avoid quota concentration, and define safe degraded behavior/recovery; never assume quotas are unlimited.
4. Keep one authoritative write owner per data domain; no dual-write of the same business record across providers.
5. Historical comparison gate — superseded by R4A: Supabase Postgres is the single committed Hamper aggregate owner. R4C proves its transaction, concurrency/CAS, query and backup behavior.
6. Use cross-provider events as invalidation/coordination signals, with idempotency and recovery. Event payloads are not authoritative business state.
7. Preserve current PWA hosting unless a separate platform decision is approved.

Context routing gate:
- Preserve selected Customer in the active working Context.
- Review offers new request vs supplement an existing eligible request for that Customer, with existing targets visible for selection.
- Do not repeatedly ask which Customer when the selection is unchanged.
- Do not auto-append or merge solely on Customer match.
- Changing Customer or destination is explicit and must preserve the composition.

Budget is normally a per-Hamper reference value, not a permanent Customer field or hard price cap by default. No-Customer/display Context remains valid with no Customer identity.

No infrastructure provisioning, schema migration, runtime or provider mutation is authorized.


## Context lifecycle / runtime audit continuation — 2026-12-25

[HMP-SPEC-06](./HMP-SPEC-06-CONTEXT-LIFECYCLE-AND-RUNTIME-ALIGNMENT.md) is the current continuation after SPEC-05. It records the inspected DEV runtime, existing IndexedDB compatibility constraints, absence of active Hamper remote persistence in the inspected baseline, Context eligibility proposal, revision-safe supplement contract and required owner decisions. Its lifecycle/supplement semantics are proposals until confirmed. Do not treat historical SQL migrations as active schema; the DEV clean-slate reset removed the legacy Hamper objects.


## Architecture gate — supplement is append-only at configuration level

**Decision status: CONFIRMED by the owner.** When an employee explicitly chooses to supplement an eligible existing Context, the incoming composition is appended as one or more new Hamper configurations within that Context.

Binding invariants:
1. Every existing committed Hamper configuration and its Product Lines remain unchanged by the supplement operation.
2. The incoming composition becomes a distinct new configuration (or distinct configurations where the working composition explicitly contains more than one), with its own stable identity, physical Hamper count and Product Lines.
3. Do not merge incoming Product Lines into an existing configuration, overwrite an existing configuration, or reinterpret a supplement as an edit.
4. The operation is an explicit Save against the whole Context aggregate, with authoritative eligibility and Customer checks, expected-revision/CAS, atomic persistence, idempotency and verified read-back.
5. A stale revision, changed lifecycle state, failed eligibility read or unknown Save outcome preserves the exact local composition and requires reconciliation; never redirect or retry as a second logical append.
6. Editing an existing committed configuration remains a separate Option B local Edit Working State + explicit Save flow. Any three-way merge used to reconcile concurrent edits is not supplement semantics and must not be reused to merge a new composition into an existing configuration.

This decision resolves the supplement semantics gate in HMP-SPEC-06. It does not approve implementation, schema, provider, authorization, delete permission, provider or deployment choices. Those remain governed by the full specification and owner approval gate.


## Owner-confirmed deletion, commit batching and final-state sync — 2026-12-25

This contract supersedes earlier Archive/Restore lifecycle proposals for the current Picked Hamper workflow.

- A record present in Picked Hamper List remains an existing business record and is available for permitted employee operations. Do not use Archive to hide a still-existing Picked record.
- Gỡ Customer removes the selected Customer association and preserves all Hamper configurations/Product Lines as no-Customer entries.
- Xóa Customer deletes the Customer and all Hamper data belonging to that Customer. Require explicit confirmation of the complete cascade.
- Xóa Hamper deletes only the selected Hamper and its Product Lines. Product Line deletion is a local micro-edit staged until Save.
- Micro-edits are batched into one explicit aggregate Save. Confirmed top-level detach/delete operations execute immediately as separate atomic transactions.
- One successful transaction emits one final-state invalidation after commit. No event per UI edit.
- Receivers coalesce missed events, fetch the latest authoritative state, and update the proven affected scope. No continuous polling. Open/foreground/reconnect triggers one catch-up before online Picked List display.
- Concurrent edits are reconciled against the latest authoritative state. Keep non-conflicting changes, recalculate dependent values and require employee resolution for conflicts. Deleted targets block stale Commit and cannot be recreated from cache.
- Any temporary non-PII tombstone needed for offline synchronization is technical deletion metadata, not an archived business record, and requires explicit retention.

See [HMP-SPEC-06](./HMP-SPEC-06-CONTEXT-LIFECYCLE-AND-RUNTIME-ALIGNMENT.md) §§5–7 and [PCR-01](./PCR01_DATA_ARCHITECTURE.md) for detailed invariants and acceptance tests.


## 17. R4 provider decision — local compute, shared committed truth (2026-12-30)

The current binding technical direction is documented in [HMP-R4-FREE-FIRST-ARCHITECTURE.md](./HMP-R4-FREE-FIRST-ARCHITECTURE.md). It supersedes earlier D1-preferred and equal-candidate provider hypotheses.

- Supabase Postgres owns committed Customer/Context aggregates and transactionally enforced revisions. PWA calls narrow RPCs using the authenticated employee JWT; RLS and RPC checks enforce active-session/employee authorization.
- Cloudflare remains in its existing role: Auth Worker profile/session gate and Data Worker/R2 snapshot distribution. Do not create a new Hamper Worker or duplicate aggregate store.
- All calculations and unsaved edits stay local. Realtime is a post-commit invalidation signal; clients reread the authoritative aggregate. Missed events recover through snapshot catch-up on open/foreground/reconnect.
- D1 is not selected for Hamper because its Free daily row limits are hard enforced; it remains available for another workload only if a separate whole-RetailOS capacity and transaction proof justifies it.
- R4 architecture allocation is closed for implementation planning. R4B Customer/PII, R4C transaction proof, R4D realtime recovery and R4E backup/free-tier proof remain exit gates. No database schema or remote Save is deployed by this decision.

## R4B binding amendment — Customer retention and unified no-Customer Context (2026-12-30)

- A no-Customer Hamper pick is a normal Context with a nullable Customer association. It is not an anonymous Customer, anonymized record or separate Display workflow. Both Customer-associated and no-Customer picks share one aggregate, lifecycle and authoritative Picked List source.
- Customer PII is retained until an employee explicitly invokes the authorized Customer delete operation. No automatic TTL, expiry or anonymization. Customer delete requires explicit cascade-scope confirmation, active-employee authorization, atomic deletion and non-PII audit.
- Picked List renders no-Customer Hampers directly; Customer-associated Contexts are grouped by Customer/pick context with approved fields, Pick date and Hamper count, expandable to Hampers and Product Lines.
- Customer name/phone are optional identity attributes only when an employee voluntarily identifies a Customer; company/MST are optional metadata. Requested quantity and optional per-Hamper reference budget belong to Context; budget is not a hard price cap. Optional Customer PII visibility/handling, audit retention where Customer records exist, numeric maxima and currency precision remain specification gates. Customer input is never mandatory.
- Backup retention is separate from live Customer retention. R4E must define finite encrypted backup retention and ensure restore replays/verifies post-backup deletions before the restored dataset is made available.
- No schema, RPC, RLS, Realtime, Worker or Production change is authorized by this amendment.
