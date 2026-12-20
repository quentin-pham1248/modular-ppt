import { describe, expect, it } from 'vitest';
import { createDefaultWorkspace } from '../src/core/defaults';
import { analyzeLayoutSwitch, applyLayoutSwitch } from '../src/core/layoutSwitch';

describe('layoutSwitch', () => {
  it('preserves all modules when switching 4 -> 4', () => {
    const slide = createDefaultWorkspace().decks[0].slides[1]; // hero-left-3 (4 modules)
    const analysis = analyzeLayoutSwitch(slide, 'grid-2x2');
    expect(analysis.requiresConfirmation).toBe(false);

    const switched = applyLayoutSwitch(slide, 'grid-2x2');
    expect(switched.layoutId).toBe('grid-2x2');
    expect(switched.modules).toHaveLength(4);
    expect(switched.modules.map((m) => m.id)).toEqual(slide.modules.map((m) => m.id));
  });

  it('appends an empty module when switching 3 -> 4', () => {
    const slide = createDefaultWorkspace().decks[0].slides[0]; // three-columns (3 modules)
    const switched = applyLayoutSwitch(slide, 'four-columns');
    expect(switched.layoutId).toBe('four-columns');
    expect(switched.modules).toHaveLength(4);
    expect(switched.modules[0].components.length).toBe(slide.modules[0].components.length);
    expect(switched.modules[3].components).toHaveLength(0);
  });

  it('merges overflow components safely when switching 4 -> 3', () => {
    const slide = createDefaultWorkspace().decks[0].slides[1]; // hero-left-3 (4 modules)
    const analysis = analyzeLayoutSwitch(slide, 'three-columns');
    expect(analysis.requiresConfirmation).toBe(true);
    expect(analysis.overflowComponentCount).toBe(slide.modules[3].components.length);

    const switched = applyLayoutSwitch(slide, 'three-columns');
    expect(switched.modules).toHaveLength(3);
    const totalBefore = slide.modules.reduce((s, m) => s + m.components.length, 0);
    const totalAfter = switched.modules.reduce((s, m) => s + m.components.length, 0);
    expect(totalAfter).toBe(totalBefore);
  });

  it('merges all modules into 1 single cell when switching to single layout', () => {
    const slide = createDefaultWorkspace().decks[0].slides[0]; // three-columns (3 modules)
    const totalBefore = slide.modules.reduce((s, m) => s + m.components.length, 0);
    const analysis = analyzeLayoutSwitch(slide, 'single');
    expect(analysis.requiresConfirmation).toBe(true);
    expect(analysis.toCount).toBe(1);

    const switched = applyLayoutSwitch(slide, 'single');
    expect(switched.layoutId).toBe('single');
    expect(switched.modules).toHaveLength(1);
    expect(switched.modules[0].components).toHaveLength(totalBefore);
  });
});
