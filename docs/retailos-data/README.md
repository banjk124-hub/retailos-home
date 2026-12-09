# RetailOS Data

> Bản đồ hệ thống dữ liệu đang vận hành. Tài liệu giúp chủ dự án và AI hiểu cùng một trạng thái; không phải bộ luật đóng để ngăn đề xuất hoặc cải tiến.

## Cây tài liệu và quyền sở hữu

```text
docs/retailos-data/
├── README.md       Entry point: bản đồ, thứ tự đọc và trạng thái
├── SYSTEM.md       Kiến trúc tổng thể, lifecycle boundary, data flow
├── LIFECYCLE.md    SL-01..SL-07: phase, acceptance, verified gaps
├── DATA_MAP.md     Dataset inventory, schema, policy, consumer/dependency
└── OPERATIONS.md   Cloud/ETL/Worker/R2/IndexedDB config, runbook, evidence
```

| Tài liệu | Câu hỏi phải trả lời | Không sở hữu |
|---|---|---|
| SYSTEM | Hệ thống gồm những lớp nào, dữ liệu đi qua đâu, ai sở hữu lifecycle nào? | Danh sách field/schema chi tiết, thao tác vận hành từng bước |
| LIFECYCLE | SL-01..SL-07 cần đạt gì, hiện có gì, thiếu gì, tiêu chí nghiệm thu? | Thay thế source code hoặc khẳng định phase đã triển khai |
| DATA_MAP | Dataset nào tồn tại, schema gì, ai dùng, policy/version/dependency ra sao? | Hạ tầng deploy hoặc workflow feature UI |
| OPERATIONS | Cấu hình ở đâu, publish/diagnose/recover thế nào, bằng chứng runtime nào đã có? | Định nghĩa business meaning của dataset |
| README | Điều hướng, source-of-truth và trạng thái tổng quan | Không tạo thêm một bản kiến trúc song song |

**Thứ tự đọc:** README → SYSTEM → LIFECYCLE → DATA_MAP → OPERATIONS.  
Khi sửa hệ thống, cập nhật đúng tài liệu sở hữu nội dung; chỉ cập nhật README nếu thay đổi cấu trúc hoặc trạng thái tổng quan.

## Trạng thái dữ liệu — cập nhật 2026-12-09

- [x] Worker `retailos-data-dev` đã deploy.
- [x] R2 bucket `retailos-home` đã tạo và để private.
- [x] Durable Object WebSocket hub đã binding/deploy.
- [x] STEP7 publisher tồn tại trong repo, chạy độc lập và đọc workbook bằng spreadsheet ID riêng.
- [x] Main trước PR #324: app-level WebSocket/reconnect; đây là baseline cũ, không phải chính sách mục tiêu.
- [ ] PR #324: chuyển sang HTTP latest-release discovery ngắn hạn ở startup, online và foreground; không WebSocket thường trực, không polling. Exact-head CI và DEV runtime verification chưa được xác nhận hoàn tất.
- [x] Shared Local Cache dùng IndexedDB hiện hữu; cache API đã được mở theo dataset ID mở.
- [x] Seasonal không còn hiển thị trạng thái kỹ thuật/danh sách dataset.
- [x] Ảnh diagnostics DEV do chủ dự án cung cấp ngày 2026-12-09 cho thấy IndexedDB đọc được 5/5 datasets cùng release `20261208-c32a707456cdf2a9`; đây là bằng chứng cache local đã được nạp và read-back ở thời điểm ảnh chụp.
- [ ] Chưa có bằng chứng độc lập về per-device acknowledgement hoặc durable resume sau force-close.
- [ ] Không có yêu cầu phải phát hiện release tức thời khi app đóng; Web Push không nằm trong SL-01 prerequisite.

**Lưu ý:** các dòng trạng thái hạ tầng ở trên là mốc kiểm tra ngày 2026-12-08; không dùng chúng thay cho kiểm tra dashboard/runtime hiện tại. Bằng chứng 5/5 từ diagnostics không tự chứng minh toàn bộ lifecycle end-to-end.

## Kiến trúc đã chốt

- Snapshot discovery là HTTP request ngắn hạn theo lifecycle trigger (app startup, online recovery, foreground); không duy trì WebSocket, không polling định kỳ và không cần Supabase Realtime cho Snapshot.
- App đóng không thể tự biết release mới nếu không có push/connection nền. Khi mở lại, thiết bị truy vấn latest manifest và hội tụ về release mới nhất; Web Push chỉ là lựa chọn tương lai nếu có nhu cầu thực tế, không phải điều kiện vận hành.
- Transfer phải có journal bền vững theo release/dataset để lần mở sau tái sử dụng dataset đã tải và xác minh; giữ last-known-good cache trong lúc staging.
- Shared Cache chỉ lưu source datasets và phát event sau commit. Mỗi Feature tự xác định dataset/field cần dùng, tự tính toán, tự quản lý Feature Cache và Working State. Không xây central business scheduler/recalculation engine.
- Release Shared Cache hiện tại vẫn cần commit nhất quán theo release; Feature outputs được commit độc lập khi từng output hoàn tất.

## Architecture review

- SL-01 đến SL-07 đã được review và phân ranh trong [LIFECYCLE.md](./LIFECYCLE.md). Đây là target contract và gap assessment, không phải trạng thái implementation hoàn thành.
- [SYSTEM.md](./SYSTEM.md) đã phân biệt ba lifecycle: Cloud Snapshot, Device Shared Cache và Feature Processing/Working State.
- [DATA_MAP.md](./DATA_MAP.md) hiện phân biệt source dataset với derived/working cache; consumer chưa xác minh phải ghi rõ chưa xác định, không suy đoán.
- [OPERATIONS.md](./OPERATIONS.md) tách current WebSocket/reconnect implementation khỏi target short-lived notification/discovery.
- Toàn bộ sync, validate, cache commit và feature computation là xử lý nền im lặng; không có update/loading/progress UI cho nhân viên. Presentation contract nằm tại [PCR-01 v1.1](../ai-context/PCR_01_PROGRESSIVE_CONTENT_REVEAL.md).
- Application Release Lifecycle là hệ thống riêng tại [PWA_RUNTIME_RELEASE.md](../ai-context/PWA_RUNTIME_RELEASE.md); không thuộc SL-01..SL-07.

## Quy tắc cập nhật

1. Phân biệt rõ **đã triển khai**, **đã kiểm chứng**, **đang dự kiến**. Không ghi kế hoạch như thể đã chạy.
2. Khi đổi code hoặc hạ tầng, cập nhật tài liệu liên quan trong cùng workstream/PR.
3. Không commit secret, token, credential hoặc dữ liệu nhạy cảm.
4. Tài liệu mô tả hiện trạng; không ép mọi đề xuất phải tuân theo kiến trúc cũ.
5. AI được quyền đề xuất/phản biện. Với thay đổi có ảnh hưởng tới workflow, dữ liệu, chi phí hoặc ranh giới hệ thống, cần nêu lý do, trade-off, tác động tương thích và hỏi ý kiến trước khi thực hiện.

## Phân loại thay đổi

- **Giữ nguyên:** không đổi hành vi/dữ liệu.
- **Mở rộng tương thích:** thêm khả năng/schema mà vẫn đọc được dữ liệu cũ.
- **Thay đổi có điều kiện:** cần migration, dual-read/write, backfill hoặc rollback.
- **Phá vỡ tương thích:** không tự triển khai; phải trình bày tác động và được xác nhận.

Nếu tài liệu khác trạng thái thực tế, bằng chứng runtime/code/config được ưu tiên và tài liệu phải được cập nhật.
