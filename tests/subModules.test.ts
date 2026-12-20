import { describe, expect, it } from 'vitest';
import {
  BODY_BOTTOM,
  BODY_LEFT,
  BODY_RIGHT,
  BODY_TOP,
  resolveSlideSlots,
  splitRectByWeights,
  splitRectVertically,
} from '../src/core/layouts';
import {
  countModuleComponents,
  findNodeById,
  getNodeBreadcrumb,
  mergeSubModulesIntoParent,
  splitModule,
  splitModuleVertically,
  updateNodeById,
} from '../src/core/layoutSwitch';
import { createDefaultWorkspace } from '../src/core/defaults';
import {
  parseAndValidateWorkspaceJson,
  serializeWorkspaceJson,
} from '../src/core/storage';
import { exportDeckToPptx } from '../src/core/pptxExporter';

describe('sub-modules & asymmetric ratios', () => {
  it('splits a parent rect vertically by weight inside bounds with no overlap', () => {
    const parent = { x: 0.66, y: 2.1, w: 3.6, h: 4.5 };
    const rects = splitRectVertically(parent, [1, 2], 0.1);
    expect(rects).toHaveLength(2);
    expect(rects[0].x).toBe(parent.x);
    expect(rects[0].w).toBe(parent.w);
    expect(rects[1].h).toBeGreaterThan(rects[0].h * 1.8);
    expect(rects[0].y + rects[0].h).toBeLessThanOrEqual(rects[1].y);
    expect(rects[1].y + rects[1].h).toBeCloseTo(parent.y + parent.h, 2);
  });

  it('splits a parent rect horizontally by asymmetric 1:1:2 weights', () => {
    const parent = { x: 0.5, y: 2.0, w: 12.0, h: 4.0 };
    const rects = splitRectByWeights(parent, [1, 1, 2], 'horizontal', 0.2);
    expect(rects).toHaveLength(3);
    expect(rects[0].w).toBeCloseTo(rects[1].w, 2);
    expect(rects[2].w).toBeCloseTo(rects[0].w * 2, 1);
    expect(rects[0].x + rects[0].w).toBeLessThanOrEqual(rects[1].x);
    expect(rects[1].x + rects[1].w).toBeLessThanOrEqual(rects[2].x);
    expect(rects[2].x + rects[2].w).toBeCloseTo(parent.x + parent.w, 2);
  });

  it('resolves asymmetric 1/4 : 1/4 : 1/2 slots for three-columns layout', () => {
    const slots = resolveSlideSlots('three-columns', [1, 1, 2]);
    expect(slots).toHaveLength(3);
    expect(slots[0].x).toBeCloseTo(BODY_LEFT, 2);
    expect(slots[0].w).toBeCloseTo(slots[1].w, 2);
    expect(slots[2].w).toBeCloseTo(slots[0].w * 2, 1);
    expect(slots[2].x + slots[2].w).toBeCloseTo(BODY_RIGHT, 2);
    expect(slots[0].y).toBeCloseTo(BODY_TOP, 2);
    expect(slots[0].y + slots[0].h).toBeCloseTo(BODY_BOTTOM, 2);
  });

  it('preserves existing components when splitting (vertical/horizontal) and merging', () => {
    const ws = createDefaultWorkspace();
    const original = ws.decks[0].slides[0].modules[0];
    const originalCount = original.components.length;

    const splitH = splitModule(original, 'horizontal');
    expect(splitH.subDirection).toBe('horizontal');
    expect(splitH.subModules).toHaveLength(2);
    expect(splitH.subModules![0].components).toHaveLength(originalCount);
    expect(countModuleComponents(splitH)).toBe(originalCount);

    const split3 = splitModuleVertically(splitH);
    expect(split3.subModules).toHaveLength(3);

    const merged = mergeSubModulesIntoParent(split3);
    expect(merged.subModules).toBeUndefined();
    expect(merged.subDirection).toBeUndefined();
    expect(merged.components).toHaveLength(originalCount);
  });

  it('round-trips JSON and exports valid .pptx with asymmetric weights and horizontal sub-modules', async () => {
    const ws = createDefaultWorkspace();
    const slide = ws.decks[0].slides[0];
    slide.moduleWeights = [1, 1, 2];
    slide.modules[2] = splitModule(slide.modules[2], 'horizontal');
    slide.modules[2].subModules![0].weight = 1;
    slide.modules[2].subModules![1].weight = 2;
    slide.modules[2].subModules![1].title = 'Chi tiết mở rộng';

    const parsed = parseAndValidateWorkspaceJson(serializeWorkspaceJson(ws));
    expect(parsed.ok).toBe(true);

    const result = await exportDeckToPptx(ws.decks[0], ws.brandKits[0], {
      scope: 'current-slide',
      activeSlideId: slide.id,
      dryRun: true,
    });
    expect(result.slideCount).toBe(1);
    expect((result.bytes as Uint8Array).length).toBeGreaterThan(5000);
  });

  it('supports recursive nested splits (Module -> Sub -> Sub-sub) across preview tree, JSON and PPTX', async () => {
    const ws = createDefaultWorkspace();
    const slide = ws.decks[0].slides[0];
    const originalCount = countModuleComponents(slide.modules[0]);

    // Level 1: horizontal split on root module
    let root = splitModule(slide.modules[0], 'horizontal');
    const level1ChildId = root.subModules![0].id;

    // Level 2: vertical split inside level 1 child
    root = updateNodeById(root, level1ChildId, (n) => splitModule(n, 'vertical'));
    const level2Child = findNodeById(root, level1ChildId)!.node.subModules![0];
    const level2ChildId = level2Child.id;

    // Level 3: horizontal split inside level 2 grandchild
    root = updateNodeById(root, level2ChildId, (n) => splitModule(n, 'horizontal'));
    const deepLookup = findNodeById(root, level2ChildId)!;
    expect(deepLookup.depth).toBe(2);
    expect(deepLookup.node.subModules).toHaveLength(2);
    expect(deepLookup.node.subDirection).toBe('horizontal');

    // Breadcrumb reflects full path
    const crumb = getNodeBreadcrumb(root, 0, level2ChildId);
    expect(crumb.map((c) => c.label)).toEqual(['#1', 'Cell #1', 'Cell #1']);

    // Component count preserved through all nested splits
    expect(countModuleComponents(root)).toBe(originalCount);

    // JSON validation passes for recursive tree
    slide.modules[0] = root;
    const parsed = parseAndValidateWorkspaceJson(serializeWorkspaceJson(ws));
    expect(parsed.ok).toBe(true);

    // PPTX export generates valid archive for recursive nested tree
    const result = await exportDeckToPptx(ws.decks[0], ws.brandKits[0], {
      scope: 'current-slide',
      activeSlideId: slide.id,
      dryRun: true,
    });
    expect(result.slideCount).toBe(1);
    expect((result.bytes as Uint8Array).length).toBeGreaterThan(5000);

    // Merging root flattens all descendants without losing components
    const merged = mergeSubModulesIntoParent(root);
    expect(merged.subModules).toBeUndefined();
    expect(merged.components).toHaveLength(originalCount);
  });
});
