# Quickstart Validation Guide: Modular Corporate PowerPoint Builder

**Feature**: `001-modular-pptx-builder` | **Date**: 2026-12-20

## 1. Prerequisites
- Node.js 20+ và `npm`.
- Trình duyệt desktop hiện đại (Chrome / Edge / Firefox / Safari).
- Microsoft PowerPoint (hoặc LibreOffice Impress / Google Slides) để xác minh tệp `.pptx` native đầu ra.

## 2. Setup & Run Commands
```bash
npm install
npm run dev
npm test
npm run build
```

## 3. End-to-End Validation Scenarios

1. **Khởi tạo & Slide mẫu (`FR-014`, `US1`)**
   - Mở ứng dụng lần đầu.
   - Kỳ vọng: Có sẵn Brand Kit mặc định và bộ báo cáo mẫu gồm các slide 3–4 cấu phần hiển thị chuẩn 16:9, đầy đủ dấu tiếng Việt.

2. **Thiết kế mô-đun & Kéo-thả (`FR-002` – `FR-007`, `US1`)**
   - Thêm slide mới, nhập `Action Title`, chọn lần lượt 6 layout chuẩn.
   - Thêm đủ 6 nhóm thành phần (`text`, `kpi`, `chart`, `table`, `image`, `icon-label`).
   - Kéo-thả hoán đổi vị trí cấu phần.
   - Chuyển layout 4→4 (bảo toàn 100% dữ liệu) và 4→3 (hiện xác nhận gộp nội dung cấu phần thứ 4).

3. **Đa Brand Kit (`FR-008`, `FR-009`, `US3`)**
   - Tạo Brand Kit thứ hai với bảng màu, font (`Arial`/`Calibri`/`Roboto`), logo và footer khác.
   - Áp dụng cho bộ báo cáo; kỳ vọng toàn bộ slide cập nhật tức thì mà không mất nội dung.

4. **Lưu trữ trình duyệt & Xuất/Nhập JSON (`FR-012`, `US4`)**
   - Chỉnh sửa nội dung, tải lại trang (`F5`); kỳ vọng dữ liệu được khôi phục nguyên vẹn.
   - Xuất tệp JSON, nhập lại tệp hợp lệ (khôi phục đủ dữ liệu) và thử nhập tệp JSON sai cấu trúc (báo lỗi rõ ràng, không mất dữ liệu đang mở).

5. **Xuất `.pptx` Native (`FR-010`, `US2`)**
   - Nhấn "Xuất PowerPoint (.pptx)".
   - Mở tệp bằng Microsoft PowerPoint: xác nhận tiêu đề, bullet, KPI, hình khối, bảng và biểu đồ đều chỉnh sửa trực tiếp được, không lỗi font tiếng Việt và khớp chặt chẽ với bản xem trước.

Tham chiếu chi tiết cấu trúc dữ liệu tại [data-model.md](./data-model.md) và hợp đồng module tại [contracts/export-and-storage.md](./contracts/export-and-storage.md).
