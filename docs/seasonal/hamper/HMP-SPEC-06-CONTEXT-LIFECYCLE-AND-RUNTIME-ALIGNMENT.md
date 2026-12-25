# HMP-SPEC-06 — Context Lifecycle, Request Routing & Runtime Alignment

**Status:** Draft specification and DEV runtime audit; owner approval required before implementation.  
**Baseline audited:** DEV `main` source at base `a3923dd13c77cf410b0e0f587d56d984c46cf9ba`; documentation branch `docs/hamper-unified-workflow-spec` at PR #426 head `7f18499ab52399dc4922cacac289645a30255a00`.  
**Scope:** One internal store, one employee-led Hamper workflow, optional Customer association, Context lifecycle and routing, and current runtime alignment.  
**Non-authorization:** This document does not authorize code, IndexedDB, database, Supabase, Cloudflare, Auth, Realtime, deployment or Production changes.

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

- A Context without a Customer is valid. It is not represented by a fake/empty Customer record.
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
- resolve the working intent as an anonymous Context;
- do not force a Customer search or create a placeholder Customer;
- offer the valid new anonymous Context path;
- do not offer an existing Customer Context as a destination;
- keep the same composition and local Review validation.

If Customer fields have been partially entered or identity is ambiguous, this is not equivalent to skipping Customer. Keep the composition intact and require the identity to be resolved or explicitly cleared before proceeding as anonymous.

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
- If identity is incomplete or ambiguous, do not silently downgrade it to anonymous or match a different Customer.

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

## 5. Context lifecycle and supplement eligibility

### 5.1 Recommended initial lifecycle semantics — owner confirmation required

The existing runtime and current clean-slate DEV database do not provide an active authoritative Context lifecycle implementation. The following is therefore a proposed minimum contract, not a claim about existing database states:

| Semantic state | Meaning | Eligible for supplement? |
|---|---|---|
| Open | Committed Context may receive additional Hamper configurations through explicit Save | Yes, subject to all checks below |
| Archived | Owner has archived the Context; it is excluded from normal active work | No |
| Restored | Owner has restored an archived Context and the authoritative restore is verified | Yes, after it is visible as Open again |
| Closed/completed | No approved business event currently defines completion/closure semantics | Not included in the initial lifecycle until separately specified |

Do not create a persisted Draft Context merely to represent an uncommitted local composition. The initial business record begins at successful explicit Save.

The three-day Restore window remains an owner-confirmed policy measured from the authoritative archive timestamp. Archive target (whole Context versus individual Hamper configuration) remains an open owner decision; this document does not silently close it.

### 5.2 Eligibility predicate

A Context may be offered as a supplement target only when all conditions hold:
1. It belongs to the currently selected Customer.
2. Its authoritative lifecycle state is Open (or it has been restored and is again Open).
3. The employee has current permission to contribute to the Context.
4. The latest authoritative revision and lifecycle state have been read successfully.
5. No unresolved archive/restore/purge operation or uncertain prior mutation makes its state ambiguous.
6. Its aggregate shape is compatible with the current approved Context contract.

Archived, purged, unknown-status, inaccessible, stale/unverified or different-Customer Contexts are not eligible. A cache entry alone is not proof of eligibility.

If the eligibility read fails, show an unavailable/stale state and preserve the composition. Do not treat a failed lookup as an empty list and do not assume the target is Open.

### 5.3 Meaning of “supplement”

Recommended default semantics: supplementing an existing Context appends the incoming composition as one or more **new Hamper configurations** inside that Context. It does not merge Product Lines into an existing configuration and does not overwrite existing configurations.

Editing an existing committed configuration is a different operation and remains governed by the existing Option B local Edit Working State + explicit Save contract. Review must not conflate:
- adding new configuration(s) to an existing Context; and
- editing/revising a configuration already in that Context.

**Owner-confirmed rule (2026-12-25):** append-as-new-configuration is binding. Existing configurations and their Product Lines remain unchanged; incoming composition receives a new configuration identity and its own physical count/Product Lines. This is distinct from Option B editing of an existing committed configuration. Implementation remains gated by approval of the complete specification and plan.

## 6. Atomic Save, revision and conflict handling

A new Context Save and a supplement Save must both operate on the whole Context aggregate.

For supplement Save, the authoritative write boundary must atomically:
1. authenticate the employee and verify server-side permission;
2. verify the target Context exists and is currently eligible;
3. verify the Context's Customer association equals the selected Customer;
4. compare the employee's expected Context revision with the authoritative revision;
5. validate incoming configuration and Product Line invariants;
6. append the incoming configuration(s) without mutating existing configurations;
7. persist the complete aggregate and increment its revision;
8. record the idempotency request identity/result;
9. commit all parent/child changes together.

The client must submit an immutable snapshot of the exact composition and destination decision. Retrying an uncertain request must reuse the same idempotency key and payload identity. A successful response must be verified by authoritative read-back before the UI reports Saved or updates the committed Picked List replica.

### 6.1 Revision conflict

If the Context revision changed after Review loaded it:
- reject the stale mutation; do not overwrite or append against the newer revision automatically;
- preserve the local composition and selected Customer;
- fetch the latest authoritative Context and revision;
- show the employee the changed target summary and explain that it changed;
- require explicit reconfirmation of the destination before a new Save attempt.

If the Context is now Archived, purged or otherwise ineligible, keep the composition and require the employee to choose another destination or create a new Context. Never silently redirect.

### 6.2 Unknown outcome

A timeout or lost response is not proof of failure or success. Query the idempotency result/authoritative state using the same request identity. Do not issue a second logical append with a new key while the first outcome is unknown.

### 6.3 Realtime and cross-device behavior

Realtime is an invalidation/version signal emitted only after authoritative commit. It is not the Context payload or authority.

Receiving devices:
- deduplicate events;
- compare event revision/cursor with their local committed projection;
- fetch authoritative state;
- reconcile atomically;
- repair missed events after reconnect/cursor gaps through an authoritative bootstrap/change-feed read.

A Realtime event must never mutate another employee's uncommitted Working State. If a user is editing a committed Context under Option B and another employee commits first, the edit must reconcile against the latest revision and surface a conflict without losing local changes.

## 7. Customer association and local privacy boundary

The actual Customer dataset/source has not yet been supplied or verified in the DEV repository. Therefore:
- do not invent a Customer table, matching rule, normalization, duplicate-resolution algorithm or required field set;
- name and phone are the currently identified core profile fields; company name and MST are optional, subject to the actual source audit;
- phone-primary matching must be validated against actual source data, including formatting and duplicate cases;
- a partially entered Customer identity must not create a record or be silently matched;
- do not persist Customer phone, MST or other PII in Working State, IndexedDB, logs, analytics or Realtime payloads without an explicit privacy/retention decision.

To preserve a selected Customer during the current in-memory composition, the runtime may retain an opaque selection reference in memory. Persisting that association across reload/recovery is a separate decision because even an opaque Customer ID can link a device-local session to a person. Define retention, account-switch behavior, at-rest protection and cleanup before adding it to IndexedDB.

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
| Customer | No Customer dataset/remote Context lookup was found in the inspected runtime path | Actual Customer source audit is a prerequisite; no speculative matching or local PII persistence |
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

## 9. Runtime upgrade plan — specification sequence only

Do not implement until HMP-SPEC-05, this specification, the actual Customer source audit and provider/security decisions are approved.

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
- Add archive/restore only after archive target is owner-confirmed.

### Stage E — Picked List and cross-device reconciliation
- Build one committed Context projection, not separate Display and Customer lists.
- Add post-commit invalidation, event deduplication, cursor-gap recovery, reconnect bootstrap and stale-revision handling.
- Keep Realtime optional for local composition; loss of Realtime must not block local work or compromise authoritative Save correctness.

### Stage F — Acceptance
- Local/offline composition and recovery;
- Customer skip, existing Customer selection, partial/ambiguous identity and explicit Customer change;
- new Context versus supplement existing Context;
- multiple eligible Contexts for one Customer;
- append semantics without overwriting existing configurations;
- stale revision, concurrent Save, archive during Review, lost response and idempotent retry;
- account switch, multiple tabs, storage eviction/quota and app update;
- cross-device duplicate/missed events and authoritative reconciliation;
- responsive UI, physical iOS Safari/Android Chrome, keyboard/focus and assistive technology.

## 10. Decisions and gates still requiring owner confirmation

**Resolved:** Supplementing an existing Context appends one or more new Hamper configurations. Existing configurations and Product Lines are immutable within this operation; no Product Line merge or overwrite is allowed. This is not the Option B edit flow.

1. **Initial lifecycle:** confirm Open is the only normal supplement-eligible state in the first release; Archived is ineligible until Owner Restore; defer Closed/Completed until a real business event is defined.
2. **Archive target:**** whole Context or individual Hamper configuration remains unresolved. The existing architecture recommendation is whole Context because it is the transaction/revision aggregate.
3. **Context candidate summary:**** confirm whether requested quantity, per-Hamper budget, configuration count, composition line count and creator/last editor are sufficient to distinguish several requests without showing phone/MST.
4. **Local Customer continuity:**** approve whether an opaque Customer reference may be persisted in device-local Working State, and under what retention/account-switch rules. Until then, do not persist Customer PII or identifiers.
5. **Customer source:**** provide the actual Customer dataset/source so field mapping, phone normalization, duplicate handling and privacy rules can be evidence-based.
6. **Budget across multiple configurations:**** clarify whether the request's per-Hamper reference applies uniformly to every configuration in the Context or whether configuration-level references are required.

## 11. Exit criteria for this specification phase

- One Context aggregate and one Hamper workflow are reflected consistently in ED, PCR-01, Review contract, RD-04, SPEC-05 and roadmap.
- Existing Context eligibility, supplement semantics and concurrency are explicit.
- Runtime AS-IS findings are source-backed and separated from proposed target behavior.
- Legacy IndexedDB compatibility and Customer PII constraints are explicit.
- Provider authority remains undecided until the whole-RetailOS Free-tier comparison is complete.
- No implementation or infrastructure changes are made before owner approval.
