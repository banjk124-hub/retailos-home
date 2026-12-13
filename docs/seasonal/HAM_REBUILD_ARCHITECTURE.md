# Hamper — Kiến trúc đích và trạng thái triển khai

**Trạng thái:** P0–P4 implementation đã được merge vào `main`. P6 source audit hoàn tất; CI #3625 PASS. Authenticated real-device acceptance vẫn là gate còn mở.  
**Main baseline:** `5ef640534480a273990917f4eb1e434994893e17` (P4 merge PR #352).  
**PR history:** Hamper rebuild #339, P0–P2 #347–#349, Seasonal Derived Cache #350 và P4 #352 đã được merge; PR #351 được đóng thay thế.  
**Môi trường:** DEV đã được kiểm tra; Production chưa bị thay đổi.

## 1. Quyết định kiến trúc

Hamper tự chọn được xây lại theo bốn ranh giới độc lập:

1. **App/store boundary:** một App tương ứng một cửa hàng; Go! Hồng Ngự 1508 là một App độc lập. Không chia SITE/store bên trong App và không chia sẻ dữ liệu giữa các App cửa hàng.
2. **Local workspace:** danh mục sản phẩm, bản nháp và giỏ hàng đang thao tác nằm trên thiết bị. Working State phân vùng theo nhân viên; shared saved-list cache dùng chung trong phạm vi App.
3. **Committed shared state:** Supabase nhận mutation đầu cuối đã chốt, kiểm tra revision/idempotency và phát tín hiệu thay đổi; không phải nguồn mà giao diện hỏi liên tục.
4. **Experience:** library và builder là hai workspace; presentation có thể khác theo Desktop/Tablet/Mobile khi yêu cầu nền tảng được nêu rõ; business rules, data contract và workspace state dùng chung mặc định. Nếu không có yêu cầu tách riêng, giữ cùng workflow/component và chỉ điều chỉnh bố cục, mật độ, cách tương tác theo kích thước màn hình. ED/PCR-01 là căn cứ cho lần rà soát UX tiếp theo.

Không đưa bản nháp, giỏ hàng, thao tác tăng/giảm số lượng hoặc nội dung tìm kiếm lên Supabase. Không dùng Cloudflare Snapshot Worker làm kho lưu Hamper.

## 2. Kết quả rà soát baseline

Tại baseline 8331a58, HamperBuilder.tsx là một component đơn lớn, đồng thời sở hữu catalog, local Working State, Supabase queries, Realtime, scanner, pricing, save/conflict và toàn bộ UI. Shared list bị đọc lại khi mount, Broadcast, SUBSCRIBED và online; không có cache bền vững cho shared list. Giao diện trộn tìm kiếm, thư viện và giỏ hàng trong một màn hình. Bản nháp mới thêm chưa có price baseline riêng.

Các phát hiện này là baseline lịch sử, không phải mô tả kiến trúc hiện tại của branch sau rebuild.

## 3. Kiến trúc frontend hiện tại

| Thành phần | Trách nhiệm |
|---|---|
| HamperBuilder.tsx | Composition layer: điều phối các vùng UI và truyền dữ liệu/hành động |
| useHamperWorkspace.ts | Workspace state, local persistence lifecycle, catalog refresh, save/conflict flow và Realtime event handling |
| hamperLocalStore.ts | IndexedDB cho catalog, Working State và shared cache |
| hamperPricing.ts | Parse giá/tồn từ TỒN GIÁ, tìm kiếm, baseline, kiểm tra thay đổi giá và format VND |
| hamperRepository.ts | Typed Supabase boundary: full snapshot bootstrap + explicit save mutation |
| hamperSync.ts | Một private Broadcast channel và Replay subscription |
| HamperLibraryView.tsx | Thư viện các bộ quà đã lưu và thẻ bản nháp trên thiết bị |
| HamperProductResults.tsx | Trình bày kết quả tìm kiếm sản phẩm |
| HamperProductDetailSheet.tsx | Chi tiết sản phẩm: giá, khuyến mãi, tồn, mã hàng và hành động thêm |
| HamperSelectedProductsPanel.tsx | Danh sách đã chọn, số lượng, tổng tiền, cảnh báo và lưu |
| useModalFocus.ts | Focus trap, Escape, khôi phục focus cho các modal sheet |

HamperBuilder không sở hữu Supabase query, IndexedDB transaction hoặc Realtime subscription. Data access được gom vào repository/local store; subscription được gom vào sync module; presentation components không tự đọc dữ liệu.

## 4. Local persistence

Hamper dùng IndexedDB riêng, database version 3, tách biệt Data Platform Shared Local Cache. Bốn object stores hiện có:

- catalog: danh mục TỒN GIÁ đã parse và metadata release.
- working-state: bản nháp cục bộ theo authenticated user.
- shared-cache: summary, detail và Replay cursor của danh sách đã chốt.
- mutation-journal: pending save/archive mutation của nhân viên, giữ request ID và payload để retry idempotent.

Shared cache sử dụng các record type trong cùng object store shared-cache; không có ba object stores riêng tên shared-index/shared-details/sync-state. Replay cursor được lưu cùng record index.

Nguyên tắc:
- Data Platform Shared Local Cache là nguồn snapshot đã xác minh; Hamper catalog là dữ liệu dẫn xuất.
- Working State chỉ tồn tại local, không gọi Supabase khi gõ tên, thêm sản phẩm hoặc đổi số lượng.
- Shared cache là bản sao local app-scoped của dữ liệu đã chốt; đọc cache là đường mặc định. Không truy vấn Supabase theo mỗi lần mở màn hình, xem chi tiết hoặc render. Bootstrap lần đầu và phục hồi khi mất event/quá retention là ngoại lệ có kiểm soát, không phải polling.
- Ghi cache có transaction, kiểm tra revision và read-back verification.
- Dữ liệu mới không hợp lệ hoặc cũ hơn không được ghi đè last-known-good.
- Working State phân vùng theo authenticated user; shared-cache thuộc phạm vi App và dùng chung giữa nhân viên trong cùng cửa hàng. Một App là một cửa hàng, không phân chia SITE/store bên trong App. Mỗi cửa hàng triển khai App độc lập, dữ liệu không truy cập chéo giữa các App. IndexedDB được cô lập theo origin/App; legacy shared-cache key user scope đã được migrate sang app scope để bảo toàn last-known-good.

## 5. Supabase boundary và đồng bộ

### RPC

Các migration Hamper đã áp dụng trên Supabase DEV:

- 20261212095053_tet_hamper_broadcast_summary.sql
- 20261212095134_tet_hamper_read_api.sql
- 20261212100916_tet_hamper_mutation_ledger_rls.sql
- 20261212121643_tet_hamper_full_snapshot_sync.sql
- 20261212121728_tet_hamper_remove_legacy_read_rpcs.sql
- 20261212122222_tet_hamper_archive_mutation.sql
- 20261213100000_tet_hamper_allow_duplicate_goldcode_rows.sql — bỏ unique constraint (hamper_id, goldcode), cho phép nhiều dòng độc lập cùng GOLDCODE trong một Hamper đã lưu. Migration này đã được xác nhận trong DEV migration history.

RPC:
- save_tet_hamper(...): mutation đầu cuối với expected revision và idempotency request ID.
- archive_tet_hamper(...): public SECURITY INVOKER wrapper gọi private SECURITY DEFINER implementation; soft archive, expected revision, idempotency request ID; phát trạng thái archived sau commit.
- get_tet_hamper_sync_snapshot(): trả full snapshot + server cursor, chỉ dùng khi thiết bị chưa có cache hoặc phục hồi sau mất event/quá Replay retention. list_tet_hampers() và get_tet_hamper_detail(uuid) đã được drop; không còn per-screen/per-detail read RPC.

Full snapshot RPC dùng SECURITY INVOKER, thu hồi EXECUTE của PUBLIC/anon và chỉ cấp cho authenticated. Đã kiểm tra trên DEV: anon không gọi được; authenticated có EXECUTE. Việc đọc vẫn chịu RLS của các bảng.

### Broadcast

Migration 20261212095053 thay trigger cũ bằng DEFERRABLE INITIALLY DEFERRED constraint trigger. Trigger phát sau khi giao dịch hoàn tất, vì vậy item_count được tính sau khi parent và items đã được ghi.

Broadcast sau commit mang metadata và full committed Hamper snapshot (items, revision, status). Không đưa product catalog hay Working State lên Realtime; image_url được bỏ khỏi event để giữ payload gọn, thiết bị resolve ảnh từ local catalog. Payload vượt budget 180 KiB gửi requiresSnapshot và chỉ kích hoạt một full snapshot recovery có kiểm soát.

### Cache-first và Replay

- Một private channel: tet-hampers; event: hamper.changed.
- @supabase/supabase-js trong project là 2.120.0; Realtime Replay hỗ trợ tối đa 100 message mỗi lần Replay, retention 72 giờ.
- Cursor epoch-millisecond được lưu local.
- Event có revision cũ/equal bị bỏ qua.
- Replay event áp dụng full committed snapshot vào local cache nhưng không đẩy cursor theo thời điểm nhận ở client; cursor chỉ tiến khi có live event mới hoặc full snapshot reconciliation hoàn tất. Điều này tránh bỏ sót các replay event còn lại nếu kết nối đứt giữa chừng. Replay có thể gửi lại event cũ ở lần reconnect tiếp theo; revision guard làm thao tác này idempotent.
- Live event cập nhật cursor với overlap 3 giây và ghi full detail vào app-scoped cache. Mở chi tiết chỉ đọc local cache; không query theo từng Hamper.
- Nếu detail đang dirty, giữ nguyên bản nháp và yêu cầu nhân viên giải quyết thay đổi.
- Full snapshot bootstrap/reconciliation chỉ xảy ra khi cache chưa có, cursor quá retention, Replay trả đủ 100 message, payload vượt 180 KiB hoặc payload không đúng hợp đồng.
- Không polling; SUBSCRIBED không phải lý do tải lại danh sách.
- Thiết bị lưu full detail mới sau khi nhận và xác minh; các lần mở sau đọc app-scoped local cache.

Khi lưu thành công, thiết bị tạo detail/index cache từ kết quả mutation. Broadcast sau commit mang full detail để thiết bị khác cập nhật cache; không read-after-write, không per-detail read.

## 6. Quy tắc nghiệp vụ

- Giá bán hiện tại lấy từ TỒN GIÁ cột 11; cột 6 không thay thế.
- Tiền lưu bằng integer VND.
- Giữ nguyên nhãn khuyến mãi; định dạng không xác định phải báo kiểm tra, không tự suy đoán.
- Mỗi sản phẩm có price baseline ngay khi thêm vào bản nháp hoặc khi tải từ Hamper đã lưu.
- Snapshot mới chỉ làm tính lại giá/tồn; không tự sửa nội dung bản nháp.
- Chỉ cảnh báo khi giá thực sự đổi, giá hiện tại không hợp lệ, tồn không đủ/không xác định hoặc có xung đột khi lưu.
- Tồn bằng 0 vẫn được xem nhưng không được thêm với số lượng dương.
- Hamper không giữ chỗ và không trừ tồn kho.

## 7. Experience và presentation

- Thư viện bộ quà là màn hình riêng; builder chỉ tập trung tìm và ghép sản phẩm.
- Mobile: sản phẩm đã chọn và chi tiết sản phẩm mở thành bottom sheet; tổng tiền/hành động luôn có trên bottom bar; scanner dùng runtime hiện có.
- Desktop: kết quả tìm kiếm ở vùng chính; sản phẩm đã chọn nằm ở side panel; chi tiết sản phẩm mở thành side panel.
- Thông tin sản phẩm ưu tiên hình ảnh, tên, giá bán hiện tại và trạng thái tồn. Mã hàng, mã vạch và nguồn là thông tin phụ.
- Typography, màu, trạng thái và spacing sử dụng RetailOS semantic tokens; không tạo bảng token song song.
- Nội dung hiển thị dùng tiếng Việt nghiệp vụ bán lẻ; cache, revision, replay, snapshot và Working State không xuất hiện như nội dung hướng dẫn nhân viên.
- Motion phải tuân thủ PCR-01: không làm mất bản nháp, không che khuất thao tác chính, không phát toast chung cho một lần snapshot refresh không gây ảnh hưởng.

Code UI mới đã được triển khai; runtime review trên thiết bị thực tế chưa hoàn tất.

## 8. Supabase DEV — bảo mật và scope

- Project: vaqljqzriyhcdudpfupk.
- Tables: public.tet_hampers, public.tet_hamper_items, private.tet_hamper_mutations.
- Public tables có RLS.
- Một Supabase project được dành riêng cho App/cửa hàng này; không triển khai mô hình multi-store hoặc phân quyền theo SITE trong Hamper.
- Authentication dùng để định danh nhân viên và gắn nguồn thao tác. Phân quyền chức năng/nghiệp vụ do Frontend điều khiển theo quyết định hiện tại; RLS/function grants vẫn phải chặn anonymous và bảo vệ boundary dữ liệu của App, không thay thế frontend role model.
- Không thêm site_id/store_id chỉ để phục vụ Hamper; không suy ra SITE=1508 từ ETL thành một tầng phân quyền mới.
- private.tet_hamper_mutations đã bật RLS và thu hồi toàn bộ quyền trực tiếp của PUBLIC/anon/authenticated. Không tạo policy cố ý; bảng chỉ được truy cập bởi private SECURITY DEFINER implementation do postgres sở hữu. Security advisor vẫn báo RLS-enabled-no-policy ở mức info — đây là trạng thái deny-by-default có chủ đích, không phải thiếu policy cần mở quyền.
- Quyết định App/store scope đã được owner chốt và triển khai trong branch: một App = một cửa hàng; không tạo tenant/SITE dimension trong cùng App. Shared cache đã dùng namespace App-scoped, Working State vẫn employee-scoped. Còn lại là kiểm chứng cấu hình project/environment isolation khi nhân bản deployment cho cửa hàng khác; đây không phải blocker của Hamper hiện tại.

## 9. Cloudflare và Data Platform

Không có thay đổi Cloudflare trong rebuild này. Snapshot Worker, R2, SnapshotHub và Auth service tiếp tục làm nhiệm vụ phát hành snapshot. Hamper không gửi bản nháp/giỏ hàng qua Cloudflare, không lưu danh sách đã chốt trong R2/KV/D1 và không dùng WebSocket snapshot để truyền dữ liệu Hamper. Supabase Broadcast chỉ báo danh sách đã chốt thay đổi.

## 10. Nợ kỹ thuật đã xử lý và còn lại

Đã merge vào main:
- Thay composition multi-workspace bằng library và builder riêng.
- Thay CSS cũ bằng stylesheet dùng semantic tokens.
- Tách workspace lifecycle, Supabase repository, Realtime sync và presentation components.
- Bổ sung shared local cache và Replay cursor.
- Bỏ query chain trực tiếp khỏi HamperBuilder.
- Bỏ per-event full-list/detail fetch và read-after-write.
- Thêm price baseline cho item mới trong draft.
- Bổ sung full snapshot bootstrap, full committed Broadcast payload và loại bỏ các list/detail read RPC cũ.

Còn acceptance gate:
1. Giữ RLS và direct grants của private mutation ledger ở trạng thái deny-by-default; DEV đã được kiểm tra, cần xác minh lại theo từng environment trước Production.
2. Authenticated browser acceptance trên hai thiết bị, bao gồm offline/reconnect, revision conflict và price/stock change.
3. Kiểm chứng UI thực tế trên mobile/tablet/desktop và đối chiếu ED/PCR-01; đây là workstream tiếp theo, không nằm trong P6.
4. Xác minh route parity, CSS/import inventory và không còn selector/component cũ không được dùng.

## 11. Delivery gates

| Gate | Điều kiện |
|---|---|
| Data ownership | Không có draft/giỏ hàng trên Supabase; save là thao tác chủ động |
| Local continuity | Catalog, draft và shared cache có vòng đời độc lập; reload/offline giữ được dữ liệu |
| Shared sync | RPC save atomic; full-snapshot bootstrap; full-detail deferred Broadcast; Replay; app-scoped cache; không polling/per-detail read |
| Authorization | App/store boundary độc lập; Auth định danh; frontend điều khiển quyền nghiệp vụ; RLS giữ boundary dữ liệu và từ chối truy cập trái phép |
| Business correctness | Giá cột 11, baseline, tồn kho, conflict và promotion parser được kiểm chứng |
| Experience | Library/builder tách biệt; mobile sheets; desktop panels; microcopy và typography đúng RetailOS |
| Runtime | CI #3625 PASS; authenticated browser acceptance hai thiết bị vẫn mở |
| Release | Chỉ sau khi tất cả gate pass; Production chưa được thay đổi |

**PR #339 đã được merge. Việc merge code không đồng nghĩa nghiệm thu thiết bị hoặc cho phép triển khai Production; các gate runtime/authenticated acceptance vẫn phải hoàn tất riêng.**

## 12. HAM-ACCEPTANCE — audit bổ sung ngày 2026-12-12

### Baseline và các sửa lỗi đã đưa vào branch
- HAM-AUDIT-001: cache hit phải hydrate shared library ngay; cache read failure phải thử authorized reconciliation. Đã sửa trong `useHamperWorkspace.ts`; source-contract guard nằm trong `scripts/test-seasonal-tet-data.mjs`.
- HAM-AUDIT-002: đã đối chiếu live Supabase DEV migration history, RLS policies, function grants và table grants. Anonymous không có EXECUTE trên Hamper RPC; authenticated không có quyền ghi trực tiếp vào hai bảng public Hamper. Production không được truy cập hoặc thay đổi trong đợt audit.
- HAM-AUDIT-003: draft-switch confirmation dùng `useModalFocus` để focus trap, Escape và restore focus.
- HAM-AUDIT-004: khi persist Working State của tài khoản trước thất bại trong lúc đổi tài khoản, luồng phải fail-closed: giữ bản nháp trong protected in-memory recovery slot, ẩn dữ liệu cũ khỏi UI tài khoản mới, khóa navigation và pause Realtime reads cho đến khi retry persist thành công.
- Đồng bộ dirty ref ngay trong thao tác chỉnh sửa để tránh cửa sổ thời gian trước lần render kế tiếp.

### Kiểm chứng CI
- Các run #48964050528, #48966313965 và #48966561471 là bằng chứng lịch sử của nhánh rebuild, không đại diện cho main hiện tại.
- Main sau P4 merge: CI #3625 (run ID `49100377386`) PASS trên commit `5ef640534480a273990917f4eb1e434994893e17`.
- Run #3625 hoàn tất TypeScript/production build, local-equivalent preflight, Auth/Data Worker tests, responsive/runtime tests và Data Platform IndexedDB/recovery runtime suite.

### Acceptance còn bắt buộc
- [x] Sharing scope: một App = một cửa hàng; không dùng SITE/store_id để chia dữ liệu trong cùng App.
- [x] Owner chốt một App = một cửa hàng; shared cache app-scoped, Working State employee-scoped. Đã cập nhật namespace và migration cache cũ.
- [ ] Test fail-closed account switch bằng cách mô phỏng IndexedDB write failure; xác minh không mất draft và không hiển thị dữ liệu tài khoản trước cho tài khoản sau.
- [ ] Authenticated acceptance trên hai thiết bị: save, update, archive, live Broadcast, Replay, offline/reconnect, duplicate event và revision conflict.
- [ ] Multi-tab cùng tài khoản: hai tab sửa cùng một Hamper, stale save, tab sleep/reconnect và xử lý idempotency.
- [ ] Business acceptance: giá/khuyến mãi/tồn thay đổi giữa lúc thêm và lưu; cảnh báo đúng dòng; không tự động ghi đè draft; kiểm tra tồn không giữ chỗ.
- [ ] Runtime experience trên mobile, tablet và desktop thật: responsive layout, bottom sheet, side panel, keyboard, focus, scroll, reduced motion.
- [ ] Architecture cleanup: route parity, import graph, CSS selector inventory, API boundary và loại bỏ mọi đường chạy cũ không còn sử dụng.
- [x] Exact-head mainline CI #3625 PASS sau khi P4 được merge.
- [x] P0–P4 implementation đã được merge vào main.
- [ ] Authenticated/runtime acceptance vẫn phải hoàn tất trước khi xem xét Production rollout; Production hiện chưa thay đổi.

**Trạng thái nghiệm thu:** Source/CI gates đã được xác nhận trên main; authenticated multi-device và physical-device acceptance vẫn IN PROGRESS.

## 13. ED + PCR-01 — nghiệm thu liên kết toàn lớp

### Data / background processing
- Data Platform commit snapshot đã xác minh; Hamper chỉ đọc ton-gia từ Shared Local Cache.
- Lifecycle mặc định dùng `startSharedDatasetConsumer`: startup bootstrap, invalidation theo dataset, reread IndexedDB, serialize/coalesce, foreground/online reconcile và capped retry. Hamper sở hữu source identity (release/date/Shared Cache commit/schema), processor version, parse và Feature Cache.
- Snapshot handshake phải phát invalidation kể cả khi Shared Cache đã đầy đủ; cache dẫn xuất có thể thiếu hoặc stale độc lập với source cache. Mỗi tab phải phát local workspace invalidation cả khi tab khác đã thắng duplicate-write race.
- Không xử lý nghiệp vụ khi route đóng bằng scheduler trung tâm; consumer thuộc app/session runtime, không thuộc màn hình.
- Feature Cache parse/tính giá/tồn ở background; last-known-good tiếp tục hoạt động; lỗi refresh không làm mất Working State.
- Không hiển thị loading/progress/toast cho snapshot refresh, cache hydration, Replay hoặc background computation.
- Chỉ cảnh báo nghiệp vụ khi giá/tồn/khả năng lưu thực sự bị ảnh hưởng; cảnh báo gắn đúng dòng sản phẩm.

### Realtime / local cache
- Chỉ mutation đầu cuối (chốt, sửa giỏ đã chốt, archive/delete theo contract) mới phát trạng thái.
- Thao tác draft, search, scan, quantity change và tính toán không phát mutation cloud.
- Thiết bị nhận áp dụng revision vào app-scoped cache; duplicate/stale event idempotent; draft đang dirty không bị ghi đè.
- Không query list/detail sau mỗi event hoặc mỗi lần mở view. Bootstrap/recovery là nhánh ngoại lệ phải có điều kiện, giới hạn và test riêng.

### Experience System
- Shared: typography roles, semantic colors, icon meaning, focus/accessibility, interaction states, motion vocabulary/tokens, feedback semantics và surface/elevation contracts.
- Feature-owned: layout, density, page composition, sheet/side-panel geometry, thứ tự reveal và choreography riêng khi khác semantics.
- Motion, Interaction Feedback và Visual Effects phải phối hợp theo cùng semantic state; không tạo ba engine hoặc token set song song.
- Dùng shared MotionProvider/MotionPresence/MotionSheet/MotionButton/MotionIcon khi đúng semantics; bổ sung shared primitive chỉ khi có consumer gap được chứng minh.
- Không mặc định CSS; không loại bỏ CSS chỉ vì có tên cũ. Truy vết owner/callsite trước khi sửa; CSS là một implementation option, không phải kiến trúc trải nghiệm.
- Page transition dùng Journey/System contract; local sheet/panel transition dùng feature presentation contract; không để hai tầng tranh quyền điều hướng.

### Screen-level acceptance
- Library → Builder, Builder → Library, product detail, selected-products sheet, draft-switch confirmation, scanner handoff.
- Mỗi chuyển trạng thái phải có entry/exit, close/back, interrupted transition, focus restore, scroll lock, reduced-motion và safe-exit behavior.
- Kiểm tra typography, từng button, icon, empty/error/success state, giá/tồn, focus ring, touch target và responsive layout.
- Mobile, tablet và desktop có composition riêng nhưng giữ chung business state/data contract.
- Runtime profiling và physical-device evidence phải được ghi riêng; source/CSS review và CI không thay thế nghiệm thu thiết bị.

**Trạng thái:** Đây là contract và acceptance plan được bổ sung theo quyết định owner; chưa tuyên bố các gate đã pass.

## 14. PCR-01 / ED integration update — 2026-12-12

### Shared foundations now used by Hamper
- `MotionCascade`: progressive top-to-bottom reveal for Library, Builder, builder layout and product detail content. Cadence comes from shared short/medium/long stagger tokens; conserve mode shortens cadence; reduced-motion disables the cascade.
- `MotionSheet`: owns sheet enter/exit lifecycle and now composes the shared floating Surface.
- `MotionButton`: all Hamper feature actions use the shared interaction feedback contract; no native feature buttons remain in the audited Hamper views.
- `Icon`: feature glyphs use the shared icon renderer and sizing/stroke semantics.
- `Surface`: saved-library cards and product cards use raised Surface; archive/switch confirmation uses floating Surface; sheets use floating Surface.
- `useModalFocus`: confirmation and sheet flows retain focus trapping, Escape close and focus restoration.

### Ownership boundary
- Shared motion, interaction feedback, iconography, surface and elevation belong to the shared design/runtime foundation.
- Hamper CSS remains responsible for feature-specific geometry, responsive layout, content density and domain-specific visual composition.
- Do not replace all feature CSS with generic primitives. Only migrate visual effects when the shared primitive provides the same semantics and runtime parity.
- Remaining audit: typography role-by-role, local surface/background/gradient/shadow inventory, CSS selector/import ownership and mobile/tablet/desktop visual parity.

### Archive lifecycle
- `archive_tet_hamper(...)` soft-archives using expected revision and idempotency request ID.
- UI requires explicit confirmation; archive is disabled offline.
- Successful archive updates local cache immediately; the deferred database trigger broadcasts the archived revision to other devices.
- Historical rows/items are retained; archived Hamper is removed from active Library and detail cache.

### Acceptance state
- [x] App-scoped shared cache and employee-scoped Working State.
- [x] Full snapshot bootstrap/recovery contract; old list/detail read RPCs dropped.
- [x] Full committed-state Broadcast payload with bounded fallback.
- [x] Revision-safe soft archive mutation and confirmation UI.
- [x] Shared motion, interaction, icon and surface source integration.
- [ ] Forced IndexedDB failure through the actual authenticated account-switch flow.
- [ ] Exact-head CI PASS after the latest source and workflow changes.
- [ ] Authenticated two-device and multi-tab runtime evidence.
- [ ] Real-device responsive, accessibility and visual parity acceptance.

- Security boundary: DEV xác nhận public archive RPC là SECURITY INVOKER; private implementation mới là SECURITY DEFINER và không cấp EXECUTE cho anon. Security Advisor không còn cảnh báo SECURITY DEFINER trên public archive RPC.
- Security Advisor DEV: private.tet_hamper_mutations RLS-enabled/no-policy is intentional deny-by-default; public.account_directory_revision no-policy is unrelated. Project-level leaked-password protection remains disabled and was not changed in this feature migration.

- Deployment boundary: mỗi cửa hàng là một App deployment độc lập với cấu hình và data environment riêng (Supabase project/Cloudflare environment riêng khi clone triển khai). Không tạo tenant/SITE dimension dùng chung trong một project.
- Supabase chỉ xác thực identity/session hợp lệ và bảo vệ ranh giới dữ liệu của App; không triển khai role/feature authorization cho Hamper. Quyền thao tác nghiệp vụ do Frontend/Experience layer quyết định.


## 15. MIG-01 — DEV migration history alignment (2026-12-12)

The live Supabase DEV migration ledger records the following four applied versions:

- `20261212121643_tet_hamper_full_snapshot_sync`
- `20261212121728_tet_hamper_remove_legacy_read_rpcs`
- `20261212122222_tet_hamper_archive_mutation`
- `20261212123921_tet_hamper_archive_security_boundary`

The repository migration filenames have been renamed to those exact versions. SQL bodies are preserved unchanged. This is a repository filename/history alignment only: it does not execute SQL, modify `supabase_migrations.schema_migrations`, or change the database schema.

CI runs `scripts/test-seasonal-tet-data.mjs` through `npm run preflight`; its explicit migration file reads now fail if these canonical files are absent. The current `.github/workflows/ci.yml` contains no Supabase CLI setup, `db push`, migration apply, or Production database credentials. Database migrations therefore remain a separately controlled operation and are not auto-applied by this CI workflow.

**Safety boundary:** DEV history was inspected read-only. No migration was re-run, no migration repair was issued, and Production was not accessed or modified during this reconciliation.


## 16. P3 — Seasonal Shared Derived Cache

### Ownership decision
- Data Platform Shared Local Cache remains the authoritative committed source.
- Seasonal owns one app/session-scoped normalization and row-reconciliation layer for Seasonal consumers.
- Hamper consumes Seasonal normalized rows and retains its independent Hamper Feature Cache, price parser, price baseline and employee Working State.
- Tết catalog and Hamper Kit are future consumers only; P3 does not introduce their business schemas or screens.
- No Cloudflare or Supabase resource is added for catalog rows.

### Implemented source path
`ton-gia → Seasonal Shared Derived Cache → Hamper Feature Cache → Hamper workspace`

The Seasonal cache stores one normalized row per non-empty source row. It preserves duplicates and source order. Current multiplicity determines row identity: one GOLDCODE row uses GOLDCODE; multiple rows require a unique GOLDCODE + BARCODE; repeated/blank pairs remain ambiguous.

### Identity and reconciliation
The processor compares release ID, snapshot date, exact Shared Cache commit identity, source schema version and processor version. Same release/date with a changed commit ID is a new input. Same processed identity skips parsing and row writes.

A single IndexedDB transaction:
- inserts new row IDs;
- updates rows whose normalized fingerprint changed;
- deletes row IDs no longer present;
- writes metadata and verifies row/meta read-back.

A parse, validation, older-source or transaction failure does not replace the last-known-good Seasonal cache. Hamper's own Feature Cache and Working State remain independent.

### Lifecycle
- Seasonal source processing starts from authenticated App runtime, independently of the route.
- Reconciliation uses Shared Cache commit invalidations, explicit feature-entry requests, startup, visibility/pageshow, online recovery and bounded retry.
- No periodic polling or Cloud/API discovery is used for local cache recovery.
- Events are invalidation hints and carry source identity only; consumers reread IndexedDB.

### P3 status
- [x] Seasonal normalized row contract and conditional row identity.
- [x] Local IndexedDB derived cache with incremental row reconciliation and read-back verification.
- [x] Hamper projection consumes Seasonal rows rather than parsing the source dataset itself.
- [x] Seasonal processing is owned by authenticated App runtime.
- [x] P2 pending-mutation validator no longer rejects duplicate GOLDCODE lines.
- [x] Exact-head mainline CI #3625 and browser regression suite.
- [x] Fresh-install (HAM-12), two-tab invalidation (HAM-13), same-release/new-commit (HAM-10), eventless feature-entry recovery (HAM-14), and independent Working State lifecycle coverage.
- [x] P4 observability and Home indicator reconciliation are merged and covered by the Home status browser suite.

Seasonal Shared Derived Cache không thêm Supabase migration/API/Realtime. P2 saved-Hamper migration đã được áp dụng trên DEV; không có Production migration hoặc deployment trong workstream này.


## 17. P4 — Observability and Home status ownership

- Home's Shared Cache indicator reads the five expected dataset records from the existing Shared Local Cache. It reports empty, partial, ready, mixed-release or unavailable; it does not use legacy module-snapshot state.
- The existing legacy module snapshot cache remains the input for business-notice calculation only. Its messaging is now explicitly scoped to module notice data.
- Seasonal processor health is persisted separately in `retailos-seasonal-diagnostics`, not in the catalog metadata/row transaction.
- Diagnostics include processor version, source release/date/commit, attempt/success timestamps, row count, row-level added/updated/removed/unchanged counts, consecutive failures and a sanitized error code/message.
- Processor failure keeps the last-known-good Seasonal catalog. Home distinguishes `degraded` (old catalog retained) from `error` (no usable catalog).
- Home compares the Seasonal metadata source release/date/commit against the current `ton-gia` record. A same-release/date but newer commit marks Seasonal as stale until its projection is rebuilt.
- Home refreshes from Shared Cache commit, Seasonal derived-cache and processor-status events, plus pageshow/visibility/online lifecycle. No timer/polling or cloud request is added.
- Diagnostics persistence is best-effort and cannot block catalog commit.

### Temporary basket ownership boundary (follow-on scope)

- A finalized Hamper remains store-shared across employees under the existing shared-basket contract.
- An unfinalized temporary basket is employee-scoped: it may synchronize between devices of the same employee, but must not be visible or broadcast to other employees.
- Do not reuse the store-wide finalized-Hamper Realtime audience for temporary state. Its persistence, authorization/RLS and notification channel must be designed separately and remain small/event-driven.
- This is an explicit ownership constraint for the next temporary-basket implementation scope; P3 Derived Cache and this P4 status work do not create a temporary-session table or consume Supabase Realtime quota.

### P4 acceptance
- [x] Home source and Seasonal status hooks plus local diagnostics store.
- [x] Home statusline no longer derives Shared Cache status from legacy module cache.
- [x] Pure status rules cover empty/partial/ready/mixed and Seasonal ready/degraded/error.
- [x] Browser integration covers commit events and processor status events.
- [x] Exact-head mainline CI #3625 and Home status browser acceptance.
- [x] Reload/restore and diagnostics-retention acceptance.


## 18. P6 — Hamper Snapshot Sync audit

P6 đã rà soát toàn bộ đường đi `Snapshot → Data Platform Shared Local Cache → Seasonal Shared Derived Cache → Hamper Feature Cache → active workspace`. Kết quả source audit, lịch sử nguyên nhân code-level, regression coverage và acceptance còn mở được ghi tại [P6 — Hamper Snapshot Sync Audit](./P6_HAMPER_SYNC_AUDIT.md).

- Source audit trên main: PASS; không phát hiện blocker code mới cần sửa.
- CI #3625: PASS; cấu hình `test:data-platform` chạy Hamper local-cache, Seasonal cache, account-switch và Home status browser suites.
- Cùng release/date nhưng Shared Cache commit identity thay đổi phải kích hoạt reconciliation; cùng processed identity phải bỏ qua parse/ghi thừa.
- Duplicate GOLDCODE được giữ thành các source row độc lập; row collision không đủ định danh phải fail-closed.
- P6 không dùng Supabase Realtime cho catalog snapshot và không triển khai đồng bộ giỏ tạm. Working State hiện vẫn employee-scoped/local; nếu đồng bộ tạm giữa thiết bị sau này, audience phải giới hạn cùng nhân viên.
- Chưa đóng incident day-11/day-13 ở cấp thiết bị cho đến khi đối chiếu exact source snapshots và metadata trên thiết bị gặp lỗi, sau đó chạy authenticated offline/reconnect acceptance.

## 19. UI/UX follow-on planning boundary

Không thực hiện redesign UI/UX trong P6. Khi mở workstream ED/PCR-01 tiếp theo, áp dụng mặc định:

1. Business rules, domain state, validation, persistence, calculations và data contracts dùng chung giữa Desktop và Mobile.
2. Chỉ tách platform presentation khi yêu cầu Desktop/Mobile được nêu rõ và có lý do từ capability hoặc ngữ cảnh thao tác.
3. Nếu không nêu khác biệt platform, giữ cùng workflow và semantics; responsive composition chỉ điều chỉnh bố cục, mật độ, vị trí vùng thao tác và cách trình bày theo kích thước màn hình.
4. Tablet được đánh giá theo kích thước/capability thực tế; không tự động xem là desktop thu nhỏ hoặc mobile phóng lớn.
5. ED chịu trách nhiệm xác định journey, context và platform composition; PCR-01 ràng buộc continuity khi dữ liệu thay đổi. Hai chuẩn không chuyển business logic sang Presentation/Data Platform.

Đây là planning boundary, không phải thiết kế hoặc nghiệm thu UI mới. Chi tiết sẽ được xử lý trong ED/PCR-01 workstream riêng.
