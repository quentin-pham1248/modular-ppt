# Contracts: Layout Engine, PPTX Exporter & Storage

**Feature**: `001-modular-pptx-builder` | **Date**: 2026-12-20

## 1. Layout Coordinate Resolver Contract

Module: `src/core/layouts.ts`

```ts
export interface RectInches {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface LayoutDefinition {
  id: LayoutId;
  name: string;
  description: string;
  slotCount: 3 | 4;
  slots: RectInches[];
  isTimeline?: boolean;
}

export function getLayoutDefinition(layoutId: LayoutId): LayoutDefinition;
export function rectToPercentStyle(rect: RectInches): {
  left: string;
  top: string;
  width: string;
  height: string;
};
```

**Invariants**:
- Mọi slot đều nằm gọn trong vùng body (`x >= 0.5`, `x + w <= 12.833`, `y >= 1.6`, `y + h <= 6.75`).
- Các slot trong cùng một layout không chồng lấn nhau.
- `slots.length === slotCount`.

## 2. PPTX Export Contract

Module: `src/core/pptxExporter.ts`

```ts
export interface ExportOptions {
  scope: 'deck' | 'current-slide';
  activeSlideId?: string;
}

export async function exportDeckToPptx(
  deck: Deck,
  brandKit: BrandKit,
  options?: ExportOptions
): Promise<{ fileName: string; slideCount: number }>;
```

**Mapping Guarantees**:
- `pres.layout = 'LAYOUT_WIDE'` (`13.333 × 7.5 in`).
- Header, Action Title, Subtitle, Divider, Module Title, Footer (`Source`, `confidentialLabel`, `pageNumber`), `text`, `kpi`, `icon-label` text → **native PowerPoint text boxes & shapes**.
- `chart` (`bar` | `line` | `pie`) → **native `slide.addChart(...)`**.
- `table` → **native `slide.addTable(...)`**.
- `image` → `slide.addImage({ data, x, y, w, h, sizing })` giữ đúng tỷ lệ ảnh.
- `icon-label` icon → PNG data URL trong suốt (rasterize từ SVG chuẩn màu `BrandKit.colors.primary/accent`) đặt bên trái text box native.
- Tên file tải về được sanitize từ `deck.title`, đuôi `.pptx`.

## 3. Storage & Project JSON Contract

Module: `src/core/storage.ts`

```ts
export const STORAGE_KEY = 'modular_pptx_state_v1';

export function loadWorkspaceState(): WorkspaceState;
export function saveWorkspaceState(state: WorkspaceState): { ok: true } | { ok: false; reason: 'quota' | 'unknown' };
export function serializeWorkspaceJson(state: WorkspaceState): string;
export function parseAndValidateWorkspaceJson(raw: string):
  | { ok: true; state: WorkspaceState }
  | { ok: false; error: string };
```

**Invariants**:
- Khi `localStorage` trống hoặc dữ liệu lỗi, `loadWorkspaceState()` luôn trả về workspace hợp lệ với Brand Kit mặc định và 1 bộ slide mẫu báo cáo doanh nghiệp (`FR-014`).
- `parseAndValidateWorkspaceJson` không bao giờ throw exception ra UI; trả thông báo lỗi tiếng Việt cụ thể khi file JSON không hợp lệ.
