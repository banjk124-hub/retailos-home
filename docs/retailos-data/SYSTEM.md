# RetailOS Data — System Architecture

## 1. Ba vòng đời dữ liệu

RetailOS phân biệt:

1. **Shared snapshot data:** dữ liệu nền được ETL chuẩn bị, phân phối về thiết bị và dùng chung bởi nhiều chức năng.
2. **Feature-derived cache:** dữ liệu được chức năng tính từ Shared Snapshot, có thể có nhiều output cache cho các mục đích khác nhau.
3. **Feature working data:** dữ liệu phát sinh trong thao tác, trạng thái cộng tác hoặc nghiệp vụ đang thực hiện; có ownership và retention riêng.

Snapshot mới không được ghi đè Working State. Không nhập hai nhóm thành một kho dữ liệu duy nhất.

## 2. Data flow

```text
Source workbook / ETL
        |
        v
STEP7 Snapshot Publisher
  validate -> gzip/hash -> immutable objects -> commit manifest
        |
        v
Cloudflare Worker + private R2 + SnapshotHub
  latest manifest is source of truth
  small release signal to active devices
        |
        +---- short-lived discovery / notification
                       |
                       v
              Device Snapshot Runtime
              compare manifest per dataset
              download missing/changed only
              verify -> stage -> atomic commit
              acknowledge after read-back
                       |
                       v
              Shared Local Cache (IndexedDB)
                       |
             versioned local cache event
                       |
          +------------+-------------+
          v                          v
    Feature Consumer A         Feature Consumer B
    declared dependencies      declared dependencies
    local background compute   local background compute
    checkpoint per output      checkpoint per output
          |                          |
          v                          v
    Feature-owned caches / independent Working State
```

Notification, transfer, local commit and feature calculation are separate internal states. A release signal is not proof of download or commit. The entire data lifecycle runs silently in the background: no employee-facing update/loading/progress UI, no manual sync action and no wait state. See [LIFECYCLE.md](./LIFECYCLE.md) for SL-01–SL-07 target contracts and verified gaps, and PCR-01 v1.1 for presentation requirements.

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
- Tính toán và tạo output cache diễn ra ngầm; không tạo thông báo hoặc loading state cho nhân viên.
- Output được hoàn tất thì commit độc lập và chỉ thay cache tương ứng; output khác tiếp tục chạy theo dependency riêng.
- Working State chưa đồng bộ hoặc đang thao tác không được xóa như cache tạm.
- Nếu cần cấu trúc tối ưu, consumer tạo derived data trong cache riêng và giữ được liên hệ với release/schema nguồn.

## 5. Release consistency

- Release hiện tại gồm năm dataset trong [DATA_MAP.md](./DATA_MAP.md).
- Publisher upload object riêng; manifest chỉ commit sau khi đủ object và metadata khớp.
- Client kiểm SHA-256, gzip, header, số dòng và độ rộng dòng trước khi ghi.
- Các dataset của release được ghi trong một IndexedDB read-write transaction. Nếu tải/validate lỗi, cache cũ được giữ.
- Release ID định danh nội dung bất biến.
- Cache có thể đọc từng dataset; consumer không cần tải/đọc tất cả chỉ vì chúng cùng release.

## 6. Notification và kết nối

- Target architecture dùng tín hiệu release ngắn hạn, không duy trì WebSocket liên tục chỉ để chờ Snapshot.
- Khi app đang hoạt động, runtime nhận tín hiệu hoặc thực hiện latest-manifest check, đồng bộ nếu cần rồi đóng kết nối.
- Khi app không hoạt động, Web Push chỉ là phương án nếu được triển khai và nền tảng hỗ trợ. Không giả định browser luôn chạy nền.
- Nếu bỏ lỡ tín hiệu, app kiểm tra latest manifest khi khởi động/trở lại foreground; Cloud giữ latest committed release để thiết bị hội tụ về phiên bản mới nhất.
- Không polling R2, không tải full dataset nếu version/checksum không đổi.
- Không đưa release signal, sync progress, cache status hoặc computation status lên giao diện vận hành.
- **Hiện trạng:** code và OPERATIONS baseline hiện vẫn mô tả app-level WebSocket runtime cùng reconnect. Đây là trạng thái đang có, không phải target policy. Chưa được coi là SL-01 hoàn thành cho đến khi runtime thay đổi và có kiểm thử missed-signal/foreground.

## 7. Ranh giới trách nhiệm



| Thành phần | Làm gì | Không làm gì |
|---|---|---|
| ETL | Tạo dữ liệu và business transformation | Phân phối realtime tới thiết bị |
| STEP7 | Đọc workbook, validate, gzip/hash, upload/commit | Điều phối STEP0–STEP6 hoặc tự đoán trạng thái chain |
| Worker | Auth gate, API upload/download, release coordination | Join/normalize/tính business data |
| R2 | Lưu object snapshot bất biến và manifest | Lưu Working State |
| Durable Object | Lưu latest release và phát tín hiệu release | Lưu payload snapshot hoặc trạng thái tính toán feature |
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

## 9. Lifecycle authority và nguyên tắc phối hợp

- [LIFECYCLE.md](./LIFECYCLE.md) là tài liệu chi tiết cho SL-01 đến SL-07: Cloud notification, device sync journal, Shared Cache commit/acknowledgement, feature dependency, multi-output cache, manifest policy và performance/PCR-01.
- [DATA_MAP.md](./DATA_MAP.md) sở hữu inventory dataset, schema, update class và consumer/dependency mapping.
- [OPERATIONS.md](./OPERATIONS.md) sở hữu cấu hình triển khai, API, secret boundary, runbook và trạng thái kiểm chứng hạ tầng.

## 10. Ranh giới với Application Release Lifecycle

`docs/ai-context/PWA_RUNTIME_RELEASE.md` là authority riêng cho cập nhật application build: JS/CSS/WASM/assets, Service Worker, release notes, consent, candidate staging, activation và rollback. Data Lifecycle trong tài liệu này không sở hữu các cơ chế đó.

Hai kênh chỉ phối hợp qua compatibility metadata (build/processor/schema version) để xác định Feature Cache nào cần tính lại. Snapshot mới không kích hoạt Service Worker/reload app; application update không xóa Shared Cache hoặc Working State. Data sync và data computation luôn chạy ngầm, không mượn update/loading UI của Application Release.

## 11. Nguyên tắc phối hợp với AI

Đây là baseline để hiểu hệ thống, không phải lệnh cấm phản biện. AI nên nêu phương án tốt hơn khi có căn cứ. Trước khi thay đổi workflow/ranh giới đang chạy, cần trình bày vấn đề, lợi ích, chi phí, rủi ro, tương thích và rollback; sau đó hỏi chủ dự án. Không tự áp đặt refactor lớn.
