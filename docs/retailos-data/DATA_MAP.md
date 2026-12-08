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

## 3. Consumer map

Năm dataset hiện được đưa vào Shared Local Cache. Chưa có nghiệp vụ Tết nào được xác định là consumer chính thức. Không coi việc dữ liệu đã có trong cache là quyền tự quyết định UI hoặc business logic.

| Dataset | Consumer/feature | Field sử dụng | Derived data | Feature cache | UI/đầu ra |
|---|---|---|---|---|---|
| 5 dataset hiện tại | Chưa xác định | Chờ mô tả nghiệp vụ | Chưa xác định | Chưa xác định | Chưa xác định |

## 4. Bảo toàn source

- Header là một phần payload và được giữ nguyên.
- Không đổi tên cột, thứ tự cột hoặc kiểu dữ liệu theo suy đoán.
- Không loại dòng trống/duplicate khi chưa có đặc tả.
- Không tách hoặc chuẩn hóa barcode.
- Không ép giá trị số thành chuỗi hoặc ngược lại ngoài serialize cần thiết.
- Date cell được biểu diễn ISO theo múi giờ Việt Nam; đây là quy tắc serialize, không phải thay đổi business value.
- Mọi schema change cần version và cập nhật tài liệu.

## 5. Khi thêm dataset

Ghi nhận: dataset ID, nguồn/sheet, schema version, header/shape, kiểu dữ liệu, quy tắc blank/null/date, duplicate/order, kích thước dự kiến, tần suất cập nhật, consumer, derived cache và chính sách tương thích.
