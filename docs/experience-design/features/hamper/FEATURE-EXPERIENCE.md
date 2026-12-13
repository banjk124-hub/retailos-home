# Hamper tự chọn — Feature Experience Record

**Trạng thái:** Hamper implementation P0–P4 đã merge vào `main`; P6 source audit hoàn tất và CI #3625 PASS. Authenticated two-device và physical-device UX acceptance vẫn mở.  
**Định hướng đã chốt:** Một App = một cửa hàng; shared data/cache của Hamper thuộc phạm vi App; Working State thuộc nhân viên trên thiết bị. Supabase nhận mutation đã chốt; Local Cache là đường đọc thường ngày. ED/PCR-01 chi phối data-to-experience lifecycle.  
**Main baseline:** `5ef640534480a273990917f4eb1e434994893e17`.  
**PR history:** #339, #347–#350 và #352 đã merge.  
**Production:** chưa thay đổi.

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
- App/session-scoped Seasonal processor dùng `startSharedDatasetConsumer` để chuẩn hóa `ton-gia` vào Seasonal Shared Derived Cache; Hamper project các row này vào Feature Cache riêng. Active workspace reread cache mới mà không reset Working State. Giỏ tạm đồng bộ giữa các thiết bị của cùng nhân viên là phạm vi riêng, chưa được triển khai và không thuộc P6.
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

### Platform logic and presentation ownership

- Business rules, domain state, data contracts, validation, persistence, calculations and save/conflict semantics are shared between Desktop and Mobile by default.
- A platform-specific UI/UX or workflow is separated only when Desktop/Mobile is explicitly named in the requirement and the difference is justified by screen capability or operating context.
- When no platform-specific difference is requested, retain one workflow and shared semantics; adapt arrangement, density, panel/sheet placement and interaction affordances to screen size rather than duplicating business logic.
- Tablet is reviewed against its actual viewport and capabilities; it is not automatically treated as a scaled Desktop or Mobile.
- The current feature record documents the implemented baseline. A further UI/UX redesign is deferred to a dedicated ED + PCR-01 pass; this P6/documentation reconciliation does not approve a new visual direction.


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

IndexedDB riêng của Hamper, database version 3:
- catalog: Hamper price/search projection từ Seasonal rows.
- working-state: bản nháp theo authenticated user.
- shared-cache: summary, detail và Replay cursor dùng chung trong phạm vi App.
- mutation-journal: pending save/archive request, request ID và payload fingerprint để retry idempotent.

Shared cache dùng một object store với nhiều record type. Working State phân vùng theo user ID; shared-cache không phân vùng theo user ID. App là ranh giới cửa hàng; IndexedDB được cô lập theo origin/App. Migration legacy shared-cache user-key sang app-key đã được triển khai để bảo toàn last-known-good.

### Supabase read/write

- save_tet_hamper(...): mutation đầu cuối với expected revision và idempotency request ID.
- get_tet_hamper_sync_snapshot(): full snapshot + server cursor chỉ dùng khi cache chưa có hoặc cần phục hồi.
- list_tet_hampers() và get_tet_hamper_detail(uuid) đã được drop; UI không còn list/detail read RPC.
- archive_tet_hamper(...): public SECURITY INVOKER wrapper gọi private SECURITY DEFINER implementation; soft archive theo expected revision + idempotency request ID; trigger deferred phát trạng thái archived sau commit.
- Không có Supabase write khi gõ, tìm kiếm, thêm sản phẩm, đổi số lượng hoặc lưu nháp.
- Không truy vấn Supabase theo từng lần mở Library, mở chi tiết hoặc mỗi lần render; UI đọc shared-cache local.
- Một lần full snapshot bootstrap khi thiết bị chưa có cache và reconciliation khi phát hiện mất event/quá retention là ngoại lệ phục hồi, không phải read path thường ngày. Không dùng chúng làm polling.
- Save thành công cập nhật local cache từ kết quả mutation và dữ liệu đã gửi; không read-after-write.
- Legacy list/detail read RPC đã được drop; full snapshot RPC là đường bootstrap/recovery có điều kiện khi cache chưa có hoặc cần reconciliation. Không dùng full snapshot làm read path thường ngày. Production chưa thay đổi.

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

## 9. Acceptance state

### Source and CI evidence
- [x] Mainline CI #3625 PASS trên commit `5ef640534480a273990917f4eb1e434994893e17`.
- [x] Cache-first/shared-cache, idempotency, revision guard, mutation journal, local catalog reconciliation và Seasonal cache regression suites nằm trong Data Platform browser test configuration.
- [x] RLS/function grants và App boundary đã được kiểm tra trên Supabase DEV; shared-cache app-scoped và Working State employee-scoped.
- [x] Soft archive source lifecycle: confirmation UI, offline guard, expected-revision + idempotency RPC, local cache update và deferred Realtime event contract.

### Authenticated/runtime acceptance still open
- [ ] Authenticated browser acceptance bằng nhân viên DEV trên hai thiết bị.
- [ ] Live private Broadcast, Replay, offline/reconnect, duplicate/stale event và revision conflict.
- [ ] Giá/khuyến mãi/tồn thay đổi giữa lúc thêm sản phẩm và lưu trên dữ liệu DEV thật.
- [ ] Draft không mất khi quay lại library, reload, đổi tài khoản hoặc snapshot refresh trên thiết bị thật.
- [ ] UI runtime trên mobile, tablet và desktop; kiểm tra focus, keyboard, sheet, scroll và reduced motion.
- [ ] Route parity, CSS/import inventory và loại bỏ selector/component cũ không dùng.

CI/source coverage không thay thế authenticated two-device hoặc physical-device evidence.

## 10. ED acceptance — phạm vi kiểm tra toàn diện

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

## 11. Source integration status (2026-12-13)

- Shared cache namespace đã chuyển sang App scope; Working State vẫn employee-scoped. Legacy shared cache user-key được migrate sang App key, giữ index theo cursor mới nhất và detail theo revision cao nhất.
- Library/bootstrap dùng full snapshot RPC một lần; chi tiết đã cache không gọi per-Hamper read RPC. Realtime Broadcast sau commit mang full snapshot; event vượt budget 180 KiB kích hoạt recovery snapshot.
- Supabase DEV đã áp dụng migration full snapshot, drop list/detail read RPC, archive mutation và P2 bỏ unique `(hamper_id, goldcode)`; mỗi item được định danh bằng UUID riêng, không gộp các dòng cùng GOLDCODE. DEV grants đã xác nhận: anon không EXECUTE, authenticated có EXECUTE. Production chưa thay đổi.
- Hamper page/library/layout/detail content reveal dùng MotionCascade theo stagger tokens; detail/cart sheet exit dùng MotionSheet + shared presence lifecycle; reduced-motion được tôn trọng.
- Button feedback dùng MotionButton; glyph rendering dùng shared Icon renderer.
- Typography và micro-interaction timing đã chuyển sang DS/motion tokens; custom layout/surface CSS vẫn còn và sẽ chỉ được giữ, sửa hoặc loại bỏ sau import/selector ownership audit.
- Soft archive đã có RPC/UI confirmation; chưa chạy mutation trên dữ liệu nhân viên thật để tránh phát event thử lên thiết bị đang hoạt động.
- Mainline CI #3625 đã PASS. Chưa nghiệm thu live authenticated two-device, offline/reconnect, physical mobile/tablet/desktop hoặc performance profiling.

- Deployment boundary: mỗi cửa hàng là một App deployment độc lập với cấu hình và data environment riêng (Supabase project/Cloudflare environment riêng khi clone triển khai). Không tạo tenant/SITE dimension dùng chung trong một project.
- Supabase chỉ xác thực identity/session hợp lệ và bảo vệ ranh giới dữ liệu của App; không triển khai role/feature authorization cho Hamper. Quyền thao tác nghiệp vụ do Frontend/Experience layer quyết định.


## P3 — Seasonal Shared Derived Cache

Hamper không còn parse trực tiếp source `ton-gia` từ Shared Local Cache. App runtime khởi chạy Seasonal processor; processor giữ từng source row riêng, phân loại identity theo multiplicity GOLDCODE hiện tại và reconciles row-level changes trong IndexedDB. Hamper chuyển các row đã chuẩn hóa thành projection giá/tìm kiếm do Hamper sở hữu. Cache nguồn, Seasonal cache, Hamper Feature Cache và Working State không ghi đè lẫn nhau.

Tài liệu contract: [Seasonal Shared Derived Cache](../../../seasonal/SEASONAL_SHARED_DERIVED_CACHE.md).

Giỏ tạm đồng bộ riêng giữa các thiết bị của cùng một nhân viên là follow-on scope, chưa được triển khai. Không phát giỏ tạm vào topic dùng chung cho nhân viên khác; persistence/revision/restore và audience phải được thiết kế riêng. Đây không phải P6 snapshot-catalog sync.


## P4 — Local data health visibility

Home's statusline now separates Shared Cache release availability from Seasonal processor health. The first indicator reads committed source datasets; the second reads Seasonal Derived Cache metadata and local processor diagnostics. Neither uses the legacy module snapshot cache as a proxy, and neither requires a cloud request. See [Home Shared Data Status](../../../home/HOME_SHARED_DATA_STATUS.md).


## P6 — Hamper Snapshot Sync audit

P6 source audit on main is complete. The source chain is Data Platform Shared Local Cache → Seasonal Shared Derived Cache → Hamper Feature Cache → active workspace. CI #3625 passed the configured Data Platform IndexedDB/recovery suite, including HAM-10 through HAM-14 and SEASONAL-01. See [P6 — Hamper Snapshot Sync Audit](../../../seasonal/P6_HAMPER_SYNC_AUDIT.md).

Source/CI evidence passes; exact day-11/day-13 device-level comparison, authenticated offline/reconnect and two-device acceptance remain open. Catalog snapshot refresh does not use Supabase Realtime. Temporary basket synchronization is a separate employee-scoped follow-on and is not part of P6.

## UI/UX follow-on — ED + PCR-01

Further UX analysis and redesign are intentionally deferred. The next ED pass must read the current Hamper source and this Feature Experience Record together with [PCR-01](../../../ai-context/PCR_01_PROGRESSIVE_CONTENT_REVEAL.md), [ED Workflow](../../WORKFLOW.md) and the [Data Platform contract](../../../retailos-data/SYSTEM.md). It must preserve the shared-business-logic default and only introduce separate Desktop/Mobile presentation where the requirement explicitly calls for it. No new UI direction or platform-specific business behavior is approved by this documentation update.
