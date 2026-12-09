# RetailOS Data — Operations & Infrastructure

## 1. DEV infrastructure

| Thành phần | Cấu hình | Trạng thái |
|---|---|---|
| Cloudflare Worker | `retailos-data-dev` | Đã deploy |
| Worker URL | `https://retailos-data-dev.go-retailos.workers.dev` | DEV |
| R2 bucket | `retailos-home` | Private, đã tạo |
| R2 binding | `SNAPSHOTS` | Đã cấu hình |
| Durable Object | `SnapshotHub` | Đã binding |
| DO instance | `retailos-snapshot` | Release hub |
| Auth Worker | `https://retailos-auth-dev.go-retailos.workers.dev` | Employee auth |
| Publisher secret | `PUBLISH_SECRET` | Cloudflare secret; không commit |
| Apps Script properties | `RETAILOS_DATA_WORKER_URL`, `RETAILOS_DATA_PUBLISH_SECRET` | Cần có trong ETL project |

Đây là cấu hình DEV. Không suy diễn cấu hình PROD từ bảng này.

## 2. API đang dùng

| Method | Path | Vai trò |
|---|---|---|
| GET | `/v1/health` | Health check |
| GET | `/v1/datasets/:releaseId/:datasetId` | Employee tải gzip object |
| POST | `/v1/publish/:releaseId/:datasetId` | Publisher upload dataset |
| POST | `/v1/publish/:releaseId/commit` | Commit manifest/release |
| GET | `/ws` | WebSocket release signal |

R2 key: `releases/{releaseId}/{datasetId}.json.gz`. Object theo release là immutable.

## 3. ETL / STEP7 workflow

- ETL chain chạy theo execution độc lập cho từng step.
- STEP7 là execution độc lập; không sửa dispatcher và không điều phối các step khác.
- Chủ hệ thống cấu hình STEP7 trong chain ở vị trí phù hợp sau các bước tạo nguồn.
- STEP7 tự mở workbook bằng spreadsheet ID khai báo bên trong script; không phụ thuộc biến toàn cục ở project khác.
- STEP7 kiểm tra đủ năm sheet/header/column count, gzip + SHA-256, upload từng object rồi commit release.
- Lỗi đọc/validate/upload/commit phải làm execution thất bại; không công bố release hoàn chỉnh.
- STEP7 không thể tự chứng minh các step trước đã thành công; thứ tự và điều kiện chạy thuộc chain config.
- Không thêm time trigger riêng và không chạy publisher giữa chuỗi tạo dữ liệu.

## 4. App runtime — verified current vs target

**Verified current baseline (main source/docs at audit):**
- App có app-level WebSocket runtime sau employee session hợp lệ.
- Release signal mang metadata; payload nằm trong R2.
- Client so release ID, tải các dataset của release hiện tại, kiểm checksum/schema và commit qua IndexedDB transaction.
- Runtime có reconnect theo socket close, online, visibility resume và auth refresh; không polling R2.

**Target after SL-01–SL-03 (not implemented yet):**
- Không giữ WebSocket liên tục. Dùng notification/short-lived latest-release discovery khi app active.
- Khi nhận tín hiệu, so sánh manifest per dataset; chỉ tải dataset thiếu/thay đổi.
- Nếu app đóng hoặc bỏ lỡ tín hiệu, kiểm tra durable latest manifest khi start/foreground; Web Push chỉ dùng nếu triển khai và browser hỗ trợ.
- Ghi sync journal/checkpoint; retry/resume đúng dataset bị gián đoạn.
- Xác minh, stage, commit nguyên tử; read-back rồi mới ghi device acknowledgement.
- Đóng kết nối sau discovery/sync cycle. Không reconnect loop.
- Giữ last-known-good cache trong toàn bộ quá trình candidate release chưa hoàn tất.

Không dùng target bullets như mô tả trạng thái đã chạy. Xem [LIFECYCLE.md](./LIFECYCLE.md) §SL-01–SL-03.

## 5. Device cache

- IndexedDB DB: `retailos-module-data`.
- Object store: `snapshots`.
- Feature/module records dùng module ID hiện hữu.
- Shared dataset records dùng key prefix `dataset:`.
- Clear module cache/logout giữ shared dataset records.
- Snapshot source data, feature-derived output cache và employee Working State là ba ownership khác nhau; không dùng clear module cache để xóa hai nhóm sau.
- Current shared-cache event: `retailos:module-snapshots-updated`. Event tồn tại không đồng nghĩa đã có dependency registry hoặc feature job scheduler.
- Không xóa cache chung để xử lý lỗi tải release mới.
- Working State cần persistence/retention riêng, không đưa vào snapshot cache.

## 6. Security

- Không commit publisher secret, Supabase token, access token hoặc credential.
- Secret chỉ lưu trong Cloudflare secret binding và Apps Script Script Properties.
- Setup helper dùng `setProperties(..., false)` để giữ nguyên Script Properties ETL hiện có.
- Không log secret hoặc Authorization header.
- R2 giữ private; download đi qua Worker xác thực.
- CORS hiện cho phép GitHub Pages DEV và localhost Vite; thay domain cần cập nhật có chủ đích.
- Không đưa workbook dữ liệu thật lên GitHub.

## 7. Free-tier và cost watch

Mục tiêu là tận dụng free tier và tránh dịch vụ trả phí không cần thiết. Hạn mức/đơn giá Cloudflare Workers, Durable Objects, R2 và Supabase có thể thay đổi theo thời gian và loại tài khoản. Trước khi mở rộng tải hoặc tần suất publish, kiểm tra dashboard và pricing hiện hành; không khẳng định hệ thống luôn miễn phí.

Theo dõi:
- Worker requests, CPU time, 4xx/5xx.
- DO requests, WebSocket connections và connection duration.
- R2 object count, storage, Class A/B operations và egress theo chính sách hiện hành.
- Kích thước release, tần suất publish và tỷ lệ download lỗi.
- IndexedDB quota/storage eviction trên thiết bị thật.

Cảnh báo chi phí là đầu vào quyết định, không phải lý do tự động thay kiến trúc.

## 8. Trạng thái kiểm chứng và cảnh báo

Tại lần kiểm tra trước khi cập nhật tài liệu:
- Worker DEV đã deploy và xuất hiện trong danh sách Worker.
- R2 bucket tồn tại nhưng metric báo chưa có snapshot object nào.
- Chưa xác minh end-to-end bằng release thật.
- Health endpoint chưa được browser tool xác minh trực tiếp trong lần kiểm tra đó.

Sau lần publish đầu tiên, kiểm tra bằng logs/diagnostics và cache inspection: STEP7 execution/release ID; object + manifest trong R2; release signal; tải đúng release; cache dataset đúng version; reload/offline/online giữ cache; consumer đọc cache. Đây là kiểm chứng nội bộ, không tạo UI trạng thái cho nhân viên.

## 9. Troubleshooting

| Triệu chứng | Kiểm tra |
|---|---|
| STEP7 không đọc sheet | Spreadsheet ID, quyền tài khoản Apps Script, sheet name/header |
| Upload lỗi | Worker URL, Script Properties, secret, Worker logs, HTTP response |
| Commit lỗi | Đủ object và metadata; không sửa manifest thủ công |
| Không nhận signal | Auth session, WebSocket, Worker/DO logs, reconnect |
| Checksum/schema mismatch | Giữ cache cũ; đối chiếu object, manifest, publisher |
| IndexedDB lỗi | Browser support, quota và storage eviction |
| Cache không cập nhật | So release ID, cache record, update event; không thêm polling trước khi tìm nguyên nhân |

## 10. Data lifecycle runbook target

1. Publisher commit manifest/latest release sau khi object hoàn chỉnh.
2. Active device nhận signal hoặc foreground discovery.
3. So manifest với local committed manifest; lập danh sách dataset thiếu/thay đổi.
4. Resume journal/checkpoint nếu có; tải và verify từng dataset.
5. Commit Shared Cache; read-back xác nhận.
6. Gửi device acknowledgement sau commit; đóng kết nối.
7. Phát local event nội bộ; chỉ schedule feature phụ thuộc dataset thay đổi.
8. Feature ghi checkpoint/output cache riêng; hoàn tất output nào commit output đó.
9. Toàn bộ tiến trình tiếp tục chạy nền và im lặng. Dùng diagnostics/logs để kiểm tra; không render sync status, progress, loading, toast hoặc update banner trên UI vận hành.

Các bước 3–8 là target acceptance cho đến khi source/tests chứng minh đã triển khai. Không hướng dẫn vận hành nhân viên bấm sync thủ công.

## 11. Silent data runtime policy

- Không thiết kế nút Sync/Refresh cho nhân viên để hoàn tất Snapshot lifecycle.
- Không hiển thị tiến độ tải Snapshot, số dataset, trạng thái Shared Cache, tiến độ tính Feature Cache hoặc thông báo hoàn tất.
- Không dùng toast/badge/banner/loading skeleton/spinner để phản ánh các bước nội bộ.
- Khi đang refresh/recompute, feature tiếp tục dùng last-known-good output. Mỗi output mới chỉ thay thế output cũ sau khi validate và commit thành công.
- Diagnostics dành cho developer/operator phải tách khỏi UI vận hành và chỉ bật chủ động; không làm lộ trạng thái kỹ thuật cho nhân viên.
- Chỉ cảnh báo qua UI khi một thao tác nghiệp vụ cụ thể bị ảnh hưởng về tính đúng đắn/khả dụng; thông báo theo tác động nghiệp vụ, không theo lỗi pipeline.

## 12. Thay đổi hạ tầng

Trước thay đổi có ảnh hưởng, nêu vấn đề, lý do, phạm vi, chi phí/free-tier, backward compatibility, migration, kiểm chứng và rollback. Khuyến khích đề xuất tốt hơn; thay đổi workflow/ranh giới đang chạy cần trao đổi và được xác nhận trước.


## DEV snapshot diagnostics

Công cụ chẩn đoán chỉ xuất hiện khi chủ động bật query parameter `?dataDiagnostics=1` trên DEV app (sau khi đăng nhập). Không hiển thị trong luồng nhân viên thông thường và không bật ở PROD.

Panel đọc trực tiếp các record `dataset:*` trong IndexedDB hiện tại, hiển thị release ID, số dòng/cột thực tế và thời điểm cache. Runtime ghi lại các mốc WebSocket, nhận release, tải/validate từng dataset, commit và read-back verification. Log giới hạn 40 sự kiện gần nhất trong localStorage của trình duyệt; không lưu access token hay payload dữ liệu.

Quy trình kiểm chứng:
1. Mở DEV app với `?dataDiagnostics=1` và đăng nhập.
2. Mở panel `DEV · Snapshot diagnostics`.
3. Xác nhận WebSocket connected, release `20261208-c32a707456cdf2a9` received, 5 dataset verified và `indexeddb-readback-verified`.
4. Bấm `Đọc lại IndexedDB`; cả 5 dataset phải cùng release ID, số dòng/cột khớp manifest.
5. Reload trang, mở lại panel và đọc cache lần nữa. Cache phải còn nguyên và cùng release ID dù runtime kết nối lại.
6. Nếu app đã cache đúng release trước khi bật diagnostics, sự kiện `cache-already-current` là hợp lệ; panel vẫn xác minh trực tiếp các record trong IndexedDB.

Diagnostics chỉ quan sát và xác minh; không có nút ghi/xóa snapshot. Xóa log chỉ xóa nhật ký chẩn đoán, không tác động dữ liệu cache.
