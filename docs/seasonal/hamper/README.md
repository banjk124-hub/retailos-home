# Hamper & Product Workspace


> **Current execution authority — 2026-12-17:** The [Hamper Product Completion Charter](./HAMPER_PRODUCT_COMPLETION_CHARTER.md) owns the RA-01–RA-07 sequence and current completion definition. Older HMP-RD / VS-01–VS-06 notes below are retained as historical implementation and design records; they do not override the reassessment.
>
> **Active implementation:** PR [#370](https://github.com/banjk124-hub/retailos-home/pull/370), branch `docs/hamper-ra01-ra02-audit`. RA-01/02/02B and RA-04 audits are recorded; RA-03A–E implementation is in place; the unused Draft Library UI component has been retired after consumer proof. CI #4087 / run `49974715864` passed on implementation HEAD `de6d2f0bf568069421872c18b6b2dbe209ff58f3`; preflight, build, both Workers, responsive/runtime and IndexedDB/recovery passed. Subsequent documentation reconciliation commits are covered by the live PR checks.
>
> **Still open after this implementation slice:** RA-03F physical-store/RPC/deployed-client compatibility proof; authenticated DEV transaction/recovery tests; two-device/reconnect/account-switch; physical iOS/Android and accessibility acceptance. PR #370 is being finalized for merge as the audited source/documentation slice; merge only after the latest exact-head checks are green. These runtime/device gates remain explicit follow-up work. No Production change is authorized.
>
> Current architecture: uncommitted work is transient local Working State; Working Session is a device-local recovery envelope, not a Draft business entity. Explicit successful Commit is the shared-state boundary. See [RA-03 architecture](./RA03_TRANSIENT_WORKING_STATE_ARCHITECTURE.md) and [implementation cutover](./RA03_IMPLEMENTATION_CUTOVER.md).
>
> ---

**Current repository baseline:** DEV `main` post-PR #366 squash merge `91875f2cbdab50adb51941d5464221710a215b66` (2026-12-16). VS-01 PR #365 and VS-02 PR #366 are merged. Their implementation/browser/CI evidence remains recorded per exact tested head; Production rollout is not claimed.


## Historical ED remediation snapshot — 2026-12-16

- VS-01 and VS-02 are **implemented and merged**, but their **ED realization is Partial / remediation required**. Implementation completion and ED closure are separate states.
- Canonical ED engineering tree and proactive build-time duties: [ED-ENGINEERING-TREE.md](../../experience-design/ED-ENGINEERING-TREE.md).
- ED-AUDIT-01 forensic findings and continuation state, including video-correlated Shell/overlay root causes and expanded §§10–11 coverage of visual/component craft, motion/rendering, platform, modal lifecycle and test observability: [ED_AUDIT_01_FORENSIC_EXPERIENCE_AUDIT.md](./ED_AUDIT_01_FORENSIC_EXPERIENCE_AUDIT.md).
- Feature-level status and evidence matrix: [FEATURE-EXPERIENCE.md](../../experience-design/features/hamper/FEATURE-EXPERIENCE.md) §§12–15.
- Continue remediation only within VS-01/VS-02 until ED and acceptance gates close. VS-03..VS-06 remain planned, not started. RD-06 physical-device/two-device acceptance remains future work.
- PCR-01 data ownership, LKG, explicit Add, transient local Working State, owner isolation, CAS and recovery boundaries remain protected during ED remediation.

This section is a historical ED remediation snapshot. Current execution authority is the Hamper Product Completion Charter and RA-01–RA-07 sequence; [HAMPER_WORKSTREAM_ROADMAP.md](../HAMPER_WORKSTREAM_ROADMAP.md) retains earlier HMP-01..12 evidence and dependencies.

| Document | Responsibility |
|---|---|
| [BUSINESS_DOMAIN_CONTRACT.md](./BUSINESS_DOMAIN_CONTRACT.md) | Current owner-confirmed business vocabulary, state boundaries, pricing semantics and acceptance contract |
| [ED_EXPERIENCE_ARCHITECTURE.md](./ED_EXPERIENCE_ARCHITECTURE.md) | HMP-RD-02 complete experience architecture: surfaces, journeys, desktop/mobile composition, visual language, motion and overlap audit |
| [PCR01_DATA_ARCHITECTURE.md](./PCR01_DATA_ARCHITECTURE.md) | HMP-RD-03 PCR-01 mapping: data ownership/readiness, catalog LKG, multi-draft Working State, commit, Realtime and reconciliation |
| [RD04_PERSISTENCE_INTEGRATION.md](./RD04_PERSISTENCE_INTEGRATION.md) | HMP-RD-04 physical persistence contract: IndexedDB migration, nested committed schema, RPC/RLS, idempotency and authoritative reconciliation |
| [SYSTEM.md](./SYSTEM.md) | Runtime architecture and component ownership |
| [DATA_PIPELINE.md](./DATA_PIPELINE.md) | TỒN GIÁ, Seasonal normalization, identity and validation |
| [LOCAL_STATE.md](./LOCAL_STATE.md) | IndexedDB, caches, Working State and lifecycle |
| [PERSISTENCE_SYNC.md](./PERSISTENCE_SYNC.md) | Supabase schema/RPC/RLS and saved-Hamper sync |
| [EXPERIENCE.md](./EXPERIENCE.md) | Historical experience baseline; current target is defined by BUSINESS_DOMAIN_CONTRACT.md and ED_EXPERIENCE_ARCHITECTURE.md |
| [INTEGRATION_MAP.md](./INTEGRATION_MAP.md) | ADR-043/045, Data, Journey/Shell, ED/PS/PCR-01, AUTH and Cloud boundaries |
| [RD05_FEATURE_IMPLEMENTATION.md](./RD05_FEATURE_IMPLEMENTATION.md) | Current vertical-slice implementation, ED/PCR-01 gates, TD governance and acceptance status |
| [IMPLEMENTATION_STATUS.md](./IMPLEMENTATION_STATUS.md) | Historical pre-RD-04 source-audit baseline; not current implementation status |
| [TESTING_ACCEPTANCE.md](./TESTING_ACCEPTANCE.md) | Automated coverage, CI/DEV evidence and runtime gates |
| [HISTORY.md](./HISTORY.md) | Append-only decisions and progress |

## Current owner-confirmed business model

The canonical domain contract is [BUSINESS_DOMAIN_CONTRACT.md](./BUSINESS_DOMAIN_CONTRACT.md). It supersedes the earlier provisional three-purpose model and Temporary Working Basket conversion flow.

- **Display Collection:** staff-prepared product collection for display or hand-over. No stock reservation, stock issue, sales order or POS bundle barcode is implied.
- **Customer Collection:** one customer planning context with required name, phone, planned set count and expected budget per set. One collection can contain multiple Gift Sets.
- **Gift Set:** one distinct composition. Repeated identical physical sets are represented by `set_quantity`; different compositions are separate Gift Sets.
- **Product Line:** a catalog row within a Gift Set with `quantity_per_set`, independent from `set_quantity`.
- **Working Draft:** multiple independent, device-local unfinished drafts; no realtime or cloud commit on autosave.
- **Committed Collection:** atomically saved shared record with revision and idempotency protection.
- **Replicated Cache:** per-device projection updated only after a successful commit event and reconciled against the authoritative committed source.

Catalog is the Hamper entry view. Browsing and inspecting products do not create a draft; the first Add action creates or targets the intended Working Draft and Gift Set.

The detailed domain contract deliberately leaves physical schema/RPC design, discount policy and price-refresh policy to dependent PRs. POS bundle-code integration remains deferred.

**Current source distinction:** PR #364 merged the IndexedDB v4 multi-draft foundation, nested Supabase persistence/RPC contract and app-scoped authoritative reconciliation. HMP-RD-05 VS-01 supplies the Catalog-first ED journey and local Working Draft flow; VS-02 adds the full owner-scoped Draft Library, local quarantine and recovery, rename/delete CAS and per-Draft workspace context (IndexedDB v5). Later slices own the Gift Set Editor, Collection Review/Commit, Picked library and legacy retirement.

## RD-02 experience direction

[ED_EXPERIENCE_ARCHITECTURE.md](./ED_EXPERIENCE_ARCHITECTURE.md) is the design authority for the redesigned experience. It separates Catalog, Product Detail, Add Destination, Draft Library, Gift Set Editor, Collection Review, Picked Gift Baskets and Collection Detail. It also specifies separate Desktop/Mobile compositions, a mobile Product Detail preview landing state, feature-specific motion choreography, ED ↔ PCR-01 boundaries and a cross-surface overlap/no-occlusion audit.

PR #362 is merged and its exact-head CI passed. RD-02 remains the experience architecture authority; VS-01 and VS-02 implementation/browser acceptance are complete under PR #365 and PR #366, while ED realization remains Partial pending ED-AUDIT-01 remediation. Remaining feature journeys and physical-device validation are separate later gates.

## RD-03 data direction

[PCR01_DATA_ARCHITECTURE.md](./PCR01_DATA_ARCHITECTURE.md) maps every RD-02 surface to data selectors, allowed mutations, readiness and failure behavior. It preserves the existing Data Platform → Seasonal Derived Cache → Hamper Feature Cache pipeline, defines the local multi-draft aggregate, durable local writes, explicit commit intent, revision/idempotency recovery and commit-only event reconciliation.

Source findings: existing Working State is one record keyed by employee `userId`; catalog derivation already runs from authenticated App runtime; current Broadcast can be applied directly as a cache snapshot, while the target treats it as an invalidation hint and reconciles authoritative committed state. Current route-owned Realtime subscription is a gap for app/session cache replication.

RD-03 is the PCR-01 data architecture authority. RD-04 translated its approved persistence/integration scope into implementation; RD-05 consumes that foundation. The historical statement that RD-03 was documentation-only describes the architecture phase, not the current runtime.

## Cross-domain invariants

- One RetailOS App represents one store; no SITE/tenant partition inside this App without a separate owner decision.
- Data Platform Shared Local Cache owns committed source snapshots; Seasonal owns normalized row-preserving derived rows; Hamper owns price/search projection, local Working Drafts and saved-Collection workflow.
- Supabase stores explicitly committed shared Collections and mutation idempotency; it is not the routine product-catalog read path.
- Cloudflare distributes source snapshots; it is not the Hamper database or local Working Draft transport.
- AUTH establishes employee identity/session across devices with separate per-device sessions and protects trusted data boundaries. It does not define Hamper business purposes or feature permissions.
- RLS/session/RPC checks protect data access; they are not a business permission matrix.
- Background processing is silent. Last-known-good remains until a valid replacement commits.
- ED owns experience/interaction timelines. PCR-01 governs when data-backed content is valid to replace. Neither prescribes one CSS framework, animation engine or visual template.

Keep states separate: source implemented → automated test covered → CI verified → DEV deployed → database applied → runtime verified → Production approved/deployed.

## Current owner direction (2026-12-15)

1. Keep existing Data Platform, Shared Cache and Feature Cache mechanisms stable; do not add generic orchestration or validation infrastructure without evidence.
2. The Seasonal Tết parser's all-or-nothing handling of malformed rows is a confirmed, feature-specific issue to evaluate; it does not define validation rules for other Features.
3. Use BUSINESS_DOMAIN_CONTRACT.md as the current business authority; earlier Product Explorer/Working Basket and Customer Consultation models are superseded.
4. Apply full ED and PCR-01 together to the complete business description. ED remains responsible for the full experience and interaction design; PCR-01 remains integrated with data and background processing. Neither is reduced to a UI-only or data-only checklist.
5. Use ED_EXPERIENCE_ARCHITECTURE.md as the HMP-RD-02 experience authority. RD-03 must preserve its journeys while mapping source validity and lifecycle; it may identify infeasible states and propose explicit corrections rather than silently weakening the experience.

Repeated GOLDCODE values and BARCODE changes are not automatic data-quality failures. Upstream ETL tracing is out of scope. Feature-specific or shared patterns may be used when justified by the new flow.
\n\n## RD-04 persistence and integration

[RD04_PERSISTENCE_INTEGRATION.md](./RD04_PERSISTENCE_INTEGRATION.md) is the physical persistence and integration authority.

PR #364 is merged. It implemented IndexedDB v4 stores and multi-draft APIs, v3 migration with UUID-safe nested identities, local commit-intent recovery, nested repository RPC wrappers, and an app/session-scoped Realtime invalidation subscriber that fetches authoritative Collection state before committing the local Replicated Cache.
The `hamperCommitCoordinator.ts` integration path now binds these layers: stable local payload fingerprint → persisted request intent → idempotent server RPC → authoritative read → cache commit → local intent resolution. Unknown outcomes retry with the same request ID; superseded revisions preserve the Draft.

DEV PROTOTYPE has applied migration versions `20261215163200` through `20261215163415`. Backfill and SQL contract assertions passed. An authenticated transaction test covered create, idempotency, payload mismatch, update/revision conflict, archive and authoritative snapshot behavior; the test transaction was rolled back. RLS/grants and Supabase advisors were checked. Production remains untouched.

**RD-04 disposition:** Closed and merged in PR #364. RD-05 VS-01 and VS-02 are browser-validated; remaining journeys and legacy retirement are assigned to VS-03..VS-06. Two-device/physical-device acceptance belongs to RD-06.


## ED-RECON-02C implementation checkpoint — PR #367

Source remediation is now committed on the existing Draft PR:
- Hamper blocking overlays coordinate the persistent Shell and the shared reference-counted body-scroll lock.
- Draft Library rename/delete dialogs report their active lifecycle to the Page owner.
- Modal focus handling filters hidden/inert controls and restores focus only to a connected trigger.
- Scanner focus containment and Escape route through its existing close coordinator; Hamper retains the scanner until the camera/presentation close milestones complete.
- Mobile Draft Library reserves bottom space for the persistent Shell Dock.
- A new authenticated Shell/Journey fixture and Playwright suite cover the actual Tết → Hamper entry path and key overlay interactions.

**Verification:** CI #4018 / run `49849128483` verified the Draft action-menu/delete/focus path after fixing the mobile stacking order (`875d59f`). Its only failure was the Dock geometry assertion: the Shell Dock is at the top, not bottom. The test now checks the content top against Dock bottom (`0f1b4ce`). See [ED_AUDIT_01](./ED_AUDIT_01_FORENSIC_EXPERIENCE_AUDIT.md) §§12.5–12.7 for evidence and screenshots. A fresh exact-head CI is required before 02C closes. The follow-up source review also removed duplicate Dock bottom padding (the Shell Page already owns it) and changed the geometry assertion to test the actual scroll end; scanner UA simulation now occurs before Hamper mounts. Details and commit SHAs are in ED_AUDIT-01 §12.5. No physical camera, iOS/Android, screen-reader or performance acceptance is claimed here.
