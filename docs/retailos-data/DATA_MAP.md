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
| `ton-gia` | Snapshot source | Nằm trong STEP7 release hiện tại; lịch publish theo ETL chain | Chưa xác định đầy đủ | Chưa xác định |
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


## Feature consumer mapping — Tết Hamper tự chọn

The Seasonal Tết Feature is a business consumer of the existing Shared Local Cache. It reads only the committed dataset ID `ton-gia`; it does not register a central consumer or change Data Platform ownership.

| Dataset field | Consumer behavior |
|---|---|
| NGUỒN | Display product source |
| GOLDCODE | Stable product key; preserve as text |
| TÊN SẢN PHẨM | Product lookup and display |
| BARCODE | Manual lookup and existing scanner lookup; preserve as text |
| TỒN | Parse as integer and validate selected quantity |
| ẢNH BARCODE | Product image |
| GIÁ BÁN HIỂN THỊ | Parse price lines and calculate current price |
| GIÁ BÁN | Not a fallback for displayed-price parsing |

The Feature subscribes to `retailos:shared-datasets-updated`, filters for `ton-gia`, then rereads that dataset from Shared Local Cache. It preserves local Working State and recalculates current price/stock presentation.

Saved hamper data is separate from the source dataset and is stored in Supabase DEV tables `tet_hampers` and `tet_hamper_items`. Supabase Realtime carries only hamper invalidation/version metadata; it does not transport product rows or snapshot releases.
