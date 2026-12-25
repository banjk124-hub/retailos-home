# Seasonal Tết — Hamper Kit

**Current status:** HMP-VS-00 landing/workspace is closed for its defined scope. The current custom Hamper direction is one unified employee-led workflow with optional Customer association. The existing Display-named workspace is the local runtime foundation; Context routing, authoritative Save and shared committed Picked Hamper List are not implemented in the inspected baseline.
**Current specification:** HMP-SPEC-05 plus [HMP-SPEC-06](./HMP-SPEC-06-CONTEXT-LIFECYCLE-AND-RUNTIME-ALIGNMENT.md), both drafts pending owner approval.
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

## Owner-confirmed capability model

Hamper Kit contains three peer Spotlight entry points:

- **Hamper Kit có sẵn:** read/present the ready-made kits supplied to the store by the upstream provider. Its feed has not yet been supplied or integrated.
- **Hamper trưng bày:** employees pick individual products not supplied as a prebuilt kit and prepare display hampers.
- **Hamper khách đặt:** employees prepare hampers/baskets in a customer planning context.

The landing page also contains **Danh sách Hamper đã pick** below the three Spotlights. It is an output/read surface for successfully committed Hamper trưng bày and Hamper khách đặt records only. It is not a fourth creation workflow and does not include the ready-made catalog by default.

Display and Customer consume the Seasonal normalized product projection for loose-product selection. Ready-made consumes its own upstream supplied-kit feed and may resolve validated references to Seasonal products where applicable; that feed contract is not yet available. Each capability owns a separate feature cache. The picked list has a separate committed-record replica/cache.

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

**Next delivery:** VS-01 Display discovery and composition, proceeding one View/flow/state at a time through ED + PCR-01 and an interactive prototype. The old “non-monetary only” limitation and ETL price-source audit are superseded by [Owner Decisions & Next Plan](./OWNER_DECISIONS_AND_NEXT_PLAN.md): Hamper owns interpretation of Seasonal `GIÁ BÁN HIỂN THỊ`; price parser fixtures and validation are required, while Seasonal remains the source authority.

## VS-01A Display discovery

Canonical detailed record: [HMP-VS-01A — Display Business & Experience Discovery](./view-specs/VS-01A-DISPLAY-DISCOVERY.md). It consolidates owner-confirmed Display business rules, employee journey, discovery/scan/detail/composition, price/stock/collection handling, motion and PCR-01 implications, plus the remaining design decisions. VS-01A is ready for owner review; VS-01B exploration starts only after acceptance.

## VS-01B Design Exploration

VS-01A is closed. The active exploration starts with [VS-01B-01 — Product Discovery & Selection](./view-specs/VS-01B-01-PRODUCT-DISCOVERY-EXPLORATION.md). Three different experience architectures are compared; the preliminary recommendation is Search-led Catalog, with a Desktop workbench variant tested and a Seasonal-specific scanner presentation converging into the same Product Detail. No direction is owner-approved yet.


## VS-01B owner direction update

Superseded exploration note: the current scope is one Hamper tự chọn workflow entered from the Hamper Kit within Seasonal Tết. Do not create separate Seasonal-origin and Self-selected business workflows, caches or commit paths. Preserve the established Seasonal entry continuity and follow the current unified ED contract. Search-led and Workbench patterns remain responsive design candidates, not fixed Mobile/Desktop assignments. ED and PCR-01 jointly shape the design and evaluation. See [VS-01B-01 §14](./view-specs/VS-01B-01-PRODUCT-DISCOVERY-EXPLORATION.md). This historical exploration artifact alone does not authorize runtime work; the current staged DEV Runtime authorization is recorded in [ROADMAP](./ROADMAP.md) and [HMP-SPEC-05](./HMP-SPEC-05-INTEGRATED-IMPLEMENTATION-PLAN.md).



## VS-01B scope clarification

The Hamper Kit UI and Seasonal → Hamper Kit opening transition already exist and are not redesign targets. The next work is opening an existing Self-selected Hamper from its representing card inside Hamper Kit, designing the card-to-workspace transition, the Self-selected Hamper's own art/background and interior layout, and return/context preservation. See [VS-01B-01 §15](./view-specs/VS-01B-01-PRODUCT-DISCOVERY-EXPLORATION.md).

## VS-01 continuation correction

The Seasonal → Hamper Kit opening transition and Hamper Kit UI already exist. The next slice is opening the existing Display Hamper from the existing card that represents/contains it inside Hamper Kit, then entering the Display workspace and returning to the same context. Do not create a separate Self-selected Hamper entity, new card, or replacement landing UI. Continue VS-01B product discovery exploration inside the Display interior. Canonical details: [VS-01B-01 §16](./view-specs/VS-01B-01-PRODUCT-DISCOVERY-EXPLORATION.md).


## VS-01 implementation audit correction

The existing Hamper Kit contains a `Hamper trưng bày` capability Spotlight, not a card for an already-created Hamper record. In current source it is a static article with focus/scroll behavior; no Display workflow is connected. The next step is to make this existing Spotlight the entry to the Display workspace and provide a return to the same Hamper Kit context. No new card/entity or redesign of Seasonal → Hamper Kit is needed. See [VS-01B-01 §17](./view-specs/VS-01B-01-PRODUCT-DISCOVERY-EXPLORATION.md).


## VS-01A closure status correction

The owner subsequently confirmed VS-01A closed after PR #382 merge. Earlier “ready for owner review” wording is historical and superseded. VS-01A business/experience requirements are accepted; detailed View design and prototype continue under VS-01B onward. No runtime implementation is implied.

The current next step is VS-01B, beginning from the existing Display capability Spotlight in Hamper Kit. See [VS-01B-01 §17](./view-specs/VS-01B-01-PRODUCT-DISCOVERY-EXPLORATION.md).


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

Execution gate: complete documentation alignment → CI green on exact PR head → merge DEV PR → re-audit merged main → Runtime implementation from verified main only. Production remains excluded. Each Runtime slice must align business, data/PCR-01 and ED together.
