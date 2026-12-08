# RetailOS Data — System Architecture

## 1. Hai vòng đời dữ liệu

RetailOS phân biệt:

1. **Shared snapshot data:** dữ liệu nền được ETL chuẩn bị, phân phối về thiết bị và dùng chung bởi nhiều chức năng.
2. **Feature working data:** dữ liệu phát sinh trong thao tác, trạng thái cộng tác, kết quả tính toán hoặc dữ liệu hiển thị riêng của từng chức năng.

Snapshot mới không được ghi đè Working State. Không nhập hai nhóm thành một kho dữ liệu duy nhất.

## 2. Data flow

```text
Nguồn / workbook
      |
      v
Apps Script ETL chain (mỗi step là execution riêng)
      |
      v
STEP7 Snapshot Publisher (execution độc lập)
  - mở workbook nguồn bằng spreadsheet ID
  - đọc/validate 5 dataset
  - gzip + SHA-256
  - upload từng object
  - commit manifest sau cùng
      |
      v
Cloudflare Worker + private R2
      |
      +---- Durable Object WebSocket Hub
                  |
                  v
          App đang hoạt động
          - nhận release signal
          - so sánh releaseId với cache
          - chỉ tải khi release thay đổi
          - kiểm checksum/schema
          - commit cache nguyên tử
                  |
                  v
          Shared Local Cache (IndexedDB)
                  |
          +-------+-------+
          v               v
      Consumer A       Consumer B
      đọc phần cần     đọc phần cần
      tự tính toán     tự tính toán
          |               |
          v               v
      Feature Cache / Working State
```

Cloudflare nhận, lưu trữ và phân phối snapshot; không join dữ liệu, chuẩn hóa business key hoặc tính toán nghiệp vụ thay ETL/consumer.

## 3. Shared Local Cache

- Là kho snapshot dùng chung toàn ứng dụng, không thuộc Seasonal hoặc bất kỳ module UI nào.
- Dataset có định danh riêng; consumer tự yêu cầu đúng dataset cần dùng.
- Cache engine lưu payload opaque, không áp đặt cách diễn giải nghiệp vụ.
- Đang dùng IndexedDB database `retailos-module-data`, object store `snapshots`, key prefix `dataset:`; không tạo DB/store mới chỉ cho Seasonal.
- Dataset ID là kiểu mở, không đóng cứng vào năm dataset hiện tại.
- Thêm dataset không cần đổi cấu trúc IndexedDB; schema/version/metadata thuộc data/release contract.
- Cache dùng chung không thay thế cache riêng của chức năng.

## 4. Feature Cache / Working State

- Thuộc phạm vi chức năng.
- Lưu kết quả tính toán, index, filter, trạng thái hiển thị, bản nháp và dữ liệu thao tác.
- Derived cache có thể tái tạo từ snapshot khi phù hợp.
- Working State chưa đồng bộ hoặc đang thao tác không được xóa như cache tạm.
- Nếu cần cấu trúc tối ưu, consumer tạo derived data trong cache riêng và giữ được liên hệ với release/schema nguồn.

## 5. Release consistency

- Release hiện tại gồm năm dataset trong [DATA_MAP.md](./DATA_MAP.md).
- Publisher upload object riêng; manifest chỉ commit sau khi đủ object và metadata khớp.
- Client kiểm SHA-256, gzip, header, số dòng và độ rộng dòng trước khi ghi.
- Các dataset của release được ghi trong một IndexedDB read-write transaction. Nếu tải/validate lỗi, cache cũ được giữ.
- Release ID định danh nội dung bất biến.
- Cache có thể đọc từng dataset; consumer không cần tải/đọc tất cả chỉ vì chúng cùng release.

## 6. WebSocket và reconnect

- Một WebSocket runtime ở cấp ứng dụng sau khi employee session hợp lệ.
- WebSocket chỉ báo metadata release; payload nằm trong R2.
- Không polling R2 và không yêu cầu nhân viên bấm sync.
- Release ID trùng cache thì không tải.
- Khi offline, app suspend hoặc kết nối bị ngắt, runtime reconnect khi có điều kiện và nhận trạng thái release hiện tại.
- Đây là tín hiệu nội bộ của app, không phải push notification tới nhân viên.

## 7. Ranh giới trách nhiệm

| Thành phần | Làm gì | Không làm gì |
|---|---|---|
| ETL | Tạo dữ liệu và business transformation | Phân phối realtime tới thiết bị |
| STEP7 | Đọc workbook, validate, gzip/hash, upload/commit | Điều phối STEP0–STEP6 hoặc tự đoán trạng thái chain |
| Worker | Auth gate, API upload/download, release coordination | Join/normalize/tính business data |
| R2 | Lưu object snapshot bất biến và manifest | Lưu Working State |
| Durable Object | Phát release signal qua WebSocket | Lưu payload snapshot |
| Shared Local Cache | Lưu source dataset dùng chung trên thiết bị | Tính nghiệp vụ hoặc thay cache riêng |
| Feature consumer | Chọn dữ liệu, tính toán, trình bày theo nghiệp vụ | Sở hữu/nhân bản toàn bộ source snapshot |

## 8. Mở rộng dataset/schema

Khi thêm dataset:
1. Chọn ID ổn định, không gắn với tên module UI.
2. Khai báo schema version, nguồn, owner và consumer trong data map.
3. Mở rộng publisher và release manifest.
4. Bổ sung validation theo schema thực tế; không ép mọi payload thành bảng nếu không phù hợp.
5. Bổ sung consumer/test và chính sách tương thích.
6. Quyết định giữ, chuyển đổi, dual-read hoặc loại cache cũ có kiểm soát.

Đổi schema không mặc định xóa toàn bộ cache. Ưu tiên versioning theo dataset và migration có thể rollback.

## 9. Nguyên tắc phối hợp với AI

Đây là baseline để hiểu hệ thống, không phải lệnh cấm phản biện. AI nên nêu phương án tốt hơn khi có căn cứ. Trước khi thay đổi workflow/ranh giới đang chạy, cần trình bày vấn đề, lợi ích, chi phí, rủi ro, tương thích và rollback; sau đó hỏi chủ dự án. Không tự áp đặt refactor lớn.
