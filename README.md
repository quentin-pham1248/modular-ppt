# Modular Deck Studio

Ứng dụng web chạy hoàn toàn phía trình duyệt (client-side) hỗ trợ thiết kế **slide báo cáo doanh nghiệp tỷ lệ 16:9** theo tư duy mô-đun đệ quy và xuất tệp **PowerPoint (`.pptx`) native 100%** có thể chỉnh sửa trực tiếp.

Xây dựng bằng **React 19**, **TypeScript**, **Vite**, **Tailwind CSS v4**, **`pptxgenjs`**, **`@dnd-kit`** và **`lucide-react`**.

---

## Tính năng chính

- **Bố cục động từ 1 ô duy nhất**
  - Mỗi slide mới bắt đầu từ **1 ô duy nhất** (`single`) phủ toàn bộ vùng nội dung 16:9 (`12.333 × 5.15 in`).
  - Chủ động chia bất kỳ ô nào theo hướng **`Vertical` (xanh)** hoặc **`Horizontal` (đen)**, hỗ trợ lồng đệ quy tối đa **6 cấp** (`MAX_SPLIT_DEPTH = 6`).
  - Điều chỉnh tỷ lệ kích thước linh hoạt theo các mức **`0.25×`, `0.5×`, `1×`, `1.5×`, `2×`, `3×`, `4×`, `5×`**, thêm tối đa 4 ô cùng cấp, hoặc gộp lại về 1 ô mà không làm mất nội dung.
  - Vẫn giữ tương thích ngược với các bố cục nhiều cấu phần cũ (`2 Columns`, `3 Columns`, `4 Columns`, `2×2 Grid`, `Hero Left/Right/Top/Bottom`) kèm nút chuyển về 1 ô bất cứ lúc nào.

- **Quản lý viền & căn chỉnh trong cell**
  - Bật/tắt nhanh **`Layout border`**, **`Cell borders`** (toàn bộ ô con) và **`Border on / off`** riêng cho từng cell.
  - Tùy chỉnh **`Content Position`** bên trong từng cell: căn ngang **`Left / Center / Right`** và căn dọc **`Top / Middle / Bottom`**.
  - **Click trực tiếp vào component trên canvas** để Slide Inspector tự động cuộn mượt thẳng tới đúng khung định dạng của component đó (kèm viền highlight nhẹ).

- **15 thành phần mô-đun (xếp theo thứ tự A–Z)**
  1. **Badges** — nhãn trạng thái theo tông màu
  2. **Big Icon** — biểu tượng lớn (`Small`, `Medium`, `Large`), chú thích đặt **`Bottom` / `Right`** dạng **`Short paragraph` / `Bullet list`** (đồng bộ `9px`, không in đậm)
  3. **Callout** — hộp kết luận nổi bật (`info`, `success`, `warning`, `danger`), tùy chọn **icon cùng dòng tiêu đề**, cố định độ cao dòng tiêu đề và hỗ trợ `**từ khóa**` (`9px`)
  4. **Chart** — biểu đồ PowerPoint native (`bar`, `hbar`, `line`, `pie`, `donut`), tùy chọn chữ trung tâm cho biểu đồ `donut`, **tự phóng to/thu nhỏ theo kích thước cell**
  5. **Diagram** — sơ đồ trực quan 2–6 phần tử/lớp với 8 kiểu (`list`, `process`, `cycle`, `hierarchy`, `pyramid`, `column-chart`, `bar-chart`, `pie-chart`)
  6. **Divider** — đường phân cách hướng **`Horizontal` / `Vertical`**, nhãn tùy chọn (`left` / `center`)
  7. **Icon + Label** — icon kèm tiêu đề/mô tả, hỗ trợ **ẩn/hiện icon (`Show icon`)** và căn lề **`Left / Center / Right`**
  8. **Image** — tải ảnh PNG/JPG/WebP/SVG, **tự phóng to/thu nhỏ theo kích thước cell**, chế độ `contain` / `cover` và chú thích
  9. **Key-Value** — bảng thông tin 2–4 cột (cột đầu căn trái, **tất cả các cột sau căn phải**), tùy chỉnh **tỷ lệ độ rộng cột (`columnWeights`)**
  10. **KPI Card** — chỉ số, đơn vị, nhãn (`9px`), căn lề **`Left / Center / Right`** và tùy chọn **ẩn dòng xu hướng (`Up / Down / Flat / Hidden`)**
  11. **Progress Bar** — thanh tiến độ theo tông màu
  12. **Spacer** — tạo khoảng đệm có chủ đích (`Small`, `Medium`, `Large`, `Custom`) kèm tùy chọn **mũi tên 4 hướng** (`Down / Up / Right / Left`)
  13. **Table** — bảng dữ liệu hỗ trợ **căn lề từng cột**, **tỷ lệ độ rộng cột (`columnWeights`)**, **`Zebra striping`**, **`No vertical borders`** và **`Highlight row / col`**
  14. **Text** — hỗ trợ **`Bullet list`**, **`Numbered list`**, **`Short paragraph`** (`sm`, `md`, `lg`) và **highlight từ khóa** bằng cú pháp `**bold**`
  15. **Timeline** — lộ trình/quy trình các bước (`Horizontal` / `Vertical`) kèm tùy chọn **ẩn/hiện nhãn ngày (`showDate`)**, trạng thái (`Done / In progress / Upcoming`) và mô tả

- **Hoàn tác / Làm lại & Lịch sử phiên bản**
  - Lưu tối đa **50 mốc lịch sử** gần nhất với nút **`Undo`**, **`Redo`** và menu **`History`** trên thanh công cụ để khôi phục nhanh trạng thái trước đó.
  - Hỗ trợ phím tắt **`Ctrl+Z`**, **`Ctrl+Y` / `Ctrl+Shift+Z`**.

- **Chọn nhiều & thao tác nhanh (Multi-select)**
  - Cho phép chọn nhiều **component**, **cell** hoặc **module** trên canvas kèm thanh thao tác nhanh.
  - Hỗ trợ phím tắt **`Ctrl+C`** (sao chép), **`Ctrl+V`** (dán), **`Delete`** (xóa) và **`Esc`** (bỏ chọn).

- **Slide Templates (Mẫu slide tái sử dụng)**
  - Nút **`Templates`** trên thanh công cụ cho phép lưu slide hiện tại thành mẫu, chèn lại mẫu (tự sinh ID mới) và xóa mẫu đã lưu.
  - Danh sách mẫu được lưu cục bộ trong `localStorage` (`modular_pptx_templates_v1`).

- **Xem trước toàn màn hình (Slideshow Preview)**
  - Nút **`Preview`** trên thanh công cụ mở chế độ trình chiếu toàn màn hình nền tối tương tự PowerPoint.
  - Hỗ trợ phím **`←` / `→` / `Space` / `PageUp` / `PageDown` / `Esc`**, bộ đếm trang và nút **`Export PPTX`** nhanh.

- **Quản lý đa Brand Kit**
  - Tạo mới, nhân bản, chỉnh sửa và chuyển đổi nhanh giữa nhiều Brand Kit (bảng màu, font chữ tiêu đề/nội dung an toàn, logo góc trên phải ≤ 500KB, thông tin chân trang và số trang).

- **Lưu trữ cục bộ & Sao lưu JSON**
  - Tự động lưu trạng thái vào `localStorage` (`modular_pptx_state_v1`) kèm cảnh báo khi sắp đầy bộ nhớ trình duyệt.
  - Hỗ trợ xuất/nhập tệp `.json` (toàn bộ workspace, 1 deck hoặc 1 slide đơn).

- **Xuất PowerPoint native**
  - Xuất **toàn bộ bộ báo cáo** hoặc **slide hiện tại** ra tệp `.pptx` trực tiếp trên trình duyệt bằng `pptxgenjs` (không cần backend).

---

## Công nghệ sử dụng

| Tầng | Công nghệ |
|---|---|
| Giao diện | React 19, TypeScript 5.8, Tailwind CSS v4, `lucide-react` |
| Kéo thả | `@dnd-kit/core`, `@dnd-kit/sortable` |
| Xuất PPTX | `pptxgenjs` |
| Build & Dev | Vite 6 |
| Kiểm thử | Vitest (môi trường `node`) |

---

## Hướng dẫn cài đặt & chạy

```bash
# Cài đặt thư viện
npm install

# Chạy máy chủ phát triển
npm run dev

# Chạy unit tests
npm test

# Chạy test ở chế độ theo dõi
npm run test:watch

# Kiểm tra kiểu TypeScript & build production
npm run build

# Xem trước bản build production
npm run preview
```

---

## Cấu trúc thư mục

```text
modular-ppt/
├── index.html                  # Điểm vào HTML của ứng dụng
├── package.json                # Dependencies và npm scripts
├── tsconfig.json               # Cấu hình TypeScript
├── vite.config.ts              # Cấu hình Vite + Vitest
├── src/
│   ├── main.tsx                # Khởi tạo React root
│   ├── index.css               # Global styles & Tailwind CSS
│   ├── App.tsx                 # Trạng thái workspace, history undo/redo, multi-select, templates, Preview & PPTX
│   ├── types/
│   │   └── deck.ts             # Định nghĩa schema dữ liệu (15 component, diagram, align, borders...)
│   ├── core/                   # Logic nghiệp vụ thuần (không phụ thuộc DOM, có unit test)
│   │   ├── defaults.ts         # Brand Kit mặc định, font an toàn và deck mẫu
│   │   ├── layouts.ts          # Hệ tọa độ 16:9 & hàm chia tỷ lệ hình chữ nhật
│   │   ├── layoutSwitch.ts     # Chia/gộp cây ô đệ quy & chuyển layout an toàn
│   │   ├── densityCheck.ts     # Cảnh báo mật độ / tràn khung trên từng ô
│   │   ├── icons.ts            # Danh sách icon & chuyển SVG sang PNG cho PPTX
│   │   ├── pptxExporter.ts     # Bộ xuất tệp .pptx native tỷ lệ 16:9
│   │   ├── storage.ts          # Lưu localStorage & validate/import/export JSON
│   │   └── templates.ts        # Lưu/tải Slide Templates & nhân bản slide kèm ID mới
│   └── components/             # Các thành phần giao diện Studio
│       ├── TopBar.tsx          # Thanh công cụ (Ẩn/hiện panel, Brand Kit, History, Templates, Preview, PPTX)
│       ├── SlideSidebar.tsx    # Danh sách slide kéo-thả & thumbnail động
│       ├── SlideCanvas.tsx     # Vùng vẽ/tương tác slide tỷ lệ 16:9
│       ├── SlideShowModal.tsx  # Chế độ xem trước toàn màn hình (Slideshow)
│       ├── TemplateModal.tsx   # Modal lưu, chèn và xóa Slide Templates
│       ├── ModuleBlockView.tsx # Render đệ quy ô/ô con và 15 loại thành phần
│       ├── InspectorPanel.tsx  # Slide Header, Layout, viền, Content Position & Add Component (A–Z)
│       ├── ComponentEditors.tsx# Form chỉnh sửa cho 15 loại thành phần
│       └── BrandKitModal.tsx   # Modal quản lý Brand Kit
└── tests/                      # Unit tests (Vitest)
    ├── layouts.test.ts
    ├── layoutSwitch.test.ts
    ├── pptxExporter.test.ts
    ├── storage.test.ts
    └── subModules.test.ts
```
