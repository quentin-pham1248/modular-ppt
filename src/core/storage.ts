import type { BrandKit, Deck, Slide, SlideComponent, SubModule, WorkspaceState } from '../types/deck';
import { createDefaultWorkspace } from './defaults';
import { createId } from './layoutSwitch';
import { LAYOUT_MAP } from './layouts';

export const STORAGE_KEY = 'modular_pptx_state_v1';

const HEX_COLOR_RE = /^#[0-9A-Fa-f]{6}$/;

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isHex(value: unknown): value is string {
  return typeof value === 'string' && HEX_COLOR_RE.test(value);
}

function validateComponent(c: unknown, slideIdx: number, modIdx: number): string | null {
  if (!isObject(c) || typeof c.id !== 'string' || typeof c.type !== 'string') {
    return `Thành phần không hợp lệ tại slide ${slideIdx + 1}, cấu phần ${modIdx + 1}.`;
  }
  const type = c.type as SlideComponent['type'];
  switch (type) {
    case 'text':
      if (c.mode !== 'paragraph' && c.mode !== 'bullets' && c.mode !== 'numbered') return 'Chế độ văn bản không hợp lệ.';
      if (typeof c.content !== 'string' || !Array.isArray(c.bullets)) return 'Nội dung văn bản bị thiếu.';
      return null;
    case 'kpi':
      if (typeof c.value !== 'string' || typeof c.label !== 'string') return 'Dữ liệu thẻ KPI không hợp lệ.';
      return null;
    case 'chart':
      if (!['bar', 'hbar', 'line', 'pie', 'donut'].includes(String(c.chartType))) return 'Loại biểu đồ không hợp lệ.';
      if (!Array.isArray(c.labels) || !Array.isArray(c.series)) return 'Dữ liệu biểu đồ bị thiếu.';
      for (const s of c.series) {
        if (!isObject(s) || typeof s.name !== 'string' || !Array.isArray(s.values)) {
          return 'Chuỗi dữ liệu biểu đồ không hợp lệ.';
        }
        if (s.values.some((v) => typeof v !== 'number' || !Number.isFinite(v))) {
          return `Biểu đồ tại slide ${slideIdx + 1} chứa giá trị không phải số hợp lệ.`;
        }
      }
      return null;
    case 'table':
      if (!Array.isArray(c.headers) || !Array.isArray(c.rows)) return 'Dữ liệu bảng không hợp lệ.';
      return null;
    case 'image':
      if (typeof c.dataUrl !== 'string') return 'Dữ liệu hình ảnh không hợp lệ.';
      return null;
    case 'icon-label':
      if (typeof c.iconName !== 'string' || typeof c.title !== 'string' || typeof c.description !== 'string') {
        return 'Dữ liệu thành phần Icon + nhãn không hợp lệ.';
      }
      return null;
    case 'big-icon':
      if (typeof c.iconName !== 'string' || typeof c.showCaption !== 'boolean' || typeof c.caption !== 'string') {
        return 'Dữ liệu thành phần Icon lớn không hợp lệ.';
      }
      return null;
    case 'callout':
      if (typeof c.label !== 'string' || typeof c.text !== 'string') {
        return 'Dữ liệu hộp kết luận không hợp lệ.';
      }
      return null;
    case 'progress-bar':
      if (!Array.isArray(c.items)) return 'Dữ liệu thanh tiến độ không hợp lệ.';
      return null;
    case 'badges':
      if (!Array.isArray(c.items)) return 'Dữ liệu nhãn trạng thái không hợp lệ.';
      return null;
    case 'divider':
      return null;
    case 'diagram':
      return null;
    case 'spacer':
      return null;
    case 'timeline':
      if (!Array.isArray(c.items)) return 'Invalid timeline data.';
      return null;
    case 'key-value':
      if (!Array.isArray(c.items)) return 'Invalid key-value data.';
      return null;
    default:
      return `Không hỗ trợ loại thành phần "${String(type)}".`;
  }
}

function validateBrandKit(bk: unknown, idx: number): string | null {
  if (!isObject(bk) || typeof bk.id !== 'string' || typeof bk.name !== 'string' || !bk.name.trim()) {
    return `Brand Kit thứ ${idx + 1} thiếu mã hoặc tên.`;
  }
  if (!isObject(bk.colors)) return `Brand Kit "${bk.name}" thiếu bảng màu.`;
  const requiredColors = ['primary', 'secondary', 'accent', 'background', 'surface', 'border', 'text', 'mutedText'];
  for (const key of requiredColors) {
    if (!isHex(bk.colors[key])) {
      return `Brand Kit "${bk.name}" có mã màu "${key}" không hợp lệ (cần định dạng #RRGGBB).`;
    }
  }
  if (!isObject(bk.fonts) || typeof bk.fonts.heading !== 'string' || typeof bk.fonts.body !== 'string') {
    return `Brand Kit "${bk.name}" thiếu cấu hình font chữ.`;
  }
  if (!isObject(bk.footer) || typeof bk.footer.showPageNumber !== 'boolean') {
    return `Brand Kit "${bk.name}" thiếu cấu hình chân trang.`;
  }
  return null;
}

function validateSubModulesRecursive(
  subModules: unknown,
  slideIdx: number,
  modIdx: number,
  depth: number
): string | null {
  if (!Array.isArray(subModules)) {
    return `Danh sách sub-module tại slide ${slideIdx + 1}, cấu phần ${modIdx + 1} không hợp lệ.`;
  }
  if (depth > 6) {
    return `Cấu phần tại slide ${slideIdx + 1}, ô ${modIdx + 1} bị lồng quá sâu.`;
  }
  for (let smIdx = 0; smIdx < subModules.length; smIdx++) {
    const sm = subModules[smIdx];
    if (!isObject(sm) || typeof sm.id !== 'string' || !Array.isArray(sm.components)) {
      return `Sub-module ${smIdx + 1} tại slide ${slideIdx + 1}, cấu phần ${modIdx + 1} không hợp lệ.`;
    }
    if (sm.weight !== undefined && (typeof sm.weight !== 'number' || !Number.isFinite(sm.weight) || sm.weight <= 0)) {
      return `Tỷ lệ kích thước của sub-module ${smIdx + 1} tại slide ${slideIdx + 1} không hợp lệ.`;
    }
    if (sm.subDirection !== undefined && sm.subDirection !== 'vertical' && sm.subDirection !== 'horizontal') {
      return `Hướng chia sub-module ${smIdx + 1} tại slide ${slideIdx + 1} không hợp lệ.`;
    }
    if (sm.showTitle !== undefined && typeof sm.showTitle !== 'boolean') {
      return `Thuộc tính hiển thị tiêu đề của sub-module ${smIdx + 1} tại slide ${slideIdx + 1} không hợp lệ.`;
    }
    for (const cmp of sm.components) {
      const err = validateComponent(cmp, slideIdx, modIdx);
      if (err) return err;
    }
    if (sm.subModules !== undefined) {
      const nestedErr = validateSubModulesRecursive(sm.subModules, slideIdx, modIdx, depth + 1);
      if (nestedErr) return nestedErr;
    }
  }
  return null;
}

function validateSlide(slide: unknown, idx: number): string | null {
  if (!isObject(slide) || typeof slide.id !== 'string') return `Slide thứ ${idx + 1} không hợp lệ.`;
  if (typeof slide.layoutId !== 'string' || !(slide.layoutId in LAYOUT_MAP)) {
    return `Slide thứ ${idx + 1} có bố cục không hợp lệ.`;
  }
  if (!Array.isArray(slide.modules) || slide.modules.length === 0) {
    return `Slide thứ ${idx + 1} phải có ít nhất 1 cấu phần.`;
  }
  if (slide.moduleWeights !== undefined) {
    if (
      !Array.isArray(slide.moduleWeights) ||
      slide.moduleWeights.some((w) => typeof w !== 'number' || !Number.isFinite(w) || w <= 0)
    ) {
      return `Tỷ lệ cấu phần tại slide ${idx + 1} không hợp lệ.`;
    }
  }
  for (let m = 0; m < slide.modules.length; m++) {
    const mod = slide.modules[m];
    if (!isObject(mod) || typeof mod.id !== 'string' || !Array.isArray(mod.components)) {
      return `Cấu phần ${m + 1} tại slide ${idx + 1} không hợp lệ.`;
    }
    for (const cmp of mod.components) {
      const err = validateComponent(cmp, idx, m);
      if (err) return err;
    }
    if (mod.subDirection !== undefined && mod.subDirection !== 'vertical' && mod.subDirection !== 'horizontal') {
      return `Hướng chia sub-module tại slide ${idx + 1}, cấu phần ${m + 1} không hợp lệ.`;
    }
    if (mod.showTitle !== undefined && typeof mod.showTitle !== 'boolean') {
      return `Thuộc tính hiển thị tiêu đề tại slide ${idx + 1}, cấu phần ${m + 1} không hợp lệ.`;
    }
    if (mod.subModules !== undefined) {
      const subErr = validateSubModulesRecursive(mod.subModules, idx, m, 1);
      if (subErr) return subErr;
    }
  }
  return null;
}

export function serializeWorkspaceJson(state: WorkspaceState): string {
  return JSON.stringify(state, null, 2);
}

export function parseAndValidateWorkspaceJson(
  raw: string
): { ok: true; state: WorkspaceState } | { ok: false; error: string } {
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return { ok: false, error: 'Tệp không phải định dạng JSON hợp lệ.' };
  }

  if (!isObject(parsed)) {
    return { ok: false, error: 'Cấu trúc tệp dự án phải là một đối tượng JSON.' };
  }
  if (parsed.schemaVersion !== 1) {
    return { ok: false, error: 'Phiên bản tệp dự án không được hỗ trợ (cần schemaVersion = 1).' };
  }
  if (!Array.isArray(parsed.brandKits) || parsed.brandKits.length === 0) {
    return { ok: false, error: 'Dự án phải chứa ít nhất 1 Brand Kit.' };
  }
  for (let i = 0; i < parsed.brandKits.length; i++) {
    const err = validateBrandKit(parsed.brandKits[i], i);
    if (err) return { ok: false, error: err };
  }

  if (!Array.isArray(parsed.decks) || parsed.decks.length === 0) {
    return { ok: false, error: 'Dự án phải chứa ít nhất 1 bộ báo cáo (deck).' };
  }
  const brandKitIds = new Set((parsed.brandKits as BrandKit[]).map((b) => b.id));
  for (let d = 0; d < parsed.decks.length; d++) {
    const deck = parsed.decks[d];
    if (!isObject(deck) || typeof deck.id !== 'string' || typeof deck.title !== 'string') {
      return { ok: false, error: `Bộ báo cáo thứ ${d + 1} không hợp lệ.` };
    }
    if (!brandKitIds.has(String(deck.brandKitId))) {
      return { ok: false, error: `Bộ báo cáo "${deck.title}" tham chiếu Brand Kit không tồn tại.` };
    }
    if (!Array.isArray(deck.slides) || deck.slides.length === 0) {
      return { ok: false, error: `Bộ báo cáo "${deck.title}" phải có ít nhất 1 slide.` };
    }
    for (let s = 0; s < (deck.slides as Slide[]).length; s++) {
      const err = validateSlide(deck.slides[s], s);
      if (err) return { ok: false, error: err };
    }
  }

  const deckIds = new Set((parsed.decks as Deck[]).map((d) => d.id));
  const activeDeckId =
    typeof parsed.activeDeckId === 'string' && deckIds.has(parsed.activeDeckId)
      ? parsed.activeDeckId
      : (parsed.decks as Deck[])[0].id;

  return {
    ok: true,
    state: {
      ...(parsed as unknown as WorkspaceState),
      activeDeckId,
    },
  };
}

export type ImportPayloadResult =
  | { ok: true; kind: 'workspace'; state: WorkspaceState }
  | { ok: true; kind: 'deck'; deck: Deck }
  | { ok: true; kind: 'slide'; slide: Slide }
  | { ok: false; error: string };

function normalizeComponentForImport(raw: Record<string, unknown>): SlideComponent {
  const withId: Record<string, unknown> = {
    ...raw,
    id: typeof raw.id === 'string' && raw.id.trim() ? raw.id : createId('cmp'),
  };
  if (withId.type === 'text') {
    withId.mode =
      withId.mode === 'paragraph'
        ? 'paragraph'
        : withId.mode === 'numbered'
          ? 'numbered'
          : 'bullets';
    withId.content = typeof withId.content === 'string' ? withId.content : '';
    withId.bullets = Array.isArray(withId.bullets) ? withId.bullets : [];
  } else if (withId.type === 'image') {
    withId.fit = withId.fit === 'cover' ? 'cover' : 'contain';
    withId.dataUrl = typeof withId.dataUrl === 'string' ? withId.dataUrl : '';
  } else if (withId.type === 'chart') {
    withId.showLegend = typeof withId.showLegend === 'boolean' ? withId.showLegend : true;
    withId.showValues = typeof withId.showValues === 'boolean' ? withId.showValues : true;
  } else if (withId.type === 'big-icon') {
    withId.showCaption = typeof withId.showCaption === 'boolean' ? withId.showCaption : true;
    withId.caption = typeof withId.caption === 'string' ? withId.caption : '';
  } else if (withId.type === 'mini-steps') {
    // Migrate legacy mini-steps into timeline (keeping structure, hiding top date row by default)
    const rawItems = Array.isArray(withId.items) ? withId.items : [];
    return {
      id: String(withId.id),
      type: 'timeline',
      direction: withId.direction === 'vertical' ? 'vertical' : 'horizontal',
      showDate: false,
      items: rawItems.map((it, idx) => {
        const obj = (isObject(it) ? it : {}) as Record<string, unknown>;
        return {
          date: `Step ${idx + 1}`,
          title: typeof obj.title === 'string' ? obj.title : '',
          description: typeof obj.description === 'string' ? obj.description : '',
          status: idx === 0 ? 'done' : idx === 1 ? 'in-progress' : 'upcoming',
        };
      }),
    };
  }
  return withId as unknown as SlideComponent;
}

function normalizeSubModuleForImport(raw: Record<string, unknown>): SubModule {
  const comps = Array.isArray(raw.components)
    ? raw.components.map((c) => normalizeComponentForImport((isObject(c) ? c : {}) as Record<string, unknown>))
    : [];
  const subModules = Array.isArray(raw.subModules)
    ? raw.subModules.map((sm) => normalizeSubModuleForImport((isObject(sm) ? sm : {}) as Record<string, unknown>))
    : undefined;
  return {
    id: typeof raw.id === 'string' && raw.id.trim() ? raw.id : createId('sub'),
    title: typeof raw.title === 'string' ? raw.title : '',
    showTitle: typeof raw.showTitle === 'boolean' ? raw.showTitle : undefined,
    style: raw.style === 'tinted' || raw.style === 'minimal' ? raw.style : 'card',
    weight: typeof raw.weight === 'number' && Number.isFinite(raw.weight) && raw.weight > 0 ? raw.weight : 1,
    components: comps,
    ...(subModules ? { subModules, subDirection: raw.subDirection === 'horizontal' ? 'horizontal' : 'vertical' } : {}),
  };
}

function normalizeSlideForImport(raw: Record<string, unknown>): Slide {
  const modules = Array.isArray(raw.modules)
    ? raw.modules.map((m) => {
        const mod = (isObject(m) ? m : {}) as Record<string, unknown>;
        const norm = normalizeSubModuleForImport(mod);
        return {
          id: typeof mod.id === 'string' && mod.id.trim() ? mod.id : createId('mod'),
          title: norm.title,
          showTitle: norm.showTitle,
          style: norm.style,
          components: norm.components,
          ...(norm.subModules ? { subModules: norm.subModules, subDirection: norm.subDirection } : {}),
        };
      })
    : [];
  return {
    id: typeof raw.id === 'string' && raw.id.trim() ? raw.id : createId('slide'),
    kicker: typeof raw.kicker === 'string' ? raw.kicker : '',
    actionTitle: typeof raw.actionTitle === 'string' ? raw.actionTitle : '',
    subtitle: typeof raw.subtitle === 'string' ? raw.subtitle : '',
    layoutId: raw.layoutId as Slide['layoutId'],
    source: typeof raw.source === 'string' ? raw.source : '',
    ...(Array.isArray(raw.moduleWeights) ? { moduleWeights: raw.moduleWeights as number[] } : {}),
    modules,
  };
}

/**
 * Smart importer supporting three JSON payloads produced by either this app or a coding agent:
 * 1) Full `WorkspaceState` (`schemaVersion: 1`, `brandKits`, `decks`)
 * 2) Single `Deck` (`title`, `slides`)
 * 3) Single `Slide` (`layoutId`, `modules`)
 */
export function parseImportJson(raw: string, fallbackBrandKitId: string): ImportPayloadResult {
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return { ok: false, error: 'Tệp không phải định dạng JSON hợp lệ.' };
  }

  if (!isObject(parsed)) {
    return { ok: false, error: 'Cấu trúc tệp JSON phải là một đối tượng.' };
  }

  // Case 1: Full WorkspaceState
  if ('schemaVersion' in parsed || 'brandKits' in parsed || 'decks' in parsed) {
    const res = parseAndValidateWorkspaceJson(raw);
    if (!res.ok) return res;
    return { ok: true, kind: 'workspace', state: res.state };
  }

  // Case 2: Single Deck (e.g., generated by coding agent)
  if (Array.isArray(parsed.slides)) {
    if (parsed.slides.length === 0) {
      return { ok: false, error: 'Bộ báo cáo (deck) nhập vào phải có ít nhất 1 slide.' };
    }
    const normalizedSlides = parsed.slides.map((s) =>
      normalizeSlideForImport((isObject(s) ? s : {}) as Record<string, unknown>)
    );
    for (let i = 0; i < normalizedSlides.length; i++) {
      const err = validateSlide(normalizedSlides[i], i);
      if (err) return { ok: false, error: err };
    }
    const deck: Deck = {
      id: typeof parsed.id === 'string' && parsed.id.trim() ? parsed.id : createId('deck'),
      title: typeof parsed.title === 'string' && parsed.title.trim() ? parsed.title : 'Báo cáo nhập từ JSON',
      brandKitId:
        typeof parsed.brandKitId === 'string' && parsed.brandKitId.trim()
          ? parsed.brandKitId
          : fallbackBrandKitId,
      slides: normalizedSlides,
      updatedAt: new Date().toISOString(),
    };
    return { ok: true, kind: 'deck', deck };
  }

  // Case 3: Single Slide (e.g., generated by coding agent)
  if (typeof parsed.layoutId === 'string' && Array.isArray(parsed.modules)) {
    const slide = normalizeSlideForImport(parsed);
    const err = validateSlide(slide, 0);
    if (err) return { ok: false, error: err };
    return { ok: true, kind: 'slide', slide };
  }

  return {
    ok: false,
    error: 'Không nhận diện được cấu trúc JSON (cần Workspace, Deck có "slides", hoặc Slide có "layoutId" và "modules").',
  };
}

function migrateLegacyMiniStepsInJson(raw: string): string {
  if (!raw.includes('"mini-steps"')) return raw;
  try {
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    const visitNode = (node: Record<string, unknown>) => {
      if (Array.isArray(node.components)) {
        node.components = node.components.map((c) => {
          if (isObject(c) && c.type === 'mini-steps') {
            return normalizeComponentForImport(c);
          }
          return c;
        });
      }
      if (Array.isArray(node.subModules)) {
        node.subModules.forEach((sm) => {
          if (isObject(sm)) visitNode(sm);
        });
      }
    };
    if (Array.isArray(parsed.decks)) {
      parsed.decks.forEach((d) => {
        if (isObject(d) && Array.isArray(d.slides)) {
          d.slides.forEach((s) => {
            if (isObject(s) && Array.isArray(s.modules)) {
              s.modules.forEach((m) => {
                if (isObject(m)) visitNode(m);
              });
            }
          });
        }
      });
    }
    return JSON.stringify(parsed);
  } catch {
    return raw;
  }
}

export function loadWorkspaceState(): WorkspaceState {
  if (typeof window === 'undefined' || !window.localStorage) {
    return createDefaultWorkspace();
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createDefaultWorkspace();
    // Migrate removed 'timeline-4' layout to 'four-columns' and 'mini-steps' component to 'timeline'
    const migrated = raw.replace(/"timeline-4"/g, '"four-columns"');
    const res = parseAndValidateWorkspaceJson(migrateLegacyMiniStepsInJson(migrated));
    return res.ok ? res.state : createDefaultWorkspace();
  } catch {
    return createDefaultWorkspace();
  }
}

export function saveWorkspaceState(
  state: WorkspaceState
): { ok: true } | { ok: false; reason: 'quota' | 'unknown' } {
  if (typeof window === 'undefined' || !window.localStorage) {
    return { ok: true };
  }
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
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
