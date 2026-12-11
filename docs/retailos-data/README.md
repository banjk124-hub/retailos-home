# RetailOS Data Platform

Tài liệu chuẩn để hiểu, triển khai và kiểm chứng tầng cung cấp dữ liệu của RetailOS. Source code và runtime evidence quyết định trạng thái thực tế; tài liệu mô tả contract và kế hoạch triển khai.

## Tài liệu chuẩn

| File | Phạm vi |
|---|---|
| [SYSTEM.md](./SYSTEM.md) | Kiến trúc, ranh giới trách nhiệm và data flow |
| [LIFECYCLE.md](./LIFECYCLE.md) | DP-01..DP-06: yêu cầu, trạng thái source, acceptance và thứ tự triển khai |
| [DATA_MAP.md](./DATA_MAP.md) | Inventory/schema của publisher hiện tại; không phải giới hạn dataset của platform |
| [OPERATIONS.md](./OPERATIONS.md) | Cloud/ETL/Worker/R2/IndexedDB, API, runbook và trạng thái kiểm chứng |
| [AUDIT_2026-12-10.md](./AUDIT_2026-12-10.md) | Bằng chứng source audit, giới hạn hiện tại và các vấn đề cần xử lý |

**Thứ tự đọc:** README → SYSTEM → LIFECYCLE → DATA_MAP → OPERATIONS. Audit là bằng chứng nền, không thay thế trạng thái source mới nhất.

## Ranh giới đã chốt

Data Platform chỉ chịu trách nhiệm:
- Phát hiện latest release.
- Tải và xác minh source datasets.
- Lưu tiến trình để phục hồi sau gián đoạn.
- Công bố release hợp lệ vào Shared Cache.
- Cung cấp API đọc dataset và phát event sau commit.
- Diagnostics/recovery nội bộ.

Data Platform không quy định Feature lấy dataset/cột nào, lọc/join/tính toán thế nào, tạo bao nhiêu trang, dashboard hay báo cáo, hoặc cách các Feature phối hợp nghiệp vụ. Mỗi Feature tự sở hữu các quyết định đó; quan hệ giữa các Feature được xác định bằng hợp đồng tích hợp cụ thể giữa những bên liên quan.

PCR-01 là hợp đồng trình bày tính liên tục khi dữ liệu thay đổi, không chỉ khi Snapshot được tải. Data Platform cung cấp tín hiệu thay đổi tin cậy; Feature/Presentation quyết định cách chuyển tiếp số liệu, row, chart và trạng thái UI. Mọi xử lý nền vẫn im lặng, không hiện loading/sync/progress cho nhân viên.

## Trạng thái implementation và baseline kiến trúc

- **MAIN baseline:** `334717a82b6fb51ac73a689d382a3954127e4e36` (PR #335, 2026-12-10). Giữ authenticated WebSocket, latest-on-connect, broadcast và reconnect.
- **DP hardening branch:** `fix/dp-02-05-integrity-recovery-events`, tách từ MAIN baseline trên. Chưa merge; CI exact-head và DEV runtime acceptance là các gate bắt buộc.
- **DP-02:** durable per-dataset checkpoints và compressed staging đã có. Đợt hardening bổ sung timeout 45 giây cho mỗi request/body, retry không mất release với exponential backoff có trần 60 giây, và tái sử dụng các dataset đã xác minh.
- **DP-03:** read-back và kiểm tra candidate được chuyển vào cùng read-write IndexedDB transaction với bước ghi active records. Nếu xác minh thất bại, transaction abort và giữ nguyên last-known-good. Transaction cũng so sánh snapshotDate/publishedAt với record active để chặn candidate cũ từ tab khác.
- **DP-04:** Shared Cache API giữ dataset ID và payload tổng quát; publisher/runtime hiện tại vẫn dùng contract năm dataset.
- **DP-05:** event Shared Cache được tách thành `retailos:shared-datasets-updated`; event `retailos:module-snapshots-updated` tiếp tục dành cho legacy Apps Script module sync.
- **Behavioral verification:** bổ sung Playwright browser tests chạy IndexedDB thật trong Chromium cho rollback khi read-back thất bại, stale-release guard, event isolation và retry quá ba lần. Chưa được coi là pass cho đến khi exact-head CI chạy xong.
- **DEV runtime acceptance:** vẫn tách biệt với CI; chưa tuyên bố force-close/resume, network recovery hoặc thiết bị thật đã nghiệm thu.

## Các giới hạn hiện tại phải giữ rõ

- Publisher/Worker/client đang khóa vào 5 dataset hiện hành và header cụ thể. Đây là legacy operational contract của STEP7, không phải kiến trúc mở rộng cuối cùng.
- IndexedDB: database `retailos-module-data`, store `snapshots`, keyPath `moduleId`; Shared Cache dùng `dataset:<id>`, DP-02 dùng `transfer:<releaseId>:<datasetId>`. Không tăng DB version hoặc tạo store/database mới.
- MAIN runtime giữ tải song song 5 dataset; DP-02 bổ sung durable staging theo từng dataset để lần mở sau tái sử dụng bytes đã tải và xác minh.
- Event legacy module sync: `retailos:module-snapshots-updated`; Shared Cache release event: `retailos:shared-datasets-updated`. Không gộp hai contract.
- Legacy Apps Script module sync vẫn tồn tại trong `moduleDataService.ts`; không mặc định coi nó đã được hợp nhất với Snapshot Release Runtime.
- Không có đảm bảo PWA tiếp tục chạy sau khi người dùng force-close. Thiết kế phải phục hồi ở lần mở/foreground kế tiếp.

## Không nằm trong phạm vi

Không xây central Feature scheduler, dependency registry, universal recalculation engine, Feature Cache coordinator, Supabase Realtime cho Snapshot, periodic polling hoặc bắt buộc Web Push. WebSocket chỉ tồn tại trong thời gian app runtime active, không phải kết nối chạy sau khi app đóng. Không triển khai business logic vào Worker/Shared Cache. Feature-specific cache/recompute/integration sẽ làm cùng từng Feature khi có yêu cầu thực tế.

## Quy tắc thay đổi

1. Source/test/runtime evidence ưu tiên hơn tài liệu cũ.
2. Phân biệt code đã có, CI đã pass và runtime đã nghiệm thu.
3. Tái sử dụng database, cache records, Worker và publisher hiện có nếu tương thích.
4. Không xóa hoặc thay thế hành vi legacy khi chưa trace caller và migration.
5. Không đưa trạng thái kỹ thuật pipeline lên UI nhân viên.
6. DEV verification, merge, deploy và Production promotion là các gate riêng.
