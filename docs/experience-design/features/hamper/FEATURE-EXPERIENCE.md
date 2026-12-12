# Hamper tự chọn — Feature Experience Record

**Trạng thái:** Đã triển khai cấu trúc trải nghiệm và kiến trúc local-first trên branch; chưa nghiệm thu runtime.  
**Định hướng đã chốt:** Tách thư viện bộ quà khỏi builder; Supabase chỉ lưu/phát danh sách đã chốt; bản nháp và giỏ hàng thuộc thiết bị; thiết kế mobile theo tác vụ và sheet ngữ cảnh.  
**Branch:** fix/ham-01-feature-cache-ham-02-working-state  
**PR:** #339 — Draft; chưa merge.  
**Production:** chưa thay đổi.

## 1. Business frame

- **Nhu cầu:** Nhân viên cần ghép, kiểm tra, lưu và chia sẻ bộ quà từ dữ liệu sản phẩm, tồn kho và giá bán hiện tại của RetailOS.
- **Công việc chính:** Tìm theo camera barcode, nhập barcode, tên sản phẩm hoặc GOLDCODE; xem nhận diện, hình ảnh, giá và tồn; chọn số lượng; đặt tên; lưu và mở lại bộ quà đã chốt.
- **Kết quả mong muốn:** Quy trình tạo bộ quà nhanh, ổn định, đúng ngôn ngữ bán lẻ; hoạt động với dữ liệu snapshot local; bảo vệ bản nháp; chỉ chia sẻ khi nhân viên chủ động lưu.
- **Người dùng:** Nhân viên đã đăng nhập. Phạm vi người được xem/chỉnh sửa danh sách đã lưu chưa được chốt.
- **Không thuộc phạm vi:** Giữ chỗ/trừ tồn, tạo đơn, lưu giỏ hàng trên cloud, đồng bộ từng lần gõ hoặc thay đổi số lượng, hiển thị tiến trình tải snapshot cho nhân viên.

## 2. Ngữ cảnh vận hành

- Mobile thường xuyên dùng thao tác chạm và camera; desktop dùng bàn phím/chuột và có thể hiển thị nhiều thông tin song song.
- Nhân viên có thể bị gián đoạn, chuyển màn hình, reload, mất mạng hoặc tiếp tục trên thiết bị khác.
- Danh mục sản phẩm lấy từ dataset ton-gia đã commit trong Data Platform Shared Local Cache.
- Feature Cache giữ danh mục đã parse; Working State giữ bản nháp của nhân viên trên thiết bị.
- Hamper đã lưu là dữ liệu dùng chung; không phải giao dịch kho và không thay đổi tồn.

## 3. Baseline đã rà soát

Tại commit 8331a58f26f539bcd7652d21ba4fa491df0d3bb9:
- HamperBuilder.tsx là component đơn lớn, đồng thời sở hữu catalog, draft, Supabase reads, Realtime, scanner, pricing, save/conflict và UI.
- Thư viện, tìm kiếm và giỏ hàng cùng nằm trên một màn hình; mobile chỉ thêm basket sheet nhưng không giải quyết việc dồn workspace.
- Shared list chưa có cache bền vững; nhiều sự kiện có thể kích hoạt đọc lại danh sách/chi tiết.
- Product presentation là stack metadata phẳng, nhiều English kicker và thuật ngữ kỹ thuật.
- Item mới trong bản nháp chưa có price baseline tại thời điểm thêm.

Đây là baseline lịch sử, không phải mô tả cấu trúc hiện tại của branch sau rebuild.

## 4. Cấu trúc đã triển khai

### Thành phần và trách nhiệm

| Thành phần | Trách nhiệm |
|---|---|
| HamperBuilder.tsx | Composition layer của các vùng trải nghiệm |
| useHamperWorkspace.ts | Workspace state, catalog, local draft, save/conflict và Realtime lifecycle |
| hamperLocalStore.ts | IndexedDB catalog, Working State và shared cache |
| hamperPricing.ts | Parse giá/tồn, tìm kiếm, baseline, kiểm tra thay đổi giá, format VND |
| hamperRepository.ts | Supabase RPC boundary cho list, detail và explicit save |
| hamperSync.ts | Một private Broadcast channel với Replay |
| HamperLibraryView.tsx | Thư viện bộ quà đã lưu và bản nháp trên thiết bị |
| HamperProductResults.tsx | Kết quả tìm kiếm sản phẩm |
| HamperProductDetailSheet.tsx | Chi tiết sản phẩm theo ngữ cảnh |
| HamperSelectedProductsPanel.tsx | Danh sách đã chọn, số lượng, tổng tiền, cảnh báo và lưu |
| useModalFocus.ts | Focus trap, Escape và khôi phục focus cho modal sheet |

### Thư viện bộ quà

- Là màn hình riêng, không nằm cạnh tìm kiếm sản phẩm.
- Hiển thị bộ quà đã lưu, lần cập nhật gần nhất và số sản phẩm.
- Nếu có bản nháp chưa hoàn tất trên thiết bị, hiển thị thẻ để tiếp tục.
- Chuyển từ builder về library không xóa bản nháp.
- Chỉ khi chủ động bỏ bản nháp để chuyển sang bộ quà khác mới xóa Working State.

### Builder

- Một mục tiêu chính: tìm và ghép sản phẩm.
- Search theo tên, mã hàng hoặc barcode; scanner dùng runtime RetailOS hiện có.
- Mỗi kết quả sản phẩm ưu tiên hình ảnh, tên, giá hiện tại và trạng thái tồn.
- Mở product detail để xem thêm hình ảnh, giá khuyến mãi, giá thường nếu có, tồn, mã hàng và barcode.
- Danh sách đã chọn là một vùng review riêng, không cạnh tranh với tìm kiếm trên mobile.

### Platform composition

- **Mobile:** Search/product discovery là vùng chính. Tổng tiền và lối vào danh sách đã chọn nằm trên bottom bar. Product detail và selected products mở bằng bottom sheet. Scanner mở bằng runtime hiện có.
- **Desktop:** Product discovery là vùng chính; selected products nằm trong side panel; product detail mở thành side panel. Library vẫn là màn hình riêng.
- **Tablet:** Phải nghiệm thu độc lập; không coi là desktop bị thu nhỏ hoặc mobile phóng lớn.
- Modal sheet giữ focus trong vùng đang mở, hỗ trợ Escape để đóng và trả focus về nút đã mở sheet.

## 5. Ngôn ngữ thiết kế và nội dung

- Dùng Be Vietnam Pro và RetailOS semantic tokens cho typography, màu, trạng thái và spacing.
- Không tạo bảng token riêng cho Hamper và không dùng hardcoded palette.
- Product card không trình bày barcode/GOLDCODE như headline. Tên sản phẩm và giá bán hiện tại phải nổi bật; hình ảnh hỗ trợ nhận diện; tồn là trạng thái vận hành rõ ràng.
- Kicker và microcopy dùng tiếng Việt bán lẻ, ví dụ “Bộ quà đang tạo”, “Sản phẩm đã chọn”, “Tổng tạm tính”, “Bộ quà đã được thay đổi”.
- Không hiển thị “cache”, “revision”, “Replay”, “snapshot updated”, “Working State” hoặc thông báo tải dữ liệu kỹ thuật cho nhân viên.
- Background refresh phải im lặng. Chỉ hiển thị ảnh hưởng thực tế đến sản phẩm đang chọn.
- Nếu thiết bị chưa có danh mục sản phẩm, khóa thao tác tìm/chọn và hiển thị hướng dẫn có thể hành động. Nếu đã có last-known-good catalog, lỗi refresh nền không được hiển thị cho nhân viên.
- Motion chỉ tác động vùng liên quan, không reset toàn workspace hoặc làm mất trạng thái đang thao tác.

## 6. Data ownership và PCR-01

### Ownership

- **Data Platform:** Phát hành và commit snapshot đã xác minh; cung cấp Shared Local Cache.
- **Hamper feature:** Đọc ton-gia, parse giá/tồn, giữ Feature Cache, Working State, tính tổng và cảnh báo nghiệp vụ.
- **Supabase:** Lưu danh sách Hamper đã chốt; cung cấp list/detail read API; phát tín hiệu thay đổi sau commit.
- **Device:** Cache danh sách/chi tiết đã chốt và bản nháp cục bộ. Cache hit là đường đọc mặc định.
- **Cloudflare:** Tiếp tục phân phối snapshot. Không lưu Hamper và không vận chuyển giỏ hàng.

### Local persistence

IndexedDB riêng của Hamper, database version 2:
- catalog: danh mục ton-gia đã parse và release metadata.
- working-state: bản nháp theo authenticated user.
- shared-cache: summary, detail và Replay cursor.

Shared cache hiện dùng một object store shared-cache với nhiều record type; không phải ba object store riêng. Cache đang phân vùng theo user ID để cô lập người dùng trên thiết bị. Scope cuối cùng chưa chốt; nếu chia sẻ theo cửa hàng/chi nhánh hoặc tổ chức thì phải bổ sung scope ID có thẩm quyền từ server vào RLS và cache namespace.

### Supabase read/write

- list_tet_hampers(): summary và item_count.
- get_tet_hamper_detail(p_hamper_id): parent và items trong một lần đọc.
- save_tet_hamper(...): explicit save với expected revision và idempotency request ID.
- Hai read RPC dùng SECURITY INVOKER, chỉ cấp EXECUTE cho authenticated.
- Không có Supabase write khi gõ, tìm kiếm, thêm hoặc thay đổi số lượng.
- Save thành công cập nhật local cache từ kết quả RPC và payload đã gửi; không read-after-write.
- Các migration read API, deferred Broadcast summary và private-ledger RLS đã áp dụng trên Supabase DEV; Production chưa thay đổi.

### Broadcast Replay

- Một private channel cho danh sách đã chốt; không tạo subscription theo từng Hamper.
- Payload gồm hamperId, revision, action, name, status, itemCount, createdAt và updatedAt; không mang product catalog, hình ảnh hay draft.
- Trigger là DEFERRABLE INITIALLY DEFERRED để itemCount phản ánh parent + items sau commit.
- Project dùng @supabase/supabase-js 2.120.0. Replay hỗ trợ tối đa 100 message mỗi lần, mặc định 25 và retention 72 giờ.
- Cursor epoch-millisecond lưu local.
- Event revision cũ/equal bị bỏ qua. Replay event cập nhật summary nhưng không tiến cursor; cursor chỉ tiến khi nhận live event mới hoặc full-list reconciliation hoàn tất. Nếu reconnect trước đó, Replay có thể gửi lại event; revision guard khiến xử lý lặp an toàn.
- Live event cập nhật cursor với overlap 3 giây; detail chỉ tải khi cần.
- Nếu detail đang mở và bản nháp chưa dirty, cập nhật detail. Nếu dirty, giữ nguyên bản nháp và yêu cầu giải quyết xung đột.
- Full-list reconciliation chỉ khi cache chưa có, cursor quá retention, Replay đạt 100 message hoặc payload không đúng hợp đồng.
- Không polling và không tải lại danh sách chỉ vì SUBSCRIBED.

### PCR-01

- Snapshot discovery/transfer/verification, Feature Cache refresh và Replay là background work im lặng.
- Last-known-good catalog, shared cache và draft vẫn sử dụng được khi refresh lỗi.
- Snapshot mới không ghi đè Working State.
- Giá/tồn được tính lại từ ton-gia mới nhất; chỉ cảnh báo dòng sản phẩm thực sự bị ảnh hưởng.
- Baseline giá được ghi ngay khi thêm sản phẩm mới, nên có thể phát hiện giá đổi trước lần save đầu tiên.
- Không hiển thị toast chung “dữ liệu đã cập nhật” nếu không có hậu quả nghiệp vụ.

## 7. Business correctness

- Giá bán hiện tại lấy từ TỒN GIÁ cột 11; không fallback sang cột 6.
- Tiền lưu bằng integer VND.
- Giữ nguyên nhãn khuyến mãi; format không xác định phải báo kiểm tra, không tự suy đoán.
- Tồn 0 vẫn được xem nhưng không được thêm với số lượng dương.
- Số lượng vượt tồn hoặc tồn không xác định phải được xử lý trước khi lưu.
- Hamper không giữ chỗ và không trừ tồn.

## 8. Bảo mật và quyết định chưa chốt

- Supabase DEV project: vaqljqzriyhcdudpfupk.
- Public tables có RLS; policy hiện tại cho phép active operational employees trong cùng Supabase project. Chưa giới hạn theo site/store.
- employee_accounts hiện không có site_id/store_id. Không suy ra SITE=1508 từ ETL.
- private.tet_hamper_mutations đã bật RLS và thu hồi quyền trực tiếp của PUBLIC/anon/authenticated. Không tạo policy cố ý để giữ deny-by-default; chỉ private SECURITY DEFINER implementation do postgres sở hữu được dùng trong luồng lưu.
- **Blocker:** chưa chốt danh sách đã chốt chia sẻ toàn tổ chức, theo cửa hàng/chi nhánh hay nhiều cửa hàng. Không merge/deploy trước khi chốt scope và nguồn định danh.

## 9. Acceptance còn thiếu

- [ ] Exact-head CI chạy xanh sau toàn bộ thay đổi hiện tại.
- [ ] Browser acceptance bằng authenticated employee trên hai thiết bị.
- [ ] Cache-first reload: cache hit không đọc full list lại.
- [ ] Replay miss/reconnect/offline và reconciliation khi cursor quá 72 giờ hoặc đạt 100 message.
- [ ] Save atomic, idempotency, revision conflict và local cache update không read-after-write.
- [ ] Giá/khuyến mãi/tồn thay đổi giữa lúc thêm sản phẩm và lưu.
- [ ] Draft không mất khi quay lại library, reload, đổi tài khoản hoặc snapshot refresh.
- [ ] UI runtime trên mobile, tablet và desktop; kiểm tra focus, keyboard, sheet, scroll và reduced motion.
- [ ] RLS/function grants/cache namespace được nghiệm thu theo scope cuối cùng.
- [ ] Route parity, CSS/import inventory và loại bỏ selector/component cũ không dùng.

**Chưa được coi là hoàn thiện:** CI của commit cũ không thay thế exact-head CI; UI code đã được triển khai nhưng chưa có bằng chứng runtime; scope và hai thiết bị chưa được nghiệm thu.
