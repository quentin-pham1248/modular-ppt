---

description: "Ordered implementation tasks for Modular Corporate PowerPoint Builder"
---

# Tasks: Modular Corporate PowerPoint Builder

**Input**: Design documents from `specs/001-modular-pptx-builder/`
**Prerequisites**: [plan.md](./plan.md), [spec.md](./spec.md), [research.md](./research.md), [data-model.md](./data-model.md), [contracts/export-and-storage.md](./contracts/export-and-storage.md)

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (`US1`, `US2`, `US3`, `US4`)
- Exact file paths are included in every task description.

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Khởi tạo dự án Vite + React + TypeScript + Tailwind CSS + Vitest và cài đặt thư viện cốt lõi.

- [ ] T001 Initialize Vite React TypeScript project configuration in `package.json`, `tsconfig.json`, `vite.config.ts`, `index.html`, and `src/main.tsx`
- [ ] T002 Install runtime and test dependencies (`pptxgenjs`, `@dnd-kit/core`, `@dnd-kit/sortable`, `@dnd-kit/utilities`, `lucide-react`, `tailwindcss`, `@tailwindcss/vite`, `vitest`) in `package.json`
- [ ] T003 [P] Configure global Tailwind styles and safe Vietnamese webfont imports (`Roboto`, `Be Vietnam Pro`) in `src/index.css`

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Khởi tạo kiểu dữ liệu, hệ lưới tọa độ 16:9, dữ liệu mẫu và registry icon dùng chung cho toàn bộ user stories.

- [ ] T004 Create complete TypeScript entity types (`WorkspaceState.schemaVersion`, `Deck.id`, `Deck.title`, `Deck.brandKitId`, `Deck.slides`, `BrandKit.colors`, `BrandKit.fonts`, `BrandKit.logoDataUrl`, `BrandKit.footer`, `Slide.kicker`, `Slide.actionTitle`, `Slide.subtitle`, `Slide.layoutId`, `Slide.source`, `Module.title`, `Module.style`, `SlideComponent` union per `data-model.md`) in `src/types/deck.ts`
- [ ] T005 [P] Implement 6 standard 3–4 module layout definitions in 16:9 inches (`three-columns`, `four-columns`, `grid-2x2`, `hero-left-3`, `hero-top-3`, `timeline-4`) and percentage converter per `contracts/export-and-storage.md` in `src/core/layouts.ts`
- [ ] T006 [P] Implement business icon registry (`lucide-react`) and SVG-to-transparent-PNG rasterizer for PPTX export in `src/core/icons.ts`
- [ ] T007 [P] Create 2 corporate preset Brand Kits and rich Vietnamese sample report deck (`FR-014`) in `src/core/defaults.ts`

**Checkpoint**: Foundation ready — user story implementation can proceed.

---

## Phase 3: User Story 1 - Tạo và thiết kế slide báo cáo theo mô-đun 3–4 cấu phần (Priority: P1) 🎯 MVP

**Goal**: Cho phép tạo slide, chọn 6 layout chuẩn, nhập Action Title, lắp ghép 6 nhóm component, kéo-thả sắp xếp module, đổi layout bảo toàn nội dung và xem trước WYSIWYG 16:9 kèm cảnh báo tràn chữ.

**Independent Test**: Tạo 1 slide với layout 3 cột, thêm KPI + Biểu đồ cột + Bullet, kéo-thả đổi vị trí, chuyển layout và kiểm tra bản xem trước cập nhật chính xác.

- [ ] T008 [P] [US1] Implement safe layout switching (`4→4`, `3→4`, `4→3` with merge option) per `data-model.md` (`Slide.layoutId`, `Slide.modules`) in `src/core/layoutSwitch.ts`
- [ ] T009 [P] [US1] Implement non-blocking text/content density overflow estimator per `data-model.md` in `src/core/densityCheck.ts`
- [ ] T010 [P] [US1] Build module renderer supporting all 6 component types (`text`, `kpi`, `chart`, `table`, `image`, `icon-label`) with crisp SVG bar/line/pie previews in `src/components/ModuleBlockView.tsx`
- [ ] T011 [US1] Build 16:9 WYSIWYG slide canvas with `@dnd-kit` drag-reorder for modules, Action Title/subtitle header, corporate footer, and overflow badges in `src/components/SlideCanvas.tsx`
- [ ] T012 [P] [US1] Build focused editors for all 6 component types (including direct chart data table, table row/col editor, image upload with size guard, icon picker) in `src/components/ComponentEditors.tsx`
- [ ] T013 [US1] Build right inspector panel for Slide/Layout properties, Module style & Component management (including 4→3 layout merge confirmation dialog) in `src/components/InspectorPanel.tsx`

---

## Phase 4: User Story 2 - Xuất file PowerPoint (.pptx) chỉnh sửa trực tiếp (Priority: P1)

**Goal**: Biên dịch bộ báo cáo hoặc slide hiện tại thành tệp `.pptx` native 100% (`pptxgenjs`) với văn bản, hình khối, bảng, biểu đồ cột/đường/tròn chỉnh sửa trực tiếp trong PowerPoint.

**Independent Test**: Xuất bộ báo cáo mẫu ra `.pptx`, xác nhận tải xuống thành công và cấu trúc XML chứa native text, table và chart.

- [ ] T014 [US2] Implement native `pptxgenjs` exporter (`exportDeckToPptx`) mapping header, Action Title, divider, modules, all 6 components (`addChart`, `addTable`, `addText`, `addImage`), icon PNGs, and footer per `contracts/export-and-storage.md` in `src/core/pptxExporter.ts`
- [ ] T015 [US2] Wire export actions (entire deck & current slide) with progress/toast feedback in `src/components/TopBar.tsx` and `src/App.tsx`

---

## Phase 5: User Story 3 - Cấu hình và áp dụng đa Brand Kit (Priority: P2)

**Goal**: Tạo, sửa, xóa và chuyển đổi tức thì giữa nhiều Brand Kit (màu sắc, font tiếng Việt an toàn, logo, footer).

**Independent Test**: Tạo Brand Kit thứ hai, chuyển đổi áp dụng cho toàn bộ deck và thấy cả bản xem trước lẫn tệp `.pptx` xuất ra đồng bộ.

- [ ] T016 [US3] Build Brand Kit manager modal (colors picker, `SafeFontFamily` selector, logo upload, footer defaults, create/duplicate/delete) per `data-model.md` (`BrandKit.colors`, `BrandKit.fonts`, `BrandKit.logoDataUrl`, `BrandKit.footer`) in `src/components/BrandKitModal.tsx`
- [ ] T017 [US3] Integrate instant Brand Kit switcher into `src/components/TopBar.tsx` and apply theme tokens live across `src/components/SlideCanvas.tsx` and `src/components/ModuleBlockView.tsx`

---

## Phase 6: User Story 4 - Quản lý nhiều slide và lưu trữ cục bộ trên trình duyệt (Priority: P2)

**Goal**: Thêm/nhân bản/xóa/kéo-thả sắp xếp slide, tự động lưu `localStorage`, xuất/nhập tệp dự án JSON có kiểm tra hợp lệ dữ liệu.

**Independent Test**: Tải lại trang trình duyệt giữ nguyên toàn bộ slide và Brand Kit; xuất JSON rồi nhập lại khôi phục chính xác; file JSON lỗi hiển thị thông báo tiếng Việt rõ ràng.

- [ ] T018 [P] [US4] Implement `localStorage` persistence (`STORAGE_KEY`), safe quota error handling, JSON serialization, and strict schema validation per `contracts/export-and-storage.md` in `src/core/storage.ts`
- [ ] T019 [P] [US4] Build slide thumbnail sidebar with add/duplicate/delete and `@dnd-kit` drag-reorder in `src/components/SlideSidebar.tsx`
- [ ] T020 [US4] Wire workspace state, debounced auto-save, JSON import/export UI, and Vietnamese toast notifications in `src/App.tsx`

---

## Phase 7: Verification & Polish

**Purpose**: Kiểm thử tự động cho toàn bộ logic lõi, build kiểm tra lỗi TypeScript và xác minh chất lượng.

- [ ] T021 [P] Write unit tests for layout bounds, non-overlap & slotCount invariants in `tests/layouts.test.ts`
- [ ] T022 [P] Write unit tests for `4→4`, `3→4`, `4→3` layout switch preservation in `tests/layoutSwitch.test.ts`
- [ ] T023 [P] Write unit tests for JSON validation, malformed inputs & defaults fallback in `tests/storage.test.ts`
- [ ] T024 [P] Write PPTX exporter smoke test covering all 6 component types in `tests/pptxExporter.test.ts`
- [ ] T025 Run `npm test` and `npm run build` and fix any TypeScript, lint, or test issues

---

## Dependencies & Execution Order

- **Phase 1 (Setup)** → **Phase 2 (Foundational)** → **Phases 3–6 (US1–US4)** → **Phase 7 (Verification & Polish)**
- `US1`, `US2`, `US3`, `US4` đều dùng chung `src/types/deck.ts` và `src/core/layouts.ts` từ Phase 2.
- MVP hoàn chỉnh được bàn giao khi hoàn tất **US1 + US2 + US3 + US4** cùng bộ kiểm thử Phase 7.
