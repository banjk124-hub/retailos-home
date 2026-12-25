# HMP-RD-04 — Integrated Architecture Gate & Decision Record

> **Binding owner scope — 2026-12-25 (HMP-SPEC-05):** This record's earlier three-peer-capability model, Customer implementation gates and trusted site/branch-scope gate are historical and are superseded for the current release. Current scope is one internal store, one custom Hamper workflow and one shared Hamper data model. Customer is a possible future extension only; no Customer schema, PII, matching, cache, UI, deletion or Customer-specific authorization dependency belongs in this release. No branch/site partitioning or cross-branch inventory is required. Employee authentication and server-enforced operation authorization remain required. Ready-made remains a separate deferred capability. HMP-SPEC-05 is the current integrated delivery plan and controls current scope where older sections conflict.


**Status:** Architecture decisions closed where supported by owner direction and verified contracts; explicitly blocked business/security decisions remain isolated with measurable exit criteria.  
**Source audit baseline:** DEV main `d5851db6043f1f8f7528fda0532413ecf3bbf945`; source paths below were verified against this baseline. PR head and CI are volatile and must be queried live before review/merge.  
**Scope:** Business boundary, source truth, feature cache lifecycle, transient Working State, product identity, price/stock, commit/reconciliation, employee/customer access, UI/runtime architecture, implementation readiness.  
**Out of scope:** Runtime implementation, IndexedDB schema migration, Supabase schema/RPC/RLS, Realtime channel creation, Worker/deployment, Production changes.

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
| Customer capability | **OUT OF CURRENT RELEASE** | Future extension only; no Customer dependency in SPEC-05 |
| Branch/site partitioning | **NOT REQUIRED — single internal store** | No branch selector, branch partition or cross-branch inventory; employee identity and operation authorization still required |
| Concurrent Working State and retention | **PARTIALLY CLOSED — Display lifecycle specified** | Display supports one active session with multiple explicitly retained local sessions; keep/discard/stay and explicit resume are defined. IndexedDB migration/schema and retention horizon remain implementation gates; Customer PII-specific recovery remains security-gated |
| Committed edit | **OWNER-CONFIRMED — Option B, local Edit Working State** | New revision only on explicit Save; details in PCR-01 §12; implementation remains security/plan-gated |
| Archive/restore | **SEPARATE LIFECYCLE** | Not implied by edit permission; follow current owner decision and dedicated retention/purge gate |
| Ready-made-to-custom copy | **CLOSED: disabled** | No cross-capability copy action |
| ED / implementation technology policy | **CLOSED as a decision framework** | Per-View composition and technology selected by evidence, not one mandated UI stack |

**Release implication:** VS-00 can proceed after its own detailed ED specification and shell integration checks. Product browsing in VS-01 may proceed against the verified Seasonal projection. The custom Hamper commit path remains gated by the SPEC-04 atomic persistence, trusted employee authorization and price/stock contracts; Customer PII is not a current-release dependency. VS-03 remains blocked on upstream feed. This is an honest partial gate, not permission to bypass unresolved contracts.

## 1. Canonical business model decisions

### 1.1 Capability boundaries

1. **Ready-made Kit** is a read/presentation capability for upstream-supplied kits. It owns its cache and feed adapter; Seasonal product references are optional enrichment, not its primary source. It is not a custom composition and is not part of the picked list.
2. **Display Hamper** is an independently composed display set from individual Seasonal products. It has its own feature cache and local Working State.
3. **Customer Hamper** is a customer planning context containing one or more Hamper/Gift Set compositions. It has its own feature cache and local Working State.
4. **Picked Hamper List** is a read model containing only authoritative committed Display and Customer records. It is not a fourth creation workflow and never reads uncommitted Working State.

All three Spotlights have equal navigation priority. Their internal workflows, visual treatments and information architecture may differ where their jobs differ.

### 1.2 Lifecycle vocabulary

- **Working State:** uncommitted local employee intent. It is not a business entity, has no user-facing Draft ID and is not cloud-shared.
- **Commit Request:** an explicit employee-initiated attempt to create an authoritative committed record.
- **Committed Hamper:** a server-authoritative record created only after successful validation and atomic commit.
- **Reconciled Projection:** a local verified read model of committed records, including the picked-list projection.

An IndexedDB write is not a commit. A button animation is not a commit. A Realtime event is not the record itself.

### 1.3 Customer and Gift Set baseline

Historical PR #369 records Customer planning fields as name, phone, planned set count and budget per set. Treat these as **provisional inherited requirements**, not approved current schema: the owner must reconfirm field necessity, visibility, retention and whether phone is mandatory before Customer UI/schema is finalized. Do not add address, email, delivery date, deposit, payment or other fields by inference.

Gift Set/Product Line semantics remain the working composition baseline:
- one Gift Set represents one distinct composition;
- identical physical sets share one Gift Set with a set quantity;
- Product Line quantity-per-set is distinct from Gift Set set quantity;
- Customer planned set count is distinct from actual composed set count;
- planned/actual variance is an operational signal, not automatically a validation error.

Names, reorder, duplicate, adjustments and discount controls are not assumed. Discover them from actual staff tasks before adding them.

## 2. Source and identity contract (verified AS-IS)

### 2.1 Product source

For loose-product selection in Display and Customer, the approved product source is the existing Seasonal normalized projection derived from Shared Local Cache dataset `ton-gia`. Ready-made supplied-kit records have a separate upstream source/feed; Seasonal is only a reference/enrichment source where a supplied kit explicitly maps to Seasonal products. Verified implementation paths:
- `src/features/seasonal/data/seasonalCatalogCache.ts`
- `src/features/seasonal/data/seasonalCatalogSync.ts`
- `src/features/data/sharedDatasetConsumer.ts`

The projection preserves the 11 original source columns and provides `rowId`, `sourceRowNumber`, `sourceColumns`, `goldcode`, `barcode`, `stockRaw`, parsed `stock`, `imageUrl`, `displayPriceRaw`, `identityMode`, `identityAmbiguous` and `fingerprint`. Seasonal owns parsing, source identity, atomic row reconciliation, metadata and LKG.

Hamper must:
- Display and Customer consume the committed Seasonal derived cache, not raw Shared Cache rows;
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

- Display and Customer store the processed Seasonal input identity they consumed (release, snapshot date, source commit identity, schema version and Seasonal processor version). Ready-made stores its upstream feed identity/version and, when it resolves Seasonal references, the relevant Seasonal projection identity.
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
| Ready-made Kit Cache | Ready-made capability | Validated upstream kit feed + version/provenance | Local read projection of upstream source |
| Display Hamper Cache | Display capability | Feature-derived committed/local projections needed by Display | Feature-owned local cache |
| Customer Hamper Cache | Customer capability | Feature-derived committed/local projections needed by Customer | Feature-owned local cache |
| Picked Hamper List Cache | Picked-list read model | Verified committed Display/Customer summaries + revision/cursor | Local read replica only |
| Transient Working State | Owning capability | Uncommitted composition and recovery metadata | Local employee intent only |

Three capability caches remain separate; the picked-list replica is a fourth cache. No shared writable cache between Display and Customer. Do not turn the four caches into a universal cache framework.

### 3.2 Working State lifecycle

The lifecycle is capability-owned and local-only:
1. No Working State is created merely by opening a Spotlight or browsing the catalog.
2. Create the transient context on the first meaningful mutating action (e.g. adding a product or entering customer planning data).
3. Persist changes locally after a successful state transition; do not wait for cloud sync.
4. First-release interaction default is one active context per capability and authenticated employee/device. **Display:** only one session is active in the workspace at a time, but multiple non-empty local Working Sessions may be explicitly retained and coexist for that employee/device scope; this is a recoverable-work list, not multiple simultaneously active compositions or a Draft Library. **Customer:** the active customer context is the parent and can contain multiple Gift Sets/Hampers; employees do not select a target basket for every product line. Validate Customer concurrency separately during VS-02 ED.
5. **Display re-entry:** open an empty workspace and do not auto-resume any retained session. The employee opens the Session Switcher and explicitly selects the exact saved session. Before leaving/switching from active non-empty work, ask keep, discard or stay. **Customer:** keep its separately gated recovery behavior until VS-02 defines and obtains approval for its PII/recovery contract. Do not expose Draft CRUD, rename/archive or business-entity management actions.
6. Switching capability does not delete another capability's Working State.
7. A failed or uncertain commit freezes the exact intent/request identity and requires reconciliation before another commit attempt.
8. After authoritative commit and verified local committed read-back, remove the corresponding transient state. If local cleanup fails, mark it for idempotent cleanup; never delete the committed record.
9. Explicit discard requires a deliberate confirmation when meaningful work exists. A simple Back/close gesture must not silently discard it.

**Concurrency boundary:** first release supports one active Display Working Session at a time and one active Customer planning context per employee/device. Display may retain multiple non-empty local Working Sessions for explicit later selection; this does not permit parallel active compositions, cloud-shared work or a Draft Library. A Customer context may contain multiple Gift Sets; this is how one customer can have multiple Hampers without repeatedly selecting a basket for each product.

### 3.3 Recovery, retention and account switch

- Working State is device-local and scoped by authenticated Supabase user ID, capability and the local browser/device storage boundary. Do not scope by display name, employee code alone, department or a client-supplied role.
- Display normal entry opens an empty workspace; retained sessions are shown only in the explicit Session Switcher and loaded only after employee selection. Never auto-resume. Any separately designed interrupted-work recovery must also require an explicit employee choice.
- Customer re-entry/recovery remains subject to its separately approved PII and retention contract.
- A different account must never see or resume another account's Working State or customer data.
- On account switch/logout, lock the prior account's transient state from the new session; do not automatically copy it to the new identity. Cleanup follows the approved retention policy.
- Do not place customer PII in diagnostics, analytics, logs, Realtime payloads or broad list summaries.
- Exact retention/expiry, whether customer fields may be persisted for recovery, and the required at-rest protection are **not closed** by current AUTH contracts. They require a privacy/security decision before Customer persistence is implemented. Until then, do not persist unapproved customer PII or silently choose an arbitrary TTL.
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

Committed records are not edited in place by local cache mutation. Owner-confirmed Option B permits opening an existing Picked Hamper into a separate local Edit Working State and creating a new authoritative revision only after explicit Save. Archive/restore/delete are separate lifecycle operations and are not implied by this edit decision. See §13 for the binding supersession and PCR-01 §12 for reconciliation.

## 7. Supabase, Realtime and cross-device authority

- Supabase is the authoritative store for committed Display/Customer records only; it is not the Seasonal catalog store and not a Working State sync service.
- Do not create feature tables, RPCs, RLS or Realtime channels until trusted site scope, employee permissions, PII policy and exact payload contracts are approved.
- AUTH currently establishes identity/session validity and account lifecycle; it does not provide a complete module permission matrix or a verified Hamper site/branch claim. `EmployeeSession`, department, position and local role are not server authorization.
- Site/branch scope must come from a trusted server-side assignment/claim or deployment boundary validated by the data service. Never trust a site ID supplied only by the browser.
- Realtime carries only record identity, capability kind, revision and minimal invalidation metadata; no customer name/phone or full composition payload.
- Receiving devices fetch/read the authoritative record under server-enforced scope. They do not trust the event body as content.
- Reconcile by stable record ID + monotonic revision/cursor; reject stale/duplicate replay. Recover missed events on startup/foreground and cursor gaps by authoritative read/snapshot.
- The picked-list cache is updated only after validated read-back; it remains read-only and contains committed Display/Customer records only.
- No generic polling loop, cloud copy of Working State or permanent connection solely to synchronize transient edits.

## 8. UI and Experience Architecture decisions for implementation

### 8.1 Page/View boundaries

- Retain the existing Seasonal Tết Journey destination and the single Hamper Kit Page.
- Keep the three Spotlights as peer entry points on the landing Page.
- Keep the picked list below them as a committed-output section.
- Each capability opens a feature-owned task View. A View may be a route-level page, nested full-screen workspace, side panel, bottom sheet or another composition only after its task, information density, navigation and device behavior are evaluated.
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
| Display / VS-01 | Seasonal browse/search/filter, Product Detail, typed price projection, local totals when every line is safely priced, Giỏ Hamper and explicit local Working Session recovery | Authoritative commit until trusted scope/security/server contract is approved; unresolved-price totals; ambiguous-row commit; any stock reservation |
| Customer / VS-02 | Non-PII journey exploration using synthetic fixtures only; customer-field discovery | Persisted customer PII, customer schema/RLS, real commit until field/PII/site scope approved |
| Picked list | Layout and empty/loading/LKG states; read-model contract | Supabase source, real cross-device records until security and server contract approved |
| Management / VS-04 | Discovery only | Edit/archive/restore/delete/revision UI and APIs |

## 10. Required owner decisions (only decisions that cannot be safely inferred)

The engineering team must not ask the owner to choose framework, component library, SQL object names, cache engine or animation API. Those are engineering choices supported by evidence.

The following are genuine business/privacy decisions:
1. **Customer planning fields:** confirm name, phone, planned set count and budget per set; mark each required/optional and confirm who can see them.
2. **Customer local recovery:** may name/phone be persisted locally for interrupted work, and for how long? If not, what is the acceptable recovery behavior?
3. **Price precision/rounding and commit freeze:** the applied-price interpretation and line-total formula are owner-confirmed in Owner Decisions §2.2 and VS-01A §6. Engineering must document numeric representation/rounding and how the selected price is frozen/reconciled at the eventual authoritative commit boundary; do not reopen the approved price meaning or ask the UI to infer it.
4. **Stock policy:** confirm the first-release informational-only rule; any hard block needs a specific threshold and consequence.
5. **Committed correction/edit policy:** superseded by owner-confirmed Option B in §13. Archive/restore/delete retention and authorization remain separate lifecycle gates.
6. **Site scope:** confirm the operational site(s) in scope. Technical implementation must still enforce this through a trusted server-side mapping, not a browser field.
7. **Gift Set controls:** confirm whether users need rename, reorder, duplicate, delete and any discount/adjustment controls.
8. **Ready-made cross-use:** confirm any future action to copy a supplied kit into a Customer or Display workflow. Default is disabled.

Record each answer in BUSINESS_MODEL.md and this gate before schema/UI behavior is changed. No silent inference.

## 11. Exit criteria and validation plan

### Architecture Gate exit
- Three capabilities and picked-list boundary match owner direction.
- Seasonal source and row identity are source-traced; no duplicate parser or invented price.
- Four cache boundaries and transient Working State lifecycle are explicit.
- Product ambiguity, stock and source-refresh behavior are explicit.
- Commit idempotency, atomicity, authoritative read-back and uncertain-outcome handling are explicit.
- AUTH limitations and missing trusted site/module authorization are explicit; no client identity is treated as permission.
- Customer PII and retention are blocked pending explicit decisions.
- Ready-made feed and committed management are isolated deferred scopes.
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
| HMP-ADR-001 | Three peer capabilities and committed picked-list output | Closed |
| HMP-ADR-002 | Working State is transient local intent, not Draft business entity | Closed |
| HMP-ADR-003 | Seasonal normalized projection is the only product source | Closed |
| HMP-ADR-004 | Four independent cache boundaries | Closed |
| HMP-ADR-005 | Exact row identity; ambiguous identity blocks commit | Closed |
| HMP-ADR-006 | Stock is informational; no reservation/decrement | Closed |
| HMP-ADR-007 | Owner-approved Display applied-price interpretation; typed projection and safe local totals | Business meaning closed for Display; typed projection/fixtures/rounding remain implementation evidence; authoritative commit remains security-gated |
| HMP-ADR-008 | Ready-made feed deferred to VS-03 | Closed as sequencing decision |
| HMP-ADR-009 | Customer PII persistence blocked pending owner/privacy approval | Open |
| HMP-ADR-010 | Trusted site/module authorization required server-side | Open dependency |
| HMP-ADR-011 | Committed Hamper edit via local Working State and explicit new revision; archive/restore/delete remain separate | Edit owner-confirmed; management lifecycle separately gated |
| HMP-ADR-012 | Ready-made cross-use disabled | Closed |
| HMP-ADR-013 | Per-View technology chosen by ED/runtime evidence; no single-stack mandate | Closed |
| HMP-ADR-014 | Display: one active Working Session with multiple explicitly retained local sessions; Customer: one active planning context whose parent contains multiple Gift Sets | Display lifecycle specified in VS-01B-02; Customer concurrency remains subject to VS-02 ED |
| HMP-ADR-015 | Exact transient retention/expiry | Open pending privacy/owner decision |

**Final gate statement (read with the 2026-12-18 owner-decision supersession below):** the Display applied-price business interpretation is owner-confirmed. Display may implement a typed price projection and local totals only when every selected line has a safe applied unit price; unresolved lines prevent a complete numeric total. Parser evidence, price precision/rounding and drift behavior remain implementation gates. This does not authorize authoritative price-dependent commit, Customer PII persistence or Supabase Hamper writes while trusted scope, permissions and server contracts remain open.

## 10. Owner decision supersession — 2026-12-18

Use [Owner Decisions & Next Plan](./OWNER_DECISIONS_AND_NEXT_PLAN.md) as the latest binding owner decision record. Older statements that committed records are immutable, edit/archive/restore are deferred, archive retention is unknown, price depends on ETL audit/other datasets, or VS-01 is non-monetary-only are superseded. Edit/revision is allowed; archive restore is 3 days followed by trusted purge. Seasonal ton-gia is the source; Hamper owns the Display price interpretation and typed projection. Display Working State has one active session at a time with multiple explicitly retained local sessions and a keep/discard/stay gate; Customer recovery remains separately gated. Display may calculate a complete local total only when every line has a safe applied unit price; authoritative price-dependent commit remains subject to remaining precision/rounding, trusted authorization and server-commit gates. Current delivery focuses on Display then Customer; Ready-made is deferred. Each VS requires independent ED/PCR-01 discovery and prototype acceptance before runtime UI. Realtime events are invalidation hints; receivers reconcile record existence, revision and lifecycle against authoritative storage.


## 11. Display runtime implementation authorization — owner supersession — 2026-12-18

The final gate statement in §10 that every VS must wait for prototype acceptance before any runtime UI is too broad for the current Display slice and is superseded by the owner's explicit implementation direction recorded in [Owner Decisions §16 and §19](./OWNER_DECISIONS_AND_NEXT_PLAN.md). The existing Display Spotlight → Display workspace runtime implementation is authorized and is tracked in PR #390.

This does not waive any RD-04 security or authoritative commit gates. The following remain blocked: Supabase schema/RPC/RLS/Realtime writes without trusted site/employee authorization; authoritative commit until the server-side contract, idempotency and recovery behavior are closed; stock reservation/decrement; Customer PII persistence; Production deployment without separate approval.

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
- Chỉ **Owner** được Archive hoặc Restore Hamper.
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

### 14.6 Archive, Restore và dọn dữ liệu hết hạn

- Archive là thao tác đổi trạng thái, không phải xóa ngay. Chỉ Owner được thực hiện.
- Archive làm tăng phiên bản/trạng thái của Hamper. Các thiết bị khác nhận thông báo và lấy lại trạng thái chính thức.
- Nhân viên đang sửa một Hamper vừa bị Archive phải được báo. Lần Lưu tiếp theo dựa trên trạng thái cũ phải bị từ chối; không được tự khôi phục hoặc làm Hamper xuất hiện lại.
- Owner có thể Restore trong vòng **3 ngày** kể từ khi Archive. Restore tạo một thay đổi trạng thái mới và được thông báo đến các thiết bị.
- Sau thời hạn 3 ngày, Hamper hết hạn khôi phục và đủ điều kiện dọn vĩnh viễn. Không cần tạo một dịch vụ chạy nền liên tục chỉ để đếm thời gian.
- Để giữ Supabase gọn nhẹ, ưu tiên dọn theo đợt nhỏ khi có thao tác phù hợp (ví dụ Owner mở danh sách quản lý hoặc thực hiện Archive/Restore), thay vì tạo bảng lịch sử sự kiện lớn, tác vụ nền riêng hoặc quét dữ liệu liên tục. Phải có giới hạn số bản ghi mỗi đợt để tránh làm chậm thao tác chính.
- Dọn phải xử lý đầy đủ dữ liệu con và dấu tham chiếu liên quan trong một quy trình an toàn; không để dữ liệu con mồ côi hoặc cho phép bản lưu cũ khôi phục dữ liệu đã hết hạn. Lượt dọn phải có giới hạn rõ ràng, không quét toàn bộ bảng mỗi lần tải danh sách.
- Giữ lại thông tin truy vết tối thiểu nếu cần cho vận hành; không lưu toàn bộ bản sao nội dung cũ nếu không có yêu cầu nghiệp vụ.
- Xóa bản ghi không đồng nghĩa dung lượng vật lý được thu hồi tức thì. Không cam kết chi phí hoặc dung lượng giảm ngay sau mỗi lần xóa; cần kiểm tra giới hạn và mức sử dụng thực tế của gói Supabase trước khi chốt triển khai.

**Điểm cần Owner xác nhận trước khi thiết kế Archive/Restore:** Context có thể chứa nhiều cấu hình Hamper nhưng revision được quản lý ở cấp Context. Vì vậy cần xác định Archive áp dụng cho toàn bộ Context hay chỉ một cấu hình Hamper. Đề xuất kỹ thuật mặc định là Archive/Restore toàn Context để không tạo trạng thái con bị tách khỏi revision aggregate; chưa được coi là quyết định nghiệp vụ cho đến khi Owner xác nhận.

### 14.7 Các kiểm tra bắt buộc

| Tình huống | Kết quả bắt buộc |
|---|---|
| Tài khoản hết hiệu lực | Từ chối; không thay đổi dữ liệu |
| Nhân viên xem danh sách chung | Được xem nếu tài khoản hợp lệ |
| Nhân viên tạo/chỉnh sửa | Được phép nếu dữ liệu hợp lệ |
| Nhân viên Archive/Restore | Từ chối |
| Owner Archive/Restore | Cho phép và ghi nhận trạng thái mới |
| Hai người sửa hai phần độc lập | Giữ cả hai phần; yêu cầu người lưu sau xác nhận lại |
| Hai người sửa cùng một phần | Báo xung đột; không tự ghi đè |
| B lưu sau khi A đã lưu nhưng chưa nhận thông báo | Kiểm tra phiên bản tại nơi lưu và từ chối bản cũ |
| Thông báo trùng/sai thứ tự | Không lùi phiên bản hoặc nhân đôi thay đổi |
| Mất thông báo | Kiểm tra lại và lấy phiên bản chính thức mới nhất |
| Lỗi mạng sau khi gửi Lưu | Tra cứu cùng mã yêu cầu; không tạo lần lưu trùng |
| Archive trong lúc nhân viên khác sửa | Báo trạng thái; từ chối lưu dựa trên trạng thái cũ |
| Restore trong 3 ngày | Owner được khôi phục; tăng phiên bản |
| Restore sau 3 ngày | Từ chối; bản ghi thuộc diện dọn |
| Dọn dữ liệu | Không còn dữ liệu con mồ côi hoặc khả năng hồi sinh từ bản cũ |

### 14.8 Ranh giới phê duyệt

Đã chốt ở cấp nghiệp vụ: một cửa hàng, danh sách chung, nhân viên được xem/tạo/sửa, Owner quản lý Archive/Restore, lưu tường minh, đối chiếu khi nhiều người cùng sửa và thời gian khôi phục 3 ngày.

Phần kỹ thuật còn phải kiểm chứng trước khi triển khai:
- Đối chiếu phiên đăng nhập và vai trò Owner/employee trong DEV AUTH với kiểm tra quyền thực tế tại máy chủ.
- Xác minh nơi lưu dữ liệu có thể ghi toàn bộ Hamper và tăng phiên bản trong một thao tác nguyên tử.
- Chọn cách phát thông báo và cách kiểm tra lại khi bỏ lỡ, ưu tiên cơ chế sẵn có và ít dữ liệu phụ.
- Xác minh cách dọn dữ liệu hết hạn phù hợp giới hạn gói Supabase Free, không tạo tác vụ nền hoặc bảng phụ không cần thiết.
- Kiểm thử hai nhân viên, mạng chập chờn, thông báo trễ, thao tác lưu đồng thời, Archive/Restore và khôi phục sau lỗi.

Không có thay đổi runtime, IndexedDB, Supabase schema/RPC/RLS/Realtime, Worker hoặc Production nào được cấp phép bởi phần đặc tả này. Chỉ triển khai sau khi toàn bộ SPEC và kế hoạch được Owner duyệt rõ ràng.

## 15. Current release scope correction — one internal store, no Customer dependency (2026-12-25)

- Hamper is used within one internal store. Branch/site partitioning, branch selectors, cross-branch inventory and branch-level tenancy are out of scope.
- Trusted employee authentication and operation-level authorization remain required for protected writes. They must not be expanded into an invented branch authorization model.
- Customer is not currently implemented and is only a future extension candidate. Customer PII, profile matching, deletion, Customer Context, Customer-specific cache and UI are not prerequisites or blockers for current Hamper SPEC/runtime.
- Remove Customer deletion/cascade and Customer retention from current HMP-SPEC-04. If Customer is later approved, it requires a separate privacy/data/security gate.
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
