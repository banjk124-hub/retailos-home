# Hamper tự chọn — Feature Experience Record

**Status:** Historical PR #339 baseline plus current HMP-RD-05 VS-01/VS-02 implementation and ED remediation record. VS-01/02 are implemented and merged, but ED realization is Partial / remediation required (ED-AUDIT-01). The current experience authority is [ED_EXPERIENCE_ARCHITECTURE.md](../../../seasonal/hamper/ED_EXPERIENCE_ARCHITECTURE.md), including §13 scope lock for the current VS-01/02-only remediation; implementation status is [RD05_FEATURE_IMPLEMENTATION.md](../../../seasonal/hamper/RD05_FEATURE_IMPLEMENTATION.md). Runtime/device acceptance remains separate.  
**Current source:** PR #339 merged at `3344769dea96267d861717e833581e17b1d0e01f`.  
**Owner direction:** One App = one store; saved-Hamper cache is App-scoped; Working State is employee-local; Temporary Working Basket is device-local only. Supabase is for explicitly committed shared Hamper mutations, not draft/search/catalog reads.  
**Production:** unchanged.

## 1. Business frame

- **Nhu cầu:** Nhân viên cần ghép, kiểm tra, lưu và chia sẻ bộ quà từ dữ liệu sản phẩm, tồn kho và giá bán hiện tại của RetailOS.
- **Công việc chính:** Tìm theo camera barcode, nhập barcode, tên sản phẩm hoặc GOLDCODE; mỗi dòng Tồn Giá được xem là một mục riêng; chọn số lượng; đặt tên; lưu và mở lại bộ quà đã chốt.
- **Kết quả mong muốn:** Quy trình tạo bộ quà nhanh, ổn định, đúng ngôn ngữ bán lẻ; hoạt động với dữ liệu snapshot local; bảo vệ bản nháp; chỉ chia sẻ khi nhân viên chủ động lưu.
- **Người dùng:** Nhân viên được định danh bởi Authentication. Trong cùng một App, thư viện Hamper đã chốt là dữ liệu chung của cửa hàng; không phân vùng theo nhân viên hoặc SITE. Quyền thao tác nghiệp vụ do Frontend điều khiển; backend vẫn giữ ranh giới bảo vệ dữ liệu và xác thực người gửi.
- **Không thuộc phạm vi:** Giữ chỗ/trừ tồn, tạo đơn, lưu giỏ hàng trên cloud, đồng bộ từng lần gõ hoặc thay đổi số lượng, hiển thị tiến trình tải snapshot cho nhân viên.

## 2. Ngữ cảnh vận hành

- Mobile thường xuyên dùng thao tác chạm và camera; desktop dùng bàn phím/chuột và có thể hiển thị nhiều thông tin song song.
- Nhân viên có thể bị gián đoạn, chuyển màn hình, reload, mất mạng hoặc tiếp tục trên thiết bị khác.
- Danh mục sản phẩm lấy từ dataset ton-gia đã commit trong Data Platform Shared Local Cache.
- Feature Cache giữ danh mục đã parse; Working State giữ bản nháp của nhân viên trên thiết bị.
- App/session-scoped Seasonal processor dùng `startSharedDatasetConsumer` để chuẩn hóa `ton-gia` vào Seasonal Shared Derived Cache; Hamper project các row này vào Feature Cache riêng. Active workspace reread cache mới mà không reset Working State. **Superseded owner decision (2026-12-14):** Temporary Working Basket is local-only, is not persisted to Cloud and is not synchronized across devices. The older proposal to sync a temporary basket between devices of the same employee is no longer current. Existing employee-scoped Working State is separate.
- Hamper đã lưu là dữ liệu dùng chung; không phải giao dịch kho và không thay đổi tồn.

## 3. Baseline đã rà soát

Tại commit 8331a58f26f539bcd7652d21ba4fa491df0d3bb9:
- HamperBuilder.tsx là component đơn lớn, đồng thời sở hữu catalog, draft, Supabase reads, Realtime, scanner, pricing, save/conflict và UI.
- Thư viện, tìm kiếm và giỏ hàng cùng nằm trên một màn hình; mobile chỉ thêm basket sheet nhưng không giải quyết việc dồn workspace.
- Shared list chưa có cache bền vững; nhiều sự kiện có thể kích hoạt đọc lại danh sách/chi tiết.
- Product presentation là stack metadata phẳng, nhiều English kicker và thuật ngữ kỹ thuật.
- Item mới trong bản nháp chưa có price baseline tại thời điểm thêm.

Đây là baseline lịch sử, không phải mô tả cấu trúc hiện tại của branch sau rebuild.

## 4. Cấu trúc triển khai tại baseline PR #339 — lịch sử

Phần này ghi lại implementation cũ để bảo toàn lineage và quyết định migration; **không mô tả source hiện tại sau HMP-RD-05**. Kiến trúc trải nghiệm hiện tại thuộc ED_EXPERIENCE_ARCHITECTURE.md; source và acceptance theo từng VS thuộc RD05_FEATURE_IMPLEMENTATION.md.

### Thành phần và trách nhiệm tại baseline cũ

| Thành phần | Trách nhiệm |
|---|---|
| HamperBuilder.tsx | Composition layer của các vùng trải nghiệm |
| useHamperWorkspace.ts | Workspace state, catalog, local draft, save/conflict và Realtime lifecycle |
| hamperLocalStore.ts | IndexedDB catalog, Working State và shared cache |
| hamperPricing.ts | Parse giá/tồn, tìm kiếm, baseline, kiểm tra thay đổi giá, format VND |
| hamperRepository.ts | Full snapshot bootstrap và explicit save/archive mutation boundary |
| hamperSync.ts | Một private Broadcast channel với Replay và full committed-state payload |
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
- Bộ quà đã lưu có hành động “Xóa khỏi thư viện”; đây là soft archive, có xác nhận, expected-revision guard và đồng bộ trạng thái archived sang các thiết bị.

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
- Product card không trình bày barcode/GOLDCODE như headline. Tên sản phẩm và giá bán hiện tại phải nổi bật; hình ảnh hỗ trợ nhận diện; tồn là trạng thái vận hành rõ ràng. GOLDCODE không phải khóa dòng duy nhất: catalog có một dòng thì đối chiếu theo GOLDCODE; catalog có nhiều dòng cùng mã thì đối chiếu theo GOLDCODE + BARCODE.
- Kicker và microcopy dùng tiếng Việt bán lẻ, ví dụ “Bộ quà đang tạo”, “Sản phẩm đã chọn”, “Tổng tạm tính”, “Bộ quà đã được thay đổi”.
- Không hiển thị “cache”, “revision”, “Replay”, “snapshot updated”, “Working State” hoặc thông báo tải dữ liệu kỹ thuật cho nhân viên.
- Background refresh phải im lặng. Chỉ hiển thị ảnh hưởng thực tế đến sản phẩm đang chọn.
- Nếu thiết bị chưa có danh mục sản phẩm, khóa thao tác tìm/chọn và hiển thị hướng dẫn có thể hành động. Nếu đã có last-known-good catalog, lỗi refresh nền không được hiển thị cho nhân viên.
- Motion chỉ tác động vùng liên quan, không reset toàn workspace hoặc làm mất trạng thái đang thao tác.

## 6. Data ownership và PCR-01

### Ownership

- **Data Platform:** Phát hành và commit snapshot đã xác minh; cung cấp Shared Local Cache.
- **Hamper feature:** Đọc ton-gia, parse giá/tồn, giữ Feature Cache, Working State, tính tổng và cảnh báo nghiệp vụ.
- **Supabase:** Nhận thao tác lưu đã chốt, bảo đảm mutation/revision/idempotency và phát trạng thái thay đổi sau commit. Không phải nguồn mà UI truy vấn cho mỗi lần mở, xem hoặc chỉnh sửa.
- **Device:** Cache danh sách/chi tiết đã chốt và bản nháp cục bộ. Cache hit là đường đọc mặc định.
- **Cloudflare:** Tiếp tục phân phối snapshot. Không lưu Hamper và không vận chuyển giỏ hàng.

### Local persistence

IndexedDB riêng của Hamper, current database version 3 (version 2 is historical):
- catalog: danh mục ton-gia đã parse và release metadata.
- working-state: bản nháp theo authenticated user.
- shared-cache: summary, detail và Replay cursor dùng chung trong phạm vi App.

Shared cache hiện dùng một object store shared-cache với nhiều record type. Working State phân vùng theo user ID; shared-cache không phân vùng theo user ID. App là ranh giới cửa hàng; IndexedDB được cô lập theo origin/App. Không tạo site_id/store_id để chia sẻ Hamper bên trong một App. Cần migration cache cũ từ user-key sang app-key để không làm mất last-known-good khi nâng phiên bản.

### Supabase read/write

- save_tet_hamper(...): mutation đầu cuối với expected revision và idempotency request ID.
- get_tet_hamper_sync_snapshot(): full snapshot + server cursor chỉ dùng khi cache chưa có hoặc cần phục hồi.
- list_tet_hampers() và get_tet_hamper_detail(uuid) đã được drop; UI không còn list/detail read RPC.
- archive_tet_hamper(...): public SECURITY INVOKER wrapper gọi private SECURITY DEFINER implementation; soft archive theo expected revision + idempotency request ID; trigger deferred phát trạng thái archived sau commit.
- Không có Supabase write khi gõ, tìm kiếm, thêm sản phẩm, đổi số lượng hoặc lưu nháp.
- Không truy vấn Supabase theo từng lần mở Library, mở chi tiết hoặc mỗi lần render; UI đọc shared-cache local.
- Một lần full snapshot bootstrap khi thiết bị chưa có cache và reconciliation khi phát hiện mất event/quá retention là ngoại lệ phục hồi, không phải read path thường ngày. Không dùng chúng làm polling.
- Save thành công cập nhật local cache từ kết quả mutation và dữ liệu đã gửi; không read-after-write.
- Các migration DEV hiện có còn read RPC; cần đánh giá lại và chỉ giữ nếu cần cho bootstrap/recovery đã được chấp thuận. Production chưa thay đổi.

### Broadcast Replay

- Một private channel cho danh sách đã chốt; không tạo subscription theo từng Hamper.
- Broadcast sau commit chứa metadata và full committed Hamper snapshot để thiết bị nhận ghi thẳng detail vào app-scoped cache. image_url được bỏ khỏi event để giảm payload; thiết bị resolve ảnh từ local catalog. Payload vượt 180 KiB phát requiresSnapshot và chỉ gọi full snapshot recovery một lần.
- Trigger là DEFERRABLE INITIALLY DEFERRED để itemCount phản ánh parent + items sau commit.
- Project dùng @supabase/supabase-js 2.120.0. Replay hỗ trợ tối đa 100 message mỗi lần, mặc định 25 và retention 72 giờ.
- Cursor epoch-millisecond lưu local.
- Event revision cũ/equal bị bỏ qua. Replay event cập nhật summary nhưng không tiến cursor; cursor chỉ tiến khi nhận live event mới hoặc full-list reconciliation hoàn tất. Nếu reconnect trước đó, Replay có thể gửi lại event; revision guard khiến xử lý lặp an toàn.
- Live event cập nhật cursor với overlap 3 giây và ghi full detail vào local cache. Mở chi tiết chỉ đọc cache; không query theo từng Hamper.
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

## 8. Bảo mật và quyết định đã chốt

- Supabase DEV project: vaqljqzriyhcdudpfupk.
- Public tables có RLS; policy cho phép active operational employees trong Supabase project dành riêng cho App/cửa hàng này. Không có phân vùng SITE/store bên trong App.
- Không tạo hoặc suy ra site_id/store_id từ ETL để làm tầng phân quyền Hamper.
- private.tet_hamper_mutations đã bật RLS và thu hồi quyền trực tiếp của PUBLIC/anon/authenticated. Không tạo policy cố ý để giữ deny-by-default; chỉ private SECURITY DEFINER implementation do postgres sở hữu được dùng trong luồng lưu.
- **Đã chốt:** một App = một cửa hàng; Go! Hồng Ngự 1508 là App độc lập. Không phân chia SITE/store bên trong App, không chia sẻ dữ liệu giữa các App cửa hàng. Authentication dùng để định danh; quyền nghiệp vụ chủ yếu do Frontend điều khiển. RLS/function grants vẫn bảo vệ boundary dữ liệu và từ chối truy cập anonymous.

## 9. Acceptance còn thiếu tại baseline PR #339 — lịch sử

Các mục dưới đây ghi nhận gap ở implementation cũ. Không dùng chúng làm trạng thái hiện tại của VS-01; acceptance và bằng chứng theo slice được quản lý trong RD05_FEATURE_IMPLEMENTATION.md.

- [ ] Exact-head CI chạy xanh sau toàn bộ thay đổi hiện tại.
- [ ] Browser acceptance bằng authenticated employee trên hai thiết bị.
- [ ] Cache-first reload: cache hit không đọc full list lại.
- [ ] Replay miss/reconnect/offline và reconciliation khi cursor quá 72 giờ hoặc đạt 100 message.
- [ ] Save atomic, idempotency, revision conflict và local cache update không read-after-write.
- [ ] Giá/khuyến mãi/tồn thay đổi giữa lúc thêm sản phẩm và lưu.
- [ ] Draft không mất khi quay lại library, reload, đổi tài khoản hoặc snapshot refresh.
- [ ] UI runtime trên mobile, tablet và desktop; kiểm tra focus, keyboard, sheet, scroll và reduced motion.
- [x] RLS/function grants và App boundary đã được kiểm tra trên Supabase DEV; shared-cache app-scoped và Working State employee-scoped.
- [x] Soft archive source lifecycle: confirmation UI, offline guard, expected-revision + idempotency RPC, local cache update và deferred Realtime event contract. Live two-device event verification vẫn nằm trong acceptance hai thiết bị.
- [ ] Route parity, CSS/import inventory và loại bỏ selector/component cũ không dùng.

**Chưa được coi là hoàn thiện:** CI của commit cũ không thay thế exact-head CI; UI code đã được triển khai nhưng chưa có bằng chứng runtime; scope và hai thiết bị chưa được nghiệm thu.

## 10. ED acceptance tại baseline PR #339 — lịch sử

Checklist dưới đây là acceptance baseline của UI cũ. Current ED acceptance phải được đọc theo VS trong RD05_FEATURE_IMPLEMENTATION.md; không suy ra pass từ các checkbox lịch sử.

### Shared system integration
- [ ] Typography: role, scale, weight, line-height, truncation và số liệu VND tuân theo DS; không có font/scale riêng của Hamper.
- [ ] Iconography: icon semantic từ registry/approved Lucide contract; icon chức năng có accessible name, kích thước/stroke nhất quán; không animate mặc định mọi icon.
- [ ] Buttons/controls: rest, hover, focus-visible, pressed, disabled, busy, success và error; feedback tức thời, không double-submit.
- [x] Motion: dùng MotionProvider, shared motion tokens/presets, MotionSheet/MotionPresence/MotionButton, MotionCascade và useMotionSheetPresence; page, library, layout và detail content reveal theo nhịp stagger tokens.
- [x] Interaction Feedback: toàn bộ button trong Hamper chuyển qua MotionButton; trạng thái press/disabled/focus do shared primitive quản lý.
- [x] Iconography: glyphs của Hamper chuyển qua shared Icon renderer; không tự đặt stroke/size theo từng SVG.
- [x] Surface/elevation: MotionSheet dùng shared floating Surface; library/product cards dùng shared raised Surface; archive/switch dialogs dùng floating Surface; backdrop dùng shared motion primitive.
- [ ] Visual effects: tiếp tục audit các background, shadow, gradient và overlay CSS còn lại; không blanket migrate khi chưa chứng minh ownership/parity.
- [ ] Accessibility: keyboard, focus trap/restore, Escape, touch target, contrast, screen reader và prefers-reduced-motion.

### Hamper-owned choreography
- [ ] Library → Builder, Builder → Library, Product Detail sheet, Selected Products sheet, modal xác nhận chuyển draft và scanner handoff có entry/exit/interrupt/return contract.
- [ ] Sheet mobile và side panel desktop có cùng semantics nhưng không bắt buộc cùng geometry/choreography. Tablet có breakpoint/workflow riêng được nghiệm thu.
- [ ] Chuyển trạng thái không làm mất query, selected products, draft, scroll hoặc focus context.
- [ ] Animation chỉ tác động vùng đổi; không replay toàn màn hình khi chỉ một dòng giá/tồn đổi.

### Runtime evidence
- [ ] Browser tests trên production build ở mobile/tablet/desktop; kiểm tra animation lifecycle, interruption, reduced motion, focus và scroll.
- [ ] Runtime profiling trên thiết bị tầm trung; đo frame pacing, layout/paint, memory và không ảnh hưởng scanner/camera.
- [ ] Physical device acceptance được ghi riêng; CI không được dùng thay thế.

**Trạng thái:** Các mục trên là acceptance gates, chưa được coi là đã pass chỉ từ source inspection.

## 11. Source integration status (2026-12-12) — lịch sử

Đây là trạng thái trước khi HMP-RD-05 thay route sang Catalog-first. Dùng để truy vết quyết định tích hợp cũ, không dùng để mô tả runtime hiện tại.

- Shared cache namespace đã chuyển sang App scope; Working State vẫn employee-scoped. Legacy shared cache user-key được migrate sang App key, giữ index theo cursor mới nhất và detail theo revision cao nhất.
- Library/bootstrap dùng full snapshot RPC một lần; chi tiết đã cache không gọi per-Hamper read RPC. Realtime Broadcast sau commit mang full snapshot; event vượt budget 180 KiB kích hoạt recovery snapshot.
- Supabase DEV đã áp dụng migration full snapshot, drop list/detail read RPC và archive mutation. DEV grants đã xác nhận: anon không EXECUTE, authenticated có EXECUTE. Production chưa thay đổi. P2 bổ sung migration bỏ unique `(hamper_id, goldcode)`; mỗi item được định danh bằng UUID riêng, không gộp các dòng cùng GOLDCODE.
- Hamper page/library/layout/detail content reveal dùng MotionCascade theo stagger tokens; detail/cart sheet exit dùng MotionSheet + shared presence lifecycle; reduced-motion được tôn trọng.
- Button feedback dùng MotionButton; glyph rendering dùng shared Icon renderer.
- Typography và micro-interaction timing đã chuyển sang DS/motion tokens; custom layout/surface CSS vẫn còn và sẽ chỉ được giữ, sửa hoặc loại bỏ sau import/selector ownership audit.
- Soft archive đã có RPC/UI confirmation; chưa chạy mutation trên dữ liệu nhân viên thật để tránh phát event thử lên thiết bị đang hoạt động.
- Chưa nghiệm thu runtime hai thiết bị, multi-tab, mobile/tablet/desktop thực tế hoặc performance profiling. CI trên exact head vẫn là gate bắt buộc.

- Deployment boundary: mỗi cửa hàng là một App deployment độc lập với cấu hình và data environment riêng (Supabase project/Cloudflare environment riêng khi clone triển khai). Không tạo tenant/SITE dimension dùng chung trong một project.
- Supabase chỉ xác thực identity/session hợp lệ và bảo vệ ranh giới dữ liệu của App; không triển khai role/feature authorization cho Hamper. Quyền thao tác nghiệp vụ do Frontend/Experience layer quyết định.


## P3 — Seasonal Shared Derived Cache

Hamper không còn parse trực tiếp source `ton-gia` từ Shared Local Cache. App runtime khởi chạy Seasonal processor; processor giữ từng source row riêng, phân loại identity theo multiplicity GOLDCODE hiện tại và reconciles row-level changes trong IndexedDB. Hamper chuyển các row đã chuẩn hóa thành projection giá/tìm kiếm do Hamper sở hữu. Cache nguồn, Seasonal cache, Hamper Feature Cache và Working State không ghi đè lẫn nhau.

Tài liệu contract: [Seasonal Shared Derived Cache](../../../seasonal/SEASONAL_SHARED_DERIVED_CACHE.md).

**Superseded proposal:** Temporary Working Basket is device-local only, is not persisted to Cloud and is not synchronized across devices, including devices belonging to the same employee. It is separate from employee-scoped Working State.


## P4 — Local data health visibility

Home's statusline now separates Shared Cache release availability from Seasonal processor health. The first indicator reads committed source datasets; the second reads Seasonal Derived Cache metadata and local processor diagnostics. Neither uses the legacy module snapshot cache as a proxy, and neither requires a cloud request. See [Home Shared Data Status](../../../home/HOME_SHARED_DATA_STATUS.md).


---

## 12. Current ED implementation — HMP-RD-05 VS-01 (PR #365)

**Implementation branch:** `hamper/rd-05-feature-implementation`  
**Current feature entry:** `src/features/seasonal/hamper/HamperBuilder.tsx` → `HamperCatalogExperience.tsx`  
**Status:** VS-01 implementation/browser acceptance completed at CI #3924; VS-02 implementation/browser acceptance completed at exact head `2f812418cc0c8fe6a448360d238654941b4353fb`, CI #3955 / run `49730590617` PASS (6 responsive/runtime + 48 Data Platform tests). Physical iOS Safari/Android and camera hardware acceptance remain RD-06. This section supersedes the historical UI composition above wherever they conflict.

### 12.1 Surface and journey ownership

| Surface | Level / presentation | Job | Mutation boundary |
|---|---|---|---|
| Catalog | Default feature View | Discover, search and inspect source-backed products | Read-only |
| Product Detail | Desktop contextual inspector / mobile bottom sheet | Verify product identity, price, stock and pending quantity per Gift Set | Transient intent only |
| Add Destination | Contextual decision Overlay | Choose an existing local Draft/Gift Set or create Display/Customer Collection | Explicit Add transaction |
| Draft Inspector | Desktop contextual side panel / mobile bottom sheet | Confirm the selected local Draft, Gift Set and Product Lines | Local Working Draft only |

The Draft Inspector remains a bounded active-work surface. VS-02 now provides the separate full Draft Library View, with inspect/resume/rename/delete/recovery lifecycle. Neither surface is the committed Picked library.

### 12.2 Layout and responsive composition

- **Desktop:** Catalog occupies the dominant column. Product Detail or Draft Inspector occupies the contextual secondary column; there is no permanently competing selected-products basket.
- **Mobile:** Catalog is a single-column discovery surface. Product Detail and Draft Inspector are separate bottom-sheet contexts. The catalog remains mounted beneath contextual surfaces so query and scroll continuity are preserved.
- **Tablet:** The 900px Playwright viewport composition passed. Physical tablet geometry and interaction remain RD-06; do not infer physical-device acceptance from browser viewport coverage.
- **No occlusion:** Detail, destination and Draft Inspector keep dismissal and primary actions reachable; keyboard/focus and reduced-motion are Browser-verified. CSS applies safe-area inset padding to mobile sheets, but actual iOS safe-area/keyboard/camera geometry remains RD-06.

### 12.3 Visual language, color, typography and material

- **Visual concept:** Retail atelier / gift workbench. The composition is editorial and operational: calm discovery canvas, deliberate product rows, strong product identity and price hierarchy, and a focused contextual inspector.
- **Product coherence:** Use RetailOS brand red and semantic status colors, neutral surface hierarchy, canonical spacing/radius/elevation tokens and the existing UI font roles. No independent global theme or Hamper-specific typography scale is introduced.
- **Feature expression:** Restrained warm emphasis is expressed through a local semantic color mix and the composition—not a hardcoded parallel palette. The discovery motif is a feature-local graphic element, not a global brand asset.
- **Color semantics:** Price is the primary monetary signal; promotion is secondary; stock, unresolved identity, validation and error use their semantic status roles. Color is not the sole carrier of meaning.
- **Typography:** Be Vietnam Pro / RetailOS UI font inheritance; title, section label, product name, price, stock metadata and identifiers use distinct existing type roles. Numeric prices and quantities use tabular numeric treatment where supported.
- **Spacing and geometry:** Existing `--space-*`, `--radius-*`, `--font-*`, `--line-height-*`, `--letter-spacing-*` and `--elevation-*` tokens remain the system baseline.
- **Iconography:** Existing RetailOS Icon renderer and Lucide semantic glyphs; no emoji-only control semantics.
- **Surface/depth:** Shared Surface and MotionSheet primitives; restrained elevation and layered surfaces rather than a blanket glass effect.

### 12.4 Interaction and motion

- Catalog result selection opens Detail; the row itself does not create a Draft.
- Quantity is explicitly labeled “Số lượng trong một bộ” and remains pending until Add.
- Add opens Destination; the destination names the actual local Draft and Gift Set.
- First Add creates the nested local Collection, first Gift Set and Product Line; the active catalog context is retained.
- MotionButton acknowledges controls; MotionCascade stages the workspace; MotionSheet owns the mobile Detail presentation. Reduced-motion preference suppresses non-essential movement.
- Focus enters the active contextual surface and returns to the initiating context on close. Destination takes focus ownership while open.
- Local persistence completes independently of motion; no success is shown before the durable draft operation resolves.

#### 12.4.1 Screen / action / effect acceptance matrix

| Surface / state | Action and expected response | Motion / focus contract | PCR-01 boundary | Evidence state |
|---|---|---|---|---|
| Catalog | Enter the feature, search, clear query, select a product row, or invoke barcode scan. Search changes results without resetting query/scroll; selecting a row never creates a draft. | Workspace reveal is staged; row selection opens contextual detail. Background cache refresh does not replay the page. | Read committed Feature Cache/LKG only; no Working Draft write. Scanner handoff changes query only. | Browser: catalog/search/row selection. Physical camera handoff pending. |
| Product Detail | Inspect identity, current/regular price, promotion, stock and barcode; increment/decrement quantity; close or press Escape. Invalid price/ambiguous identity blocks Add; stock shortage warns but does not reserve stock. | Desktop inspector; mobile sheet. Entry/exit is reversible. Focus returns to initiating context. Reduced motion suppresses non-essential movement. | Quantity is transient intent. No persistence before explicit Add. | Browser: quantity, stock warning, Escape/focus, desktop/tablet presentation and reduced-motion check. Device gestures pending. |
| Add Destination | Choose an existing draft/Gift Set or create Display/Customer Collection; switch type; validate customer fields; cancel with Escape or confirm. | Destination takes focus ownership. Cancel returns focus to the originating Product Detail context; prior detail remains intact and Add can be resumed. | No draft mutation on open, selection or cancel. Confirm is the only write boundary. | Browser: cancellation, validation and explicit Add; full device geometry pending. |
| Confirm Add | Confirm an existing or new destination. Disable repeat submission while busy; show success only after IndexedDB transaction/read-back resolves. | Destination exits; Draft Inspector becomes the next contextual surface. Motion must not delay or fake durable success. | Atomic local Working Draft write with owner, revision, row identity and price baseline. No Supabase autosave, RPC or Realtime mutation. | Browser: offline add, baseline capture, owner isolation and no remote mutation. |
| Draft Inspector | Open/close, select another draft, select Gift Set, adjust/remove Product Line, inspect price/stock drift, delete only after confirmation. | Mobile bottom sheet; desktop contextual inspector. Local row updates must not replay the full workspace. | Local revision guard; stale tab cannot overwrite a newer revision. Unresolved commit intent blocks destructive edits. | Browser: persistence and stale-revision conflict. Full Draft Library lifecycle continues in VS-02. |
| Empty / warning / error states | Handle empty catalog, empty draft library, invalid price/identity, missing image, low stock, validation failure, offline operation and owner switch. | Use semantic status and a deliberate image placeholder; never rely on color alone or expose raw background sync progress. | LKG and existing drafts remain intact on failed refresh/write; recovery is explicit. | Browser: missing-image fallback, validation, offline save and owner isolation. Device accessibility audit pending. |

**Acceptance boundary:** CI browser tests are evidence for tested viewports and interactions, not physical-device certification. Tablet split-view, safe-area/keyboard behavior, camera lifecycle, touch gestures, interrupted motion, screen-reader behavior and mid-range device performance remain explicit device gates.

### 12.5 PCR-01 integration

- App/session runtime owns the Seasonal and Hamper cache processors. The feature route reads the committed LKG Feature Cache and listens to the post-commit catalog cache event; it does not start a duplicate processor.
- Catalog background refresh is silent. Existing catalog content remains available while a newer valid projection is prepared.
- Product Detail and quantity intent are presentation state; they do not mutate Working Draft.
- Explicit Add is the boundary that writes a durable owner-scoped Working Draft through `hamperDraftStore`.
- Draft save is local-only. No Supabase draft mutation, Realtime event or cross-device Working Draft synchronization is performed.
- The price baseline is captured on Add. A missing/unresolved current row retains its captured baseline and is visibly marked; it is not silently converted to zero.
- No Supabase schema, RPC, RLS or Production change is part of VS-01.

### 12.6 Decisions still open

- Tablet split-view geometry and keyboard behavior.
- Product Detail gesture interruption/drag-to-expand behavior on physical iOS and Android devices.
- Automated authenticated route tests for lazy draft creation and no remote mutation.
- Multi-tab concurrent edit behavior beyond the local revision conflict guard.
- Consumer audit and final retirement of old single-draft UI and persistence paths.



---

## 13. Current ED implementation — HMP-RD-05 VS-02 (PR #366)

**Implementation branch:** hamper/rd-05-vs02-draft-library  
**Current library entry:** Catalog header or Active Draft Inspector → HamperDraftLibraryView.tsx  
**Status:** Browser acceptance complete on exact head 2f812418cc0c8fe6a448360d238654941b4353fb; CI #3955 / run 49730590617 passed. Physical-device acceptance remains RD-06.

### 13.1 Surface and journey ownership

| Surface | Level / presentation | Job | Mutation boundary |
|---|---|---|---|
| Draft Library | Dedicated feature View | Browse owner-scoped local Drafts, inspect details, identify active state and recovery items | Read-only until an explicit command |
| Draft Inspector | Contextual panel within the Library; stacked inspector on mobile | Inspect Collection, Gift Sets and Product Lines without activating the Draft | Read-only |
| Resume | Explicit command from a Draft card/inspector | Restore active Draft and its last selected Gift Set context | Local active pointer + workspace context only |
| Rename | Focus-managed dialog | Rename a local Working Draft | Local revision CAS |
| Delete | Confirmed dialog | Delete only the device-local Working Draft | Local revision CAS; blocked while commit intent is unresolved |
| Recovery | Library recovery section | Inspect quarantine metadata, export original record and retry compatible restore | Owner-scoped local IndexedDB only |

### 13.2 Layout, responsive composition and focus

- **Desktop:** Draft list and contextual inspector form a two-column workspace; the active Draft is identified independently from the currently inspected Draft.
- **Mobile:** Draft list and inspector use a compact stacked composition. The Active Draft Inspector exposes a direct Library entry so the sheet does not occlude the only navigation path.
- **Interaction:** Inspect is read-only; Resume is explicit. Rename/Delete dialogs handle Escape, focus trapping and focus restoration. After successful deletion, focus moves to the Library heading because the source card no longer exists.
- **Motion/accessibility:** Semantic RetailOS tokens, feature-local spacing/material, keyboard-visible focus and reduced-motion behavior are preserved. Browser viewport coverage is not physical-device certification.

### 13.3 PCR-01 boundary

- IndexedDB v5 adds an owner index and feature-local quarantine store. Invalid owner-attributed Draft records are preserved in quarantine in the same transaction that removes them from the active Draft store.
- Raw records are not silently deleted or expired. Recovery exports the original record and only restores it when the current validator accepts it without identity collision.
- Rename/Delete use local revision CAS. Workspace context tracks last selected Gift Set without treating a selection-only change as business-content revision. Product-line Add and selected Gift Set context are saved atomically.
- No Supabase mutation, Realtime event, cross-device Working Draft sync or route-owned catalog processor is introduced.

### 13.4 Acceptance boundaries

The full Gift Set Editor, Collection Review/Commit, Picked library and legacy retirement remain VS-03..VS-06. Physical iOS Safari/Android, real safe-area/keyboard geometry, camera hardware and two-device acceptance remain RD-06.


## 14. Forensic ED status — ED-AUDIT-01 (2026-12-16)

**Source baseline:** `main` post-PR #366 squash merge, `91875f2cbdab50adb51941d5464221710a215b66`.  
**Audit record:** [ED-AUDIT-01 — Forensic Experience Audit](../../../seasonal/hamper/ED_AUDIT_01_FORENSIC_EXPERIENCE_AUDIT.md), updated with the 53-second iPhone recording and source-correlated Shell/overlay root causes (§9).

| Slice | Source implementation | Automated/browser evidence | ED realization | Device acceptance |
|---|---|---|---|---|
| VS-01 | Implemented; PR #365 merged | CI #3924 / run `49726247262` PASS; browser coverage documented | **Partial — remediation required** | Pending RD-06 |
| VS-02 | Implemented; PR #366 squash-merged at `91875f2c` | CI #3955 / run `49730590617` PASS; 6 responsive/runtime + 48 data/recovery tests documented | **Partial — remediation required** | Pending RD-06 |

**Important correction:** earlier checked statements in §§12–13 mean that a shared primitive or bounded behavior was implemented/tested; they do not establish complete ED realization for every element, state, platform and runtime. Do not interpret those checkboxes as ED closure.

**Confirmed source findings:** document-flow notices can reflow workspace content and some status/error values have multiple render locations; VS-01 and VS-02 own separate fixed overlay layers; current mobile Draft Library reflows list and inspector into a vertical stack; current responsive logic and shared components do not by themselves prove distinct iOS/Android compositions; current motion primitives do not replace a complete element-level choreography inventory.

**Unverified runtime findings:** global Dock collision, simultaneous overlay/hit-test conflicts, real iOS/Android safe-area/keyboard/gesture behavior, screen-reader announcement order and frame/performance cost. These require browser/device evidence and are not marked as confirmed defects.

**Video-correlated ED finding:** The recording confirms Shell navigation overlays Product Detail, Active Draft Inspector and full-screen Scanner; the Hamper scanner does not report its full-screen overlay through the existing Shell suppression contract. Mobile Draft Library also presents list and inspector as one long vertical sequence. See ED-AUDIT-01 §§9.1–9.6 for exact source ownership and root cause.

**ED state:** VS-01 and VS-02 are implemented and merged, but ED is not closed. Continue remediation within these two slices only. VS-03..VS-06 goals remain planned and not started. See the audit record for the finding register, PCR-01 protections, remediation sequence and cross-chat handoff.


## 15. ED forensic continuation — test and modal lifecycle (2026-12-16)

**Audit record:** [ED-AUDIT-01](../../../seasonal/hamper/ED_AUDIT_01_FORENSIC_EXPERIENCE_AUDIT.md) §§10–11. Findings EA-13..EA-39.

New source-confirmed constraints:
- The isolated VS-01/02 Playwright fixture mounts Hamper directly and omits the authenticated Shell/Journey navigation. It cannot prove Dock occlusion, Shell suppression, Page stacking or complete modal isolation.
- The VS-02 mobile test asserts the current flex-column list/inspector layout, selected state, inspector visibility and no horizontal overflow. This is responsive evidence, not proof of a focused mobile retrieval journey.
- The shared reference-counted body scroll lock is the documented modal coordinator; inspected Hamper modal and BarcodeScanner components do not call its React hook.
- BarcodeScanner exposes dialog semantics but source does not show an explicit focus-scope/initial-focus/restore-focus contract. Its Hamper integration also needs a real one-shot close test: the caller clears `scannerOpen` from `onDetected`, while the scanner has a separate animation + camera-release + disposal close coordinator.
- VS-01 presentation tests include useful reduced-motion and some focus assertions, but CSS keyframe/breakpoint presence does not prove element choreography or visual quality.

**Next ED checks:** ED-RECON-02C integrated authenticated-Shell fixture and modal contract; 02D scanner close/focus/scroll lifecycle; 02E mobile Draft Library retrieval; 02F presentation-test observability. Then continue visual, interaction, motion, platform and PCR-01 reconstruction.

**Status:** PR #367 now contains source remediation for Shell/modal ownership, focus and scroll lifecycle, scanner close coordination, mobile Dock clearance, plus authenticated-Shell browser coverage. The integration gate is still in progress; the latest exact-head CI and artifacts must pass before 02C closes. VS-01/02 remain merged but ED Partial. PCR-01 behavior remains protected; VS-03..VS-06 remain planned/not started.

## 16. ED-RECON-02C closure — 2026-12-16

02C is closed on PR #367 head `86b25f26660ebf9ad02cb3109932c1034e9e1735`; CI #4022 / run `49850802004` passed all required jobs, including authenticated Shell/Scanner browser coverage and Data Platform IndexedDB/recovery. This is an integration checkpoint only. ED remains Partial for VS-01/02; physical camera/device, accessibility, motion and visual-quality acceptance remain open. Continue with 02D Scanner lifecycle acceptance/remediation. See ED_AUDIT-01 §13.
