# RA-01 + RA-02 — Hamper Business & Experience Source Audit

**Status:** First-pass repository forensic audit completed; owner-policy decisions and runtime observations remain open.  
**Date:** 2026-12-17  
**Repository baseline:** DEV main `f1bef8b054c58cbec80a30f19f9641bc68c7a95b` (PR #368 merge).  
**Governing authority:** [HAMPER_PRODUCT_COMPLETION_CHARTER.md](./HAMPER_PRODUCT_COMPLETION_CHARTER.md).  
**Scope:** Business lifecycle/capability discovery (RA-01) and active source/UI/ED inventory (RA-02). Not a claim of user research, live database audit, physical-device acceptance or implementation completion.

---

## 1. Executive findings

Hamper is not a complete end-to-end product. VS-01 and VS-02 delivered a Catalog-first selection experience and a user-facing multi-Draft management experience. They do not complete the actual Hamper lifecycle.

The active route still exposes the incorrect Draft entity model. This is not merely copy: it is wired to owner-scoped Draft CRUD, active-draft pointers, local revisions, quarantine/recovery and a commit coordinator that consumes Draft records.

The active Catalog-first route has product discovery, product inspection, add-to-workspace, a partial Gift Set inspector and local persistence. The inspected active route does not expose a full Gift Set lifecycle, full Collection review, explicit commit or a complete committed-Hamper library/detail/edit journey.

A legacy flat Hamper workspace has saved-list/open/archive capabilities, but it is a different architecture: one flat product list rather than nested Collection → Gift Set → Product Line. It is not the target solution.

### Highest-impact findings

1. Draft entity / Draft Library remains embedded in active UI and data contracts.
2. Gift Set editing is partial: active route selects a set and edits/removes Product Lines, but no complete set lifecycle or set-quantity editor was found.
3. No active review/commit surface or call to `hamperCommitCoordinator` was found in `HamperCatalogExperience.tsx`.
4. Commit infrastructure exists, but its coordinator accepts owner + draft ID and deletes the Draft after successful commit. Its technical guarantees are useful; its domain boundary is wrong for the corrected lifecycle.
5. The committed list/detail path is legacy flat UI. Nested repository and sync infrastructure exist separately.
6. Pricing, stock, edit-existing, interrupted-session retention, concurrency and operational output policies remain open.
7. Existing ED audit findings remain open: overlays, feedback ownership, mobile composition, Shell/Dock, element-level motion, accessibility and device acceptance.

**Evidence boundary:** repository documents, active route/components, hooks, local stores, repository/coordinator and test inventory were inspected. No live browser, DEV database session, physical iPhone/Android or staff observation was performed. Source presence is not runtime proof.

---

## 2. RA-01 — business lifecycle reconstruction

### 2.1 Correct lifecycle

The employee prepares a Hamper. Before explicit confirmation there is only transient local working data/cache. After successful authoritative commit there is a real committed Hamper. Realtime communicates committed changes/invalidation; receiving devices reconcile the same committed record from the authoritative source.

Do not expose these as separate business objects:
- Working Draft with its own user-managed `draft_id`;
- Draft Library with create/resume/inspect/rename/delete;
- conversion of a Draft into a different committed entity.

Transient work may require durability, recovery and cleanup. Those are data-lifecycle capabilities, not a Draft business object.

### 2.2 End-to-end business journey

| Stage | Employee intent | Business effect | Data boundary | Current source status |
|---|---|---|---|---|
| Enter Hamper | Start preparing a gift collection | No committed record | Session context | Tết launcher + Catalog route exist |
| Browse/search/scan | Find products | Read only | Catalog Feature Cache/LKG | Implemented |
| Inspect product | Understand price, promotion, stock, identity | Read only | Presentation/pending intent | Implemented |
| Add product | Include product in work | Transient work changes | Local durable cache | Implemented, but framed as Draft destination |
| Compose Gift Sets | Group products into configurations | Transient work changes | Local aggregate | Partial |
| Customer planning | Enter customer expectations | Transient work changes | Local aggregate | Initial create form only |
| Review | Check sets, lines, quantities, totals and issues | No commit yet | Derived review projection | No complete active surface found |
| Confirm/commit | Publish Hamper | Create/update authoritative record | Idempotent atomic mutation | Infrastructure exists; active UI not found |
| Post-commit | Show confirmed outcome | Shared business record exists | Receipt + committed cache | Sync infrastructure exists |
| Other device | See same Hamper | Read committed record | Invalidation + reconciliation | Infrastructure exists; device acceptance open |
| Browse committed Hampers | Find previous confirmed Hamper | Read only | Committed cache | Legacy flat list only |
| Edit committed Hamper | Change prior record | New revision after commit | Base revision + edit session | Policy/UI not established |
| Archive | Remove from active list | Revisioned archive | Authoritative tombstone | Legacy UI + nested infrastructure |
| Exit unconfirmed work | Stop without publishing | No committed record | Retain/recover or clear transient cache | Current Draft Library is not the correct UX |

### 2.3 Confirmed invariants retained

- Collection types: Display and Customer.
- Customer fields: name, phone, planned set count, budget per set.
- One Collection may contain multiple Gift Sets.
- Different compositions remain separate Gift Sets; identical repeated sets use `set_quantity`.
- Product Line `quantity_per_set`, Gift Set `set_quantity`, and Customer `planned_set_count` are distinct.
- Planned and actual set counts remain distinct; their difference is not automatically a commit failure.
- Product price/promotion and Gift Set adjustment are separate layers.
- Catalog uses existing TỒN GIÁ → Seasonal/Hamper Feature Cache; no second catalog pipeline.
- Product row identity must not be collapsed solely by GOLDCODE/BARCODE.
- Barcode scan is product lookup/selection.
- Hamper is not stock reservation, stock issue, sales order or POS transaction.
- POS bundle-code/checkout integration remains deferred.
- Explicit successful commit is the shared-state boundary.
- Realtime is an invalidation signal, not authority or a transport for uncommitted work.

### 2.4 Capability register

Status: **Partial** = source exists but full journey unproven; **Legacy** = old flat path; **Infrastructure** = service/data layer without employee journey; **Not found** = no active implementation found; **Open** = business policy unresolved.

| Capability | Current status | Gap / target |
|---|---|---|
| Tết/Hamper entry | Partial | Reassess seasonal navigation and task entry |
| Catalog landing/search | Partial | Search exists; filtering/sorting/category and operational discovery need audit |
| Barcode lookup | Partial | UI integration exists; physical-device acceptance open |
| Product Detail | Partial | Price/stock/promotion/identity shown; verify refresh while open and return continuity |
| Add Product | Partial | Replace Draft destination with active Hamper/session + Gift Set intent |
| Transient work cache | Infrastructure in Draft store | Re-model without user-managed Draft entity |
| Display/Customer type | Partial | Initial destination form; make purpose part of task context |
| Customer planning | Partial | Create-only form; editing, variance and privacy behavior incomplete/unproven |
| Multiple Gift Sets | Data contract exists | Full active editor not found |
| Create Gift Set | Partial | First set is created implicitly on first add; explicit add-another action not found |
| Rename Gift Set | Not found | Confirm need, then implement |
| Reorder Gift Sets | Data sort order exists | Employee action/UI not found |
| Duplicate Gift Set | Not found | Candidate requiring business validation |
| Remove Gift Set | Not found | Define empty/last-set behavior |
| Set quantity | Data contract exists | Active UI control not found |
| Add Product Line | Partial | Implemented; validate duplicate-row/line semantics |
| Edit quantity per set | Partial | Implemented |
| Remove Product Line | Partial | Implemented; empty-set/undo behavior needs ED review |
| Price baseline/provenance | Partial | Existing baseline; price drift policy open |
| Product promotion | Partial | Projection/detail exists; expiry and no-double-application acceptance |
| Gift Set discount/adjustment | Open | No implementation until policy is confirmed |
| Stock validation | Partial/Open | Current UI blocks unknown/zero stock add and warns line; policy must be confirmed |
| Per-set/group/Collection totals | Partial | Active inspector shows active-set subtotal only |
| Collection review | Not found | Required full review surface |
| Explicit commit | Infrastructure only | No active route call to coordinator found |
| Unknown commit outcome | Infrastructure only | Must reconcile same request ID before retry/cleanup |
| Committed Hamper list | Legacy | Rebuild as committed-only nested list |
| Committed Hamper detail | Legacy/infrastructure | Nested detail journey not established |
| Edit committed Hamper | Open | Revision-bound edit policy and UI absent |
| Archive | Legacy + infrastructure | Integrate nested list/detail; archive-history semantics open |
| Restore archived Hamper | Open/not found | Confirm whether staff need it |
| Cross-device replication | Infrastructure | Two-device/reconnect/Replay acceptance open |
| Offline committed read | Infrastructure | Cache miss/stale behavior needs runtime validation |
| Offline transient work | Partial | Draft store exists; correct session recovery UX needed |
| Employee isolation | Infrastructure/partial | Preserve without exposing Draft entity model |
| Multi-tab concurrency | Partial/open | Explicit work-session concurrency policy needed |
| Print/export/share/picking output | Not found | Operational discovery required |
| Handover/reporting | Not found | Candidate only; do not assume scope |
| POS/stock reservation | Explicitly deferred | Remain out of scope unless owner changes direction |

### 2.5 Business decision register

Do not silently convert these into implementation rules.

| ID | Open decision | Required clarification |
|---|---|---|
| BIZ-01 | When is transient work first persisted? | On entering a task, choosing type, or first meaningful edit/add? |
| BIZ-02 | Interrupted work | Auto-resume, explicit recovery prompt, or both? |
| BIZ-03 | Retention/cleanup | Manual, after commit, age-based, owner switch, storage pressure? |
| BIZ-04 | Multiple concurrent uncommitted tasks | Can one employee prepare several Hampers simultaneously? |
| BIZ-05 | Shared-device handover | What happens when employee identity changes mid-session? |
| BIZ-06 | Edit committed Hamper | Revision-bound local edit session or another explicitly approved model? |
| BIZ-07 | Gift Set adjustment | Types, per-set/group application, stacking, rounding |
| BIZ-08 | Price drift | Block, warn, require acknowledgement or preserve captured price? |
| BIZ-09 | Stock policy | Advisory or blocking; line-level versus aggregate demand across repeated sets |
| BIZ-10 | Duplicate Product Line | Merge same source row into quantity or preserve separate lines? |
| BIZ-11 | Empty set/Collection | Allowed while working? Must all sets contain lines at commit? |
| BIZ-12 | Planned/actual mismatch | Confirm commit remains allowed regardless of mismatch |
| BIZ-13 | Archive history/restore | Is archive terminal for staff UI or should restore/history exist? |
| BIZ-14 | Customer lifecycle | Are quotation, approval, delivery and payment out of scope? |
| BIZ-15 | Output/handover | Is print/export/share/picking list required in real store operations? |
| BIZ-16 | Employee permissions | Who may create/edit/archive; current docs say frontend gating plus App-boundary RLS |

The owner-confirmed correction to Draft is already decided; do not ask the owner to repeat it.

---

## 3. RA-02 — route, surface and component inventory

### 3.1 Entry and navigation

| Layer | Source | Current behavior |
|---|---|---|
| Tết overview | `src/features/seasonal/TetSeasonalPage.tsx` | Overview with “Danh mục sản phẩm Tết” and “Hamper Kit” marked “Sắp triển khai”; “Hamper tự chọn” is active |
| Route adapter | `HamperBuilder.tsx` | Adapter to Catalog-first experience |
| Active experience | `HamperCatalogExperience.tsx` | Catalog, detail, destination, local working inspector, Draft Library, scanner and delete confirmation |
| Legacy workspace | `useHamperWorkspace.ts` | Single flat Working State and saved-Hamper flow |

The active Hamper is the custom Hamper workspace only. Do not silently fold ready-made Hamper Kit or Seasonal product catalog into this scope.

### 3.2 Active/legacy component inventory

| Component/module | Observed responsibility | Disposition to assess |
|---|---|---|
| `HamperCatalogExperience.tsx` | Active route composition and most interactions | Active; redesign around corrected lifecycle; avoid mechanical component splitting |
| `HamperProductResults.tsx` | Separate result-row component | Prove active consumer; active route also renders results inline |
| `HamperProductDetailSheet.tsx` | Separate Product Detail sheet | Prove consumer; active route defines local ProductDetail |
| `HamperDraftLibraryView.tsx` | Draft list, resume, rename/delete, quarantine export/restore | Active but business model conflicts; recovery capability may remain under another UX |
| `HamperLibraryView.tsx` | Legacy committed list mixed with dirty local Draft card | Replace with committed-only nested list/detail |
| `HamperSelectedProductsPanel.tsx` | Legacy flat Product Line list, quantity, remove, name and save/conflict | Legacy flat basket; not nested Gift Set editor |
| `HamperArchiveConfirmation.tsx` | Legacy archive confirmation | Reassess/reuse semantics in committed Hamper journey |
| Local `ProductDetail` | Desktop inspector/mobile sheet content | Active; inspect duplicate detail component |
| Local `DraftSummary` | Draft list summary | Replace with session/recovery summary if required |

### 3.3 Active surfaces and findings

**A. Catalog**
- Search by product name, GOLDCODE and barcode; clear query.
- Catalog freshness date and readiness state.
- Product rows: image/placeholder, source, name, applied/regular price, promotion, stock.
- Product row opens detail; “Chọn” opens detail rather than mutating immediately.
- Barcode scanner is rendered through a portal under `document.body`.
- Empty catalog, discovery/no-query and no-result states exist.

Gaps: search UI is query-centric; filter/sort/category behavior not found in active view. Product add currently requires valid price, known positive stock and unambiguous row identity. This is a business rule embedded in UI that must be reconciled with stock policy. Active inline results and separate `HamperProductResults` create possible duplicate ownership.

**B. Product Detail**
- Image, source, name, applied/regular price, promotion, stock and savings.
- GOLDCODE/BARCODE identity.
- Pending quantity and Add action.
- Desktop contextual inspector; mobile sheet.
- Focus return to originating product.

Gaps: prove exact price/stock behavior when catalog refreshes while open; keyboard/touch/focus and physical device; verify whether `HamperProductDetailSheet` is unused duplication.

**C. Add Destination**
- “Thêm vào bộ quà nào?”
- Existing Draft versus create new.
- Display/Customer, Collection name, Customer fields, first Gift Set name.
- Existing Draft and Gift Set selection.
- Add writes through Draft store.

This is the highest-priority model mismatch. Keep the concept of choosing the active Hamper/Gift Set destination only if the employee has more than one valid target; remove Draft entity language and lifecycle. Collection purpose/customer planning should be established as task context, not hidden as a side effect of first Add.

**D. Active working inspector**
- Active Draft name/type and “Lưu tự động trên thiết bị này”.
- Gift Set selector.
- Product Lines, quantity-per-set stepper and remove.
- Active-set subtotal.
- Price and stock warnings.
- Link to Draft Library.

Gaps: no active `setQuantity` editor; no complete create/rename/reorder/duplicate/remove Gift Set controls; no Customer planning edit surface; no full group/Collection totals or review. This is a partial inspector, not a complete Gift Set Editor.

**E. Draft Library**
- List/count, inspect/resume, rename/delete.
- Quarantine export/restore.
- Employee/device-local explanation.

The user-facing business library conflicts with the corrected lifecycle. Quarantine/raw recovery may remain a technical capability but should be re-homed under transient-session recovery/diagnostics. Multiple simultaneous local sessions and rename are not automatic requirements.

**F. Review/commit**
- No active Collection review surface found in `HamperCatalogExperience.tsx`.
- Active component does not import or call `hamperCommitCoordinator`.
- Coordinator is owner + draft-ID based and deletes Draft after successful commit.
- Coordinator validation currently requires at least one Gift Set and at least one Product Line in each set.

Therefore commit infrastructure and active employee journey are disconnected.

**G. Committed list/detail**
- Legacy `HamperLibraryView` shows shared saved Hampers, opens one and archives it.
- Same surface also mixes in a dirty local “BỘ QUÀ ĐANG LÀM” card.
- `useHamperWorkspace.ts` is a 53k-character legacy single-workspace hook with one selected saved Hamper and one flat Product Line array.
- `hamperRepository.ts` contains legacy flat and newer nested Collection APIs.
- Active Catalog-first route has no dedicated nested Picked Hamper list/detail/revision editor.

A committed Hamper library is required; the legacy mixed library is not the final experience.

### 3.4 ED ownership findings

1. Product Detail, destination, mobile working inspector, scanner, delete confirmation and Draft Library dialog state are coordinated in/around one large active experience.
2. Shell overlay suppression and body scroll lock exist, but the previous ED audit found authenticated Shell/Journey, Dock and stacking-context acceptance incomplete.
3. Scanner portal fix is present and must remain isolated from scanner engine changes.
4. Notice/error can appear in page flow and owned child regions; define one feedback owner per operation and stable layout.
5. Do not split the large component mechanically before defining domain commands and surface ownership.
6. CSS families include `hamper-vs01.css`, `hamper-vs02.css`, and legacy `hamperBuilder.css`; trace import and selector consumers before retirement.
7. Existing EA-01..EA-09 and ED-RECON findings remain open; RA-02 does not close them.

---

## 4. Data/source ownership map

| Module | Observed responsibility | Target disposition |
|---|---|---|
| `hamperCatalogSync.ts` | App/session Catalog processor | Keep if valid; unrelated to Draft entity |
| `hamperPricing.ts` | Row identity, price parsing/baseline, product resolution | Keep; reassess policy |
| `hamperLocalStore.ts` | IndexedDB Catalog, legacy Working State, Draft stores, committed cache, mutation journal | Separate Catalog, transient work, committed cache; migrate safely |
| `hamperDraftStore.ts` | Multi-Draft CRUD, active pointer, revisions, quarantine, commit intent | Reassess API boundary; retain useful durability/recovery/intent primitives |
| `hamperRepository.ts` | Legacy flat and nested committed APIs | Preserve committed operations; retire flat compatibility only after proof |
| `hamperCommitCoordinator.ts` | Draft → intent → idempotent RPC → authoritative read → cache → Draft delete | Rework around transient session and explicit commit; preserve idempotency/reconciliation |
| `hamperCollectionSync.ts` | App/session invalidation and authoritative reconciliation | Keep core ownership; verify cross-device runtime |
| `hamperSync.ts` | Broadcast/Replay transport | Keep if current contract passes verification |
| `useHamperCatalogDrafts.ts` | Catalog projection + owner context + Draft commands | Replace/reshape to task/session commands |
| `useHamperWorkspace.ts` | Legacy flat single-Hamper workflow | Retire after consumer/test migration |
| `HamperLibraryView.tsx` | Legacy shared list + dirty local state | Replace with committed-only list/detail |
| `HamperSelectedProductsPanel.tsx` | Legacy flat product basket | Replace with nested composition if behavior remains needed |
| `HamperArchiveConfirmation.tsx` | Legacy archive confirmation | Reuse only if semantics fit final committed UI |
| `HamperProductResults.tsx` | Search results | Prove active consumer |
| `HamperProductDetailSheet.tsx` | Product detail | Prove active consumer |

### 4.1 IndexedDB facts observed

`hamperLocalStore.ts` declares database version 5 and stores including:
- `catalog`;
- `working-state`;
- `working-drafts`;
- `active-working-drafts`;
- `working-draft-migrations`;
- `shared-cache`;
- `mutation-journal`.

`hamperDraftStore.ts` also uses `working-draft-quarantine`. Verify actual object-store creation/migration path and all store consumers before changing version or deleting anything.

### 4.2 Keep versus reassess

**Likely keep/rebuild around:** Catalog LKG, product identity/provenance, atomic local writes, employee isolation, commit intent/idempotency/revision checks, nested committed Collection/Gift Set/Product Line repository, committed cache, authoritative Realtime reconciliation, archive/tombstone if retained by business.

**Reassess/likely replace:** user-facing Draft Library, Draft create/rename/delete as business workflow, Draft ID as task identity, Draft-to-Collection conversion, Draft selection in Add Destination, flat single-basket builder, mixed committed/local library, unnecessary dual-read/dual-write compatibility after proven consumer retirement.

No destructive removal is authorized by this report.

---

## 5. Missing journey map / candidate VS boundaries

This is a dependency proposal, not a locked final sequence.

| Journey | Required experience | PCR-01/data responsibility | Current gap |
|---|---|---|---|
| J-01 Start task | Enter Hamper, select Display/Customer context | Establish transient session only when justified | Current first Add creates Draft |
| J-02 Discover/select | Catalog, search/filter, scanner, detail | LKG, row identity, price/stock provenance | Partial |
| J-03 Compose | Collection workspace, Gift Set editor, line editor | Transient aggregate, atomic local persistence | Partial; set commands missing |
| J-04 Customer planning | Customer context editor | Independent planning values | Initial create only |
| J-05 Review | Collection review, pricing/stock issues | Derived totals and source validity | Not found |
| J-06 Commit | Confirmation and result | Durable intent, atomic RPC, idempotency, authoritative read | Infrastructure only |
| J-07 Committed list/detail | Picked list and detail | Committed cache/revision | Legacy only |
| J-08 Edit committed | Revision-bound editor and conflict review | Base revision/CAS/reconcile | Policy/UI missing |
| J-09 Archive | Archive/history/restore as confirmed | Tombstone and invalidation | Legacy UI + nested infrastructure |
| J-10 Interrupted work | Resume/recover/abandon | Local transient cache and retention | Draft Library is wrong UX |
| J-11 Cross-device | Replicated committed Hamper | Replay/invalidation/reconcile | Infrastructure only; runtime open |
| J-12 Output/handover | Print/export/share/picking if confirmed | Snapshot/provenance | Discovery open |

Re-evaluate boundaries after RA-03/RA-04. Do not preserve old VS-03..VS-06 labels if the corrected lifecycle changes dependencies.

---

## 6. ED quality register

| ID | Priority | Finding | Required outcome |
|---|---|---|---|
| RAED-01 | P0 | Add Destination exposes Draft entity choices | Correct task/session + Gift Set destination |
| RAED-02 | P0 | No active review/commit journey | Full review and truthful commit result |
| RAED-03 | P1 | Gift Set editor lacks full lifecycle | Create/rename/reorder/duplicate/set quantity/remove |
| RAED-04 | P1 | Customer fields are create-only | Editable planning surface and clear data truth |
| RAED-05 | P1 | Only active-set subtotal surfaced | Per-set, group and Collection totals |
| RAED-06 | P1 | Desktop/mobile are variants within one large component | Evaluate distinct platform compositions |
| RAED-07 | P1 | Draft Library is a business-like transient-work surface | Recovery/continuation UX, not Draft entity library |
| RAED-08 | P1 | No active committed nested library/detail | Committed-only Picked Hamper list/detail |
| RAED-09 | P1 | Overlay/feedback ownership spread across surfaces | Surface/focus/scroll/Shell/Dock/interruption matrix |
| RAED-10 | P2 | Separate Product Results/Detail components may be unused | Prove consumer and single ownership |
| RAED-11 | P2 | Large experience component mixes concerns | Refactor after domain/ED architecture |
| RAED-12 | P1 | Device/accessibility/authenticated Shell evidence incomplete | iOS/Android, keyboard, screen reader, Shell/Dock |
| RAED-13 | P2 | Search is query-centric | Assess filter/sort/category task need |
| RAED-14 | P1 | Price/stock gates embedded in selection | Confirm policy and explain exact reasons |

These are source-confirmed gaps or verification needs, not all proven runtime defects.

---

## 7. Test inventory and evidence limits

Hamper browser tests discovered:
- `hamper-account-switch.spec.ts`
- `hamper-auth-shell.spec.ts`
- `hamper-commit-coordinator.spec.ts`
- `hamper-drafts.spec.ts`
- `hamper-local-cache.spec.ts`
- `hamper-presentation.spec.ts`
- `hamper-vs01.spec.ts`
- `hamper-vs02-library.spec.ts`

They cover useful historical contracts: employee isolation, Draft persistence/recovery, Catalog-first behavior, responsive presentation, commit coordinator and authenticated Shell integration. Collectively they do not prove the corrected transient-session lifecycle or complete employee journey from Catalog through composition, review, commit and committed-Hamper management.

Classify tests before retirement:
- still-valid domain/data invariants;
- assertions for the incorrect Draft entity model;
- legacy flat UI only;
- replacement journey tests needed;
- commit/realtime/recovery infrastructure tests that remain valid.

A green historical CI run is not acceptance of the corrected business model.

---

## 8. RA-01/02 closure and remaining boundaries

| Work item | Status |
|---|---|
| Correct transient/commit lifecycle | **Contract-level complete** |
| Confirmed domain invariants cross-check | **First-pass complete** |
| Capability register | **First-pass complete**; operational discovery remains |
| Open business decisions register | **First-pass complete** |
| Active route/component inventory | **Source first-pass complete** |
| Active Draft exposure | **Confirmed** |
| Gift Set composition gaps | **Confirmed in active source** |
| Active review/commit gap | **Confirmed in active source** |
| Legacy committed list/detail split | **Confirmed** |
| Full component consumer/import graph | **Not closed** |
| Full CSS selector ownership | **Not closed** |
| Authenticated Shell/Dock/overlay runtime matrix | **Not closed** |
| Staff workflow observation | **Not done** |
| Physical device/accessibility/runtime audit | **Not done** |
| Live DEV Supabase schema/RPC/RLS audit | **RA-04, not part of RA-01/02** |

### Do not do next

- Do not delete `hamperDraftStore.ts`, Draft stores or migrations yet.
- Do not delete `hamperCommitCoordinator.ts`; retain its idempotency, intent and reconciliation guarantees while redesigning its boundary.
- Do not reactivate `useHamperWorkspace.ts` as target; it is flat/single-workspace.
- Do not implement Gift Set discount before BIZ-07.
- Do not turn stock signals into reservation or stock deduction.
- Do not build new UI directly into the large component before ED/PCR-01 and command ownership are defined.
- Do not claim staff workflow discovery from source inspection alone.

---

## 9. Next execution order

1. **RA-02B — consumer/rendering completion:** enumerate all imports, exports, route mounts, tests, fixtures, CSS imports and legacy references. Prove active, duplicate and test-only components. Trace authenticated Shell, Journey, Dock and every overlay host.
2. **RA-03 — transient state/PCR-01 redesign:** specify task/session state, recovery/retention candidates and migration safety. Preserve commit intent and committed cache.
3. **RA-04 — DEV Supabase forensic audit:** inspect live migration state, schema, RPCs, RLS, triggers, publications and client call sites. No Production changes.
4. **RA-05 — architecture reconciliation:** correct Business Contract, ED, PCR-01, implementation roadmap and final VS map.
5. **First missing end-to-end VS:** likely session + Gift Set composition, then review/commit, then committed list/detail/edit/archive and integrated replication; re-evaluate after RA-03/04.

**Conclusion:** The largest missing capability is not a better Draft Library. It is the real Hamper journey: prepare one transient working Hamper, compose multiple Gift Sets and Product Lines, review the whole Collection, explicitly confirm it, then manage and share the resulting committed Hamper.


---

## 10. RA-02B — complete consumer, rendering, CSS and Shell trace

**Audit date:** 2026-12-17  
**Source baseline:** DEV main `2dbbd4d307da3ae6cbbaef08e2ec448acb3cbf0d` (PR #368 merge).  
**Method:** repository code search + direct source inspection of route, experience, presentation components, styles, Shell navigation context, body-scroll hook and authenticated browser fixture. Search results are treated as evidence of references, not proof of runtime behavior unless the call site was inspected.

### 10.1 Runtime route and ownership chain

| Layer | Source | Verified responsibility | RA-02B disposition |
|---|---|---|---|
| App/auth lifecycle | `src/App.tsx` | After employee session is available, starts shared dataset bridge, Seasonal catalog sync, Hamper Catalog sync and Hamper Collection sync; renders AuthenticatedAppShell | Keep as app/runtime owner; Hamper route must not start duplicate processors |
| Authenticated Shell | `AuthenticatedAppShell` (mounted by App) | Persistent authenticated platform and navigation context | Keep Shell ownership; no feature-local Shell replacement |
| Journey host | `ActivePageHost`, Journey Controller | Mounts the active Journey page and preserves page identity/lifecycle | Keep as route/page host |
| Tết page | `src/features/seasonal/TetSeasonalPage.tsx` | Registers Tết Shell navigation; switches overview ↔ custom Hamper workspace | Keep entry owner; custom Hamper remains a distinct task workspace |
| Route adapter | `HamperBuilder.tsx` | One-line re-export of `HamperCatalogExperience`; legacy single-draft builder is not mounted through this route | Keep adapter or collapse only with route migration proof |
| Active feature | `HamperCatalogExperience.tsx` | Owns Catalog-first rendering, Draft commands, product detail, Add Destination, mobile inspector, scanner, delete confirmation and page-level overlay coordination | Active runtime owner, but domain and surface responsibilities are overloaded |
| Draft Library | `HamperDraftLibraryView.tsx` | Rendered by active feature when `draftLibraryOpen`; owns its own rename/delete/recovery dialogs and reports modal state upward | Runtime-active; business lifecycle must be replaced, not mistaken for dead code |
| Shell navigation | `shellNavigationContext.tsx` | Page registration keyed by Journey page instance; overlay owner set suppresses persistent Shell navigation while a Page-owned blocking surface is active | Keep shared registry; do not introduce a second overlay manager |
| Body scroll lock | `useBodyScrollLock.ts` → `acquireBodyScrollLock` | Reference-counted lock acquired/released through effect lifecycle | Keep shared service; no direct body overflow snapshots in Hamper |

**Route chain:** authenticated App → AuthenticatedAppShell → Journey/ActivePageHost → Tết page → HamperBuilder adapter → HamperCatalogExperience. This is a real source chain, not a direct fixture mount.

### 10.2 Component consumer classification

The classification below distinguishes production route consumers from test-only consumers and historical documentation references.

| Component | Production consumer found | Test/fixture consumer | Classification | Decision |
|---|---|---|---|---|
| `HamperCatalogExperience` | `HamperBuilder.tsx` default re-export | Authenticated Shell fixture reaches it through real Tết route | Active route | Keep; redesign after RA-03/ED/PCR-01 |
| `HamperDraftLibraryView` | Imported and conditionally rendered by `HamperCatalogExperience` | VS-02 and authenticated Shell browser tests exercise it | Active runtime, wrong business abstraction | Replace Draft Library UX with transient-work recovery/continuation only after lifecycle design |
| `HamperProductResults` | No production import/call site found in source search | `tests/fixtures/hamper-presentation.tsx`; `scripts/test-seasonal-tet-data.mjs` reads it | Test-only/standalone presentation component at audited baseline | Do not treat as active Catalog renderer; decide reuse or retire after test migration |
| `HamperProductDetailSheet` | No production import/call site found in source search | Presentation fixture; source-contract script | Test-only/standalone presentation component | Active route uses its own local ProductDetail composition; consolidate only after replacement test coverage |
| `HamperLibraryView` | No production import/call site found in active route/source search | Presentation fixture; source-contract script; legacy docs | Legacy/test-only presentation | Do not reactivate as target; committed nested library requires a new owned journey |
| `HamperSelectedProductsPanel` | No production import/call site found in active route/source search | Presentation fixture; source-contract script | Legacy/test-only flat basket | Retire only after legacy API/test dependency review; do not use as nested Gift Set editor |
| `HamperArchiveConfirmation` | No production import/call site found in active route/source search | Presentation fixture; source-contract script | Legacy/test-only archive UI | Reassess behavior and rebuild/reuse only after archive policy BIZ-13 |
| Local `ProductDetail` in active experience | Rendered by active route | Authenticated Shell integration tests open it | Active | Owns current Product Detail surface; avoid parallel detail sheet |
| Local `DraftSummary` and inline draft list | Rendered by active route/Add Destination | VS-01/02 browser suites | Active but Draft-model-specific | Replace with session/task destination language and transient state |
| `useHamperCatalogDrafts` | Imported by active experience | VS-01/02 tests exercise Draft APIs | Active hook | Redesign command boundary in RA-03; do not preserve Draft CRUD merely because hook is active |
| `useHamperWorkspace` | Not mounted by current Hamper route adapter | Legacy browser/source tests and historical components | Legacy flat workspace | Do not reactivate; consumer-by-consumer retirement after migration |

**Important distinction:** “No production consumer found” is a repository source-search result at the audited baseline, not proof that the file can be deleted without checking dynamic imports, build entry points, test harnesses, external references and historical branch usage. The report therefore records a disposition, not a deletion authorization.

### 10.3 Test, fixture and script ownership

| Test/support source | What it mounts or verifies | Evidence classification | Required action |
|---|---|---|---|
| `tests/fixtures/hamper-presentation.tsx` | Directly imports legacy Library, Archive, Product Detail, Results and Selected Products components | Isolated component presentation fixture | Keep only while those components remain under active test; replace with tests for target surfaces |
| `tests/browser/hamper-presentation.spec.ts` | Legacy `.tet-hamper-*` layout, detail and mobile bar behavior | Legacy component presentation acceptance | Do not interpret as active Catalog route acceptance |
| `tests/fixtures/hamper-auth-shell.tsx` | Real ShellNavigationProvider, JourneyControllerProvider, ActivePageHost, AuthenticatedShellPresentationRoot and PersistentShellNavigation; seeds authenticated session and Catalog cache | Integrated Shell/Journey fixture | Keep as critical regression harness; evolve with corrected lifecycle |
| `tests/browser/hamper-auth-shell.spec.ts` | Enters from real Home → Tết → Hamper; tests Product Detail, Add Destination, Draft Library child dialog, Shell suppression, body lock, focus and Dock clearance; includes scanner path | Integrated route/overlay behavior evidence | Keep and migrate assertions away from Draft Library semantics when new recovery UX is implemented |
| `hamper-vs01.spec.ts`, `hamper-vs02-library.spec.ts`, `hamper-drafts.spec.ts` | Direct Draft store seeding, owner isolation, multi-Draft and Library behavior | Tests of current Draft entity model | Split invariant tests from obsolete product-model assertions before retirement |
| `hamper-local-cache.spec.ts`, `hamper-account-switch.spec.ts`, `hamper-commit-coordinator.spec.ts` | Cache, isolation, migration, concurrency and commit infrastructure | Data/runtime contract suites | Preserve valid PCR-01 guarantees; revise only assertions that encode Draft as a business entity |
| `scripts/test-seasonal-tet-data.mjs` | Reads Hamper source/components/CSS and asserts source patterns including legacy workspace and selector presence | Source-contract guard; not runtime proof | Replace brittle implementation-fingerprint assertions with target behavior/contracts as architecture changes |
| `scripts/test-tet-hamper-pricing.mjs` | Pricing/identity contract | Domain-level test | Keep and reconcile with price policy |
| `scripts/preflight.mjs` | Registers Hamper pricing and general overlay viewport/content-scroll checks | CI/preflight orchestration | Keep; add target Hamper behavior tests rather than relying on string assertions |

### 10.4 CSS import and selector ownership

| Stylesheet | Runtime import evidence | Selector family | Decision |
|---|---|---|---|
| `hamper-vs01.css` | Imported by active `HamperCatalogExperience.tsx` | `.hamper-vs01__*` | Active Catalog-first experience stylesheet; keep until new ED surface ownership replaces it |
| `hamper-vs02.css` | Imported by active `HamperDraftLibraryView.tsx` | `.hamper-vs02__*` | Active Draft Library stylesheet; replace together with recovery journey, not as an isolated CSS cleanup |
| `hamperBuilder.css` | No production import found in audited source search | Legacy `.tet-hamper-*` | Legacy stylesheet; current references are legacy component/fixture/source-test lineage. Candidate retirement only after complete import graph and test migration |
| `seasonalPageBase.css`, `tetSeasonalPage.css`, `tetSeasonalWorkspaces.css` | Imported by `TetSeasonalPage.tsx` | Tết page/overview | Page-level ownership; not Hamper feature stylesheet |

**Selector ownership finding:** active VS-01 and VS-02 use separate BEM-like namespaces and explicit local stylesheet imports. The legacy flat components use `.tet-hamper-*` classes and are exercised by an isolated fixture. This confirms parallel presentation lineages, not a single coherent design system. The CSS files must not be merged or deleted by filename similarity; use actual class/consumer migration and visual parity evidence.

The source search did not establish a complete global CSS cascade/stacking-context graph for every app stylesheet. That remains outside the closure claim and is not inferred from these local imports.

### 10.5 Shell, Journey, Dock, overlay and focus contract

**Verified ownership chain**
- Tết page registers its navigation configuration through `useShellNavigationRegistration('seasonal-tet', ...)`.
- Active Hamper computes one Page-owned `hasBlockingOverlay` signal from scanner, Add Destination presence, destructive confirmation, Draft Library child dialog and mobile inspector/detail states.
- That signal is sent to both `useShellNavigationOverlay` and `useBodyScrollLock`.
- Shell context stores overlay owners by Journey page instance. If any owner is active, `PersistentShellNavigation` returns null; it does not create a competing feature-level Dock.
- Body scroll lock delegates to the shared reference-counted `acquireBodyScrollLock` service.
- Modal focus is local to Hamper via `useModalFocus`; it filters disabled/hidden/inert/aria-hidden/non-rendered controls, traps Tab, routes Escape to the supplied close coordinator and restores focus only to a still-connected previous target.
- Scanner is mounted via portal under `document.body`; scanner close is coordinated with its own close/camera-disposal lifecycle rather than treating detection as immediate unmount.
- Mobile Draft Library reserves clearance for the persistent Shell Dock; authenticated test checks content/Dock geometry.

**Surface ownership matrix**

| Surface | Rendering owner | Shell suppression | Body lock | Focus/exit owner | Remaining risk |
|---|---|---|---|---|---|
| Catalog base page | Hamper Page | No | No | Page navigation | Verify Journey exit while transient work exists (BIZ-02/03) |
| Desktop Product Detail | Hamper Page local inspector | Not blocking persistent Shell by current predicate | No | Hamper local detail return focus | Validate desktop interaction and focus semantics |
| Mobile Product Detail | Hamper Page local sheet | Yes while detail presence remains | Yes | `useModalFocus` + detail return-focus ref | Verify overlapping/nested sheet transition on real iOS |
| Add Destination | Hamper Page motion sheet | Yes through full presence/exit | Yes | Destination focus hook + Escape close | Business purpose currently expressed as Draft destination |
| Mobile active inspector | Hamper Page | Yes | Yes | Draft panel focus hook and return-focus ref | Surface is Draft-shaped; replace with task/Gift Set workspace |
| Desktop active inspector | Hamper Page contextual panel | No | No | Page-level focus | Validate desktop split-pane density and responsive resize |
| Draft Library list | Child route-like return surface within feature | Not by itself unless child modal open | Not by itself | Child navigation/back action | Wrong business object/library model |
| Draft Library rename/delete dialog | Draft Library owns dialog; Page coordinates visibility | Yes via child callback | Yes via parent signal | Child dialog's local focus hook | Retain parent/child coordination pattern if recovery dialogs remain |
| Scanner | BarcodeScanner portal; Page owns mount | Yes | Yes | Scanner close coordinator + focus restoration | Hardware/permission/background interruption requires device acceptance |
| Delete Draft confirmation | Page-owned confirmation | Yes | Yes | Page local focus hook | Delete operation is Draft CRUD; replace with explicit abandon/clear transient policy |
| Tết overview | Tết page | No | No | Journey/Shell | Entry text still promises “lưu danh sách dùng chung”; align after lifecycle/commit design |

**Important nuance:** desktop Product Detail and desktop inspector are intentionally non-blocking contextual surfaces under the current predicate; mobile modal surfaces suppress the persistent Shell and lock body scrolling. This is a responsive ownership difference, not evidence that every desktop inspector is a modal.

### 10.6 ED/runtime acceptance limits

The authenticated Shell browser suite is materially stronger than the isolated VS-01/02 fixtures: it enters from real Home and Tết, mounts the Journey/Shell providers, and checks overlay suppression, body lock, focus, return focus and Dock clearance. Preserve this distinction in test reporting.

Still not proven by this source audit:
- actual iOS Safari and Android camera permission/focus/scroll behavior on physical devices;
- screen-reader announcement order and VoiceOver/TalkBack traversal;
- keyboard-only desktop journey across all modal and contextual surfaces;
- every global stacking context, portal collision and overlay z-index across all app features;
- interruption during animation, app background/foreground, route pop and employee switch under all overlay states;
- staff workflow usability or operational suitability.

The prior ED audit's open findings remain open unless explicitly closed by their own acceptance gates. RA-02B does not close visual language, motion physics, complete journey design or device acceptance.

### 10.7 Component/surface decision register

| ID | Item | Decision | Preconditions |
|---|---|---|---|
| RA02B-01 | `HamperCatalogExperience` | Keep as temporary active route host; redesign responsibility boundaries | RA-03 command/session model and ED surface architecture |
| RA02B-02 | `HamperDraftLibraryView` + `hamper-vs02.css` | Replace user-facing Draft Library with transient recovery/continuation | BIZ-01..05 policy and migration/recovery proof |
| RA02B-03 | `HamperProductResults` | Candidate retire or reuse; not active route consumer found | Replacement Catalog tests and final component API |
| RA02B-04 | `HamperProductDetailSheet` | Candidate retire/consolidate; active route owns local detail | Product Detail behavior parity and accessibility tests |
| RA02B-05 | `HamperLibraryView` | Do not reactivate; legacy flat list | New committed nested Collection list/detail journey |
| RA02B-06 | `HamperSelectedProductsPanel` | Do not reactivate as Gift Set editor | Nested Gift Set composition replaces flat basket |
| RA02B-07 | `HamperArchiveConfirmation` | Candidate reuse/rebuild after archive policy | BIZ-13 and committed list/detail |
| RA02B-08 | `hamperBuilder.css` | Legacy candidate retirement | Full import/selector/test/build proof |
| RA02B-09 | `hamper-vs01.css` | Keep temporarily; redesign with new ED surface owners | Surface architecture, responsive parity |
| RA02B-10 | Shell overlay registry/body lock | Keep shared platform owners | No duplicate overlay or body-lock service |
| RA02B-11 | Authenticated Shell fixture | Keep as required integration harness | Update assertions with corrected journey |
| RA02B-12 | Source-pattern tests | Replace brittle fingerprints incrementally | Behavior/contract tests cover target model |

### 10.8 RA-02B closure status

| Audit dimension | Status | Evidence |
|---|---|---|
| Production route chain | **Closed at source level** | App → Authenticated Shell/Journey → Tết → adapter → active experience |
| Active route consumer graph | **Closed for named components** | Direct imports/re-exports and render sites inspected |
| Named legacy/test-only consumers | **Closed for named components** | Presentation fixture and source-contract script references identified |
| Test/fixture distinction | **Closed for Hamper suites inspected** | Isolated presentation vs authenticated Shell fixture classified |
| Local stylesheet imports | **Closed for named Hamper stylesheets** | VS-01/VS-02 direct imports; legacy CSS no production import found |
| Complete global CSS cascade/stacking graph | **Open** | Requires broader app-wide computed-style/runtime sweep |
| Shell/Journey/Dock ownership | **Closed at source level** | Tết registration, Shell context and PersistentShellNavigation inspected |
| Hamper overlay/body-lock/focus ownership | **Closed at source level** | Active route, focus hook, shared lock hook and integrated fixture inspected |
| Physical device/accessibility acceptance | **Open** | Not performed in this audit |
| Staff workflow observation | **Open** | Source audit cannot substitute for store observation |
| Destructive component/store retirement | **Not authorized** | Requires RA-03/RA-04, migration and test proof |

### 10.9 Required next gates

1. **RA-03 — PCR-01 transient Working State architecture:** replace Draft entity/ID/API with task/session state; define persistence start, recovery, retention, multi-session and employee handover policy; preserve atomic local writes, commit intent, idempotency, revision/CAS, LKG and authoritative reconciliation.
2. **RA-04 — live DEV Supabase forensic audit:** inspect current schema, migration history, RPCs, RLS, triggers, Realtime publication and client call sites. No Production mutation.
3. **ED reconciliation:** define complete journey, surface/layout ownership, desktop/mobile compositions, typography/color/spacing, component contracts, motion physics, focus/scroll/overlay behavior and accessibility before implementation slices.
4. **Consumer-led retirement:** remove legacy components/CSS/stores only after every runtime/test/script/dynamic import and migration consumer is accounted for and replacement tests pass.

**RA-02B conclusion:** The current runtime has one active Catalog-first route and one active Draft Library branch, surrounded by a parallel legacy flat UI/test lineage. Shell and overlay coordination are shared-platform-owned and should be preserved. The immediate architectural correction is not to clean up old files; it is to replace the Draft-shaped task model while retaining valid recovery, commit, cache, Shell and synchronization guarantees.


---

## 11. RA-03 handoff

RA-03 is recorded in [RA03_TRANSIENT_WORKING_STATE_ARCHITECTURE.md](./RA03_TRANSIENT_WORKING_STATE_ARCHITECTURE.md). It corrects the Draft-as-business-object interpretation identified in RA-01/RA-02 while preserving the valid IndexedDB, CAS, commit-intent, authoritative reconciliation and committed-cache foundations. RA-03 does not authorize destructive migration or implementation; RA-04 must first verify the live DEV schema and migration history.
