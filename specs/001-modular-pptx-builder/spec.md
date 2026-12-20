# Feature Specification: Modular Corporate PowerPoint Builder

**Feature Branch**: `001-modular-pptx-builder`

**Created**: 2026-12-20

**Status**: Draft

**Input**: User description: "Công cụ web hỗ trợ thiết kế PowerPoint theo tiêu chuẩn báo cáo doanh nghiệp và phong cách mô-đun (modular): mỗi slide có 1 đại ý (Action Title) được chia thành 3–4 cấu phần (module) độc lập, mỗi cấu phần lắp ghép từ các thành phần có sẵn (văn bản/bullet, thẻ KPI, biểu đồ, bảng, hình ảnh, icon + nhãn). Hỗ trợ đa Brand Kit cấu hình màu, font tiếng Việt an toàn, logo, footer; lưu trên trình duyệt kèm xuất/nhập tệp dự án; xuất file PowerPoint (.pptx) native hoàn toàn để chỉnh sửa trực tiếp."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Tạo và thiết kế slide báo cáo theo mô-đun 3–4 cấu phần (Priority: P1)

Người dùng tạo một bộ báo cáo mới, thêm slide nội dung, nhập đại ý (`Action Title`), chọn một trong 6 bố cục chuẩn 3–4 cấu phần, và lắp ghép nội dung vào từng cấu phần bằng các thành phần có sẵn (văn bản/bullet, thẻ KPI, biểu đồ cột/đường/tròn, bảng gọn, hình ảnh, icon + nhãn). Giao diện xem trước hiển thị trực quan đúng tỷ lệ 16:9 và phản ánh ngay mọi thay đổi.

**Why this priority**: Đây là giá trị cốt lõi của công cụ — biến việc soạn slide báo cáo doanh nghiệp thành quy trình lắp ghép nhanh, chuẩn cấu trúc và nhất quán.

**Independent Test**: Có thể kiểm thử độc lập bằng cách tạo 1 slide, chọn bố cục 3 cột, điền Action Title và gắn lần lượt Thẻ KPI, Biểu đồ cột và Danh sách bullet vào 3 cấu phần; bản xem trước hiển thị đầy đủ, đúng bố cục và căn lề.

**Acceptance Scenarios**:

1. **Given** người dùng đang mở một dự án báo cáo mới, **When** người dùng thêm slide mới và chọn một trong 6 bố cục chuẩn (3 cột bằng nhau, 4 cột ngang, lưới 2×2, 1 chính trái + 2–3 phụ phải, 1 chính trên + 3 phụ dưới, luồng ngang 3–4 bước / timeline), **Then** slide hiển thị đúng số vùng cấu phần tương ứng với tỷ lệ lưới cân đối trên khung 16:9.
2. **Given** một slide đã chọn bố cục, **When** người dùng nhập tiêu đề chính (Action Title), tiêu đề phụ/ngữ cảnh và thêm các thành phần cơ bản (văn bản/bullet, thẻ KPI, biểu đồ, bảng, hình ảnh, icon + nhãn) vào từng cấu phần, **Then** bản xem trước cập nhật ngay nội dung, khoảng cách và phân cấp chữ theo chuẩn báo cáo doanh nghiệp.
3. **Given** một slide đã có dữ liệu trong các cấu phần, **When** người dùng kéo-thả để sắp xếp lại thứ tự cấu phần hoặc đổi thành phần bên trong cấu phần, **Then** vị trí và nội dung cập nhật chính xác mà không làm mất dữ liệu.
4. **Given** một slide có nội dung ở 3 hoặc 4 cấu phần, **When** người dùng chuyển đổi sang bố cục khác cùng số lượng cấu phần (ví dụ từ 3 cột sang 1 chính trái + 2 phụ phải), **Then** toàn bộ nội dung của các cấu phần được giữ nguyên và tự động co giãn vừa khung mới.

---

### User Story 2 - Xuất file PowerPoint (.pptx) chỉnh sửa trực tiếp (Priority: P1)

Người dùng xuất toàn bộ bộ báo cáo (hoặc slide đang thiết kế) thành tệp `.pptx` chuẩn doanh nghiệp. Khi mở tệp trong Microsoft PowerPoint, mọi đối tượng (văn bản, tiêu đề, khung/card, bảng dữ liệu, biểu đồ, icon/hình ảnh, footer) đều là đối tượng gốc (native) cho phép người dùng chỉnh sửa trực tiếp nội dung, màu sắc và số liệu biểu đồ.

**Why this priority**: Giá trị đầu ra bắt buộc của công cụ là tệp `.pptx` dùng được ngay trong quy trình báo cáo doanh nghiệp thực tế, không bị khóa cứng thành ảnh tĩnh.

**Independent Test**: Có thể kiểm thử độc lập bằng cách xuất 1 bộ gồm 2 slide có đủ 6 loại thành phần, mở tệp `.pptx` trong PowerPoint và xác nhận có thể sửa văn bản, chỉnh ô bảng và cập nhật số liệu biểu đồ trực tiếp mà không bị vỡ bố cục hay lỗi font tiếng Việt.

**Acceptance Scenarios**:

1. **Given** người dùng có ít nhất 1 slide đã hoàn thiện với văn bản tiếng Việt có dấu, hình khối, bảng và biểu đồ, **When** người dùng nhấn "Xuất PowerPoint (.pptx)", **Then** hệ thống tạo và tải xuống tệp `.pptx` tỷ lệ 16:9 hoàn chỉnh trong vài giây.
2. **Given** tệp `.pptx` được mở trong Microsoft PowerPoint, **When** người dùng nhấp vào tiêu đề, nội dung bullet, thẻ KPI, bảng hoặc biểu đồ, **Then** tất cả đều là đối tượng gốc có thể chỉnh sửa trực tiếp văn bản và dữ liệu.
3. **Given** bản xem trước trên ứng dụng có bố cục, màu sắc, phân cấp chữ và footer nhất định, **When** so sánh với slide trong tệp `.pptx` đã xuất, **Then** vị trí tương đối, màu sắc, font tiếng Việt và thông tin chân trang khớp chặt chẽ với bản xem trước.

---

### User Story 3 - Cấu hình và áp dụng đa Brand Kit (Priority: P2)

Người dùng tạo, chỉnh sửa và chuyển đổi giữa nhiều bộ nhận diện thương hiệu (Brand Kit) gồm bảng màu (màu chính, màu phụ, màu nhấn, màu nền/viền), font chữ tiếng Việt an toàn, logo doanh nghiệp, thông tin chân trang (nguồn dữ liệu, số trang, nhãn bảo mật). Khi chuyển Brand Kit, toàn bộ slide trong dự án tự động đồng bộ theo chuẩn mới.

**Why this priority**: Giúp doanh nghiệp và đội tư vấn giữ tính nhất quán thương hiệu trên mọi báo cáo mà không phải định dạng thủ công từng slide.

**Independent Test**: Có thể kiểm thử độc lập bằng cách tạo 2 Brand Kit có bảng màu, font chữ và logo khác nhau, sau đó chuyển đổi qua lại trên một dự án gồm nhiều slide và kiểm tra cả bản xem trước lẫn tệp `.pptx` xuất ra đều cập nhật đồng bộ.

**Acceptance Scenarios**:

1. **Given** người dùng mở mục quản lý Brand Kit, **When** người dùng tùy chỉnh màu chính, màu phụ, màu nhấn, chọn font tiếng Việt an toàn (ví dụ: Arial, Calibri, Segoe UI, Roboto hoặc Be Vietnam Pro), tải logo và nhập nội dung chân trang mặc định, **Then** Brand Kit được lưu và có thể chọn lại bất kỳ lúc nào.
2. **Given** một dự án đang có nhiều slide, **When** người dùng chuyển sang áp dụng một Brand Kit khác, **Then** toàn bộ slide trong dự án cập nhật ngay màu sắc, font chữ, logo và kiểu chân trang mà không làm mất nội dung.

---

### User Story 4 - Quản lý nhiều slide và lưu trữ cục bộ trên trình duyệt (Priority: P2)

Người dùng quản lý danh sách slide trong một bộ báo cáo (thêm, nhân bản, xóa, kéo-thả sắp xếp thứ tự), toàn bộ dữ liệu tự động được lưu trên trình duyệt và khôi phục nguyên vẹn khi mở lại. Ngoài ra, người dùng có thể xuất tệp dự án (JSON) để sao lưu hoặc chia sẻ, và nhập lại tệp dự án đó để tiếp tục chỉnh sửa.

**Why this priority**: Đảm bảo an toàn dữ liệu khi làm việc không cần tài khoản/máy chủ và hỗ trợ chia sẻ bản thiết kế giữa các máy tính.

**Independent Test**: Có thể kiểm thử độc lập bằng cách tạo dự án 3 slide, tải lại trang trình duyệt để xác nhận dữ liệu còn nguyên; sau đó xuất tệp JSON, xóa dự án và nhập lại tệp JSON để xác nhận khôi phục đầy đủ slide và Brand Kit.

**Acceptance Scenarios**:

1. **Given** người dùng đang chỉnh sửa bộ báo cáo gồm nhiều slide, **When** người dùng thêm, nhân bản, xóa hoặc đổi thứ tự slide, **Then** danh sách slide và số trang ở chân trang tự động cập nhật đúng thứ tự mới.
2. **Given** người dùng đã thực hiện thay đổi trên dự án, **When** người dùng đóng và mở lại trình duyệt, **Then** dự án và Brand Kit gần nhất được khôi phục nguyên vẹn.
3. **Given** người dùng muốn sao lưu hoặc chuyển dự án sang máy khác, **When** người dùng xuất tệp dự án và sau đó nhập lại trên trình duyệt, **Then** toàn bộ slide, nội dung, hình ảnh và cấu hình Brand Kit liên quan được khôi phục chính xác.

---

### Edge Cases

- **Chuyển đổi bố cục khác số lượng cấu phần**: Khi chuyển từ bố cục 4 cấu phần sang bố cục 3 cấu phần, hệ thống cảnh báo hoặc bảo toàn nội dung cấu phần thứ 4 (không âm thầm xóa mất dữ liệu người dùng; cho phép gộp vào cấu phần thứ 3 hoặc hoàn tác).
- **Nội dung văn bản quá dài**: Khi người dùng nhập văn bản hoặc số lượng bullet vượt quá sức chứa của cấu phần, bản xem trước và cảnh báo giao diện hiển thị rõ dấu hiệu tràn nội dung để người dùng rút gọn trước khi xuất PowerPoint.
- **Tệp hình ảnh dung lượng lớn hoặc sai định dạng**: Khi tải hình ảnh không hợp lệ hoặc quá lớn (vượt giới hạn lưu trữ trình duyệt), hệ thống hiển thị thông báo rõ ràng bằng tiếng Việt và không làm hỏng trạng thái dự án hiện tại.
- **Tệp dự án JSON nhập vào bị hỏng hoặc sai cấu trúc**: Hệ thống kiểm tra tính hợp lệ trước khi ghi đè; nếu sai định dạng, hiển thị thông báo lỗi cụ thể và giữ nguyên dữ liệu đang mở.
- **Dữ liệu biểu đồ hoặc bảng rỗng / không hợp lệ**: Khi người dùng nhập giá trị không phải số vào cột dữ liệu biểu đồ, hệ thống xử lý an toàn (báo lỗi tại ô nhập và giữ biểu đồ ở trạng thái hợp lệ gần nhất).
- **Giới hạn bộ nhớ trình duyệt**: Khi bộ nhớ cục bộ sắp đầy (do lưu nhiều ảnh), hệ thống cảnh báo người dùng nên giảm kích thước ảnh hoặc xuất tệp dự án để sao lưu.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: Hệ thống MUST cho phép người dùng tạo, đổi tên và quản lý bộ báo cáo gồm nhiều slide theo tỷ lệ khung hình chuẩn 16:9.
- **FR-002**: Mỗi slide nội dung MUST tuân theo cấu trúc báo cáo doanh nghiệp gồm: Tiêu đề hành động (`Action Title`), tiêu đề phụ/ngữ cảnh tùy chọn, vùng lưới chính chia 3–4 cấu phần, và chân trang (`Source`, số trang, nhãn bảo mật tùy chọn).
- **FR-003**: Hệ thống MUST cung cấp tối thiểu 6 bố cục mô-đun chuẩn:
  1. 3 cột bằng nhau
  2. 4 cột ngang
  3. Lưới 2×2 (4 ô)
  4. 1 cấu phần chính bên trái + 2 hoặc 3 cấu phần phụ bên phải
  5. 1 cấu phần chính phía trên + 3 cấu phần phụ phía dưới
  6. Luồng ngang 3–4 bước (Timeline / Process)
- **FR-004**: Mỗi cấu phần (module) MUST thể hiện 1 ý phụ riêng (có tiêu đề cấu phần tùy chọn và tùy chọn kiểu khung: thẻ có viền, nền màu nhẹ, hoặc tối giản không khung) và cho phép gắn một hoặc nhiều thành phần cơ bản.
- **FR-005**: Hệ thống MUST hỗ trợ 6 nhóm thành phần cơ bản (atomic components) có thể thêm, sửa, xóa và sắp xếp lại trong cấu phần:
  1. **Văn bản / Bullet**: đoạn văn ngắn hoặc danh sách gạch đầu dòng với phân cấp rõ ràng.
  2. **Thẻ KPI**: chỉ số nổi bật, nhãn mô tả, đơn vị và chỉ báo xu hướng (tăng/giảm/ổn định).
  3. **Biểu đồ gốc (native chart)**: biểu đồ cột, đường và tròn kèm trình nhập bảng dữ liệu trực tiếp (nhãn trục và chuỗi số liệu).
  4. **Bảng gọn**: bảng dữ liệu có tiêu đề cột, cho phép thêm/xóa hàng và cột.
  5. **Hình ảnh**: tải ảnh từ máy tính, tự động căn chỉnh vừa khung mà không méo tỷ lệ.
  6. **Icon + nhãn**: thư viện icon doanh nghiệp cơ bản đi kèm tiêu đề ngắn và mô tả.
- **FR-006**: Người dùng MUST có thể kéo-thả để sắp xếp lại thứ tự các cấu phần trên slide hoặc thứ tự các slide trong bộ báo cáo.
- **FR-007**: Người dùng MUST có thể chuyển đổi bố cục slide qua lại giữa các mẫu 3–4 cấu phần mà vẫn bảo toàn dữ liệu hiện có (có cảnh báo/xử lý an toàn nếu giảm từ 4 xuống 3 cấu phần).
- **FR-008**: Hệ thống MUST hỗ trợ quản lý nhiều bộ nhận diện thương hiệu (Brand Kit), cho phép tùy chỉnh bảng màu (chính, phụ, nhấn, nền, viền, chữ), lựa chọn font chữ tiếng Việt an toàn cho PowerPoint (bao gồm Arial, Calibri, Segoe UI, Roboto, Be Vietnam Pro), tải logo và cấu hình thông tin chân trang mặc định.
- **FR-009**: Hệ thống MUST cho phép áp dụng tức thì một Brand Kit cho toàn bộ bộ báo cáo, tự động cập nhật cả giao diện xem trước và đầu ra xuất file.
- **FR-010**: Hệ thống MUST xuất toàn bộ bộ báo cáo thành tệp `.pptx` trong đó văn bản, hình khối, bảng dữ liệu và biểu đồ (cột, đường, tròn) đều là đối tượng gốc (native) chỉnh sửa trực tiếp được trong Microsoft PowerPoint, hiển thị đúng dấu tiếng Việt.
- **FR-011**: Hệ thống MUST cung cấp thao tác quản lý slide cơ bản (thêm slide, nhân bản slide, xóa slide, sắp xếp thứ tự slide) và tự động đánh số trang chuẩn xác ở chân trang.
- **FR-012**: Hệ thống MUST tự động lưu dự án và danh sách Brand Kit vào bộ nhớ cục bộ của trình duyệt, đồng thời cho phép xuất tệp dự án (JSON) và nhập lại tệp dự án có kiểm tra tính hợp lệ dữ liệu.
- **FR-013**: Hệ thống MUST hiển thị bản xem trước trực quan của slide đang chỉnh sửa theo đúng tỷ lệ 16:9 và phản ánh ngay mọi thay đổi về nội dung, bố cục và Brand Kit.
- **FR-014**: Hệ thống MUST cung cấp tối thiểu 1 bộ dữ liệu/slide mẫu báo cáo doanh nghiệp để người dùng trải nghiệm ngay cấu trúc 3–4 cấu phần và kiểm thử xuất `.pptx` mà không phải nhập từ đầu.

### Key Entities

- **Deck (Bộ báo cáo)**: Đại diện cho một file trình chiếu hoàn chỉnh. Thuộc tính chính: mã định danh, tên báo cáo, Brand Kit đang áp dụng, danh sách slide theo thứ tự, thời điểm cập nhật gần nhất.
- **BrandKit (Bộ nhận diện thương hiệu)**: Tập hợp quy chuẩn thiết kế doanh nghiệp. Thuộc tính chính: mã định danh, tên theme, bảng màu (primary, secondary, accent, background, surface, border, text), font chữ chính/tiêu đề, logo (nếu có), mẫu chân trang (tên công ty, nhãn bảo mật, hiển thị số trang).
- **Slide (Trang trình chiếu)**: Đại diện cho 1 đại ý trong báo cáo. Thuộc tính chính: mã định danh, tiêu đề hành động (Action Title), tiêu đề phụ/ngữ cảnh, loại bố cục (1 trong 6 mẫu 3–4 cấu phần), nguồn dữ liệu (Source), danh sách 3–4 cấu phần (Modules).
- **Module (Cấu phần nội dung)**: Một khối đại diện cho 1 ý phụ hỗ trợ đại ý của slide. Thuộc tính chính: mã định danh, vị trí/thứ tự trên lưới, tiêu đề cấu phần, kiểu trình bày khung (card, nền nhấn, tối giản), danh sách thành phần cơ bản (Components).
- **Component (Thành phần cơ bản)**: Một đơn vị nội dung nguyên tử bên trong cấu phần. Thuộc tính chính: mã định danh, loại thành phần (text/bullet, KPI, chart, table, image, icon+label), dữ liệu riêng theo loại và cấu hình hiển thị cơ bản.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Người dùng mới có thể tạo 1 slide báo cáo hoàn chỉnh gồm Action Title và 3–4 cấu phần có nội dung (văn bản, KPI, biểu đồ) rồi xuất ra tệp `.pptx` trong dưới 5 phút mà không cần hướng dẫn kỹ thuật.
- **SC-002**: 100% các thành phần cốt lõi trong tệp `.pptx` xuất ra (tiêu đề, đoạn văn/bullet, thẻ KPI, hình khối, bảng, biểu đồ cột/đường/tròn) có thể chỉnh sửa trực tiếp văn bản và số liệu khi mở trong Microsoft PowerPoint.
- **SC-003**: 100% ký tự tiếng Việt có dấu hiển thị chính xác, không lỗi font hoặc chồng chữ khi xuất `.pptx` với bộ font mặc định của Brand Kit.
- **SC-004**: Người dùng có thể chuyển đổi toàn bộ bộ báo cáo gồm 10 slide sang một Brand Kit mới trong 1 thao tác và thấy bản xem trước cập nhật dưới 2 giây.
- **SC-005**: Việc chuyển đổi bố cục giữa các mẫu cùng số lượng cấu phần (ví dụ 3 sang 3, 4 sang 4) bảo toàn 100% nội dung đã nhập của người dùng.
- **SC-006**: Khi tải lại trang trình duyệt hoặc xuất/nhập lại tệp dự án JSON, 100% slide, thành phần, dữ liệu biểu đồ, bảng và Brand Kit được khôi phục nguyên vẹn.

## Assumptions

- Đối tượng sử dụng chính là nhân sự doanh nghiệp, chuyên viên phân tích/tư vấn và người làm báo cáo sử dụng trình duyệt máy tính (desktop) hiện đại.
- Phiên bản MVP tập trung vào slide nội dung theo chuẩn mô-đun 3–4 cấu phần (chưa bao gồm slide bìa nâng cao, mục lục tự động, hiệu ứng chuyển cảnh phức tạp, AI tự tách văn bản hay cộng tác trực tuyến nhiều người).
- Không yêu cầu hệ thống tài khoản, đăng nhập hay máy chủ backend trong phiên bản MVP; mọi thao tác lưu trữ, xem trước và xuất tệp `.pptx` thực hiện trực tiếp ở phía trình duyệt người dùng.
- Tỷ lệ khung hình mặc định và duy nhất trong MVP là widescreen 16:9 (tiêu chuẩn phổ biến nhất của báo cáo doanh nghiệp hiện đại).
- Ngôn ngữ giao diện chính của công cụ là tiếng Việt, hỗ trợ nội dung slide tiếng Việt và tiếng Anh.
- Các font tùy chọn (ví dụ Roboto, Be Vietnam Pro) sẽ hoạt động tối ưu khi máy mở PowerPoint có cài sẵn font tương ứng; các font hệ thống (Arial, Calibri, Segoe UI) được khuyến nghị làm mặc định để đảm bảo tương thích rộng trên cả Windows và macOS.
