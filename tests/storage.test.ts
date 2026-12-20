import { describe, expect, it } from 'vitest';
import { createDefaultWorkspace } from '../src/core/defaults';
import {
  parseAndValidateWorkspaceJson,
  serializeWorkspaceJson,
} from '../src/core/storage';

describe('storage JSON validation', () => {
  it('round-trips a valid workspace state cleanly', () => {
    const initial = createDefaultWorkspace();
    const json = serializeWorkspaceJson(initial);
    const parsed = parseAndValidateWorkspaceJson(json);
    expect(parsed.ok).toBe(true);
    if (parsed.ok) {
      expect(parsed.state.decks[0].slides).toHaveLength(initial.decks[0].slides.length);
      expect(parsed.state.brandKits).toHaveLength(initial.brandKits.length);
    }
  });

  it('rejects malformed JSON safely without throwing', () => {
    const res = parseAndValidateWorkspaceJson('{broken json');
    expect(res.ok).toBe(false);
    if (!res.ok) {
      expect(res.error).toContain('JSON');
    }
  });

  it('rejects unsupported schema versions', () => {
    const res = parseAndValidateWorkspaceJson(JSON.stringify({ schemaVersion: 99 }));
    expect(res.ok).toBe(false);
  });

  it('rejects invalid hex colors in BrandKit', () => {
    const state = createDefaultWorkspace();
    state.brandKits[0].colors.primary = 'not-a-color';
    const res = parseAndValidateWorkspaceJson(JSON.stringify(state));
    expect(res.ok).toBe(false);
  });
});
