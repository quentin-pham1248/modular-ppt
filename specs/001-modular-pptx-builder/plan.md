# Implementation Plan: Modular Corporate PowerPoint Builder

**Branch**: `001-modular-pptx-builder` | **Date**: 2026-12-20 | **Spec**: [spec.md](./spec.md)

## Summary

Xây dựng **Web App độc lập (client-side SPA)** cho phép thiết kế slide PowerPoint theo chuẩn báo cáo doanh nghiệp và phong cách mô-đun 3–4 cấu phần. Hệ thống sử dụng một mô hình dữ liệu JSON thống nhất (`Deck → BrandKit → Slide → Module → SlideComponent`) và một **hệ lưới tọa độ duy nhất (16:9 inch)** để vừa hiển thị bản xem trước WYSIWYG, vừa biên dịch trực tiếp thành tệp `.pptx` native hoàn toàn bằng `pptxgenjs` (text, shape, table và chart bar/line/pie đều sửa trực tiếp được trong PowerPoint). Dữ liệu được tự động lưu trên trình duyệt (`localStorage`) kèm xuất/nhập tệp dự án JSON.

## Technical Context

**Language/Version**: TypeScript 5.x, HTML5, CSS3 (Node.js 20+ tooling)

**Primary Dependencies**: React 19, Vite, Tailwind CSS, `pptxgenjs`, `@dnd-kit/core`, `@dnd-kit/sortable`, `lucide-react`

**Storage**: Client-side `localStorage` (`modular_pptx_state_v1`) + xuất/nhập tệp dự án `.json`

**Testing**: Vitest + React Testing Library (unit tests cho layout engine, JSON validator, data migrations và PPTX exporter smoke test)

**Target Platform**: Trình duyệt máy tính hiện đại (Chrome, Edge, Firefox, Safari); tệp đầu ra tương thích Microsoft PowerPoint 2016+/365 (Windows & macOS)

**Project Type**: Single-page Web Application (frontend-only, zero backend)

**Performance Goals**: Bản xem trước cập nhật tức thì khi gõ/đổi Brand Kit (< 2 giây cho deck 10 slide); xuất `.pptx` deck 10 slide dưới 3 giây ở phía client

**Constraints**: Không yêu cầu đăng nhập/máy chủ; tỷ lệ cố định 16:9 (`13.333 × 7.5 in`); hỗ trợ 100% ký tự tiếng Việt có dấu; cảnh báo rõ khi chạm giới hạn `localStorage`

**Scale/Scope**: MVP gồm 6 layout chuẩn 3–4 cấu phần, 6 nhóm component cơ bản, đa Brand Kit, quản lý nhiều slide, dữ liệu mẫu dựng sẵn và xuất `.pptx` native

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

- `.specify/memory/constitution.md` hiện là tệp mẫu chưa có nguyên tắc riêng được phê chuẩn.
- Áp dụng nguyên tắc kỹ thuật mặc định cho MVP: **đơn giản (YAGNI)**, **một nguồn sự thật duy nhất (single source of truth)** cho hệ lưới tọa độ, **tách biệt rõ lõi nghiệp vụ (`src/core/`) khỏi giao diện (`src/components/`)**, và **kiểm thử tự động** cho các hàm lõi.
- **Trạng thái Gate**: PASS (không có vi phạm, không có mục phức tạp hóa cần biện minh).

## Project Structure

### Documentation (this feature)

```text
specs/001-modular-pptx-builder/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/
│   └── export-and-storage.md
└── checklists/
    └── requirements.md
```

### Source Code (repository root)

```text
src/
├── types/
│   └── deck.ts              # Types: WorkspaceState, Deck, BrandKit, Slide, Module, SlideComponent
├── core/
│   ├── layouts.ts           # 6 standard 3–4 module layouts in 16:9 inches + percent converter
│   ├── defaults.ts          # Default Brand Kits (2 corporate presets) & sample report deck
│   ├── icons.ts             # Business icon registry (lucide) + SVG→PNG helper for PPTX
│   ├── storage.ts           # localStorage persistence, schema validation, JSON import/export
│   ├── layoutSwitch.ts      # Safe layout switching logic (4↔4, 3→4, 4→3 merge)
│   ├── densityCheck.ts      # Non-blocking text overflow / density warning estimator
│   └── pptxExporter.ts      # Native PptxGenJS compiler (slides, modules, 6 components, footer)
├── components/
│   ├── TopBar.tsx           # Deck title, Brand Kit switcher, Import/Export JSON, Export PPTX
│   ├── SlideSidebar.tsx     # Slide thumbnails, add/duplicate/delete/drag-reorder slides
│   ├── SlideCanvas.tsx      # 16:9 WYSIWYG preview + drag-reorder modules + inline selection
│   ├── ModuleBlockView.tsx  # Renders 1 module + 6 component previews (including Recharts/SVG charts)
│   ├── InspectorPanel.tsx   # Tabs: Slide/Layout, Module & Components editor, Brand Kit manager
│   ├── ComponentEditors.tsx # Focused forms for text, KPI, chart, table, image, icon-label
│   └── BrandKitModal.tsx    # Create/edit/delete Brand Kits (colors, safe Vietnamese fonts, logo, footer)
├── App.tsx                  # Workspace state wiring, auto-save, modals, toasts
├── main.tsx
└── index.css

tests/
├── layouts.test.ts          # Bounds, overlap & slotCount invariants for all 6 layouts
├── storage.test.ts          # JSON validation, malformed input handling & defaults fallback
├── layoutSwitch.test.ts     # 4→4, 3→4, 4→3 preservation rules
└── pptxExporter.test.ts     # Smoke test generating valid .pptx binary/blob with all 6 components
```

**Structure Decision**: Single-project Vite + React SPA tại thư mục gốc repository. Toàn bộ logic nghiệp vụ thuần (layout math, validate JSON, chuyển đổi layout, cảnh báo mật độ chữ, biên dịch `.pptx`) đặt độc lập trong `src/core/` để dễ kiểm thử bằng Vitest mà không phụ thuộc DOM.

## Complexity Tracking

Không có vi phạm Constitution nào cần giải trình.
