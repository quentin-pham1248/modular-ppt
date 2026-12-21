import type { LayoutId, SplitDirection } from '../types/deck';

/** Standard PowerPoint Widescreen 16:9 canvas dimensions in inches */
export const SLIDE_WIDTH_IN = 13.333;
export const SLIDE_HEIGHT_IN = 7.5;

export const BODY_LEFT = 0.5;
export const BODY_TOP = 1.6;
export const BODY_RIGHT = 12.833;
export const BODY_BOTTOM = 6.75;
export const BODY_WIDTH = BODY_RIGHT - BODY_LEFT; // 12.333 in
export const BODY_HEIGHT = BODY_BOTTOM - BODY_TOP; // 5.15 in
export const GUTTER = 0.25;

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
  slotCount: 1 | 2 | 3 | 4;
  slots: RectInches[];
  isTimeline?: boolean;
}

function round3(n: number): number {
  return Math.round(n * 1000) / 1000;
}

function equalColumns(count: 2 | 3 | 4): RectInches[] {
  const w = (BODY_WIDTH - GUTTER * (count - 1)) / count;
  return Array.from({ length: count }, (_, i) => ({
    x: round3(BODY_LEFT + i * (w + GUTTER)),
    y: BODY_TOP,
    w: round3(w),
    h: BODY_HEIGHT,
  }));
}

function grid2x2(): RectInches[] {
  const w = (BODY_WIDTH - GUTTER) / 2;
  const h = (BODY_HEIGHT - GUTTER) / 2;
  return [
    { x: BODY_LEFT, y: BODY_TOP, w: round3(w), h: round3(h) },
    { x: round3(BODY_LEFT + w + GUTTER), y: BODY_TOP, w: round3(w), h: round3(h) },
    { x: BODY_LEFT, y: round3(BODY_TOP + h + GUTTER), w: round3(w), h: round3(h) },
    { x: round3(BODY_LEFT + w + GUTTER), y: round3(BODY_TOP + h + GUTTER), w: round3(w), h: round3(h) },
  ];
}

function heroLeftCount(rightCount: 2 | 3): RectInches[] {
  const leftW = round3((BODY_WIDTH - GUTTER) * 0.52);
  const rightX = round3(BODY_LEFT + leftW + GUTTER);
  const rightW = round3(BODY_RIGHT - rightX);
  const subH = (BODY_HEIGHT - GUTTER * (rightCount - 1)) / rightCount;
  return [
    { x: BODY_LEFT, y: BODY_TOP, w: leftW, h: BODY_HEIGHT },
    ...Array.from({ length: rightCount }, (_, i) => ({
      x: rightX,
      y: round3(BODY_TOP + (subH + GUTTER) * i),
      w: rightW,
      h: round3(subH),
    })),
  ];
}

function heroTopCount(bottomCount: 2 | 3): RectInches[] {
  const topH = round3((BODY_HEIGHT - GUTTER) * 0.48);
  const bottomY = round3(BODY_TOP + topH + GUTTER);
  const bottomH = round3(BODY_BOTTOM - bottomY);
  const subW = (BODY_WIDTH - GUTTER * (bottomCount - 1)) / bottomCount;
  return [
    { x: BODY_LEFT, y: BODY_TOP, w: BODY_WIDTH, h: topH },
    ...Array.from({ length: bottomCount }, (_, i) => ({
      x: round3(BODY_LEFT + (subW + GUTTER) * i),
      y: bottomY,
      w: round3(subW),
      h: bottomH,
    })),
  ];
}

function heroRightCount(leftCount: 2 | 3): RectInches[] {
  const rightW = round3((BODY_WIDTH - GUTTER) * 0.52);
  const leftW = round3(BODY_WIDTH - GUTTER - rightW);
  const rightX = round3(BODY_LEFT + leftW + GUTTER);
  const subH = (BODY_HEIGHT - GUTTER * (leftCount - 1)) / leftCount;
  return [
    ...Array.from({ length: leftCount }, (_, i) => ({
      x: BODY_LEFT,
      y: round3(BODY_TOP + (subH + GUTTER) * i),
      w: leftW,
      h: round3(subH),
    })),
    { x: rightX, y: BODY_TOP, w: rightW, h: BODY_HEIGHT },
  ];
}

function heroBottomCount(topCount: 2 | 3): RectInches[] {
  const bottomH = round3((BODY_HEIGHT - GUTTER) * 0.48);
  const topH = round3(BODY_HEIGHT - GUTTER - bottomH);
  const bottomY = round3(BODY_TOP + topH + GUTTER);
  const subW = (BODY_WIDTH - GUTTER * (topCount - 1)) / topCount;
  return [
    ...Array.from({ length: topCount }, (_, i) => ({
      x: round3(BODY_LEFT + (subW + GUTTER) * i),
      y: BODY_TOP,
      w: round3(subW),
      h: topH,
    })),
    { x: BODY_LEFT, y: bottomY, w: BODY_WIDTH, h: bottomH },
  ];
}

export const LAYOUT_DEFINITIONS: LayoutDefinition[] = [
  {
    id: 'two-columns',
    name: '2 Columns',
    description: 'Two balanced content blocks.',
    slotCount: 2,
    slots: equalColumns(2),
  },
  {
    id: 'three-columns',
    name: '3 Columns',
    description: 'Three parallel pillars.',
    slotCount: 3,
    slots: equalColumns(3),
  },
  {
    id: 'four-columns',
    name: '4 Columns',
    description: 'Four horizontal items or metrics.',
    slotCount: 4,
    slots: equalColumns(4),
  },
  {
    id: 'grid-2x2',
    name: '2×2 Grid',
    description: 'Matrix, SWOT, or four equal quadrants.',
    slotCount: 4,
    slots: grid2x2(),
  },
  {
    id: 'hero-left-3',
    name: 'Hero Left + 3',
    description: 'Main focus on the left, 3 items on the right.',
    slotCount: 4,
    slots: heroLeftCount(3),
  },
  {
    id: 'hero-left-2',
    name: 'Hero Left + 2',
    description: 'Main focus on the left, 2 items on the right.',
    slotCount: 3,
    slots: heroLeftCount(2),
  },
  {
    id: 'hero-right-3',
    name: 'Hero Right + 3',
    description: '3 items on the left, main focus on the right.',
    slotCount: 4,
    slots: heroRightCount(3),
  },
  {
    id: 'hero-right-2',
    name: 'Hero Right + 2',
    description: '2 items on the left, main focus on the right.',
    slotCount: 3,
    slots: heroRightCount(2),
  },
  {
    id: 'hero-top-3',
    name: 'Hero Top + 3',
    description: 'Overview on top, 3 items below.',
    slotCount: 4,
    slots: heroTopCount(3),
  },
  {
    id: 'hero-top-2',
    name: 'Hero Top + 2',
    description: 'Overview on top, 2 items below.',
    slotCount: 3,
    slots: heroTopCount(2),
  },
  {
    id: 'hero-bottom-3',
    name: 'Hero Bottom + 3',
    description: '3 items on top, main focus below.',
    slotCount: 4,
    slots: heroBottomCount(3),
  },
  {
    id: 'hero-bottom-2',
    name: 'Hero Bottom + 2',
    description: '2 items on top, main focus below.',
    slotCount: 3,
    slots: heroBottomCount(2),
  },
];

export const SINGLE_LAYOUT_DEFINITION: LayoutDefinition = {
  id: 'single',
  name: 'Single cell',
  description: 'Start from one cell and split vertically or horizontally.',
  slotCount: 1,
  slots: [{ x: BODY_LEFT, y: BODY_TOP, w: BODY_WIDTH, h: BODY_HEIGHT }],
};

export const LAYOUT_MAP: Record<LayoutId, LayoutDefinition> = LAYOUT_DEFINITIONS.reduce(
  (acc, item) => {
    acc[item.id] = item;
    return acc;
  },
  { single: SINGLE_LAYOUT_DEFINITION } as Record<LayoutId, LayoutDefinition>
);

export function getLayoutDefinition(layoutId: LayoutId): LayoutDefinition {
  return LAYOUT_MAP[layoutId] ?? LAYOUT_DEFINITIONS[0];
}

export function rectToPercentStyle(rect: RectInches): {
  left: string;
  top: string;
  width: string;
  height: string;
} {
  return {
    left: `${(rect.x / SLIDE_WIDTH_IN) * 100}%`,
    top: `${(rect.y / SLIDE_HEIGHT_IN) * 100}%`,
    width: `${(rect.w / SLIDE_WIDTH_IN) * 100}%`,
    height: `${(rect.h / SLIDE_HEIGHT_IN) * 100}%`,
  };
}

/**
 * Splits a rectangular area either vertically (stacked rows) or horizontally (side-by-side columns)
 * proportionally to `weights` (default 1 for invalid/missing weights).
 */
export function splitRectByWeights(
  innerRect: RectInches,
  weights: number[],
  direction: SplitDirection,
  gapIn = 0.12
): RectInches[] {
  if (weights.length === 0) return [];
  const safeWeights = weights.map((w) => (typeof w === 'number' && Number.isFinite(w) && w > 0 ? w : 1));
  const totalWeight = safeWeights.reduce((sum, w) => sum + w, 0);
  const totalGap = gapIn * Math.max(0, safeWeights.length - 1);

  if (direction === 'horizontal') {
    const availableW = Math.max(0.4, innerRect.w - totalGap);
    let cursorX = innerRect.x;
    return safeWeights.map((weight, idx) => {
      const isLast = idx === safeWeights.length - 1;
      const w = isLast
        ? round3(innerRect.x + innerRect.w - cursorX)
        : round3((availableW * weight) / totalWeight);
      const rect: RectInches = {
        x: round3(cursorX),
        y: round3(innerRect.y),
        w: Math.max(0.25, w),
        h: round3(innerRect.h),
      };
      cursorX = round3(cursorX + w + gapIn);
      return rect;
    });
  }

  const availableH = Math.max(0.4, innerRect.h - totalGap);
  let cursorY = innerRect.y;
  return safeWeights.map((weight, idx) => {
    const isLast = idx === safeWeights.length - 1;
    const h = isLast
      ? round3(innerRect.y + innerRect.h - cursorY)
      : round3((availableH * weight) / totalWeight);
    const rect: RectInches = {
      x: round3(innerRect.x),
      y: round3(cursorY),
      w: round3(innerRect.w),
      h: Math.max(0.25, h),
    };
    cursorY = round3(cursorY + h + gapIn);
    return rect;
  });
}

/** Convenience wrapper for vertical splits */
export function splitRectVertically(
  innerRect: RectInches,
  weights: number[],
  gapIn = 0.12
): RectInches[] {
  return splitRectByWeights(innerRect, weights, 'vertical', gapIn);
}

export const COLUMN_WEIGHT_OPTIONS = [0.25, 0.5, 1, 1.5, 2, 3, 4, 5];

/** Normalizes module weight array to match a layout's slotCount. */
export function normalizeModuleWeights(slotCount: number, weights?: number[]): number[] {
  return Array.from({ length: slotCount }, (_, i) => {
    const raw = weights?.[i];
    return typeof raw === 'number' && Number.isFinite(raw) && raw > 0 ? raw : 1;
  });
}

/** Normalizes column width weight array to match a table or key-value column count. */
export function normalizeColumnWeights(
  colCount: number,
  weights?: number[],
  defaultWeights?: number[]
): number[] {
  return Array.from({ length: colCount }, (_, i) => {
    const raw = weights?.[i];
    if (typeof raw === 'number' && Number.isFinite(raw) && raw > 0) return raw;
    const fallback = defaultWeights?.[i];
    return typeof fallback === 'number' && Number.isFinite(fallback) && fallback > 0 ? fallback : 1;
  });
}

/** Converts relative column weights to absolute widths summing exactly to `totalWidth`. */
export function computeColumnWidths(
  totalWidth: number,
  colCount: number,
  weights?: number[],
  defaultWeights?: number[]
): number[] {
  if (colCount <= 0) return [];
  const safe = normalizeColumnWeights(colCount, weights, defaultWeights);
  const totalWeight = safe.reduce((sum, w) => sum + w, 0);
  let used = 0;
  return safe.map((w, idx) => {
    if (idx === safe.length - 1) return round3(Math.max(0.05, totalWidth - used));
    const cw = round3((totalWidth * w) / totalWeight);
    used = round3(used + cw);
    return cw;
  });
}

/**
 * Resolves exact 16:9 inch rectangles for a slide's top-level modules,
 * supporting asymmetric relative weights (e.g. [1, 1, 2] => 1/4 : 1/4 : 1/2).
 */
export function resolveSlideSlots(layoutId: LayoutId, moduleWeights?: number[]): RectInches[] {
  const def = getLayoutDefinition(layoutId);
  const w = normalizeModuleWeights(def.slotCount, moduleWeights);
  const isUniform = w.every((val) => val === w[0]);

  if (isUniform) {
    return def.slots;
  }

  const bodyRect: RectInches = {
    x: BODY_LEFT,
    y: BODY_TOP,
    w: BODY_WIDTH,
    h: BODY_HEIGHT,
  };

  switch (layoutId) {
    case 'single':
      return [bodyRect];

    case 'two-columns':
    case 'three-columns':
    case 'four-columns':
      return splitRectByWeights(bodyRect, w, 'horizontal', GUTTER);

    case 'grid-2x2': {
      const topRow = w[0] + w[1];
      const botRow = w[2] + w[3];
      const [rowTop, rowBot] = splitRectByWeights(bodyRect, [topRow, botRow], 'vertical', GUTTER);
      const [tl, tr] = splitRectByWeights(rowTop, [w[0], w[1]], 'horizontal', GUTTER);
      const [bl, br] = splitRectByWeights(rowBot, [w[2], w[3]], 'horizontal', GUTTER);
      return [tl, tr, bl, br];
    }

    case 'hero-left-3': {
      const rightWeightAvg = (w[1] + w[2] + w[3]) / 3;
      const [left, right] = splitRectByWeights(
        bodyRect,
        [w[0], rightWeightAvg],
        'horizontal',
        GUTTER
      );
      const rightSlots = splitRectByWeights(right, [w[1], w[2], w[3]], 'vertical', GUTTER);
      return [left, ...rightSlots];
    }

    case 'hero-left-2': {
      const rightWeightAvg = (w[1] + w[2]) / 2;
      const [left, right] = splitRectByWeights(
        bodyRect,
        [w[0], rightWeightAvg],
        'horizontal',
        GUTTER
      );
      const rightSlots = splitRectByWeights(right, [w[1], w[2]], 'vertical', GUTTER);
      return [left, ...rightSlots];
    }

    case 'hero-right-3': {
      const leftWeightAvg = (w[0] + w[1] + w[2]) / 3;
      const [left, right] = splitRectByWeights(
        bodyRect,
        [leftWeightAvg, w[3]],
        'horizontal',
        GUTTER
      );
      const leftSlots = splitRectByWeights(left, [w[0], w[1], w[2]], 'vertical', GUTTER);
      return [...leftSlots, right];
    }

    case 'hero-right-2': {
      const leftWeightAvg = (w[0] + w[1]) / 2;
      const [left, right] = splitRectByWeights(
        bodyRect,
        [leftWeightAvg, w[2]],
        'horizontal',
        GUTTER
      );
      const leftSlots = splitRectByWeights(left, [w[0], w[1]], 'vertical', GUTTER);
      return [...leftSlots, right];
    }

    case 'hero-top-3': {
      const bottomWeightAvg = (w[1] + w[2] + w[3]) / 3;
      const [top, bottom] = splitRectByWeights(
        bodyRect,
        [w[0], bottomWeightAvg],
        'vertical',
        GUTTER
      );
      const bottomSlots = splitRectByWeights(bottom, [w[1], w[2], w[3]], 'horizontal', GUTTER);
      return [top, ...bottomSlots];
    }

    case 'hero-top-2': {
      const bottomWeightAvg = (w[1] + w[2]) / 2;
      const [top, bottom] = splitRectByWeights(
        bodyRect,
        [w[0], bottomWeightAvg],
        'vertical',
        GUTTER
      );
      const bottomSlots = splitRectByWeights(bottom, [w[1], w[2]], 'horizontal', GUTTER);
      return [top, ...bottomSlots];
    }

    case 'hero-bottom-3': {
      const topWeightAvg = (w[0] + w[1] + w[2]) / 3;
      const [top, bottom] = splitRectByWeights(
        bodyRect,
        [topWeightAvg, w[3]],
        'vertical',
        GUTTER
      );
      const topSlots = splitRectByWeights(top, [w[0], w[1], w[2]], 'horizontal', GUTTER);
      return [...topSlots, bottom];
    }

    case 'hero-bottom-2': {
      const topWeightAvg = (w[0] + w[1]) / 2;
      const [top, bottom] = splitRectByWeights(
        bodyRect,
        [topWeightAvg, w[2]],
        'vertical',
        GUTTER
      );
      const topSlots = splitRectByWeights(top, [w[0], w[1]], 'horizontal', GUTTER);
      return [...topSlots, bottom];
    }
  }
}

export interface RatioPreset {
  label: string;
  weights: number[];
}

export const LAYOUT_RATIO_PRESETS: Record<LayoutId, RatioPreset[]> = {
  single: [{ label: '100%', weights: [1] }],
  'two-columns': [
    { label: '1 : 1', weights: [1, 1] },
    { label: '1 : 2', weights: [1, 2] },
    { label: '2 : 1', weights: [2, 1] },
    { label: '1 : 3', weights: [1, 3] },
  ],
  'three-columns': [
    { label: '1 : 1 : 1', weights: [1, 1, 1] },
    { label: '1 : 1 : 2', weights: [1, 1, 2] },
    { label: '2 : 1 : 1', weights: [2, 1, 1] },
    { label: '1 : 2 : 1', weights: [1, 2, 1] },
  ],
  'four-columns': [
    { label: '1 : 1 : 1 : 1', weights: [1, 1, 1, 1] },
    { label: '2 : 1 : 1 : 1', weights: [2, 1, 1, 1] },
    { label: '1 : 1 : 1 : 2', weights: [1, 1, 1, 2] },
    { label: '1 : 2 : 2 : 1', weights: [1, 2, 2, 1] },
  ],
  'grid-2x2': [
    { label: 'Đều 2×2', weights: [1, 1, 1, 1] },
    { label: 'Trái lớn', weights: [2, 1, 2, 1] },
    { label: 'Phải lớn', weights: [1, 2, 1, 2] },
    { label: 'Trên lớn', weights: [2, 2, 1, 1] },
  ],
  'hero-left-3': [
    { label: 'Mặc định', weights: [1, 1, 1, 1] },
    { label: 'Trái 60%', weights: [1.5, 1, 1, 1] },
    { label: 'Cân bằng', weights: [0.85, 1, 1, 1] },
    { label: 'Phụ giữa to', weights: [1.1, 1, 2, 1] },
  ],
  'hero-left-2': [
    { label: 'Mặc định', weights: [1, 1, 1] },
    { label: 'Trái 60%', weights: [1.5, 1, 1] },
    { label: 'Trái 40%', weights: [0.7, 1, 1] },
    { label: 'Phụ dưới to', weights: [1, 1, 2] },
  ],
  'hero-right-3': [
    { label: 'Mặc định', weights: [1, 1, 1, 1] },
    { label: 'Phải 60%', weights: [1, 1, 1, 1.5] },
    { label: 'Cân bằng', weights: [1, 1, 1, 0.85] },
    { label: 'Phụ giữa to', weights: [1, 2, 1, 1.1] },
  ],
  'hero-right-2': [
    { label: 'Mặc định', weights: [1, 1, 1] },
    { label: 'Phải 60%', weights: [1, 1, 1.5] },
    { label: 'Phải 40%', weights: [1, 1, 0.7] },
    { label: 'Phụ dưới to', weights: [1, 2, 1] },
  ],
  'hero-top-3': [
    { label: 'Mặc định', weights: [1, 1, 1, 1] },
    { label: 'Trên cao', weights: [1.6, 1, 1, 1] },
    { label: 'Dưới 1:2:1', weights: [1, 1, 2, 1] },
    { label: 'Dưới 1:1:2', weights: [1, 1, 1, 2] },
  ],
  'hero-top-2': [
    { label: 'Mặc định', weights: [1, 1, 1] },
    { label: 'Trên cao', weights: [1.5, 1, 1] },
    { label: 'Dưới 1:2', weights: [1, 1, 2] },
    { label: 'Dưới 2:1', weights: [1, 2, 1] },
  ],
  'hero-bottom-3': [
    { label: 'Mặc định', weights: [1, 1, 1, 1] },
    { label: 'Dưới cao', weights: [1, 1, 1, 1.6] },
    { label: 'Trên 1:2:1', weights: [1, 2, 1, 1] },
    { label: 'Trên 1:1:2', weights: [1, 1, 2, 1] },
  ],
  'hero-bottom-2': [
    { label: 'Mặc định', weights: [1, 1, 1] },
    { label: 'Dưới cao', weights: [1, 1, 1.5] },
    { label: 'Trên 1:2', weights: [1, 2, 1] },
    { label: 'Trên 2:1', weights: [2, 1, 1] },
  ],
};
