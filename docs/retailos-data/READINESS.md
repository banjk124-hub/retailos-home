# RetailOS Data Readiness — Audit and Design

**Status:** Owner-directed design proposal; implementation pending.
**Baseline inspected:** DEV main 06a81ae51d498cf66e0bae4f4a4d5f82dfb98507.
**Scope:** Determine whether a specific data-backed action can proceed safely. This is not a global application loading state and does not own the business rule itself.

## 1. Source audit

- Seasonal processor diagnostics already persist waiting, processing, ready, stale, degraded and error states in IndexedDB. The diagnostics are separate from the Seasonal derived catalog, so a failed status write does not mutate last-known-good catalog data.
- Home's useHomeSharedDataStatus reads Shared Cache, Seasonal metadata and Seasonal processor status and maps them into Home indicators.
- Hamper's useHamperWorkspace loads catalog metadata and uses local catalog/price/stock/conflict checks for its existing save path. The inspected workspace does not consume getSeasonalProcessorStatus as an explicit source-processing readiness gate.
- Current Hamper readiness is therefore partial: some local mutation preconditions exist, but there is no single action-scoped readiness contract joining source processing, row/field validation, freshness and action requirements.
- Existing status is dataset/processor-oriented. It does not express whether a particular action can use a partial catalog or whether one missing field blocks only one operation.

## 2. Design principle

Readiness is an **action × data requirement** evaluation, not a single dataset boolean.

A page can be navigable while data is processing. A catalog can be partially usable. One quarantined row must not block unrelated rows. A missing optional field must not block the entire Feature. Only the operation whose required inputs are absent, invalid or outside its freshness policy is blocked.

The Feature owns the action's business requirements. Shared readiness infrastructure may evaluate declared requirements against source/processor/validation facts; it must not invent business rules.

## 3. Readiness dimensions

Evaluate separately:

1. **Source availability:** present, missing, integrity-invalid or last-known-good only.
2. **Processing state:** waiting, processing, committed, degraded or failed.
3. **Freshness:** current relative to the accepted source identity, stale within an allowed window, stale beyond policy, or unknown.
4. **Data quality:** complete, field-degraded, partial with quarantined rows, or dataset rejected.
5. **Output validity:** expected processor/schema identity, committed atomically, last-known-good, missing or corrupt.
6. **Action requirements:** exact fields/rows/relationships required by the operation.
7. **Continuity/conflict:** whether the user's current Working State remains compatible with the latest valid data and whether an explicit conflict rule applies.

Do not collapse these dimensions into one global status prematurely. Preserve diagnostics for the reason an action is limited.

## 4. Suggested action result

Conceptual result vocabulary:

- **available:** all required inputs are valid and current enough for the action.
- **available-partial:** action can proceed using an explicitly defined valid subset; affected rows/fields remain unavailable.
- **degraded:** action can proceed only under an accepted last-known-good or stale-data policy, with an explicit domain decision.
- **blocked:** required input is absent, invalid, unsafe or beyond the action's allowed freshness/conflict policy.
- **checking:** the result is not yet known; do not present it as ready.

A Feature may use a richer local result if its business workflow requires it. These labels are not mandatory UI copy.

## 5. Rules

- Navigation, Page/Tab/View/Overlay transitions and interaction feedback follow ED triggers; they do not wait for data readiness.
- PCR-01 controls when data-backed content and action results can be revealed or replaced.
- Background processing remains silent. Do not expose technical queue, Worker, sync or cache progress to employees.
- Keep last-known-good visible/readable where policy permits, but do not assume it is safe for every mutation.
- Re-evaluate only the affected action/row/region when data quality or source identity changes.
- Missing optional fields remain non-fatal unless an action declares them required.
- Quarantined rows remain isolated; they do not globally block the catalog.
- A save is blocked only by the inputs required for that save, not by unrelated missing data elsewhere.
- A page may render its structure, controls and honest empty/partial states while processing continues.
- Readiness must not duplicate feature calculations or become a second source of truth.

## 6. Integration contract

Each Feature declares:
- Action identifier and required input fields/relationships.
- Accepted source and processor identity/freshness policy.
- Whether partial data is permitted and which rows/fields are excluded.
- Last-known-good eligibility for read versus mutation actions.
- Conflict and Working State preservation behavior.

The shared evaluator receives source/processor/validation facts and returns a decision with reason codes. The Feature remains responsible for applying the decision to its own controls and business operations. ED owns how the limitation is communicated; PCR-01 owns continuity and reveal timing.

## 7. First implementation target

Use Seasonal/Hamper as the first integration because Seasonal already has processor diagnostics and Hamper already has a source-derived catalog and mutation preconditions.

Before changing code:
1. Build a complete action/input matrix after the owner re-describes the Hamper flow.
2. Decide which catalog states permit browsing, lookup, selection, quantity changes, save and archive in the new flow.
3. Add mixed-quality fixtures and LKG/freshness/conflict cases.
4. Wire readiness to the affected action only; preserve navigation and unrelated work.
5. Verify that status changes do not cause full-page resets, Working State loss or generic update notifications.

No new UI progress indicator, database migration, remote service or Production change is implied.
