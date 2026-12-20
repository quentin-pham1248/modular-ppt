# Modular Deck Studio

A client-side web app for building executive **16:9 corporate presentations** with a recursive modular layout engine and exporting **100% native, editable PowerPoint (`.pptx`)** files.

Built with **React 19**, **TypeScript**, **Vite**, **Tailwind CSS v4**, **`pptxgenjs`**, **`@dnd-kit`**, and **`lucide-react`**.

---

## Key Features

- **Single-Cell Dynamic Layout Engine**
  - New slides start from a **single cell** (`single`) spanning the full 16:9 content area (`12.333 × 5.15 in`).
  - Actively split any cell **Vertical** (teal) or **Horizontal** (dark), up to **6 nested levels** deep (`MAX_SPLIT_DEPTH = 6`).
  - Adjust relative cell sizes with **`0.25×`, `0.5×`, `1×`, `1.5×`, `2×`, `3×`, `4×`, `5×`** weights, add up to 4 sibling cells per container, or merge cells back without losing content.
  - Legacy multi-module layouts (`2 Columns`, `3 Columns`, `4 Columns`, `2×2 Grid`, `Hero Left/Right/Top/Bottom`) remain supported for backward compatibility and can be converted to a single cell anytime.

- **12 Modular Components (A–Z)**
  1. **Badges** — status tags with color tones
  2. **Big Icon** — oversized vector icon with optional caption (`md`, `lg`, `xl`)
  3. **Callout** — highlighted takeaway box (`info`, `success`, `warning`, `danger`)
  4. **Chart** — native PPTX `bar`, `hbar`, `line`, `pie`, and `donut` charts (editable data in PowerPoint)
  5. **Divider** — section divider with optional label (`left` / `center`)
  6. **Icon + Label** — icon badge + heading/description with **`Show icon`** toggle and **`Left / Center / Right`** alignment
  7. **Image** — PNG/JPG/WebP/SVG upload with `contain` / `cover` fit and caption
  8. **KPI Card** — metric, unit, label, alignment (`Left / Center / Right`), and optional trend indicator (`Up / Down / Flat / Hidden`)
  9. **Mini Steps** — horizontal or vertical process flow (2–5 steps)
  10. **Progress Bar** — horizontal progress meters with color tones
  11. **Table** — editable rows and columns
  12. **Text** — bullet list or short paragraph (`sm`, `md`, `lg`)

- **Frame Styles & Live Preview**
  - Each cell supports **`Card`** and **`Tinted`** styles, show/hide title, drag-and-drop reordering, and content density warnings (`Overflow` / `Nearly full`).
  - Uses a single 16:9 inch coordinate system (`13.333 × 7.5 in`) shared between the live preview and PowerPoint export.

- **Brand Kits**
  - Create, duplicate, edit, and switch between multiple Brand Kits (palette, heading/body safe fonts, top-right logo up to 500KB, footer company/confidential label, page numbers).

- **Local Persistence & JSON Backup**
  - Auto-saves workspace state to browser `localStorage` (`modular_pptx_state_v1`) with quota warnings.
  - Export/import `.json` backups (supports full workspace, single deck, or single slide payloads).

- **Native PowerPoint Export**
  - Export the **entire deck** or **current slide** directly in the browser to `.pptx` using `pptxgenjs` (zero backend required).

---

## Tech Stack

| Layer | Technology |
|---|---|
| UI | React 19, TypeScript 5.8, Tailwind CSS v4, `lucide-react` |
| Drag & Drop | `@dnd-kit/core`, `@dnd-kit/sortable` |
| PPTX Export | `pptxgenjs` |
| Build & Dev | Vite 6 |
| Testing | Vitest (`node` environment) |

---

## Getting Started

```bash
# Install dependencies
npm install

# Start development server
npm run dev

# Run unit tests
npm test

# Watch mode for tests
npm run test:watch

# Type-check & build production bundle
npm run build

# Preview production build
npm run preview
```

---

## Project Structure

```text
modular-ppt/
├── index.html                  # App entry HTML
├── package.json                # Dependencies and npm scripts
├── tsconfig.json               # TypeScript configuration
├── vite.config.ts              # Vite + Vitest configuration
├── src/
│   ├── main.tsx                # React root bootstrap
│   ├── index.css               # Global & Tailwind styles
│   ├── App.tsx                 # Workspace state, deck/slide actions, JSON & PPTX orchestration
│   ├── types/
│   │   └── deck.ts             # Data schema (Workspace, Deck, BrandKit, Slide, Module, Components)
│   ├── core/                   # Pure business logic (DOM-independent, unit-tested)
│   │   ├── defaults.ts         # Default Brand Kits, safe fonts, sample deck
│   │   ├── layouts.ts          # 16:9 layout geometry & weight-based rect splitting
│   │   ├── layoutSwitch.ts     # Recursive split/merge tree utilities & safe layout switching
│   │   ├── densityCheck.ts     # Cell overflow / density warnings
│   │   ├── icons.ts            # Business icon registry & SVG-to-PNG rasterizer for PPTX
│   │   ├── pptxExporter.ts     # Native 16:9 .pptx generator
│   │   └── storage.ts          # localStorage persistence & JSON schema validation/import
│   └── components/             # Studio UI components
│       ├── TopBar.tsx          # Header toolbar (Brand Kit, Import/Save JSON, Export PPTX)
│       ├── SlideSidebar.tsx    # Reorderable slide list & live layout thumbnails
│       ├── SlideCanvas.tsx     # 16:9 interactive slide canvas
│       ├── ModuleBlockView.tsx # Recursive cell & component preview renderer
│       ├── InspectorPanel.tsx  # Slide Header, Layout (Vertical/Horizontal), Cell & A–Z Components
│       ├── ComponentEditors.tsx# Editors for all 12 component types
│       └── BrandKitModal.tsx   # Brand Kit manager modal
└── tests/                      # Vitest unit tests
    ├── layouts.test.ts
    ├── layoutSwitch.test.ts
    ├── pptxExporter.test.ts
    ├── storage.test.ts
    └── subModules.test.ts
```
