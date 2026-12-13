# RETAILOS — PROGRESSIVE CONTENT REVEAL

**Application Experience Standard**

- **Standard ID:** PCR-01
- **Version:** 1.1
- **Status:** Baseline Standard
- **Scope:** Toàn bộ RetailOS PWA
- **Applies to:** Home, Dashboard, Modules, Data Views, Charts, Notifications, Overlays và các vùng nội dung động.

---

## 1. Mục đích

Progressive Content Reveal (PCR) là quy chuẩn trình bày nội dung theo tiến trình sẵn sàng của giao diện và dữ liệu.

Thay vì hiển thị một màn hình trống, spinner hoặc loading overlay trong lúc hệ thống xử lý, RetailOS phải tổ chức việc xuất hiện và cập nhật nội dung thành những chuyển động có chủ đích.

Mục tiêu:

1. Tạo cảm giác giao diện được hình thành tự nhiên và có trình tự.
2. Tận dụng animation để làm mềm những khoảng thời gian xử lý thực tế.
3. Không để người dùng phải chờ hoặc quản lý quá trình xử lý dữ liệu.
4. Duy trì khả năng thao tác trong suốt quá trình nội dung được hoàn thiện.
5. Tạo trải nghiệm nhất quán trên toàn bộ ứng dụng.

**Nguyên tắc cốt lõi:**

> Không trình bày quá trình máy tính đang bận. Hãy trình bày quá trình nội dung được hình thành.

PCR là quy chuẩn Presentation và Runtime Experience, không phải giải pháp thay thế cho tối ưu hiệu năng.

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
- Không reset toàn bộ animation khi chỉ một phần dữ liệu thay đổi.
- Không để Snapshot mới ghi đè Working State của người dùng.
- Khi cập nhật thất bại, giữ nguyên nội dung cũ hợp lệ.
- Chỉ cập nhật những vùng thực sự bị ảnh hưởng.

## 3. Quy chuẩn trình tự hiển thị

Một màn hình có thể sử dụng các giai đoạn sau:

| Phase | Nội dung | Hành vi |
|---|---|---|
| P0 — Structure | Khung màn hình, Navigation | Xuất hiện trước |
| P1 — Primary | KPI, thông tin chính | Reveal tuần tự |
| P2 — Visualization | Charts, Graphs | Vẽ theo dữ liệu |
| P3 — Secondary | Notifications, Activity | Xuất hiện theo thứ tự ưu tiên |
| P4 — Supporting | Nội dung bổ trợ | Hoàn thiện sau cùng |

Các Phase là mô hình tổ chức, không phải chuỗi bắt buộc phải chờ nhau.

**Quy tắc:** Nếu dữ liệu của P2 đã sẵn sàng trước P1, hệ thống không được giữ P2 lại một cách vô lý. Có thể tổ chức thứ tự animation theo trải nghiệm, nhưng không được tạo độ trễ giả làm ảnh hưởng hiệu suất cảm nhận.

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

**Ranh giới:** PCR-01 quản lý cách nội dung nghiệp vụ được trình bày. Nó không biến background data lifecycle thành tính năng hiển thị trạng thái. Các chỉ báo tiến độ chỉ được phép cho một tác vụ do nhân viên chủ động khởi tạo và đang trực tiếp chờ kết quả; không áp dụng cho Snapshot refresh hoặc feature cache preparation.

## 5. Runtime và Performance Requirements

PCR phải được thiết kế cùng với hiệu năng Runtime.

### 5.1. Rendering

- Ưu tiên `transform` và `opacity` cho chuyển động.
- Hạn chế animation gây layout recalculation liên tục.
- Không sử dụng animation nặng trên Main Thread.
- Không làm ảnh hưởng Scanner, Camera Preview hoặc các tác vụ tương tác thời gian thực.
- Chỉ render và cập nhật những vùng thực sự cần thiết.

### 5.2. Animation Lifecycle

Mỗi animation cần quản lý được:

- Start: thời điểm bắt đầu.
- Completion: thời điểm hoàn tất.
- Cancellation: khả năng hủy.
- Interruption: khả năng xử lý khi điều hướng hoặc dữ liệu thay đổi.
- Reduced Motion: hỗ trợ người dùng giảm chuyển động.

Không để animation cũ tiếp tục chạy khi component đã bị tháo khỏi giao diện hoặc không còn hợp lệ.

### 5.3. Resource Management

- Không tạo hàng loạt animation độc lập không cần thiết.
- Không tạo timer hoặc animation loop kéo dài nếu không còn nội dung cần xử lý.
- Hạn chế sử dụng JavaScript cho chuyển động có thể thực hiện bằng CSS hoặc SVG.
- Với biểu đồ lớn, lựa chọn Canvas hoặc phương án phù hợp với khối lượng dữ liệu.

## 6. Reduced Motion và Accessibility

PCR phải hỗ trợ `prefers-reduced-motion`.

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
10. Tạo một hệ thống animation riêng biệt trùng lặp với Design System và Presentation System hiện có.

## 8. Integration với RetailOS Design System và Presentation System

PCR không phải một Design System độc lập.

PCR phải sử dụng và tuân thủ:

- Design Tokens hiện có.
- Typography và Color System.
- Spacing và Layout Rules.
- Motion Tokens và Transition Coordinator.
- Component Architecture.
- Responsive Rules.
- Accessibility Rules.

Presentation System quản lý cách màn hình được trình bày.

Progressive Content Reveal bổ sung quy chuẩn về cách nội dung xuất hiện và được hoàn thiện theo tiến trình sẵn sàng.

Không tạo thêm stylesheet override hoặc một bộ motion framework song song nếu hệ thống hiện tại đã có năng lực tương ứng.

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

Việc nghiệm thu phải kiểm tra trên Runtime thực tế, không chỉ dựa trên việc animation hiển thị đúng trong ảnh hoặc bản thiết kế.

## 10. Quy trình áp dụng trong mọi công việc tương lai

Trước khi triển khai một màn hình, module hoặc component có nội dung động, phải xem xét:

1. Nội dung nào có thể hiển thị ngay từ Local Cache?
2. Nội dung nào cần tính toán hoặc xử lý?
3. Các vùng nội dung nên xuất hiện theo thứ tự nào?
4. Loại animation nào phản ánh đúng bản chất nội dung?
5. Có thể tiếp tục thao tác trong lúc nội dung hoàn thiện không?
6. Khi dữ liệu thay đổi, chỉ vùng nào cần cập nhật?
7. Có ảnh hưởng đến hiệu năng, lifecycle hoặc các luồng tương tác khác không?

Không cần áp dụng animation cho mọi component. Thành phần nào không cần chuyển động thì hiển thị trực tiếp.

Mọi triển khai mới, chỉnh sửa UI, Dashboard, Data Visualization và Runtime Presentation của RetailOS đều phải được đối chiếu với PCR-01.

Nếu một giải pháp không đáp ứng PCR-01, phải giải thích rõ lý do và đưa ra phương án phù hợp trước khi triển khai.

## 11. Định hướng dài hạn

Progressive Content Reveal hướng RetailOS đến trải nghiệm:

- Data-ready thay vì Loading-first.
- Content-driven thay vì Spinner-driven.
- Incremental Update thay vì Full Refresh.
- Non-blocking thay vì Waiting State.
- Meaningful Motion thay vì Decorative Animation.

**Kết luận:**

RetailOS phải tạo cảm giác mọi thứ luôn sẵn sàng để sử dụng. Khi hệ thống cần thời gian để tính toán, nội dung được hình thành một cách tự nhiên, có thứ tự và không làm gián đoạn công việc của người dùng.

Đây là tiêu chuẩn trải nghiệm cấp ứng dụng, không phải một hiệu ứng riêng của Home hoặc Dashboard.

## Data Platform boundary clarification — 2026-12-09

PCR-01 governs presentation continuity when rendered data changes, whether the change comes from a background Snapshot refresh or an ordinary employee action. Examples include number count transitions, row-level replacement and chart transitions. PCR-01 does not require Data Platform to own Feature dependency scheduling, business recalculation or Feature Cache generation. Data Platform publishes verified Shared Cache changes and reliable event/version signals; each Feature and its Presentation decide what changes and how to render that transition. All background delivery/validation/cache work remains silent: no employee-facing sync, loading, progress, toast, badge, banner, spinner or wait state. A business warning is permitted only when a concrete operation becomes unsafe or unavailable and must describe the business impact.


## Feature data continuity contract — 2026-12-13

PCR-01 applies to the employee experience whether the affected Feature screen is currently mounted or not. This section adds a cross-cutting continuity rule; it does not transfer Feature business logic to Data Platform and does not turn PCR-01 into a universal scheduler.

### Route-independent feature processing

- While the authenticated RetailOS app runtime is active, a Feature's required data consumer must not depend on its route/page being mounted. The owning Feature starts and stops its own app/session-scoped consumer at the appropriate runtime boundary.
- After a committed Shared Cache change signal, the consumer re-reads the authoritative dataset through Shared Cache APIs. Events are invalidation/version hints, not data payloads or proof that a particular calculation is needed. A missed signal is recovered at the next defined lifecycle boundary: consumer startup, explicit Feature entry, app foreground/pageshow or online recovery. The Feature entry requests reconciliation only for its declared source datasets; no periodic polling is used.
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
