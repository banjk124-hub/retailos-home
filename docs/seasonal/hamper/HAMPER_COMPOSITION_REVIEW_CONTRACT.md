# Hamper tự chọn — Composition, Working State và Review Contract

> **Binding scope correction — 2026-12-25 (superseded by the unified Customer-first correction at the end of this document):** Current release is one internal store and one employee-led Hamper workflow with optional Customer association resolved at Review. Customer is not a separate workflow. Empty Customer information yields anonymous/display-style presentation; identified Customer may have multiple Hampers in one Context. Customer fields/PII remain gated by data audit. Stock shortage/unknown is acknowledgement-required, not a hard confirmation block.
>
> **Section authority:** §§10–11 contain earlier optional-Customer exploration; apply them only where consistent with the latest binding correction at the end of this document. §§12–13 remain applicable to local committed editing, Context-level reconciliation and quantity-aware stock acknowledgement. Customer fields and PII require the current data/privacy audit.

> Trạng thái: owner-confirmed business rules with source-backed runtime alignment; implementation status is tracked separately in Implementation Status and the Runtime Plan.
> Phạm vi: DEV, nối tiếp PR #425. Không tạo Hamper record, không thêm Supabase schema/RPC/Realtime.

## 1. Mục tiêu

Tách ba khái niệm hiện đang bị đặt gần nhau trong runtime:

1. **Composition** — tập hợp sản phẩm và số lượng người dùng đang cấu thành.
2. **Working State / Working Session** — vòng đời lưu cục bộ, khôi phục, giữ lại hoặc bỏ composition.
3. **Business Context** — quyết định nghiệp vụ được gắn vào composition ở giai đoạn phù hợp; hiện chưa được Owner định nghĩa loại/nhánh.

Composition phải có thể tồn tại và được rà soát mà không cần chọn trước một loại Hamper hoặc gọi backend. Việc lưu cục bộ không đồng nghĩa lưu nghiệp vụ; việc Review không đồng nghĩa Commit.

## 2. AS-IS đã xác minh trong source

### 2.1 Runtime và persistence

- DisplayHamperWorkspace.tsx hiện sở hữu state tương tác: lines, detail, reviewOpen, sessionIdRef, createdAtRef, persistWorkingRef và các lifecycle handlers.
- displayHamperData.ts chiếu Seasonal Derived Cache thành DisplayProduct; lưu active checkpoint và retained sessions trong IndexedDB.
- DisplayWorkingState đang là envelope có userId, sessionId, timestamp, source release/date và lines.
- DisplayWorkingLine đang chứa cùng lúc product identity, quantity, giá áp dụng, dữ liệu giá khuyến mãi, source fingerprint, stock snapshot và collection state.
- Search, scanner, detail, basket, quantity, remove và composition calculation chạy trong client. Add xác minh lại đúng source row qua getLatestDisplayProduct trước khi chấp nhận.
- Review hiện chỉ trình bày tổng số, tổng tiền và số dòng cần xử lý; nút Commit bị disable với nhãn Commit chưa khả dụng.
- getDisplayWorkingScopeId() đọc Supabase Auth session để lấy user ID dùng làm local scope. Đây là đọc auth session hiện có, không phải ghi Hamper record hay đồng bộ composition.
- Chưa có bằng chứng trong runtime hiện tại về Hamper remote commit, remote Picked Hamper List hoặc Realtime invalidation.

### 2.2 Vấn đề mô hình dữ liệu cần xử lý

DisplayWorkingLine.sourceMissing hiện đang đại diện cho hai trạng thái khác nhau:
- không tìm thấy source row (latest không tồn tại); và
- source row có identityAmbiguous.

Hai trạng thái này không tương đương. Một trạng thái là missing; trạng thái kia là identity chưa đủ chắc chắn. Review/validation không nên suy luận nguyên nhân từ một boolean gộp.

Đây là finding cần được xử lý bằng model rõ nghĩa và migration/backward-compatibility có kiểm soát; không đổi nghĩa dữ liệu cũ một cách âm thầm.

## 3. Target conceptual model

### 3.1 Composition

Composition là dữ liệu nghiệp vụ cục bộ, độc lập với session envelope.

Các thuộc tính khái niệm:
- compositionId: định danh ổn định cho composition.
- lines[]: một dòng cho một product identity đã được chấp nhận.
- Mỗi line giữ product identity, quantity, source provenance, price observation và các resolution flags cần thiết.
- Giá hiển thị/ước tính được tính lại từ local projection; không gửi request cho mỗi thao tác.
- Composition không chứa businessType mặc định và không tự nhận là Hamper khách đặt / Hamper trưng bày / loại khác.

Đề xuất trên là logical boundary, chưa phải schema persisted cuối cùng.

### 3.2 Working State / Working Session

Working State là envelope vòng đời cục bộ, bao gồm:
- local owner scope từ Auth session hiện có;
- session identity và timestamps;
- composition payload;
- source release/snapshot provenance;
- lifecycle metadata cần để resume/reconcile.

Working Session là một Working State được người dùng chủ động giữ lại để mở tiếp. Nó không phải:
- Hamper record đã commit;
- lệnh gom hàng;
- đơn khách hàng;
- shared record trên thiết bị khác.

Giữ nguyên IndexedDB stores hiện tại trong giai đoạn đầu. Không đổi database name/version hoặc keyPath chỉ để đổi thuật ngữ. Migration chỉ thực hiện khi model mới có test round-trip và test đọc được dữ liệu cũ.

### 3.3 Business Context

Business Context là lớp tùy chọn, tách khỏi Composition. Nó chỉ được gắn khi Owner xác nhận lựa chọn nghiệp vụ ở Review hoặc sau Review.

Hiện chưa chốt:
- tập loại Hamper;
- quy tắc phân nhánh;
- trường bắt buộc theo từng loại;
- ai có quyền chọn/chỉnh;
- thời điểm chính xác composition chuyển thành business intent.

Không tạo enum, field hoặc UI choices để lấp các khoảng trống này.

## 4. Review contract — local-only

Review phải trở thành một bước kiểm tra có cấu trúc, không phải nút Commit.

### 4.1 Các nhóm nội dung

1. **Composition summary**: số dòng, tổng đơn vị, tổng giá có thể tính.
2. **Product/source validation**: source row missing, identity ambiguous, source changed hoặc provenance không còn xác thực.
3. **Price validation**: giá chưa xác định, dữ liệu giá không đủ để tính tổng, thay đổi giá so với snapshot tại thời điểm chọn.
4. **Availability/collection resolution**: tình trạng tồn và collection state hiện tại theo logic nghiệp vụ đã có; không tự diễn giải collected thành một trạng thái kho khác.
5. **Business decision**: vùng trống có kiểm soát cho quyết định nghiệp vụ tương lai; không hiển thị loại Hamper giả định.
6. **Exit path**: quay lại Composition mà không mất Working State.

### 4.2 Validation output

Review nên tiêu thụ một kết quả thuần (pure result) được tính từ Composition + latest local catalog projection, thay vì tự chứa logic nghiệp vụ trong JSX.

Mỗi issue cần có:
- stable issue code;
- severity (blocking / warning / informational);
- affected line identity nếu có;
- message/action hint;
- có thể resolve locally hay cần business decision.

Không được coi total !== null là điều kiện duy nhất để Review hợp lệ. Không được coi một warning là blocker nếu chưa có rule nghiệp vụ xác nhận.

### 4.3 Nguyên tắc

- Mở Review, tính tổng, validation và quay lại đều local.
- Review không gọi Supabase, không tạo record và không phát Realtime.
- Không thay đổi composition khi chỉ mở Review.
- Khi source snapshot thay đổi, Review phải hiển thị kết quả reconcile mới nhất; không âm thầm dùng giá cũ làm giá authoritative.
- Mọi thao tác sửa line từ Review phải đi qua cùng command/state owner của Composition.

## 5. Explicit Save / Share boundary — chưa triển khai

Chỉ sau khi nhân viên chủ động chọn một hành động Save/Share đã được định nghĩa, client mới được gửi business payload tới Supabase.

Target sequence:

1. Client hoàn tất local validation và yêu cầu người dùng xác nhận hành động cụ thể.
2. Client tạo immutable submission snapshot từ Composition + Business Context đã chọn (nếu có).
3. Client gửi một payload theo contract đã chốt; payload phải có idempotency key để retry không tạo record trùng.
4. Backend xác thực identity, quyền, schema, source provenance và business rules; backend là authoritative cho shared persistence.
5. Chỉ sau backend success, client hiển thị trạng thái đã lưu/chia sẻ và cập nhật Picked Hamper List projection.
6. Thiết bị khác nhận Realtime event nhẹ (status/invalidation), sau đó fetch authoritative state. Event không mang logic tính toán và không thay thế dữ liệu backend.
7. Khi lỗi mạng/timeout, giữ local composition; trạng thái submission phải phân biệt failed, unknown/pending và confirmed. Không báo success nếu chưa có xác nhận authoritative.

Chưa chốt payload fields, database schema, RPC/API, RLS, event name, retention, conflict policy hoặc retry limits. Không triển khai backend trước các quyết định đó.

## 6. Backward compatibility và migration

- Dữ liệu hiện tại trong IndexedDB phải tiếp tục đọc được.
- Không đổi meaning của sourceMissing in place. Cần một migration/adaptation rõ ràng, có test dữ liệu cũ và mới.
- Giữ Display* identifiers và database keys nội bộ trong giai đoạn refactor; rename đồng loạt không tạo thêm giá trị nghiệp vụ.
- Không xóa hoặc ghi đè retained sessions trong lúc nâng cấp model.
- Migration phải atomic; read-back verification; rollback/abort khi không xác minh được.
- Reconciliation phải giữ user intent (quantity/composition) và chỉ cập nhật source facts theo rule đã xác định.

## 7. Kế hoạch triển khai kỹ thuật

### HMP-NEXT-01 — Model boundary (local)
- Tạo pure domain model cho Composition và line validation.
- Chuyển đổi từ DisplayWorkingLine cũ bằng adapter, không thay IndexedDB shape ngay.
- Tách source identity status khỏi collection status.
- Unit tests: legacy conversion, ambiguous identity, missing source, changed price, quantity invariants, unresolved totals.

### HMP-NEXT-02 — Review projection (local)
- [x] Xây pure buildReview / validation result trong reviewModel.ts.
- [x] Workspace tạo projection từ Composition adapter + local catalog map; Presentation chỉ render kết quả.
- [x] Giữ nguyên DisplayHamperDecisionPresentation, portal, kind="review", platform prop và backdrop/close handlers.
- [x] Giữ nút Commit disabled; Review không tạo Save/Share action.
- [x] Test validation matrix: source status, price, quantity, collection warning, mixed issues và empty composition.
- [x] Source contract xác nhận Review không gọi network/Supabase và không thay đổi modal shell.
- [ ] Chờ CI trên exact PR head SHA; nghiệm thu thiết bị thật vẫn là gate riêng.

**Validation policy hiện tại:** source missing / ambiguous / changed / unverified, giá không hợp lệ và quantity không hợp lệ là blocking cho local total/reviewability. Collection needs-resolution là warning, không tự động chặn Review vì chưa có business rule được Owner xác nhận. Reviewability chỉ là kết quả kiểm tra cục bộ, không phải phê duyệt nghiệp vụ.

### HMP-NEXT-03 — Business decision specification
- Chờ Owner chốt business types/branches/required fields.
- Viết discriminated union và validation theo quyết định đã xác nhận.
- Không suy ra loại nghiệp vụ từ Landing card cũ.

### HMP-NEXT-04 — Save/Share contract
- Chốt payload, idempotency, auth/authorization, RLS, status lifecycle, retries, shared list projection và Realtime invalidation.
- Sau khi contract được duyệt mới tạo Supabase schema/RPC/policies/client sync.

## 8. Acceptance gates

- [ ] Existing active checkpoint and retained sessions remain readable.
- [ ] Existing add/search/scan/basket behavior is unchanged.
- [ ] Composition operations make no Supabase data writes.
- [ ] Review open/close/validation makes no network request.
- [ ] Validation distinguishes missing source from ambiguous identity.
- [ ] Price and total display never imply an authoritative committed price.
- [ ] No business type is invented or selected by default.
- [ ] Save/Share cannot be triggered implicitly by Review or session retention.
- [ ] CI is green on the exact PR head SHA.
- [ ] Device acceptance is reported separately from CI.

## 9. Out of scope

- Supabase schema, RPC, RLS, Realtime channels and remote persistence.
- Production project or account.
- Customer order flow or fulfillment/warehouse workflow.
- Final Hamper type taxonomy.
- UI redesign of existing Search, Detail, Basket or motion behavior.


## 10. Historical exploration — unified optional-customer workflow (superseded 2026-12-25)

This technical contract remains the local Composition/Review foundation. Its former open-ended Business Context branching must now be interpreted under one workflow:

- There is no separate Display vs Customer workflow selector.
- Customer information is an optional step in the same workflow. Skipping it yields display-style presentation after commit; selecting/creating a customer yields customer-style presentation.
- The same context model can contain one or more Hamper configurations. Each Hamper has its own product lines, quantity of identical physical Hampers, per-Hamper total and extended total; the context has configuration count, total physical count and overall bill.
- Review is one continuous staged experience. Reopening Review must retain customer information and the active Hamper; it must not restart customer selection or ask for workflow type again.
- Customer identity is distinct from Working Context identity. A customer can own multiple contexts over time.
- These are owner-confirmed direction constraints, not permission to implement a schema or runtime before HMP-SPEC-01…05 are accepted.

See [HAMPER_SELF_SELECTED_FOUNDATION.md](./HAMPER_SELF_SELECTED_FOUNDATION.md) for the canonical lifecycle, event, cache and specification gates.


## 11. Historical HMP-SPEC-01 Customer decision alignment — partially superseded 2026-12-25

This local Composition/Review contract must be interpreted under the following confirmed business decisions:

- One workflow and one shared Context/Hamper model; Customer is an optional association resolved at Review, not a separate workflow selector.
- Hamper name is generated by default and editable. For a no-Customer display Context, its name is the Hamper name.
- A no-Customer Context normally has one Hamper, but the data model is not restricted to one. A Customer-associated Context may contain multiple Hampers.
- Selecting an existing Customer requires an explicit employee choice between an existing Context and creating a new Context.
- Phone number is the primary Customer matching key; this does not settle which fields are mandatory for a new Customer.
- The former Display-to-Customer conversion/copy step is superseded. Customer is identified at Review in the same Context before first commit; no second Context or copied composition is created.
- Customer deletion/cascade is not yet authorized; define its business scope, authorization, audit and retention in the Customer lifecycle specification before implementation.

Still open pending audits: new Customer required fields; numeric limits and monetary precision/rounding. Do not add fields, schema, UI constraints or migrations based on assumptions. The canonical decision register is [HAMPER_SELF_SELECTED_FOUNDATION.md §12.13](./HAMPER_SELF_SELECTED_FOUNDATION.md).

## 12. Owner-confirmed editing of committed Picked Hamper — 2026-12-25

The owner selected **direct editing (Option B)** for a Hamper already shown in Picked Hamper List, with an important boundary: the employee edits a local business-cache working copy, not the authoritative system record. The committed record is updated only after explicit Save succeeds.

### 12.1 Local edit lifecycle

- Load the latest verified committed Context/Hamper and capture its base revision.
- Keep all in-progress edits in the local Working State/cache.
- Do not emit Realtime or write the shared business payload for local edits.
- Keep the previous committed projection available until a new Save is authoritatively confirmed.

### 12.2 Another employee commits during local editing

- Realtime notifies the device that the affected Context has changed; the event is not authoritative content.
- Fetch the latest authoritative affected Context/revision without replacing the in-progress working copy.
- Reconcile by field/line scope. Preserve local-only changes; accept remote-only changes; flag overlapping or structurally incompatible changes for employee review.
- Recompute affected Hamper and Context totals from the reconciled composition.
- Clearly notify the employee and preserve the active working screen and local intent.
- Do not permit Save while unresolved conflicts remain. Before Save, check expected revision atomically at the authoritative persistence boundary; if it is stale, fetch/reconcile again.

### 12.3 Design and implementation boundary

The logical merge keys/conflict scopes, cache ownership, event/cursor recovery, offline repair and atomic Save/security requirements are documented in PCR-01 §12 and HMP-RD-04 §14. Physical schema, deployed AUTH employee/Owner permission mapping, actual DEV database reconciliation and event/cursor implementation remain open gates. No branch/site authorization model is required. This contract documents target behavior only; it does not authorize schema, runtime or backend changes.

### 12.5 Binding cache and concurrency interpretation

The Picked Hamper List is a read-only projection of the last verified committed Context. Opening an existing item creates a separate local Edit Working State; it does not mutate the list projection. The employee edits locally and the committed record changes only after explicit Save succeeds.

If a newer commit arrives during editing, preserve the active Working State, fetch the latest Context and reconcile base/local/remote by stable identities. Do not overwrite local intent, merge conflicting edits silently or save against a stale revision. PCR-01 §12 is the detailed binding contract for merge rules, offline/event recovery and deletion safety; this Review contract must not define a competing algorithm.


## 13. Review quantity and stock feasibility — binding correction (2026-12-25)

Review must validate the quantity of physical Hampers being confirmed, not only the number of units inside one Hamper.

For each stable product identity, total demand is the sum of `line quantity per Hamper × number of identical Hampers` across every configuration in the current Context. Example: B×2 in each Hamper × 4 Hampers = 8 required units. If the valid stock snapshot contains 3, show shortage 5 and require explicit employee acknowledgement; confirmation remains available.

Review must:
- show per-Hamper quantity separately from aggregate store demand;
- show required, available snapshot quantity and shortage per affected product;
- treat unknown/stale/malformed stock as an availability exception requiring explicit acknowledgement before commit, not as available and not as a hard confirmation blocker by itself;
- recompute on Hamper count, line quantity, composition or relevant snapshot changes;
- preserve the employee's local work while the employee reduces count, adjusts composition or refreshes source data;
- revalidate immediately before confirmation;
- distinguish inventory feasibility from monetary totals and from physical stock reservation.

A passing check does not reserve/decrement stock or guarantee live shelf availability. The precise stock freshness threshold must come from the actual Seasonal snapshot contract, not an invented constant.

### 13.1 UI/UX acceptance

- Desktop: a compact, scannable demand/availability breakdown can sit beside the configuration and total summary.
- Mobile: keep each product's required, available and shortage values together in a stacked row/card; no horizontal scrolling for core validation.
- Shortage/unknown state remains visible and actionable; primary confirmation requires explicit acknowledgement, not stock replenishment. Keep it available after acknowledgement. Invalid identity/composition remains blocking.
- Quantity changes update only affected values and the Context summary in place. Preserve focus, scroll and active Review state.
- Do not communicate a blocked state using color or animation alone; expose text and accessible announcements.


### 13.1 Confirmation behavior when stock is insufficient

- Review must distinguish **Can confirm**, **Can confirm with acknowledgement**, and **Cannot confirm**. Known shortage and unknown/stale stock belong to the second state; invalid/ambiguous product identity, invalid quantities and other hard business validation failures belong to the third.
- The acknowledgement must be an intentional control/action, not implied by opening Review, seeing a warning, scrolling past it or pressing a generic Save button without clear disclosure.
- Show per affected product: per-Hamper quantity, configured Hamper count, aggregate required, snapshot quantity or Unknown, shortage quantity where calculable, and source snapshot/freshness. Summarize the number of affected products.
- Primary action copy must disclose the exception, e.g. **Confirm Hamper with stock shortage**. Before commit, the employee must affirm that the selected composition/count is intentional and the shortage may require later replenishment.
- Desktop: use a clear Review exception panel with affected rows and an explicit acknowledgement control adjacent to the primary action. Mobile: use a compact stacked exception summary and a reachable acknowledgement/action area; do not hide shortage details in a tooltip or overflow sheet.
- After successful authoritative commit, Picked Hamper List on all devices shows the confirmed Hamper and its acknowledged stock exception. Do not show “stock reserved”, “ordered” or “ready to fulfil” unless a separate system confirms those facts.


## Owner correction — unified Customer-first Hamper Context with optional Customer identity (2026-12-25)

This decision supersedes every conflicting 2026-12-25 statement that Customer is excluded, deferred, future-only, or not part of the current Hamper workflow. It also supersedes any interpretation that Display and Customer are two separate creation workflows.

**Binding business interpretation**

1. There is one Hamper workflow and one Context aggregate. Customer is the primary/generalized business model, but Customer identification is optional at Review; it is not a separate workflow selector or a prerequisite for composing a Hamper.
2. The employee always composes Hamper(s) in the same workspace. At Review, the system derives the presentation and association from the Customer information actually supplied/selected:
   - **No Customer identified:** Customer fields remain empty/null. The Context is a valid anonymous/display-style Hamper record. The normal case is one Hamper configuration; do not create a fake Customer or require Customer data.
   - **Customer identified:** associate the Context with that Customer. The Customer Context can contain multiple Hamper configurations, because one Customer may pick multiple baskets. Present and manage the result in the Customer context.
3. The two cases are one data model, not two capabilities, caches, workflows, commit paths or Picked List systems. Use one Context → zero-or-one Customer association → one-or-more Hamper configurations → Product Lines. Customer association is nullable; the Context and Hamper identity remain valid without it.
4. The generalized model must support the more expressive Customer case (one Customer Context with multiple Hampers) without making the common anonymous/display case cumbersome. A no-Customer Context normally contains one Hamper, but this is a UI/business default, not a schema cardinality restriction.
5. Review must not ask the employee to choose “Display” versus “Customer”. It determines the case from the resolved Customer state. If all Customer-identifying fields are empty and no existing Customer is selected, treat it as no Customer. If Customer details are partially entered or ambiguous, do not silently create/match a Customer or misclassify the data; show a clear completion/resolve path and preserve the composition.
6. Do not invent mandatory Customer fields. If prior Customer-associated records exist in the committed Picked List, audit those records and the previously selected phone-primary matching rule before defining normalization/duplicate resolution. Do not assume an external Customer master/feed: new Customer details originate from employee-entered consultation information at final Review. Define privacy, visibility, retention and persistence only for fields actually collected. An empty Customer is not a Customer record.
7. Both cases use the same explicit Context Save, revision, local Working State/Edit Working State, shared Picked Hamper List, concurrency, Customer detach/delete and authoritative read-back contracts. Customer association and its authorized fields are included in the same atomic Context aggregate when present.
8. No Customer-specific second cache is required. Keep one Hamper feature cache boundary and the shared committed Picked List replica. Customer association and Customer presentation are projections/relationships within the unified model, not a separate writable cache or workflow.
9. Ready-made Kit remains separate and deferred. Single internal store remains the current deployment scope. Existing stock acknowledgement, price interpretation and employee/Owner permissions remain unchanged.

**Required specification reconciliation**

- Reopen Customer as an in-scope optional association and Review branch, not a deferred feature.
- Restore Customer data audit and privacy/security decisions as required specification gates only for the fields actually collected/persisted. Do not block anonymous Hamper composition on Customer fields.
- Define how the Picked List presents anonymous single-Hamper Contexts versus Customer-associated multi-Hamper Contexts without splitting the underlying aggregate.
- Reconcile Customer matching/selection, Context creation/continuation and the existing phone-primary decision against actual DEV data before finalizing field requirements.
- Update ED, PCR-01, RD-04 and SPEC-05 consistently. Do not initialize runtime or change schemas until the complete corrected specification and plan are approved.

This is a binding correction to the business model, not implementation authorization.

## Owner correction — Context-driven Review routing (2026-12-25)

Review must distinguish **who the Customer is** from **where this composition should be committed**.

- If Customer identity is skipped entirely, resolve the Context as anonymous/display-style and do not force a Customer step.
- If an existing Customer is selected, retain that Customer in the active Context across continued composition. Do not ask the employee to select/confirm the same Customer again when they reach Review.
- Review presents both destination classes: **new request/Context** for the selected Customer, and **supplement an existing eligible request/Context** belonging to that Customer. List available existing targets with useful summaries.
- The employee explicitly chooses the destination. A matching Customer is not sufficient evidence to append to an earlier request or merge Contexts.
- If Customer or destination changes, update the Review options without discarding the composition. No repeated identity prompt unless the employee deliberately changes it.
- Budget is normally per-Hamper reference data on the current request Context; not a Customer profile field and not a hard price cap by default.

This is the single Review path of the unified Hamper workflow. It does not introduce separate Customer and Display flows.


## Context-driven Review routing — runtime alignment

The current runtime remains local-only: Review is a pure composition summary/validation projection and Commit is unavailable. The target now requires Customer-preserving routing and explicit destination selection, but this must not be represented as already implemented. The authoritative target and source-backed gaps are in [HMP-SPEC-06](./HMP-SPEC-06-CONTEXT-LIFECYCLE-AND-RUNTIME-ALIGNMENT.md). In particular, distinguish adding new Hamper configuration(s) to an existing Context from editing an existing committed configuration under Option B.


## Owner-confirmed supplement transaction invariant — 2026-12-25

**Decision status: CONFIRMED by the owner.** When an employee explicitly chooses to supplement an eligible existing Context, the incoming composition is appended as one or more new Hamper configurations within that Context.

Binding invariants:
1. Every existing committed Hamper configuration and its Product Lines remain unchanged by the supplement operation.
2. The incoming composition becomes a distinct new configuration (or distinct configurations where the working composition explicitly contains more than one), with its own stable identity, physical Hamper count and Product Lines.
3. Do not merge incoming Product Lines into an existing configuration, overwrite an existing configuration, or reinterpret a supplement as an edit.
4. The operation is an explicit Save against the whole Context aggregate, with authoritative eligibility and Customer checks, expected-revision/CAS, atomic persistence, idempotency and verified read-back.
5. A stale revision, changed lifecycle state, failed eligibility read or unknown Save outcome preserves the exact local composition and requires reconciliation; never redirect or retry as a second logical append.
6. Editing an existing committed configuration remains a separate Option B local Edit Working State + explicit Save flow. Any three-way merge used to reconcile concurrent edits is not supplement semantics and must not be reused to merge a new composition into an existing configuration.

This decision resolves the supplement semantics gate in HMP-SPEC-06. It does not approve implementation, schema, provider, authorization, archive-target or deployment choices. Those remain governed by the full specification and owner approval gate.


## Owner-confirmed Review, Picked List and operation hierarchy — 2026-12-25

### Customer and destination are Review-time decisions
Customer is not selected before product composition. At final Review, the employee may skip Customer, enter a new Customer, or select an existing Customer already known to the Hamper system. If Customer is selected, Review separately asks whether to create a new Context or supplement an existing Context belonging to that same Customer. Customer equality never silently chooses a destination. Changing or clearing Customer/destination must preserve the exact composition.

A fully skipped Customer creates a valid anonymous Context. Partial or ambiguous Customer input must be resolved or explicitly cleared; it must not silently become anonymous or be matched by guesswork.

### Picked List hierarchy
- Anonymous Hamper: show the Hamper directly in the top-level list.
- Customer-associated Context: show a group summary with Customer name, phone, Pick date and number of Hampers.
- Open the group to see its Hamper configurations; open a Hamper to see Product Lines and make detailed edits.
- Keep multiple Contexts for the same Customer independently distinguishable.

### Two different levels of operations
Micro-edits (add/remove Product Line, quantity change and supported within-Hamper changes) are staged in local Edit Working State and submitted in one explicit Save. Intermediate edits do not write remotely and do not emit Realtime events.

Top-level management actions (Gỡ Customer, Xóa Customer with all dependent Hamper data, or delete one Hamper) are separate immediate operations after explicit confirmation. Gỡ preserves all Hamper data and makes it anonymous; Xóa cascades through all Hamper data owned by that Customer. UI controls must make these consequences unambiguous.

### Concurrency and final-state synchronization
When a newer committed state arrives for the Context being edited, reconcile the employee's original base, local intent and authoritative latest state. Keep non-conflicting changes, recalculate dependent summaries and require employee resolution for every conflict using the latest data. Recheck revision before Save. If the edited target has been deleted, block stale Save and do not recreate it.

Each successful Commit emits one final-state invalidation, never one event per local edit. Receivers coalesce missed notifications and fetch the latest authoritative state, applying only a proven affected scope. No continuous polling. On open, foreground return or network recovery, catch up before showing Picked List; if offline, identify cached data as unverified. Do not show stale online data and then visibly replace it.

See [HMP-SPEC-06](./HMP-SPEC-06-CONTEXT-LIFECYCLE-AND-RUNTIME-ALIGNMENT.md) §5–7 for the authoritative technical contract.


## R1 — Runtime Review stock exception surface (2026-12-26)

At the post-PR #428 main baseline, the stock assessment model existed but was not consumed by Review. R1 connects current Review demand to the exact ready, verified Display projection and carries its complete available DisplayCatalogMeta provenance (release/date, source commit/schema/processor, source row-set fingerprint, parser version, processedAt, rowCount and projection fingerprint) together with each source row's stable identity, fingerprint and parsed stock.

The Review surface displays sufficient, shortage, unknown and not-attributable states. Shortage and identified unknown stock expose per-product acknowledgement. Missing/incomplete snapshot provenance and non-attributable/duplicate identity remain unacknowledgeable. Any change in demand, source fingerprint, stock or any bound Display provenance field invalidates the previous assessment key, including a provenance-only refresh that retains the visible release/date.

**Boundary:** acknowledgement remains local to the open Review and is cleared on close/reopen or evidence change. It is not saved as a Context fact and cannot enable Commit. Future authoritative Save must persist immutable evaluation evidence, acknowledgement actor/time and committed revision under PCR-01 §12.9. No stock reservation/decrement or physical collection is implied. The obsolete zero-stock physical-collection prompt is retired; legacy `collectionState` is read-compatible only, ignored by Review and stripped during Working Line reconciliation without an IndexedDB schema migration.
