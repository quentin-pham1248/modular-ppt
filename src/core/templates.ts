import type { Slide } from '../types/deck';
import { cloneModuleTree, createId } from './layoutSwitch';

export const TEMPLATES_STORAGE_KEY = 'modular_pptx_templates_v1';

export interface SlideTemplate {
  id: string;
  name: string;
  createdAt: string;
  slide: Slide;
}

/** Deep-clones a slide with fresh unique IDs for the slide, modules, sub-modules, and components. */
export function cloneSlideWithFreshIds(source: Slide): Slide {
  return {
    ...structuredClone(source),
    id: createId('slide'),
    modules: source.modules.map((m) => cloneModuleTree(m)),
  };
}

export function loadSlideTemplates(): SlideTemplate[] {
  if (typeof window === 'undefined' || !window.localStorage) return [];
  try {
    const raw = window.localStorage.getItem(TEMPLATES_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is SlideTemplate =>
        item &&
        typeof item === 'object' &&
        typeof item.id === 'string' &&
        typeof item.name === 'string' &&
        typeof item.createdAt === 'string' &&
        item.slide &&
        typeof item.slide === 'object' &&
        Array.isArray(item.slide.modules)
    );
  } catch {
    return [];
  }
}

export function saveSlideTemplates(
  templates: SlideTemplate[]
): { ok: true } | { ok: false; reason: 'quota' | 'unknown' } {
  if (typeof window === 'undefined' || !window.localStorage) return { ok: true };
  try {
    window.localStorage.setItem(TEMPLATES_STORAGE_KEY, JSON.stringify(templates));
    return { ok: true };
  } catch (err) {
    if (
      err instanceof DOMException &&
      (err.name === 'QuotaExceededError' || err.name === 'NS_ERROR_DOM_QUOTA_REACHED')
    ) {
      return { ok: false, reason: 'quota' };
    }
    return { ok: false, reason: 'unknown' };
  }
}
