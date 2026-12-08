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
- Consumer feature IDs và chính xác dataset/field được sử dụng.
- Processor version và dependency/invalidation rule.
- Output cache ID(s), purpose, owner, completion/checkpoint policy.
- Retention, compatibility, migration/rollback behavior.

### 3.2. Feature dependency / output matrix

Đây là cấu trúc đích để điền bằng source trace và nghiệp vụ thực tế; ô chưa có bằng chứng phải giữ trạng thái chưa xác định.

| Feature ID | Input dataset IDs | Processor version | Output cache ID | Mục đích output | Recompute khi |
|---|---|---|---|---|---|
| Chưa xác minh | Chưa xác minh | Chưa xác minh | Chưa xác minh | Chưa xác minh | Chưa xác minh |

Một feature có thể có nhiều dòng/output cache. Ví dụ Stocktake có thể cần cache projection để hiển thị và working cache riêng cho phiên kiểm kê; không được nhập hai mục đích này thành một record hay xóa working state khi Snapshot thay đổi.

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
