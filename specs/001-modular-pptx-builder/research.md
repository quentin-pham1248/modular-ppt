# Research & Technical Decisions: Modular Corporate PowerPoint Builder

**Feature**: `001-modular-pptx-builder` | **Date**: 2026-12-20

## Decision 1: Web Stack (Frontend-Only SPA)

- **Decision**: React 19 + TypeScript + Vite + Tailwind CSS.
- **Rationale**: Toàn bộ luồng xem trước, quản lý Brand Kit, lưu trữ cục bộ và xuất `.pptx` đều chạy trực tiếp trên trình duyệt (không cần backend/tài khoản trong MVP). Vite cho tốc độ khởi động và build nhanh, TypeScript đảm bảo an toàn kiểu cho mô hình dữ liệu 3 tầng (`Deck → Slide → Module → Component`) và hàm biên dịch tọa độ sang PowerPoint.
- **Alternatives considered**:
  - *Next.js*: Dư thừa tính năng SSR/server routing khi MVP không cần backend.
  - *Vanilla JS*: Khó bảo trì khi phải đồng bộ state phức tạp giữa trình soạn thảo, bản xem trước 16:9, Brand Kit và bộ xuất `.pptx`.

## Decision 2: Thư viện xuất PowerPoint native

- **Decision**: `pptxgenjs` (client-side, native `.pptx` OOXML generation).
- **Rationale**: Hỗ trợ tạo đối tượng **native 100%** ngay trên trình duyệt — text box (kèm bullet, line spacing, rich text, Unicode tiếng Việt đầy đủ), shapes (rect/roundRect/line), bảng (`addTable`) và biểu đồ gốc (`addChart`: `bar`, `line`, `pie`). File `.pptx` xuất ra mở trực tiếp và chỉnh sửa được dữ liệu biểu đồ, bảng và văn bản trong Microsoft PowerPoint / Google Slides / LibreOffice.
- **Alternatives considered**:
  - *`python-pptx` (backend)*: Cần triển khai thêm máy chủ API, làm tăng độ phức tạp không cần thiết cho MVP lưu trữ trên trình duyệt.
  - *Chụp ảnh DOM (`html2canvas`)*: Không đạt yêu cầu `SC-002` vì toàn bộ slide biến thành ảnh tĩnh, không chỉnh sửa được trong PowerPoint.

## Decision 3: Một nguồn tọa độ duy nhất (Single-Source Layout Engine)

- **Decision**: Định nghĩa toàn bộ hệ lưới trên hệ tọa độ chuẩn PowerPoint Widescreen 16:9 (`13.333 × 7.5 inches`). Giao diện xem trước trên trình duyệt quy đổi theo tỷ lệ phần trăm (`x / 13.333 * 100%`, `y / 7.5 * 100%`), còn bộ xuất `.pptx` truyền trực tiếp giá trị inch vào `pptxgenjs`.
- **Rationale**: Giảm tối đa sai lệch vị trí giữa bản xem trước (WYSIWYG) và tệp `.pptx` xuất ra. Mỗi layout trong 6 mẫu 3–4 cấu phần được định nghĩa thuần dữ liệu (mảng các hình chữ nhật `{ id, x, y, w, h }`), dễ kiểm thử bằng unit test.
- **Alternatives considered**:
  - *CSS Grid thuần cho preview và tính riêng tọa độ cho PPTX*: Dễ bị lệch tỷ lệ, xuống dòng khác nhau và khó bảo trì khi thêm layout mới.

## Decision 4: Xử lý Icon & Hình ảnh

- **Decision**:
  - Hình ảnh do người dùng tải lên được nén nhẹ (nếu cần) và lưu dưới dạng data URL (hoặc cảnh báo nếu vượt ngưỡng dung lượng cho phép của `localStorage`).
  - Với thành phần **Icon + nhãn**, hiển thị icon vector (`lucide-react`) trên trình duyệt; khi xuất `.pptx`, chuyển icon SVG sang PNG data URL nền trong suốt độ phân giải cao (scale 3x theo màu `primary`/`accent` của Brand Kit), trong khi **tiêu đề và mô tả bên cạnh vẫn là text box native 100%**.
- **Rationale**: Đảm bảo icon sắc nét, đổi màu đồng bộ theo Brand Kit và tương thích mọi phiên bản PowerPoint (không gặp lỗi thiếu icon SVG trên Office cũ), đồng thời mọi chữ nghĩa vẫn chỉnh sửa trực tiếp được.

## Decision 5: Lưu trữ cục bộ & Sao lưu JSON

- **Decision**: Sử dụng `localStorage` với khóa có phiên bản (`modular_pptx_state_v1`) và auto-save (debounce ~300ms). Kèm tính năng xuất/nhập tệp `.json` có bước kiểm tra cấu trúc (validation) trước khi áp dụng.
- **Rationale**: Đáp ứng đúng yêu cầu người dùng ("lưu trên trình duyệt") mà vẫn có giải pháp sao lưu/chuyển máy an toàn. Khi `QuotaExceededError` xảy ra, UI hiển thị cảnh báo tiếng Việt rõ ràng thay vì làm sập ứng dụng.

## Decision 6: Kéo-thả sắp xếp

- **Decision**: `@dnd-kit/core` + `@dnd-kit/sortable` cho sắp xếp thứ tự **slide** và **module** trên lưới.
- **Rationale**: Nhẹ, hỗ trợ tốt TypeScript, React 19 và hoạt động mượt trên cả chuột/trackpad mà không xung đột với các ô input bên trong thẻ module.

## Decision 7: Phông chữ tiếng Việt an toàn trên PowerPoint

- **Decision**: Cho phép chọn trong danh sách 5 font: `Arial`, `Calibri`, `Segoe UI`, `Roboto`, `Be Vietnam Pro`. Mặc định Brand Kit dựng sẵn dùng `Calibri` hoặc `Arial` để đảm bảo tương thích tối đa trên PowerPoint Windows/macOS; giao diện preview nạp Google Fonts fallback cho `Roboto` / `Be Vietnam Pro` và hiển thị ghi chú nhỏ khi chọn font không cài sẵn trên hệ điều hành.
- **Rationale**: Đáp ứng `FR-008` và `SC-003` (100% ký tự tiếng Việt có dấu hiển thị chính xác).
