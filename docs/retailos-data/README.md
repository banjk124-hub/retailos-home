# RetailOS Data Platform

Tài liệu chuẩn để hiểu, triển khai và kiểm chứng tầng cung cấp dữ liệu của RetailOS. Source code và runtime evidence quyết định trạng thái thực tế; tài liệu mô tả contract và kế hoạch triển khai.

## Tài liệu chuẩn

| File | Phạm vi |
|---|---|
| [SYSTEM.md](./SYSTEM.md) | Kiến trúc, ranh giới trách nhiệm và data flow |
| [LIFECYCLE.md](./LIFECYCLE.md) | DP-01..DP-06: yêu cầu, trạng thái source, acceptance và thứ tự triển khai |
| [DATA_MAP.md](./DATA_MAP.md) | Inventory/schema của publisher hiện tại; không phải giới hạn dataset của platform |
| [OPERATIONS.md](./OPERATIONS.md) | Cloud/ETL/Worker/R2/IndexedDB, API, runbook và trạng thái kiểm chứng |
| [INPUT_VALIDATION.md](./INPUT_VALIDATION.md) | App-side dataset/row/field validation, quarantine and safe partial processing |
| [PROCESSING_ORCHESTRATION.md](./PROCESSING_ORCHESTRATION.md) | App-wide task scheduling, Main Thread/Worker execution and resource governance |
| [READINESS.md](./READINESS.md) | Action-scoped readiness across source, freshness, validation and output validity |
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

- **DEV MAIN baseline:** `42984ecd268b85f6bbf2142300378cdebb4ea244` (PR #336, 2026-12-10). DP-02..DP-05 hardening đã được merge; authenticated WebSocket, latest-on-connect, broadcast và reconnect được giữ nguyên.
- **Active work:** DP-06 Snapshot Retention, PR #337, branch `feat/dp-06-snapshot-retention`, based on the verified DEV MAIN baseline above.
- **DP-02:** durable per-dataset checkpoints, compressed staging, 45-second request/body timeout, capped exponential retry without a fixed retry ceiling, online wake-up and verified sibling reuse.
- **DP-03:** candidate freshness check and read-back verification execute inside the same IndexedDB read-write transaction as active writes. Failed verification aborts and preserves last-known-good data.
- **DP-04:** Shared Cache API remains dataset-ID/payload generic; current publisher/runtime retains the five-dataset operational contract.
- **DP-05:** Shared Cache uses `retailos:shared-datasets-updated`; legacy module sync retains `retailos:module-snapshots-updated`.
- **DP-02..DP-05 CI:** PR #336 exact-head CI passed, including Auth Worker security, Data Worker contract, Playwright runtime and IndexedDB/recovery coverage. DEV runtime has separately confirmed newly published data reaches Shared Cache; this does not replace DP-06 acceptance.
- **DP-06 CI/runtime:** implementation and targeted tests are in PR #337. Exact-head CI and post-merge DEV runtime acceptance are pending. No Production deployment or R2 deletion is authorized by this branch.


## Các giới hạn hiện tại phải giữ rõ

- Publisher/Worker/client đang khóa vào 5 dataset hiện hành và header cụ thể. Đây là legacy operational contract của STEP7, không phải kiến trúc mở rộng cuối cùng.
- IndexedDB: database `retailos-module-data`, store `snapshots`, keyPath `moduleId`; Shared Cache dùng `dataset:<id>`, DP-02 dùng `transfer:<releaseId>:<datasetId>`. Không tăng DB version hoặc tạo store/database mới.
- MAIN runtime giữ tải song song 5 dataset; DP-02 bổ sung durable staging theo từng dataset để lần mở sau tái sử dụng bytes đã tải và xác minh.
- Event legacy module sync: `retailos:module-snapshots-updated`; Shared Cache release event: `retailos:shared-datasets-updated`. Không gộp hai contract.
- Legacy Apps Script module sync vẫn tồn tại trong `moduleDataService.ts`; không mặc định coi nó đã được hợp nhất với Snapshot Release Runtime.
- Không có đảm bảo PWA tiếp tục chạy sau khi người dùng force-close. Thiết kế phải phục hồi ở lần mở/foreground kế tiếp.

## Ranh giới ngoài phạm vi và phần được bổ sung

Không xây central business dependency registry, universal recalculation engine hay Feature Cache coordinator. Theo owner direction ngày 2026-12-14, app-wide **Processing Orchestration** thuộc phạm vi nền tảng và cần được thiết kế riêng để điều phối tài nguyên thực thi giữa các Feature (priority, bounded concurrency, load-aware scheduling, Main Thread budget, Worker dispatch, cancellation/backpressure/recovery). Tầng này không sở hữu business logic hoặc Feature Cache. Shared Cache consumer vẫn là lifecycle/invalidation primitive; không đồng nhất nó với execution scheduler. Các quyết định riêng về Supabase Realtime cho Snapshot, network polling hoặc Web Push không thay đổi.

**Lưu ý về Feature processing:** Mọi Feature có derived Feature Cache phải tuân thủ lifecycle app/session-scoped độc lập route, processed-input identity, idempotent reconciliation và last-known-good tại [PCR-01](../ai-context/PCR_01_PROGRESSIVE_CONTENT_REVEAL.md#feature-data-continuity-contract) và [SYSTEM §8](./SYSTEM.md#8-feature-and-presentation-boundary). Dùng `startSharedDatasetConsumer` làm mặc định cho invalidation/reconciliation lifecycle; mỗi Feature vẫn tự khai báo input, source identity, processor, business calculation, Feature Cache và Working State. Tầng này tách biệt với Processing Orchestration, nơi điều phối tài nguyên thực thi dùng chung.

## Quy tắc thay đổi

1. Source/test/runtime evidence ưu tiên hơn tài liệu cũ.
2. Phân biệt code đã có, CI đã pass và runtime đã nghiệm thu.
3. Tái sử dụng database, cache records, Worker và publisher hiện có nếu tương thích.
4. Không xóa hoặc thay thế hành vi legacy khi chưa trace caller và migration.
5. Không đưa trạng thái kỹ thuật pipeline lên UI nhân viên.
6. DEV verification, merge, deploy và Production promotion là các gate riêng.


## Processing Orchestration — owner-directed design work (2026-12-14)

The next cross-feature data/runtime foundation is a shared execution-mechanics layer. It must coordinate work, not centralize feature processing. Each Feature continues to own its inputs, processor, business rules, output persistence, cache identity and readiness. The detailed boundary and candidate responsibilities are in [SYSTEM.md §12](./SYSTEM.md#12-processing-orchestration-boundary-owner-direction-2026-12-14). Implementation is not yet present or approved by this documentation update; source audit, workload evidence and API design are the next steps.


## App-wide foundation work

- [INPUT_VALIDATION.md](./INPUT_VALIDATION.md) defines resilient app-side validation and quarantine without centralizing business schemas.
- [PROCESSING_ORCHESTRATION.md](./PROCESSING_ORCHESTRATION.md) defines shared execution scheduling while preserving Feature-owned processors.
- [READINESS.md](./READINESS.md) defines action-scoped data readiness and its ED/PCR-01 boundary.
- [SYSTEM.md §12](./SYSTEM.md#12-processing-orchestration-boundary-owner-direction-2026-12-14) owns the orchestration boundary. These are design/audit contracts; no runtime implementation is claimed.
