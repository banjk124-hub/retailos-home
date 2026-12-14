# RETAILOS — PROGRESSIVE CONTENT REVEAL

**Application Experience Standard**

- **Standard ID:** PCR-01
- **Version:** 1.2
- **Status:** Baseline Standard
- **Scope:** Toàn bộ RetailOS PWA
- **Applies to:** Home, Dashboard, Modules, Data Views, Charts, Notifications, Overlays và các vùng nội dung động.

---

## 1. Mục đích

Progressive Content Reveal (PCR-01) là hợp đồng cấp ứng dụng bảo đảm dữ liệu và kết quả nghiệp vụ được đưa vào UI/UX đúng thời điểm, đúng trạng thái và không phá vỡ trải nghiệm do ED thiết kế.

PCR-01 quản lý **data/business clock**: dữ liệu đã sẵn sàng hay chưa, có hợp lệ và đã commit hay chưa, nội dung nào được phép cập nhật, nội dung cũ nào phải được giữ và hậu quả nghiệp vụ nào cần được phản ánh. PCR-01 không sở hữu toàn bộ UI Motion, không chọn Page/Tab/View/Overlay navigation, không chỉ định một motion engine và không buộc ED chờ dữ liệu.

ED quản lý **experience/interaction clock**: khi Page, Tab, View, Overlay hoặc component state thay đổi, choreography bắt đầu từ trigger tương ứng và chạy theo timeline đã thiết kế. Timeline này mặc định không chờ Snapshot refresh, Feature computation hoặc dữ liệu đến. Hai clock có thể chạy đồng thời.

Thay vì hiển thị màn hình trống, spinner hoặc loading overlay cho xử lý nền, RetailOS phải tổ chức nội dung có sẵn và nội dung đến sau theo trạng thái thật, trong khi các chuyển cảnh và phản hồi tương tác đã được ED định nghĩa vẫn diễn ra đúng trigger.

Mục tiêu:

1. Bảo đảm UI chỉ trình bày dữ liệu đã có nguồn gốc, hợp lệ và đúng trạng thái nghiệp vụ.
2. Không trì hoãn trải nghiệm/navigation motion của ED để chờ data readiness.
3. Duy trì last-known-good content và Working State trong lúc xử lý nền.
4. Cho phép nội dung nghiệp vụ được cập nhật độc lập, cục bộ và đúng thời điểm.
5. Không biến Snapshot/Feature Cache processing thành một user journey hoặc một loại UI status.

**Nguyên tắc cốt lõi:**

> ED quyết định trải nghiệm bắt đầu chuyển động khi nào; PCR-01 bảo đảm dữ liệu xuất hiện khi nào và trong trạng thái nào.

PCR-01 là hợp đồng data-to-experience continuity, không phải ED, không phải motion engine và không phải giải pháp thay thế cho tối ưu hiệu năng.

## 2. Các nguyên tắc bắt buộc

### PCR-01 — Content Before Waiting

- Nội dung đã có trong Local Cache phải được hiển thị ngay.
- Không trì hoãn dữ liệu sẵn có chỉ để tạo animation.
- Không sử dụng loading overlay toàn màn hình trong luồng thao tác thông thường.
- Không yêu cầu người dùng chủ động cập nhật dữ liệu.
- Khi có dữ liệu cũ hợp lệ, tiếp tục hiển thị dữ liệu đó trong lúc dữ liệu mới được xử lý.
- Nếu chưa có cache hợp lệ (ví dụ lần cài đặt đầu tiên), phải thể hiện trung thực trạng thái bootstrap và cung cấp nội dung khả dụng; không giả vờ dữ liệu đã sẵn sàng hoặc dùng animation để che lỗi.

### PCR-02 — Progressive Appearance

Nội dung phải được tổ chức thành các nhóm có thứ tự xuất hiện hợp lý.

Ví dụ:
- Navigation và cấu trúc màn hình.
- KPI và các thẻ thông tin.
- Biểu đồ và vùng dữ liệu trực quan.
- Thông báo và hoạt động gần đây.
- Các khu vực thông tin bổ trợ.

Không bắt buộc mọi màn hình phải tuân theo cùng một thứ tự. Thứ tự phải dựa trên mức độ quan trọng của nội dung và hành vi sử dụng thực tế.

### PCR-03 — Data-Driven Animation

Animation phải phản ánh trạng thái hoặc giá trị dữ liệu thật.

Ví dụ:
- KPI xuất hiện cùng giá trị đã được tính toán.
- Bar Chart tăng từ đáy đến giá trị thực.
- Line Chart được vẽ theo chuỗi điểm dữ liệu.
- Notification xuất hiện khi có thông báo hợp lệ.
- Dữ liệu mới được chuyển tiếp từ giá trị cũ sang giá trị mới.

Không tạo hiệu ứng khiến người dùng hiểu nhầm dữ liệu đã sẵn sàng khi thực tế chưa có.

### PCR-04 — Non-Blocking Interaction

- Không khóa toàn bộ màn hình vì một vùng dữ liệu đang tính toán.
- Những khu vực đã sẵn sàng phải sử dụng được ngay.
- Animation không được cản trở thao tác cảm ứng, cuộn, điều hướng hoặc nhập liệu.
- Không đặt animation quan trọng trong luồng thao tác cần phản hồi tức thời.

### PCR-05 — Continuity

- Không làm trống toàn bộ màn hình khi dữ liệu được cập nhật.
- Không reset toàn bộ animation/trạng thái trải nghiệm khi chỉ một phần dữ liệu thay đổi.
- Không để Snapshot mới ghi đè Working State của người dùng.
- Khi cập nhật thất bại, giữ nguyên nội dung cũ hợp lệ.
- Chỉ cập nhật những vùng thực sự bị ảnh hưởng.

### PCR-06 — Independent Experience and Data Clocks

- Page/Tab/View/Overlay transitions start from their accepted navigation or presentation trigger according to the ED timeline; they do not wait for Snapshot refresh or Feature Cache preparation.
- Component interaction feedback starts from the relevant input/action trigger; it does not wait for data delivery unless the feedback specifically represents the result of that business operation.
- Data-backed values, rows, charts and business states may be revealed or replaced only when the owning Feature has valid, committed output.
- The experience timeline may establish structure, hierarchy, navigation, controls and honest empty/partial states while data work continues.
- If data arrives during a transition, it may join the current choreography only if identity, validity and layout stability are preserved. Otherwise it updates locally after the transition; never restart the whole Page transition merely because data arrived.
- A data commit is not by itself a user-facing event. Do not show generic update success, badge, toast or animation solely because background processing completed.
- Neither clock may claim the other's completion: Page motion does not imply data readiness; data commit does not imply the employee has seen or acknowledged the content.

## 3. Quy chuẩn trình tự hiển thị

Một màn hình có thể sử dụng các giai đoạn sau:

| Phase | Nội dung | Hành vi |
|---|---|---|
| P0 — Structure | Khung màn hình, Navigation | Xuất hiện trước |
| P1 — Primary | KPI, thông tin chính | Reveal tuần tự |
| P2 — Visualization | Charts, Graphs | Vẽ theo dữ liệu |
| P3 — Secondary | Notifications, Activity | Xuất hiện theo thứ tự ưu tiên |
| P4 — Supporting | Nội dung bổ trợ | Hoàn thiện sau cùng |

Các Phase là mô hình tổ chức nội dung trong một View, không phải chuỗi bắt buộc phải chờ nhau. Chúng không phải timeline điều hướng của ED.

**Quy tắc:** Page/Tab/View/Overlay transition của ED bắt đầu theo trigger riêng, dù data có hay chưa. Nếu dữ liệu của P2 đã sẵn sàng trước P1, hệ thống không được giữ P2 lại một cách vô lý. Nếu chưa có dữ liệu, phải giữ đúng trạng thái empty/partial/unavailable. Không tạo độ trễ giả hoặc dữ liệu giả để khớp animation.

## 4. Quy chuẩn animation theo loại nội dung

### 4.1. Cards và KPI

- Reveal theo nhóm hoặc theo thứ tự ưu tiên.
- Ưu tiên Fade + Translate nhẹ.
- Có thể sử dụng Stagger Animation (các phần tử xuất hiện lệch thời điểm).
- Giá trị số có thể Count Up khi phù hợp.
- Không Count Up lại mỗi lần component render.
- Không để card nhấp nháy hoặc thay đổi kích thước liên tục.

### 4.2. Charts và Data Visualization

Biểu đồ phải có animation phù hợp với bản chất dữ liệu.

**Line Chart**
- Trục và nhãn xuất hiện trước hoặc đồng thời.
- Đường biểu diễn được vẽ theo chiều thời gian.
- Các điểm dữ liệu và vùng nhấn mạnh xuất hiện có kiểm soát.

**Bar Chart**
- Các cột tăng từ baseline đến giá trị thực.
- Có thể xuất hiện theo nhóm hoặc theo thứ tự dữ liệu.
- Không thay đổi tỷ lệ trục tùy tiện trong lúc animation.

**Area Chart**
- Đường biểu diễn và vùng diện tích được hình thành đồng bộ.
- Tránh hiệu ứng gây hiểu nhầm xu hướng.

**Các quy tắc chung**
- Không animate lại toàn bộ biểu đồ khi chỉ một điểm dữ liệu thay đổi.
- Phải bảo toàn tính chính xác của dữ liệu và tỷ lệ biểu diễn.
- Animation phải nhẹ, không gây giật trên thiết bị tầm trung.

### 4.3. Notifications và Activity

- Xuất hiện theo mức độ ưu tiên.
- Nội dung quan trọng không bị chôn dưới các hiệu ứng trang trí.
- Thông báo mới phải được phân biệt với thông báo đang tồn tại.
- Không phát lại toàn bộ danh sách chỉ vì có một thông báo mới.

### 4.4. Data Updates — Silent Background Processing

Đồng bộ Snapshot, kiểm tra phiên bản, tải dữ liệu, xác minh, ghi Shared Cache, phát hiện dependency, tính toán và ghi Feature Cache đều là **công việc nền nội bộ**. Đây không phải một user journey và không phải một trạng thái giao diện.

Bắt buộc:
- Không hiển thị thông báo "có dữ liệu mới", "đang cập nhật", "đã cập nhật", update badge, toast, banner, progress bar, spinner, skeleton hoặc loading overlay chỉ vì Snapshot đang tải hay feature đang tính toán.
- Không yêu cầu nhân viên xác nhận, bấm đồng bộ, chờ hoàn tất hoặc theo dõi tiến độ kỹ thuật.
- Không làm thay đổi navigation, dock, module availability hoặc trạng thái thao tác đang diễn ra chỉ vì data pipeline đang chạy.
- Nội dung hiện có tiếp tục hoạt động từ last-known-good Shared Cache/Feature Cache trong lúc xử lý.
- Tải và xác minh dữ liệu mới ở vùng staging; chỉ thay thế cache đang hoạt động khi output đã hoàn chỉnh và hợp lệ.
- Feature nào hoàn thành thì có thể cập nhật cache riêng của feature đó; không chờ mọi feature khác hoàn thành và không reset các vùng không bị ảnh hưởng.
- Khi output mới được commit, UI đọc phiên bản cache mới ở lần render/đọc dữ liệu phù hợp. Không phát animation hoặc thông báo chỉ để báo rằng background computation đã xong.
- Nếu chưa có cache lần đầu, render cấu trúc và trạng thái nghiệp vụ khả dụng (ví dụ empty state đúng nghĩa); không giả lập dữ liệu, không che bằng spinner. Chỉ hiển thị trạng thái thiếu dữ liệu nếu nó có ý nghĩa nghiệp vụ trực tiếp và cần thiết để nhân viên thực hiện đúng thao tác, không hiển thị tiến độ kỹ thuật.
- Lỗi pipeline được ghi nhận qua diagnostics/telemetry và retry policy. Chỉ đưa ra cảnh báo UI khi lỗi làm cho một thao tác nghiệp vụ cụ thể không thể thực hiện an toàn/đúng; cảnh báo phải mô tả tác động nghiệp vụ, không phơi bày chi tiết đồng bộ nội bộ.

**Ranh giới:** PCR-01 quản lý tính đúng đắn, continuity và thời điểm nội dung data-backed được phép cập nhật. ED quản lý navigation/interaction choreography và có thể bắt đầu trước khi dữ liệu sẵn sàng. PCR-01 không biến background data lifecycle thành tính năng hiển thị trạng thái. Các chỉ báo tiến độ chỉ được phép cho tác vụ do nhân viên chủ động khởi tạo và đang trực tiếp chờ kết quả; không áp dụng cho Snapshot refresh hoặc Feature Cache preparation.

## 5. Runtime và Performance Requirements

PCR-01 đặt ràng buộc về tính đúng, continuity và non-blocking; lựa chọn motion engine thuộc ED và được đánh giá theo hiệu năng thực tế.

### 5.1. Rendering và engine boundary

- Chỉ render/reveal dữ liệu nghiệp vụ đã có nguồn hợp lệ và được Feature xác nhận.
- Chỉ cập nhật những vùng thực sự bị ảnh hưởng; không remount/reset toàn bộ Page chỉ vì một output thay đổi.
- `transform` và `opacity` thường hữu ích cho motion compositor-friendly, nhưng không phải lựa chọn bắt buộc cho mọi hiệu ứng.
- ED có thể sử dụng CSS, WAAPI, Motion, GSAP, SVG, Canvas, WebGL hoặc kết hợp chúng. PCR-01 không chọn hoặc cấm một engine cụ thể.
- Hiệu ứng không được làm sai lệch giá trị, xu hướng, đơn vị, độ chính xác hay trạng thái dữ liệu.
- Bảo vệ Scanner, Camera Preview, typing, scrolling và các luồng tương tác thời gian thực.

### 5.2. ED engine lifecycle boundary

PCR-01 không sở hữu animation lifecycle. Khi ED chọn animate data-backed content, engine do ED/Feature chỉ định phải quản lý:

- Start và completion.
- Cancellation, interruption, reverse/settle.
- Cleanup khi component/surface bị tháo hoặc không còn hợp lệ.
- Reduced Motion và fallback.

PCR-01 chỉ yêu cầu lifecycle motion không được làm sai dữ liệu, cản trở thao tác, trì hoãn output hợp lệ hoặc giữ trạng thái hiển thị không còn đúng. Chi tiết engine lifecycle thuộc [ED EXPERIENCE ENGINE](../experience-design/EXPERIENCE-ENGINE.md).

### 5.3. Resource Management boundary

- Engine phải dừng timer/loop khi effect hoàn tất, surface bị ẩn/tháo hoặc không còn ý nghĩa.
- Không để data processing chờ animation loop hoặc giữ dữ liệu cũ vì engine chưa kết thúc.
- Không áp đặt CSS là lựa chọn mặc định hoặc cấm JavaScript-driven timeline. ED chọn engine theo yêu cầu điều khiển, lifecycle, khối lượng phần tử, CPU/GPU, memory, bundle và khả năng fallback.
- Với biểu đồ/visualization lớn, ED lựa chọn SVG, Canvas, WebGL hoặc phương án phù hợp với khối lượng dữ liệu và độ chính xác cần giữ.

## 6. Reduced Motion và Accessibility

Mọi motion dùng để reveal hoặc cập nhật data-backed content phải tôn trọng `prefers-reduced-motion`. ED/engine sở hữu cách triển khai và fallback; PCR-01 yêu cầu thông tin và trạng thái nghiệp vụ vẫn đầy đủ, chính xác khi giảm hoặc tắt chuyển động.

Khi người dùng bật chế độ giảm chuyển động:

- Giảm hoặc loại bỏ chuyển động không cần thiết.
- Giữ nguyên thứ tự ưu tiên nội dung.
- Không làm chậm thời điểm hiển thị dữ liệu.
- Không làm mất thông tin hoặc trạng thái.
- Không thay animation bằng loading spinner.

Animation là phương tiện trình bày, không phải điều kiện để người dùng tiếp cận thông tin.

## 7. Những điều bị cấm

1. Dùng loading overlay toàn màn hình cho tác vụ cập nhật dữ liệu nền thông thường.
2. Giữ nội dung đã sẵn sàng nhưng cố tình chờ animation.
3. Animate toàn bộ màn hình khi chỉ một thành phần thay đổi.
4. Dùng animation giả để che giấu lỗi tải hoặc lỗi tính toán.
5. Khóa thao tác người dùng trong lúc reveal.
6. Tạo hiệu ứng gây sai lệch giá trị hoặc xu hướng dữ liệu.
7. Sử dụng quá nhiều stagger khiến giao diện chậm chạp.
8. Chạy lại animation vô cớ khi component render lại.
9. Để animation ảnh hưởng đến Scanner, Camera hoặc các luồng cần phản hồi tức thời.
10. Tạo một engine mới trùng lặp cùng một trách nhiệm/lifecycle đã có mà không có lý do và ranh giới rõ ràng. Engine riêng theo feature hoặc phối hợp nhiều engine được phép khi ED chứng minh nhu cầu; không được để nhiều engine cùng điều khiển một element/property ngoài handoff có chủ đích.

## 8. Integration với RetailOS Design System và Presentation System

PCR không phải một Design System độc lập.

PCR-01 phối hợp với các nền tảng hiện có nhưng không áp đặt một engine duy nhất:

- DS cung cấp semantic tokens/typography/color khi phù hợp; feature có thể bổ sung ngôn ngữ thị giác riêng theo governance.
- PS cung cấp presentation grammar và shell contracts; không bắt buộc mọi feature dùng cùng composition.
- Journey/Shell quản lý destination transaction, Page lifecycle và safe exit.
- ED quyết định motion intent, trigger, timeline, element choreography và engine(s) cho từng experience.
- Feature sở hữu business output, state và Working State.

PCR-01 chỉ bảo đảm dữ liệu được trình bày đúng, không can thiệp vào engine hoặc điều phối motion của ED. Feature-local engine không phải bản sao của DS/PS; chỉ tránh duplicate cùng một trách nhiệm kỹ thuật khi không cần thiết.

## 9. Acceptance Criteria — Tiêu chí nghiệm thu

Một triển khai chỉ được xem là đạt PCR khi đáp ứng:

| ID | Tiêu chí nghiệm thu |
|---|---|
| AC-01 | Màn hình có cache hợp lệ hiển thị nội dung ngay |
| AC-02 | Không có loading overlay toàn màn hình trong luồng thông thường |
| AC-03 | Nội dung được reveal theo thứ tự có chủ đích |
| AC-04 | Chart animation phản ánh dữ liệu thật |
| AC-05 | Người dùng vẫn tương tác được trong lúc reveal |
| AC-06 | Snapshot mới không làm mất Working State |
| AC-07 | Cập nhật cục bộ không reset toàn bộ màn hình |
| AC-08 | Lỗi cập nhật không làm mất dữ liệu cũ hợp lệ |
| AC-09 | Không gây suy giảm đáng kể Runtime Performance |
| AC-10 | Hoạt động đúng với Reduced Motion |
| AC-11 | Không phát sinh animation trùng lặp hoặc rò rỉ lifecycle |
| AC-12 | Giao diện phù hợp cả Mobile và Desktop |
| AC-13 | Snapshot sync và data computation chạy ngầm, không tạo update/loading UI |
| AC-14 | Cache hợp lệ tiếp tục được sử dụng trong lúc refresh/recompute; output chỉ thay thế khi hoàn chỉnh |
| AC-15 | Feature output được cập nhật độc lập; không chờ toàn bộ pipeline hoặc reset vùng không liên quan |
| AC-16 | Không yêu cầu nhân viên thao tác/acknowledge tiến trình dữ liệu; diagnostics tách khỏi UI vận hành |
| AC-17 | Chỉ cảnh báo UI khi có ảnh hưởng nghiệp vụ cần hành động; không phơi bày lỗi kỹ thuật pipeline |
| AC-18 | Page/Tab/View/Overlay transition của ED bắt đầu theo trigger và không chờ data readiness |
| AC-19 | Data-backed content chỉ hiển thị/cập nhật sau khi output hợp lệ được commit và Feature reconciliation hoàn tất |
| AC-20 | Data đến trong lúc transition không làm replay toàn bộ Page; chỉ join timeline khi giữ được identity/layout/continuity |
| AC-21 | Không có generic update animation/toast/badge chỉ vì background computation hoàn tất |
| AC-22 | PCR-01 không bắt buộc CSS, không quy định một motion engine và không giới hạn engine riêng của feature |

Việc nghiệm thu phải kiểm tra trên Runtime thực tế, không chỉ dựa trên việc animation hiển thị đúng trong ảnh hoặc bản thiết kế.

## 10. Quy trình áp dụng trong mọi công việc tương lai

Trước khi triển khai một màn hình, module hoặc component có nội dung động, phải xem xét:

1. Nội dung nào có thể hiển thị ngay từ Local Cache?
2. Nội dung nào cần tính toán hoặc xử lý?
3. Các vùng nội dung nên xuất hiện theo thứ tự nào?
4. Data-backed content nào chỉ được phép xuất hiện sau valid commit và Feature reconciliation?
5. Có thể tiếp tục thao tác trong lúc nội dung hoàn thiện không?
6. Khi dữ liệu thay đổi, chỉ vùng nghiệp vụ nào cần cập nhật và Working State nào phải giữ?
7. Có ảnh hưởng đến hiệu năng, lifecycle hoặc các luồng tương tác khác không? ED sẽ định nghĩa choreography/engine riêng theo trigger và timeline.

Không cần áp dụng animation cho mọi component. Thành phần nào không cần chuyển động thì hiển thị trực tiếp.

Mọi triển khai mới hoặc chỉnh sửa có data-backed content phải được đối chiếu với PCR-01. Mọi Page/Tab/View/Overlay navigation và interaction choreography phải được thiết kế theo ED; hai tiêu chuẩn được kiểm tra song song nhưng không nhập làm một. Không dùng checklist lifecycle của PCR để thay thế checklist element/timeline/engine của ED.

Nếu một giải pháp không đáp ứng PCR-01, phải giải thích rõ ranh giới và phương án bảo toàn dữ liệu/continuity. Không được dùng PCR-01 làm lý do trì hoãn Page motion hoặc ép feature dùng một engine.

## Feature initialization applicability — ED/PCR-01 intake extension

PCR-01 is reviewed alongside ED when any new capability, workflow or materially changed user-facing experience is initialized. This ensures that the data/business-clock boundary is considered before the experience model is finalized; it does not turn PCR-01 into a universal UI checklist or change its ownership.

At intake, record whether the proposed capability:
- consumes existing or newly delivered data;
- derives business outputs or Feature Cache;
- has a last-known-good/offline state or active Working State;
- depends on valid commit/version/change signals;
- can change data-backed content while a Page, Tab, View or Overlay is active;
- needs a business-impact warning when an operation becomes unsafe or unavailable.

If the slice has no data-bearing behavior, record **PCR data continuity: not applicable for this slice** and continue with ED. Do not invent datasets, cache layers, sync behavior, loading/progress indicators or data-driven animation. If data is added later, reassess PCR-01 before that behavior is implemented.

This intake extension does not replace or reduce any existing PCR-01 principle, requirement, acceptance criterion or Feature data continuity contract. ED remains responsible for the complete experience, including page type, landing/arrival, navigation, both directions of transition, controls, interaction, feedback, visual expression and motion. PCR-01 remains responsible for data validity, timing, continuity and truthful data-backed presentation.


## 11. Định hướng dài hạn

PCR-01 hướng RetailOS đến data-to-experience:

- Last-known-good content thay vì blank/loading-first.
- Truthful business state thay vì giả lập readiness.
- Incremental localized update thay vì full refresh.
- Silent background processing thay vì employee-managed sync.
- Data-valid reveal thay vì reveal theo tiến độ kỹ thuật.

ED bổ sung experience/navigation/interaction motion theo trigger và timeline độc lập; không phải mọi data update đều cần animation.

**Kết luận:**

RetailOS phải luôn giữ nội dung hợp lệ đang có, không phơi bày pipeline nền và không để data arrival làm gián đoạn trải nghiệm. ED có thể chuyển trang, reveal cấu trúc và phản hồi thao tác theo timeline ngay khi trigger xảy ra; PCR-01 bảo đảm các giá trị nghiệp vụ chỉ xuất hiện/cập nhật khi thực sự hợp lệ.

PCR-01 là tiêu chuẩn data-to-experience cấp ứng dụng, phối hợp với ED nhưng không thay thế ED.

## Data Platform boundary clarification — 2026-12-09

PCR-01 governs presentation continuity when rendered data changes, whether the change comes from a background Snapshot refresh or an ordinary employee action. Examples include number count transitions, row-level replacement and chart transitions. PCR-01 does not require Data Platform to own Feature dependency scheduling, business recalculation or Feature Cache generation. Data Platform publishes verified Shared Cache changes and reliable event/version signals; each Feature and its Presentation decide what changes and how to render that transition. All background delivery/validation/cache work remains silent: no employee-facing sync, loading, progress, toast, badge, banner, spinner or wait state. A business warning is permitted only when a concrete operation becomes unsafe or unavailable and must describe the business impact.


## Feature data continuity contract — 2026-12-13

PCR-01 applies to the employee experience whether the affected Feature screen is currently mounted or not. This section adds a cross-cutting continuity rule; it does not transfer Feature business logic to Data Platform and does not turn PCR-01 into a universal scheduler.

### Route-independent feature processing

- While the authenticated RetailOS app runtime is active, a Feature's required data consumer must not depend on its route/page being mounted. The owning Feature starts and stops its own app/session-scoped consumer at the appropriate runtime boundary.
- After a committed Shared Cache change signal, the consumer re-reads the authoritative dataset through Shared Cache APIs. Events are invalidation/version hints, not data payloads or proof that a particular calculation is needed. While the app is active and visible, a low-cost local IndexedDB consistency sweep also detects a missed signal; it must not poll Cloud/API.
- The Feature compares the current identity of its complete relevant inputs—including a unique local Shared Cache commit identity, with legacy timestamp fallback—with the identity recorded alongside its last successfully committed Feature Cache. If the inputs and relevant calculation/schema version are unchanged, it reuses the existing output and performs no recalculation or redundant write.
- A changed input identity invalidates only affected Feature outputs. The Feature computes them in the background and commits the complete valid output together with its processed-input identity. The processed marker must never advance before the output is durably committed. Repeating the same input must be safe (idempotent).
- At authenticated app startup/recovery, each Feature reconciles its current source-input identity with its persisted processed-input identity. It processes only missing or changed inputs. Merely opening the app, revisiting a route, remounting a component or receiving a duplicate event must not trigger unconditional full recomputation.
- If computation or persistence fails, retain the last-known-good Feature Cache and its prior processed marker; retry through the Feature's bounded/recoverable policy. A partially computed result must not be presented as current.

### Closed screen versus active screen

- **Feature screen not open:** its app-scoped consumer still prepares and persists the Feature Cache while the app runtime is active. When the employee enters the Feature, it reads the latest successfully processed cache immediately; screen entry is not the trigger for mandatory full recalculation.
- **Feature screen currently open:** after a valid Feature Cache commit, the active experience reconciles only the affected business state and UI regions. This includes values, counts, labels/text, row content, button availability/enabled state, validation, selection constraints and actionable business alerts—not only charts or decorative animation.
- Updates must preserve the employee's active journey and Working State. Do not reset a screen, discard a draft, silently rewrite an employee-entered value or replay unrelated UI. If new source truth makes an in-progress action invalid (for example, available stock changes from 2 to 1 while a pick quantity is being edited), show the new availability and resolve the resulting business constraint through the Feature's explicit rule and localized feedback. Do not silently mutate the employee's intent.
- Presentation updates must be driven by the Feature's authoritative state/selectors and PCR-01 continuity rules, not direct DOM mutation or ad hoc component listeners.

### Business-impact alerts

- A data change alone is not a reason to alert. The owning Feature evaluates whether the change affects this device's current task, selected entities, pending work or an operation the employee can/should act on.
- Alert only when there is a concrete business consequence that needs attention or changes what action is safe/available. Scope it to the affected entity and relevant task/device context; explain the consequence and next action in operational language.
- Deduplicate alerts by a stable business-event identity and maintain their lifecycle (active, acknowledged/resolved or no longer applicable). App startup, duplicate events and cache reconciliation must not replay the same alert as new.
- Technical refresh, cache preparation, retry and processing failures remain diagnostics. Surface them only when they create a concrete business limitation, and describe that limitation rather than the pipeline error.

### Execution boundary

A closed Feature screen is not the same as a closed PWA. Browsers may suspend or terminate page execution when the app is backgrounded or force-closed. Do not claim guaranteed processing after force-close; persist source/processed identities and recover on the next authenticated startup or foreground reconciliation. This limitation does not justify tying Feature processing to route mounting while the app runtime is active.
