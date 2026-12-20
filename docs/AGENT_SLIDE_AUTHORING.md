# Hướng dẫn cho Coding Agent: Tự động thiết kế Slide báo cáo doanh nghiệp (Modular Deck Studio)

Tài liệu này định nghĩa **chuẩn thiết kế** và **hợp đồng JSON** để bất kỳ coding agent nào (Antigravity, Claude Code, Codex, Cursor...) có thể tự động sinh ra một **slide đơn** hoặc **bộ báo cáo (deck)** hoàn chỉnh. Người dùng chỉ cần nhấn **`Nhập JSON`** trong ứng dụng **Modular Deck Studio** để mở và chỉnh sửa trực tiếp, sau đó xuất ra tệp **PowerPoint (`.pptx`) native 100%**.

---

## 1. Nguyên tắc thiết kế báo cáo doanh nghiệp

1. **Action Title (Kết luận trước):** `actionTitle` phải nêu rõ **kết luận/thông điệp chính** (tối đa ~18–24 từ), không chỉ ghi tên mục.
   - *Tốt:* "Doanh thu Q4 tăng 18,4% nhờ mở rộng kênh B2B và tối ưu chi phí vận hành"
   - *Chưa tốt:* "Tổng quan doanh thu Q4"
2. **Cấu trúc mô-đun MECE (2–4 cấu phần lớn):**
   - Mỗi `module` thể hiện **1 ý phụ độc lập** hỗ trợ trực tiếp cho `actionTitle`.
   - Có thể chia nhỏ đệ quy bằng `subModules` + `subDirection` (`"vertical"` hoặc `"horizontal"`, tối đa **4 cấp**).
   - Khi ô con quá chật hoặc chỉ chứa 1 thẻ KPI/icon lớn, đặt **`"showTitle": false`** để chừa diện tích hiển thị.
3. **Thoáng & súc tích:**
   - Mỗi bullet ≤ 1 dòng ngắn gọn (≤ 15 từ).
   - Ưu tiên kết hợp **số liệu (KPI / Biểu đồ / Tiến độ)** + **kết luận ngắn (`callout`)** + **nhãn trạng thái (`badges`)**.
   - Luôn điền `source` ở chân trang khi có số liệu.

---

## 2. Định dạng tệp JSON đầu ra

Ứng dụng hỗ trợ **3 dạng JSON** khi người dùng nhấn **`Nhập JSON`**:

- **Slide đơn** *(khuyên dùng khi thêm 1 slide vào báo cáo đang mở)*: object có `layoutId` và `modules`.
- **Deck hoàn chỉnh** *(khuyên dùng khi tạo cả bộ báo cáo)*: object có `title` và `slides`.
- **Workspace đầy đủ**: object có `schemaVersion: 1`, `brandKits`, `decks`.

*(Các trường `id` ở Slide / Module / SubModule / Component đều có thể bỏ qua — ứng dụng sẽ tự sinh ID duy nhất khi nhập.)*

---

## 3. Danh sách 12 bố cục chuẩn (`layoutId`)

| `layoutId` | Tên | Số `modules` | Ghi chú |
|---|---|---|---|
| `two-columns` | 2 cột bằng nhau | 2 | So sánh, vấn đề / giải pháp |
| `three-columns` | 3 cột bằng nhau | 3 | 3 trụ cột song song |
| `four-columns` | 4 cột ngang | 4 | 4 khía cạnh / 4 quý |
| `grid-2x2` | Lưới 2×2 | 4 | Ma trận, SWOT |
| `hero-left-3` | 1 chính trái + 3 phụ phải | 4 | `modules[0]` là ô chính bên trái |
| `hero-left-2` | 1 chính trái + 2 phụ phải | 3 | `modules[0]` là ô chính bên trái |
| `hero-right-3` | 3 phụ trái + 1 chính phải | 4 | `modules[3]` là ô chính bên phải |
| `hero-right-2` | 2 phụ trái + 1 chính phải | 3 | `modules[2]` là ô chính bên phải |
| `hero-top-3` | 1 chính trên + 3 phụ dưới | 4 | `modules[0]` là ô chính phía trên |
| `hero-top-2` | 1 chính trên + 2 phụ dưới | 3 | `modules[0]` là ô chính phía trên |
| `hero-bottom-3` | 3 phụ trên + 1 chính dưới | 4 | `modules[3]` là ô chính phía dưới |
| `hero-bottom-2` | 2 phụ trên + 1 chính dưới | 3 | `modules[2]` là ô chính phía dưới |

**Tỷ lệ bất đối xứng (`moduleWeights`):** Tùy chọn mảng số dương tương ứng số module. Ví dụ `three-columns` với `"moduleWeights": [1, 1, 2]` tạo tỷ lệ **`1/4 : 1/4 : 1/2`**.

---

## 4. Danh sách 12 thành phần hỗ trợ (`components[].type`)

1. **`text`**: `{ "type": "text", "mode": "bullets" | "paragraph", "content": "...", "bullets": ["..."], "fontSize"?: "sm" | "md" | "lg" }`
2. **`kpi`**: `{ "type": "kpi", "value": "142,8", "unit"?: "tỷ", "label": "...", "trend"?: "up" | "down" | "neutral", "trendText"?: "+18,4% YoY", "align"?: "left" | "center" | "right" }`
3. **`chart`**: `{ "type": "chart", "chartType": "bar" | "hbar" | "line" | "pie" | "donut", "title"?: "...", "centerText"?: "142,8 tỷ", "labels": ["Q1","Q2"], "series": [{ "name": "2026", "values": [10, 20] }], "showLegend": true, "showValues": true }`
4. **`table`**: `{ "type": "table", "headers": ["Cột 1","Cột 2"], "rows": [["A","1"],["B","2"]] }`
5. **`image`**: `{ "type": "image", "dataUrl": "data:image/png;base64,...", "caption"?: "...", "fit": "contain" | "cover" }`
6. **`icon-label`**: `{ "type": "icon-label", "iconName": "...", "title": "...", "description": "..." }`
7. **`big-icon`**: `{ "type": "big-icon", "iconName": "...", "showCaption": true, "caption": "...", "size"?: "md" | "lg" | "xl" }`
8. **`callout`**: `{ "type": "callout", "tone": "info" | "success" | "warning" | "danger", "label": "KẾT LUẬN", "text": "..." }`
9. **`progress-bar`**: `{ "type": "progress-bar", "tone"?: "accent" | "primary" | "success" | "warning", "items": [{ "label": "...", "value": 85, "max": 100, "displayText"?: "85%" }] }`
10. **`badges`**: `{ "type": "badges", "items": [{ "text": "Hoàn thành", "tone": "neutral" | "primary" | "success" | "warning" | "danger" }] }`
11. **`divider`**: `{ "type": "divider", "label"?: "HÀNH ĐỘNG", "align"?: "left" | "center" }`
12. **`mini-steps`**: `{ "type": "mini-steps", "direction"?: "horizontal" | "vertical", "items": [{ "title": "Bước 1", "description"?: "..." }] }`

**`iconName` hợp lệ:** `trending-up`, `target`, `shield-check`, `users`, `lightbulb`, `bar-chart`, `clock`, `globe`, `layers`, `award`, `alert`, `check`, `briefcase`, `cpu`, `rocket`, `dollar`.

**`style` cho Module/SubModule:** `"card"` (mặc định), `"tinted"`, `"minimal"`.

---

## 5. Ví dụ Slide JSON hoàn chỉnh (có `subModules` đệ quy & tỷ lệ bất đối xứng)

```json
{
  "kicker": "TỔNG QUAN KẾ HOẠCH 2027",
  "actionTitle": "Chuyển dịch sang sản phẩm số giúp biên lợi nhuận đạt mục tiêu 27% trong năm 2027",
  "subtitle": "So sánh hiện trạng, tỷ trọng đóng góp và lộ trình thực thi",
  "layoutId": "three-columns",
  "moduleWeights": [1, 1, 2],
  "source": "Ban Chiến lược & Tài chính, 12/2026",
  "modules": [
    {
      "title": "Mục tiêu trọng tâm",
      "style": "tinted",
      "components": [
        {
          "type": "kpi",
          "value": "27,0",
          "unit": "%",
          "label": "Biên lợi nhuận mục tiêu",
          "trend": "up",
          "trendText": "+2,4 điểm % so với 2026",
          "align": "center"
        },
        {
          "type": "badges",
          "items": [
            { "text": "Ưu tiên P1", "tone": "warning" },
            { "text": "Đã duyệt", "tone": "success" }
          ]
        }
      ]
    },
    {
      "title": "Cơ cấu doanh thu",
      "style": "card",
      "components": [
        {
          "type": "chart",
          "chartType": "donut",
          "title": "Tỷ trọng 2027",
          "centerText": "650 tỷ",
          "labels": ["Giải pháp số", "Tư vấn", "Khác"],
          "series": [{ "name": "2027", "values": [55, 30, 15] }],
          "showLegend": false,
          "showValues": true
        }
      ]
    },
    {
      "title": "Thực thi & Tiến độ",
      "style": "card",
      "subDirection": "vertical",
      "subModules": [
        {
          "title": "Quy trình triển khai",
          "style": "minimal",
          "weight": 1,
          "components": [
            {
              "type": "mini-steps",
              "direction": "horizontal",
              "items": [
                { "title": "Q1: Chuẩn hóa", "description": "Khóa KPI & ngân sách" },
                { "title": "Q2: Mở rộng", "description": "Ký mới 20 KH B2B" },
                { "title": "Q3: Tăng tốc", "description": "Ra mắt gói 2.0" }
              ]
            }
          ]
        },
        {
          "title": "Tiến độ & Kết luận",
          "style": "tinted",
          "weight": 1.2,
          "showTitle": false,
          "components": [
            {
              "type": "progress-bar",
              "tone": "accent",
              "items": [
                { "label": "Sẵn sàng công nghệ", "value": 82, "max": 100 },
                { "label": "Tuyển dụng đội ngũ", "value": 65, "max": 100 }
              ]
            },
            {
              "type": "callout",
              "tone": "info",
              "label": "KHUYẾN NGHỊ",
              "text": "Ưu tiên giải ngân ngân sách tuyển dụng trong Q1 để giữ đúng tiến độ ra mắt Q3."
            }
          ]
        }
      ]
    }
  ]
}
```

---

## 6. Kiểm tra nhanh bằng terminal trước khi tải lên ứng dụng

```bash
node scripts/validate-deck.mjs path/to/generated-slide.json
```

Sau khi script báo hợp lệ, mở **Modular Deck Studio** → nhấn **`Nhập JSON`** → chọn tệp vừa tạo để xem trước, chỉnh sửa trực tiếp hoặc xuất `.pptx`.
