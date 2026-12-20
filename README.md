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

- **12 thành phần mô-đun (xếp theo thứ tự A–Z)**
  1. **Badges** — nhãn trạng thái theo tông màu
  2. **Big Icon** — biểu tượng lớn kèm chú thích tùy chọn (`md`, `lg`, `xl`)
  3. **Callout** — hộp kết luận / khuyến nghị nổi bật (`info`, `success`, `warning`, `danger`)
  4. **Chart** — biểu đồ PowerPoint native (`bar`, `hbar`, `line`, `pie`, `donut`), chỉnh sửa số liệu trực tiếp trong PowerPoint
  5. **Divider** — đường phân cách có nhãn tùy chọn (`left` / `center`)
  6. **Icon + Label** — icon kèm tiêu đề/mô tả, hỗ trợ **ẩn/hiện icon (`Show icon`)** và căn lề **`Left / Center / Right`**
  7. **Image** — tải ảnh PNG/JPG/WebP/SVG kèm chế độ `contain` / `cover` và chú thích
  8. **KPI Card** — chỉ số, đơn vị, nhãn, căn lề **`Left / Center / Right`** và tùy chọn **ẩn dòng xu hướng (`Up / Down / Flat / Hidden`)**
  9. **Mini Steps** — quy trình 2–5 bước chạy ngang hoặc xếp dọc
  10. **Progress Bar** — thanh tiến độ theo tông màu
  11. **Table** — bảng dữ liệu chỉnh sửa hàng/cột linh hoạt
  12. **Text** — danh sách gạch đầu dòng hoặc đoạn văn ngắn (`sm`, `md`, `lg`)

- **Kiểu khung & Xem trước trực quan**
  - Mỗi ô hỗ trợ 2 kiểu khung: **`Card`** và **`Tinted`**, tùy chọn ẩn/hiện tiêu đề, kéo-thả sắp xếp và cảnh báo mật độ nội dung (`Overflow` / `Nearly full`).
  - Dùng **một hệ tọa độ inch 16:9 duy nhất** (`13.333 × 7.5 in`) cho cả xem trước trên trình duyệt lẫn xuất `.pptx` để khớp tối đa bố cục.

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
│   ├── App.tsx                 # Trạng thái workspace, thao tác slide/deck, JSON & PPTX
│   ├── types/
│   │   └── deck.ts             # Định nghĩa schema dữ liệu (Workspace, Deck, BrandKit, Slide, Module, Components)
│   ├── core/                   # Logic nghiệp vụ thuần (không phụ thuộc DOM, có unit test)
│   │   ├── defaults.ts         # Brand Kit mặc định, font an toàn và deck mẫu
│   │   ├── layouts.ts          # Hệ tọa độ 16:9 & hàm chia tỷ lệ hình chữ nhật
│   │   ├── layoutSwitch.ts     # Chia/gộp cây ô đệ quy & chuyển layout an toàn
│   │   ├── densityCheck.ts     # Cảnh báo mật độ / tràn khung trên từng ô
│   │   ├── icons.ts            # Danh sách icon & chuyển SVG sang PNG cho PPTX
│   │   ├── pptxExporter.ts     # Bộ xuất tệp .pptx native tỷ lệ 16:9
│   │   └── storage.ts          # Lưu localStorage & validate/import/export JSON
│   └── components/             # Các thành phần giao diện Studio
│       ├── TopBar.tsx          # Thanh công cụ trên cùng (Brand Kit, Import/Save JSON, Export PPTX)
│       ├── SlideSidebar.tsx    # Danh sách slide kéo-thả & thumbnail động
│       ├── SlideCanvas.tsx     # Vùng vẽ/tương tác slide tỷ lệ 16:9
│       ├── ModuleBlockView.tsx # Render đệ quy ô/ô con và 12 loại thành phần
│       ├── InspectorPanel.tsx  # Slide Header, Layout (Vertical/Horizontal), chỉnh ô & thành phần (A–Z)
│       ├── ComponentEditors.tsx# Form chỉnh sửa cho 12 loại thành phần
│       └── BrandKitModal.tsx   # Modal quản lý Brand Kit
└── tests/                      # Unit tests (Vitest)
    ├── layouts.test.ts
    ├── layoutSwitch.test.ts
    ├── pptxExporter.test.ts
    ├── storage.test.ts
    └── subModules.test.ts
```
