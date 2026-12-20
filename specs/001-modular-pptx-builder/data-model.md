# Data Model: Modular Corporate PowerPoint Builder

**Feature**: `001-modular-pptx-builder` | **Date**: 2026-12-20

Tất cả kích thước bố cục sử dụng hệ tọa độ chuẩn Widescreen 16:9: **Width = `13.333 in`**, **Height = `7.5 in`**.

## 1. Root Workspace State (`WorkspaceState`)

| Field | Type | Constraints | Description |
|---|---|---|---|
| `schemaVersion` | `1` | Literal `1` | Phiên bản cấu trúc để kiểm soát migrate dữ liệu |
| `activeDeckId` | `string` | Must exist in `decks` | Bộ báo cáo đang mở |
| `decks` | `Deck[]` | Min 1 item | Danh sách bộ báo cáo |
| `brandKits` | `BrandKit[]` | Min 1 item | Danh sách bộ nhận diện thương hiệu |

## 2. `Deck` (Bộ báo cáo)

| Field | Type | Constraints | Description |
|---|---|---|---|
| `id` | `string` | Unique UUID/nanoid | Định danh |
| `title` | `string` | Non-empty, max 120 chars | Tên báo cáo |
| `brandKitId` | `string` | Must exist in `brandKits` | Brand Kit đang áp dụng |
| `slides` | `Slide[]` | Min 1 item | Danh sách slide theo thứ tự trang |
| `updatedAt` | `string` | ISO 8601 timestamp | Thời điểm cập nhật gần nhất |

## 3. `BrandKit` (Bộ nhận diện thương hiệu)

| Field | Type | Constraints | Description |
|---|---|---|---|
| `id` | `string` | Unique ID | Định danh |
| `name` | `string` | Non-empty, max 60 chars | Tên theme (ví dụ: "Corporate Navy") |
| `colors` | `BrandColors` | Hex `#RRGGBB` | Bảng màu chuẩn |
| `fonts` | `BrandFonts` | Enum `SafeFontFamily` | Cặp font tiếng Việt an toàn |
| `logoDataUrl` | `string \| null` | PNG/JPG/SVG data URL | Logo hiển thị góc header/footer |
| `footer` | `BrandFooter` | Object | Cấu hình chân trang mặc định |

### `BrandColors`
- `primary`: màu chính (tiêu đề, accent mạnh, series 1 biểu đồ)
- `secondary`: màu phụ (sub-header, series 2)
- `accent`: màu nhấn (KPI positive, highlight, series 3)
- `background`: màu nền slide (mặc định `#FFFFFF` hoặc `#F8FAFC`)
- `surface`: màu nền card module (ví dụ `#F1F5F9` hoặc `#FFFFFF`)
- `border`: màu đường viền mảnh
- `text`: màu chữ nội dung chính
- `mutedText`: màu chữ phụ, nhãn, nguồn

### `SafeFontFamily`
`'Arial' | 'Calibri' | 'Segoe UI' | 'Roboto' | 'Be Vietnam Pro'`

### `BrandFooter`
- `companyName`: string (tùy chọn)
- `confidentialLabel`: string (tùy chọn, ví dụ: `"Nội bộ"`)
- `showPageNumber`: boolean

## 4. `Slide` (Trang trình chiếu)

| Field | Type | Constraints | Description |
|---|---|---|---|
| `id` | `string` | Unique ID | Định danh |
| `kicker` | `string` | Max 50 chars | Nhãn mục / chủ đề nhỏ trên Action Title |
| `actionTitle` | `string` | Max 160 chars | Đại ý / kết luận chính của slide |
| `subtitle` | `string` | Max 180 chars | Ngữ cảnh ngắn gọn tùy chọn |
| `layoutId` | `LayoutId` | 1 trong 6 mẫu chuẩn | Xác định số lượng & tọa độ slot |
| `source` | `string` | Max 160 chars | Nguồn dữ liệu ở footer |
| `modules` | `Module[]` | 3 hoặc 4 item theo `layoutId` | Các cấu phần con hỗ trợ đại ý |

### 6 Bố cục chuẩn (`LayoutId`)

Vùng nội dung chính (content area) trên canvas `13.333 × 7.5 in`:
- Header: `y = 0.35 in` → `1.45 in` (kicker, Action Title, subtitle, accent divider)
- Body: `x = 0.5 in`, `y = 1.6 in`, `w = 12.333 in`, `h = 5.15 in`, `gutter = 0.25 in`
- Footer: `y = 6.95 in` → `7.3 in` (Source, nhãn bảo mật, số trang, logo nhỏ)

| `LayoutId` | Tên hiển thị | Số cấu phần | Cấu trúc lưới |
|---|---|---|---|
| `three-columns` | 3 cột bằng nhau | 3 | 3 cột rộng đều nhau |
| `four-columns` | 4 cột ngang | 4 | 4 cột rộng đều nhau |
| `grid-2x2` | Lưới 2×2 | 4 | 2 hàng × 2 cột |
| `hero-left-3` | 1 chính trái + 3 phụ phải | 4 | Cột trái 52%, cột phải chia 3 hàng |
| `hero-top-3` | 1 chính trên + 3 phụ dưới | 4 | Hàng trên 48%, hàng dưới chia 3 cột |
| `timeline-4` | Luồng ngang 4 bước | 4 | 4 khối quy trình nối nhau theo chiều ngang |

*(Ngoài ra hỗ trợ chuyển `hero-left-3` ↔ `three-columns` với cảnh báo bảo toàn nội dung ở cấu phần thứ 4.)*

## 5. `Module` (Cấu phần nội dung)

| Field | Type | Constraints | Description |
|---|---|---|---|
| `id` | `string` | Unique ID | Định danh |
| `title` | `string` | Max 80 chars | Tiêu đề ý phụ của cấu phần |
| `style` | `'card' \| 'tinted' \| 'minimal'` | Default `'card'` | Kiểu khung: có viền, nền màu nhẹ, hoặc tối giản |
| `components` | `SlideComponent[]` | 0..N items | Các thành phần cơ bản bên trong |

## 6. `SlideComponent` (Discriminated Union — 6 nhóm thành phần)

Mọi thành phần có `{ id: string, type: ... }`:

1. **`text`**: `{ id, type: 'text', mode: 'paragraph' | 'bullets', content: string, bullets: string[], fontSize?: 'sm' | 'md' | 'lg' }`
2. **`kpi`**: `{ id, type: 'kpi', value: string, unit?: string, label: string, trend?: 'up' | 'down' | 'neutral', trendText?: string }`
3. **`chart`**: `{ id, type: 'chart', chartType: 'bar' | 'line' | 'pie', title?: string, labels: string[], series: { name: string, values: number[] }[], showLegend: boolean, showValues: boolean }`
4. **`table`**: `{ id, type: 'table', headers: string[], rows: string[][] }`
5. **`image`**: `{ id, type: 'image', dataUrl: string, caption?: string, fit: 'contain' | 'cover' }`
6. **`icon-label`**: `{ id, type: 'icon-label', iconName: string, title: string, description: string }`

## 7. Quy tắc chuyển đổi trạng thái & Validate

- **Đổi layout cùng số module (4→4):** Giữ nguyên mảng `modules` theo đúng chỉ số slot `0..3`.
- **Đổi layout giảm module (4→3):** Hiển thị hộp thoại xác nhận; nếu người dùng chọn **Gộp**, nối `modules[3].components` vào cuối `modules[2].components`; nếu **Hủy**, giữ nguyên layout cũ.
- **Đổi layout tăng module (3→4):** Giữ nguyên `modules[0..2]` và khởi tạo `modules[3]` trống.
- **Cảnh báo mật độ chữ (non-blocking):** Cảnh báo trực quan trên slide/module nếu tổng ký tự ước lượng vượt ngưỡng khung của slot (nguy cơ tràn chữ khi xuất `.pptx`).
- **Validate JSON nhập vào:** Bắt buộc khớp `schemaVersion === 1`, có ít nhất 1 `BrandKit`, 1 `Deck`, 1 `Slide`, mã hex hợp lệ và dữ liệu số trong `chart.series[].values` là số hữu hạn.
