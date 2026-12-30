# Seasonal Tết — Hamper Kit

**Current status:** Main baseline for the current unified Hamper implementation is `1d659e0d8090d88b55eb66b3ad47940cdc22a0bf`. PR #438 is the active integrated DEV workstream, carrying Context/Gift Set runtime, R3A Review routing, mobile discovery ED and R4 architecture alignment. Query PR #438 exact head/CI for live acceptance; this document's dated status is not a substitute for that check.
**Current specification:** HMP-SPEC-05 and HMP-SPEC-06 plus binding owner corrections in Owner Decisions. DEV Runtime implementation is authorized in vertical slices; Production remains excluded.
**Scope:** One internal store; one Context aggregate; zero-or-one Customer association; one-or-more Hamper configurations; Ready-made Kit deferred.
**Production boundary:** No Production database, data, deployment or rollout action is authorized.

## Start here

1. [HMP-SPEC-06 — Context Lifecycle & Runtime Alignment](./HMP-SPEC-06-CONTEXT-LIFECYCLE-AND-RUNTIME-ALIGNMENT.md) — current next specification and source-backed runtime audit.
2. [Owner Decisions & Next Plan](./OWNER_DECISIONS_AND_NEXT_PLAN.md) — latest binding owner decisions and delivery plan.
3. [HMP-RD-04 Architecture Gate](./HMP-RD-04-ARCHITECTURE-GATE.md) — integrated decisions, blockers and architecture gates.
4. [HMP-VS-00 Workspace Specification](./view-specs/VS-00-HAMPER-KIT-WORKSPACE.md) — landing View and experience boundary.
5. [Business model](./BUSINESS_MODEL.md) — unified Context model and confirmed rules.
6. [Experience Design record](../../experience-design/features/hamper-kit/FEATURE-EXPERIENCE.md) — journeys, surfaces, interaction and motion.
7. [PCR-01 Data Architecture](./PCR01_DATA_ARCHITECTURE.md) — source, cache, Working State and persistence boundaries.
8. [Roadmap](./ROADMAP.md) — delivery sequence and acceptance gates.
9. [Implementation Status](./IMPLEMENTATION_STATUS.md) — verified runtime and implementation state.

## Current capability and workflow model

The current Landing has two entries:
- **Hamper Kit có sẵn:** deferred read-only supplied-kit capability; upstream feed and ownership are not yet approved.
- **Hamper tự chọn:** the one active custom Hamper workflow, built on the existing Display workspace.

**Danh sách Hamper đã pick** is a committed output section, not another creation workflow. Customer is an optional association selected/resolved at Review. Customer presence changes Context presentation and destination choices; it does not create a second workflow, feature cache or commit path.

The aggregate is `Context → zero-or-one Customer association → one-or-more Hamper configurations → Product Lines`. A no-Customer Context is a normal Context with `customer_id = NULL`, not an anonymous/anonymized Customer or a separate Display record. Supplement appends distinct new configurations; editing a committed configuration is a separate local Edit Working State + explicit Save.

The current PR #438 runtime has Context-owned multi-Gift-Set Working State, IndexedDB v3 migration/recovery, writer lease/tab identity hardening, R3A PII-free Review routing and mobile M0–M3 search/composition adaptation. It does not yet have authoritative Customer lookup, remote Context Save, committed Picked List replica or cross-device business synchronization. These remain gated by R4/R5; do not represent local Working State as committed.

## Governing boundaries

- ED is the complete experience discipline; read the feature Experience Design record and canonical ED standards before every material slice.
- PCR-01 v1.2 governs data validity, timing, continuity, LKG and truthful data-backed presentation.
- Before confirmation, employee work is transient local Working State, not a user-managed Draft business entity.
- After successful authoritative commit, the result is a real committed Hamper, cached locally and propagated to other devices by invalidation plus authoritative reconciliation.
- Seasonal Shared Derived Cache remains a source projection, not a Hamper business store.
- Each feature owns its business interpretation, processing, cache and Working State. Do not create a universal Feature Cache coordinator or a Data Platform business-rule engine.
- No legacy Hamper source, database schema, RPC, IndexedDB store, migration or UI is restored by this rebuild.
- Historical migrations remain immutable history. The DEV clean-slate reset remains the current database boundary; Production remains untouched.

## Evidence and history

- PR #369 established the owner-directed product completion charter and corrected the Draft business model. Its surviving business rules are historical inputs and are revalidated in this rebuild.
- PR #370 merged the RA-01/RA-02 reassessment and Working Session implementation lineage. Its implementation was subsequently retired; do not treat its code or stores as current.
- PR #371 removed the legacy Hamper implementation and applied the DEV-only clean-slate reset.
- PR #375 restored only the static Hamper Kit entry Spotlight. It did not implement the three inner workflows.
- The principles-only reference remains at [ED and PCR-01 guardrails](../../product-principles/hamper/ED_AND_PCR01_GUARDRAILS.md).

## Reading rule

This tree owns Hamper business and data contracts, its roadmap and detailed implementation status. The feature Experience Design record owns experience composition and choreography. Shared Context files route to these authorities; they must not duplicate the full domain contract.

## HMP-RD-05 current slice

HMP-VS-00 is closed for the landing/workspace scope after PR #377, #378 and #379 merged. The same Hamper Kit card remains the continuous workspace background; the existing Shell dock contracts in place; Desktop content is centered and crisp; Mobile uses the stable center-focused carousel with sufficient shadow clearance. Owner visual acceptance and post-merge CI #4201 are recorded in [Implementation Status](./IMPLEMENTATION_STATUS.md). Physical-device/screen-reader/full WCAG certification is not claimed and remains in RD-06/platform acceptance.

**Next delivery:** proceed from verified main through dependency-ordered operational slices. R1 connects stock exceptions to Review. R2 replaces flat-only ownership with Context/Gift Set Working State and safe IndexedDB migration. ED and PCR-01 are updated alongside each slice; no prototype gate is required. Seasonal remains the source authority for identity, stock and raw price inputs; Hamper owns its tested display-price interpretation.

## Historical VS-01 discovery and exploration record

The VS-01A/01B files linked below preserve the original discovery and design exploration. They are useful as decision history and source evidence, but their earlier capability topology and approval gates are superseded by the current unified Context model and direct-slice execution authority.

- VS-01A business and experience requirements were accepted and its discovery work is closed.
- Search-led Catalog and Desktop Workbench are preserved as responsive design patterns; they are not separate business workflows or fixed Mobile/Desktop assignments.
- The Hamper Kit host, Seasonal entry, Display product discovery, Product Detail, Basket, scanner-to-Detail path and local Working Session are implemented foundations in the current runtime.
- Customer is an optional association within the same Context, not a second workflow, cache, Spotlight or commit path.
- Current implementation authority resides in Business Model, Review Contract, PCR-01, Feature Experience, HMP-SPEC-05/06, Owner Decisions and HMP Runtime Plan.
- Each vertical slice proceeds directly to implementation with ED, PCR-01, business rules and executable acceptance updated together. An interactive prototype is not a prerequisite.

Original discovery records:
- [VS-01A — Display Business & Experience Discovery](./view-specs/VS-01A-DISPLAY-DISCOVERY.md)
- [VS-01B-01 — Product Discovery & Selection Exploration](./view-specs/VS-01B-01-PRODUCT-DISCOVERY-EXPLORATION.md)

## ED-RECON — Product Detail / Giỏ Hamper lifecycle

The pre-fix code reconnaissance remains preserved at [ED-RECON audit](../../ED/ED-RECON-HAMPER-LIFECYCLE-AUDIT.md). The implemented stable Basket host, single Detail close coordinator, semantic surface-first motion, source map, browser evidence and remaining device/accessibility gates are tracked in [ED-RECON-01 — Detail / Basket Lifecycle](./ED-RECON-01-DETAIL-BASKET-LIFECYCLE.md).

This implementation slice changes presentation lifecycle only. Hamper business rules, Working State persistence, price/stock interpretation, Review and Commit semantics remain governed by the existing business model, PCR-01 and VS-01B-02 specifications.


## Current authority — unified Hamper Runtime

The current owner-confirmed behavior and engineering sequence are governed by:
- [Business Model](./BUSINESS_MODEL.md) — one optional-Customer Context model and employee operations;
- [Review Contract](./HAMPER_COMPOSITION_REVIEW_CONTRACT.md) — Review-time Customer/destination choice and composition preservation;
- [PCR-01](./PCR01_DATA_ARCHITECTURE.md) — cache ownership, commit batching, final-state synchronization, conflict and offline recovery;
- [ED Feature Experience](../../experience-design/features/hamper-kit/FEATURE-EXPERIENCE.md) — Picked List hierarchy, employee interaction and feedback;
- [HMP-SPEC-06](./HMP-SPEC-06-CONTEXT-LIFECYCLE-AND-RUNTIME-ALIGNMENT.md) — consolidated lifecycle, deletion, concurrency and synchronization contract;
- [HMP-SPEC-05](./HMP-SPEC-05-INTEGRATED-IMPLEMENTATION-PLAN.md) — coordinated Runtime execution plan;
- [Owner Decisions](./OWNER_DECISIONS_AND_NEXT_PLAN.md) — binding owner decisions.

Older statements in this README or linked history that treat Customer as excluded, require Archive/Restore, describe event-by-event replay, or state that Runtime must remain permanently unauthorized are superseded by the current authority above.

Current execution gate: PR #429 R1 must pass all required CI checks on its exact head and complete source review before merge. After merge, re-audit DEV main and then start R2 from that verified main. Every slice aligns business, data/PCR-01, ED and executable acceptance. Production remains excluded.


## Current R4 architecture

The current frontend-first/free-first provider and data boundary is [HMP-R4-FREE-FIRST-ARCHITECTURE.md](./HMP-R4-FREE-FIRST-ARCHITECTURE.md). It supersedes earlier D1/provider candidate hypotheses for Hamper. See also the current [Implementation Status](./IMPLEMENTATION_STATUS.md).
