import { arrayMove } from '@dnd-kit/sortable';
import { useEffect, useRef, useState } from 'react';
import type {
  BrandKit,
  LayoutId,
  ModularNode,
  Module,
  Slide,
  SlideComponent,
  SubModule,
  WorkspaceState,
} from './types/deck';
import {
  loadWorkspaceState,
  parseImportJson,
  saveWorkspaceState,
  serializeWorkspaceJson,
} from './core/storage';
import {
  applyLayoutSwitch,
  cloneModuleTree,
  cloneSubModuleTree,
  createEmptyModule,
  createId,
  deleteSubNodeById,
  findNodeById,
  updateNodeById,
} from './core/layoutSwitch';
import { getLayoutDefinition } from './core/layouts';
import {
  cloneSlideWithFreshIds,
  loadSlideTemplates,
  saveSlideTemplates,
  type SlideTemplate,
} from './core/templates';
import { exportDeckToPptx } from './core/pptxExporter';
import { TopBar } from './components/TopBar';
import { SlideSidebar } from './components/SlideSidebar';
import { SlideCanvas } from './components/SlideCanvas';
import { InspectorPanel } from './components/InspectorPanel';
import { BrandKitModal } from './components/BrandKitModal';
import { SlideShowModal } from './components/SlideShowModal';
import { TemplateModal } from './components/TemplateModal';

interface ToastMessage {
  id: number;
  type: 'info' | 'success' | 'error';
  text: string;
}

interface HistoryEntry {
  label: string;
  timestamp: string;
  state: WorkspaceState;
}

type SelectionKind = 'component' | 'cell' | 'module';

interface MultiSelection {
  kind: SelectionKind;
  ids: string[];
}

type ClipboardPayload =
  | { kind: 'component'; items: SlideComponent[] }
  | { kind: 'cell'; items: SubModule[] }
  | { kind: 'module'; items: Module[] };

const MAX_HISTORY = 50;

function formatTimeNow(): string {
  return new Date().toLocaleTimeString('vi-VN', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  });
}

function isEditableTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  return (
    tag === 'INPUT' ||
    tag === 'TEXTAREA' ||
    tag === 'SELECT' ||
    target.isContentEditable
  );
}

function findComponentInNode(node: ModularNode, cmpId: string): SlideComponent | null {
  const direct = node.components.find((c) => c.id === cmpId);
  if (direct) return direct;
  for (const sm of node.subModules ?? []) {
    const found = findComponentInNode(sm, cmpId);
    if (found) return found;
  }
  return null;
}

function removeComponentsFromNode<T extends ModularNode>(node: T, idsToRemove: Set<string>): T {
  const nextComponents = node.components.filter((c) => !idsToRemove.has(c.id));
  const nextSubModules = node.subModules?.map((sm) => removeComponentsFromNode(sm, idsToRemove));
  return {
    ...node,
    components: nextComponents,
    ...(nextSubModules ? { subModules: nextSubModules } : {}),
  };
}

export default function App() {
  const [initialWorkspace] = useState<WorkspaceState>(() => loadWorkspaceState());
  const [workspace, setWorkspace] = useState<WorkspaceState>(initialWorkspace);
  const [history, setHistory] = useState<{ entries: HistoryEntry[]; index: number }>(() => ({
    entries: [
      {
        label: 'Initial state',
        timestamp: formatTimeNow(),
        state: structuredClone(initialWorkspace),
      },
    ],
    index: 0,
  }));
  const workspaceRef = useRef<WorkspaceState>(initialWorkspace);
  const historyRef = useRef<{ entries: HistoryEntry[]; index: number }>(history);
  const lastGroupRef = useRef<{ key: string; at: number } | null>(null);
  workspaceRef.current = workspace;
  historyRef.current = history;

  const activeDeck =
    workspace.decks.find((d) => d.id === workspace.activeDeckId) ?? workspace.decks[0];
  const activeBrandKit: BrandKit =
    workspace.brandKits.find((b) => b.id === activeDeck.brandKitId) ?? workspace.brandKits[0];

  const [activeSlideId, setActiveSlideId] = useState<string>(activeDeck.slides[0]?.id ?? '');
  const activeSlideIndex = Math.max(
    0,
    activeDeck.slides.findIndex((s) => s.id === activeSlideId)
  );
  const activeSlide = activeDeck.slides[activeSlideIndex] ?? activeDeck.slides[0];

  const [selectedModuleId, setSelectedModuleId] = useState<string | null>(
    activeSlide?.modules[0]?.id ?? null
  );
  const [selectedSubModuleId, setSelectedSubModuleId] = useState<string | null>(null);
  const [selectedComponentId, setSelectedComponentId] = useState<string | null>(null);
  const [multiSelection, setMultiSelection] = useState<MultiSelection | null>(null);
  const [clipboard, setClipboard] = useState<ClipboardPayload | null>(null);
  const [focusTarget, setFocusTarget] = useState<{
    kind: 'cell' | 'component';
    id: string;
    seq: number;
  } | null>(null);
  const [showBrandKitModal, setShowBrandKitModal] = useState(false);
  const [showTemplateModal, setShowTemplateModal] = useState(false);
  const [templates, setTemplates] = useState<SlideTemplate[]>(() => loadSlideTemplates());
  const [showPreviewModal, setShowPreviewModal] = useState(false);
  const [showLeftPanel, setShowLeftPanel] = useState(true);
  const [showRightPanel, setShowRightPanel] = useState(true);
  const [isExporting, setIsExporting] = useState(false);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  function showToast(text: string, type: ToastMessage['type'] = 'info') {
    const id = Date.now();
    setToast({ id, type, text });
    window.setTimeout(() => {
      setToast((prev) => (prev?.id === id ? null : prev));
    }, 3500);
  }

  // Keep selected module synced when changing slides
  useEffect(() => {
    if (!activeSlide) return;
    if (!activeSlide.modules.some((m) => m.id === selectedModuleId)) {
      setSelectedModuleId(activeSlide.modules[0]?.id ?? null);
    }
  }, [activeSlide, selectedModuleId]);

  // Debounced auto-save to browser localStorage
  useEffect(() => {
    const timer = window.setTimeout(() => {
      const res = saveWorkspaceState(workspace);
      if (!res.ok && res.reason === 'quota') {
        showToast(
          'Browser storage is nearly full. Use smaller images or click "Save" to back up JSON.',
          'error'
        );
      }
    }, 300);
    return () => window.clearTimeout(timer);
  }, [workspace]);

  function applyWorkspaceChange(
    updater: (prev: WorkspaceState) => WorkspaceState,
    label: string,
    groupKey?: string
  ) {
    const prev = workspaceRef.current;
    const next = updater(prev);
    workspaceRef.current = next;
    setWorkspace(next);

    const now = Date.now();
    const snap = structuredClone(next);
    const curHist = historyRef.current;
    const lastGroup = lastGroupRef.current;
    const canCoalesce =
      Boolean(groupKey) &&
      lastGroup !== null &&
      lastGroup.key === groupKey &&
      now - lastGroup.at < 650 &&
      curHist.index === curHist.entries.length - 1;

    let nextHist: { entries: HistoryEntry[]; index: number };
    if (canCoalesce) {
      const updated = curHist.entries.map((entry, idx) =>
        idx === curHist.index ? { label, timestamp: formatTimeNow(), state: snap } : entry
      );
      nextHist = { entries: updated, index: curHist.index };
    } else {
      const base = curHist.entries.slice(0, curHist.index + 1);
      base.push({ label, timestamp: formatTimeNow(), state: snap });
      const trimmed = base.length > MAX_HISTORY ? base.slice(base.length - MAX_HISTORY) : base;
      nextHist = { entries: trimmed, index: trimmed.length - 1 };
    }
    lastGroupRef.current = groupKey ? { key: groupKey, at: now } : null;
    historyRef.current = nextHist;
    setHistory(nextHist);
  }

  function handleUndo() {
    const cur = historyRef.current;
    if (cur.index <= 0) return;
    const nextIdx = cur.index - 1;
    const target = cur.entries[nextIdx];
    const restored = structuredClone(target.state);
    workspaceRef.current = restored;
    historyRef.current = { ...cur, index: nextIdx };
    lastGroupRef.current = null;
    setWorkspace(restored);
    setHistory({ ...cur, index: nextIdx });
    showToast(`Undo: ${target.label}`, 'info');
  }

  function handleRedo() {
    const cur = historyRef.current;
    if (cur.index >= cur.entries.length - 1) return;
    const nextIdx = cur.index + 1;
    const target = cur.entries[nextIdx];
    const restored = structuredClone(target.state);
    workspaceRef.current = restored;
    historyRef.current = { ...cur, index: nextIdx };
    lastGroupRef.current = null;
    setWorkspace(restored);
    setHistory({ ...cur, index: nextIdx });
    showToast(`Redo: ${target.label}`, 'info');
  }

  function handleRestoreHistory(targetIndex: number) {
    const cur = historyRef.current;
    if (targetIndex < 0 || targetIndex >= cur.entries.length) return;
    const target = cur.entries[targetIndex];
    const restored = structuredClone(target.state);
    workspaceRef.current = restored;
    historyRef.current = { ...cur, index: targetIndex };
    lastGroupRef.current = null;
    setWorkspace(restored);
    setHistory({ ...cur, index: targetIndex });
    showToast(`Restored: ${target.label} (${target.timestamp})`, 'success');
  }

  function toggleMultiSelect(kind: SelectionKind, id: string) {
    setMultiSelection((prev) => {
      if (!prev || prev.kind !== kind) {
        const seedId =
          kind === 'component'
            ? selectedComponentId
            : kind === 'cell'
              ? selectedSubModuleId
              : selectedModuleId;
        const ids = seedId && seedId !== id ? [seedId, id] : [id];
        return { kind, ids };
      }
      const exists = prev.ids.includes(id);
      const nextIds = exists ? prev.ids.filter((x) => x !== id) : [...prev.ids, id];
      return nextIds.length > 0 ? { kind, ids: nextIds } : null;
    });
  }

  function handleCopySelection() {
    const slide = activeSlide;
    if (!slide) return;

    if (multiSelection && multiSelection.ids.length > 0) {
      if (multiSelection.kind === 'component') {
        const items: SlideComponent[] = [];
        for (const cid of multiSelection.ids) {
          for (const mod of slide.modules) {
            const found = findComponentInNode(mod, cid);
            if (found) {
              items.push(structuredClone(found));
              break;
            }
          }
        }
        if (items.length > 0) {
          setClipboard({ kind: 'component', items });
          showToast(`Copied ${items.length} component${items.length > 1 ? 's' : ''}.`, 'info');
        }
        return;
      }
      if (multiSelection.kind === 'cell') {
        const items: SubModule[] = [];
        for (const sid of multiSelection.ids) {
          for (const mod of slide.modules) {
            const hit = findNodeById(mod, sid);
            if (hit && hit.depth > 0) {
              items.push(structuredClone(hit.node as SubModule));
              break;
            }
          }
        }
        if (items.length > 0) {
          setClipboard({ kind: 'cell', items });
          showToast(`Copied ${items.length} cell${items.length > 1 ? 's' : ''}.`, 'info');
        }
        return;
      }
      if (multiSelection.kind === 'module') {
        const items = slide.modules
          .filter((m) => multiSelection.ids.includes(m.id))
          .map((m) => structuredClone(m));
        if (items.length > 0) {
          setClipboard({ kind: 'module', items });
          showToast(`Copied ${items.length} module${items.length > 1 ? 's' : ''}.`, 'info');
        }
        return;
      }
    }

    // Fallback to single active selection
    if (selectedComponentId) {
      for (const mod of slide.modules) {
        const found = findComponentInNode(mod, selectedComponentId);
        if (found) {
          setClipboard({ kind: 'component', items: [structuredClone(found)] });
          showToast('Copied 1 component.', 'info');
          return;
        }
      }
    }
    if (selectedSubModuleId) {
      for (const mod of slide.modules) {
        const hit = findNodeById(mod, selectedSubModuleId);
        if (hit && hit.depth > 0) {
          setClipboard({ kind: 'cell', items: [structuredClone(hit.node as SubModule)] });
          showToast('Copied 1 cell.', 'info');
          return;
        }
      }
    }
    if (selectedModuleId) {
      const mod = slide.modules.find((m) => m.id === selectedModuleId);
      if (mod) {
        setClipboard({ kind: 'module', items: [structuredClone(mod)] });
        showToast('Copied 1 module.', 'info');
      }
    }
  }

  function handlePasteClipboard() {
    if (!clipboard || !activeSlide) return;

    if (clipboard.kind === 'component') {
      const targetModId = selectedModuleId ?? activeSlide.modules[0]?.id;
      if (!targetModId) return;
      const targetNodeId = selectedSubModuleId ?? targetModId;
      const clones = clipboard.items.map((c) => ({ ...structuredClone(c), id: createId('cmp') }));
      updateActiveDeck(
        (deck) => ({
          ...deck,
          slides: deck.slides.map((s) =>
            s.id === activeSlide.id
              ? {
                  ...s,
                  modules: s.modules.map((m) =>
                    m.id === targetModId
                      ? updateNodeById(m, targetNodeId, (node) => ({
                          ...node,
                          components: [...node.components, ...clones],
                        }))
                      : m
                  ),
                }
              : s
          ),
        }),
        `Paste ${clones.length} component${clones.length > 1 ? 's' : ''}`
      );
      setSelectedComponentId(clones[clones.length - 1].id);
      setMultiSelection({ kind: 'component', ids: clones.map((c) => c.id) });
      showToast(`Pasted ${clones.length} component${clones.length > 1 ? 's' : ''}.`, 'success');
      return;
    }

    if (clipboard.kind === 'cell') {
      const targetModId = selectedModuleId ?? activeSlide.modules[0]?.id;
      if (!targetModId) return;
      const clones = clipboard.items.map((sm) => cloneSubModuleTree(sm));
      updateActiveDeck(
        (deck) => ({
          ...deck,
          slides: deck.slides.map((s) => {
            if (s.id !== activeSlide.id) return s;
            return {
              ...s,
              modules: s.modules.map((m) => {
                if (m.id !== targetModId) return m;
                const hit = selectedSubModuleId ? findNodeById(m, selectedSubModuleId) : null;
                const parentId =
                  hit?.parent ? hit.parent.id : targetModId;
                return updateNodeById(m, parentId, (parent) => ({
                  ...parent,
                  subDirection: parent.subDirection ?? 'horizontal',
                  subModules: [...(parent.subModules ?? []), ...clones],
                }));
              }),
            };
          }),
        }),
        `Paste ${clones.length} cell${clones.length > 1 ? 's' : ''}`
      );
      setSelectedSubModuleId(clones[clones.length - 1].id);
      setMultiSelection({ kind: 'cell', ids: clones.map((c) => c.id) });
      showToast(`Pasted ${clones.length} cell${clones.length > 1 ? 's' : ''}.`, 'success');
      return;
    }

    // Paste module(s)
    const clonedMods = clipboard.items.map((m) => cloneModuleTree(m));
    const slotCount = getLayoutDefinition(activeSlide.layoutId).slotCount;
    if (activeSlide.layoutId === 'single' || activeSlide.modules.length >= slotCount) {
      const rootMod = activeSlide.modules[0];
      if (!rootMod) return;
      const asCells: SubModule[] = clonedMods.map((m) => ({
        id: createId('sub'),
        title: m.title,
        showTitle: m.showTitle,
        style: m.style,
        weight: 1,
        hideBorder: m.hideBorder,
        contentAlign: m.contentAlign,
        contentVAlign: m.contentVAlign,
        components: m.components,
        ...(m.subModules ? { subModules: m.subModules, subDirection: m.subDirection } : {}),
      }));
      updateActiveDeck(
        (deck) => ({
          ...deck,
          slides: deck.slides.map((s) =>
            s.id === activeSlide.id
              ? {
                  ...s,
                  modules: s.modules.map((m) =>
                    m.id === rootMod.id
                      ? {
                          ...m,
                          subDirection: m.subDirection ?? 'horizontal',
                          subModules: [...(m.subModules ?? []), ...asCells],
                        }
                      : m
                  ),
                }
              : s
          ),
        }),
        `Paste ${asCells.length} module${asCells.length > 1 ? 's' : ''}`
      );
      setSelectedModuleId(rootMod.id);
      setSelectedSubModuleId(asCells[asCells.length - 1].id);
      setMultiSelection({ kind: 'cell', ids: asCells.map((c) => c.id) });
      showToast(`Pasted ${asCells.length} module${asCells.length > 1 ? 's' : ''} as cell.`, 'success');
      return;
    }

    updateActiveDeck(
      (deck) => ({
        ...deck,
        slides: deck.slides.map((s) =>
          s.id === activeSlide.id ? { ...s, modules: [...s.modules, ...clonedMods] } : s
        ),
      }),
      `Paste ${clonedMods.length} module${clonedMods.length > 1 ? 's' : ''}`
    );
    setSelectedModuleId(clonedMods[clonedMods.length - 1].id);
    setMultiSelection({ kind: 'module', ids: clonedMods.map((m) => m.id) });
    showToast(`Pasted ${clonedMods.length} module${clonedMods.length > 1 ? 's' : ''}.`, 'success');
  }

  function handleDeleteSelection() {
    if (!activeSlide) return;

    // 1. Delete component(s)
    const cmpIds =
      multiSelection?.kind === 'component' && multiSelection.ids.length > 0
        ? multiSelection.ids
        : selectedComponentId
          ? [selectedComponentId]
          : [];
    if (cmpIds.length > 0) {
      const idSet = new Set(cmpIds);
      updateActiveDeck(
        (deck) => ({
          ...deck,
          slides: deck.slides.map((s) =>
            s.id === activeSlide.id
              ? { ...s, modules: s.modules.map((m) => removeComponentsFromNode(m, idSet)) }
              : s
          ),
        }),
        `Delete ${cmpIds.length} component${cmpIds.length > 1 ? 's' : ''}`
      );
      setSelectedComponentId(null);
      setMultiSelection(null);
      showToast(`Deleted ${cmpIds.length} component${cmpIds.length > 1 ? 's' : ''}.`, 'info');
      return;
    }

    // 2. Delete sub-cell(s)
    const cellIds =
      multiSelection?.kind === 'cell' && multiSelection.ids.length > 0
        ? multiSelection.ids
        : selectedSubModuleId
          ? [selectedSubModuleId]
          : [];
    if (cellIds.length > 0) {
      updateActiveDeck(
        (deck) => ({
          ...deck,
          slides: deck.slides.map((s) =>
            s.id === activeSlide.id
              ? {
                  ...s,
                  modules: s.modules.map((m) => {
                    let cur = m;
                    for (const cid of cellIds) {
                      cur = deleteSubNodeById(cur, cid);
                    }
                    return cur;
                  }),
                }
              : s
          ),
        }),
        `Delete ${cellIds.length} cell${cellIds.length > 1 ? 's' : ''}`
      );
      setSelectedSubModuleId(null);
      setMultiSelection(null);
      showToast(`Deleted ${cellIds.length} cell${cellIds.length > 1 ? 's' : ''}.`, 'info');
      return;
    }

    // 3. Delete module(s)
    const modIds =
      multiSelection?.kind === 'module' && multiSelection.ids.length > 0
        ? multiSelection.ids
        : selectedModuleId
          ? [selectedModuleId]
          : [];
    if (modIds.length > 0) {
      const idSet = new Set(modIds);
      const remaining = activeSlide.modules.filter((m) => !idSet.has(m.id));
      const nextModules =
        remaining.length > 0
          ? remaining
          : [{ ...createEmptyModule(0), title: 'Main Content', showTitle: false }];
      updateActiveDeck(
        (deck) => ({
          ...deck,
          slides: deck.slides.map((s) =>
            s.id === activeSlide.id ? { ...s, modules: nextModules } : s
          ),
        }),
        `Delete ${modIds.length} module${modIds.length > 1 ? 's' : ''}`
      );
      setSelectedModuleId(nextModules[0].id);
      setSelectedSubModuleId(null);
      setMultiSelection(null);
      showToast(
        remaining.length > 0
          ? `Deleted ${modIds.length} module${modIds.length > 1 ? 's' : ''}.`
          : 'Cleared module content (at least 1 cell kept).',
        'info'
      );
    }
  }

  // Global keyboard shortcuts: Undo/Redo, Copy/Paste & Delete
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (isEditableTarget(e.target)) return;
      const mod = e.ctrlKey || e.metaKey;
      if (e.key === 'Escape') {
        setMultiSelection(null);
        return;
      }
      if (e.key === 'Delete') {
        e.preventDefault();
        handleDeleteSelection();
        return;
      }
      if (!mod) return;
      const key = e.key.toLowerCase();
      if (key === 'z' && !e.shiftKey) {
        e.preventDefault();
        handleUndo();
      } else if (key === 'y' || (key === 'z' && e.shiftKey)) {
        e.preventDefault();
        handleRedo();
      } else if (key === 'c') {
        e.preventDefault();
        handleCopySelection();
      } else if (key === 'v') {
        e.preventDefault();
        handlePasteClipboard();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  function updateActiveDeck(
    updater: (deck: typeof activeDeck) => typeof activeDeck,
    label = 'Edit deck',
    groupKey?: string
  ) {
    applyWorkspaceChange(
      (prev) => ({
        ...prev,
        decks: prev.decks.map((d) =>
          d.id === activeDeck.id
            ? { ...updater(d), updatedAt: new Date().toISOString() }
            : d
        ),
      }),
      label,
      groupKey
    );
  }

  function updateActiveSlide(patch: Partial<Slide>) {
    updateActiveDeck(
      (deck) => ({
        ...deck,
        slides: deck.slides.map((s) => (s.id === activeSlide.id ? { ...s, ...patch } : s)),
      }),
      'Edit slide',
      `slide:${activeSlide.id}`
    );
  }

  function handleUpdateModule(moduleId: string, patch: Partial<Module>) {
    updateActiveDeck(
      (deck) => ({
        ...deck,
        slides: deck.slides.map((s) =>
          s.id === activeSlide.id
            ? {
                ...s,
                modules: s.modules.map((m) => (m.id === moduleId ? { ...m, ...patch } : m)),
              }
            : s
        ),
      }),
      'Edit cell / module',
      `module:${moduleId}`
    );
  }

  function handleSwitchLayout(targetLayoutId: LayoutId) {
    updateActiveDeck(
      (deck) => ({
        ...deck,
        slides: deck.slides.map((s) =>
          s.id === activeSlide.id ? applyLayoutSwitch(s, targetLayoutId) : s
        ),
      }),
      `Switch layout → ${targetLayoutId}`
    );
  }

  function handleReorderModules(activeId: string, overId: string) {
    const oldIndex = activeSlide.modules.findIndex((m) => m.id === activeId);
    const newIndex = activeSlide.modules.findIndex((m) => m.id === overId);
    if (oldIndex < 0 || newIndex < 0) return;
    updateActiveDeck(
      (deck) => ({
        ...deck,
        slides: deck.slides.map((s) =>
          s.id === activeSlide.id
            ? { ...s, modules: arrayMove(s.modules, oldIndex, newIndex) }
            : s
        ),
      }),
      'Reorder modules'
    );
  }

  function handleReorderSubModules(
    moduleId: string,
    parentId: string,
    activeId: string,
    overId: string
  ) {
    updateActiveDeck(
      (deck) => ({
        ...deck,
        slides: deck.slides.map((s) =>
          s.id === activeSlide.id
            ? {
                ...s,
                modules: s.modules.map((m) => {
                  if (m.id !== moduleId) return m;
                  return updateNodeById(m, parentId, (parent) => {
                    const list = parent.subModules ?? [];
                    const oldIndex = list.findIndex((sm) => sm.id === activeId);
                    const newIndex = list.findIndex((sm) => sm.id === overId);
                    if (oldIndex < 0 || newIndex < 0 || oldIndex === newIndex) return parent;
                    return {
                      ...parent,
                      subModules: arrayMove(list, oldIndex, newIndex),
                    };
                  });
                }),
              }
            : s
        ),
      }),
      'Reorder cells'
    );
  }

  function handleAddSlide() {
    const newSlide: Slide = {
      id: createId('slide'),
      kicker: 'NEW SECTION',
      actionTitle: 'Key takeaway for this slide',
      subtitle: '',
      layoutId: 'single',
      source: '',
      modules: [
        {
          ...createEmptyModule(0),
          title: 'Main Content',
          showTitle: false,
        },
      ],
    };
    updateActiveDeck((deck) => ({ ...deck, slides: [...deck.slides, newSlide] }));
    setActiveSlideId(newSlide.id);
    setSelectedModuleId(newSlide.modules[0].id);
    setSelectedSubModuleId(null);
  }

  function handleSaveTemplate(name: string) {
    if (!activeSlide) return;
    const tpl: SlideTemplate = {
      id: createId('tpl'),
      name,
      createdAt: new Date().toISOString(),
      slide: structuredClone(activeSlide),
    };
    const next = [tpl, ...templates];
    setTemplates(next);
    const res = saveSlideTemplates(next);
    if (!res.ok && res.reason === 'quota') {
      showToast('Browser storage is full; could not save template.', 'error');
      return;
    }
    showToast(`Saved template "${name}".`, 'success');
  }

  function handleUseTemplate(template: SlideTemplate) {
    const newSlide = cloneSlideWithFreshIds(template.slide);
    const nextSlides = [...activeDeck.slides];
    nextSlides.splice(activeSlideIndex + 1, 0, newSlide);
    updateActiveDeck(
      (deck) => ({ ...deck, slides: nextSlides }),
      `Insert template "${template.name}"`
    );
    setActiveSlideId(newSlide.id);
    setSelectedModuleId(newSlide.modules[0]?.id ?? null);
    setSelectedSubModuleId(null);
    setSelectedComponentId(null);
    setMultiSelection(null);
    setShowTemplateModal(false);
    showToast(`Added slide from template "${template.name}".`, 'success');
  }

  function handleDeleteTemplate(templateId: string) {
    const next = templates.filter((t) => t.id !== templateId);
    setTemplates(next);
    saveSlideTemplates(next);
    showToast('Template deleted.', 'info');
  }

  function handleDuplicateSlide(slideId: string) {
    const source = activeDeck.slides.find((s) => s.id === slideId);
    if (!source) return;
    const copy: Slide = {
      ...structuredClone(source),
      id: createId('slide'),
      modules: source.modules.map((m) => ({
        ...structuredClone(m),
        id: createId('mod'),
        components: m.components.map((c) => ({ ...structuredClone(c), id: createId('cmp') })),
        subModules: m.subModules?.map((sm) => cloneSubModuleTree(sm)),
      })),
    };
    const idx = activeDeck.slides.findIndex((s) => s.id === slideId);
    const nextSlides = [...activeDeck.slides];
    nextSlides.splice(idx + 1, 0, copy);
    updateActiveDeck((deck) => ({ ...deck, slides: nextSlides }));
    setActiveSlideId(copy.id);
    showToast('Slide duplicated.', 'success');
  }

  function handleDeleteSlide(slideId: string) {
    if (activeDeck.slides.length <= 1) return;
    const idx = activeDeck.slides.findIndex((s) => s.id === slideId);
    const nextSlides = activeDeck.slides.filter((s) => s.id !== slideId);
    updateActiveDeck((deck) => ({ ...deck, slides: nextSlides }));
    if (activeSlideId === slideId) {
      setActiveSlideId(nextSlides[Math.max(0, idx - 1)].id);
    }
  }

  function handleReorderSlides(activeId: string, overId: string) {
    const oldIndex = activeDeck.slides.findIndex((s) => s.id === activeId);
    const newIndex = activeDeck.slides.findIndex((s) => s.id === overId);
    if (oldIndex < 0 || newIndex < 0) return;
    updateActiveDeck((deck) => ({
      ...deck,
      slides: arrayMove(deck.slides, oldIndex, newIndex),
    }));
  }

  function handleExportJson() {
    const json = serializeWorkspaceJson(workspace);
    const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `modular-deck-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Workspace saved to JSON.', 'success');
  }

  async function handleImportJson(file: File) {
    const text = await file.text();
    const res = parseImportJson(text, activeBrandKit.id);
    if (!res.ok) {
      showToast(res.error, 'error');
      return;
    }

    if (res.kind === 'workspace') {
      setWorkspace(res.state);
      const nextDeck =
        res.state.decks.find((d) => d.id === res.state.activeDeckId) ?? res.state.decks[0];
      setActiveSlideId(nextDeck.slides[0]?.id ?? '');
      showToast('Workspace restored from JSON.', 'success');
      return;
    }

    if (res.kind === 'deck') {
      const safeBrandKitId = workspace.brandKits.some((bk) => bk.id === res.deck.brandKitId)
        ? res.deck.brandKitId
        : activeBrandKit.id;
      const importedDeck = { ...res.deck, brandKitId: safeBrandKitId };
      setWorkspace((prev) => ({
        ...prev,
        activeDeckId: importedDeck.id,
        decks: [...prev.decks, importedDeck],
      }));
      setActiveSlideId(importedDeck.slides[0]?.id ?? '');
      setSelectedSubModuleId(null);
      showToast(`Imported deck "${importedDeck.title}" (${importedDeck.slides.length} slides).`, 'success');
      return;
    }

    // Single slide import -> append into current deck & select for immediate editing
    updateActiveDeck((deck) => ({
      ...deck,
      slides: [...deck.slides, res.slide],
    }));
    setActiveSlideId(res.slide.id);
    setSelectedModuleId(res.slide.modules[0]?.id ?? null);
    setSelectedSubModuleId(null);
    showToast(`Added slide "${res.slide.actionTitle || 'Untitled'}".`, 'success');
  }

  async function handleExportPptx(scope: 'deck' | 'current-slide') {
    setIsExporting(true);
    try {
      const res = await exportDeckToPptx(activeDeck, activeBrandKit, {
        scope,
        activeSlideId: activeSlide.id,
      });
      showToast(`Exported "${res.fileName}" (${res.slideCount} slide${res.slideCount > 1 ? 's' : ''}).`, 'success');
    } catch {
      showToast('Failed to export PowerPoint. Please check slide data.', 'error');
    } finally {
      setIsExporting(false);
    }
  }

  return (
    <div className="flex h-screen flex-col overflow-hidden bg-slate-100">
      <TopBar
        deckTitle={activeDeck.title}
        brandKits={workspace.brandKits}
        activeBrandKitId={activeBrandKit.id}
        isExporting={isExporting}
        showLeftPanel={showLeftPanel}
        showRightPanel={showRightPanel}
        canUndo={history.index > 0}
        canRedo={history.index < history.entries.length - 1}
        historyItems={history.entries.map((e, index) => ({
          index,
          label: e.label,
          timestamp: e.timestamp,
        }))}
        historyIndex={history.index}
        onUndo={handleUndo}
        onRedo={handleRedo}
        onRestoreHistory={handleRestoreHistory}
        onToggleLeftPanel={() => setShowLeftPanel((v) => !v)}
        onToggleRightPanel={() => setShowRightPanel((v) => !v)}
        onChangeDeckTitle={(title) => updateActiveDeck((d) => ({ ...d, title }))}
        onChangeBrandKit={(brandKitId) => {
          updateActiveDeck((d) => ({ ...d, brandKitId }));
          showToast('Brand kit applied to deck.', 'info');
        }}
        onOpenBrandKitModal={() => setShowBrandKitModal(true)}
        onOpenTemplateModal={() => setShowTemplateModal(true)}
        onExportJson={handleExportJson}
        onImportJson={handleImportJson}
        onPreviewFullScreen={() => setShowPreviewModal(true)}
        onExportPptx={handleExportPptx}
      />

      <main className="flex min-h-0 flex-1 overflow-hidden">
        {showLeftPanel && (
          <SlideSidebar
            slides={activeDeck.slides}
            activeSlideId={activeSlide.id}
            brandKit={activeBrandKit}
            onSelectSlide={setActiveSlideId}
            onAddSlide={handleAddSlide}
            onDuplicateSlide={handleDuplicateSlide}
            onDeleteSlide={handleDeleteSlide}
            onReorderSlides={handleReorderSlides}
          />
        )}

        <section className="flex min-w-0 flex-1 items-center justify-center overflow-auto bg-slate-200/70">
          <SlideCanvas
            slide={activeSlide}
            pageNumber={activeSlideIndex + 1}
            totalPages={activeDeck.slides.length}
            brandKit={activeBrandKit}
            selectedModuleId={selectedModuleId}
            selectedSubModuleId={selectedSubModuleId}
            multiSelection={multiSelection}
            onSelectModule={(modId, additive) => {
              if (additive && modId) {
                toggleMultiSelect('module', modId);
                return;
              }
              setMultiSelection(null);
              setSelectedComponentId(null);
              setSelectedModuleId(modId);
              if (modId) {
                setShowRightPanel(true);
                setFocusTarget((prev) => ({ kind: 'cell', id: modId, seq: (prev?.seq ?? 0) + 1 }));
              }
            }}
            onSelectSubModule={(subId, additive) => {
              if (additive && subId) {
                toggleMultiSelect('cell', subId);
                return;
              }
              setMultiSelection(null);
              setSelectedComponentId(null);
              setSelectedSubModuleId(subId);
              if (subId) {
                setShowRightPanel(true);
                setFocusTarget((prev) => ({ kind: 'cell', id: subId, seq: (prev?.seq ?? 0) + 1 }));
              }
            }}
            onSelectComponent={(modId, subId, cmpId, additive) => {
              if (additive) {
                toggleMultiSelect('component', cmpId);
                return;
              }
              setMultiSelection(null);
              setSelectedComponentId(cmpId);
              setSelectedModuleId(modId);
              setSelectedSubModuleId(subId);
              setShowRightPanel(true);
              setFocusTarget((prev) => ({
                kind: 'component',
                id: cmpId,
                seq: (prev?.seq ?? 0) + 1,
              }));
            }}
            onReorderModules={handleReorderModules}
            onReorderSubModules={handleReorderSubModules}
          />
        </section>

        {showRightPanel && (
          <InspectorPanel
            slide={activeSlide}
            selectedModuleId={selectedModuleId}
            selectedSubModuleId={selectedSubModuleId}
            onSelectModule={setSelectedModuleId}
            onSelectSubModule={setSelectedSubModuleId}
            onUpdateSlide={updateActiveSlide}
            onSwitchLayout={handleSwitchLayout}
            onUpdateModule={handleUpdateModule}
            onError={(msg) => showToast(msg, 'error')}
            focusTarget={focusTarget}
          />
        )}
      </main>

      {showBrandKitModal && (
        <BrandKitModal
          brandKits={workspace.brandKits}
          activeBrandKitId={activeBrandKit.id}
          onClose={() => setShowBrandKitModal(false)}
          onSaveBrandKits={(nextKits, nextActiveId) => {
            setWorkspace((prev) => ({
              ...prev,
              brandKits: nextKits,
              decks: prev.decks.map((d) =>
                d.id === activeDeck.id
                  ? { ...d, brandKitId: nextActiveId }
                  : nextKits.some((bk) => bk.id === d.brandKitId)
                    ? d
                    : { ...d, brandKitId: nextKits[0].id }
              ),
            }));
            showToast('Brand kit saved and applied.', 'success');
          }}
          onError={(msg) => showToast(msg, 'error')}
        />
      )}

      {showTemplateModal && activeSlide && (
        <TemplateModal
          currentSlide={activeSlide}
          templates={templates}
          onSaveTemplate={handleSaveTemplate}
          onUseTemplate={handleUseTemplate}
          onDeleteTemplate={handleDeleteTemplate}
          onClose={() => setShowTemplateModal(false)}
        />
      )}

      {showPreviewModal && (
        <SlideShowModal
          slides={activeDeck.slides}
          currentIndex={activeSlideIndex}
          brandKit={activeBrandKit}
          isExporting={isExporting}
          onChangeIndex={(nextIdx) => {
            const target = activeDeck.slides[nextIdx];
            if (target) setActiveSlideId(target.id);
          }}
          onExportPptx={() => handleExportPptx('deck')}
          onClose={() => setShowPreviewModal(false)}
        />
      )}

      {multiSelection && multiSelection.ids.length > 0 && (
        <div className="fixed bottom-4 left-4 z-40 flex items-center gap-2 rounded-lg bg-slate-900/95 px-3 py-1.5 text-[11px] font-medium text-white shadow-lg">
          <span className="rounded bg-sky-500 px-1.5 py-0.5 text-[10px] font-bold">
            {multiSelection.ids.length}
          </span>
          <span>
            {multiSelection.kind}
            {multiSelection.ids.length > 1 ? 's' : ''} selected · Ctrl+C · Ctrl+V · Del · Esc
          </span>
          <button
            type="button"
            onClick={handleDeleteSelection}
            className="ml-1 rounded bg-red-600 px-1.5 py-0.5 text-[10px] font-semibold text-white hover:bg-red-700"
          >
            Delete
          </button>
        </div>
      )}

      {toast && (
        <div
          className={`fixed bottom-4 left-1/2 z-50 -translate-x-1/2 rounded-lg px-4 py-2 text-xs font-medium shadow-lg ${
            toast.type === 'error'
              ? 'bg-red-600 text-white'
              : toast.type === 'success'
                ? 'bg-emerald-700 text-white'
                : 'bg-slate-900 text-white'
          }`}
        >
          {toast.text}
        </div>
      )}
    </div>
  );
}
