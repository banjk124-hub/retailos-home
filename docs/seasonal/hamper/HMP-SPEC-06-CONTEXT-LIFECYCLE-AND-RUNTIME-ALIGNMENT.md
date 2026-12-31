# HMP-SPEC-06 — Context Lifecycle, Request Routing & Runtime Alignment

**Status:** Owner-confirmed business rules and target runtime contract. PR #443 now contains the Customer lifecycle, final Review/Save boundary, local Edit reconciliation, private Realtime invalidation and authoritative Picked List catch-up implementation. Its exact-head CI, live DEV schema/runtime verification and physical-device acceptance must be checked independently; source code alone is not operational acceptance.  
**Baseline:** Active implementation branch is `fix/hamper-vertical-reconstruction-20261231` in PR #443. Query the PR head and exact-head CI live; earlier PR #438/#440 baselines are historical.  
**Scope:** One internal store, frontend-first Hamper workflow, optional Customer association, Context lifecycle, differentiated Commit boundaries and final-state synchronization.  
**Delivery boundary:** Frontend owns working state, composition, calculation, validation, conflict presentation and local cache. Supabase owns authorization, transaction Commit, revision/idempotency and authoritative state; private Realtime carries only invalidation hints. No event replay, continuous polling, R2/AGE backup or backup gate is required for this workflow. DEV only; Production remains out of scope.

## 1. Purpose and authority

This specification advances the next required step after the unified Customer-first Hamper model: define how a working composition is associated with a Customer, how Review chooses a request destination, and how a committed Context may receive additional Hamper configurations.

Apply this document together with:
- `OWNER_DECISIONS_AND_NEXT_PLAN.md` for binding owner decisions;
- `HAMPER_COMPOSITION_REVIEW_CONTRACT.md` for the current local composition and Review baseline;
- `PCR01_DATA_ARCHITECTURE.md` for cache, source and persistence boundaries;
- `HMP-SPEC-05-INTEGRATED-IMPLEMENTATION-PLAN.md` for the integrated delivery plan;
- `HMP-RD-04-ARCHITECTURE-GATE.md` for architecture and security gates.

Where older documents describe Display and Customer as separate workflows, caches or commit paths, the unified model and latest Owner Decisions supersede them. Legacy source names such as `DisplayHamper*`, `displayHamperData` and existing IndexedDB stores remain implementation identifiers; do not rename or migrate them merely for vocabulary consistency.

## 2. Core domain model

The target aggregate is:

```
Context
  ├── Customer association: zero or one
  ├── request-level planning information
  └── Hamper configurations: one or more
        └── Product Lines
```

- A Context without a Customer is valid and has a null Customer association. It is not a fake/empty Customer record, an anonymized Customer, or a separate no-Customer business entity.
- A Customer may own multiple independent Contexts/requests.
- One Customer-associated Context may contain multiple Hamper configurations.
- A Hamper configuration represents a configured hamper type/set and its product lines; physical hamper count is distinct from the number of configurations.
- Requested hamper quantity is request planning information. Actual configured quantity is derived from the configured hamper counts. They must not be conflated.
- The Hamper feature has one local feature cache boundary and one shared committed Picked Hamper List projection. No Display/Customer cache split or second commit pipeline is introduced.
- Ready-made Kit remains separate and deferred.

## 3. Context and Working State are different lifecycles

### 3.1 Local Working Context

A Local Working Context is the employee's current, uncommitted intent while composing. It may hold:
- the current Composition;
- zero or one resolved Customer association;
- a request destination decision, if one has been explicitly made;
- request planning inputs currently supported by the approved contract;
- source provenance and local recovery metadata.

It is not a persisted business Context, a Draft order, or a shared record. It must not appear in the committed Picked Hamper List.

The selected Customer is retained while the employee continues composing. Reaching Review must not ask for the same Customer again unless the employee explicitly changes or clears the selection.

### 3.2 Committed Context

A Committed Context is the authoritative business aggregate created or revised only after an explicit Save succeeds at the authoritative write boundary and the client verifies the result.

The same aggregate owns:
- optional Customer association;
- request-level planning data;
- one or more Hamper configurations;
- Product Lines;
- aggregate revision and lifecycle state.

A local Working Session is only a recoverable local envelope. Its ID must never be used as the committed Context ID.

## 4. Review routing contract

Review is the decision boundary between local composition and an explicit business Save. It must preserve the current composition throughout all routing choices.

### 4.1 No Customer selected

If the employee skipped Customer identification entirely and no existing Customer is selected:
- resolve the working intent as a Context without Customer;
- do not force a Customer search or create a placeholder Customer;
- offer the valid new no-Customer Context path;
- do not offer an existing Customer Context as a destination;
- keep the same composition and local Review validation.

If Customer fields have been partially entered or identity is ambiguous, this is not equivalent to skipping Customer. Keep the composition intact and require the identity to be resolved or explicitly cleared before proceeding as no-Customer.

### 4.2 Existing Customer selected

When an existing Customer is selected:
- preserve that Customer association in the Local Working Context while composing;
- Review must not repeat the Customer identity question;
- show two explicit destination classes together:
  1. **Create a new request/Context for this Customer**.
  2. **Supplement an existing eligible request/Context for this same Customer**.
- require the employee to choose the destination; Customer equality alone is never permission to append or merge.

The Customer identity decision and request destination decision are separate state dimensions. A Customer can have multiple Contexts. Selecting a Customer must not preselect a destination.

### 4.3 Changing Customer or destination

- Changing/clearing the Customer invalidates any previously selected destination that belongs to the old Customer.
- The UI refreshes the available destination list for the newly selected Customer.
- Changing destination does not change Customer identity.
- Either change preserves the exact product composition, quantities, source provenance and unresolved issues.
- Do not clear and rebuild the basket, allocate new composition IDs, or silently switch to a different Context.
- If identity is incomplete or ambiguous, do not silently downgrade it to no-Customer or match a different Customer.

### 4.4 Existing Context list

List only Contexts that are eligible under the lifecycle rule in §5. Each candidate must be distinguishable without exposing unnecessary Customer PII.

Minimum useful summary fields:
- Context/request creation date and time;
- last updated time;
- lifecycle status;
- number of Hamper configurations;
- total configured physical hamper quantity;
- requested quantity, if supplied;
- per-Hamper reference budget, if supplied;
- concise composition summary (for example, distinct product-line count);
- creator/last editor only if the current employee-visibility policy permits it.

Do not show Customer phone, MST or other contact identifiers in a broad list. Customer identity is already established by the containing Customer selection. Do not invent a request title, quote number, delivery date or status label that the source contract does not provide.

Sort newest-updated eligible Contexts first. If the candidate set is empty, show that no eligible existing request is available and retain the explicit new-Context action. Never silently redirect an unavailable destination to a new Context.

## 5. Context lifecycle, deletion and supplement eligibility

### 5.1 Existence and lifecycle

A committed Hamper remains an active business record while it appears in the shared Picked Hamper List. If it exists there, employees with the appropriate access may work with it; do not use an Archive state to make an existing Picked record unavailable for ordinary work.

The owner has rejected Archive/Restore as the user-facing lifecycle for this workflow:
- **Remove Customer association (Gỡ):** remove the Customer relationship from the selected Customer Context/group. Preserve every Hamper configuration, Product Line and quantity. The preserved Hampers become no-Customer entries in Picked Hamper List.
- **Delete Customer (Xóa):** delete the Customer and all Hamper Contexts/configurations/Product Lines belonging to that Customer. This is a destructive cascade and requires explicit employee confirmation that names the full deletion scope.
- **Delete one Hamper:** delete only the selected Hamper configuration and its Product Lines. Other Hampers and their Customer association remain.
- **Delete one Product Line:** this is a micro-edit inside a Hamper and is staged in the local Edit Working State until the employee explicitly Saves.

Deletion means the business record is no longer present in the Picked Hamper List and cannot be restored through an Archive/Restore workflow. The backend may require a short-lived, non-PII deletion marker or change-feed entry to prevent an offline device from resurrecting stale cached data; such a marker is synchronization metadata, not an archived business record, must not retain the deleted Customer/Hamper payload, and must have an explicit retention policy.

A Customer-associated Picked entry represents the Customer Context/pick grouping presented to employees. If the same Customer has multiple Contexts, each request remains independently identifiable; deleting the Customer cascades across all of that Customer's committed Hamper data, while removing the Customer association applies only to the selected Context/group unless the employee explicitly selects another scope.

### 5.2 Supplement eligibility

A supplement is offered only when:
1. the employee selected a Customer at Review;
2. the target is an existing Context belonging to that same Customer;
3. the Context is still present in the authoritative Picked Hamper data;
4. the employee has current permission;
5. the latest authoritative revision and existence have been verified;
6. no concurrent deletion or unresolved mutation makes the target ambiguous.

There is no Archive-based eligibility rule. A deleted or missing Context is not eligible. A failed read is not an empty candidate list and must not be treated as permission to create or redirect automatically. Preserve the exact composition and ask the employee to retry or explicitly choose another destination.

### 5.3 Meaning of “supplement”

Supplementing an existing Context appends one or more **new Hamper configurations** inside that Context. Existing configurations and Product Lines remain unchanged. Incoming Product Lines are never merged into an existing configuration and never overwrite it.

Editing an existing committed configuration is a different operation: open it into a local Edit Working State, stage micro-edits, then explicitly Save the complete Context aggregate. Do not conflate supplement with edit.

**Owner-confirmed:** append-as-new-configuration is binding. Each incoming configuration receives a stable identity, its own physical hamper count and Product Lines.
## 6. Commit, revision, conflict handling and final-state synchronization

### 6.1 Two levels of employee operation

**Micro-edits are staged locally and committed once.** Product-level and within-Hamper adjustments include adding/removing Product Lines, changing quantities and editing supported line/configuration details. These changes remain in a local Edit Working State. The employee can make multiple changes without generating remote writes or Realtime events. One explicit Save submits the final intended Context aggregate once.

**Top-level management actions execute immediately after confirmation.** Removing a Customer association, deleting a Customer with its dependent Hamper data, or deleting one standalone/selected Hamper are separate explicit operations. The UI must explain the exact scope before confirmation. These actions do not wait for a later micro-edit Save. A Customer delete must clearly state that every Hamper belonging to that Customer will also be deleted.

The UI may use separate buttons, menus, sheets or confirmation dialogs. The presentation must make “Gỡ” and “Xóa” visibly distinct and must not overload one control with both meanings.

### 6.2 Atomic Save and idempotency

A new Context Save, supplement Save and committed edit Save operate on the complete Context aggregate. The authoritative write boundary must atomically:
1. authenticate the employee and verify server-side permission;
2. verify the target Context exists and is still eligible for the requested operation;
3. verify Customer association and destination invariants where applicable;
4. compare expected Context revision with the authoritative revision;
5. validate configuration, Product Line and quantity invariants;
6. persist the intended final aggregate and increment its revision;
7. record the idempotency request identity/result;
8. commit parent/child changes together.

The client submits an immutable snapshot of the final intended changes. A retry after an uncertain result reuses the same idempotency key and payload identity. The UI reports Saved and updates the committed Picked List replica only after authoritative success and verified read-back.

### 6.3 Concurrent edit reconciliation

When another employee commits while a local Edit Working State is open:
1. obtain the latest authoritative state and revision for the affected Context;
2. compare the employee's original base state, local intended changes and latest authoritative state;
3. retain all changes that do not conflict with the latest state;
4. recalculate dependent quantities, Hamper totals and Context summaries from the latest state plus retained local changes;
5. require the employee to resolve every conflicting change using the latest authoritative data as the basis;
6. revalidate the complete result and expected revision before Save.

Do not reject every stale edit wholesale when non-conflicting changes can be retained. Do not silently choose a conflicting value, silently discard local work or overwrite a newer commit.

If the latest state shows that the exact Hamper or Customer being edited has been deleted, invalidate the stale edit target and block Commit. Never recreate deleted records by replaying an old local Working State. Preserve a recoverable copy of the employee's unsaved intent only where it can be safely detached from the deleted business identity, and explain that the original target no longer exists.

If another commit arrives while the employee is resolving conflicts, repeat reconciliation against the newest revision before allowing Save. The final authoritative revision check is mandatory.

### 6.4 Realtime is a notification, not a data channel

- A successful authoritative Commit emits one lightweight event representing the **final committed state/revision and affected scope**. Intermediate UI edits never emit events.
- Events are emitted only after the transaction commits. Failed, rolled-back or unverified writes emit no success event.
- Event payloads are invalidation/version metadata, not the business record or Customer PII.
- Receiving devices deduplicate notifications and reconcile their local committed projection against authoritative state. They do not apply event payloads as business truth.
- If several events accumulated while a device was offline, coalesce them and fetch the latest authoritative state. Do not replay each intermediate employee action.
- Use the event to identify the affected Context where possible, then reread that authoritative Context. If scope is unknown or a Picked List event is received, refresh the authoritative Picked List snapshot. Events never carry enough business data to patch local state directly.
- A local successful Commit updates the committing device's own cache through the same verified final-state contract.

### 6.5 No continuous polling; reconnect and long absence

Do not continuously poll the backend to ask whether data changed. While the Picked List is active and the app is connected, receive post-commit invalidation events. A device that is inactive, closed or offline is not required to maintain a permanent Realtime connection.

A one-time catch-up reconciliation is required when:
- the employee opens the Picked Hamper List;
- the app returns to the foreground after being inactive;
- network connectivity returns;
- the Realtime connection is re-established after a gap.

When online, verify/catch up to the latest authoritative state **before presenting the Picked List**. Do not first paint a stale list and then replace it with a visibly different list. If offline, show the local cache as unverified/offline rather than claiming it is current. After several days away, fetch the latest final state; do not replay the full event history.

R4 chooses authoritative snapshot catch-up instead of a durable synchronization cursor/change feed. On app open, foreground return or Realtime reconnect, fetch the latest authoritative Picked List snapshot and atomically reconcile the local committed projection. Never infer freshness from a live Realtime subscription alone.

### 6.6 Working State isolation

Realtime reconciliation updates the committed Picked List projection, not an employee's uncommitted composition or Edit Working State. If the event affects the exact Context currently being edited, route it into §6.3 conflict reconciliation. Unrelated events update only their own affected projection and must not interrupt the current task.

### 6.7 Unknown mutation outcome

A timeout or lost response is not proof of failure or success. Resolve the result using the same idempotency identity and authoritative state. Do not issue a second logical append, delete or update with a new key while the first outcome is unknown.
## 7. Customer creation, association and local privacy boundary

Customer information is entered by employees when a real consultation/Pick need arises. Do not assume an external Customer master, CRM, workbook or imported Customer feed exists. A Customer record is created or matched as part of the Review decision and the first successful Context Save; it is not required to begin product discovery or composition.

The currently agreed Customer fields are:
- Customer name: core identity field.
- Phone number: core identity field; phone-primary matching remains subject to normalization and duplicate-case verification.
- Company name: optional.
- Tax ID (MST): optional.

Do not add address, email, contact person or quote-only fields from the sample quotation workbook to the Customer model without a separate business requirement. Requested hamper quantity belongs to request planning, not the Customer profile. The common reference budget belongs to the Context/request; an individual Hamper configuration may override it. Configurations without an override inherit the Context reference budget. This is guidance, not a hard price cap.

Customer identity is selected at final Review, not before product composition. Review must support:
- skip Customer entirely and save a Context without Customer;
- enter a new Customer when needed;
- select an existing Customer already known to the Hamper system;
- change or clear the Customer/destination without losing the composition.

A fully skipped Customer is valid. Partial or ambiguous identity is not a no-Customer choice: preserve composition and require the employee to complete, resolve or explicitly clear the entered identity.

Do not invent a third-party Customer source or import path. Verify phone normalization, duplicate resolution and privacy/access behavior against the actual in-app Customer records and current source code before implementation. Do not expose Customer PII in Realtime payloads, broad list summaries, logs or diagnostics.

The Review selection must survive navigation within the active Review flow. Whether an opaque Customer reference may be persisted across device restart/session recovery requires a specific privacy and shared-device analysis. Do not persist phone/MST in local Working State. If an opaque reference is persisted, define account-switch cleanup, retention, access isolation and at-rest handling first.
### 7.1 PR #443 — pending Customer intent privacy analysis (source-only proposal)

The Customer Review implementation on branch `fix/hamper-vertical-reconstruction-20261231` proposes one narrowly scoped opaque-reference exception for unknown-outcome recovery:

- Customer name, phone and other Customer fields remain in transient Review React state and the Save RPC only. They are not written to Working Session records, catalog cache, picked-list cache, Realtime payloads or logs.
- When an existing Customer is selected, only its opaque UUID is included in the separate `pending-commits` IndexedDB record so the exact idempotent request can be retried after a lost response. The record is keyed by authenticated user ID and Working Session ID; the store enforces at most one unresolved pending Save per account.
- The UUID is not encrypted at rest by the application. It is not sufficient to read Customer data: every Customer RPC still requires an authenticated active operational employee. The record remains until the exact request is authoritatively resolved or terminally rejected; an unresolved intent is never discarded merely because a lookup returned no receipt.
- A new Customer's name/phone are not persisted locally. After reload, the employee re-enters the draft and retries the same request ID; the server's idempotency record excludes the Customer JSON and stores only whether a draft was present.

This is an engineering proposal for PR #443, not an approval to deploy Customer PII or to close R4B. Owner acceptance of the opaque-reference storage boundary, Customer detach/delete audit lifecycle, and R4E backup-retention/deletion-replay policy is still required before the Customer migration is applied to live DEV.

## 8. DEV runtime audit — verified AS-IS

The following source files were inspected on DEV `main`:
- `src/features/seasonal/hamper/DisplayHamperWorkspace.tsx`
- `src/features/seasonal/hamper/displayHamperData.ts`
- `src/features/seasonal/hamper/displayWorkingState.ts`
- `src/features/seasonal/hamper/compositionModel.ts`
- `src/features/seasonal/hamper/reviewModel.ts`
- `supabase/migrations/20261217052549_hamper_clean_slate_reset.sql`

### 8.1 Findings

| Area | Verified current behavior | Gap against target |
|---|---|---|
| Workspace controller | `DisplayHamperWorkspace` owns lines, Detail, Review, Session lifecycle, overlays and persistence coordination | It is still a single Display-named workspace/controller; no Customer association or destination state |
| Product projection | Seasonal Derived Cache is projected into `DisplayProduct`; Add re-reads the latest source row | Retain this source boundary; do not create a second catalog pipeline |
| Local persistence | IndexedDB database `retailos-hamper-display-cache`, version 2; meta/products, legacy working, working-active and working-sessions stores | One active checkpoint per Auth user ID and multiple retained sessions; no persisted Context/Customer/destination model |
| Working State | `DisplayWorkingState` holds userId, sessionId, timestamps, source release/date and lines | No composition/configuration collection or request-level Context metadata |
| Product lines | Persisted line combines identity, quantity, applied/regular price, promotion, source fingerprint, stock-at-selection and collection state | A single flat lines array cannot represent one Context containing multiple independently counted Hamper configurations |
| Review | `reviewModel.ts` performs pure local validation and builds summary/issues; UI keeps Commit unavailable | No Customer selection, destination routing, existing Context lookup, requested-vs-configured quantity comparison or authoritative Save |
| Customer | No external Customer master/feed or remote Context lookup was found in the inspected runtime path | New Customer details originate from employee-entered consultation information at final Review. Audit existing committed Customer-associated Picked List records, if any, and the previously selected phone-primary rule before defining matching/normalization. Do not assume an external Customer source or persist PII in local Working State. |
| Backend | Current clean-slate migration explicitly removes legacy Hamper tables and RPCs in DEV | No active authoritative Hamper Context write/read contract is present in the inspected baseline |
| Picked List / Realtime | Current source contract describes a future committed projection; runtime has no verified Hamper remote Picked List or invalidation flow | Must be designed after provider, authorization and aggregate contracts are approved |
| Authorization | `getDisplayWorkingScopeId()` reads Supabase Auth session user ID for local storage scoping | This is not server-side authorization and does not prove employee/Owner permissions for a future write |
| Naming | Display-prefixed identifiers and CSS/storage names remain throughout the existing implementation | Safe to retain during migration; user-facing and business contracts must stop treating them as a separate business type |

### 8.2 Existing source-state ambiguity

`DisplayWorkingLine.sourceMissing` currently carries legacy ambiguity. The adapter in `compositionModel.ts` derives a richer `CompositionSourceStatus` (`available`, `missing`, `ambiguous`, `changed`, `unverified`) using the latest product projection. However, the persisted legacy boolean cannot always recover whether a historical unresolved line was missing or ambiguous. The safe adapter path labels an unprovable historical cause as `unverified`; do not reinterpret old persisted values silently.

`displayWorkingState.ts` still writes the legacy boolean from current source state. A future migration should introduce explicit status/provenance only after a versioned compatibility design and tests prove old-session read, round-trip and recovery behavior. Do not perform a storage migration as part of terminology cleanup.

### 8.3 Important non-findings

- The inspected code does not prove a production Hamper database, remote commit, remote Picked List or Hamper Realtime implementation.
- Historical SQL migrations contain retired Hamper objects, but the DEV clean-slate reset drops them. Historical migration text is not evidence that those objects are currently active.
- Auth session lookup for a local scope is not proof of a trusted server write boundary.
- CI browser/IndexedDB evidence is not physical iOS Safari or Android Chrome acceptance.

## 9. Runtime upgrade plan — integrated vertical-slice delivery

Runtime, business/data specification, ED and PCR-01 are delivered together in dependency-ordered vertical slices on the integrated DEV workstream. Re-audit main/source before each slice; do not impose a documentation-only merge prerequisite or mandatory prototype gate. Do not assume historical audit findings still match the current source; refresh relevant source, migration and test evidence. Provider/security decisions remain hard gates for remote persistence.

### Stage A — Preserve and formalize the current foundation
- Keep the existing Display runtime as the technical foundation.
- Preserve current search, scanner, Detail, Basket, price parser, Seasonal source projection and platform-specific presentation behavior.
- Retain legacy IndexedDB database/store names initially.
- Add characterization tests before changing state ownership or persistence.
- Establish a clear logical separation between Composition, Local Working Context, Working Session and Committed Context.

### Stage B — Unified local model and Context continuity
- Replace Display-only business assumptions with neutral Hamper/Composition contracts while keeping compatibility adapters for persisted legacy records.
- Represent a Context composition as one or more explicit Hamper configurations, each with its own physical set count and Product Lines.
- Keep Customer association and destination intent separate from the composition.
- Preserve selected Customer in the active working state in memory; persist only after privacy/retention approval.
- Preserve local Edit Working State + explicit Save for committed-record editing; do not mix it with supplement routing.
- A normal entry to Hamper tự chọn starts a new Working Session. Previously retained unfinished sessions remain available from the existing resume/session area and are resumed only when the employee explicitly selects one.
- Upgrade the current resume capability so it restores the exact recoverable work checkpoint (composition, quantities, source identity/provenance, unresolved source/stock states and relevant workflow position) rather than merely reopening a generic workspace. Audit which UI navigation details are currently persisted; do not claim focus/scroll restoration unless implemented and tested.
- On resume, revalidate source data against the latest Seasonal projection without silently replacing or deleting the employee's selected lines. Preserve work and surface changed/missing/ambiguous source states for resolution.

### Stage C — Review orchestration
- Decompose Review into composition validation, optional Customer identity, request planning and explicit destination selection.
- Do not repeat a stable Customer choice.
- Display only eligible existing Contexts for that Customer.
- Preserve composition when Customer/destination changes, lookup fails or a conflict occurs.
- Keep Save unavailable until the authoritative write contract and server authorization are implemented and accepted.

### Stage D — Authoritative Context service
- Select the provider allocation only after the RetailOS-wide Cloudflare + Supabase Free-tier workload/quota assessment.
- Choose one authoritative write owner for the Hamper Context domain.
- Implement atomic aggregate Save, idempotency, expected-revision/CAS, server-side employee/Owner authorization and verified read-back.
- Implement distinct detach and destructive delete operations; no user-facing Archive/Restore lifecycle. Define any non-PII synchronization tombstone/change-feed retention separately from business-record deletion.

### Stage E — Picked List and cross-device reconciliation
- Build one committed Context projection, not separate Display and Customer lists.
- Add one final-state invalidation after each successful Commit, event deduplication/coalescing, reconnect/foreground snapshot catch-up, scoped authoritative reread and stale-revision conflict handling. No durable cursor/change feed is required in R4.
- Keep Realtime optional for local composition; loss of Realtime must not block local work or compromise authoritative Save correctness.

### Stage F — Acceptance
- Local/offline composition and recovery;
- Customer skip, existing Customer selection, partial/ambiguous identity and explicit Customer change;
- new Context versus supplement existing Context;
- multiple eligible Contexts for one Customer;
- append semantics without overwriting existing configurations;
- stale revision, concurrent Save, Customer detach, cascading Customer deletion, Hamper deletion, target deletion during edit, lost response and idempotent retry;
- account switch, multiple tabs, storage eviction/quota, app update and exact Working Session resume/recovery;
- cross-device duplicate/missed events, multi-day offline recovery, final-state coalescing, no-polling behavior, and authoritative reconciliation;
- responsive UI, physical iOS Safari/Android Chrome, keyboard/focus and assistive technology.

## 10. Decisions closed and remaining engineering gates

**Owner-confirmed and closed:**
- One Hamper workflow and one Context aggregate with optional Customer association.
- Customer and destination are selected at final Review, after composition. Customer may be skipped.
- Picked List shows no-Customer Hampers directly; Customer-associated Contexts show Customer name, phone, Pick date and Hamper count, then reveal Hampers and Product Lines.
- A Customer may have multiple independent Contexts; do not merge them merely because Customer identity matches.
- Gỡ removes the Customer association and preserves Hamper data. Xóa Customer deletes all Hamper data belonging to that Customer after explicit confirmation. Deleting one Hamper affects only that Hamper and its Product Lines.
- Micro-edits are staged and committed once through explicit Save. Confirmed top-level detach/delete operations execute immediately.
- Supplement appends new Hamper configurations; it never merges incoming Product Lines into an existing configuration.
- Concurrent edits reconcile base/local/latest state, preserve non-conflicting changes, recalculate dependent values and require employee resolution for conflicts using the latest state.
- One final-state invalidation follows each successful Commit. Missed events are coalesced to the latest authoritative state; no continuous polling.
- Online Picked List is caught up before display on open/foreground/reconnect. Offline cache is marked unverified.
- Context budget is the common reference; a Hamper configuration may override it.

**Remaining engineering gates (not owner business questions):**
1. Verify actual DEV Customer persistence and matching implementation; define phone normalization and duplicate resolution from source evidence.
2. Define server-side employee/Owner authorization and trusted single-store scope.
3. Compare Cloudflare and Supabase options against whole-RetailOS workload, free-tier quotas, headroom, backup/recovery and graceful degradation. Choose one authoritative write owner per domain; no dual-write.
4. Define physical aggregate transaction boundaries, revision/CAS, idempotency, cascade delete, read-back and unknown-outcome recovery.
5. Define private Broadcast authorization, minimal event envelope and snapshot catch-up behavior. R4 does not add a durable event/change-feed cursor or deletion-marker store.
6. Verify IndexedDB compatibility, Working Session resume, shared-device privacy, account switching, storage eviction and app-update recovery.
7. Prove all invariants through domain, persistence, concurrency, synchronization, offline and physical-device tests.

Do not reopen the owner-confirmed decisions above as unresolved questions.
## 11. Remaining technical gates and exit criteria

Owner-confirmed business/experience rules now include the unified optional-Customer Context model, Review-time Customer/destination selection, no-Customer Picked entries, Customer-grouped Picked entries, detach versus cascading delete, micro-edit batching, immediate confirmed top-level operations, append-as-new-configuration, conflict reconciliation against the latest state, and final-state event synchronization.

Before remote Runtime implementation, the engineering audit must still close and document:
- server-side employee/Owner authorization and trusted store scope;
- actual DEV Customer persistence/source and phone normalization/duplicate behavior;
- provider allocation across the whole RetailOS workload (Cloudflare and Supabase comparison, no paid-tier dependency, no dual-write);
- atomic aggregate transaction, CAS/revision, idempotency, delete cascade and read-back semantics;
- private Broadcast authorization, non-PII event shape and authoritative snapshot recovery;
- IndexedDB compatibility, local session recovery, shared-device privacy and storage failure behavior.

ED and PCR-01 must be updated together with Business Model, Review contract, RD-04, SPEC-05, Owner Decisions, Roadmap and Implementation Status. Runtime AS-IS findings must be refreshed from merged `main`, not copied forward without verification. Tests must cover domain, persistence, concurrency, event/recovery and device-level behavior; a visually correct screen alone is not acceptance.


## 12. Owner execution authorization — 2026-12-25

The Owner has explicitly moved the project from specification-only work into DEV Runtime source implementation. This authorization follows PR #426 merge, exact-main verification and the Owner's direction to build an operational source implementation rather than continue producing planning-only documents.

Execution requirements:
- Start from verified DEV main `a79b601440e411267402ea21d31bb331239633e7` and use isolated implementation PRs.
- Work in dependency-ordered vertical slices. Review the exact source diff and all callers/readers/writers after every commit.
- Synchronize Business Model/Owner Decisions, PCR-01, ED, SPEC-05/06, RD-04, Roadmap and Implementation Status whenever their contracts or delivery state are affected.
- Do not treat a passing UI test as proof of persistence, concurrency, offline recovery or authorization.
- Provider/schema/RPC/RLS/Realtime changes remain gated by the read-only source/provider audit and approved technical contracts. No Production changes.

This authorization supersedes historical stop wording that prohibited all Runtime implementation before the documentation branch was merged. It does not waive the remaining technical gates in §§10–11.


## 13. Post-PR #428 source re-audit and R1 binding — 2026-12-26

The runtime still uses one flat Display Working State/Basket and the single-Gift-Set compatibility adapter. The multi-Gift-Set calculation model is not yet a persisted Context editor. PR #428 added the pure snapshot stock model, but not the Review consumer. R1 connects that model to the existing Review surface using the ready Display projection of the current Seasonal release/date.

R1 acknowledgements are transient to the active Review and reset when evidence or Review lifecycle changes. They do not persist as committed stock evidence and do not enable Commit. The future Context Save must atomically persist full snapshot-bound evidence plus acknowledgement actor/time and committed revision. Customer/destination routing, Context/Gift Set persistence, Save, Picked List and synchronization remain subsequent dependency-ordered slices. No provider/schema/Production change is included.


## 12. Runtime binding — R2 accepted and R3A Review routing

### R2 acceptance

R2 Context/Gift Set Working State and IndexedDB v3 continuity passed exact-head RetailOS CI #5076 on `cf454b28463ff00e8bfc302c51416d35aecfb354`. The run completed preflight, TypeScript/production build, responsive/runtime evidence, Data Platform IndexedDB/recovery and Hamper browser tests. This is automated DEV CI evidence, not physical-device acceptance.

### R3A implementation boundary

- `contextReviewRoutingModel.ts` owns the pure Review routing state contract: no-Customer, unresolved and resolved Customer identity states; explicit new Context and eligible supplement destinations; Customer/destination invalidation; and readiness evaluation.
- Routing state is transient and contains opaque IDs/revision metadata only. It is not embedded in `DisplayContextWorkingState`, retained sessions or active IndexedDB checkpoints.
- Review renders the valid no-Customer/new-Context state when no Customer is selected. Commit remains unavailable.
- Existing Customer lookup, phone-primary matching, new Customer duplicate resolution and existing Context retrieval remain gated because the current DEV Hamper domain has no authoritative Customer/Context read source. Do not infer identity or silently downgrade lookup failure to no-Customer.
- No Customer PII, backend schema, D1/Worker, Supabase, remote Save, Picked List, Realtime or Production change is included.


## R4 runtime boundary — local Working State and shared committed Context (2026-12-30)

The binding architecture is in [HMP-R4-FREE-FIRST-ARCHITECTURE.md](./HMP-R4-FREE-FIRST-ARCHITECTURE.md).

- The device owns the entire unsaved Working Context. Customer/destination routing remains transient until explicit Save; no Customer PII is copied into IndexedDB Working Sessions.
- Supabase Postgres owns only committed Customer/Context/Gift Set/Product Line data, revision, idempotency and required audit metadata. One transaction commits the complete Context aggregate.
- The frontend performs three-way reconciliation after a revision conflict; the server only enforces expected-revision CAS and returns the latest authoritative state.
- Supabase Realtime private Broadcast signals committed revision changes only. Events never carry Customer PII or composition and never count as Save confirmation.
- Offline editing remains available. Remote Save requires connectivity; unknown outcomes are resolved with the same idempotency key and authoritative read-back.

## R4B binding correction — no-Customer Context is not anonymization (2026-12-30)

This section supersedes earlier references to “no-Customer/display-style Context” as a business classification. The no-Customer case is simply a normal Context whose Customer association is null.

- One Context aggregate and one lifecycle serve both Customer-associated and no-Customer picks. No synthetic Customer, synthetic Customer profile, separate workflow or separate cache is created.
- Customer data is retained until explicit employee deletion. No automatic expiry/anonymization. Deletion requires confirmation of cascade scope, server-side active-employee authorization, atomic cascade and audit.
- Picked List renders no-Customer Hampers directly; Customer-associated Contexts are grouped by Customer/pick context with approved Customer fields, Pick date and Hamper count, expandable to Hampers and Product Lines.
- Phone-primary matching remains the owner direction, but normalization, shared numbers and duplicate resolution are not yet specified. Phone is not assumed mandatory or unique.
- Backup retention is separate from live Customer retention. R4E must define finite encrypted backup retention and restore-time deletion replay/verification to prevent deleted Customer data from being resurrected.

R4B remaining gates: optional Customer PII visibility/handling where Customer association is voluntarily used, destructive audit schema for Customer records, and numeric/monetary limits. No Customer field is required for Context creation, composition, Review or Save. Customer lookup/commit schema and remote writes remain gated until applicable contracts and R4 exit are accepted.

## 2026-12-31 — R5/R6/R7 release implementation boundary

The implementation branch connects the no-Customer Context lifecycle through Create, local Edit Working State, revision-guarded aggregate Save, field-aware three-way reconciliation, confirmed Gift Set deletion, and private Realtime invalidation with authoritative snapshot catch-up.

This does not supersede R4B's gated Customer lifecycle. Customer identity, destination/phone routing, Customer lookup/association, supplement to a Customer, detach/delete Customer and Customer retention/deletion replay remain outside this no-Customer release. Do not expose those operations as selectable controls until the Customer privacy/security contract and exit gates are reopened and accepted.

Realtime is invalidation-only. Private Broadcast carries exactly four non-PII fields; clients fetch the full committed projection and reconcile the IndexedDB replica atomically. A previously verified cache may be shown while offline, but must never be labeled current. The project-level Supabase setting Allow public access to channels must be Disabled before real private-channel acceptance.

The source branch and isolated PostgreSQL fixture do not constitute a live Supabase deployment or physical-device acceptance. Those checks follow merge and DEV-only migration application.

## Owner correction — a Customer can own many independent Hamper orders (2026-12-31)

The owner clarified the operational distinction between reusing a Customer and modifying an existing order:

- During a fresh Hamper tự chọn pick, selecting an existing Customer attaches that Customer to the new pick only. The transaction is always `create` and allocates a new Context/order identity.
- Fresh Review must not retrieve or display the Customer's previous orders and must not expose a supplement destination.
- Several orders may belong to one Customer. Each order keeps its own pick time, Gift Sets, Product Lines, quantity, budget, revision, audit and lifecycle; Picked Hamper List displays each as a separate entry.
- An employee edits an existing order only by opening that exact order from Picked Hamper List. That path starts Edit Working State, retains the existing Customer association, applies the existing concurrency/revision checks and explicitly saves the same order.
- Customer selection remains optional; a pick without a Customer is a valid standalone order and must not create an empty Customer record.
- This owner correction supersedes the earlier fresh-Review option to select and supplement a Customer's existing Context. A low-level supplement command may remain only for frozen legacy/recovery compatibility; it is not a user action for a fresh pick.

The opaque Customer UUID pending-save exception remains approved only within the previously stated userId + sessionId scope. No Customer PII is persisted by this exception. This correction does not approve migration or close R4B/R4E.
