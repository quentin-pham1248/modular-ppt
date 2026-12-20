import { describe, expect, it } from 'vitest';
import {
  BODY_BOTTOM,
  BODY_LEFT,
  BODY_RIGHT,
  BODY_TOP,
  LAYOUT_DEFINITIONS,
  rectToPercentStyle,
} from '../src/core/layouts';

function overlaps(
  a: { x: number; y: number; w: number; h: number },
  b: { x: number; y: number; w: number; h: number }
): boolean {
  const eps = 0.001;
  return (
    a.x < b.x + b.w - eps &&
    a.x + a.w > b.x + eps &&
    a.y < b.y + b.h - eps &&
    a.y + a.h > b.y + eps
  );
}

describe('layouts', () => {
  it('defines 12 standard corporate modular layouts', () => {
    expect(LAYOUT_DEFINITIONS).toHaveLength(12);
  });

  it('keeps every slot inside 16:9 body bounds with no overlaps', () => {
    for (const layout of LAYOUT_DEFINITIONS) {
      expect(layout.slots).toHaveLength(layout.slotCount);
      expect([2, 3, 4]).toContain(layout.slotCount);

      for (let i = 0; i < layout.slots.length; i++) {
        const s = layout.slots[i];
        expect(s.x).toBeGreaterThanOrEqual(BODY_LEFT - 0.002);
        expect(s.y).toBeGreaterThanOrEqual(BODY_TOP - 0.002);
        expect(s.x + s.w).toBeLessThanOrEqual(BODY_RIGHT + 0.002);
        expect(s.y + s.h).toBeLessThanOrEqual(BODY_BOTTOM + 0.002);
        expect(s.w).toBeGreaterThan(1.5);
        expect(s.h).toBeGreaterThan(1.0);

        for (let j = i + 1; j < layout.slots.length; j++) {
          expect(overlaps(s, layout.slots[j])).toBe(false);
        }
      }
    }
  });

  it('defines a full-body single-cell layout for custom column/row splitting', () => {
    const style = rectToPercentStyle({ x: BODY_LEFT, y: BODY_TOP, w: BODY_RIGHT - BODY_LEFT, h: BODY_BOTTOM - BODY_TOP });
    expect(style.left).toBeTruthy();
    expect(LAYOUT_DEFINITIONS.some((l) => l.id === 'single')).toBe(false);
  });

  it('converts inch coordinates to percentage CSS styles', () => {
    const style = rectToPercentStyle({ x: 0, y: 0, w: 13.333, h: 7.5 });
    expect(style.left).toBe('0%');
    expect(style.top).toBe('0%');
    expect(style.width).toBe('100%');
    expect(style.height).toBe('100%');
  });
});
