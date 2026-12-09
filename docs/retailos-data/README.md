# RetailOS Data Platform

Tài liệu chuẩn để hiểu, triển khai và kiểm chứng tầng cung cấp dữ liệu của RetailOS. Source code và runtime evidence quyết định trạng thái thực tế; tài liệu mô tả contract và kế hoạch triển khai.

## Tài liệu chuẩn

| File | Phạm vi |
|---|---|
| [SYSTEM.md](./SYSTEM.md) | Kiến trúc, ranh giới trách nhiệm và data flow |
| [LIFECYCLE.md](./LIFECYCLE.md) | DP-01..DP-06: yêu cầu, trạng thái source, acceptance và thứ tự triển khai |
| [DATA_MAP.md](./DATA_MAP.md) | Inventory/schema của publisher hiện tại; không phải giới hạn dataset của platform |
| [OPERATIONS.md](./OPERATIONS.md) | Cloud/ETL/Worker/R2/IndexedDB, API, runbook và trạng thái kiểm chứng |
| [AUDIT_2026-12-09.md](./AUDIT_2026-12-09.md) | Bằng chứng source audit, giới hạn hiện tại và các vấn đề cần xử lý |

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

## Trạng thái implementation tại HEAD PR #324

- PR #324: `feat/data-sl01-latest-release-discovery`, HEAD `5aa930264edd20ba90fcbd545defdbf7b21866d5`, đang mở, chưa merge.
- Exact-head CI for `5aa9302` is running after adding latest-discovery route edge-case tests. Previous documentation-only HEAD `191537f` passed TypeScript/production build; Supabase Preview was skipped because the branch is not associated with a Supabase Branch.
- SL-01 code: authenticated `GET /v1/latest`; client discovery ở startup, online và foreground; không dùng WebSocket trong app runtime.
- Chưa có DEV runtime acceptance trên đúng Worker/Pages deployment của HEAD PR.
- DP-02 chưa có durable per-dataset Transfer Journal/resume.
- DP-03 hiện có validation, atomic five-dataset commit và read-back; active manifest/version contract tổng quát chưa có.
- DP-04/DP-05 có nền tảng IndexedDB Shared Cache API và event hiện hữu, nhưng dataset/header contract còn hard-coded ở client/Worker.
- DP-06 diagnostics DEV hiện hữu ở mức cơ bản; chưa có performance baseline đầy đủ.

## Các giới hạn hiện tại phải giữ rõ

- Publisher/Worker/client đang khóa vào 5 dataset hiện hành và header cụ thể. Đây là legacy operational contract của STEP7, không phải kiến trúc mở rộng cuối cùng.
- IndexedDB: database `retailos-module-data`, store `snapshots`, keyPath `moduleId`; Shared Cache dùng `dataset:<id>`. Journal/staging phải tương thích cấu trúc này.
- Runtime PR #324 tải 5 dataset bằng `Promise.all`, không có durable staging per dataset; đóng app giữa chừng có thể phải tải lại.
- Event hiện tại: `retailos:module-snapshots-updated`. Giữ tương thích khi chuẩn hóa event.
- Legacy Apps Script module sync vẫn tồn tại trong `moduleDataService.ts`; không mặc định coi nó đã được hợp nhất với Snapshot Release Runtime.
- Không có đảm bảo PWA tiếp tục chạy sau khi người dùng force-close. Thiết kế phải phục hồi ở lần mở/foreground kế tiếp.

## Không nằm trong phạm vi

Không xây central Feature scheduler, dependency registry, universal recalculation engine, Feature Cache coordinator, Supabase Realtime cho Snapshot, always-on WebSocket, polling hoặc bắt buộc Web Push. Không triển khai business logic vào Worker/Shared Cache. Feature-specific cache/recompute/integration sẽ làm cùng từng Feature khi có yêu cầu thực tế.

## Quy tắc thay đổi

1. Source/test/runtime evidence ưu tiên hơn tài liệu cũ.
2. Phân biệt code đã có, CI đã pass và runtime đã nghiệm thu.
3. Tái sử dụng database, cache records, Worker và publisher hiện có nếu tương thích.
4. Không xóa hoặc thay thế hành vi legacy khi chưa trace caller và migration.
5. Không đưa trạng thái kỹ thuật pipeline lên UI nhân viên.
6. DEV verification, merge, deploy và Production promotion là các gate riêng.
