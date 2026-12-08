# RetailOS Data

> Bản đồ hệ thống dữ liệu đang vận hành. Tài liệu giúp chủ dự án và AI hiểu cùng một trạng thái; không phải bộ luật đóng để ngăn đề xuất hoặc cải tiến.

## Cây tài liệu

- [SYSTEM.md](./SYSTEM.md) — kiến trúc, data flow, ranh giới trách nhiệm, Shared Local Cache và nguyên tắc thay đổi.
- [DATA_MAP.md](./DATA_MAP.md) — dataset, nguồn, schema, định dạng và consumer.
- [OPERATIONS.md](./OPERATIONS.md) — hạ tầng, workflow publish, cấu hình, bảo mật, chi phí và cảnh báo.

## Trạng thái DEV tại 2026-12-08

- [x] Worker `retailos-data-dev` đã deploy.
- [x] R2 bucket `retailos-home` đã tạo và để private.
- [x] Durable Object WebSocket hub đã binding/deploy.
- [x] STEP7 publisher tồn tại trong repo, chạy độc lập và đọc workbook bằng spreadsheet ID riêng.
- [x] App có app-level WebSocket runtime, không polling R2.
- [x] Shared Local Cache dùng IndexedDB hiện hữu; cache API đã được mở theo dataset ID mở.
- [x] Seasonal không còn hiển thị trạng thái kỹ thuật/danh sách dataset.
- [ ] Chưa có release snapshot đầu tiên trong R2 tại lần kiểm tra gần nhất.
- [ ] Chưa xác minh end-to-end bằng dữ liệu thật.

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
