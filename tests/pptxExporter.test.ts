import { describe, expect, it } from 'vitest';
import { createDefaultWorkspace } from '../src/core/defaults';
import { exportDeckToPptx } from '../src/core/pptxExporter';

describe('pptxExporter', () => {
  it('generates a valid .pptx zip archive for the sample deck', async () => {
    const ws = createDefaultWorkspace();
    const deck = ws.decks[0];
    const brandKit = ws.brandKits[0];

    const result = await exportDeckToPptx(deck, brandKit, {
      scope: 'deck',
      dryRun: true,
    });

    expect(result.fileName.endsWith('.pptx')).toBe(true);
    expect(result.slideCount).toBe(deck.slides.length);
    expect(result.bytes).toBeDefined();

    // Every .pptx is a ZIP archive starting with PK\x03\x04
    const bytes = result.bytes as Uint8Array;
    expect(bytes.length).toBeGreaterThan(5000);
    expect(bytes[0]).toBe(0x50); // P
    expect(bytes[1]).toBe(0x4b); // K
    expect(bytes[2]).toBe(0x03);
    expect(bytes[3]).toBe(0x04);
  });

  it('exports a single active slide when scope is current-slide', async () => {
    const ws = createDefaultWorkspace();
    const deck = ws.decks[0];
    const brandKit = ws.brandKits[0];

    const result = await exportDeckToPptx(deck, brandKit, {
      scope: 'current-slide',
      activeSlideId: deck.slides[1].id,
      dryRun: true,
    });

    expect(result.slideCount).toBe(1);
    expect(result.bytes).toBeDefined();
  });
});
