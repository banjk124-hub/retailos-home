# RetailOS Data — Data Map

## 1. Source workbook

| Thuộc tính | Giá trị |
|---|---|
| Spreadsheet ID | `1OfnElk3tkMb1tEgnHhKc9RikNtN3mosNvEy60CncgtM` |
| Boundary | Workbook độc lập với Apps Script project chứa ETL/STEP7 |
| Access | `SpreadsheetApp.openById()` trong STEP7 |
| Publisher | `scripts/STEP_7_SNAPSHOT_PUBLISHER.gs` |
| Payload | JSON array-of-arrays; dòng đầu là header |
| Compression | gzip |
| Date cell | ISO local datetime theo `Asia/Ho_Chi_Minh` |
| Blank cell | Serialize thành `null` |

Publisher giữ nguyên thứ tự dòng/cột, duplicate, barcode dạng chuỗi và cấu trúc nguồn. Không tự loại trùng, tách barcode, chuẩn hóa hoặc suy diễn business meaning.

## 2. Dataset inventory

| Dataset ID | Sheet | Số cột | Header theo thứ tự |
|---|---|---:|---|
| `ton-gia` | `TỒN GIÁ` | 11 | `NGUỒN, GOLDCODE, TÊN SẢN PHẨM, BARCODE, TỒN, GIÁ BÁN, NGÀY CẬP NHẬT, THÔNG TIN, ẢNH BARCODE, BANNER, GIÁ BÁN HIỂN THỊ` |
| `thay-doi-gia` | `THAY ĐỔI GIÁ` | 8 | `GOLDCODE, BARCODE, TÊN SẢN PHẨM, GIÁ CŨ, GIÁ MỚI, NGÀY, PRICE_TYPE, SOURCE` |
| `thung-lo` | `THÙNG,LÔ` | 6 | `CG, BARCODE, TÊN, GIÁ, GIÁ BÁN HIỆN TẠI, NGÀY CẬP NHẬT` |
| `date` | `DATE` | 7 | `GOLDCODE, BARCODE, TÊN SẢN PHẨM, DATE, SL, NGÀY CẦN BÁO, CẢNH BÁO` |
| `in-gia` | `IN GIÁ` | 4 | `STT, BARCODE, NGÀY, ID` |

## 3. Consumer và dependency map

**Verified today:** năm dataset dưới đây được publisher đưa vào Shared Local Cache. Consumer nghiệp vụ chính thức, field-level dependency, phép tính và output cache tương ứng chưa được xác minh đầy đủ. Không tự gán consumer dựa trên tên sheet hoặc tên module.

| Dataset | Data class hiện tại | Update policy đã xác minh | Consumer/feature | Output cache |
|---|---|---|---|---|
| `ton-gia` | Snapshot source | Nằm trong STEP7 release hiện tại; lịch publish theo ETL chain | Seasonal processor → consumer-ready derived cache | Seasonal Shared Derived Cache |
| `thay-doi-gia` | Snapshot source | Nằm trong STEP7 release hiện tại; lịch publish theo ETL chain | Chưa xác định đầy đủ | Chưa xác định |
| `thung-lo` | Snapshot source | Nằm trong STEP7 release hiện tại; lịch publish theo ETL chain | Chưa xác định đầy đủ | Chưa xác định |
| `date` | Snapshot source | Nằm trong STEP7 release hiện tại; lịch publish theo ETL chain | Chưa xác định đầy đủ | Chưa xác định |
| `in-gia` | Snapshot source | Nằm trong STEP7 release hiện tại; lịch publish theo ETL chain | Chưa xác định đầy đủ | Chưa xác định |

Không được suy luận rằng cả năm dataset có cùng cadence vĩnh viễn. Việc chúng cùng nằm trong release hiện tại không chứng minh chúng đều cần cập nhật hàng ngày trong mọi tương lai.

### 3.1. Required dataset contract (khi xác minh consumer)

Mỗi dataset mới hoặc được phân loại lại cần ghi:
- Stable dataset ID; source workbook/sheet hoặc publisher owner.
- Schema version, header/shape, field semantics được xác nhận.
- Data class: scheduled snapshot, stable/manual-only, fixed-purpose/pinned, feature-derived hoặc local working state.
- Update policy, effective date (nếu có), content version/checksum.
- Feature owner và dataset/field được Feature sử dụng (ghi nhận khi đã source-trace).
- Processor/schema compatibility và điều kiện invalidation do Feature sở hữu.
- Output cache ID(s), purpose và persistence policy do Feature định nghĩa.
- Retention, compatibility, migration/rollback behavior.

### 3.2. Feature-owned input / output mapping

Không xây một central registry/scheduler để điều phối mọi nghiệp vụ. Mỗi Feature tự sở hữu mapping dataset/field đầu vào, công thức, điều kiện tính lại và output cache của mình. DATA_MAP chỉ ghi nhận những quan hệ đã được xác minh để phục vụ tra cứu kiến trúc; không trở thành danh sách runtime bắt buộc mà mọi Feature phải đăng ký.

| Feature ID | Input dataset/fields đã xác minh | Output cache do Feature sở hữu | Business rule / recompute owner | Evidence |
|---|---|---|---|---|
| Chưa xác minh | Chưa xác minh | Chưa xác minh | Feature owner | Cần source trace |

Một Feature có thể có nhiều output phục vụ mục đích khác nhau. Ví dụ cache projection để hiển thị không đồng nhất với Working State của phiên Stocktake. Feature phải tự bảo vệ dữ liệu thao tác khi Shared Cache thay đổi.

### 3.2.1. Planned Hamper consumers — architecture only, not runtime evidence

The current release has one employee-led **Hamper tự chọn** workflow and one future supplied-kit discovery capability. Customer is an optional association within the unified Hamper Context model, not a separate workflow, data consumer or cache. Customer information is entered by employees at final Review; no external Customer master/feed is assumed. No Hamper remote consumer is currently implemented after the clean-slate reset.

| Capability / read model | Planned input | Planned output / persistence | Business rule / recompute owner | Evidence / state |
|---|---|---|---|---|
| HMP-READY-MADE | Future upstream supplied-kit feed (ID/schema unknown); Seasonal references only when explicitly mapped | Ready-made Kit Cache | Ready-made capability | Proposed; upstream feed blocks data integration |
| HMP-SELF-SELECTED | Seasonal derived `ton-gia` product rows and source metadata | Feature-owned Hamper catalog projection + separate employee-scoped transient Working State / Edit Working State | Hamper tự chọn capability | Proposed; no runtime consumer for the new unified workflow |
| HMP-PICKED-LIST | Authoritative committed Hamper records from the single-store persistence boundary; no direct `ton-gia` dependency | Picked Hamper List Cache / committed read projection | Picked-list read model | Proposed; no replacement schema or consumer |

The catalog projection is source-derived display data; Working State is employee-local intent and is not a Draft business entity. Picked Hamper List contains only verified authoritative committed records. Realtime is an invalidation signal; receiving devices re-read the authoritative revision. The Ready-made cache is not a committed picked-list record. There is no Customer capability/cache or branch/site partition in the current release. See [Hamper PCR-01 Data Architecture](../seasonal/hamper/PCR01_DATA_ARCHITECTURE.md).

### 3.3. Data classes và publication policy

| Class | Nơi sở hữu | Cập nhật | Có nằm trong daily Snapshot? |
|---|---|---|---|
| Scheduled / daily source | Publisher + Cloud manifest | Theo ETL/publish cadence đã xác nhận | Có, nếu manifest khai báo |
| Stable reference / manual-only | Publisher được ủy quyền | Chỉ khi có lần publish thủ công/version mới | Không tự động |
| Fixed-purpose / pinned | Publisher + policy owner | Khi chủ động nâng version hoặc đổi mục đích | Không tự động |
| Feature-derived output | Feature local persistence | Khi dependency/processor invalidation yêu cầu | Không |
| Local working state | Feature/workflow owner | Theo thao tác nghiệp vụ | Không |

Các class trên là taxonomy đích, chưa có nghĩa manifest hiện đã hỗ trợ chúng. Không gán dataset hiện tại vào manual-only hoặc pinned khi chưa có xác nhận nghiệp vụ.

## 4. Bảo toàn source

- Header là một phần payload và được giữ nguyên.
- Không đổi tên cột, thứ tự cột hoặc kiểu dữ liệu theo suy đoán.
- Không loại dòng trống/duplicate khi chưa có đặc tả.
- Không tách hoặc chuẩn hóa barcode.
- Không ép giá trị số thành chuỗi hoặc ngược lại ngoài serialize cần thiết.
- Date cell được biểu diễn ISO theo múi giờ Việt Nam; đây là quy tắc serialize, không phải thay đổi business value.
- Mọi schema change cần version và cập nhật tài liệu.

## 5. Khi thêm dataset hoặc output cache

Ghi nhận contract tại §3.1 và cập nhật consumer/dependency matrix. Bảo toàn quy tắc blank/null/date, duplicate/order và thứ tự header. Không thêm output cache vào source dataset inventory; output cache thuộc feature owner và phải có ID riêng.


## Seasonal derived-cache mapping — Tết

The committed `ton-gia` dataset is normalized once by the app/session-scoped Seasonal processor into the local Seasonal Shared Derived Cache. Every normalized record also retains all 11 original source cells in `sourceColumns`, in their original order and value types, so future Seasonal consumers do not lose fields they have not yet activated. Downstream consumers use the normalized projection without changing its source identity. The source Shared Local Cache remains authoritative; neither derived cache is a new source of truth.

| Layer | Owner | Responsibility | Persistence |
|---|---|---|---|
| Source snapshot | Data Platform | Verify and atomically commit the published dataset | Existing Shared Local Cache IndexedDB |
| Seasonal Shared Derived Cache | Seasonal | Normalize source fields, preserve every source row, reconcile row-level changes | `retailos-seasonal-derived-cache` IndexedDB |

### `ton-gia` field ownership

| Source field | Seasonal normalized row | Consumer guidance |
|---|---|---|
| NGUỒN | `source` | Product source display |
| GOLDCODE | `goldcode` | Search and conditional row identity; not globally unique |
| TÊN SẢN PHẨM | `name` | Product name/search |
| BARCODE | `barcode` | Search/scanner and conditional row identity |
| TỒN | `stockRaw`, `stock` | Current stock validation |
| ẢNH BARCODE | `imageUrl` | Product image |
| GIÁ BÁN HIỂN THỊ | `displayPriceRaw` | Preserve raw value; consumers own business interpretation |
| GIÁ BÁN | `sourceColumns[5]` | Retained unchanged for downstream consumers |
| NGÀY CẬP NHẬT | `sourceColumns[6]` | Retained unchanged; no inferred date semantics |
| THÔNG TIN | `sourceColumns[7]` | Retained for future Seasonal consumers |
| BANNER | `sourceColumns[9]` | Retained for future Seasonal consumers |

Every non-empty source row remains distinct. Single-row GOLDCODE groups use GOLDCODE identity; multi-row groups require a unique GOLDCODE + BARCODE pair; repeated/blank pairs remain explicitly ambiguous. No deduplication or aggregation is performed.

The Seasonal cache records source release/date, exact Shared Cache commit identity, source schema version and processor version. Same release/date with a changed commit ID still triggers processing. An unchanged identity skips processing and row writes. Changed rows are updated, new rows inserted, removed rows deleted, and metadata plus row records are verified in one IndexedDB transaction.

The cache is local-only. It does not use Cloudflare or Supabase for derived product rows and does not create a network sync/realtime path. Future Seasonal workflows may consume the same contract when their business rules are defined; this map does not define their schemas or screens.


## Home status indicator ownership

Home's operational statusline reads:
- Shared Cache availability from the five committed dataset records in the existing `retailos-module-data` IndexedDB.
- Seasonal processing health from the `retailos-seasonal-derived-cache` metadata and the separate local `retailos-seasonal-diagnostics` database.

The legacy module snapshot cache remains the input for business notice calculation only. Its empty/ready state is not a signal that the Shared Local Cache release is empty/ready. Home displays these indicators separately and refreshes them from local commit/status events without polling or network requests. See [Home Shared Data Status](../home/HOME_SHARED_DATA_STATUS.md).


## Hamper consumer contract correction — 2026-12-18

For Hamper, the owner-approved product input is the existing Seasonal Derived Cache built from ton-gia. This is not a request to re-audit ETL or join thay-doi-gia/thung-lo for price interpretation. Hamper owns the downstream projection of GIÁ BÁN HIỂN THỊ (raw source text, effective unit price, promotion note) and reconciles every relevant source-derived field when Seasonal publishes a new snapshot. The feature projection is incremental and designed for the same 7k→30k scale. See [Hamper Owner Decisions & Next Plan](../seasonal/hamper/OWNER_DECISIONS_AND_NEXT_PLAN.md).

## Display-specific consumer semantics — 2026-12-18

The Display consumer's selected fields, price interpretation, stock/collection handling and incremental refresh expectations are specified in [HMP-VS-01A Display Discovery](../seasonal/hamper/view-specs/VS-01A-DISPLAY-DISCOVERY.md). This is a downstream Feature-owned interpretation of the existing Seasonal Derived Cache, not a change to publisher payload or ETL semantics. The Display feature must preserve raw source provenance and separate source stock from employee-confirmed physical collection.


## Hamper committed Picked List and synchronization contract — 2026-12-25

The Picked Hamper List is one committed projection over the unified Context aggregate. Customer is an optional relationship created/matched from employee-entered information at final Review; it is not an external dataset dependency and must not create a second cache.

The committed projection has two presentation shapes:
- anonymous Context: individual Hamper entries;
- Customer-associated Context: Customer/pick group with name, phone, Pick date and Hamper count, expandable to Hampers and Product Lines.

Local micro-edits are staged in Edit Working State and submitted in one explicit Save. Customer detach, Customer cascade delete and one-Hamper delete are immediate confirmed top-level transactions. Each successful transaction emits one final-state invalidation. Receivers coalesce missed events, fetch the latest authoritative state and update the proven affected scope. There is no continuous polling; open/foreground/reconnect performs one catch-up before online Picked List display. Offline cache is unverified until reconciled.

See [Hamper PCR-01](../seasonal/hamper/PCR01_DATA_ARCHITECTURE.md) and [HMP-SPEC-06](../seasonal/hamper/HMP-SPEC-06-CONTEXT-LIFECYCLE-AND-RUNTIME-ALIGNMENT.md). This is a planned contract, not evidence that remote Hamper persistence/Realtime is active today.
