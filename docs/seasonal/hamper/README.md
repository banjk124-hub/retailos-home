# Hamper & Product Workspace

**Baseline reviewed:** DEV `main` `06a81ae51d498cf66e0bae4f4a4d5f82dfb98507` (2026-12-14). PR #339 rebuild is merged. Production rollout is not claimed.

This is the technical authority for Hamper and its evolution toward Product Workspace. [HAMPER_WORKSTREAM_ROADMAP.md](../HAMPER_WORKSTREAM_ROADMAP.md) owns HMP-01..12 sequencing; this tree owns technical facts, status, evidence and gaps.

| Document | Responsibility |
|---|---|
| [SYSTEM.md](./SYSTEM.md) | Runtime architecture and component ownership |
| [DATA_PIPELINE.md](./DATA_PIPELINE.md) | TỒN GIÁ, Seasonal normalization, identity and validation |
| [LOCAL_STATE.md](./LOCAL_STATE.md) | IndexedDB, caches, Working State and lifecycle |
| [PERSISTENCE_SYNC.md](./PERSISTENCE_SYNC.md) | Supabase schema/RPC/RLS and saved-Hamper sync |
| [EXPERIENCE.md](./EXPERIENCE.md) | Product Explorer direction and ED/PCR-01 |
| [INTEGRATION_MAP.md](./INTEGRATION_MAP.md) | ADR-043/045, Data, Journey/Shell, ED/PS/PCR-01, AUTH and Cloud boundaries |
| [IMPLEMENTATION_STATUS.md](./IMPLEMENTATION_STATUS.md) | HMP status and source-review findings |
| [TESTING_ACCEPTANCE.md](./TESTING_ACCEPTANCE.md) | Automated coverage, CI/DEV evidence and runtime gates |
| [HISTORY.md](./HISTORY.md) | Append-only decisions and progress |

## Owner-confirmed business model

1. **Operational / Display Hamper:** saved list for product display/preparation or hand-over; not stock reservation, stock issue or sales order. Checkout barcode generation is deferred.
2. **Customer Consultation Hamper:** saved consultation proposal. Customer details are optional; one consultation/customer may contain multiple Hamper sets.
3. **Temporary Working Basket:** device-local temporary selection; not a saved Hamper, not Cloud-persisted and not synchronized across devices.

The previously documented Product Explorer / Temporary Working Basket / saved-Hamper target is provisional, not an approved or frozen business flow. The owner will re-describe the complete process before the next domain model and experience are selected.

**Implementation distinction:** current merged code provides the Tết saved-Hamper workflow and employee-scoped local Working State/draft. It does not yet implement the complete three-purpose model, a separate Consultation entity or a standalone Temporary Working Basket.

## Cross-domain invariants

- One RetailOS App represents one store; no SITE/tenant partition inside this App without a separate owner decision.
- Data Platform Shared Local Cache owns committed source snapshots; Seasonal owns normalized row-preserving derived rows; Hamper owns price/search projection, local Working State and saved-Hamper workflow.
- Supabase stores explicitly saved shared Hamper state and mutation idempotency; it is not the routine product-catalog read path.
- Cloudflare distributes source snapshots; it is not the Hamper database or Temporary Working Basket transport.
- AUTH establishes employee identity/session across devices with separate per-device sessions and protects trusted data boundaries. It does not define Hamper business purposes or feature permissions.
- RLS/session/RPC checks protect data access; they are not a business permission matrix.
- Background processing is silent. Last-known-good remains until a valid replacement commits.
- ED owns experience/interaction timelines. PCR-01 governs when data-backed content is valid to replace. Neither prescribes one CSS framework, animation engine or visual template.

Keep states separate: source implemented → automated test covered → CI verified → DEV deployed → database applied → runtime verified → Production approved/deployed.


## Current owner direction (2026-12-14)

1. Keep existing Data Platform, Shared Cache and Feature Cache mechanisms stable; do not add generic orchestration or validation infrastructure without evidence.
2. The Seasonal Tết parser's all-or-nothing handling of malformed rows is a confirmed, feature-specific issue to evaluate; it does not define validation rules for other Features.
3. Wait for the complete business-flow re-description. Do not assume the current draft, Product Explorer or Working Basket model will survive.
4. Apply full ED and PCR-01 together to the complete business description. ED remains responsible for the full experience and interaction design; PCR-01 remains integrated with data and background processing. Neither is reduced to a UI-only or data-only checklist.

Repeated GOLDCODE values and BARCODE changes are not automatic data-quality failures. Upstream ETL tracing is out of scope. Feature-specific or shared patterns may be used when justified by the new flow.
